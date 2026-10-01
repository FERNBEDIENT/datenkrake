// Per-device display settings for the kiosk (Einstellungen → System → Anzeige):
// the UI scale plus a few show/hide toggles. Kept in localStorage so each screen
// — the touch TV, a laptop, a phone — keeps its own values across reloads; the
// kiosk HTML is edge-cached by nginx, so they can't come from the server.
//
// Everything is applied as CSS in one <style id="kiosk-display"> in <head>: the
// scale as the --kiosk-scale custom property (CSS zoom on .kiosk), each toggle
// as a fixed rule. Not as attributes/styles on <html>, which would break
// hydration of the root layout; React 19 skips unknown nodes in <head>. No React
// imports here: the server layout pulls in DISPLAY_BOOT_SCRIPT.

export const SCALE_KEY = "kioskScale";
const PREFS_KEY = "kioskDisplay";
const STYLE_ID = "kiosk-display";

// Chrome's Ctrl+/Ctrl- zoom ladder, which the −/+ buttons step through.
export const SCALE_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const MIN = SCALE_STEPS[0]!;
const MAX = SCALE_STEPS[SCALE_STEPS.length - 1]!;

// Each toggle's default and the CSS that applies while it's NOT at its default.
// Pure CSS, so the boot script can apply all of it before first paint.
// !important: Next may append route stylesheets after this <style>.
const PREFS = {
  clock: { def: true, css: ".k-clock-time,.k-clock-sep{display:none!important}" },
  seconds: { def: true, css: ".k-clock-sec{display:none!important}" },
  date: { def: true, css: ".k-clock-date,.k-clock-sep{display:none!important}" },
  channels: {
    def: true,
    css: ".k-nav+.k-side-divider,.k-side-label,.k-chan-list{display:none!important}.k-side-footer{margin-top:auto}",
  },
  subscribers: { def: true, css: ".k-chan-subs{display:none!important}" },
  badge: { def: true, css: ".k-foot-badge,.k-foot-badge-mini{display:none!important}" },
  reduceMotion: {
    def: false,
    css: ".kiosk *,.kiosk *::before,.kiosk *::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;transition-delay:0s!important;scroll-behavior:auto!important}",
  },
  hideCursor: { def: false, css: ".kiosk,.kiosk *{cursor:none!important}" },
  // behaviour, not CSS: KioskKeyboard reads it
  keyboard: { def: false, css: "" },
} satisfies Record<string, { def: boolean; css: string }>;

export type DisplayPref = keyof typeof PREFS;
export type DisplayPrefs = Record<DisplayPref, boolean>;

export const DEFAULT_PREFS = Object.fromEntries(
  Object.entries(PREFS).map(([k, p]) => [k, p.def]),
) as DisplayPrefs;

function displayCss(scale: number, prefs: DisplayPrefs): string {
  let css = `:root{--kiosk-scale:${scale}}`;
  for (const k of Object.keys(PREFS) as DisplayPref[]) {
    if (prefs[k] !== PREFS[k].def) css += PREFS[k].css;
  }
  return css;
}

// Runs inline ahead of the kiosk markup so a configured screen doesn't flash
// its defaults until React hydrates. Mirrors readScale/readPrefs + displayCss.
const BOOT_TABLE = Object.fromEntries(Object.entries(PREFS).map(([k, p]) => [k, [p.def, p.css]]));
export const DISPLAY_BOOT_SCRIPT = `try{var s=+localStorage.getItem(${JSON.stringify(SCALE_KEY)}),p={};try{p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)}))||{}}catch(e){}var T=${JSON.stringify(BOOT_TABLE)},c=":root{--kiosk-scale:"+(s>=${MIN}&&s<=${MAX}?s:1)+"}";for(var k in T)if(typeof p[k]=="boolean"&&p[k]!==T[k][0])c+=T[k][1];var e=document.createElement("style");e.id=${JSON.stringify(STYLE_ID)};e.textContent=c;document.head.appendChild(e)}catch(e){}`;

export function readScale(): number {
  try {
    const v = Number(localStorage.getItem(SCALE_KEY));
    return v >= MIN && v <= MAX ? v : 1;
  } catch {
    return 1;
  }
}

// useSyncExternalStore needs the same object back while nothing changed.
let cachedRaw: string | null | undefined;
let cachedPrefs: DisplayPrefs = DEFAULT_PREFS;

export function readPrefs(): DisplayPrefs {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PREFS_KEY);
  } catch {
    // storage blocked: defaults
  }
  if (raw === cachedRaw) return cachedPrefs;
  cachedRaw = raw;
  const next = { ...DEFAULT_PREFS };
  try {
    const stored = JSON.parse(raw ?? "{}") as Partial<Record<string, unknown>>;
    for (const k of Object.keys(PREFS) as DisplayPref[]) {
      if (typeof stored[k] === "boolean") next[k] = stored[k];
    }
  } catch {
    // corrupt value: defaults
  }
  cachedPrefs = next;
  return next;
}

// Write the current settings into the <style> (creating it on client-side
// navigation into the kiosk, where the boot script didn't run).
export function applyDisplay() {
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = displayCss(readScale(), readPrefs());
}

const EVENT = "kiosk-display";

function changed() {
  applyDisplay();
  window.dispatchEvent(new Event(EVENT));
}

export function setScale(s: number) {
  try {
    localStorage.setItem(SCALE_KEY, String(Math.min(MAX, Math.max(MIN, s))));
  } catch {
    // storage blocked: nothing to persist, and nothing to apply either
  }
  changed();
}

export function setPref(key: DisplayPref, value: boolean) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), [key]: value }));
  } catch {
    // storage blocked
  }
  changed();
}

export function resetDisplay() {
  try {
    localStorage.removeItem(SCALE_KEY);
    localStorage.removeItem(PREFS_KEY);
  } catch {
    // storage blocked
  }
  changed();
}

export function subscribeDisplay(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// The CSS zoom an element renders at (the kiosk scale inside .kiosk). Pointer
// events and getBoundingClientRect are in screen pixels, but the element's own
// layout — clientWidth, canvas drawing, position: fixed offsets — is in unzoomed
// CSS pixels, so pointer maths has to divide by this.
export function zoomOf(el: Element): number {
  const z = (el as Element & { currentCSSZoom?: number }).currentCSSZoom;
  if (z && z > 0) return z;
  const w = (el as HTMLElement).offsetWidth;
  return w ? el.getBoundingClientRect().width / w : 1;
}

// Pointer position relative to `el`, in el's own CSS pixels.
export function localPoint(el: Element, clientX: number, clientY: number) {
  const rect = el.getBoundingClientRect();
  const z = zoomOf(el);
  return { x: (clientX - rect.left) / z, y: (clientY - rect.top) / z };
}

// PIN in front of the Anzeige page, so convention visitors at the touch TV
// can't hide the clock or blow the UI up to 300 %. Checked in the browser
// against a salted hash, which keeps the digits out of the repo and the
// bundle; anyone with devtools could brute-force six digits, but the kiosk
// has neither devtools nor a keyboard.
export const PIN_LENGTH = 6;
const PIN_HASH = 4781874654847194;

// cyrb53 (public domain): small, sync, no secure-context requirement unlike
// crypto.subtle.
function cyrb53(str: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

export function checkPin(pin: string): boolean {
  return cyrb53(`kiosk-anzeige:${pin}`) === PIN_HASH;
}
