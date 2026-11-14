// Run from the repo root: node_modules/.bin/tsx --test apps/web/src/lib/kioskLights.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyService,
  hsToRgb,
  newLight,
  parseLightDefs,
  parseServiceCall,
  rgbToHs,
  toState,
  brightnessPct,
  type LightDef,
} from "./kioskLights";

const RGB: LightDef = { id: "kiosk_1", name: "Kiosk 1", supported_color_modes: ["rgb"] };
const DIM: LightDef = { id: "dim", name: "Dimmer", supported_color_modes: ["brightness"] };
const call = (service: "turn_on" | "turn_off" | "toggle", data: Record<string, unknown> = {}) =>
  ({ entity_id: "light.kiosk_1", service, ...data }) as Parameters<typeof applyService>[1];

test("a new light is off and HA shows null brightness and colour while off", () => {
  const s = toState(newLight(RGB, 0), true);
  assert.equal(s.entity_id, "light.kiosk_1");
  assert.equal(s.state, "off");
  assert.equal(s.attributes.brightness, null);
  assert.equal(s.attributes.rgb_color, null);
  assert.equal(s.attributes.color_mode, null);
  assert.deepEqual(s.attributes.supported_color_modes, ["rgb"]);
});

test("turn_on without data restores the last brightness and colour", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("turn_on", { brightness_pct: 40, rgb_color: [255, 0, 0] }), 1);
  applyService(l, call("turn_off"), 2);
  applyService(l, call("turn_on"), 3);
  const s = toState(l, true);
  assert.equal(s.state, "on");
  assert.equal(s.attributes.brightness, 102);
  assert.deepEqual(s.attributes.rgb_color, [255, 0, 0]);
  assert.equal(s.attributes.color_mode, "rgb");
});

test("brightness 0 turns the light off and keeps the remembered level", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("turn_on", { brightness: 200 }), 1);
  applyService(l, call("turn_on", { brightness_pct: 0 }), 2);
  assert.equal(l.on, false);
  applyService(l, call("turn_on"), 3);
  assert.equal(l.brightness, 200);
});

test("brightness steps are relative and clamp; stepping below 1 turns off", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("turn_on", { brightness: 250 }));
  applyService(l, call("turn_on", { brightness_step_pct: 10 }));
  assert.equal(l.brightness, 255);
  applyService(l, call("turn_on", { brightness_step: -300 }));
  assert.equal(l.on, false);
});

test("toggle flips; last_changed moves only on a flip, last_updated on any change", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("toggle"), 10);
  assert.equal(l.on, true);
  assert.equal(l.lastChanged, 10);
  applyService(l, call("turn_on", { brightness: 10 }), 20);
  assert.equal(l.lastChanged, 10);
  assert.equal(l.lastUpdated, 20);
  applyService(l, call("turn_on", { brightness: 10 }), 30);
  assert.equal(l.lastUpdated, 20, "same values: no update");
  applyService(l, call("toggle"), 40);
  assert.equal(l.on, false);
  assert.equal(l.lastChanged, 40);
});

test("rgb is kept at full level like HA (brightness carries the level)", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("turn_on", { rgb_color: [128, 64, 0] }));
  assert.deepEqual(l.rgb, [255, 128, 0]);
  applyService(l, call("turn_on", { hs_color: [240, 100] }));
  assert.deepEqual(l.rgb, [0, 0, 255]);
});

test("colour on a brightness-only light is ignored, brightness still works", () => {
  const l = newLight(DIM, 0);
  applyService(l, call("turn_on", { rgb_color: [255, 0, 0], brightness: 128 }));
  const s = toState(l, true);
  assert.equal(s.attributes.brightness, 128);
  assert.equal(s.attributes.rgb_color, null);
  assert.equal(s.attributes.color_mode, "brightness");
});

test("rgbw light: rgb input pulls the common white into the white channel", () => {
  const l = newLight({ id: "w", name: "W", supported_color_modes: ["rgbw"] }, 0);
  applyService(l, call("turn_on", { rgb_color: [255, 200, 200] }));
  assert.deepEqual(l.rgbw, [70, 0, 0, 255]); // [55, 0, 0, 200] at full level
  assert.equal(toState(l, true).attributes.color_mode, "rgbw");
});

test("unavailable hides everything", () => {
  const l = newLight(RGB, 0);
  applyService(l, call("turn_on"));
  const s = toState(l, false);
  assert.equal(s.state, "unavailable");
  assert.equal(s.attributes.brightness, null);
});

test("hs ↔ rgb round trip", () => {
  assert.deepEqual(hsToRgb(0, 100), [255, 0, 0]);
  assert.deepEqual(hsToRgb(120, 50), [128, 255, 128]);
  assert.deepEqual(rgbToHs([255, 0, 0]), [0, 100]);
  assert.deepEqual(rgbToHs([0, 0, 255]), [240, 100]);
});

test("percent like the HA frontend", () => {
  assert.equal(brightnessPct(255), 100);
  assert.equal(brightnessPct(1), 1);
  assert.equal(brightnessPct(128), 50);
  assert.equal(brightnessPct(null), 0);
});

test("service calls and bridge announcements are validated", () => {
  assert.ok("error" in parseServiceCall({ entity_id: "switch.x", service: "turn_on" }));
  assert.ok("error" in parseServiceCall({ entity_id: "light.x", service: "explode" }));
  assert.ok("error" in parseServiceCall({ entity_id: "light.x", service: "turn_on", brightness: "50" }));
  assert.ok("error" in parseServiceCall({ entity_id: "light.x", service: "turn_on", rgb_color: [1, 2] }));
  assert.deepEqual(parseServiceCall({ entity_id: "light.x", service: "turn_on", rgb_color: [1, 2, 3], junk: 1 }), {
    entity_id: "light.x",
    service: "turn_on",
    rgb_color: [1, 2, 3],
  });
  assert.equal(parseLightDefs([{ id: "Bad Id" }]), null);
  assert.deepEqual(parseLightDefs([{ id: "a", supported_color_modes: ["rgb", "xy"] }]), [
    { id: "a", name: "a", supported_color_modes: ["rgb"] },
  ]);
});
