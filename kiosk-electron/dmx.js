'use strict';
// DMX output for the kiosk lights over an Enttec Open DMX USB (FTDI FT232R,
// USB 0403:6001). The Open DMX has no microcontroller: the host has to produce
// the whole DMX signal itself — break, mark-after-break, start code 0 and the
// 512 slots at 250 kBaud 8N2 — and repeat it continuously, or fixtures drop
// out. This file does exactly that with `serialport`, on Windows (COMx) and on
// Linux (/dev/ttyUSB0, kernel driver ftdi_sio).
//
// No Electron imports here: scripts/dmx-test.js uses it from plain Node.

const FTDI_VENDOR = '0403';
const FTDI_OPEN_DMX = '6001';

// ------------------------------------------------------- channel layouts ----
// A light's `channels` is a preset name or a list, one entry per DMX slot from
// its start address on: "dimmer" | "red" | "green" | "blue" | "white" or a fixed
// number 0–255 (for mode/strobe/macro slots that must stay put, e.g. 0).
const PRESETS = {
  dimmer: ['dimmer'],
  rgb: ['red', 'green', 'blue'],
  drgb: ['dimmer', 'red', 'green', 'blue'],
  rgbw: ['red', 'green', 'blue', 'white'],
  drgbw: ['dimmer', 'red', 'green', 'blue', 'white'],
};
const ROLES = new Set(['dimmer', 'red', 'green', 'blue', 'white']);

function resolveChannels(channels) {
  const list = typeof channels === 'string' ? PRESETS[channels] : channels;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error(`unknown channel layout ${JSON.stringify(channels)} (use ${Object.keys(PRESETS).join(', ')} or a list)`);
  }
  return list.map((c) => {
    if (typeof c === 'number' && c >= 0 && c <= 255) return Math.round(c);
    if (typeof c === 'string' && ROLES.has(c)) return c;
    if (typeof c === 'string' && /^\d+$/.test(c) && Number(c) <= 255) return Number(c);
    throw new Error(`bad channel ${JSON.stringify(c)}`);
  });
}

// The Home Assistant colour modes a layout can do.
function colorModes(list) {
  if (list.includes('white') && list.includes('red')) return ['rgbw'];
  if (list.includes('red') || list.includes('green') || list.includes('blue')) return ['rgb'];
  if (list.includes('dimmer') || list.includes('white')) return ['brightness'];
  return ['onoff'];
}

// Normalise the config's light list and check that no two lights share a slot.
function prepareLights(lights) {
  const used = new Map();
  return lights.map((l) => {
    if (!/^[a-z0-9_]{1,40}$/.test(l.id || '')) throw new Error(`light id ${JSON.stringify(l.id)}: use a-z, 0-9, _`);
    const address = Number(l.address);
    const channels = resolveChannels(l.channels || 'rgb');
    if (!Number.isInteger(address) || address < 1 || address + channels.length - 1 > 512) {
      throw new Error(`light ${l.id}: address ${l.address} with ${channels.length} channels does not fit into 1–512`);
    }
    for (let i = 0; i < channels.length; i++) {
      const slot = address + i;
      if (used.has(slot)) throw new Error(`light ${l.id}: DMX channel ${slot} is already used by ${used.get(slot)}`);
      used.set(slot, l.id);
    }
    return { id: l.id, name: l.name || l.id, address, channels, modes: colorModes(channels) };
  });
}

// ------------------------------------------------------------ rendering ----
// HA light state (as served by /kiosk/data/lights) → slot values for one light.
// A fixture with a dimmer slot gets the brightness there and the colour at full
// level; without one the colour channels are scaled by the brightness.
function renderLight(state, channels) {
  const a = (state && state.attributes) || {};
  const on = state && state.state === 'on';
  const bri = on ? (a.brightness == null ? 255 : a.brightness) : 0;
  let r = 255, g = 255, b = 255, w = 0;
  if (Array.isArray(a.rgbw_color)) [r, g, b, w] = a.rgbw_color;
  else if (Array.isArray(a.rgb_color)) [r, g, b] = a.rgb_color;
  const hasDimmer = channels.includes('dimmer');
  const hasColor = channels.some((c) => c === 'red' || c === 'green' || c === 'blue');
  // white slot without rgb (warm-white strip, …) acts as a plain dimmer
  if (!hasColor) w = 255;
  const scale = hasDimmer ? 1 : bri / 255;
  return channels.map((c) => {
    if (typeof c === 'number') return c;
    if (!on) return 0;
    switch (c) {
      case 'dimmer': return bri;
      case 'red': return Math.round(r * scale);
      case 'green': return Math.round(g * scale);
      case 'blue': return Math.round(b * scale);
      case 'white': return Math.round(w * scale);
      default: return 0;
    }
  });
}

// --------------------------------------------------------------- fading ----
// Holds the 512 slots and fades between targets, like a HA light's transition.
class Universe {
  constructor() {
    this.cur = new Float64Array(513); // [0] = start code, 1–512 = slots
    this.from = new Float64Array(513);
    this.to = new Float64Array(513);
    this.t0 = 0;
    this.dur = 0;
  }

