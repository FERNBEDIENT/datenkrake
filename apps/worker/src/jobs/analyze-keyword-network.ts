import { createDb, analysisNetwork, sql } from "@datenkrake/db";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import {
  COMMUNITY_COLORS,
  extractKeywords,
  louvainMultilevel,
  forceLayoutBH,
  buildBrandMatcher,
  brandAliasTokens,
  type WeightedEdge,
} from "@datenkrake/analysis";

const log = createLogger("analyze-keyword-network");

// This is a co-occurrence graph (Spiegel-Mining style): two words are linked when they
// show up in the same document (one title / one transcript / one comment). The layout
// is a Barnes-Hut force pass, communities are Louvain topic clusters, node size is the
// word's connectivity. Tuned for "big but legible" — a 20k-node hairball is unreadable,
// the visual density comes from the edges, not the raw node count.
// Parameters tuned via the scratch/ preview tooling against a real DB export — the chosen
// look is "groups_I": ~2000 words, resolution-4 topic groups spread into separated lobes
// (spread force layout + weak inter-group edges + community separation).
const MIN_DOCS = 4; // a word needs this many documents to become a node
// Drop words that appear in more than this fraction of all documents: ubiquitous glue
// ("video", "machen", "schnell") carries no topic signal and fuses every cluster into
// one hub. The stoplist removes the obvious generics; this is the corpus-specific backstop.
const MAX_DF_FRACTION = 0.04;
const MIN_CHANNELS = 2; // a word must appear across >=2 channels (kills per-channel boilerplate)
const MAX_NODES = 2200; // node cap (keeps layout fast + the graph readable)
const K_DOC = 24; // per-document, link only the N most distinctive co-present words
const MIN_COOC = 2; // a word pair needs this many shared documents before we score it
const MIN_JACCARD = 0.01; // ...and this much set-overlap, so only real associations link
const BACKBONE_K = 28; // keep each node's strongest K edges for rendering
const MIN_COMPONENT = 5; // drop connected components smaller than this (stray word-pairs)
const MIN_COHORT = 20; // drop whole communities smaller than this (corner "dust"/spokes)
const MIN_BRAND_DOCS = 4; // curated brands are force-kept at this low threshold (bypass df-band/channel)
const BRAND = "★"; // prefix marking a node key as a curated brand
const RESOLUTION = 4.0; // Louvain resolution >1: splits the dense core into finer topics
const LAYOUT = 2000;
const SOFT_CAP = 4_000_000; // prune the co-occurrence map above this to bound memory
const COMMENT_BATCH = 20000;
const TRANSCRIPT_BATCH = 500;

type Cohort = { id: number; label: string; keywords: string[]; size: number };

/** Compact co-occurrence keyword graph. Edges are parallel index arrays (into the term
 * arrays) so a few-thousand-node / tens-of-thousands-edge graph still ships as small JSON. */
export type KeywordGraph = {
  scope: "keywords";
  generatedAt: string;
  minDocs: number;
  layout: { width: number; height: number };
  palette: string[];
  cohorts: Cohort[];
  count: number;
  // parallel arrays, one per keyword node
  terms: string[];
  xs: number[];
  ys: number[];
  cl: number[]; // community / cohort
  size: number[]; // weighted degree (connectivity) — drives node radius
  n: number[]; // document frequency (popularity)
  // edges
  es: number[]; // source node index
  et: number[]; // target node index
  ew: number[]; // weight (shared documents)
};

const pairKey = (a: number, b: number) => (a < b ? a * 4_000_000 + b : b * 4_000_000 + a);

