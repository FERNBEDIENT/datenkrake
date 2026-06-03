import { createDb, sql } from "@datenkrake/db";

export type ThumbStats = {
  generatedAt: string;
  counts: { analyzed: number; withFace: number; withText: number };
  correlations: Array<{ key: string; label: string; spearman: number; n: number }>;
  faceLift: { withFaceMedianViews: number; noFaceMedianViews: number; withFaceN: number; noFaceN: number } | null;
  channels: Array<{
    channel: string | null;
    n: number;
    avgHex: string;
    brightness: number;
    colorfulness: number;
    faceRate: number;
    avgTextWords: number | null;
  }>;
};

function median(a: number[]): number {
  if (a.length === 0) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function rank(values: number[]): number[] {
  const idx = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(values.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1]![0] === idx[i]![0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k]![1]] = avg;
    i = j + 1;
  }
  return r;
}

function spearman(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 8) return 0;
  const rx = rank(xs);
  const ry = rank(ys);
  const mx = rx.reduce((s, v) => s + v, 0) / n;
  const my = ry.reduce((s, v) => s + v, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (rx[i]! - mx) * (ry[i]! - my);
    dx += (rx[i]! - mx) ** 2;
    dy += (ry[i]! - my) ** 2;
  }
  return dx && dy ? Math.round((num / Math.sqrt(dx * dy)) * 1000) / 1000 : 0;
}

const FEATURES: Array<{ key: string; label: string }> = [
  { key: "brightness", label: "Helligkeit" },
  { key: "contrast", label: "Kontrast" },
  { key: "saturation", label: "Sättigung" },
  { key: "colorfulness", label: "Farbigkeit" },
  { key: "busyness", label: "Unruhe / Clutter" },
  { key: "warmRatio", label: "Warmton-Anteil" },
  { key: "biggestFaceFrac", label: "größtes Gesicht" },
  { key: "textCoverage", label: "Text-Anteil" },
];

