// Per-device UI scale for the kiosk (Einstellungen → System → Anzeige). Kept in
// localStorage so each screen — the touch TV, a laptop, a phone — keeps its own
// value across reloads; the kiosk HTML is edge-cached by nginx, so it can't come
// from the server. Applied as CSS zoom on .kiosk through the --kiosk-scale
// custom property, set by a <style id="kiosk-scale"> in <head>: an inline style
// on <html> would break hydration of the root layout, while React 19 skips
// unknown nodes in <head>. No React imports here: the server layout pulls in
// SCALE_BOOT_SCRIPT.

export const SCALE_KEY = "kioskScale";
const STYLE_ID = "kiosk-scale";

// Chrome's Ctrl+/Ctrl- zoom ladder, which the −/+ buttons step through.
export const SCALE_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const MIN = SCALE_STEPS[0]!;
const MAX = SCALE_STEPS[SCALE_STEPS.length - 1]!;

// Runs inline ahead of the kiosk markup so a scaled screen doesn't flash at
// 100 % until React hydrates. Same effect as applyScale().
export const SCALE_BOOT_SCRIPT = `try{var s=+localStorage.getItem(${JSON.stringify(SCALE_KEY)});if(s>=${MIN}&&s<=${MAX}){var e=document.createElement("style");e.id=${JSON.stringify(STYLE_ID)};e.textContent=":root{--kiosk-scale:"+s+"}";document.head.appendChild(e)}}catch(e){}`;

export function readScale(): number {
  try {
    const v = Number(localStorage.getItem(SCALE_KEY));
    return v >= MIN && v <= MAX ? v : 1;
  } catch {
    return 1;
  }
}

export function applyScale(s: number) {
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = `:root{--kiosk-scale:${s}}`;
}

const EVENT = "kiosk-scale";

// Persist + apply, and tell subscribers (useSyncExternalStore) about it.
export function setScale(s: number) {
  const v = Math.min(MAX, Math.max(MIN, s));
  try {
    localStorage.setItem(SCALE_KEY, String(v));
  } catch {
    // storage blocked: still scale this page view
  }
  applyScale(v);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeScale(cb: () => void) {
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
