// Build the keyword co-occurrence graph from the exported docs, cache the pre-layout
// result (terms + df + jaccard backbone edges) to graph.json so render.mts can iterate
// layout params fast without re-tokenizing 600k docs. Mirrors analyze-keyword-network.ts.
import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";
import { extractKeywords } from "../packages/analysis/src/keywords.ts";
import { buildBrandMatcher, brandAliasTokens } from "../packages/analysis/src/brands.ts";
const matchBrands = buildBrandMatcher();
const brandSkip = brandAliasTokens();
const BRAND = "★";
const brands = new Set<string>();
const MIN_BRAND_DOCS = 4;

// Generous build: keep many nodes + a fat edge backbone. render.mts thins edges/nodes
// at draw time (env BACKBONE / MINJAC / MINCOMM) so density can be tuned without rebuild.
const MIN_DOCS = Number(process.env.MIN_DOCS ?? 4);
const MAX_DF_FRACTION = 0.04;
const MIN_CHANNELS = 2; // a word must appear across >=2 channels (kills per-channel boilerplate)
const MAX_NODES = Number(process.env.MAX_NODES ?? 6000);
const K_DOC = 28;
const MIN_COOC = 2;
const MIN_JACCARD = 0.01;
const BACKBONE_K = 60; // store a fat backbone; render thins it down
const MIN_COMPONENT = 4;
const PK = 4_000_000;

// Source tagging by line-range (export order: titles, descriptions, transcripts, comments).
// SRC env selects which to include, e.g. SRC=txc (default) excludes descriptions (d).
const ALLOW = new Set((process.env.SRC ?? "txc").split(""));
const B = { t: 10773, d: 10196, x: 6053 };
const b1 = B.t, b2 = b1 + B.d, b3 = b2 + B.x;
const srcOf = (i: number) => (i < b1 ? "t" : i < b2 ? "d" : i < b3 ? "x" : "c");

const df = new Map<string, number>();
const surface = new Map<string, string>();
const firstChan = new Map<string, string>(); // term -> first channel seen
const multi = new Set<string>(); // terms seen in >=2 distinct channels
let totalDocs = 0;
const texts: string[] = []; // keep doc texts in memory for the 2nd (cooc) pass

console.error(`pass A: reading docs + df… (sources=${[...ALLOW].join("")})`);
const rl = readline.createInterface({ input: fs.createReadStream("scratch/docs.jsonl.gz").pipe(zlib.createGunzip()) });
let lineNo = -1;
for await (const line of rl) {
  if (line.trim() === "") continue;
  lineNo++;
  if (!ALLOW.has(srcOf(lineNo))) continue;
  let c: string, t: string;
  try { const o = JSON.parse(line); c = o.c ?? ""; t = o.t ?? ""; } catch { continue; }
  if (!t) continue;
  texts.push(t);
  totalDocs++;
  const track = (key: string, surf: string) => {
    df.set(key, (df.get(key) ?? 0) + 1);
    if (!surface.has(key)) surface.set(key, surf);
    const f = firstChan.get(key);
    if (f === undefined) firstChan.set(key, c);
    else if (f !== c) multi.add(key);
  };
  for (const [key, surf] of extractKeywords(t)) { if (brandSkip.has(key)) continue; track(key, surf); }
  for (const canon of matchBrands(t)) { const key = BRAND + canon; brands.add(key); track(key, canon); }
  if (totalDocs % 100000 === 0) console.error(`  ${totalDocs} docs, ${df.size} candidates`);
}
console.error(`totalDocs=${totalDocs} candidates=${df.size} multiChannel=${multi.size}`);

const dfCap = Math.max(MIN_DOCS * 4, Math.floor(totalDocs * MAX_DF_FRACTION));
const ranked = [...df.entries()]
  .filter(([k, c]) => !brands.has(k) && c >= MIN_DOCS && (MIN_CHANNELS < 2 || multi.has(k)))
  .sort((a, b) => b[1] - a[1]);
