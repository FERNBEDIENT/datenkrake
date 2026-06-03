// Visual-style sweep on a fixed structure (r3, m15): background, edge strength, node
// emphasis, seed. Complements variants.mts (which sweeps the graph structure).
import fs from "node:fs";
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { louvainMultilevel, forceLayoutBH, COMMUNITY_COLORS, type WeightedEdge } from "../packages/analysis/src/index.ts";
for (const f of ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf"]) { try { GlobalFonts.registerFromPath(f, "Lbl"); } catch {} }

const PX = 1500, OUT = "scratch/variants";
fs.mkdirSync(OUT, { recursive: true });
const color = (c: number) => COMMUNITY_COLORS[((c % COMMUNITY_COLORS.length) + COMMUNITY_COLORS.length) % COMMUNITY_COLORS.length]!;
const g = JSON.parse(fs.readFileSync("scratch/graph.json", "utf8")) as { terms: string[]; n: number[]; size: number[]; es: number[]; et: number[]; ew: number[] };

const RES = 3, MC = 15;
const fullIds = g.terms.map((_, i) => String(i));
const fullEdges: WeightedEdge[] = g.es.map((s, i) => ({ source: String(s), target: String(g.et[i]!), weight: g.ew[i]! }));
const comm0 = louvainMultilevel(fullIds, fullEdges, RES);
const csz = new Map<number, number>(); for (const c of comm0.values()) csz.set(c, (csz.get(c) ?? 0) + 1);
const liveOrig = fullIds.map((_, i) => i).filter((i) => (csz.get(comm0.get(String(i))!) ?? 0) >= MC);
const newOf = new Map<number, number>(); liveOrig.forEach((o, ni) => newOf.set(o, ni));
const terms = liveOrig.map((o) => g.terms[o]!), size = liveOrig.map((o) => g.size[o]!);
const es: number[] = [], et: number[] = [], ew: number[] = [];
for (let e = 0; e < g.es.length; e++) { const a = newOf.get(g.es[e]!), b = newOf.get(g.et[e]!); if (a === undefined || b === undefined) continue; es.push(a); et.push(b); ew.push(g.ew[e]!); }
const ids = terms.map((_, i) => String(i));
const wE: WeightedEdge[] = es.map((s, i) => ({ source: String(s), target: String(et[i]!), weight: ew[i]! }));
const community = louvainMultilevel(ids, wE, RES);
const N = terms.length, maxSize = Math.max(1, ...size), maxW = Math.max(1, ...ew);
const labels = [...Array(N).keys()].sort((a, b) => size[b]! - size[a]!).slice(0, 300);

type Style = { bg: string; label: string; edgeA: number; edgeMul: number; nodeA: number; rNode: number };
function drawStyle(ctx: SKRSContext2D, px: number, st: Style, xs: number[], ys: number[], cl: number[], labN: number) {
  const M = px * 0.03, S = (px - 2 * M) / 2000, U = px / 1000;
  const X = (w: number) => M + w * S, Y = (w: number) => M + w * S;
  const rPx = (i: number) => (1.4 + st.rNode * Math.sqrt(size[i]! / maxSize)) * U;
  ctx.fillStyle = st.bg; ctx.fillRect(0, 0, px, px);
  for (let e = 0; e < es.length; e++) {
    const a = es[e]!, b = et[e]!, tt = Math.sqrt(ew[e]! / maxW);
    ctx.strokeStyle = color(cl[a]!); ctx.globalAlpha = st.edgeA + st.edgeMul * tt; ctx.lineWidth = (0.25 + 1.6 * tt) * U;
    ctx.beginPath(); ctx.moveTo(X(xs[a]!), Y(ys[a]!)); ctx.lineTo(X(xs[b]!), Y(ys[b]!)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < N; i++) { ctx.fillStyle = color(cl[i]!); ctx.globalAlpha = st.nodeA; ctx.beginPath(); ctx.arc(X(xs[i]!), Y(ys[i]!), rPx(i), 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.textBaseline = "middle"; ctx.shadowColor = st.bg === "#ffffff" ? "#fff" : "#000"; ctx.shadowBlur = 3 * U;
  for (const i of labels.slice(0, labN)) { const fs2 = (8 + 17 * Math.sqrt(size[i]! / maxSize)) * U; ctx.font = `${fs2}px Lbl`; ctx.fillStyle = st.label; ctx.fillText(terms[i]!, X(xs[i]!) + rPx(i) + 2 * U, Y(ys[i]!)); }
  ctx.shadowBlur = 0;
}

const styles: Record<string, Style> = {
  darkSoft: { bg: "#0a0a0a", label: "#f4eedf", edgeA: 0.05, edgeMul: 0.35, nodeA: 0.9, rNode: 7 },
  darkBold: { bg: "#0a0a0a", label: "#ffffff", edgeA: 0.14, edgeMul: 0.55, nodeA: 0.95, rNode: 8 },
  white: { bg: "#ffffff", label: "#111111", edgeA: 0.08, edgeMul: 0.45, nodeA: 0.95, rNode: 7 },
  whiteBold: { bg: "#ffffff", label: "#000000", edgeA: 0.16, edgeMul: 0.6, nodeA: 1.0, rNode: 8 },
  navy: { bg: "#0d1320", label: "#e8eef7", edgeA: 0.08, edgeMul: 0.5, nodeA: 0.95, rNode: 8 },
  bigNodes: { bg: "#0a0a0a", label: "#f4eedf", edgeA: 0.06, edgeMul: 0.4, nodeA: 0.9, rNode: 12 },
};
const seeds = [17, 3, 99];

const combos: Array<{ tag: string; st: Style; seed: number }> = [];
for (const [sname, st] of Object.entries(styles)) for (const seed of seeds) combos.push({ tag: `s_${sname}_seed${seed}`, st, seed });

const cols = 3, TS = 620, cap = 36, rows = Math.ceil(combos.length / cols);
const sheet = createCanvas(cols * TS, rows * (TS + cap)); const sc = sheet.getContext("2d");
sc.fillStyle = "#222"; sc.fillRect(0, 0, sheet.width, sheet.height);
combos.forEach((cmb, idx) => {
  const pos = forceLayoutBH(ids, wE, community, { width: 2000, height: 2000, iterations: 320, seed: cmb.seed });
  const xs = ids.map((id) => pos.get(id)!.x), ys = ids.map((id) => pos.get(id)!.y), cl = ids.map((id) => community.get(id) ?? 0);
  const canvas = createCanvas(PX, PX); drawStyle(canvas.getContext("2d"), PX, cmb.st, xs, ys, cl, 300);
  fs.writeFileSync(`${OUT}/${cmb.tag}.png`, canvas.toBuffer("image/png"));
  const tile = createCanvas(TS, TS); drawStyle(tile.getContext("2d"), TS, cmb.st, xs, ys, cl, 70);
  const cx = (idx % cols) * TS, cy = Math.floor(idx / cols) * (TS + cap);
  sc.drawImage(tile, cx, cy); sc.fillStyle = "#fff"; sc.font = "22px Lbl"; sc.textBaseline = "middle"; sc.fillText(cmb.tag, cx + 8, cy + TS + cap / 2);
  console.error(`wrote ${cmb.tag}`);
});
fs.writeFileSync(`${OUT}/_styles_sheet.png`, sheet.toBuffer("image/png"));
console.error(`\nstyles sheet -> ${OUT}/_styles_sheet.png (${combos.length})`);
