"use client";

import { useEffect, useRef, useState } from "react";

// Return-to-start for the touchscreen. When nobody has touched the kiosk for
// IDLE_MS and the screen isn't already at its start state, the shell asks "Noch
// da?" for WARN_S seconds, then resets. Any touch, key (the badge scanner types),
// wheel, input or scroll counts as activity, and so does typing on the on-screen
// keyboard, which is made of pointer events.
export const IDLE_MS = 120_000;
export const WARN_S = 15;

const EVENTS = ["pointerdown", "keydown", "wheel", "input", "scroll"] as const;

// `left`: seconds left in the warning, or null while there is none. `stay`
// closes the warning (its scrim and button call it on tap).
export function useIdleReset(isDirty: () => boolean, reset: () => void) {
  const last = useRef(0);
  const dirty = useRef(isDirty);
  const onReset = useRef(reset);
  dirty.current = isDirty;
  onReset.current = reset;
  const [left, setLeft] = useState<number | null>(null);
  const shown = useRef(false);
  const show = (v: number | null) => {
    shown.current = v !== null;
    setLeft(v);
  };

  useEffect(() => {
    last.current = Date.now();
    const touch = () => {
      last.current = Date.now();
    };
    // capture: .k-content scrolls don't bubble, and a game may stop propagation
    const opts = { capture: true, passive: true } as const;
    for (const ev of EVENTS) window.addEventListener(ev, touch, opts);
    const tick = setInterval(() => {
      const idle = Date.now() - last.current;
      // a tap on the warning closes it through its own click; taking it away on
      // the pointerdown would let that click land on the page underneath
      if (shown.current && idle < 600) return;
      if (idle < IDLE_MS || !dirty.current()) {
        show(null);
        return;
      }
      const remain = WARN_S - Math.floor((idle - IDLE_MS) / 1000);
      if (remain > 0) {
        show(remain);
        return;
      }
      show(null);
      last.current = Date.now();
      onReset.current();
    }, 1000);
    return () => {
      for (const ev of EVENTS) window.removeEventListener(ev, touch, opts);
      clearInterval(tick);
    };
  }, []);

  const stay = () => {
    last.current = Date.now();
    show(null);
  };
  return { left, stay };
}
