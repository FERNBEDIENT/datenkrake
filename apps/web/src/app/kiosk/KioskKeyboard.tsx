"use client";

import { useEffect, useLayoutEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { Glyph } from "./KioskPanels";
import { DEFAULT_PREFS, readPrefs, subscribeDisplay } from "./kioskDisplay";

// ---------------------------------------------------------------------------
// On-screen keyboard for the touch TV (Einstellungen → System → Anzeige →
// Bildschirmtastatur). Docked across the bottom of the whole kiosk whenever a
// text field inside it has focus; the kiosk gets padding-bottom = keyboard
// height (--osk-h), so the content column shrinks instead of being covered, and
// fixed dialogs centre in the space above it.
//
// Built for a portrait 55" screen: every size is in cqw of the keyboard, so the
// keys are a fixed share of the screen width whatever the kiosk scale; on a
// landscape screen the key block is capped by the viewport height. The preview
// line on top echoes the field, which can be a metre above the keys.
//
// Keys commit on release inside the key and never take focus (pointerdown is
// prevented), so the field keeps its caret. Text goes in through execCommand,
// which fires real input events that React's onChange picks up.
// ---------------------------------------------------------------------------

// MDI paths, verbatim from @mdi/js.
const K = {
  shift: "M16,13V21H8V13H2L12,3L22,13H16M7,11H10V19H14V11H17L12,6L7,11Z", // arrow-up-bold-outline
  shiftOn: "M15,20H9V12H4.16L12,4.16L19.84,12H15V20Z", // arrow-up-bold
  caps: "M15,14V8H17.17L12,2.83L6.83,8H9V14H15M12,0L22,10H17V16H7V10H2L12,0M7,18H17V24H7V18M15,20H9V22H15V20Z", // apple-keyboard-caps
  back: "M19,15.59L17.59,17L14,13.41L10.41,17L9,15.59L12.59,12L9,8.41L10.41,7L14,10.59L17.59,7L19,8.41L15.41,12L19,15.59M22,3A2,2 0 0,1 24,5V19A2,2 0 0,1 22,21H7C6.31,21 5.77,20.64 5.41,20.11L0,12L5.41,3.88C5.77,3.35 6.31,3 7,3H22M22,5H7L2.28,12L7,19H22V5Z", // backspace-outline
  hide: "M12,23L16,19H8M19,8H17V6H19M19,11H17V9H19M16,8H14V6H16M16,11H14V9H16M16,15H8V13H16M7,8H5V6H7M7,11H5V9H7M8,9H10V11H8M8,6H10V8H8M11,9H13V11H11M11,6H13V8H11M20,3H4C2.89,3 2,3.89 2,5V15A2,2 0 0,0 4,17H20A2,2 0 0,0 22,15V5C22,3.89 21.1,3 20,3Z", // keyboard-close
  clear: "M12,2C17.53,2 22,6.47 22,12C22,17.53 17.53,22 12,22C6.47,22 2,17.53 2,12C2,6.47 6.47,2 12,2M15.59,7L12,10.59L8.41,7L7,8.41L10.59,12L7,15.59L8.41,17L12,13.41L15.59,17L17,15.59L13.41,12L17,8.41L15.59,7Z", // close-circle
  search: "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z", // magnify
  check: "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",
  arrow: "M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z", // arrow-right
  ret: "M19,7V11H5.83L9.41,7.41L8,6L2,12L8,18L9.41,16.58L5.83,13H21V7H19Z", // keyboard-return
};

// Rows are 22-unit grids: a plain key is 2 units, so 11 keys fill a row.
type Key =
  | { t: "char"; c: string }
  | { t: "shift" | "back" | "layer" | "space" | "enter"; w: number };

const chars = (s: string): Key[] => [...s].map((c) => ({ t: "char", c }));

// German QWERTZ with ä ö ü ß on the main layer; @ and . next to space because
// YouTube handles and words with dots are what people type here.
const ABC: Key[][] = [
  chars("1234567890ß"),
  chars("qwertzuiopü"),
  chars("asdfghjklöä"),
  [{ t: "shift", w: 3 }, ...chars("yxcvbnm-"), { t: "back", w: 3 }],
  [{ t: "layer", w: 3 }, { t: "char", c: "@" }, { t: "space", w: 10 }, { t: "char", c: "." }, { t: "enter", w: 5 }],
];
const SYM: Key[][] = [
  chars("1234567890%"),
  chars("@#€&_-+()/*"),
  chars("!?:;\"'=<>[]"),
  [...chars("{}\\$§^~|°"), { t: "back", w: 4 }],
  [{ t: "layer", w: 3 }, { t: "char", c: "," }, { t: "space", w: 10 }, { t: "char", c: "." }, { t: "enter", w: 5 }],
];

type Field = HTMLInputElement | HTMLTextAreaElement;
const TEXT_TYPES = new Set(["text", "search", "email", "url", "tel", "password", "number"]);

function asField(el: EventTarget | null): Field | null {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return null;
  if (el instanceof HTMLInputElement && !TEXT_TYPES.has(el.type)) return null;
  if (el.readOnly || el.disabled || !el.closest(".kiosk") || el.closest(".k-osk")) return null;
  return el;
}

// Fallback for when execCommand refuses: set the value through the native
// setter (React ignores plain assignments to controlled inputs) and fire input.
function setValue(el: Field, v: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, v);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

function caretOf(el: Field): [number, number] {
  const n = el.value.length;
  return [el.selectionStart ?? n, el.selectionEnd ?? n]; // null for number/email inputs
}

function insertText(el: Field, text: string) {
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  if (document.execCommand("insertText", false, text)) return;
  const [a, b] = caretOf(el);
  const v = el.value.slice(0, a) + text + el.value.slice(b);
  if (el.maxLength > 0 && v.length > el.maxLength) return;
  setValue(el, v);
  try {
    el.setSelectionRange(a + text.length, a + text.length);
  } catch {
    // number/email inputs have no selection API
  }
}

function deleteBack(el: Field) {
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  if (document.execCommand("delete")) return;
  const [a, b] = caretOf(el);
  if (a === b && a === 0) return;
  const from = a === b ? a - 1 : a;
  setValue(el, el.value.slice(0, from) + el.value.slice(b));
  try {
    el.setSelectionRange(from, from);
  } catch {
    // see insertText
  }
}

function clearField(el: Field) {
  if (!el.value) return;
  el.select();
  if (!document.execCommand("delete")) setValue(el, "");
}

// Enter: a newline in a textarea; otherwise a synthetic Enter keydown (what the
// badge-name field listens for), then the form's submit if nobody handled it,
// then the keyboard closes so the results aren't hidden behind it.
function pressEnter(el: Field) {
  if (el instanceof HTMLTextAreaElement) {
    insertText(el, "\n");
    return;
  }
  const init = { key: "Enter", code: "Enter", bubbles: true, cancelable: true };
  const down = new KeyboardEvent("keydown", init);
  el.dispatchEvent(down);
  el.dispatchEvent(new KeyboardEvent("keyup", init));
  if (!down.defaultPrevented && el.form) el.form.requestSubmit();
  el.blur();
}

function enterKey(el: Field): { label: string; d: string } {
  if (el instanceof HTMLTextAreaElement) return { label: "", d: K.ret };
  switch (el.enterKeyHint || (el.type === "search" ? "search" : "")) {
    case "search":
      return { label: "Suchen", d: K.search };
    case "go":
      return { label: "Los", d: K.arrow };
    case "next":
      return { label: "Weiter", d: K.arrow };
    case "send":
      return { label: "Senden", d: K.arrow };
    default:
      return { label: "OK", d: K.check };
  }
}

const REPEAT_DELAY_MS = 450;
const REPEAT_EVERY_MS = 70;

export function KioskKeyboard() {
  const prefs = useSyncExternalStore(subscribeDisplay, readPrefs, () => DEFAULT_PREFS);
  const enabled = prefs.keyboard;
  const [field, setField] = useState<Field | null>(null);
  const [shift, setShift] = useState<"off" | "once" | "lock">("off");
  const [layer, setLayer] = useState<"abc" | "sym">("abc");
  const [pressed, setPressed] = useState<string | null>(null);
  // the preview reads the field's live value/caret; this re-renders after edits
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const lastShiftTap = useRef(0);
  const repeat = useRef<{ wait?: number; tick?: number; fired: boolean }>({ fired: false });
  const rootRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLSpanElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);

  // Follow focus: any text field inside the kiosk opens the keyboard; focus
  // leaving to something that isn't a text field closes it.
  useEffect(() => {
    if (!enabled) {
      setField(null);
      return;
    }
    const pick = (el: EventTarget | null) => {
      const f = asField(el);
      if (f) setField(f);
      return f !== null;
    };
    pick(document.activeElement); // e.g. the autoFocus'ed badge-name field
    const onIn = (e: FocusEvent) => void pick(e.target);
    const onOut = () => {
      // focus may be moving to another field; decide once it has landed
      setTimeout(() => {
        if (!pick(document.activeElement)) setField(null);
      }, 0);
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, [enabled]);

  // A field removed while focused (page change, dialog closed) fires no blur.
  useEffect(() => {
    if (!field) return;
    const t = window.setInterval(() => {
      if (!field.isConnected || document.activeElement !== field) setField(asField(document.activeElement));
    }, 400);
    return () => clearInterval(t);
  }, [field]);

  // Keep the system keyboard (GNOME OSK, Android, …) from opening on top.
  useEffect(() => {
    if (!field || field.hasAttribute("inputmode")) return;
    field.setAttribute("inputmode", "none");
    return () => field.removeAttribute("inputmode");
  }, [field]);

  // Echo typing that doesn't come from these keys (hardware keyboard, caret taps).
  useEffect(() => {
    if (!field) return;
    field.addEventListener("input", refresh);
    document.addEventListener("selectionchange", refresh);
    return () => {
      field.removeEventListener("input", refresh);
      document.removeEventListener("selectionchange", refresh);
    };
  }, [field]);

  const open = field !== null;

  // Reserve the keyboard's height at the bottom of the kiosk, then bring the
  // field back into view in the now shorter content column.
  useLayoutEffect(() => {
    const el = rootRef.current;
    const kiosk = el?.closest<HTMLElement>(".kiosk");
    if (!el || !kiosk) return;
    const set = () => kiosk.style.setProperty("--osk-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      kiosk.style.removeProperty("--osk-h");
    };
  }, [open]);

  useEffect(() => {
    if (!field) return;
    const raf = requestAnimationFrame(() => field.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(raf);
  }, [field]);

  // Keep the caret visible in a long preview.
  useLayoutEffect(() => {
    const box = previewRef.current;
    const caret = caretRef.current;
    if (!box || !caret) return;
    const pad = box.clientWidth * 0.08;
    if (caret.offsetLeft > box.scrollLeft + box.clientWidth - pad) box.scrollLeft = caret.offsetLeft - box.clientWidth + pad;
    else if (caret.offsetLeft < box.scrollLeft + pad) box.scrollLeft = Math.max(0, caret.offsetLeft - pad);
  });

  useEffect(() => () => stopRepeat(), []);

  if (!field) return null;
  const f = field;

  function stopRepeat() {
    clearTimeout(repeat.current.wait);
    clearInterval(repeat.current.tick);
  }

  function act(k: Key) {
    switch (k.t) {
      case "char": {
        const c = shift !== "off" && k.c !== "ß" ? k.c.toUpperCase() : k.c;
        insertText(f, c);
        if (shift === "once") setShift("off");
        break;
      }
      case "space":
        insertText(f, " ");
        break;
      case "back":
        deleteBack(f);
        break;
      case "shift": {
        // tap: next letter capital; double tap: caps lock; tap again: off
        const now = performance.now();
        const quick = now - lastShiftTap.current < 400;
        lastShiftTap.current = now;
        setShift(shift === "off" ? "once" : shift === "once" && quick ? "lock" : "off");
        break;
      }
      case "layer":
        setLayer(layer === "abc" ? "sym" : "abc");
        break;
      case "enter":
        pressEnter(f);
        return;
    }
    refresh();
  }

  function down(id: string, k: Key, e: React.PointerEvent) {
    e.preventDefault(); // keeps focus (and the caret) in the field
    setPressed(id);
    if (k.t === "back") {
      stopRepeat();
      repeat.current.fired = false;
      repeat.current.wait = window.setTimeout(() => {
        repeat.current.tick = window.setInterval(() => {
          repeat.current.fired = true;
          deleteBack(f);
          refresh();
        }, REPEAT_EVERY_MS);
      }, REPEAT_DELAY_MS);
    }
  }

  function up(k: Key, e: React.PointerEvent<HTMLButtonElement>) {
    setPressed(null);
    stopRepeat();
    if (k.t === "back" && repeat.current.fired) return; // the hold already deleted
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) act(k);
  }

  function cancel() {
    setPressed(null);
    stopRepeat();
  }

  const rows = layer === "abc" ? ABC : SYM;
  const enter = enterKey(f);
  const value = f.value;
  const shown = f.type === "password" ? "•".repeat(value.length) : value;
  const caret = Math.min(caretOf(f)[0], shown.length);

  function keyView(k: Key): { cls: string; content: React.ReactNode; label: string } {
    switch (k.t) {
      case "char": {
        const c = shift !== "off" && k.c !== "ß" ? k.c.toUpperCase() : k.c;
        return { cls: "", content: c, label: c };
      }
      case "space":
        return { cls: "space", content: "Leerzeichen", label: "Leerzeichen" };
      case "back":
        return { cls: "mod", content: <Glyph d={K.back} />, label: "Löschen" };
      case "shift":
        return {
          cls: `mod ${shift === "once" ? "on" : shift === "lock" ? "lock" : ""}`,
          content: <Glyph d={shift === "lock" ? K.caps : shift === "once" ? K.shiftOn : K.shift} />,
          label: shift === "lock" ? "Feststelltaste aus" : "Umschalt",
        };
      case "layer":
        return { cls: "mod", content: layer === "abc" ? "?123" : "ABC", label: layer === "abc" ? "Zahlen und Zeichen" : "Buchstaben" };
      case "enter":
        return {
          cls: "action",
          content: (
            <>
              <Glyph d={enter.d} />
              {enter.label && <span>{enter.label}</span>}
            </>
          ),
          label: enter.label || "Neue Zeile",
        };
    }
  }

  return (
    <div className="k-osk" ref={rootRef} role="group" aria-label="Bildschirmtastatur" onPointerDown={(e) => e.preventDefault()}>
      <div className="k-osk-inner">
        <div className="k-osk-body">
          <div className="k-osk-bar">
            <span className="k-osk-field" ref={previewRef} aria-hidden="true">
              {shown.slice(0, caret)}
              <span className="k-osk-caret" ref={caretRef} />
              {shown.slice(caret)}
              {!value && <span className="k-osk-ph">{f.placeholder || f.getAttribute("aria-label") || ""}</span>}
            </span>
            <button
              type="button"
              tabIndex={-1}
              className="k-osk-bar-btn"
              aria-label="Feld leeren"
              disabled={!value}
              onPointerUp={() => {
                clearField(f);
                refresh();
              }}
            >
              <Glyph d={K.clear} />
            </button>
            <button type="button" tabIndex={-1} className="k-osk-bar-btn" aria-label="Tastatur ausblenden" onPointerUp={() => f.blur()}>
              <Glyph d={K.hide} />
            </button>
          </div>
          {rows.map((row, ri) => (
            <div className="k-osk-row" key={`${layer}-${ri}`}>
              {row.map((k, ki) => {
                const id = `${layer}-${ri}-${ki}`;
                const v = keyView(k);
                const w = k.t === "char" ? 2 : k.w;
                return (
                  <button
                    key={id}
                    type="button"
                    tabIndex={-1}
                    className={`k-osk-key ${v.cls} ${pressed === id ? "pressed" : ""}`}
                    style={w === 2 ? undefined : { gridColumn: `span ${w}` }}
                    aria-label={v.label}
                    onPointerDown={(e) => down(id, k, e)}
                    onPointerUp={(e) => up(k, e)}
                    onPointerCancel={cancel}
                    onPointerLeave={() => pressed === id && cancel()}
                  >
                    {v.content}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
