import { sql, type createDb } from "@datenkrake/db";
import { computePublishing, computePublishingPerChannel } from "./publishing.js";

// -----------------------------------------------------------------------------
// Pure-math helpers (operate on number arrays, no DB / IO).
// -----------------------------------------------------------------------------

function asc(a: number, b: number) { return a - b; }
function desc(a: number, b: number) { return b - a; }

function mean(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

function variance(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return s / (xs.length - 1);
}

function stddev(xs: readonly number[]): number {
  return Math.sqrt(variance(xs));
}

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo]!;
  const frac = pos - lo;
  return sorted[lo]! * (1 - frac) + sorted[hi]! * frac;
}

/** Gini coefficient on a non-negative dataset. */
export function gini(values: readonly number[]): number {
  const xs = values.filter((v) => isFinite(v) && v >= 0).slice().sort(asc);
  const n = xs.length;
  if (n < 2) return 0;
  let total = 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    total += xs[i]!;
    weighted += (i + 1) * xs[i]!;
  }
  if (total === 0) return 0;
  return (2 * weighted) / (n * total) - (n + 1) / n;
}

/** Lorenz curve points: (cumulativeShareOfPopulation, cumulativeShareOfTotal). */
export function lorenzCurve(values: readonly number[], steps = 21): Array<{ p: number; q: number }> {
  const xs = values.filter((v) => isFinite(v) && v >= 0).slice().sort(asc);
  const n = xs.length;
  if (n === 0) return [{ p: 0, q: 0 }, { p: 1, q: 0 }];
  let total = 0;
  for (const x of xs) total += x;
  if (total === 0) return [{ p: 0, q: 0 }, { p: 1, q: 1 }];

  const out: Array<{ p: number; q: number }> = [];
  for (let i = 0; i < steps; i++) {
    const p = i / (steps - 1);
    const idx = Math.min(n, Math.max(0, Math.floor(p * n)));
    let cum = 0;
    for (let j = 0; j < idx; j++) cum += xs[j]!;
    out.push({ p, q: cum / total });
  }
  return out;
}

/** Top-k% share of total. xs must already exclude nulls. */
export function paretoSplit(values: readonly number[], fractions: readonly number[]): Array<{ topPct: number; shareOfTotal: number; count: number }> {
  const xs = values.filter((v) => isFinite(v) && v >= 0).slice().sort(desc);
  const n = xs.length;
  let total = 0;
  for (const x of xs) total += x;
  if (n === 0 || total === 0) return fractions.map((f) => ({ topPct: f * 100, shareOfTotal: 0, count: 0 }));
  return fractions.map((f) => {
    const k = Math.max(1, Math.round(f * n));
    let s = 0;
    for (let i = 0; i < k; i++) s += xs[i]!;
    return { topPct: f * 100, shareOfTotal: s / total, count: k };
  });
}

/** Benford's Law check on positive numbers (first significant digit).
 * Returns observed counts/share, expected share, and the chi-square statistic. */
export function benford(values: readonly number[]): {
  digits: Array<{ digit: number; observed: number; observedShare: number; expectedShare: number }>;
  n: number;
  chiSquare: number;
} {
  const counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // index 0 unused
  let n = 0;
  for (const v of values) {
    if (!isFinite(v) || v <= 0) continue;
    // first significant digit of v
    let x = v;
    while (x >= 10) x /= 10;
    while (x < 1) x *= 10;
    const d = Math.floor(x);
    if (d < 1 || d > 9) continue;
    counts[d]!++;
    n++;
  }
  const digits = [];
  let chi = 0;
  for (let d = 1; d <= 9; d++) {
    const exp = Math.log10(1 + 1 / d);
    const observedShare = n > 0 ? counts[d]! / n : 0;
    const observed = counts[d]!;
    digits.push({ digit: d, observed, observedShare, expectedShare: exp });
    if (n > 0) {
      const expCount = exp * n;
      chi += ((observed - expCount) ** 2) / expCount;
    }
  }
  return { digits, n, chiSquare: chi };
}

