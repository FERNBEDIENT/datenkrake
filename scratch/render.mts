// Load cached pre-layout graph -> Louvain + layout -> high-res PNG. Iterate fast.
//   npx tsx scratch/render.mts [resolution]    env: LAYOUT=bh|fr  MINCOMM=12
import fs from "node:fs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { louvainMultilevel, forceLayoutBH, forceLayout, clusteredLayout, COMMUNITY_COLORS, type WeightedEdge } from "../packages/analysis/src/index.ts";
for (const f of ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf"]) { try { GlobalFonts.registerFromPath(f, "Lbl"); } catch {} }

const resolution = Number(process.argv[2] ?? 2.0);
const LAYOUT = process.env.LAYOUT ?? "bh";
const MINCOMM = Number(process.env.MINCOMM ?? 12);
const PX = Number(process.env.PX ?? 2400);

const g = JSON.parse(fs.readFileSync("scratch/graph.json", "utf8")) as {
  terms: string[]; n: number[]; size: number[]; brand?: boolean[]; es: number[]; et: number[]; ew: number[];
};
let gBrand = g.brand ?? g.terms.map(() => false);

// Node cap (render-time): keep the top-MAXN words by connectivity (brands always kept).
const MAXN = Number(process.env.MAXN ?? 1e9);
if (g.terms.length > MAXN) {
  const keepIdx = new Set([...Array(g.terms.length).keys()].sort((a, b) => g.size[b]! - g.size[a]!).slice(0, MAXN));
  for (let i = 0; i < g.terms.length; i++) if (gBrand[i]) keepIdx.add(i);
  const ord = [...keepIdx].sort((a, b) => a - b);
  const nf = new Map(ord.map((o, ni) => [o, ni]));
  g.terms = ord.map((o) => g.terms[o]!); g.size = ord.map((o) => g.size[o]!); g.n = ord.map((o) => g.n[o]!);
  gBrand = ord.map((o) => gBrand[o]!);
  const es: number[] = [], et: number[] = [], ew: number[] = [];
  for (let e = 0; e < g.es.length; e++) { const a = nf.get(g.es[e]!), b = nf.get(g.et[e]!); if (a === undefined || b === undefined) continue; es.push(a); et.push(b); ew.push(g.ew[e]!); }
  g.es = es; g.et = et; g.ew = ew;
  console.error(`node cap -> ${g.terms.length}`);
}

// Edge density controls (thin the fat stored backbone): BACKBONE = top edges kept per
// node, MINJAC = min weight (ew is jaccard*100). Higher BACKBONE / lower MINJAC = more lines.
const BACKBONE = Number(process.env.BACKBONE ?? 40);
const MINJAC = Number(process.env.MINJAC ?? 1);
{
  const byNode: number[][] = Array.from({ length: g.terms.length }, () => []);
  for (let e = 0; e < g.es.length; e++) {
    if (g.ew[e]! < MINJAC) continue;
    byNode[g.es[e]!]!.push(e);
    byNode[g.et[e]!]!.push(e);
  }
  const keep = new Set<number>();
  for (const list of byNode) {
    list.sort((a, b) => g.ew[b]! - g.ew[a]!);
    for (const e of list.slice(0, BACKBONE)) keep.add(e);
  }
  const es: number[] = [], et: number[] = [], ew: number[] = [];
  for (const e of keep) { es.push(g.es[e]!); et.push(g.et[e]!); ew.push(g.ew[e]!); }
  g.es = es; g.et = et; g.ew = ew;
  console.error(`edges after thin: ${es.length} (BACKBONE=${BACKBONE} MINJAC=${MINJAC})`);
}

// 1) cluster the full graph, then keep only communities >= MINCOMM (brands exempt)
const fullIds = g.terms.map((_, i) => String(i));
const fullEdges: WeightedEdge[] = g.es.map((s, i) => ({ source: String(s), target: String(g.et[i]!), weight: g.ew[i]! }));
const comm0 = louvainMultilevel(fullIds, fullEdges, resolution);
const csz = new Map<number, number>();
for (const c of comm0.values()) csz.set(c, (csz.get(c) ?? 0) + 1);
const liveOrig: number[] = [];
for (let i = 0; i < g.terms.length; i++) if (gBrand[i] || (csz.get(comm0.get(String(i))!) ?? 0) >= MINCOMM) liveOrig.push(i);
const newOf = new Map<number, number>(); liveOrig.forEach((o, ni) => newOf.set(o, ni));
const N = liveOrig.length;

// 2) rebuild compact arrays + edges on the surviving nodes
const terms = liveOrig.map((o) => g.terms[o]!);
const size = liveOrig.map((o) => g.size[o]!);
const nDoc = liveOrig.map((o) => g.n[o]!);
const isBrand = liveOrig.map((o) => gBrand[o]!);
const es: number[] = [], et: number[] = [], ew: number[] = [];
for (let e = 0; e < g.es.length; e++) {
  const a = newOf.get(g.es[e]!), b = newOf.get(g.et[e]!);
  if (a === undefined || b === undefined) continue;
  es.push(a); et.push(b); ew.push(g.ew[e]!);
}
console.error(`full=${g.terms.length} kept=${N} edges=${es.length} (MINCOMM=${MINCOMM})`);

// Hybrid (J×K): each community is laid out internally as its own tight blob (like K),
// and the blobs are positioned by a force pass on the community graph (related groups
// near each other, like J) then disk-packed so they don't overlap. Distinct groups,
// organically arranged.
function groupedLayout(ids: string[], es: number[], et: number[], ew: number[], community: Map<string, number>) {
  const W = 2000, H = 2000;
  const BLOB = Number(process.env.GR_BLOB ?? 11); // blob radius = BLOB*sqrt(nodes)
  const GAP = Number(process.env.GR_GAP ?? 45); // gap between blobs
  const comm = ids.map((id) => community.get(id) ?? 0);
  const byC = new Map<number, number[]>();
  ids.forEach((_, i) => { const c = comm[i]!; (byC.get(c) ?? byC.set(c, []).get(c)!).push(i); });
  const comms = [...byC.keys()];
  const superW = new Map<string, number>();
  for (let e = 0; e < es.length; e++) { const a = comm[es[e]!]!, b = comm[et[e]!]!; if (a === b) continue; const k = a < b ? `${a}_${b}` : `${b}_${a}`; superW.set(k, (superW.get(k) ?? 0) + ew[e]!); }
  const sIds = comms.map(String);
  const sEdges: WeightedEdge[] = [...superW].map(([k, w]) => { const [a, b] = k.split("_"); return { source: a!, target: b!, weight: Math.sqrt(w) }; });
  const macro = forceLayout(sIds, sEdges, new Map(sIds.map((id) => [id, Number(id)])), { width: W, height: H, iterations: 600, seed: 17 });
  const R = new Map<number, number>(); for (const [c, l] of byC) R.set(c, Math.max(8, BLOB * Math.sqrt(l.length)));
  const cen = comms.map((c) => ({ c, x: macro.get(String(c))!.x, y: macro.get(String(c))!.y, r: R.get(c)! }));
  // disk-packing: remove overlaps while keeping the organic macro arrangement
  for (let it = 0; it < 400; it++) {
    let moved = 0;
    for (let a = 0; a < cen.length; a++) for (let b = a + 1; b < cen.length; b++) {
      const dx = cen[a]!.x - cen[b]!.x, dy = cen[a]!.y - cen[b]!.y; const d = Math.hypot(dx, dy) || 0.01;
      const min = cen[a]!.r + cen[b]!.r + GAP;
      if (d < min) { const p = (min - d) / 2, ux = dx / d, uy = dy / d; cen[a]!.x += ux * p; cen[a]!.y += uy * p; cen[b]!.x -= ux * p; cen[b]!.y -= uy * p; moved++; }
    }
    if (!moved) break;
  }
  const cenMap = new Map(cen.map((o) => [o.c, o]));
  const out = new Map<string, { x: number; y: number }>();
  for (const [c, list] of byC) {
    const ctr = cenMap.get(c)!;
    if (list.length <= 2) { list.forEach((gi, k) => out.set(String(gi), { x: ctr.x + k * 8 - 4, y: ctr.y })); continue; }
    const set = new Set(list);
    const lIds = list.map(String);
    const lEdges: WeightedEdge[] = [];
    for (let e = 0; e < es.length; e++) { const a = es[e]!, b = et[e]!; if (set.has(a) && set.has(b)) lEdges.push({ source: String(a), target: String(b), weight: ew[e]! }); }
    const lp = forceLayout(lIds, lEdges, new Map(lIds.map((id) => [id, 0])), { width: ctr.r * 2, height: ctr.r * 2, iterations: 160, seed: 7 + c });
    let mx = 0, my = 0; for (const id of lIds) { const p = lp.get(id)!; mx += p.x; my += p.y; } mx /= lIds.length; my /= lIds.length;
    for (const id of lIds) { const p = lp.get(id)!; out.set(id, { x: ctr.x + (p.x - mx), y: ctr.y + (p.y - my) }); }
  }
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const p of out.values()) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const pad = 0.04, s = Math.min((W * (1 - 2 * pad)) / (maxX - minX || 1), (H * (1 - 2 * pad)) / (maxY - minY || 1));
  for (const [id, p] of out) out.set(id, { x: W * pad + (p.x - minX) * s, y: H * pad + (p.y - minY) * s });
  return out;
}

