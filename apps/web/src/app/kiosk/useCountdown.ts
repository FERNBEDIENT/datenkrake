import { useEffect, useRef, useState } from "react";

// A per-round countdown shared by the kiosk quiz games. It resets whenever
// `runKey` changes (a new round) and only ticks while `active` (i.e. the player
// still has a guess to make); when it reaches zero it fires `onExpire` once.
// Returns the seconds remaining as a float so callers can both render a whole
// number (Math.ceil) and flag the urgent final stretch (remaining <= 3).
export function useCountdown(
  seconds: number,
  runKey: string | number,
  active: boolean,
  onExpire: () => void,
): number {
  const [remaining, setRemaining] = useState(seconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setRemaining(seconds);
    if (!active) return;
    const end = Date.now() + seconds * 1000;
    let fired = false;
    const id = setInterval(() => {
      const left = Math.max(0, (end - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0 && !fired) {
        fired = true;
        clearInterval(id);
        onExpireRef.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds, runKey, active]);

  return remaining;
}