/** Linear regression (ordinary least squares). */
function linearFit(xs: readonly number[], ys: readonly number[]): { slope: number; intercept: number; r2: number } {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  const xm = mean(xs);
  const ym = mean(ys);
  let num = 0;
  let den = 0;
  let totSS = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i]! - xm) * (ys[i]! - ym);
    den += (xs[i]! - xm) ** 2;
    totSS += (ys[i]! - ym) ** 2;
  }
  if (den === 0) return { slope: 0, intercept: ym, r2: 0 };
  const slope = num / den;
  const intercept = ym - slope * xm;
  let resSS = 0;
  for (let i = 0; i < n; i++) {
    const yhat = slope * xs[i]! + intercept;
    resSS += (ys[i]! - yhat) ** 2;
  }
  const r2 = totSS > 0 ? 1 - resSS / totSS : 0;
  return { slope, intercept, r2 };
}

/** Zipf's Law fit: freq(rank) ≈ C / rank^s. Returns s from log-log regression. */
export function zipfFit(freqs: readonly number[]): { exponent: number; r2: number; topN: Array<{ rank: number; freq: number }> } {
  const sorted = freqs.filter((f) => f > 0).slice().sort(desc);
  if (sorted.length < 3) return { exponent: 0, r2: 0, topN: [] };
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    xs.push(Math.log10(i + 1));
    ys.push(Math.log10(sorted[i]!));
  }
  const fit = linearFit(xs, ys);
  return {
    exponent: -fit.slope,
    r2: fit.r2,
    topN: sorted.slice(0, 25).map((f, i) => ({ rank: i + 1, freq: f })),
  };
}

/** Heaps' Law fit: V ≈ K · N^β. Samples are (tokens, uniqueTokens) pairs. */
export function heapsFit(samples: ReadonlyArray<{ tokens: number; unique: number }>): {
  beta: number;
  k: number;
  r2: number;
  points: Array<{ tokens: number; unique: number }>;
} {
  const ok = samples.filter((s) => s.tokens > 0 && s.unique > 0);
  if (ok.length < 3) return { beta: 0, k: 0, r2: 0, points: ok.slice() };
  const xs = ok.map((s) => Math.log10(s.tokens));
  const ys = ok.map((s) => Math.log10(s.unique));
  const fit = linearFit(xs, ys);
  return { beta: fit.slope, k: Math.pow(10, fit.intercept), r2: fit.r2, points: ok.slice() };
}

/** Spearman rank-order correlation between two arrays. */
export function spearman(xs: readonly number[], ys: readonly number[]): number {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (isFinite(xs[i]!) && isFinite(ys[i]!)) pairs.push([xs[i]!, ys[i]!]);
  }
  const n = pairs.length;
  if (n < 3) return 0;

  // rank with average-rank tie handling
  const rank = (arr: number[]): number[] => {
    const indexed = arr.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0]);
    const ranks = new Array<number>(arr.length);
    let i = 0;
    while (i < indexed.length) {
      let j = i;
      while (j + 1 < indexed.length && indexed[j + 1]![0] === indexed[i]![0]) j++;
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[indexed[k]![1]] = avgRank;
      i = j + 1;
    }
    return ranks;
  };
  const rx = rank(pairs.map((p) => p[0]));
  const ry = rank(pairs.map((p) => p[1]));
  const mrx = mean(rx);
  const mry = mean(ry);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (rx[i]! - mrx) * (ry[i]! - mry);
    dx += (rx[i]! - mrx) ** 2;
    dy += (ry[i]! - mry) ** 2;
  }
  if (dx === 0 || dy === 0) return 0;
  return num / Math.sqrt(dx * dy);
}

/** Sarle's bimodality coefficient. BC > 5/9 ≈ 0.555 suggests bimodality.
 *  BC = (skew² + 1) / (kurt + 3·(n-1)²/((n-2)·(n-3))). */
export function bimodalityCoefficient(xs: readonly number[]): { bc: number; skewness: number; kurtosis: number; n: number } {
  const vals = xs.filter((v) => isFinite(v));
  const n = vals.length;
  if (n < 4) return { bc: 0, skewness: 0, kurtosis: 0, n };
  const m = mean(vals);
  let m2 = 0, m3 = 0, m4 = 0;
  for (const v of vals) {
    const d = v - m;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  }
  m2 /= n; m3 /= n; m4 /= n;
  const sd = Math.sqrt(m2);
  const skewness = sd > 0 ? m3 / Math.pow(sd, 3) : 0;
  const kurtosis = m2 > 0 ? m4 / (m2 * m2) - 3 : 0; // excess kurtosis
  const correction = (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3));
  const bc = (skewness * skewness + 1) / (kurtosis + correction);
  return { bc, skewness, kurtosis, n };
}