// 3) cluster + lay out the surviving graph
const ids = terms.map((_, i) => String(i));
const wEdges: WeightedEdge[] = es.map((s, i) => ({ source: String(s), target: String(et[i]!), weight: ew[i]! }));
let t = Date.now();
const community = louvainMultilevel(ids, wEdges, resolution);
const C = new Set([...community.values()]).size;
const PRESETS: Record<string, { repulsion: number; kAnchor: number; gravity: number }> = {
  tight: { repulsion: 0.5, kAnchor: 0.28, gravity: 0.003 },
  balanced: { repulsion: 0.8, kAnchor: 0.18, gravity: 0.002 },
  spread: { repulsion: 1.5, kAnchor: 0.1, gravity: 0.0015 },
  airy: { repulsion: 2.6, kAnchor: 0.06, gravity: 0.001 },
};
const P = { ...PRESETS[process.env.LP ?? "tight"]! };
if (process.env.ANCHOR) P.kAnchor = Number(process.env.ANCHOR);
const SEP = Number(process.env.SEP ?? 0);
const INTER = Number(process.env.INTER ?? 1);
const COH = Number(process.env.COH ?? 0);
const pos = LAYOUT === "fr"
  ? forceLayout(ids, wEdges, community, { width: 2000, height: 2000, iterations: 500, seed: 17 })
  : LAYOUT === "cluster"
  ? clusteredLayout(ids, wEdges, community, { width: 2000, height: 2000, seed: 17 })
  : LAYOUT === "grouped"
  ? (() => {
      const seed = groupedLayout(ids, es, et, ew, community);
      const relax = Number(process.env.GR_RELAX ?? 150);
      if (relax <= 0) return seed;
      // relax the packed blobs under real forces: weak anchor keeps the macro arrangement,
      // node repulsion + (some) inter-group edge pull soften the blobs into organic shapes.
      return forceLayoutBH(ids, wEdges, community, {
        width: 2000, height: 2000, iterations: relax, seed: 17, initPos: seed,
        repulsion: Number(process.env.GR_REP ?? 0.7),
        kAnchor: Number(process.env.GR_ANCHOR ?? 0.05),
        gravity: 0.001,
        interEdge: INTER,
        cohesion: COH,
      });
    })()
  : forceLayoutBH(ids, wEdges, community, { width: 2000, height: 2000, iterations: 360, seed: 17, ...P, separation: SEP, interEdge: INTER, cohesion: COH });