  // values: { slot: value }; ms: fade time
  fadeTo(values, ms, now = Date.now()) {
    this.tick(now);
    this.from.set(this.cur);
    for (const [slot, v] of Object.entries(values)) this.to[slot] = Math.max(0, Math.min(255, v));
    this.t0 = now;
    this.dur = Math.max(0, ms);
    this.tick(now);
  }

  tick(now = Date.now()) {
    const p = this.dur <= 0 ? 1 : Math.min(1, (now - this.t0) / this.dur);
    // ease-in-out so the fade looks like a dimmer, not a ramp with corners
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    for (let i = 1; i <= 512; i++) this.cur[i] = this.from[i] + (this.to[i] - this.from[i]) * e;
    return p >= 1;
  }

  frame() {
    const buf = Buffer.alloc(513);
    for (let i = 1; i <= 512; i++) buf[i] = Math.round(this.cur[i]);
    return buf;
  }
}

// ------------------------------------------------------------- hardware ----
function loadSerialPort() {
  try {
    return require('serialport').SerialPort;
  } catch (e) {
    throw new Error(`serialport module missing (npm install in kiosk-electron): ${e.message}`);
  }
}

async function findPort(wanted) {
  const SerialPort = loadSerialPort();
  if (wanted && wanted !== 'auto') return wanted;
  const ports = await SerialPort.list();
  const hit = ports.find(
    (p) => String(p.vendorId || '').toLowerCase() === FTDI_VENDOR && String(p.productId || '').toLowerCase() === FTDI_OPEN_DMX
  );
  if (!hit) {
    const seen = ports.map((p) => `${p.path} (${p.vendorId || '?'}:${p.productId || '?'})`).join(', ') || 'none';
    throw new Error(`no Open DMX (FTDI 0403:6001) found; serial ports: ${seen}`);
  }
  return hit.path;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Sends the universe continuously; reopens the port when the dongle is
// unplugged or the port can't be opened yet. `onStatus` gets
// { connected, port, error } whenever that changes.
class OpenDmx {
  constructor({ port = 'auto', fps = 30, universe, log = () => {}, onStatus = () => {} } = {}) {
    this.want = port;
    this.interval = 1000 / Math.max(1, Math.min(44, fps));
    this.universe = universe || new Universe();
    this.log = log;
    this.onStatus = onStatus;
    this.sp = null;
    this.status = { connected: false, port: null, error: null };
    this.stopped = false;
  }

  _set(patch) {
    const next = { ...this.status, ...patch };
    if (JSON.stringify(next) === JSON.stringify(this.status)) return;
    this.status = next;
    this.onStatus(next);
  }

  start() {
    this._run();
    return this;
  }

  async stop() {
    this.stopped = true;
    const sp = this.sp;
    this.sp = null;
    if (sp && sp.isOpen) {
      // leave the fixtures dark rather than frozen on the last frame
      try {
        await this._send(sp, Buffer.alloc(513));
      } catch {}
      await new Promise((r) => sp.close(() => r()));
    }
  }

  async _open() {
    const SerialPort = loadSerialPort();
    const path = await findPort(this.want);
    const sp = new SerialPort({ path, baudRate: 250000, dataBits: 8, stopBits: 2, parity: 'none', autoOpen: false });
    await new Promise((res, rej) => sp.open((e) => (e ? rej(e) : res())));
    sp.on('error', (e) => this.log(`dmx: port error: ${e.message}`));
    return sp;
  }

  _send(sp, buf) {
    // break (≥ 88 µs) → mark after break (≥ 8 µs) → start code + slots. The
    // FT232R can't time a break itself; holding TX low via the break ioctl for
    // ~1 ms and the round trip of the second ioctl give both gaps. RTS stays
    // low as the Open DMX expects (same as QLC+ and the `dmx` npm driver).
    return new Promise((res, rej) => {
      sp.set({ brk: true, rts: false }, (e1) => {
        if (e1) return rej(e1);
        setTimeout(() => {
          sp.set({ brk: false, rts: false }, (e2) => {
            if (e2) return rej(e2);
            sp.write(buf, (e3) => {
              if (e3) return rej(e3);
              sp.drain((e4) => (e4 ? rej(e4) : res()));
            });
          });
        }, 1);
      });
    });
  }

  async _run() {
    let backoff = 1000;
    while (!this.stopped) {
      try {
        this.sp = await this._open();
        this.log(`dmx: sending on ${this.sp.path}`);
        this._set({ connected: true, port: this.sp.path, error: null });
        backoff = 1000;
        while (!this.stopped && this.sp && this.sp.isOpen) {
          const t = Date.now();
          this.universe.tick(t);
          await this._send(this.sp, this.universe.frame());
          const wait = this.interval - (Date.now() - t);
          if (wait > 0) await sleep(wait);
        }
        if (!this.stopped) throw new Error('port closed');
      } catch (e) {
        if (this.stopped) break;
        const msg = e && e.message ? e.message : String(e);
        if (this.status.error !== msg) this.log(`dmx: ${msg}; retrying`);
        this._set({ connected: false, error: msg });
        const sp = this.sp;
        this.sp = null;
        if (sp && sp.isOpen) await new Promise((r) => sp.close(() => r()));
        await sleep(backoff);
        backoff = Math.min(10000, backoff * 2);
      }
    }
  }
}

module.exports = { PRESETS, resolveChannels, colorModes, prepareLights, renderLight, Universe, OpenDmx, findPort };
