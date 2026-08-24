"use client";

// The bridge each gated game uses to report its final result to the surrounding
// GameGate. Games are rendered as children of the gate (the server quiz page just
// composes the elements), so the result travels up via context rather than a prop —
// a server component can't hand a client child a function prop.

import { createContext, useContext } from "react";

// score = the game's headline number; max = its ceiling (null for open-ended games
// like the higher/lower streak); label = a short human string shown verbatim.
export type GameResult = { score: number; max: number | null; label: string };

type Report = (r: GameResult) => void;

// What the gate hands each game: how to report its result; how to switch over to
// the gate's result + leaderboard screen; the scanned player's code; and this
// player's already-seen item ids for the game (from the DB, so it's shared across
// kiosk devices) plus a way to mark new ones seen as they're played.
type GameCtx = {
  report: Report;
  showResults: () => void;
  playerCode: string | null;
  seen: string[];
  markSeen: (ids: string[]) => void;
};

const GameCompleteContext = createContext<GameCtx | null>(null);

export const GameCompleteProvider = GameCompleteContext.Provider;

// Games call this once, when they reach their end screen, with their result.
// Outside a gate it's a no-op, so a game still renders standalone (e.g. in tests).
// Reporting only records the score — the game stays on screen so the player can
// read its reveal / final screen; useShowResults switches to the gate's result view.
export function useGameComplete(): Report {
  return useContext(GameCompleteContext)?.report ?? (() => {});
}

// Switch to the gate's result + leaderboard screen. Null outside a gate — games use
// that to show their own "Nochmal spielen" button when rendered standalone, and the
// gate's "Ergebnis & Bestenliste" button when gated.
export function useShowResults(): (() => void) | null {
  return useContext(GameCompleteContext)?.showResults ?? null;
}

// The scanned player's code for the current run, or null outside a gate.
export function useGamePlayer(): string | null {
  return useContext(GameCompleteContext)?.playerCode ?? null;
}

// This player's seen-item history for the current game (so each video appears only
// once per game), and a marker to record new plays. The history is DB-backed and
// keyed by badge + game, so it follows the player across every kiosk device.
export function useGameSeen(): { seen: string[]; markSeen: (ids: string[]) => void } {
  const ctx = useContext(GameCompleteContext);
  return { seen: ctx?.seen ?? [], markSeen: ctx?.markSeen ?? (() => {}) };
}
