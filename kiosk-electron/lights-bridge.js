'use strict';
// The kiosk box with the Open DMX dongle runs this inside the shell's main
// process (dmx.enabled in kiosk.config.js). It is the "integration" behind the
// kiosk's Home-Assistant lights:
//
//   kiosk page ──POST /kiosk/data/lights──▶ server state ──SSE /stream──▶ bridge ──▶ DMX
//                                               ▲
//                       heartbeat every 5 s ────┘ (lights + dongle status)
//
// The server keeps the state so both kiosks see the same thing; the bridge
// only follows it. Requests go through the kiosk's Electron session, so the
// bearer token (or SSO cookie) the window uses is sent here too.

const { OpenDmx, Universe, prepareLights, renderLight } = require('./dmx.js');

const HEARTBEAT_MS = 5000;

class LightsBridge {
  /**
   * @param {object} o
   * @param {string} o.origin       https://kiosk.… — where /kiosk/data/lights lives
   * @param {object} o.dmx          cfg.dmx (port, fps, lights[])
   * @param {(url: string, init?: object) => Promise<Response>} o.fetch  session-bound fetch
   * @param {() => string|null} [o.bearer]
   * @param {(...a: any[]) => void} [o.log]
   */
  constructor(o) {
    this.base = new URL('/kiosk/data/lights', o.origin).toString();
    this.fetch = o.fetch;
    this.bearer = o.bearer || (() => null);
    this.log = o.log || (() => {});
    this.lights = prepareLights(o.dmx.lights || []);
    this.universe = new Universe();
    this.dmx = new OpenDmx({
      port: o.dmx.port || 'auto',
      fps: o.dmx.fps || 30,
      universe: this.universe,
      log: this.log,
      onStatus: () => this._beat(),
    });
    this.stopped = false;
    this.abort = null;
    this.beatTimer = null;
    this.lastStates = new Map();
  }

  start() {
    for (const l of this.lights) {
      this.log(`lights: light.${l.id} "${l.name}" at DMX ${l.address}–${l.address + l.channels.length - 1} [${l.channels.join(', ')}]`);
    }
    this.dmx.start();
    this._beat();
    this.beatTimer = setInterval(() => this._beat(), HEARTBEAT_MS);
    this._follow();
    return this;
  }

  async stop() {
    this.stopped = true;
    clearInterval(this.beatTimer);
    if (this.abort) this.abort.abort();
    await this.dmx.stop();
  }

  _headers(extra) {
    const h = Object.assign({}, extra);
    const t = this.bearer();
    if (t) h.Authorization = `Bearer ${t}`;
    return h;
  }

  async _beat() {
    if (this.stopped) return;
    const s = this.dmx.status;
    try {
      const res = await this.fetch(`${this.base}/bridge`, {
        method: 'POST',
        headers: this._headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          lights: this.lights.map((l) => ({ id: l.id, name: l.name, supported_color_modes: l.modes })),
          connected: s.connected,
          port: s.port,
          error: s.error,
        }),
        credentials: 'include',
      });
      if (!res.ok) this.log(`lights: heartbeat HTTP ${res.status}`);
    } catch (e) {
      this.log(`lights: heartbeat failed: ${e.message}`);
    }
  }

  // Apply a snapshot: fade each light that changed to its new DMX values.
  apply(snapshot) {
    const now = Date.now();
    for (const l of this.lights) {
      const st = (snapshot.lights || []).find((x) => x.entity_id === `light.${l.id}`);
      // Unknown or unavailable (we're the bridge, so that means "server just
      // restarted" or "dongle was gone"): keep whatever is lit.
      if (!st || st.state === 'unavailable') continue;
      const key = JSON.stringify([st.state, st.attributes]);
      if (this.lastStates.get(l.id) === key) continue;
      this.lastStates.set(l.id, key);
      const vals = renderLight(st, l.channels);
      const slots = {};
      vals.forEach((v, i) => (slots[l.address + i] = v));
      const ms = Math.round((typeof st.transition === 'number' ? st.transition : 0.4) * 1000);
      this.universe.fadeTo(slots, ms, now);
      this.log(`lights: light.${l.id} → ${st.state} [${vals.join(' ')}] over ${ms} ms`);
    }
  }

  // Follow the SSE stream; reconnect with backoff whenever it drops.
  async _follow() {
    let backoff = 1000;
    while (!this.stopped) {
      this.abort = new AbortController();
      try {
        const res = await this.fetch(`${this.base}/stream`, {
          headers: this._headers({ Accept: 'text/event-stream' }),
          credentials: 'include',
          signal: this.abort.signal,
        });
        const type = res.headers.get('content-type') || '';
        if (!res.ok || !type.includes('text/event-stream')) {
          throw new Error(`stream HTTP ${res.status} ${type || ''}`.trim());
        }
        this.log('lights: following server state');
        backoff = 1000;
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const evt = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const data = evt
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trimStart())
              .join('\n');
            if (!data) continue;
            try {
              this.apply(JSON.parse(data));
            } catch (e) {
              this.log(`lights: bad event: ${e.message}`);
            }
          }
        }
        throw new Error('stream ended');
      } catch (e) {
        if (this.stopped) break;
        this.log(`lights: ${e.message}; reconnecting in ${backoff / 1000} s`);
        await new Promise((r) => setTimeout(r, backoff));
        backoff = Math.min(30000, backoff * 2);
      }
    }
  }
}

module.exports = { LightsBridge };
