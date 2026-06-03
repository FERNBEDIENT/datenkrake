// Sweep layout parameters and render a PNG per combo + a labeled contact sheet.
//   npx tsx scratch/variants.mts
import fs from "node:fs";
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { louvainMultilevel, forceLayoutBH, COMMUNITY_COLORS, type WeightedEdge } from "../packages/analysis/src/index.ts";
for (const f of ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf"]) { try { GlobalFonts.registerFromPath(f, "Lbl"); } catch {} }

const PX = 1500;
const OUT = "scratch/variants";
fs.mkdirSync(OUT, { recursive: true });
const color = (c: number) => COMMUNITY_COLORS[((c % COMMUNITY_COLORS.length) + COMMUNITY_COLORS.length) % COMMUNITY_COLORS.length]!;

const g = JSON.parse(fs.readFileSync("scratch/graph.json", "utf8")) as {
  terms: string[]; n: number[]; size: number[]; brand?: boolean[]; es: number[]; et: number[]; ew: number[];
};
const gBrand = g.brand ?? g.terms.map(() => false);

type Sub = { terms: string[]; size: number[]; brand: boolean[]; es: number[]; et: number[]; ew: number[]; ids: string[]; wE: WeightedEdge[] };
function subgraph(resolution: number, mincomm: number): Sub {
  const fullIds = g.terms.map((_, i) => String(i));
  const fullEdges: WeightedEdge[] = g.es.map((s, i) => ({ source: String(s), target: String(g.et[i]!), weight: g.ew[i]! }));
  const comm0 = louvainMultilevel(fullIds, fullEdges, resolution);
  const csz = new Map<number, number>();
  for (const c of comm0.values()) csz.set(c, (csz.get(c) ?? 0) + 1);
  const liveOrig: number[] = [];
  for (let i = 0; i < g.terms.length; i++) if (gBrand[i] || (csz.get(comm0.get(String(i))!) ?? 0) >= mincomm) liveOrig.push(i);
  const newOf = new Map<number, number>(); liveOrig.forEach((o, ni) => newOf.set(o, ni));
  const terms = liveOrig.map((o) => g.terms[o]!), size = liveOrig.map((o) => g.size[o]!), brand = liveOrig.map((o) => gBrand[o]!);
  const es: number[] = [], et: number[] = [], ew: number[] = [];
  for (let e = 0; e < g.es.length; e++) {
    const a = newOf.get(g.es[e]!), b = newOf.get(g.et[e]!);
    if (a === undefined || b === undefined) continue;
    es.push(a); et.push(b); ew.push(g.ew[e]!);
  }
  const ids = terms.map((_, i) => String(i));
  const wE: WeightedEdge[] = es.map((s, i) => ({ source: String(s), target: String(et[i]!), weight: ew[i]! }));
  return { terms, size, brand, es, et, ew, ids, wE };
}

function draw(ctx: SKRSContext2D, px: number, sub: Sub, cl: number[], xs: number[], ys: number[], topLabels: number) {
  const N = sub.terms.length;
  const maxSize = Math.max(1, ...sub.size), maxW = Math.max(1, ...sub.ew);
  const M = px * 0.03, S = (px - 2 * M) / 2000, U = px / 1000;
  const X = (w: number) => M + w * S, Y = (w: number) => M + w * S;
  const rPx = (i: number) => (1.6 + 7 * Math.sqrt(sub.size[i]! / maxSize)) * U;
  ctx.fillStyle = "#0a0a0a"; ctx.fillRect(0, 0, px, px);
  for (let e = 0; e < sub.es.length; e++) {
    const a = sub.es[e]!, b = sub.et[e]!, tt = Math.sqrt(sub.ew[e]! / maxW);
    ctx.strokeStyle = color(cl[a]!); ctx.globalAlpha = 0.06 + 0.4 * tt; ctx.lineWidth = (0.25 + 1.6 * tt) * U;
    ctx.beginPath(); ctx.moveTo(X(xs[a]!), Y(ys[a]!)); ctx.lineTo(X(xs[b]!), Y(ys[b]!)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < N; i++) {
    ctx.fillStyle = color(cl[i]!); ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.arc(X(xs[i]!), Y(ys[i]!), rPx(i), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.textBaseline = "middle"; ctx.shadowColor = "#000"; ctx.shadowBlur = 3 * U;
  const set = new Set<number>([...Array(N).keys()].sort((a, b) => sub.size[b]! - sub.size[a]!).slice(0, topLabels));
  for (let i = 0; i < N; i++) if (sub.brand[i]) set.add(i);
  for (const i of set) {
    const fs2 = (sub.brand[i] ? 13 : 8 + 17 * Math.sqrt(sub.size[i]! / maxSize)) * U;
    ctx.font = `${fs2}px Lbl`; ctx.fillStyle = sub.brand[i] ? "#ffffff" : "#cdc6b6";
    ctx.fillText(sub.terms[i]!, X(xs[i]!) + rPx(i) + 2 * U, Y(ys[i]!));
  }
  ctx.shadowBlur = 0;
}

const presets: Record<string, { repulsion: number; kAnchor: number; gravity: number }> = {
  tight: { repulsion: 0.5, kAnchor: 0.28, gravity: 0.003 },
  balanced: { repulsion: 0.8, kAnchor: 0.18, gravity: 0.002 },
  spread: { repulsion: 1.5, kAnchor: 0.10, gravity: 0.0015 },
  airy: { repulsion: 2.6, kAnchor: 0.06, gravity: 0.001 },
};
const resolutions = [2, 3, 4];
const mincomms = [10, 25];

const total = resolutions.length * mincomms.length * Object.keys(presets).length;
const cols = 4, TS = 600, cap = 36, rows = Math.ceil(total / cols);
const sheet = createCanvas(cols * TS, rows * (TS + cap));
const sc = sheet.getContext("2d");
sc.fillStyle = "#000"; sc.fillRect(0, 0, sheet.width, sheet.height);

let idx = 0;
for (const res of resolutions) {
  for (const mc of mincomms) {
    const sub = subgraph(res, mc);
    const community = louvainMultilevel(sub.ids, sub.wE, res);
    const C = new Set(community.values()).size;
    for (const [pname, p] of Object.entries(presets)) {
      const pos = forceLayoutBH(sub.ids, sub.wE, community, { width: 2000, height: 2000, iterations: 320, seed: 17, ...p });
      const xs = sub.ids.map((id) => pos.get(id)!.x), ys = sub.ids.map((id) => pos.get(id)!.y);
      const cl = sub.ids.map((id) => community.get(id) ?? 0);
      const tag = `v${String(idx + 1).padStart(2, "0")}_r${res}_m${mc}_${pname}`;
      // full-res PNG
      const canvas = createCanvas(PX, PX);
      draw(canvas.getContext("2d"), PX, sub, cl, xs, ys, 300);
      fs.writeFileSync(`${OUT}/${tag}.png`, canvas.toBuffer("image/png"));
      // tile straight onto the contact sheet (canvas->canvas, no PNG decode)
      const tile = createCanvas(TS, TS);
      draw(tile.getContext("2d"), TS, sub, cl, xs, ys, 50);
      const cx = (idx % cols) * TS, cy = Math.floor(idx / cols) * (TS + cap);
      sc.drawImage(tile, cx, cy);
      sc.fillStyle = "#eee"; sc.font = "22px Lbl"; sc.textBaseline = "middle";
      sc.fillText(`${tag}  (${sub.terms.length}n ${C}c)`, cx + 8, cy + TS + cap / 2);
      console.error(`wrote ${tag}  nodes=${sub.terms.length} comm=${C}`);
      idx++;
    }
  }
}
fs.writeFileSync(`${OUT}/_contact_sheet.png`, sheet.toBuffer("image/png"));
console.error(`\ncontact sheet -> ${OUT}/_contact_sheet.png  (${total} variants)`);
