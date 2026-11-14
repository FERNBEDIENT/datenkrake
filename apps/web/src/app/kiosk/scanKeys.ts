// The badge scanners are USB keyboard wedges that "type" codes on a US layout:
// they send the key *positions* a US keyboard would use. The kiosk boxes run
// with a German layout, so reading KeyboardEvent.key garbles the code (y/z
// swapped, "-" → "ß", "/" → "-", ":" → "Ö", "=" and "+" lost as dead keys;
// DK-0001 arrived as DKß0001). KeyboardEvent.code is the physical key and
// doesn't depend on the OS layout, so a scanned code is rebuilt from it with
// the US table below. Verified key by key against a real scanner
// (scanKeys.test.ts replays that recording).
//
// If a scanner is ever switched to a German keyboard layout in its own
// settings, this has to go the other way; keep them on US (the default).

const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const DIGITS_SHIFT = ")!@#$%^&*(";

// code → [plain, with shift] on a US keyboard
const US: Record<string, [string, string]> = {
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  IntlBackslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Backquote: ["`", "~"],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
  Space: [" ", " "],
  NumpadDecimal: [".", "."],
  NumpadAdd: ["+", "+"],
  NumpadSubtract: ["-", "-"],
  NumpadMultiply: ["*", "*"],
  NumpadDivide: ["/", "/"],
};

type KeyLike = Pick<KeyboardEvent, "key" | "code" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">;

// The character a US-layout scanner meant with this keystroke, or null for keys
// that aren't part of a code (Shift, Enter, ctrl/alt combos, …).
export function scannerChar(e: KeyLike): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const c = e.code;
  if (c.length === 4 && c.startsWith("Key")) {
    const l = c[3]!.toLowerCase();
    if (LETTERS.includes(l)) return e.shiftKey ? l.toUpperCase() : l;
  }
  if (c.length === 6 && c.startsWith("Digit")) {
    const d = c[5]!;
    return e.shiftKey ? DIGITS_SHIFT[Number(d)]! : d;
  }
  if (c.length === 7 && c.startsWith("Numpad") && c[6]! >= "0" && c[6]! <= "9") return c[6]!;
  const m = US[c];
  if (m) return e.shiftKey ? m[1] : m[0];
  // No or an unknown physical code (virtual keyboards, synthetic events): fall
  // back to the typed character. Shift, Enter etc. have longer names → null.
  return e.key.length === 1 ? e.key : null;
}
