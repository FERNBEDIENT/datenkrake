import { CONNECTION_GROUPS, type CuratedGroup } from "./connections-groups.js";

// "Verbindungen" — a NYT-Connections-style game. Categories come from a curated,
// hand-managed pool (connections-groups.ts), NOT from live data: pure co-occurrence
// stats produced too many semantically-loose groups to feel fair.
//
// Each puzzle picks four groups OF THE SAME RANK (1 leicht / 2 mittel / 3 schwer) and
// shuffles their 16 words. A word MAY appear in several groups in the pool, but the
// assembler only combines groups whose words are pairwise disjoint, so within a puzzle
// every tile is unique and has exactly one home. The response carries puzzles for all
// ranks (tagged); the client filters by the chosen difficulty.

export type Rank = 1 | 2 | 3;
export type ConnGroup = { label: string; words: string[] };
export type ConnPuzzle = { id: string; rank: Rank; groups: ConnGroup[]; tiles: string[] };
export type ConnectionsResp = { puzzles: ConnPuzzle[] };

const GROUPS_PER_PUZZLE = 4;
const RANKS: Rank[] = [1, 2, 3];

const norm = (s: string) => s.trim().toLowerCase();

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// Validate the pool once at load: each group needs exactly four words, all distinct
// within the group. Cross-group duplicates are allowed (the assembler keeps them
// apart). Offending groups are dropped with a warning rather than crashing the API.
function validate(pool: CuratedGroup[]): CuratedGroup[] {
  const ok: CuratedGroup[] = [];
  for (const g of pool) {
    if (g.words.length !== GROUPS_PER_PUZZLE) {
      console.warn(`[connections] dropping "${g.label}": expected 4 words, got ${g.words.length}`);
      continue;
    }
    if (new Set(g.words.map(norm)).size !== GROUPS_PER_PUZZLE) {
      console.warn(`[connections] dropping "${g.label}": repeated word within the group`);
      continue;
    }
    ok.push(g);
  }
  return ok;
}

const POOL = validate(CONNECTION_GROUPS);

// Greedily pick four groups from `groups` whose words don't overlap, so no word lands
// in a puzzle twice. Returns null if a disjoint quartet can't be formed this attempt.
function pickDisjoint(groups: CuratedGroup[]): CuratedGroup[] | null {
  const chosen: CuratedGroup[] = [];
  const used = new Set<string>();
  for (const g of shuffle(groups)) {
    if (g.words.some((w) => used.has(norm(w)))) continue;
    chosen.push(g);
    for (const w of g.words) used.add(norm(w));
    if (chosen.length === GROUPS_PER_PUZZLE) return chosen;
  }
  return null;
}

// Build up to `perRank` distinct puzzles for one rank band.
function buildForRank(rank: Rank, perRank: number): ConnPuzzle[] {
  const groups = POOL.filter((g) => g.rank === rank);
  if (groups.length < GROUPS_PER_PUZZLE) return [];

  const puzzles: ConnPuzzle[] = [];
  const seen = new Set<string>(); // de-dupe by the set of group labels
  const maxAttempts = perRank * 20;
  for (let attempt = 0; attempt < maxAttempts && puzzles.length < perRank; attempt++) {
    const pick = pickDisjoint(groups);
    if (!pick) continue;
    const id = `c${rank}:${pick.map((g) => g.label).sort().join("|")}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const outGroups: ConnGroup[] = pick.map((g) => ({ label: g.label, words: [...g.words] }));
    const tiles = shuffle(outGroups.flatMap((g) => g.words));
    puzzles.push({ id, rank, groups: outGroups, tiles });
  }
  return puzzles;
}

// `perRank` puzzles per difficulty, all ranks returned together (client filters).
export function computeConnections(perRank: number): ConnectionsResp {
  const puzzles = RANKS.flatMap((r) => buildForRank(r, perRank));
  return { puzzles };
}