console.error(`communities=${C} layout=${LAYOUT} ${Date.now() - t}ms`);

const xs = ids.map((id) => pos.get(id)!.x);
const ys = ids.map((id) => pos.get(id)!.y);
const cl = ids.map((id) => community.get(id) ?? 0);
const maxSize = Math.max(1, ...size);
const maxW = Math.max(1, ...ew);
const color = (c: number) => COMMUNITY_COLORS[((c % COMMUNITY_COLORS.length) + COMMUNITY_COLORS.length) % COMMUNITY_COLORS.length]!;

// VIEW=cx,cy,span renders a zoomed crop of the world window (for readable close-ups).
let X: (w: number) => number, Y: (w: number) => number;
if (process.env.VIEW) {
  const [cx, cy, span] = process.env.VIEW.split(",").map(Number) as [number, number, number];
  const sc = PX / span;
  X = (w: number) => (w - (cx - span / 2)) * sc;
  Y = (w: number) => (w - (cy - span / 2)) * sc;
} else {
  const M = PX * 0.03, S = (PX - 2 * M) / 2000;
  X = (w: number) => M + w * S;
  Y = (w: number) => M + w * S;
}
const U = PX / 1000;
const rPx = (i: number) => (1.6 + 7 * Math.sqrt(size[i]! / maxSize)) * U;

