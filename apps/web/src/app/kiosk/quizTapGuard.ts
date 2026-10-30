"use client";

// Double taps on the touch TV: the second tap of a double tap on "Nächste Runde"
// lands on whatever the next screen put under the finger, e.g. a card of the next
// round. useTapGuard returns a check that stays false for `ms` after `key` changes
// (and after mount); handlers drop taps while it's false. The targets keep their
// look, so nothing flickers between rounds.

import { useCallback, useLayoutEffect, useRef } from "react";

export function useTapGuard(key: unknown, ms = 400): () => boolean {
  const sinceRef = useRef(0);
  // layout effect: stamped in the commit that shows the new targets, before any
  // later tap can be handled
  useLayoutEffect(() => {
    sinceRef.current = performance.now();
  }, [key]);
  return useCallback(() => performance.now() - sinceRef.current >= ms, [ms]);
}
