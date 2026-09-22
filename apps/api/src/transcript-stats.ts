import { createDb, sql } from "@datenkrake/db";
import { STOPWORDS, FILLERS } from "@datenkrake/analysis";

// Speaking-style statistics derived from stored transcripts: how fast each channel
// talks (words per minute over the spoken span), how much of the runtime is speech,
// how many filler words ("äh", "halt", "quasi" …) pepper the talk, and how rich the
// spoken vocabulary is — plus how each of those correlates with a video's views.
// Mirrors thumbnail-stats.ts (correlations + a median lift + per-channel signatures).

export type TranscriptStats = {
  generatedAt: string;
  counts: { analyzed: number; totalWords: number; withDuration: number };
  overall: { medianWpm: number; medianFillerPer100: number; medianWordsPerVideo: number } | null;
  correlations: Array<{ key: string; label: string; spearman: number; n: number }>;
  // Median views of the faster-talking vs the slower-talking half of all videos.
  speedLift: { fastMedianViews: number; slowMedianViews: number; fastN: number; slowN: number; thresholdWpm: number } | null;
  channels: Array<{
    channelId: string;
    channel: string | null;
    n: number;
    wpm: number;
    wordsPerVideo: number;
    talkDensity: number | null;
    fillerPer100: number;
    richness: number;
  }>;
};

type Seg = { start?: number; duration?: number; text?: string };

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

