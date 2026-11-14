#!/usr/bin/env node
'use strict';
// Talk to the Open DMX dongle directly, without the kiosk or the server. For
// checking the cable and finding out which channel of a fixture does what.
//
//   node scripts/dmx-test.js ports                  list serial ports (the Open DMX is FTDI 0403:6001)
//   node scripts/dmx-test.js chase [from] [to]      light one channel at a time at 255, 2 s each (default 1–8)
//   node scripts/dmx-test.js set 1=255 2=0 3=128    hold these values until Ctrl+C
//   node scripts/dmx-test.js light rgb 1 255 80 0   render a colour through a channel layout at an address
//   node scripts/dmx-test.js blackout               all 512 channels to 0, then exit
//
// Options: --port=/dev/ttyUSB0 (default: auto-detect), --fps=30.
// Stop the kiosk shell first if it has dmx.enabled: only one program can open the port.

const { SerialPort } = require('serialport');
const { OpenDmx, Universe, resolveChannels, renderLight } = require('../dmx.js');

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; })
);
const [cmd = 'help', ...rest] = args;

function start() {
  const universe = new Universe();
  const dmx = new OpenDmx({
    port: opt.port || 'auto',
    fps: Number(opt.fps) || 30,
    universe,
    log: (...a) => console.log(...a),
  }).start();
  const quit = async () => {
    console.log('\nblackout, closing port');
    await dmx.stop();
    process.exit(0);
  };
  process.on('SIGINT', quit);
  process.on('SIGTERM', quit);
  return { universe, dmx, quit };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  switch (cmd) {
    case 'ports': {
      for (const p of await SerialPort.list()) {
        const tag = p.vendorId === '0403' && p.productId === '6001' ? '  ← Open DMX' : '';
        console.log(`${p.path}  ${p.vendorId || '?'}:${p.productId || '?'}  ${p.manufacturer || ''} ${p.serialNumber || ''}${tag}`);
      }
      return;
    }
    case 'chase': {
      const from = Number(rest[0]) || 1;
      const to = Number(rest[1]) || 8;
      const { universe, quit } = start();
      for (;;) {
        for (let ch = from; ch <= to; ch++) {
          const vals = {};
          for (let i = from; i <= to; i++) vals[i] = i === ch ? 255 : 0;
          universe.fadeTo(vals, 0);
          console.log(`channel ${ch} = 255`);
          await sleep(2000);
        }
        if (opt.once !== undefined) return quit();
      }
    }
    case 'set': {
      const vals = {};
      for (const kv of rest) {
        const [ch, v] = kv.split('=').map(Number);
        if (!(ch >= 1 && ch <= 512) || !(v >= 0 && v <= 255)) throw new Error(`bad pair ${kv} (channel=value)`);
        vals[ch] = v;
      }
      const { universe } = start();
      universe.fadeTo(vals, 0);
      console.log('holding', vals, '— Ctrl+C to stop');
      return;
    }
    case 'light': {
      const [layout, address, r = 255, g = 255, b = 255, bri = 255] = rest;
      const channels = resolveChannels(layout);
      const state = { state: 'on', attributes: { brightness: Number(bri), rgb_color: [r, g, b].map(Number) } };
      const vals = renderLight(state, channels);
      const slots = {};
      vals.forEach((v, i) => (slots[Number(address) + i] = v));
      const { universe } = start();
      universe.fadeTo(slots, 0);
      console.log(`[${channels.join(', ')}] at ${address}:`, slots, '— Ctrl+C to stop');
      return;
    }
    case 'blackout': {
      const { quit } = start();
      await sleep(500);
      return quit();
    }
    default:
      console.log(require('fs').readFileSync(__filename, 'utf8').split('\n').slice(2, 15).join('\n').replace(/^\/\/ ?/gm, ''));
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