const canvas = createCanvas(PX, PX);
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#0a0a0a"; ctx.fillRect(0, 0, PX, PX);

const EDGEA = Number(process.env.EDGEA ?? 1); // scale edge opacity
for (let e = 0; e < es.length; e++) {
  const a = es[e]!, b = et[e]!, tt = Math.sqrt(ew[e]! / maxW);
  ctx.strokeStyle = color(cl[a]!); ctx.globalAlpha = (0.06 + 0.4 * tt) * EDGEA; ctx.lineWidth = (0.25 + 1.6 * tt) * U;
  ctx.beginPath(); ctx.moveTo(X(xs[a]!), Y(ys[a]!)); ctx.lineTo(X(xs[b]!), Y(ys[b]!)); ctx.stroke();
}
ctx.globalAlpha = 1;
for (let i = 0; i < N; i++) {
  ctx.fillStyle = color(cl[i]!); ctx.globalAlpha = 0.92;
  ctx.beginPath(); ctx.arc(X(xs[i]!), Y(ys[i]!), rPx(i), 0, Math.PI * 2); ctx.fill();
}
ctx.globalAlpha = 1;

ctx.textBaseline = "middle"; ctx.shadowColor = "#000"; ctx.shadowBlur = 3;
if (process.env.ALLLABELS === "1") {
  // Poster mode: draw EVERY word's label (no collision-dropping). Font size is absolute
  // (not canvas-scaled) so on a big PX canvas every label is small enough to read on zoom.
  const fontScale = Number(process.env.FONT ?? 1);
  // label size strongly tracks connectivity: big hubs get big labels, minor words small
  for (let i = 0; i < N; i++) {
    const t = Math.sqrt(size[i]! / maxSize);
    let fs2 = (9 + 42 * t) * fontScale;
    if (isBrand[i]) fs2 = Math.max(fs2, 16 * fontScale); // keep brand labels at least readable
    ctx.font = `${fs2}px Lbl`;
    ctx.fillStyle = isBrand[i] ? "#ffffff" : "#e4ddcb";
    ctx.fillText(terms[i]!, X(xs[i]!) + rPx(i) + 3, Y(ys[i]!));
  }
} else {
  // label the top-by-size words, PLUS every brand (brands drawn brighter/bold so they pop)
  const labelSet = new Set<number>([...Array(N).keys()].sort((a, b) => size[b]! - size[a]!).slice(0, 280));
  for (let i = 0; i < N; i++) if (isBrand[i]) labelSet.add(i);
  for (const i of labelSet) {
    const fs2 = (isBrand[i] ? 13 : 8 + 17 * Math.sqrt(size[i]! / maxSize)) * U;
    ctx.font = `${fs2}px Lbl`;
    ctx.fillStyle = isBrand[i] ? "#ffffff" : "#cdc6b6";
    ctx.fillText(terms[i]!, X(xs[i]!) + rPx(i) + 2 * U, Y(ys[i]!));
  }
}
ctx.shadowBlur = 0;

const out = `scratch/map_${LAYOUT}_r${resolution}.png`;
fs.writeFileSync(out, canvas.toBuffer("image/png"));
console.error(`wrote ${out}`);