export async function computeThumbnailStats(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<ThumbStats> {
  const rows = await db.execute<{ channel: string | null; views: number | null; data: Record<string, unknown> }>(sql`
    SELECT ch.title AS channel, vs.views, tf.data
    FROM thumbnail_features tf
    JOIN videos v ON v.id = tf.video_id
    JOIN channels ch ON ch.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = tf.video_id ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    WHERE TRUE ${channelId ? sql`AND v.channel_id = ${channelId}` : sql``}
  `);

  type R = { channel: string | null; views: number; d: Record<string, unknown> };
  const recs: R[] = rows
    .filter((r) => r.views !== null && Number(r.views) > 0)
    .map((r) => ({ channel: r.channel, views: Number(r.views), d: r.data }));

  const logViews = recs.map((r) => Math.log10(r.views + 1));
  const num = (d: Record<string, unknown>, k: string): number | null =>
    typeof d[k] === "number" && isFinite(d[k] as number) ? (d[k] as number) : null;

  const correlations = FEATURES.map((f) => {
    const pairs = recs
      .map((r, i) => [num(r.d, f.key), logViews[i]!] as const)
      .filter(([x]) => x !== null) as Array<readonly [number, number]>;
    return { key: f.key, label: f.label, spearman: spearman(pairs.map((p) => p[0]), pairs.map((p) => p[1])), n: pairs.length };
  });

  const withFace = recs.filter((r) => (num(r.d, "faces") ?? 0) >= 1);
  const noFace = recs.filter((r) => num(r.d, "faces") === 0);
  const faceLift =
    withFace.length >= 8 && noFace.length >= 8
      ? {
          withFaceMedianViews: Math.round(median(withFace.map((r) => r.views))),
          noFaceMedianViews: Math.round(median(noFace.map((r) => r.views))),
          withFaceN: withFace.length,
          noFaceN: noFace.length,
        }
      : null;

  // per-channel signatures
  const byCh = new Map<string | null, R[]>();
  for (const r of recs) {
    if (!byCh.has(r.channel)) byCh.set(r.channel, []);
    byCh.get(r.channel)!.push(r);
  }
  // Channel signature colour = the channel's most common *prominent* thumbnail
  // colour (modal bucket), not a pixel average — averaging just muddies to grey.
  const hexRgb = (hex: string): [number, number, number] => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return [128, 128, 128];
    const v = parseInt(m[1]!, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };
  const sat = (r: number, g: number, b: number): number => {
    const mx = Math.max(r, g, b);
    return mx === 0 ? 0 : (mx - Math.min(r, g, b)) / mx;
  };
  const prominentOf = (d: Record<string, unknown>): string => {
    if (typeof d.prominentHex === "string") return d.prominentHex;
    const dom = (d.dominant as Array<{ hex: string; frac: number }> | undefined) ?? [];
    let best = dom[0]?.hex ?? String(d.avgHex ?? "#808080");
    let bestScore = -Infinity;
    for (const c of dom) {
      const [r, g, b] = hexRgb(c.hex);
      const score = c.frac * (0.2 + sat(r, g, b));
      if (score > bestScore) {
        bestScore = score;
        best = c.hex;
      }
    }
    return best;
  };
  const hueOf = (r: number, g: number, b: number): number => {
    const mx = Math.max(r, g, b);
    const d = mx - Math.min(r, g, b);
    if (d === 0) return 0;
    let h: number;
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    return h < 0 ? h + 360 : h;
  };
  // Channel signature = the dominant *hue* of its prominent colours, weighted by
  // saturation (so dark/neutral thumbnails don't drag it to grey). Falls back to a
  // plain average only for genuinely neutral channels.
  const signatureColor = (rs: R[]): string => {
    const HB = 12;
    const hb = Array.from({ length: HB }, () => ({ r: 0, g: 0, b: 0, w: 0 }));
    let nr = 0, ng = 0, nb = 0, nn = 0;
    for (const r of rs) {
      const [pr, pg, pb] = hexRgb(prominentOf(r.d));
      nr += pr; ng += pg; nb += pb; nn++;
      const s = sat(pr, pg, pb);
      if (s < 0.25) continue;
      const bi = Math.min(HB - 1, Math.floor(hueOf(pr, pg, pb) / (360 / HB)));
      const e = hb[bi]!;
      e.r += pr * s; e.g += pg * s; e.b += pb * s; e.w += s;
    }
    let best: { r: number; g: number; b: number; w: number } | null = null;
    for (const e of hb) if (e.w > 0 && (!best || e.w > best.w)) best = e;
    const h = (x: number) => Math.round(x).toString(16).padStart(2, "0");
    if (best && best.w > 0) return `#${h(best.r / best.w)}${h(best.g / best.w)}${h(best.b / best.w)}`;
    return nn ? `#${h(nr / nn)}${h(ng / nn)}${h(nb / nn)}` : "#808080";
  };
  const avg = (rs: R[], k: string) => {
    const vs = rs.map((r) => num(r.d, k)).filter((x): x is number => x !== null);
    return vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : 0;
  };
  const channels = [...byCh.entries()]
    .map(([channel, rs]) => {
      const textVals = rs.map((r) => num(r.d, "textWords")).filter((x): x is number => x !== null);
      return {
        channel,
        n: rs.length,
        avgHex: signatureColor(rs),
        brightness: Math.round(avg(rs, "brightness") * 100) / 100,
        colorfulness: Math.round(avg(rs, "colorfulness") * 100) / 100,
        faceRate: Math.round((rs.filter((r) => (num(r.d, "faces") ?? 0) >= 1).length / rs.length) * 100) / 100,
        avgTextWords: textVals.length ? Math.round((textVals.reduce((s, v) => s + v, 0) / textVals.length) * 10) / 10 : null,
      };
    })
    .sort((a, b) => b.n - a.n);

  return {
    generatedAt: new Date().toISOString(),
    counts: {
      analyzed: recs.length,
      withFace: recs.filter((r) => num(r.d, "faces") !== null).length,
      withText: recs.filter((r) => num(r.d, "textCoverage") !== null).length,
    },
    correlations,
    faceLift,
    channels,
  };
}
