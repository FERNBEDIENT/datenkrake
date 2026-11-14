"use client";

// Which DMX light belongs to this screen (Einstellungen → System → Anzeige →
// Licht). Each kiosk shows only its own light in the "Lichter" card; phones and
// laptops without an assignment don't show the card at all. Kept in
// localStorage per device like the other Anzeige settings (kioskDisplay.ts),
// but not reset with them: it describes where the screen stands, not how it looks.

import { useSyncExternalStore } from "react";

const KEY = "kioskLight";
const EVENT = "kiosk-light";

function read(): string | null {
  try {
    const v = localStorage.getItem(KEY);
    return v && v.startsWith("light.") ? v : null;
  } catch {
    return null;
  }
}

export function setDeviceLight(entityId: string | null) {
  try {
    if (entityId) localStorage.setItem(KEY, entityId);
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: nothing to remember
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// null on the server and on devices without a light.
export function useDeviceLight(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
