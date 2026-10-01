'use strict';
// Phone login for the kiosk: OAuth 2.0 Device Authorization Grant (RFC 8628).
//
//   1. POST <device_authorization_endpoint>  → device_code, user_code, verification_uri_complete
//   2. Show verification_uri_complete as a QR code on the TV
//   3. User scans it, logs in to Keycloak on the phone, confirms the code
//   4. We poll <token_endpoint> until it hands us tokens
//   5. Every request to the kiosk host carries `Authorization: Bearer <id_token>`;
//      oauth2-proxy validates it (OAUTH2_PROXY_SKIP_JWT_BEARER_TOKENS) instead of a cookie
//   6. The refresh token (offline_access) is stored on disk, so a reboot doesn't
//      need a new scan; the id token is refreshed in the background before it expires.

const { safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const QRCode = require('qrcode');

class DeviceAuth {
  /**
   * @param {object} opts
   * @param {string} opts.issuer         e.g. https://identitaet.rathblume.de/realms/datenkrake
   * @param {string} opts.clientId       public client with device flow enabled
   * @param {string} opts.scope
   * @param {string[]} opts.bearerHosts  hosts that get the Authorization header
   * @param {'id_token'|'access_token'} opts.bearerToken
   * @param {string} opts.storeFile      where the refresh token is persisted
   * @param {(msg: string) => void} opts.log
   */
  constructor(opts) {
    this.o = opts;
    this.log = opts.log || (() => {});
    this.tokens = null; // { access_token, id_token, refresh_token, exp }
    this.meta = null; // OIDC discovery document
    this.refreshTimer = null;
    this.pollAbort = null;
    this.onChange = () => {}; // called with 'authenticated' | 'unauthenticated' | 'device' (new code)
    this.device = null; // current device-code response (for the login page)
  }

  // ---------------------------------------------------------- discovery ----
  async discover() {
    if (this.meta) return this.meta;
    const res = await fetch(`${this.o.issuer.replace(/\/$/, '')}/.well-known/openid-configuration`);
    if (!res.ok) throw new Error(`discovery ${res.status}`);
    this.meta = await res.json();
    if (!this.meta.device_authorization_endpoint) {
      throw new Error('issuer has no device_authorization_endpoint');
    }
    return this.meta;
  }

  // ------------------------------------------------------------ storage ----
  _load() {
    try {
      if (!fs.existsSync(this.o.storeFile)) return null;
      const raw = fs.readFileSync(this.o.storeFile);
      let json;
      if (raw.length > 4 && raw.subarray(0, 4).toString() === 'ENC:') {
        json = safeStorage.decryptString(raw.subarray(4));
      } else {
        json = raw.toString('utf8');
      }
      return JSON.parse(json);
    } catch (err) {
      this.log(`auth: could not read token store (${err.message})`);
      return null;
    }
  }

  _save() {
    try {
      fs.mkdirSync(path.dirname(this.o.storeFile), { recursive: true });
      const json = JSON.stringify({ refresh_token: this.tokens && this.tokens.refresh_token });
      let out;
      if (safeStorage.isEncryptionAvailable()) {
        out = Buffer.concat([Buffer.from('ENC:'), safeStorage.encryptString(json)]);
      } else {
        out = Buffer.from(json, 'utf8');
      }
      fs.writeFileSync(this.o.storeFile, out, { mode: 0o600 });
    } catch (err) {
      this.log(`auth: could not write token store (${err.message})`);
    }
  }

  clear() {
    this.tokens = null;
    clearTimeout(this.refreshTimer);
    try {
      fs.rmSync(this.o.storeFile, { force: true });
    } catch {
      /* ignore */
    }
    this.onChange('unauthenticated');
  }

  // ------------------------------------------------------------- tokens ----
  isAuthenticated() {
    return !!(this.tokens && this.tokens[this.o.bearerToken] && this.tokens.exp > Date.now() / 1000 + 5);
  }

  bearer() {
    return this.isAuthenticated() ? this.tokens[this.o.bearerToken] : null;
  }

  _setTokens(t) {
    const token = t[this.o.bearerToken] || t.access_token;
    const claims = decodeJwt(token) || {};
    const exp = claims.exp || Math.floor(Date.now() / 1000) + (Number(t.expires_in) || 300);
    this.tokens = {
      access_token: t.access_token,
      id_token: t.id_token,
      refresh_token: t.refresh_token || (this.tokens && this.tokens.refresh_token),
      exp,
      sub: claims.sub,
      email: claims.email || claims.preferred_username,
    };
    this.retryMs = 0;
    this._save();
    this._scheduleRefresh();
    this.log(`auth: token for ${this.tokens.email || this.tokens.sub || '?'} valid until ${new Date(exp * 1000).toISOString()}`);
    this.onChange('authenticated');
  }

  _scheduleRefresh() {
    clearTimeout(this.refreshTimer);
    if (!this.tokens || !this.tokens.refresh_token) return;
    const ms = Math.max(30_000, (this.tokens.exp - Date.now() / 1000 - 60) * 1000);
    this.refreshTimer = setTimeout(() => this.refresh().catch(() => {}), ms);
  }

  /**
   * Try to become authenticated from the stored refresh token.
   * Resolves true (authenticated), 'pending' (login server not reachable yet –
   * the stored session is kept and refresh() keeps retrying in the background;
   * onChange('authenticated') fires once it works) or false (no usable session).
   */
  async resume() {
    const stored = this._load();
    if (!stored || !stored.refresh_token) return false;
    this.tokens = { refresh_token: stored.refresh_token, exp: 0 };
    try {
      await this.refresh();
      return true;
    } catch (err) {
      if (err && err.transient) {
        this.log(`auth: login server not reachable (${err.message}); keeping stored session`);
        return 'pending';
      }
      this.log(`auth: stored session unusable (${err.message})`);
      if (this.tokens) this.clear(); // invalid_grant has already cleared
      return false;
    }
  }

  async refresh() {
    if (!this.tokens || !this.tokens.refresh_token) throw new Error('no refresh token');
    let res;
    let json;
    try {
      const meta = await this.discover();
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.o.clientId,
        refresh_token: this.tokens.refresh_token,
      });
      res = await fetch(meta.token_endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
      });
      json = await res.json().catch(() => ({}));
    } catch (err) {
      // No network / DNS / TLS / IdP unreachable: fetch() *throws* here.
      // Keep the refresh token and retry – otherwise the refresh loop dies.
      throw this._retryRefresh(`network: ${err.message}`);
    }
    if (!res.ok) {
      if (json.error === 'invalid_grant') {
        // Refresh token revoked / expired → forget it, caller shows the QR again.
        this.log('auth: refresh token rejected, logging out');
        this.clear();
        throw new Error(json.error_description || json.error);
      }
      // Transient (IdP 5xx, rate limit, ...): keep the old token, retry soon.
      throw this._retryRefresh(json.error || `HTTP ${res.status}`);
    }
    this._setTokens(json);
    return this.tokens;
  }

  /** Schedule another refresh with backoff (5 s → 30 s) and return a transient error. */
  _retryRefresh(reason) {
    this.retryMs = Math.min((this.retryMs || 2_500) * 2, 30_000);
    this.log(`auth: refresh failed (${reason}), retrying in ${this.retryMs / 1000}s`);
    clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => this.refresh().catch(() => {}), this.retryMs);
    const err = new Error(reason);
    err.transient = true;
    return err;
  }

  // -------------------------------------------------------- device flow ----
  /** Request a new device code. Resolves with the device response (for the QR). */
  async startDeviceLogin() {
    this.stopDeviceLogin();
    const meta = await this.discover();
    const body = new URLSearchParams({ client_id: this.o.clientId, scope: this.o.scope });
    const res = await fetch(meta.device_authorization_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error_description || json.error || `device ${res.status}`);

    const url = json.verification_uri_complete || json.verification_uri;
    const device = {
      user_code: json.user_code,
      verification_uri: json.verification_uri,
      verification_uri_complete: url,
      expires_at: Date.now() + (Number(json.expires_in) || 600) * 1000,
      interval: Math.max(2, Number(json.interval) || 5),
      qrSvg: await QRCode.toString(url, {
        type: 'svg',
        errorCorrectionLevel: 'M',
        margin: 1,
        color: { dark: '#e6edf3', light: '#0b0d10' },
      }),
    };
    this.device = device;
    this.onChange('device');
    this._poll(json.device_code, device);
    return device;
  }

  stopDeviceLogin() {
    if (this.pollAbort) {
      this.pollAbort.aborted = true;
      this.pollAbort = null;
    }
  }

  _poll(deviceCode, device) {
    const meta = this.meta;
    const ctl = { aborted: false };
    this.pollAbort = ctl;
    let interval = device.interval;

    const tick = async () => {
      if (ctl.aborted) return;
      if (Date.now() > device.expires_at) {
        this.log('auth: device code expired, requesting a new one');
        this.startDeviceLogin().catch((e) => this._retryStart(e));
        return;
      }
      try {
        const body = new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          client_id: this.o.clientId,
          device_code: deviceCode,
        });
        const res = await fetch(meta.token_endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body,
        });
        const json = await res.json().catch(() => ({}));
        if (ctl.aborted) return;
        if (res.ok) {
          this.pollAbort = null;
          this.device = null;
          this._setTokens(json);
          return;
        }
        switch (json.error) {
          case 'authorization_pending':
            break;
          case 'slow_down':
            interval += 5;
            break;
          case 'expired_token':
          case 'access_denied':
            this.log(`auth: ${json.error}, requesting a new code`);
            this.startDeviceLogin().catch((e) => this._retryStart(e));
            return;
          default:
            this.log(`auth: poll error ${json.error || res.status}`);
        }
      } catch (err) {
        this.log(`auth: poll network error (${err.message})`);
      }
      setTimeout(tick, interval * 1000);
    };
    setTimeout(tick, interval * 1000);
  }

  _retryStart(err) {
    this.log(`auth: could not start device login (${err.message}); retrying in 10s`);
    setTimeout(() => this.startDeviceLogin().catch((e) => this._retryStart(e)), 10_000);
  }

  // ------------------------------------------------- request decoration ----
  /** Attach the bearer header to every request to the configured hosts. */
  install(ses) {
    ses.webRequest.onBeforeSendHeaders((details, cb) => {
      const token = this.bearer();
      if (token) {
        try {
          const host = new URL(details.url).hostname;
          if (this.o.bearerHosts.includes(host)) {
            details.requestHeaders['Authorization'] = `Bearer ${token}`;
          }
        } catch {
          /* ignore */
        }
      }
      cb({ requestHeaders: details.requestHeaders });
    });
  }
}

function decodeJwt(token) {
  try {
    const part = String(token).split('.')[1];
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

module.exports = { DeviceAuth };
