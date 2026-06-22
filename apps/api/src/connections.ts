import { CONNECTION_GROUPS, type CuratedGroup } from "./connections-groups.js";

// "Verbindungen" — a NYT-Connections-style game. Categories come from a curated,
// hand-managed pool (connections-groups.ts), NOT from live data: pure co-occurrence
// stats produced too many semantically-loose groups to feel fair.
//
// Every curated group carries FIVE words. The board is square and grows with the band;
// the assembler samples that many words PER GROUP from the five:
//   band 1 (leicht) → 3 groups, 3 of 5 words each → 3×3 = 9 tiles
//   band 2 (mittel) → 4 groups, 4 of 5 words each → 4×4 = 16 tiles
//   band 3 (schwer) → 5 groups, all 5 words each  → 5×5 = 25 tiles
// Bands 1-3 are CUMULATIVE (leicht = rank 1, mittel = ranks 1-2, schwer = all), so easy
// categories also turn up at higher levels — a wider pool and an easy→hard gradient.
//
// Band 4 ("Nur Zahlen", extra-hard) is the exception: it is NOT cumulative and ignores a
// group's rank entirely. It draws only from groups whose every word contains a digit
// (ports, chmod octals, RAID levels, refresh rates, channels …), so the whole 5×5 board is
// nothing but bare numbers and code — no label-shaped word to anchor on.
//
// A word MAY appear in several groups in the pool, but the assembler only combines groups
// whose full five-word sets are pairwise disjoint, so within a puzzle every tile is unique
// and has exactly one home. The response carries puzzles for all bands (tagged via
// `rank`); the client filters by the chosen difficulty.

export type Rank = 1 | 2 | 3; // a group's intrinsic difficulty
export type Band = 1 | 2 | 3 | 4; // the selectable difficulty band (4 = "Nur Zahlen")
export type ConnGroup = { label: string; words: string[] };
export type ConnPuzzle = { id: string; rank: Band; groups: ConnGroup[]; tiles: string[] };
export type ConnectionsResp = { puzzles: ConnPuzzle[] };

const BANDS: Band[] = [1, 2, 3, 4];
const GROUP_WORDS = 5; // every curated group carries exactly five words
// Square board per band: N groups, N sampled words each. band 1 → 3, band 2 → 4, bands 3/4 → 5.
const SIZE: Record<Band, number> = { 1: 3, 2: 4, 3: 5, 4: 5 };

const norm = (s: string) => s.trim().toLowerCase();
const hasDigit = (s: string) => /\d/.test(s);

// Groups eligible for a band. Bands 1-3 are cumulative on intrinsic rank; band 4 ignores
// rank and keeps only groups whose every word carries a digit (the all-numbers board).
function eligible(band: Band): CuratedGroup[] {
  if (band === 4) return POOL.filter((g) => g.words.every(hasDigit));
  return POOL.filter((g) => g.rank <= band);
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// Validate the pool once at load: each group needs exactly five words, all distinct
// within the group. Cross-group duplicates are allowed (the assembler keeps them apart).
// Offending groups are dropped with a warning rather than crashing the API.
function validate(pool: CuratedGroup[]): CuratedGroup[] {
  const ok: CuratedGroup[] = [];
  for (const g of pool) {
    if (g.words.length !== GROUP_WORDS) {
      console.warn(`[connections] dropping "${g.label}": expected ${GROUP_WORDS} words, got ${g.words.length}`);
      continue;
    }
    if (new Set(g.words.map(norm)).size !== GROUP_WORDS) {
      console.warn(`[connections] dropping "${g.label}": repeated word within the group`);
      continue;
    }
    ok.push(g);
  }
  return ok;
}

const POOL = validate(CONNECTION_GROUPS);

// Pull `count` groups whose full word sets are pairwise disjoint from the FRONT of `bag`,
// removing the chosen groups (mutates `bag`); leftovers stay for the next pull. Returns
// null if `count` disjoint groups can't be found in what remains. Pulling from a shuffled
// bag (rather than re-sampling the whole pool each time) is what spreads groups out:
// within one pass over the bag no group is used twice, so consecutive puzzles don't
// recycle the same categories — the main cause of the "repeats too often" feel.
function takeDisjoint(bag: CuratedGroup[], count: number): CuratedGroup[] | null {
  const chosen: CuratedGroup[] = [];
  const used = new Set<string>();
  for (let i = 0; i < bag.length && chosen.length < count; ) {
    const g = bag[i]!;
    if (g.words.some((w) => used.has(norm(w)))) {
      i++; // word clashes with one already picked — keep it in the bag, try the next
      continue;
    }
    chosen.push(g);
    for (const w of g.words) used.add(norm(w));
    bag.splice(i, 1); // consumed this pass
  }
  return chosen.length === count ? chosen : null;
}

// Build up to `perBand` distinct puzzles for one cumulative difficulty band (eligible
// groups = every group with rank <= band) by repeatedly partitioning a fresh shuffle of
// those groups into disjoint N-group sets and sampling N words from each group's five.
// Each pass uses every group at most once, so a whole pass of puzzles shares no
// categories; a new pass reshuffles. This makes a long, varied cycle instead of recycling
// a handful.
function buildForBand(band: Band, perBand: number): ConnPuzzle[] {
  const size = SIZE[band]; // groups per puzzle AND words shown per group (square board)
  const groups = eligible(band);
  if (groups.length < size) return [];

  const puzzles: ConnPuzzle[] = [];
  const seen = new Set<string>(); // de-dupe by the set of group labels
  let bag: CuratedGroup[] = [];
  const maxAttempts = perBand * 40;
  for (let attempt = 0; attempt < maxAttempts && puzzles.length < perBand; attempt++) {
    if (bag.length < size) bag = shuffle(groups); // start a fresh pass
    const pick = takeDisjoint(bag, size);
    if (!pick) {
      bag = []; // leftovers can't form a puzzle — force a new pass next iteration
      continue;
    }
    const id = `c${band}:${pick.map((g) => g.label).sort().join("|")}`;
    if (seen.has(id)) continue; // already produced this exact set of groups
    seen.add(id);
    // Easier bands show only `size` of each group's five words (a random subset);
    // schwer (size 5) shows all of them.
    const outGroups: ConnGroup[] = pick.map((g) => ({ label: g.label, words: shuffle(g.words).slice(0, size) }));
    const tiles = shuffle(outGroups.flatMap((g) => g.words));
    puzzles.push({ id, rank: band, groups: outGroups, tiles });
  }
  return puzzles;
}

// `perBand` puzzles per difficulty band, all bands returned together (client filters).
export function computeConnections(perBand: number): ConnectionsResp {
  const puzzles = BANDS.flatMap((b) => buildForBand(b, perBand));
  return { puzzles };
}
