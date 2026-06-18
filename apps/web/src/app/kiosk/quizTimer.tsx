"use client";

// Shared "should the quiz round timer run?" flag. The toggle lives in the top app
// bar (next to the clock, quiz pages only) but the games that honour it are rendered
// as the shell's children, so the state rides a context provided by KioskShell.
// Persisted to localStorage so a wall display keeps the operator's choice across
// reloads. Defaults on; the games already hold their clocks until the first pick
// (see each game's `started` flag), so this only ever relaxes time pressure.

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const KEY = "kioskQuizTimer";

type Ctx = { enabled: boolean; setEnabled: (v: boolean) => void };

const QuizTimerContext = createContext<Ctx | null>(null);

export function QuizTimerProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(true);
  // Read the stored choice after mount so the SSR markup (always "on") matches the
  // first client render before we reconcile with localStorage.
  useEffect(() => {
    setEnabledState(localStorage.getItem(KEY) !== "0");
  }, []);
  function setEnabled(v: boolean) {
    setEnabledState(v);
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* private mode / quota — the toggle is best-effort */
    }
  }
  return (
    <QuizTimerContext.Provider value={{ enabled, setEnabled }}>{children}</QuizTimerContext.Provider>
  );
}

// Games read just the flag; if rendered outside a provider they default to timed.
export function useQuizTimer(): Ctx {
  return useContext(QuizTimerContext) ?? { enabled: true, setEnabled: () => {} };
}

// The toolbar control: a labelled switch that flips the round timer on or off.
export function QuizTimerSwitch() {
  const { enabled, setEnabled } = useQuizTimer();
  return (
    <label className="k-tswitch" title="Rundenzeit ein- oder ausschalten">
      <span className="k-tswitch-label">Timer</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => setEnabled(e.target.checked)}
      />
      <span className="k-tswitch-track" aria-hidden="true"><span className="k-tswitch-knob" /></span>
    </label>
  );
}
