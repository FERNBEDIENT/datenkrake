// Shared recency tracking for the kiosk quiz games. The kiosk edge-caches the
// rendered page, so the server's "fresh draw per visit" can be the identical
// payload on every load until the cache expires — without this, a reload or a
// "Nochmal" replays the same questions. We remember the video IDs played so far
// (per game) in localStorage and float not-yet-seen rounds to the front, so a
// play-through works through the whole pool before anything repeats. Once the
// pool is exhausted we forget the history and start a fresh cycle. Mirrors the
// duelSeen mechanism in ViewDuel, generalised to any keyed round list.

// Big enough to hold a whole pool (the games cap out well under this), so the
// reset only fires once every round really has been played.
const SEEN_CAP = 500;

function storageKey(game: string): string {
  return `quizSeen:${game}`;
}

function load(game: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(game)) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function save(game: string, ids: string[]): void {
  try {
    localStorage.setItem(storageKey(game), JSON.stringify(ids.slice(-SEEN_CAP)));
  } catch {
    /* private mode / quota — recency is best-effort */
  }
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// Order `keys` (one stable id per round) so rounds whose id isn't in `seen` come
// first, the rest (already played by this player) shuffled behind them. Pure: no
// persistence — the gated games get their `seen` set from the DB (cross-device) and
// persist new plays via the gate's markSeen, so this just decides display order.
// When everything has been seen the player still gets a full shuffle (a repeat)
// rather than an empty board.
export function orderUnseenFirst(keys: string[], seen: ReadonlySet<string>): number[] {
  const idx = keys.map((_, i) => i);
  const unseen = idx.filter((i) => !seen.has(keys[i]!));
  const rest = idx.filter((i) => seen.has(keys[i]!));
  return [...shuffle(unseen), ...shuffle(rest)];
}

export type Dealt = {
  // Round indices ordered fresh-first; feed straight into the existing window logic.
  order: number[];
  // The seen history to carry forward (reset to [] when the pool was exhausted).
  seen: string[];
};

// Deal a fresh order over `keys` (one stable id per round, e.g. videoId), putting
// rounds whose id isn't in `seen` first. When every round has been seen, the
// history is cleared so the next cycle reshuffles the whole pool. Persists the
// (possibly reset) history before returning.
export function dealFresh(game: string, keys: string[], seen: string[]): Dealt {
  const seenSet = new Set(seen);
  const idx = keys.map((_, i) => i);
  const unseen = idx.filter((i) => !seenSet.has(keys[i]!));

  if (unseen.length === 0) {
    save(game, []);
    return { order: shuffle(idx), seen: [] };
  }

  const rest = idx.filter((i) => seenSet.has(keys[i]!));
  save(game, seen);
  return { order: [...shuffle(unseen), ...shuffle(rest)], seen };
}

// Read the stored history for a game (call once after mount, before dealFresh).
export function loadSeen(game: string): string[] {
  return load(game);
}

// Record that some round ids were just played (most recent last) and persist.
export function recordSeen(game: string, prev: string[], ids: string[]): string[] {
  let cur = prev;
  for (const id of ids) cur = [...cur.filter((x) => x !== id), id];
  cur = cur.slice(-SEEN_CAP);
  save(game, cur);
  return cur;
}