const WORD_RE = /[A-Za-zÄÖÜäöüß]+(?:['’-][A-Za-zÄÖÜäöüß]+)*/g;

// Per-video speaking metrics. Returns null when the transcript is too thin to score.
type Per = {
  channelId: string;
  channel: string | null;
  views: number | null;
  wpm: number;
  words: number;
  talkDensity: number | null;
  fillerPer100: number;
  richness: number;
};

function scoreTranscript(chId: string, channel: string | null, durationS: number | null, views: number | null, segs: Seg[]): Per | null {
  let words = 0;
  let fillers = 0;
  let minStart = Infinity;
  let maxEnd = -Infinity;
  const contentTypes = new Set<string>();
  let contentTokens = 0;
  for (const s of segs) {
    const start = typeof s.start === "number" ? s.start : null;
    const dur = typeof s.duration === "number" ? s.duration : 0;
    if (start !== null) {
      if (start < minStart) minStart = start;
      if (start + dur > maxEnd) maxEnd = start + dur;
    }
    const toks = (s.text ?? "").match(WORD_RE);
    if (!toks) continue;
    for (const t of toks) {
      words++;
      const lo = t.toLowerCase();
      if (FILLERS.has(lo)) fillers++;
      if (!STOPWORDS.has(lo) && !FILLERS.has(lo) && lo.length >= 3) {
        contentTokens++;
        contentTypes.add(lo);
      }
    }
  }

  // The spoken span: from the first caption's start to the last caption's end.
  const span = isFinite(minStart) && maxEnd > minStart ? maxEnd - minStart : 0;
  // Need a meaningful amount of speech to estimate a rate.
  if (words < 50 || span < 30) return null;

  const wpm = words / (span / 60);
  // Implausible rates come from broken/overlapping caption timings — drop them.
  if (wpm < 40 || wpm > 400) return null;

  const talkDensity =
    durationS && durationS > 0 ? Math.min(1, span / durationS) : null;
  const fillerPer100 = (fillers / words) * 100;
  // Guiraud's R (types / sqrt(tokens)) — lexical richness that, unlike raw
  // type-token ratio, barely moves with transcript length.
  const richness = contentTokens > 0 ? contentTypes.size / Math.sqrt(contentTokens) : 0;

  return { channelId: chId, channel, views, wpm, words, talkDensity, fillerPer100, richness };
}

export async function computeTranscriptStats(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<TranscriptStats> {
  const rows = await db.execute<{
    channel_id: string;
    channel: string | null;
    duration_s: number | null;
    views: number | null;
    segments: Seg[];
  }>(sql`
    SELECT v.channel_id, ch.title AS channel, v.duration_s, vs.views, t.segments
    FROM transcripts t
    JOIN videos v ON v.id = t.video_id
    JOIN channels ch ON ch.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = t.video_id ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    WHERE t.no_transcript IS NOT TRUE
    ${channelId ? sql`AND v.channel_id = ${channelId}` : sql``}
  `);

  const per: Per[] = [];
  for (const r of rows) {
    const p = scoreTranscript(r.channel_id, r.channel, r.views !== null ? Number(r.views) : null, r.duration_s, (r.segments ?? []) as Seg[]);
    if (p) per.push(p);
  }

  if (per.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      counts: { analyzed: 0, totalWords: 0, withDuration: 0 },
      overall: null,
      correlations: [],
      speedLift: null,
      channels: [],
    };
  }

  // ---- correlations vs views (only videos with a known view count) ----
  const withViews = per.filter((p) => p.views !== null && p.views > 0) as Array<Per & { views: number }>;
  const logViews = withViews.map((p) => Math.log10(p.views + 1));
  const FEATURES: Array<{ key: string; label: string; get: (p: Per) => number | null }> = [
    { key: "wpm", label: "Sprechtempo (Wörter/Min.)", get: (p) => p.wpm },
    { key: "talkDensity", label: "Sprechanteil (Redezeit/Länge)", get: (p) => p.talkDensity },
    { key: "fillerPer100", label: "Füllwörter je 100 Wörter", get: (p) => p.fillerPer100 },
    { key: "richness", label: "Wortschatz-Reichtum", get: (p) => p.richness },
    { key: "words", label: "Gesprochene Wörter (Länge)", get: (p) => p.words },
  ];
  const correlations = FEATURES.map((f) => {
    const pairs = withViews
      .map((p, i) => [f.get(p), logViews[i]!] as const)
      .filter(([x]) => x !== null) as Array<readonly [number, number]>;
    return { key: f.key, label: f.label, spearman: spearman(pairs.map((p) => p[0]), pairs.map((p) => p[1])), n: pairs.length };
  });

  // ---- fast vs slow talkers → median views ----
  let speedLift: TranscriptStats["speedLift"] = null;
  if (withViews.length >= 16) {
    const thr = median(withViews.map((p) => p.wpm));
    const fast = withViews.filter((p) => p.wpm >= thr);
    const slow = withViews.filter((p) => p.wpm < thr);
    if (fast.length >= 8 && slow.length >= 8) {
      speedLift = {
        fastMedianViews: Math.round(median(fast.map((p) => p.views))),
        slowMedianViews: Math.round(median(slow.map((p) => p.views))),
        fastN: fast.length,
        slowN: slow.length,
        thresholdWpm: Math.round(thr),
      };
    }
  }

  // ---- per-channel speaking signatures ----
  const byCh = new Map<string, Per[]>();
  for (const p of per) {
    if (!byCh.has(p.channelId)) byCh.set(p.channelId, []);
    byCh.get(p.channelId)!.push(p);
  }
  const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
  const channels = [...byCh.entries()]
    .map(([chId, ps]) => {
      const dens = ps.map((p) => p.talkDensity).filter((x): x is number => x !== null);
      return {
        channelId: chId,
        channel: ps[0]!.channel,
        n: ps.length,
        wpm: Math.round(mean(ps.map((p) => p.wpm))),
        wordsPerVideo: Math.round(mean(ps.map((p) => p.words))),
        talkDensity: dens.length ? Math.round(mean(dens) * 100) / 100 : null,
        fillerPer100: Math.round(mean(ps.map((p) => p.fillerPer100)) * 100) / 100,
        richness: Math.round(mean(ps.map((p) => p.richness)) * 10) / 10,
      };
    })
    .sort((a, b) => b.wpm - a.wpm);

  return {
    generatedAt: new Date().toISOString(),
    counts: {
      analyzed: per.length,
      totalWords: per.reduce((s, p) => s + p.words, 0),
      withDuration: per.filter((p) => p.talkDensity !== null).length,
    },
    overall: {
      medianWpm: Math.round(median(per.map((p) => p.wpm))),
      medianFillerPer100: Math.round(median(per.map((p) => p.fillerPer100)) * 100) / 100,
      medianWordsPerVideo: Math.round(median(per.map((p) => p.words))),
    },
    correlations,
    speedLift,
    channels,
  };
}