/** Shannon entropy (bits) of a discrete probability distribution defined by counts. */
export function shannonEntropy(counts: readonly number[]): { h: number; hMax: number; normalized: number } {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return { h: 0, hMax: 0, normalized: 0 };
  let h = 0;
  let k = 0;
  for (const c of counts) {
    if (c > 0) {
      k++;
      const p = c / total;
      h -= p * Math.log2(p);
    }
  }
  const hMax = k > 1 ? Math.log2(k) : 0;
  return { h, hMax, normalized: hMax > 0 ? h / hMax : 0 };
}

/** Hill estimator for Pareto-tail exponent α above an xmin threshold. */
export function hillAlpha(values: readonly number[], xmin: number): { alpha: number; n: number } {
  const tail = values.filter((v) => isFinite(v) && v >= xmin && xmin > 0);
  const n = tail.length;
  if (n < 5) return { alpha: 0, n };
  let s = 0;
  for (const v of tail) s += Math.log(v / xmin);
  if (s === 0) return { alpha: 0, n };
  return { alpha: n / s, n };
}

/** Empirical complementary CDF on log-spaced thresholds.
 *  Returns share of values strictly greater than each threshold. */
export function ccdfLog(values: readonly number[], steps = 40): Array<{ x: number; share: number }> {
  const xs = values.filter((v) => isFinite(v) && v > 0).slice().sort(asc);
  const n = xs.length;
  if (n < 2) return [];
  const min = xs[0]!;
  const max = xs[n - 1]!;
  if (min === max) return [{ x: min, share: 1 }];
  const lo = Math.log10(min);
  const hi = Math.log10(max);
  const out: Array<{ x: number; share: number }> = [];
  for (let i = 0; i < steps; i++) {
    const x = Math.pow(10, lo + ((hi - lo) * i) / (steps - 1));
    let above = 0;
    for (let j = n - 1; j >= 0 && xs[j]! > x; j--) above++;
    const share = above / n;
    if (share > 0) out.push({ x, share });
  }
  return out;
}

/** Min/max via a loop — `Math.min(...arr)` overflows the call stack at ~10k elements. */
function minMaxLoop(xs: readonly number[]): { lo: number; hi: number } {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i]!;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return { lo, hi };
}

/** Log-binned histogram. Returns count per bin in 10^binStart..10^binEnd. */
export function logHistogram(values: readonly number[], bins = 18): Array<{ binStart: number; binEnd: number; count: number }> {
  const xs = values.filter((v) => isFinite(v) && v > 0);
  if (xs.length === 0) return [];
  const mm = minMaxLoop(xs);
  const lo = Math.log10(mm.lo);
  const hi = Math.log10(mm.hi);
  if (lo === hi) return [{ binStart: Math.pow(10, lo), binEnd: Math.pow(10, hi), count: xs.length }];
  const w = (hi - lo) / bins;
  const counts = new Array<number>(bins).fill(0);
  for (const v of xs) {
    const idx = Math.min(bins - 1, Math.floor((Math.log10(v) - lo) / w));
    counts[idx]!++;
  }
  return counts.map((c, i) => ({
    binStart: Math.pow(10, lo + i * w),
    binEnd: Math.pow(10, lo + (i + 1) * w),
    count: c,
  }));
}

/** Linear-binned histogram with optional fixed min/max bounds. */
export function linHistogram(values: readonly number[], bins = 20, minOverride?: number, maxOverride?: number): Array<{ binStart: number; binEnd: number; count: number }> {
  const xs = values.filter((v) => isFinite(v));
  if (xs.length === 0) return [];
  let lo: number, hi: number;
  if (minOverride !== undefined && maxOverride !== undefined) {
    lo = minOverride;
    hi = maxOverride;
  } else {
    const mm = minMaxLoop(xs);
    lo = minOverride !== undefined ? minOverride : mm.lo;
    hi = maxOverride !== undefined ? maxOverride : mm.hi;
  }
  if (lo === hi) return [{ binStart: lo, binEnd: hi, count: xs.length }];
  const w = (hi - lo) / bins;
  const counts = new Array<number>(bins).fill(0);
  for (const v of xs) {
    if (v < lo || v > hi) continue;
    const idx = Math.min(bins - 1, Math.floor((v - lo) / w));
    counts[idx]!++;
  }
  return counts.map((c, i) => ({ binStart: lo + i * w, binEnd: lo + (i + 1) * w, count: c }));
}

