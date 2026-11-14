// Run from the repo root: npx tsx --test apps/web/src/app/kiosk/scanKeys.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { scannerChar } from "./scanKeys";

// A real recording (2026-11-12): the badge scanner (USB 9901:0301, keyboard
// wedge) reading codes off the screen on a PC with the German layout. Each key
// is "[+]<KeyboardEvent.code>[:<KeyboardEvent.key>]", + = Shift held.
// `expected` is what the code contains (null: a badge example whose content
// wasn't known up front), `seenAs` what reading e.key produced.
type Rec = { expected: string | null; seenAs: string; keys: string[] };
const RECORDING: Rec[] = [
  {"expected":"Zyxwv-12345","seenAs":"Yzxwvß12345","keys":["+ShiftLeft","+KeyZ:Y","KeyY:z","KeyX:x","KeyW:w","KeyV:v","Minus:ß","Digit1:1","Digit2:2","Digit3:3","Digit4:4","Digit5:5"]},
  {"expected":"abcXYZ789","seenAs":"abcXZY789","keys":["KeyA:a","KeyB:b","KeyC:c","+ShiftLeft","+KeyX:X","+ShiftLeft","+KeyY:Z","+ShiftLeft","+KeyZ:Y","Digit7:7","Digit8:8","Digit9:9"]},
  {"expected":"yZ_y-z/Q:1","seenAs":"zY?zßy-QÖ1","keys":["KeyY:z","+ShiftLeft","+KeyZ:Y","+ShiftLeft","+Minus:?","KeyY:z","Minus:ß","KeyZ:y","Slash:-","+ShiftLeft","+KeyQ:Q","+ShiftLeft","+Semicolon:Ö","Digit1:1"]},
  {"expected":"0123456789","seenAs":"0123456789","keys":["Digit0:0","Digit1:1","Digit2:2","Digit3:3","Digit4:4","Digit5:5","Digit6:6","Digit7:7","Digit8:8","Digit9:9"]},
  {"expected":"https://kiosk.datenkrake.gastspiel.rath.li/b/Ab9-z_Y","seenAs":"httpsÖ--kiosk.datenkrake.gastspiel.rath.li-b-Ab9ßy?Z","keys":["KeyH:h","KeyT:t","KeyT:t","KeyP:p","KeyS:s","+ShiftLeft","+Semicolon:Ö","Slash:-","Slash:-","KeyK:k","KeyI:i","KeyO:o","KeyS:s","KeyK:k","Period:.","KeyD:d","KeyA:a","KeyT:t","KeyE:e","KeyN:n","KeyK:k","KeyR:r","KeyA:a","KeyK:k","KeyE:e","Period:.","KeyG:g","KeyA:a","KeyS:s","KeyT:t","KeyS:s","KeyP:p","KeyI:i","KeyE:e","KeyL:l","Period:.","KeyR:r","KeyA:a","KeyT:t","KeyH:h","Period:.","KeyL:l","KeyI:i","Slash:-","KeyB:b","Slash:-","+ShiftLeft","+KeyA:A","KeyB:b","Digit9:9","Minus:ß","KeyZ:y","+ShiftLeft","+Minus:?","+ShiftLeft","+KeyY:Z"]},
  {"expected":"#@!?&=+*()[]{}<>;'\"","seenAs":"§\"!_/()=ü+Ü*;:öäÄ","keys":["+ShiftLeft","+Digit3:§","+ShiftLeft","+Digit2:\"","+ShiftLeft","+Digit1:!","+ShiftLeft","+Slash:_","+ShiftLeft","+Digit7:/","Equal:Dead","+ShiftLeft","+Equal:Dead","+ShiftLeft","+Digit8:(","+ShiftLeft","+Digit9:)","+ShiftLeft","+Digit0:=","BracketLeft:ü","BracketRight:+","+ShiftLeft","+BracketLeft:Ü","+ShiftLeft","+BracketRight:*","+ShiftLeft","+Comma:;","+ShiftLeft","+Period::","Semicolon:ö","Quote:ä","+ShiftLeft","+Quote:Ä"]},
  {"expected":null,"seenAs":"DKß0001","keys":["+ShiftLeft","+KeyD:D","+ShiftLeft","+KeyK:K","Minus:ß","Digit0:0","Digit0:0","Digit0:0","Digit1:1"]},
  {"expected":null,"seenAs":"0001","keys":["Digit0:0","Digit0:0","Digit0:0","Digit1:1"]},
  {"expected":null,"seenAs":"httpsÖ--kiosk.datenkrake.gastspiel.rath.li-badge-DKß0001","keys":["KeyH:h","KeyT:t","KeyT:t","KeyP:p","KeyS:s","+ShiftLeft","+Semicolon:Ö","Slash:-","Slash:-","KeyK:k","KeyI:i","KeyO:o","KeyS:s","KeyK:k","Period:.","KeyD:d","KeyA:a","KeyT:t","KeyE:e","KeyN:n","KeyK:k","KeyR:r","KeyA:a","KeyK:k","KeyE:e","Period:.","KeyG:g","KeyA:a","KeyS:s","KeyT:t","KeyS:s","KeyP:p","KeyI:i","KeyE:e","KeyL:l","Period:.","KeyR:r","KeyA:a","KeyT:t","KeyH:h","Period:.","KeyL:l","KeyI:i","Slash:-","KeyB:b","KeyA:a","KeyD:d","KeyG:g","KeyE:e","Slash:-","+ShiftLeft","+KeyD:D","+ShiftLeft","+KeyK:K","Minus:ß","Digit0:0","Digit0:0","Digit0:0","Digit1:1"]},
  {"expected":null,"seenAs":"httpsÖ--kiosk.datenkrake.gastspiel.rath.li-badge-DKß0001","keys":["KeyH:h","KeyT:t","KeyT:t","KeyP:p","KeyS:s","+ShiftLeft","+Semicolon:Ö","Slash:-","Slash:-","KeyK:k","KeyI:i","KeyO:o","KeyS:s","KeyK:k","Period:.","KeyD:d","KeyA:a","KeyT:t","KeyE:e","KeyN:n","KeyK:k","KeyR:r","KeyA:a","KeyK:k","KeyE:e","Period:.","KeyG:g","KeyA:a","KeyS:s","KeyT:t","KeyS:s","KeyP:p","KeyI:i","KeyE:e","KeyL:l","Period:.","KeyR:r","KeyA:a","KeyT:t","KeyH:h","Period:.","KeyL:l","KeyI:i","Slash:-","KeyB:b","KeyA:a","KeyD:d","KeyG:g","KeyE:e","Slash:-","+ShiftLeft","+KeyD:D","+ShiftLeft","+KeyK:K","Minus:ß","Digit0:0","Digit0:0","Digit0:0","Digit1:1"]},
];

