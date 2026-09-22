import { sql, type DB } from "@datenkrake/db";
import { getHiddenChannelIds } from "./channel-visibility.js";

// Hand-tuned channel rules for the kiosk games (see the per-game compute modules
// for where they hook in):
//
// - BLOCKED channels never appear in any game — not as a round's video, not as a
//   quiz decoy.
// - FORCED channels' videos are always game-eligible: the quality gates (age,
//   minimum views, clear-winner margins, no-Shorts, …) don't apply to them, their
//   videos are pulled to the front of every candidate sample, and each deal
//   reserves a slice for them (mixWithForced). Structural requirements still hold —
//   a game can only use a video that has the data the game is built from (A/B
//   variants, a captured launch curve, enough comments, a detected sponsor, …).
export const GAME_BLOCKED_CHANNELS: string[] = ["UC-5KmnMSdcO0w1ignxi4Ofw"];
export const GAME_FORCED_CHANNELS: string[] = ["UCXHn09U_ix_Lk4URSoAiDig"];

// The lists as SQL ARRAY[...] literals for `= ANY(...)` / `<> ALL(...)`. Inlined
// via sql.raw because the driver binds a JS array parameter as a plain string
// ("malformed array literal"); the ids are code constants, single-quoted and
// escaped, so raw interpolation is safe.
function pgTextArray(xs: string[]) {
  if (xs.length === 0) return sql.raw(`ARRAY[]::text[]`);
  return sql.raw(`ARRAY[${xs.map((x) => `'${x.replace(/'/g, "''")}'`).join(",")}]::text[]`);
}
export const FORCED_CHANNELS_SQL = pgTextArray(GAME_FORCED_CHANNELS);

// Channels blocked from the games: the hardcoded list above plus everything the
// operator has hidden from the kiosk (kiosk_channel_config). Hiding wins over
// forcing — blocking is a hard WHERE, forcing only relaxes the quality gates —
// so a channel that is both simply never shows up.
export async function blockedChannelIds(db: DB): Promise<Set<string>> {
  return new Set([...GAME_BLOCKED_CHANNELS, ...(await getHiddenChannelIds(db))]);
}

// The block list as an ARRAY[...]::text[] literal, for `<> ALL(...)`. Async
// because the kiosk-hidden half lives in the database; the old module-level
// BLOCKED_CHANNELS_SQL constant is gone on purpose, so the type checker points
// at every call site that still needs converting.
export async function blockedChannelsSql(db: DB) {
  return pgTextArray([...(await blockedChannelIds(db))]);
}

export function isForcedChannel(id: string | null | undefined): boolean {
  return id != null && GAME_FORCED_CHANNELS.includes(id);
}

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

// At most this fraction of a deal is reserved for forced channels, so they are
// always represented without taking a game over.
const FORCED_SHARE = 4;

// Pick `limit` items with forced-channel items guaranteed in (up to 1/FORCED_SHARE
// of the deal, fewer if the channel has less material), the rest drawn from the
// whole pool, and the final order shuffled. Items beyond the reserved slice still
// compete normally, so a forced channel is never *only* in its reserved seats.
export function mixWithForced<T>(items: T[], isForced: (x: T) => boolean, limit: number): T[] {
  const reserved = shuffle(items.filter(isForced)).slice(
    0,
    Math.max(1, Math.ceil(limit / FORCED_SHARE)),
  );
  const taken = new Set(reserved);
  const rest = shuffle(items.filter((x) => !taken.has(x)));
  return shuffle([...reserved, ...rest.slice(0, Math.max(0, limit - reserved.length))]);
}