export async function analyzeKeywordNetwork(db: ReturnType<typeof createDb>): Promise<KeywordGraph> {
  // ---- Pass A: document frequency for every candidate word + which channels use it. ----
  const df = new Map<string, number>();
  const surface = new Map<string, string>();
  const firstChan = new Map<string, string>(); // term -> first channel it was seen in
  const multi = new Set<string>(); // terms seen in >=2 distinct channels
  let totalDocs = 0;

  // Curated brand lexicon folded in: every alias of a brand collapses to one canonical
  // brand node (key = BRAND+canon), so brands are guaranteed on the map (force-kept below),
  // consolidated, and include multi-word names ("Home Assistant"). Their single-token
  // aliases are skipped during plain tokenization to avoid duplicate generic nodes.
  // Note: video descriptions are deliberately NOT a source — a real DB export showed they
  // are dominated by affiliate/sponsorship-disclosure boilerplate that swamped connectivity.
  const matchBrands = buildBrandMatcher();
  const brandSkip = brandAliasTokens();
  const brands = new Set<string>(); // keys (BRAND+canon) that are curated brands

  function track(key: string, surf: string, channelId: string): void {
    df.set(key, (df.get(key) ?? 0) + 1);
    if (!surface.has(key)) surface.set(key, surf);
    const f = firstChan.get(key);
    if (f === undefined) firstChan.set(key, channelId);
    else if (f !== channelId) multi.add(key);
  }

  function bumpDf(channelId: string, text: string): void {
    totalDocs++;
    for (const [key, surf] of extractKeywords(text)) {
      if (brandSkip.has(key)) continue;
      track(key, surf, channelId);
    }
    for (const canon of matchBrands(text)) {
      const key = BRAND + canon;
      brands.add(key);
      track(key, canon, channelId);
    }
  }

  const titleRows = await db.execute<{ channel_id: string; title: string | null }>(sql`
    SELECT v.channel_id, vt.title FROM video_titles vt JOIN videos v ON v.id = vt.video_id WHERE vt.is_canonical = true
  `);
  for (const r of titleRows) bumpDf(r.channel_id, r.title ?? "");

  await streamTranscripts(db, (ch, text) => bumpDf(ch, text));
  await streamComments(db, (ch, text) => bumpDf(ch, text), () => {
    if (df.size > SOFT_CAP / 8) for (const [key, c] of df) if (c < 2) { df.delete(key); surface.delete(key); }
  });

  // Node selection = a document-frequency band: frequent enough to matter (>= MIN_DOCS)
  // but not ubiquitous (<= the DF cap). The cap drops the generic glue that would
  // otherwise be both the "nonsense" nodes and the bridges that kill clustering. Within
  // the band we take the most frequent words (the domain vocabulary).
  const dfCap = Math.max(MIN_DOCS * 4, Math.floor(totalDocs * MAX_DF_FRACTION));
  const ranked = [...df.entries()]
    .filter(([k, c]) => !brands.has(k) && c >= MIN_DOCS && (MIN_CHANNELS < 2 || multi.has(k)))
    .sort((a, b) => b[1] - a[1]);
  let pool = ranked.filter(([, c]) => c <= dfCap);
  // Only back off the cap if it is catastrophically aggressive (a flat distribution where
  // it removes most of the vocabulary) — not merely because the vocabulary is small.
  if (pool.length < 200 && pool.length < ranked.length * 0.25) pool = ranked;
  // Curated brands are always kept (low threshold, bypassing the df-band / channel filter).
  const brandKept = [...brands].filter((k) => (df.get(k) ?? 0) >= MIN_BRAND_DOCS);
  const kept = [...pool.slice(0, MAX_NODES).map(([k]) => k), ...brandKept];
  const keepIdx = new Map<string, number>();
  kept.forEach((k, i) => keepIdx.set(k, i));
  const dfArr = kept.map((k) => df.get(k)!);

  // ---- Pass B: co-occurrence among kept words (per doc, only the K most distinctive). ----
  const co = new Map<number, number>();

  function addCooc(text: string): void {
    let present: number[] = [];
    for (const key of extractKeywords(text).keys()) {
      if (brandSkip.has(key)) continue;
      const i = keepIdx.get(key);
      if (i !== undefined) present.push(i);
    }
    for (const canon of matchBrands(text)) {
      const i = keepIdx.get(BRAND + canon);
      if (i !== undefined) present.push(i);
    }
    if (present.length < 2) return;
    // keep the most distinctive (rarest) words so links mean something and pairs stay bounded
    if (present.length > K_DOC) {
      present.sort((a, b) => dfArr[a]! - dfArr[b]!);
      present = present.slice(0, K_DOC);
    }
    present.sort((a, b) => a - b);
    for (let i = 0; i < present.length; i++) {
      for (let j = i + 1; j < present.length; j++) {
        const key = pairKey(present[i]!, present[j]!);
        co.set(key, (co.get(key) ?? 0) + 1);
      }
    }
  }

  for (const r of titleRows) addCooc(r.title ?? "");
  await streamTranscripts(db, (_ch, text) => addCooc(text));
  await streamComments(db, (_ch, text) => addCooc(text), () => {
    if (co.size > SOFT_CAP) for (const [key, w] of co) if (w < 2) co.delete(key);
  });

  // Edge weight = Jaccard overlap of the two words' document sets, not the raw shared
  // count. Two common words share many documents by chance; Jaccard normalises that out,
  // so an edge means the words genuinely belong together — which is what makes the force
  // layout pull real topics into separate clusters.
  const allEdges: Array<{ a: number; b: number; w: number }> = [];
  for (const [key, raw] of co) {
    if (raw < MIN_COOC) continue;
    const a = Math.floor(key / 4_000_000);
    const b = key % 4_000_000;
    const jac = raw / (dfArr[a]! + dfArr[b]! - raw);
    if (jac < MIN_JACCARD) continue;
    allEdges.push({ a, b, w: jac });
  }
  const edges = backboneIdx(allEdges, kept.length, BACKBONE_K);

  // Drop tiny disconnected components (the stray word-pairs that ring the map) — a
  // connection map should show connected structure, not dust. Union-find over edges.
  const parent = new Int32Array(kept.length);
  for (let i = 0; i < kept.length; i++) parent[i] = i;
  const find = (a: number): number => {
    while (parent[a]! !== a) {
      parent[a] = parent[parent[a]!]!;
      a = parent[a]!;
    }
    return a;
  };
  for (const e of edges) {
    const ra = find(e.a);
    const rb = find(e.b);
    if (ra !== rb) parent[ra] = rb;
  }
  const compSize = new Map<number, number>();
  for (let i = 0; i < kept.length; i++) {
    const r = find(i);
    compSize.set(r, (compSize.get(r) ?? 0) + 1);
  }
  const alive = (i: number) => (compSize.get(find(i)) ?? 0) >= MIN_COMPONENT;

  // First-pass communities (on the component-filtered graph) so we can drop whole small
  // communities — the corner "dust"/spokes that waste the canvas.
  const aliveEdges = edges.filter((e) => alive(e.a));
  const aliveIds: string[] = [];
  for (let i = 0; i < kept.length; i++) if (alive(i)) aliveIds.push(String(i));
  const aliveWE: WeightedEdge[] = aliveEdges.map((e) => ({ source: String(e.a), target: String(e.b), weight: e.w }));
  const comm0 = louvainMultilevel(aliveIds, aliveWE, RESOLUTION);
  const comm0Size = new Map<number, number>();
  for (const id of aliveIds) { const c = comm0.get(id)!; comm0Size.set(c, (comm0Size.get(c) ?? 0) + 1); }
  const keepNode = (i: number) =>
    alive(i) && (brands.has(kept[i]!) || (comm0Size.get(comm0.get(String(i))!) ?? 0) >= MIN_COHORT);

  // Final graph on survivors: re-cluster + Barnes-Hut layout.
  const liveEdges = edges.filter((e) => keepNode(e.a) && keepNode(e.b));
  const wEdges: WeightedEdge[] = liveEdges.map((e) => ({ source: String(e.a), target: String(e.b), weight: e.w }));
  const nodeIds: string[] = [];
  for (let i = 0; i < kept.length; i++) if (keepNode(i)) nodeIds.push(String(i));
  const community = louvainMultilevel(nodeIds, wEdges, RESOLUTION);
  // "groups_I" preset (chosen from the preview sweep): spread layout + weak inter-group
  // edge attraction + community separation → distinct topic lobes, not one central mass.
  const positions = forceLayoutBH(nodeIds, wEdges, community, {
    width: LAYOUT,
    height: LAYOUT,
    iterations: 320,
    seed: 17,
    repulsion: 1.5,
    kAnchor: 0.1,
    gravity: 0.0015,
    separation: 0.8,
    interEdge: 0.15,
  });

  // Weighted degree (connectivity) → node size, on the final edge set.
  const deg = new Float64Array(kept.length);
  for (const e of liveEdges) {
    deg[e.a]! += e.w;
    deg[e.b]! += e.w;
  }

  const terms: string[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const cl: number[] = [];
  const sizeArr: number[] = [];
  const nArr: number[] = [];
  // old index -> new (compacted, isolated nodes dropped) index
  const remap = new Int32Array(kept.length).fill(-1);
  for (let i = 0; i < kept.length; i++) {
    if (!keepNode(i)) continue; // isolated / stray-pair / tiny-community word — not shown
    const p = positions.get(String(i))!;
    remap[i] = terms.length;
    terms.push(surface.get(kept[i]!) ?? kept[i]!);
    xs.push(Math.round(p.x));
    ys.push(Math.round(p.y));
    cl.push(community.get(String(i)) ?? 0);
    sizeArr.push(Math.round(deg[i]! * 100)); // jaccard degree is small — scale for integer resolution
    nArr.push(dfArr[i]!);
  }

  const es: number[] = [];
  const et: number[] = [];
  const ew: number[] = [];
  for (const e of liveEdges) {
    const a = remap[e.a]!;
    const b = remap[e.b]!;
    if (a < 0 || b < 0) continue;
    es.push(a);
    et.push(b);
    ew.push(Math.round(e.w * 100)); // jaccard 0..1 -> 0..100
  }

  const cohorts = buildCohorts(cl, sizeArr, nArr, terms);

  const graph: KeywordGraph = {
    scope: "keywords",
    generatedAt: new Date().toISOString(),
    minDocs: MIN_DOCS,
    layout: { width: LAYOUT, height: LAYOUT },
    palette: COMMUNITY_COLORS,
    cohorts,
    count: terms.length,
    terms,
    xs,
    ys,
    cl,
    size: sizeArr,
    n: nArr,
    es,
    et,
    ew,
  };

  const data = sanitizeForJsonb(graph);
  await db
    .insert(analysisNetwork)
    .values({ scope: "keywords", data })
    .onConflictDoUpdate({ target: analysisNetwork.scope, set: { data, generatedAt: new Date() } });

  log.info(
    `keyword graph: nodes=${graph.count} edges=${es.length} cohorts=${cohorts.length} ` +
      `candidates=${df.size} minDocs=${MIN_DOCS}`,
  );
  return graph;
}

// ---- helpers ----

async function streamTranscripts(
  db: ReturnType<typeof createDb>,
  onDoc: (channelId: string, text: string) => void,
): Promise<void> {
  let last = "";
  for (;;) {
    const rows = await db.execute<{ video_id: string; channel_id: string; segments: Array<{ text?: string }> }>(sql`
      SELECT t.video_id, v.channel_id, t.segments
      FROM transcripts t JOIN videos v ON v.id = t.video_id
      WHERE t.no_transcript IS NOT TRUE AND t.video_id > ${last}
      ORDER BY t.video_id LIMIT ${TRANSCRIPT_BATCH}
    `);
    if (rows.length === 0) break;
    for (const r of rows) {
      const segs = (r.segments ?? []) as Array<{ text?: string }>;
      let text = "";
      for (const s of segs) text += (s.text ?? "") + " ";
      onDoc(r.channel_id, text);
      last = r.video_id;
    }
    if (rows.length < TRANSCRIPT_BATCH) break;
  }
}


async function streamComments(
  db: ReturnType<typeof createDb>,
  onDoc: (channelId: string, text: string) => void,
  afterBatch?: () => void,
): Promise<void> {
  let last = "";
  for (;;) {
    const rows = await db.execute<{ id: string; channel_id: string; text: string | null }>(sql`
      SELECT c.id, v.channel_id, c.text
      FROM comments c JOIN videos v ON v.id = c.video_id
      WHERE c.text IS NOT NULL AND c.id > ${last}
      ORDER BY c.id LIMIT ${COMMENT_BATCH}
    `);
    if (rows.length === 0) break;
    for (const r of rows) {
      onDoc(r.channel_id, r.text ?? "");
      last = r.id;
    }
    afterBatch?.();
    if (rows.length < COMMENT_BATCH) break;
  }
}

/** Keep each node's strongest K edges; return their deduped union. */
function backboneIdx(
  edges: Array<{ a: number; b: number; w: number }>,
  n: number,
  k: number,
): Array<{ a: number; b: number; w: number }> {
  const byNode: Array<Array<{ a: number; b: number; w: number }>> = Array.from({ length: n }, () => []);
  for (const e of edges) {
    byNode[e.a]!.push(e);
    byNode[e.b]!.push(e);
  }
  const keep = new Set<{ a: number; b: number; w: number }>();
  for (const list of byNode) {
    list.sort((x, y) => y.w - x.w);
    for (const e of list.slice(0, k)) keep.add(e);
  }
  return [...keep].sort((x, y) => y.w - x.w);
}

/** Name each community after its most *distinctive* well-connected words: connectivity
 * penalised by how common the word is overall, so a topical word beats a ubiquitous
 * connector ("Video") for the label. Node sizing still uses raw connectivity. */
function buildCohorts(cl: number[], size: number[], n: number[], terms: string[]): Cohort[] {
  const byComm = new Map<number, Array<{ term: string; score: number }>>();
  for (let i = 0; i < terms.length; i++) {
    const list = byComm.get(cl[i]!) ?? byComm.set(cl[i]!, []).get(cl[i]!)!;
    const score = size[i]! / Math.log2(n[i]! + 4);
    list.push({ term: terms[i]!, score });
  }
  return [...byComm.entries()]
    .map(([id, list]) => {
      list.sort((a, b) => b.score - a.score);
      const keywords = list.slice(0, 8).map((r) => r.term);
      return { id, label: keywords.slice(0, 3).join(" · ") || `Cluster ${id + 1}`, keywords, size: list.length };
    })
    .sort((a, b) => b.size - a.size);
}