/** Reservoir-style uniform sample (deterministic, seedable). */
function sample<T>(arr: readonly T[], max: number): T[] {
  if (arr.length <= max) return arr.slice();
  const step = arr.length / max;
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(arr[Math.floor(i * step)]!);
  return out;
}

// -----------------------------------------------------------------------------
// DB-driven assembly
// -----------------------------------------------------------------------------

export type OverallStats = Awaited<ReturnType<typeof computeOverallStats>>;

export async function computeOverallStats(db: ReturnType<typeof createDb>) {
  // --- one-row totals -------------------------------------------------------
  const totalsRow = await db.execute<{
    channels: number;
    videos: number;
    transcripts: number;
    transcripts_with_text: number;
    analyzed_videos: number;
    comments: number;
    total_views: number;
    total_duration_s: number;
  }>(sql`
    SELECT
      (SELECT count(*)::int FROM channels) AS channels,
      (SELECT count(*)::int FROM videos) AS videos,
      (SELECT count(*)::int FROM transcripts) AS transcripts,
      (SELECT count(*)::int FROM transcripts WHERE no_transcript = false) AS transcripts_with_text,
      (SELECT count(*)::int FROM analysis_video) AS analyzed_videos,
      (SELECT count(*)::int FROM comments) AS comments,
      COALESCE((SELECT sum(views)::bigint FROM (
        SELECT DISTINCT ON (video_id) views FROM video_stats ORDER BY video_id, observed_at DESC
      ) latest), 0)::bigint AS total_views,
      COALESCE((SELECT sum(duration_s)::bigint FROM videos), 0)::bigint AS total_duration_s
  `);
  const totals = totalsRow[0]!;

  // --- latest views per video -----------------------------------------------
  const viewsRows = await db.execute<{ views: number | null; channel_id: string; duration_s: number | null }>(sql`
    SELECT v.channel_id, v.duration_s, latest.views
    FROM videos v
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = v.id ORDER BY observed_at DESC LIMIT 1
    ) latest ON true
  `);
  const allViews = viewsRows.map((r) => Number(r.views ?? 0)).filter((v) => v > 0);
  const allDurations = viewsRows.map((r) => Number(r.duration_s ?? 0)).filter((v) => v > 0);

  // --- uploads per channel (for entropy) ------------------------------------
  const perChannelCounts = await db.execute<{ channel_id: string; channel_title: string | null; n: number }>(sql`
    SELECT v.channel_id, c.title AS channel_title, count(*)::int AS n
    FROM videos v JOIN channels c ON c.id = v.channel_id
    GROUP BY v.channel_id, c.title
    ORDER BY n DESC
  `);

  // --- corpus aggregate for Zipf (top word freqs across all videos) ---------
  const topWordRows = await db.execute<{ phrase: string; total: number }>(sql`
    SELECT lower(x.phrase) AS phrase, sum(x.n)::int AS total
    FROM analysis_video av,
         jsonb_to_recordset(av.data->'topUnigrams') AS x(phrase text, n int)
    GROUP BY lower(x.phrase)
    HAVING sum(x.n) > 1
    ORDER BY total DESC
    LIMIT 5000
  `);

  // --- per-channel totals for Heaps fit -------------------------------------
  const heapsRows = await db.execute<{ tokens: number; unique_tokens: number }>(sql`
    SELECT
      ((data->>'totalTokens')::int)    AS tokens,
      ((data->>'vocabularySize')::int) AS unique_tokens
    FROM analysis_channel
    WHERE (data->>'totalTokens')::int > 0
  `);

  // --- per-video metrics for Spearman + scatters ----------------------------
  const metricsRows = await db.execute<{
    views: number | null;
    likes: number | null;
    comments: number | null;
    duration_s: number | null;
    is_short: boolean | null;
    wpm: number | null;
    mtld: number | null;
    sentiment: number | null;
    filler_rate: number | null;
  }>(sql`
    SELECT
      latest.views,
      cstat.likes,
      cstat.comment_count AS comments,
      v.duration_s,
      v.is_short,
      ((av.data->>'wordsPerMinute')::float)   AS wpm,
      ((av.data->>'mtld')::float)             AS mtld,
      ((av.data->'sentiment'->>'score')::float) AS sentiment,
      ((av.data->>'fillerRate')::float)       AS filler_rate
    FROM videos v
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = v.id ORDER BY observed_at DESC LIMIT 1
    ) latest ON true
    LEFT JOIN analysis_video av ON av.video_id = v.id
    LEFT JOIN LATERAL (
      SELECT count(*)::int AS comment_count, COALESCE(sum(like_count), 0)::int AS likes
      FROM comments WHERE video_id = v.id
    ) cstat ON true
  `);

  // --- publishing time: weekday × hour heatmap ------------------------------
  const heatmapRows = await db.execute<{ dow: number; hour: number; n: number }>(sql`
    SELECT
      EXTRACT(ISODOW FROM (published_at AT TIME ZONE 'Europe/Berlin'))::int AS dow,
      EXTRACT(HOUR   FROM (published_at AT TIME ZONE 'Europe/Berlin'))::int AS hour,
      count(*)::int AS n
    FROM videos
    WHERE published_at IS NOT NULL
    GROUP BY 1, 2
  `);

  // Upload-time heatmap, but only for videos whose actual upload slot DIFFERS
  // from their publish slot (premieres / scheduled releases). For the vast
  // majority upload == publish, so plotting the full upload distribution looks
  // identical to the publish one — this isolates just the deviations.
  const uploadHeatmapRows = await db.execute<{ dow: number; hour: number; n: number }>(sql`
    WITH d AS (
      SELECT
        (uploaded_at  AT TIME ZONE 'Europe/Berlin') AS ul,
        (published_at AT TIME ZONE 'Europe/Berlin') AS pl
      FROM videos
      WHERE uploaded_at IS NOT NULL AND published_at IS NOT NULL
    )
    SELECT
      EXTRACT(ISODOW FROM ul)::int AS dow,
      EXTRACT(HOUR   FROM ul)::int AS hour,
      count(*)::int AS n
    FROM d
    WHERE EXTRACT(ISODOW FROM ul) <> EXTRACT(ISODOW FROM pl)
       OR EXTRACT(HOUR   FROM ul) <> EXTRACT(HOUR   FROM pl)
    GROUP BY 1, 2
  `);

  // -------------------------------- computed --------------------------------

  const lorenz = lorenzCurve(allViews, 31);
  const giniViews = gini(allViews);
  const pareto = paretoSplit(allViews, [0.01, 0.05, 0.1, 0.2, 0.5]);
  const benfordRes = benford(allViews);
  const zipf = zipfFit(topWordRows.map((r) => Number(r.total)));
  zipf.topN = zipf.topN.map((p, i) => ({ ...p, word: topWordRows[i]?.phrase ?? "" })) as any;

  const heaps = heapsFit(heapsRows.map((r) => ({ tokens: Number(r.tokens), unique: Number(r.unique_tokens) })));

  // Build typed metric column arrays for Spearman
  const col = (k: keyof typeof metricsRows[number]) => metricsRows.map((r) => Number(r[k] ?? NaN));
  const pairs: Array<{ a: string; b: string; rho: number; n: number }> = [];
  const metricsToPair: Array<keyof typeof metricsRows[number]> = ["views", "likes", "comments", "duration_s", "wpm", "mtld", "sentiment", "filler_rate"];
  for (let i = 0; i < metricsToPair.length; i++) {
    for (let j = i + 1; j < metricsToPair.length; j++) {
      const a = col(metricsToPair[i]!);
      const b = col(metricsToPair[j]!);
      const rho = spearman(a, b);
      const n = a.filter((v, k) => isFinite(v) && isFinite(b[k]!)).length;
      if (n >= 30) pairs.push({ a: String(metricsToPair[i]), b: String(metricsToPair[j]), rho, n });
    }
  }
  pairs.sort((x, y) => Math.abs(y.rho) - Math.abs(x.rho));

  const sortedViews = allViews.slice().sort(asc);
  const viewsMedian = quantile(sortedViews, 0.5);
  const viewsP90 = quantile(sortedViews, 0.9);
  const viewsMax = sortedViews[sortedViews.length - 1] ?? 0;

  const bimo = bimodalityCoefficient(allDurations);

  const channelCountsRaw = perChannelCounts.map((r) => Number(r.n));
  const channelEntropy = shannonEntropy(channelCountsRaw);
  const totalUploads = channelCountsRaw.reduce((a, b) => a + b, 0);
  const channelDistribution = perChannelCounts.map((r) => ({
    channelId: r.channel_id,
    title: r.channel_title,
    videos: Number(r.n),
    share: totalUploads > 0 ? Number(r.n) / totalUploads : 0,
  }));

  // Pareto-tail (Hill) on the top decile of views
  const xmin = quantile(sortedViews, 0.9);
  const hill = hillAlpha(allViews, xmin);

  // engagement ratios (median)
  const ratios = metricsRows
    .filter((r) => r.views && r.likes != null)
    .map((r) => Number(r.likes) / Math.max(1, Number(r.views)));
  ratios.sort(asc);
  const medianLikeRatio = ratios.length > 0 ? quantile(ratios, 0.5) : 0;

  // --- new distributions ----------------------------------------------------
  const viewsCcdf = ccdfLog(allViews, 40);
  const viewsHistogram = logHistogram(allViews, 18);
  const durationsHistogram = logHistogram(allDurations, 18);

  const sentimentValues = metricsRows
    .map((r) => (r.sentiment != null ? Number(r.sentiment) : NaN))
    .filter((v) => isFinite(v));
  const sentimentHistogram = linHistogram(sentimentValues, 21, -1, 1);
  const sortedSent = sentimentValues.slice().sort(asc);
  const sentimentMean = mean(sentimentValues);
  const sentimentMedian = sortedSent.length > 0 ? quantile(sortedSent, 0.5) : 0;
  const sentimentPositive = sentimentValues.filter((v) => v > 0.05).length;
  const sentimentNegative = sentimentValues.filter((v) => v < -0.05).length;
  const sentimentPositivePct = sentimentValues.length > 0 ? sentimentPositive / sentimentValues.length : 0;
  const sentimentNegativePct = sentimentValues.length > 0 ? sentimentNegative / sentimentValues.length : 0;

  // --- publishing / upload heatmaps -----------------------------------------
  // Reduce raw (dow, hour, n) rows into a flat 7×24 heatmap plus peak + total.
  function buildHeatmap(rows: { dow: number; hour: number; n: number }[]) {
    const heatmap: Array<{ dow: number; hour: number; count: number }> = [];
    const grid: number[][] = Array.from({ length: 7 }, () => new Array(24).fill(0));
    for (const r of rows) {
      const dow = Number(r.dow); // 1=Mon..7=Sun
      const hour = Number(r.hour);
      const n = Number(r.n);
      if (dow >= 1 && dow <= 7 && hour >= 0 && hour <= 23) {
        grid[dow - 1]![hour] = n;
      }
    }
    let peakDow = 1;
    let peakHour = 0;
    let peakN = -1;
    let total = 0;
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        const n = grid[d]![h]!;
        total += n;
        heatmap.push({ dow: d + 1, hour: h, count: n });
        if (n > peakN) { peakN = n; peakDow = d + 1; peakHour = h; }
      }
    }
    return { heatmap, peakDow, peakHour, total };
  }
  const pub = buildHeatmap(heatmapRows);
  const upl = buildHeatmap(uploadHeatmapRows);
  const { heatmap, peakDow, peakHour } = pub;
  const totalDated = pub.total;

  // --- scatter samples (capped for SVG rendering) ---------------------------
  const viewsVsDurationAll = metricsRows
    .filter((r) => r.views && r.duration_s && Number(r.views) > 0 && Number(r.duration_s) > 0)
    .map((r) => ({ views: Number(r.views), duration: Number(r.duration_s), isShort: !!r.is_short }));
  const viewsVsLikesAll = metricsRows
    .filter((r) => r.views && r.likes != null && Number(r.views) > 0 && Number(r.likes) > 0)
    .map((r) => ({ views: Number(r.views), likes: Number(r.likes) }));
  const mtldVsDurationAll = metricsRows
    .filter((r) => r.mtld != null && r.duration_s && Number(r.duration_s) > 0)
    .map((r) => ({ mtld: Number(r.mtld), duration: Number(r.duration_s) }));

  const viewsVsDuration = sample(viewsVsDurationAll, 800);
  const viewsVsLikes = sample(viewsVsLikesAll, 800);
  const mtldVsDuration = sample(mtldVsDurationAll, 800);

  // --- per-video metric samples for the scatter-plot matrix (SPLOM) -------
  // One row per video with all 8 metrics; nulls become null in JSON so the
  // client can skip them. Sampled hard so the payload stays modest.
  const splomRowsAll = metricsRows.map((r) => ({
    views: r.views != null ? Number(r.views) : null,
    likes: r.likes != null ? Number(r.likes) : null,
    comments: r.comments != null ? Number(r.comments) : null,
    duration_s: r.duration_s != null ? Number(r.duration_s) : null,
    wpm: r.wpm != null ? Number(r.wpm) : null,
    mtld: r.mtld != null ? Number(r.mtld) : null,
    sentiment: r.sentiment != null ? Number(r.sentiment) : null,
    filler_rate: r.filler_rate != null ? Number(r.filler_rate) : null,
  }));
  const splomSamples = sample(splomRowsAll, 1200);

  // log–log fit for views vs likes (engagement scaling exponent)
  const lvFit = (() => {
    if (viewsVsLikesAll.length < 5) return { slope: 0, intercept: 0, r2: 0 };
    const xs = viewsVsLikesAll.map((p) => Math.log10(p.views));
    const ys = viewsVsLikesAll.map((p) => Math.log10(p.likes));
    return linearFit(xs, ys);
  })();

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      channels: totals.channels,
      videos: totals.videos,
      transcripts: totals.transcripts,
      transcriptsWithText: totals.transcripts_with_text,
      analyzedVideos: totals.analyzed_videos,
      comments: totals.comments,
      totalViews: Number(totals.total_views),
      totalDurationSeconds: Number(totals.total_duration_s),
    },
    views: {
      n: allViews.length,
      median: viewsMedian,
      p90: viewsP90,
      max: viewsMax,
      gini: giniViews,
      lorenz,
      pareto,
      benford: benfordRes,
      hill: { alpha: hill.alpha, xmin, n: hill.n },
      medianLikesPerView: medianLikeRatio,
      ccdf: viewsCcdf,
      histogram: viewsHistogram,
    },
    zipf: {
      exponent: zipf.exponent,
      r2: zipf.r2,
      topN: (zipf.topN as Array<{ rank: number; freq: number; word: string }>).slice(0, 20),
      sampleSize: topWordRows.length,
    },
    heaps: {
      beta: heaps.beta,
      k: heaps.k,
      r2: heaps.r2,
      points: heaps.points,
    },
    spearman: {
      pairs,
    },
    durations: {
      n: bimo.n,
      bimodalityCoefficient: bimo.bc,
      skewness: bimo.skewness,
      excessKurtosis: bimo.kurtosis,
      meanS: mean(allDurations),
      medianS: quantile(allDurations.slice().sort(asc), 0.5),
      stdS: stddev(allDurations),
      histogram: durationsHistogram,
    },
    channels: {
      entropy: channelEntropy.h,
      entropyMax: channelEntropy.hMax,
      entropyNormalized: channelEntropy.normalized,
      distribution: channelDistribution,
    },
    sentiment: {
      n: sentimentValues.length,
      mean: sentimentMean,
      median: sentimentMedian,
      positivePct: sentimentPositivePct,
      negativePct: sentimentNegativePct,
      histogram: sentimentHistogram,
    },
    publishing: {
      n: totalDated,
      peakDow,
      peakHour,
      heatmap,
    },
    uploadDeviation: {
      n: upl.total,
      peakDow: upl.peakDow,
      peakHour: upl.peakHour,
      heatmap: upl.heatmap,
    },
    publishingDetail: await computePublishing(db),
    publishingPerChannel: await computePublishingPerChannel(db),
    scatter: {
      viewsVsDuration,
      viewsVsLikes,
      mtldVsDuration,
      viewsLikesFit: { slope: lvFit.slope, intercept: lvFit.intercept, r2: lvFit.r2 },
    },
    splomSamples,
  };
}
