import { createDb, sql } from "@datenkrake/db";
import { createLogger } from "@datenkrake/shared";
import { type GraphPayload, type GraphNode } from "@datenkrake/analysis";
import { prominentHex } from "@datenkrake/yt";
import { finalizeGraph, storeGraph } from "./analyze-brand-network.js";

const log = createLogger("analyze-thumbnail-network");

const LAYOUT = 2000;
const STYLE_CLUSTERS = 8;

function thumbHref(storagePath: string): string {
  const p = storagePath.replace(/\\/g, "/");
  const idx = p.lastIndexOf("/thumbs/");
  if (idx >= 0) return p.slice(idx);
  return `/thumbs/${p.split("/").slice(-2).join("/")}`;
}

type Feat = {
  videoId: string;
  channel: string | null;
  channelId: string;
  title: string | null;
  views: number | null;
  comments: number | null;
  thumb: string | null;
  avgHex: string;
  color: string; // prominent (displayed) colour
  brightness: number;
  colorfulness: number;
  faces: number | null;
  textWords: number | null;
  vec: number[];
};

// --- tiny linear algebra: Jacobi eigen-decomposition of a symmetric matrix ---
function jacobiEigen(a: number[][], iters = 60): { values: number[]; vectors: number[][] } {
  const n = a.length;
  const v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const m = a.map((r) => r.slice());
  for (let it = 0; it < iters; it++) {
    // find largest off-diagonal
    let p = 0;
    let q = 1;
    let max = 0;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (Math.abs(m[i]![j]!) > max) {
          max = Math.abs(m[i]![j]!);
          p = i;
          q = j;
        }
    if (max < 1e-9) break;
    const app = m[p]![p]!;
    const aqq = m[q]![q]!;
    const apq = m[p]![q]!;
    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi);
    const s = Math.sin(phi);
    for (let i = 0; i < n; i++) {
      const mip = m[i]![p]!;
      const miq = m[i]![q]!;
      m[i]![p] = c * mip - s * miq;
      m[i]![q] = s * mip + c * miq;
    }
    for (let i = 0; i < n; i++) {
      const mpi = m[p]![i]!;
      const mqi = m[q]![i]!;
      m[p]![i] = c * mpi - s * mqi;
      m[q]![i] = s * mpi + c * mqi;
    }
    for (let i = 0; i < n; i++) {
      const vip = v[i]![p]!;
      const viq = v[i]![q]!;
      v[i]![p] = c * vip - s * viq;
      v[i]![q] = s * vip + c * viq;
    }
  }
  const values = m.map((r, i) => r[i]!);
  const vectors = Array.from({ length: n }, (_, j) => v.map((r) => r[j]!));
  return { values, vectors };
}

function kmeansVec(vecs: number[][], k: number, iters = 12): number[] {
  const n = vecs.length;
  if (n === 0) return [];
  k = Math.min(k, n);
  const dim = vecs[0]!.length;
  const centers = Array.from({ length: k }, (_, i) => vecs[Math.floor(((i + 0.5) / k) * n)]!.slice());
  const assign = new Array<number>(n).fill(0);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        let d = 0;
        for (let t = 0; t < dim; t++) {
          const x = vecs[i]![t]! - centers[c]![t]!;
          d += x * x;
        }
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      assign[i] = best;
    }
    const sums = Array.from({ length: k }, () => new Array<number>(dim).fill(0));
    const counts = new Array<number>(k).fill(0);
    for (let i = 0; i < n; i++) {
      const s = sums[assign[i]!]!;
      for (let t = 0; t < dim; t++) s[t]! += vecs[i]![t]!;
      counts[assign[i]!]!++;
    }
    for (let c = 0; c < k; c++) if (counts[c]! > 0) for (let t = 0; t < dim; t++) centers[c]![t] = sums[c]![t]! / counts[c]!;
  }
  return assign;
}

/** Thumbnail map built from pixel features: position = PCA of colour/structure, each
 * dot painted its own dominant colour. A genuine visual-character map (no grid). */