let pool = ranked.filter(([, c]) => c <= dfCap);
if (pool.length < 200 && pool.length < ranked.length * 0.25) pool = ranked;
const brandKept = [...brands].filter((k) => (df.get(k) ?? 0) >= MIN_BRAND_DOCS);
const kept = [...pool.slice(0, MAX_NODES).map(([k]) => k), ...brandKept];
console.error(`brands kept=${brandKept.length}/${brands.size}`);
const keepIdx = new Map(kept.map((k, i) => [k, i]));
const dfArr = kept.map((k) => df.get(k)!);
console.error(`dfCap=${dfCap} kept=${kept.length}`);

console.error("pass B: co-occurrence…");
const co = new Map<number, number>();
let done = 0;
for (const t of texts) {
  let present: number[] = [];
  for (const key of extractKeywords(t).keys()) {
    if (brandSkip.has(key)) continue;
    const i = keepIdx.get(key);
    if (i !== undefined) present.push(i);
  }
  for (const canon of matchBrands(t)) { const i = keepIdx.get(BRAND + canon); if (i !== undefined) present.push(i); }
  if (present.length >= 2) {
    if (present.length > K_DOC) { present.sort((a, b) => dfArr[a]! - dfArr[b]!); present = present.slice(0, K_DOC); }
    present.sort((a, b) => a - b);
    for (let i = 0; i < present.length; i++)
      for (let j = i + 1; j < present.length; j++) {
        const key = present[i]! * PK + present[j]!;
        co.set(key, (co.get(key) ?? 0) + 1);
      }
  }
  if (++done % 100000 === 0) console.error(`  ${done}/${texts.length} pairs=${co.size}`);
}

const all: Array<{ a: number; b: number; w: number }> = [];
for (const [key, raw] of co) {
  if (raw < MIN_COOC) continue;
  const a = Math.floor(key / PK), b = key % PK;
  const jac = raw / (dfArr[a]! + dfArr[b]! - raw);
  if (jac < MIN_JACCARD) continue;
  all.push({ a, b, w: jac });
}
// backbone
const byNode: Array<Array<{ a: number; b: number; w: number }>> = Array.from({ length: kept.length }, () => []);
for (const e of all) { byNode[e.a]!.push(e); byNode[e.b]!.push(e); }
const keepE = new Set<{ a: number; b: number; w: number }>();
for (const l of byNode) { l.sort((x, y) => y.w - x.w); for (const e of l.slice(0, BACKBONE_K)) keepE.add(e); }
const edges = [...keepE];
// components
const parent = new Int32Array(kept.length); for (let i = 0; i < kept.length; i++) parent[i] = i;
const find = (a: number): number => { while (parent[a]! !== a) { parent[a] = parent[parent[a]!]!; a = parent[a]!; } return a; };
for (const e of edges) { const ra = find(e.a), rb = find(e.b); if (ra !== rb) parent[ra] = rb; }
const compSize = new Map<number, number>();
for (let i = 0; i < kept.length; i++) { const r = find(i); compSize.set(r, (compSize.get(r) ?? 0) + 1); }
const alive = (i: number) => (compSize.get(find(i)) ?? 0) >= MIN_COMPONENT;
const deg = new Float64Array(kept.length);
for (const e of edges) { if (!alive(e.a)) continue; deg[e.a]! += e.w; deg[e.b]! += e.w; }

const terms: string[] = [], n: number[] = [], size: number[] = [], brand: boolean[] = [];
const remap = new Int32Array(kept.length).fill(-1);
for (let i = 0; i < kept.length; i++) {
  if (!alive(i)) continue;
  remap[i] = terms.length;
  terms.push(surface.get(kept[i]!) ?? kept[i]!); n.push(dfArr[i]!); size.push(Math.round(deg[i]! * 100));
  brand.push(brands.has(kept[i]!));
}
const es: number[] = [], et: number[] = [], ew: number[] = [];
for (const e of edges) { const a = remap[e.a]!, b = remap[e.b]!; if (a < 0 || b < 0) continue; es.push(a); et.push(b); ew.push(Math.round(e.w * 100)); }

fs.writeFileSync("scratch/graph.json", JSON.stringify({ terms, n, size, brand, es, et, ew, totalDocs }));
console.error(`DONE nodes=${terms.length} edges=${es.length} brands=${brand.filter(Boolean).length} -> scratch/graph.json`);
