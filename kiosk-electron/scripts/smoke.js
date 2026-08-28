'use strict';
// Automated check of the kiosk shell against throwaway local http servers.
//   node scripts/smoke.js
// Spawns electron twice with this file as entry (scenario "lock" and "auth");
// inside electron it loads ../main.js and pokes at the window. Exit 0 = all passed.

const path = require('node:path');
const fs = require('node:fs');

if (!process.versions.electron) {
  // ---- outer process: spawn electron once per scenario ----
  const { spawnSync } = require('node:child_process');
  const electron = require('electron'); // path to the binary when required from node
  // VS Code terminals export ELECTRON_RUN_AS_NODE=1, which would turn the child into plain node.
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  let status = 0;
  for (const scenario of ['lock', 'auth']) {
    console.log(`\n=== scenario: ${scenario} ===`);
    const r = spawnSync(electron, [__filename], { stdio: 'inherit', env: { ...env, SMOKE_SCENARIO: scenario } });
    if (r.status !== 0) status = r.status === null ? 1 : r.status;
  }
  process.exit(status);
}

// ---- inside electron ----
const http = require('node:http');
const { app, BrowserWindow } = require('electron');

const failures = [];
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) failures.push(name);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 10000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (fn()) return true;
    await sleep(100);
  }
  return false;
}
function finish(server) {
  server.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
  process.exit(failures.length ? 1 : 0); // bypasses the kiosk's own quit guard
}
// Keep the app alive when the test closes the (unlocked) window.
let allowQuit = false;
app.on('before-quit', (e) => {
  if (!allowQuit) e.preventDefault();
});

async function getWindow() {
  await app.whenReady();
  let win;
  for (let i = 0; i < 100 && !win; i++) {
    win = BrowserWindow.getAllWindows()[0];
    if (!win) await sleep(50);
  }
  check('window created', !!win);
  return win;
}

const combo = (win) =>
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'W', modifiers: ['control', 'alt', 'shift'] });