export async function analyzeThumbnailNetwork(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<GraphPayload> {
  const scope = channelId ? `thumbnails:${channelId}` : "thumbnails";
  const chFilter = channelId ? sql`AND v.channel_id = ${channelId}` : sql``;
  const rows = await db.execute<{
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    views: number | null;
    comment_count: number | null;
    storage_path: string | null;
    data: Record<string, unknown>;
  }>(sql`
    SELECT tf.video_id, v.channel_id, ch.title AS channel_title, ct.title AS video_title,
           vs.views, cc.c AS comment_count, th.storage_path, tf.data
    FROM thumbnail_features tf
    JOIN videos v ON v.id = tf.video_id
    JOIN channels ch ON ch.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = tf.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = tf.video_id ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    LEFT JOIN (
      SELECT video_id, count(*)::int AS c FROM comments GROUP BY video_id
    ) cc ON cc.video_id = tf.video_id
    LEFT JOIN LATERAL (
      SELECT storage_path FROM thumbnails WHERE video_id = tf.video_id ORDER BY last_seen_at DESC LIMIT 1
    ) th ON true
    WHERE TRUE ${chFilter}
  `);

  const num = (x: unknown): number => (typeof x === "number" && isFinite(x) ? x : 0);
  const hexToRgb = (hex: string): [number, number, number] => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return [128, 128, 128];
    const v = parseInt(m[1]!, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };

  const feats: Feat[] = rows.map((r) => {
    const d = r.data;
    const [ar, ag, ab] = hexToRgb(String(d.avgHex ?? "#808080"));
    return {
      videoId: r.video_id,
      channel: r.channel_title,
      channelId: r.channel_id,
      title: r.video_title,
      views: r.views === null ? null : Number(r.views),
      comments: r.comment_count === null ? null : Number(r.comment_count),
      thumb: r.storage_path ? thumbHref(r.storage_path) : null,
      avgHex: String(d.avgHex ?? "#808080"),
      color:
        typeof d.prominentHex === "string"
          ? d.prominentHex
          : prominentHex(d.dominant as Array<{ hex: string; frac: number }> | undefined),
      brightness: num(d.brightness),
      colorfulness: num(d.colorfulness),
      faces: typeof d.faces === "number" ? d.faces : null,
      textWords: typeof d.textWords === "number" ? d.textWords : null,
      vec: [
        num(d.brightness),
        num(d.contrast),
        num(d.saturation),
        num(d.colorfulness),
        num(d.busyness),
        num(d.warmRatio),
        ar / 255,
        ag / 255,
        ab / 255,
      ],
    };
  });

  if (feats.length === 0) {
    const empty = finalizeGraph(scope, "Thumbnail-Karte (Bildmerkmale)", [], []);
    empty.layout = { width: LAYOUT, height: LAYOUT };
    await storeGraph(db, empty);
    return empty;
  }

  // standardize each dimension (z-score)
  const dim = feats[0]!.vec.length;
  const mean = new Array<number>(dim).fill(0);
  const sd = new Array<number>(dim).fill(0);
  for (const f of feats) for (let t = 0; t < dim; t++) mean[t]! += f.vec[t]!;
  for (let t = 0; t < dim; t++) mean[t]! /= feats.length;
  for (const f of feats) for (let t = 0; t < dim; t++) sd[t]! += (f.vec[t]! - mean[t]!) ** 2;
  for (let t = 0; t < dim; t++) sd[t] = Math.sqrt(sd[t]! / feats.length) || 1;
  const z = feats.map((f) => f.vec.map((x, t) => (x - mean[t]!) / sd[t]!));

  // covariance + top-2 principal components → 2D projection
  const cov: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  for (const row of z) for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) cov[i]![j]! += (row[i]! * row[j]!) / z.length;
  const { values, vectors } = jacobiEigen(cov);
  const order = values.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
  const pc1 = vectors[order[0]![1]]!;
  const pc2 = vectors[order[1]![1]]!;
  const proj = z.map((row) => {
    let x = 0;
    let y = 0;
    for (let t = 0; t < dim; t++) {
      x += row[t]! * pc1[t]!;
      y += row[t]! * pc2[t]!;
    }
    return [x, y];
  });
  // normalize projection to the layout box
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of proj) {
    minX = Math.min(minX, x!); maxX = Math.max(maxX, x!);
    minY = Math.min(minY, y!); maxY = Math.max(maxY, y!);
  }
  const sx = (LAYOUT - 40) / (maxX - minX || 1);
  const sy = (LAYOUT - 40) / (maxY - minY || 1);

  const styleCluster = kmeansVec(z, STYLE_CLUSTERS);

  const nodes: GraphNode[] = feats.map((f, i) => ({
    id: f.videoId,
    label: f.title ?? f.videoId,
    x: Math.round(20 + (proj[i]![0]! - minX) * sx),
    y: Math.round(20 + (proj[i]![1]! - minY) * sy),
    community: styleCluster[i] ?? 0,
    size: f.views ?? 0,
    meta: {
      channel: f.channel,
      channelId: f.channelId,
      thumb: f.thumb,
      color: f.color,
      views: f.views ?? 0,
      comments: f.comments ?? 0,
      brightness: f.brightness,
      colorfulness: f.colorfulness,
      faces: f.faces,
      textWords: f.textWords,
    },
  }));

  const graph = finalizeGraph(scope, "Thumbnail-Karte (Bildmerkmale, PCA)", nodes, []);
  graph.layout = { width: LAYOUT, height: LAYOUT };
  await storeGraph(db, graph);
  if (!channelId) log.info(`thumbnail network: nodes=${nodes.length} (PCA, dominant-colour)`);
  return graph;
}