function replay(keys: string[]): string {
  let out = "";
  for (const k of keys) {
    const shift = k.startsWith("+");
    const [code, key = code.startsWith("Shift") ? "Shift" : "Unidentified"] = (shift ? k.slice(1) : k).split(/:(.*)/s);
    const ch = scannerChar({ code: code!, key, shiftKey: shift, ctrlKey: false, metaKey: false, altKey: false });
    if (ch !== null) out += ch;
  }
  return out;
}

test("every recorded scan comes out exactly as encoded", () => {
  for (const r of RECORDING.filter((r) => r.expected)) assert.equal(replay(r.keys), r.expected);
});

test("the badge examples read as DK-0001, not DKß0001", () => {
  const got = RECORDING.filter((r) => !r.expected).map((r) => replay(r.keys));
  assert.deepEqual(got, [
    "DK-0001",
    "0001",
    "https://kiosk.datenkrake.gastspiel.rath.li/badge/DK-0001",
    "https://kiosk.datenkrake.gastspiel.rath.li/badge/DK-0001",
  ]);
});

test("modifiers, Enter and ctrl combos are not part of a code", () => {
  const base = { shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };
  assert.equal(scannerChar({ ...base, code: "ShiftLeft", key: "Shift" }), null);
  assert.equal(scannerChar({ ...base, code: "Enter", key: "Enter" }), null);
  assert.equal(scannerChar({ ...base, code: "KeyV", key: "v", ctrlKey: true }), null);
  assert.equal(scannerChar({ ...base, code: "Numpad7", key: "7" }), "7");
  assert.equal(scannerChar({ ...base, code: "", key: "x" }), "x");
});
