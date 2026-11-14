'use strict';
// node scripts/dmx.test.js — channel layouts, rendering, fades and the bridge's
// state handling. No hardware needed.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepareLights, renderLight, resolveChannels, colorModes, Universe } = require('../dmx.js');
const { LightsBridge } = require('../lights-bridge.js');

const on = (brightness, rgb, extra = {}) => ({ state: 'on', attributes: { brightness, rgb_color: rgb, ...extra } });

test('presets and lists resolve, junk is refused', () => {
  assert.deepEqual(resolveChannels('drgb'), ['dimmer', 'red', 'green', 'blue']);
  assert.deepEqual(resolveChannels(['red', 'green', 'blue', 0, '255']), ['red', 'green', 'blue', 0, 255]);
  assert.throws(() => resolveChannels('rgbx'));
  assert.throws(() => resolveChannels(['red', 300]));
});

test('colour modes follow the layout', () => {
  assert.deepEqual(colorModes(['dimmer']), ['brightness']);
  assert.deepEqual(colorModes(['red', 'green', 'blue']), ['rgb']);
  assert.deepEqual(colorModes(['dimmer', 'red', 'green', 'blue', 'white']), ['rgbw']);
});

test('default lights sit at 1–3 and 4–6; overlaps and overflow are refused', () => {
  const ls = prepareLights([
    { id: 'kiosk_1', address: 1, channels: 'rgb' },
    { id: 'kiosk_2', address: 4, channels: 'rgb' },
  ]);
  assert.deepEqual(ls.map((l) => l.address), [1, 4]);
  assert.throws(() => prepareLights([{ id: 'a', address: 1, channels: 'rgb' }, { id: 'b', address: 3, channels: 'rgb' }]), /already used/);
  assert.throws(() => prepareLights([{ id: 'a', address: 511, channels: 'rgb' }]), /does not fit/);
  assert.throws(() => prepareLights([{ id: 'A-1', address: 1 }]), /light id/);
});

test('rgb without dimmer: colour scaled by brightness', () => {
  assert.deepEqual(renderLight(on(255, [255, 128, 0]), ['red', 'green', 'blue']), [255, 128, 0]);
  assert.deepEqual(renderLight(on(128, [255, 128, 0]), ['red', 'green', 'blue']), [128, 64, 0]);
});

test('with dimmer: brightness on the dimmer, colour at full level; fixed slots stay', () => {
  assert.deepEqual(renderLight(on(100, [255, 0, 0]), ['dimmer', 'red', 'green', 'blue', 0, 42]), [100, 255, 0, 0, 0, 42]);
});

test('off is dark except fixed slots', () => {
  assert.deepEqual(renderLight({ state: 'off', attributes: {} }, ['dimmer', 'red', 'green', 'blue', 7]), [0, 0, 0, 0, 7]);
});

test('plain dimmer and rgbw', () => {
  assert.deepEqual(renderLight(on(77, null), ['dimmer']), [77]);
  assert.deepEqual(renderLight(on(255, null, { rgbw_color: [0, 0, 0, 255] }), ['red', 'green', 'blue', 'white']), [0, 0, 0, 255]);
});

test('universe fades and lands on the target', () => {
  const u = new Universe();
  u.fadeTo({ 1: 200 }, 1000, 0);
  u.tick(500);
  assert.ok(u.cur[1] > 50 && u.cur[1] < 150);
  u.tick(1000);
  assert.equal(u.frame()[1], 200);
  assert.equal(u.frame()[0], 0, 'start code');
  u.fadeTo({ 1: 0 }, 0, 1000);
  assert.equal(u.frame()[1], 0);
});

test('bridge applies only its own available lights, once per change', () => {
  const logs = [];
  const b = new LightsBridge({
    origin: 'https://kiosk.example',
    dmx: { port: 'COM0', lights: [{ id: 'kiosk_1', address: 1, channels: 'rgb' }, { id: 'kiosk_2', address: 4, channels: 'rgb' }] },
    fetch: async () => { throw new Error('offline'); },
    log: (m) => logs.push(m),
  });
  const snap = (s1, s2) => ({
    lights: [
      { entity_id: 'light.kiosk_1', state: s1, attributes: { brightness: 255, rgb_color: [255, 0, 0] }, transition: 0 },
      { entity_id: 'light.kiosk_2', state: s2, attributes: { brightness: 51, rgb_color: [0, 0, 255] }, transition: 0 },
      { entity_id: 'light.other', state: 'on', attributes: { brightness: 255 }, transition: 0 },
    ],
  });
  b.apply(snap('on', 'on'));
  const f = b.universe.frame();
  assert.deepEqual([...f.subarray(1, 7)], [255, 0, 0, 0, 0, 51]);
  b.apply(snap('on', 'on'));
  assert.equal(logs.filter((l) => l.includes('→')).length, 2, 'unchanged snapshot is not re-applied');
  // unavailable (server just restarted): keep what is lit
  b.apply(snap('unavailable', 'off'));
  assert.deepEqual([...b.universe.frame().subarray(1, 7)], [255, 0, 0, 0, 0, 0]);
});