// ============================================================ lock scenario
async function scenarioLock() {
  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(`<!doctype html><title>${req.url}</title><body style="background:#111;color:#eee">path: ${req.url}`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  process.env.KIOSK_URL = `${base}/kiosk`;
  process.env.KIOSK_LOGIN_URL = `${base}/login`;
  process.env.KIOSK_AUTH = '0'; // cookie fallback, no Keycloak
  process.env.KIOSK_ALLOW_ANY_HOST = '1';
  process.env.KIOSK_ALWAYS_ON_TOP = '0';

  require(path.join(__dirname, '..', 'main.js'));
  const win = await getWindow();
  if (!win) return finish(server);
  await new Promise((r) => win.webContents.once('did-finish-load', r));
  await sleep(500);

  check('starts in kiosk mode', win.isKiosk());
  check('starts fullscreen', win.isFullScreen());
  check('starts visible', win.isVisible());

  win.close();
  await sleep(300);
  check('close() refused while locked', !win.isDestroyed());

  app.quit();
  await sleep(300);
  check('app.quit() refused while locked', !win.isDestroyed());

  win.setFullScreen(false);
  await sleep(500);
  check('leave-fullscreen reverted while locked', win.isFullScreen());

  combo(win);
  await sleep(100);
  check('single press does not unlock', win.isKiosk());
  combo(win);
  await sleep(500);
  check('double press unlocks (kiosk off)', !win.isKiosk());
  check('double press unlocks (fullscreen off)', !win.isFullScreen());
  check('window closable when unlocked', win.isClosable());

  combo(win);
  await sleep(50);
  combo(win);
  await sleep(500);
  check('combo again relocks', win.isKiosk() && win.isFullScreen());

  const navigated = new Promise((r) => {
    const h = (_e, url) => {
      if (url.endsWith('/login')) {
        win.webContents.off('did-navigate', h);
        r(true);
      }
    };
    win.webContents.on('did-navigate', h);
    setTimeout(() => r(false), 4000);
  });
  win.loadURL(`${base}/stickbug`);
  check('/stickbug → loginUrl redirect (cookie fallback)', await navigated);

  combo(win);
  await sleep(50);
  combo(win);
  await sleep(500);
  win.close();
  await sleep(500);
  check('close() works when unlocked', win.isDestroyed());

  finish(server);
}

// ============================================================ auth scenario
// Mock Keycloak (discovery, device + token endpoints) and a mock kiosk that
// only answers with the bearer token, otherwise bounces to /stickbug.
function fakeJwt(claims) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64(claims)}.sig`;
}

async function scenarioAuth() {
  const state = { tokenPolls: 0, idToken: null, rejectAll: false, kioskAuthHeader: null, deviceRequests: 0 };
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    const body = await new Promise((r) => {
      let d = '';
      req.on('data', (c) => (d += c));
      req.on('end', () => r(new URLSearchParams(d)));
    });
    const json = (code, obj) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(JSON.stringify(obj));
    };
    const base = `http://127.0.0.1:${server.address().port}`;
    if (u.pathname === '/realm/.well-known/openid-configuration') {
      return json(200, {
        issuer: `${base}/realm`,
        device_authorization_endpoint: `${base}/realm/device`,
        token_endpoint: `${base}/realm/token`,
      });
    }
    if (u.pathname === '/realm/device') {
      state.deviceRequests++;
      state.tokenPolls = 0;
      return json(200, {
        device_code: `dc${state.deviceRequests}`,
        user_code: 'ABCD-EFGH',
        verification_uri: `${base}/realm/verify`,
        verification_uri_complete: `${base}/realm/verify?user_code=ABCD-EFGH`,
        expires_in: 600,
        interval: 1,
      });
    }
    if (u.pathname === '/realm/token') {
      if (body.get('grant_type') === 'urn:ietf:params:oauth:grant-type:device_code') {
        state.tokenPolls++;
        if (state.rejectAll || state.tokenPolls < 2) return json(400, { error: 'authorization_pending' });
        state.idToken = fakeJwt({ sub: 'u1', email: 'tv@example.org', aud: 'datenkrake-kiosk', exp: Math.floor(Date.now() / 1000) + 3600 });
        return json(200, { access_token: 'at1', id_token: state.idToken, refresh_token: 'rt1', expires_in: 300 });
      }
      return json(400, { error: 'unsupported_grant_type' });
    }
    if (u.pathname === '/kiosk') {
      const h = req.headers['authorization'] || null;
      state.kioskAuthHeader = h;
      if (!state.rejectAll && h === `Bearer ${state.idToken}`) {
        res.writeHead(200, { 'content-type': 'text/html' });
        return res.end('<!doctype html><title>kiosk</title><body style="background:#111;color:#eee">kiosk ok');
      }
      res.writeHead(302, { location: '/stickbug' });
      return res.end();
    }
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(`<!doctype html><title>${u.pathname}</title><body>${u.pathname}`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  process.env.KIOSK_URL = `${base}/kiosk`;
  process.env.KIOSK_AUTH = '1';
  process.env.KIOSK_AUTH_ISSUER = `${base}/realm`;
  process.env.KIOSK_ALLOW_ANY_HOST = '1';
  process.env.KIOSK_ALWAYS_ON_TOP = '0';

  // Start without a stored session.
  const storeFile = path.join(app.getPath('appData'), 'datenkrake-kiosk', 'auth.json');
  fs.rmSync(storeFile, { force: true });

  require(path.join(__dirname, '..', 'main.js'));
  const win = await getWindow();
  if (!win) return finish(server);
  const wc = win.webContents;

  const currentUrl = () => wc.getURL();
  const decoded = () => {
    try {
      return decodeURIComponent(currentUrl().replace(/^data:text\/html;charset=utf-8,/, ''));
    } catch {
      return '';
    }
  };

  check('login page shown first', await waitFor(() => currentUrl().startsWith('data:') && decoded().includes('ABCD-EFGH'), 8000));
  check('login page contains a QR code (svg)', decoded().includes('<svg'));
  check('no bearer header sent before login', state.kioskAuthHeader === null);

  check('device flow → tokens → kiosk loaded', await waitFor(() => currentUrl() === `${base}/kiosk`, 15000));
  await sleep(300);
  check('kiosk request carried the id_token as bearer', state.kioskAuthHeader === `Bearer ${state.idToken}`);
  check('refresh token persisted', fs.existsSync(storeFile));
  const stored = fs.readFileSync(storeFile);
  check('stored token is not plaintext', !stored.toString('utf8').includes('rt1'));

  // Server side revokes us: /kiosk → /stickbug → shell must drop the token and show a new QR.
  state.rejectAll = true;
  win.loadURL(`${base}/kiosk`);
  check('token rejected → login page again', await waitFor(() => currentUrl().startsWith('data:') && decoded().includes('ABCD-EFGH'), 8000));
  check('stored token removed after rejection', !fs.existsSync(storeFile));
  check('a fresh device code was requested', state.deviceRequests >= 2);

  finish(server);
}

(process.env.SMOKE_SCENARIO === 'auth' ? scenarioAuth() : scenarioLock()).catch((err) => {
  console.error(err);
  process.exit(1);
});
