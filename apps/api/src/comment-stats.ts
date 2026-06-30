import { sql, type createDb } from "@datenkrake/db";
import { sentiment as scoreSentiment, tokenize } from "@datenkrake/analysis";

// -----------------------------------------------------------------------------
// German relative-time parser. YouTube returns texts like:
//   "vor 5 Minuten", "vor 1 Stunde", "vor 2 Tagen", "vor 1 Woche",
//   "vor 3 Monaten", "vor 1 Jahr", "Streamed vor 4 Tagen"
// We anchor on `firstSeenAt` (when our worker first saw the comment) and
// subtract the offset to get an approximate absolute posted_at.
// -----------------------------------------------------------------------------

const REL_RE = /(\d+)\s*(sekund|minut|stund|tag|woche|monat|jahr)/i;

/** YouTube rounds relative time aggressively. Granularity says how trustworthy
 *  the absolute timestamp is for histogram-style analyses:
 *    sub-day → hour-of-day reliable
 *    sub-week → day-of-week reliable
 *    sub-year → month-bucket reliable
 *    year    → only useful for the long-term timeline (year-level noise)
 */
export type TimeGranularity = "second" | "minute" | "hour" | "day" | "week" | "month" | "year";

export function parseGermanRelative(
  text: string | null | undefined,
  anchor: Date,
): { postedAt: Date; granularity: TimeGranularity } | null {
  if (!text) return null;
  const m = text.match(REL_RE);
  if (!m) return null;
  const n = parseInt(m[1] ?? "0", 10);
  const unit = (m[2] ?? "").toLowerCase();
  let ms = 0;
  let granularity: TimeGranularity = "second";
  if (unit.startsWith("sekund")) { ms = n * 1000; granularity = "second"; }
  else if (unit.startsWith("minut")) { ms = n * 60 * 1000; granularity = "minute"; }
  else if (unit.startsWith("stund")) { ms = n * 3600 * 1000; granularity = "hour"; }
  else if (unit.startsWith("tag")) { ms = n * 86400 * 1000; granularity = "day"; }
  else if (unit.startsWith("woche")) { ms = n * 7 * 86400 * 1000; granularity = "week"; }
  else if (unit.startsWith("monat")) { ms = n * 30 * 86400 * 1000; granularity = "month"; }
  else if (unit.startsWith("jahr")) { ms = n * 365 * 86400 * 1000; granularity = "year"; }
  else return null;
  return { postedAt: new Date(anchor.getTime() - ms), granularity };
}

export function granularityRank(g: TimeGranularity): number {
  return { second: 0, minute: 1, hour: 2, day: 3, week: 4, month: 5, year: 6 }[g];
}

// ---------- math helpers (same shape as stats.ts) ----------

const asc = (a: number, b: number) => a - b;
const desc = (a: number, b: number) => b - a;

function mean(xs: readonly number[]): number {
  if (xs.length === 0) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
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

function gini(values: readonly number[]): number {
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

function lorenz(values: readonly number[], steps = 31): Array<{ p: number; q: number }> {
  const xs = values.filter((v) => isFinite(v) && v >= 0).slice().sort(asc);
  const n = xs.length;
  if (n === 0) return [{ p: 0, q: 0 }, { p: 1, q: 0 }];
  let total = 0;
  for (const x of xs) total += x;
  if (total === 0) return [{ p: 0, q: 0 }, { p: 1, q: 1 }];
  const out: Array<{ p: number; q: number }> = [];
  for (let i = 0; i < steps; i++) {
    const p = i / (steps - 1);
    const idx = Math.min(n, Math.floor(p * n));
    let cum = 0;
    for (let j = 0; j < idx; j++) cum += xs[j]!;
    out.push({ p, q: cum / total });
  }
  return out;
}

function paretoSplit(values: readonly number[], fractions: readonly number[]) {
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

/** Min/max via a loop — `Math.min(...arr)` blows the call stack at ~10k elements. */
function minMax(xs: readonly number[]): { lo: number; hi: number } {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i]!;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return { lo, hi };
}

/** Histogram bins in log space (only for positive values). */
function logHistogram(values: readonly number[], bins: number): Array<{ binStart: number; binEnd: number; count: number }> {
  const xs = values.filter((v) => v > 0 && isFinite(v));
  if (xs.length === 0) return [];
  const logs = xs.map((v) => Math.log10(v));
  const { lo, hi } = minMax(logs);
  if (hi === lo) return [{ binStart: Math.pow(10, lo), binEnd: Math.pow(10, hi), count: xs.length }];
  const step = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (const l of logs) {
    let idx = Math.floor((l - lo) / step);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  return counts.map((c, i) => ({
    binStart: Math.pow(10, lo + i * step),
    binEnd: Math.pow(10, lo + (i + 1) * step),
    count: c,
  }));
}

/** Linear histogram with fixed range/bins. */
function linHistogram(values: readonly number[], bins: number, lo: number, hi: number): Array<{ binStart: number; binEnd: number; count: number }> {
  if (hi <= lo || bins <= 0) return [];
  const step = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of values) {
    if (!isFinite(v)) continue;
    let idx = Math.floor((v - lo) / step);
    if (idx < 0) idx = 0;
    if (idx >= bins) idx = bins - 1;
    counts[idx]++;
  }
  return counts.map((c, i) => ({ binStart: lo + i * step, binEnd: lo + (i + 1) * step, count: c }));
}

/** CCDF P(X ≥ x) at log-spaced x grid. */
function ccdfLog(values: readonly number[], steps = 40): Array<{ x: number; share: number }> {
  const xs = values.filter((v) => v > 0 && isFinite(v)).slice().sort(asc);
  const n = xs.length;
  if (n === 0) return [];
  const logHi = Math.log10(xs[n - 1]!);
  const logLo = Math.log10(xs[0]!);
  const out: Array<{ x: number; share: number }> = [];
  for (let i = 0; i < steps; i++) {
    const lx = logLo + ((logHi - logLo) * i) / (steps - 1);
    const x = Math.pow(10, lx);
    let k = 0;
    for (const v of xs) if (v >= x) k++;
    out.push({ x, share: k / n });
  }
  return out;
}

/** Spearman rank correlation. */
function spearman(xs: readonly number[], ys: readonly number[]): number {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    if (isFinite(xs[i]!) && isFinite(ys[i]!)) pairs.push([xs[i]!, ys[i]!]);
  }
  const n = pairs.length;
  if (n < 3) return 0;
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
  const mx = mean(rx);
  const my = mean(ry);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (rx[i]! - mx) * (ry[i]! - my);
    dx += (rx[i]! - mx) ** 2;
    dy += (ry[i]! - my) ** 2;
  }
  if (dx === 0 || dy === 0) return 0;
  return num / Math.sqrt(dx * dy);
}

// ---------- type ----------
export type CommentStats = Awaited<ReturnType<typeof computeCommentStats>>;

// ---------- main ----------

export async function computeCommentStats(db: ReturnType<typeof createDb>) {
  // --- one-row totals ---
  const totalsRow = await db.execute<{
    comments: number;
    unique_authors: number;
    videos_with_comments: number;
    channels_with_comments: number;
    total_likes: number;
    total_replies: number;
    hearted: number;
    from_creator: number;
    verified_authors: number;
    with_replies: number;
    top_level: number;
    fetched_replies: number;
    creator_replies: number;
  }>(sql`
    SELECT
      (SELECT count(*)::int FROM comments) AS comments,
      (SELECT count(DISTINCT author_channel_id)::int FROM comments WHERE author_channel_id IS NOT NULL) AS unique_authors,
      (SELECT count(DISTINCT video_id)::int FROM comments) AS videos_with_comments,
      (SELECT count(DISTINCT v.channel_id)::int FROM comments c JOIN videos v ON v.id = c.video_id) AS channels_with_comments,
      (SELECT COALESCE(sum(like_count), 0)::bigint FROM comments) AS total_likes,
      (SELECT COALESCE(sum(reply_count), 0)::bigint FROM comments) AS total_replies,
      (SELECT count(*)::int FROM comments WHERE is_hearted) AS hearted,
      (SELECT count(*)::int FROM comments WHERE author_is_creator) AS from_creator,
      (SELECT count(DISTINCT author_channel_id)::int FROM comments WHERE author_is_verified) AS verified_authors,
      (SELECT count(*)::int FROM comments WHERE reply_count > 0) AS with_replies,
      (SELECT count(*)::int FROM comments WHERE reply_level = 0) AS top_level,
      (SELECT count(*)::int FROM comments WHERE reply_level > 0) AS fetched_replies,
      (SELECT count(*)::int FROM comments WHERE reply_level > 0 AND author_is_creator) AS creator_replies
  `);
  const totals = totalsRow[0]!;

  // --- like distribution (need per-comment numbers) ---
  // Cap memory: pull just the numeric columns we need.
  const commentRows = await db.execute<{
    id: string;
    video_id: string;
    text: string | null;
    author_name: string | null;
    like_count: number;
    reply_count: number;
    is_hearted: boolean;
    author_is_creator: boolean;
    author_is_verified: boolean;
    text_len: number;
    word_count: number;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    author_channel_id: string | null;
    first_seen_at: Date;
    published_time_text: string | null;
    reply_level: number;
  }>(sql`
    SELECT
      c.id, c.video_id, c.text, c.author_name,
      COALESCE(c.like_count, 0)::int AS like_count,
      COALESCE(c.reply_count, 0)::int AS reply_count,
      COALESCE(c.reply_level, 0)::int AS reply_level,
      COALESCE(c.is_hearted, false) AS is_hearted,
      COALESCE(c.author_is_creator, false) AS author_is_creator,
      COALESCE(c.author_is_verified, false) AS author_is_verified,
      COALESCE(length(c.text), 0)::int AS text_len,
      COALESCE(array_length(regexp_split_to_array(trim(c.text), '\s+'), 1), 0)::int AS word_count,
      v.channel_id,
      ch.title AS channel_title,
      vt.title AS video_title,
      c.author_channel_id,
      c.first_seen_at,
      c.published_time_text
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    JOIN channels ch ON ch.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
  `);

  const likes = commentRows.map((r) => Number(r.like_count));
  const wordCounts = commentRows.map((r) => Number(r.word_count));

  // --- per-comment sentiment + posted-time approximation in one pass -------
  type ScoredComment = {
    id: string; videoId: string; channelId: string;
    channelTitle: string | null; videoTitle: string | null;
    authorName: string | null;
    text: string;
    likes: number; replies: number; isHearted: boolean;
    sentScore: number; sentNormalized: number; positive: number; negative: number;
    wordCount: number;
    postedAt: Date | null;
  };

  const scored: ScoredComment[] = [];
  // posted-time bucket maps. Only fed by comments whose granularity actually
  // resolves the time field in question — anything coarser leaks the worker's
  // polling time instead of the user's posting time.
  const hourCounts = new Array<number>(24).fill(0);
  const dowCounts = new Array<number>(7).fill(0); // 0=Mon ... 6=Sun
  const dowHourGrid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const monthCounts = new Map<string, number>(); // "YYYY-MM" -> count
  let timeParsedN = 0;
  let hourResolutionN = 0;
  let dayResolutionN = 0;
  let monthResolutionN = 0;
  const granularityCounts: Record<TimeGranularity, number> = {
    second: 0, minute: 0, hour: 0, day: 0, week: 0, month: 0, year: 0,
  };

  for (const r of commentRows) {
    const text = r.text ?? "";
    const tokens = tokenize(text);
    const sentRes = scoreSentiment(tokens);
    const parsed = parseGermanRelative(r.published_time_text, new Date(r.first_seen_at));
    let postedAt: Date | null = null;
    if (parsed) {
      timeParsedN++;
      granularityCounts[parsed.granularity]++;
      postedAt = parsed.postedAt;
      const rank = granularityRank(parsed.granularity);

      // Approximate Europe/Berlin: fixed +1h offset (CET). DST drift is ~1h on summer comments.
      const local = new Date(parsed.postedAt.getTime() + 60 * 60 * 1000);
      const hour = local.getUTCHours();
      const jsDow = local.getUTCDay(); // 0=Sun..6=Sat
      const dow = (jsDow + 6) % 7; // 0=Mon..6=Sun

      // Hour-of-day & weekday × hour: only sub-day granularity (seconds/minutes/hours).
      // "vor 2 Tagen" snaps to a multiple of 24 h so the hour is just first_seen_at's hour.
      if (rank <= granularityRank("hour")) {
        hourResolutionN++;
        hourCounts[hour]!++;
        dowHourGrid[dow]![hour]!++;
      }
      // Day-of-week: sub-day OR same-week granularity. "vor 1 Tag" rounds to a 24-47 h
      // range, so the weekday can be off by ±1 — still acceptable for a histogram.
      if (rank <= granularityRank("day")) {
        dayResolutionN++;
        dowCounts[dow]!++;
      }
      // Monthly timeline: anything up to month is reliable. "vor 1 Jahr" only resolves
      // to a year, so excluding year-grained comments avoids a spurious +1y/-1y spike.
      if (rank <= granularityRank("month")) {
        monthResolutionN++;
        const monthKey = `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}`;
        monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);
      }
    }

    scored.push({
      id: r.id,
      videoId: r.video_id,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      videoTitle: r.video_title,
      authorName: r.author_name,
      text,
      likes: Number(r.like_count),
      replies: Number(r.reply_count),
      isHearted: r.is_hearted,
      sentScore: sentRes.score,
      sentNormalized: sentRes.normalizedScore,
      positive: sentRes.positive,
      negative: sentRes.negative,
      wordCount: Number(r.word_count),
      postedAt,
    });
  }

  // --- sentiment rankings ---
  // To avoid trivial 1-word "Danke!" or "Müll" comments dominating, require ≥3 tokens
  // for "positive" and "negative" ranks, and rank by raw hit-count first
  // (more dependable than the per-1k normalized score on short texts).
  const eligible = scored.filter((c) => c.wordCount >= 3);

  const mostPositive = eligible
    .filter((c) => c.sentScore > 0)
    .slice()
    .sort((a, b) => b.sentScore - a.sentScore || b.likes - a.likes)
    .slice(0, 25);

  const mostNegative = eligible
    .filter((c) => c.sentScore < 0)
    .slice()
    .sort((a, b) => a.sentScore - b.sentScore || b.likes - a.likes)
    .slice(0, 25);

  // Random sample of true "mood" examples — 6 per mood, weighted toward higher-liked
  // so they're representative not noise.
  function moodSample(pool: ScoredComment[], take = 6): ScoredComment[] {
    const candidates = pool.slice().sort((a, b) => b.likes - a.likes).slice(0, 80);
    const out: ScoredComment[] = [];
    const used = new Set<number>();
    while (out.length < Math.min(take, candidates.length)) {
      const i = Math.floor(Math.random() * candidates.length);
      if (used.has(i)) continue;
      used.add(i);
      out.push(candidates[i]!);
    }
    return out;
  }

  const moodPositive = moodSample(eligible.filter((c) => c.sentScore >= 2));
  const moodNegative = moodSample(eligible.filter((c) => c.sentScore <= -2));
  const moodMixed = moodSample(eligible.filter((c) => c.positive >= 1 && c.negative >= 1));
  const moodNeutral = moodSample(eligible.filter((c) => c.sentScore === 0 && c.likes >= 10));

  // --- timeline (monthly) ---
  const monthsSorted = [...monthCounts.entries()]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  // overall sentiment counts across the corpus
  let posCommentCount = 0, negCommentCount = 0, neutCommentCount = 0;
  for (const c of scored) {
    if (c.sentScore > 0) posCommentCount++;
    else if (c.sentScore < 0) negCommentCount++;
    else neutCommentCount++;
  }
  const totalScored = scored.length;
  const corpusSentiment = {
    n: totalScored,
    positiveCount: posCommentCount,
    negativeCount: negCommentCount,
    neutralCount: neutCommentCount,
    positivePct: totalScored > 0 ? posCommentCount / totalScored : 0,
    negativePct: totalScored > 0 ? negCommentCount / totalScored : 0,
    neutralPct: totalScored > 0 ? neutCommentCount / totalScored : 0,
  };

  function compact(c: ScoredComment) {
    return {
      id: c.id,
      videoId: c.videoId,
      channelId: c.channelId,
      channelTitle: c.channelTitle,
      videoTitle: c.videoTitle,
      authorName: c.authorName,
      text: c.text,
      likes: c.likes,
      replies: c.replies,
      isHearted: c.isHearted,
      sentScore: c.sentScore,
      positive: c.positive,
      negative: c.negative,
      wordCount: c.wordCount,
      postedAt: c.postedAt ? c.postedAt.toISOString() : null,
    };
  }

  const likesSorted = likes.slice().sort(asc);
  const likeDist = {
    n: likes.length,
    mean: mean(likes),
    median: quantile(likesSorted, 0.5),
    p90: quantile(likesSorted, 0.9),
    p99: quantile(likesSorted, 0.99),
    max: likesSorted[likesSorted.length - 1] ?? 0,
    gini: gini(likes),
    lorenz: lorenz(likes, 31),
    pareto: paretoSplit(likes, [0.01, 0.05, 0.1, 0.2, 0.5]),
    histogram: logHistogram(
      likes.filter((v) => v > 0),
      24,
    ),
    ccdf: ccdfLog(
      likes.filter((v) => v > 0),
      40,
    ),
  };

  // --- comment length distribution ---
  const wcSorted = wordCounts.slice().sort(asc);
  const wcMax = wcSorted[wcSorted.length - 1] ?? 0;
  const lengthDist = {
    n: wordCounts.length,
    mean: mean(wordCounts),
    median: quantile(wcSorted, 0.5),
    p90: quantile(wcSorted, 0.9),
    p99: quantile(wcSorted, 0.99),
    max: wcMax,
    histogram: logHistogram(
      wordCounts.filter((v) => v > 0),
      22,
    ),
    spearmanWithLikes: spearman(wordCounts, likes),
  };

  // --- author engagement ---
  const authorCommentsMap = new Map<string, number>();
  const authorChannelsMap = new Map<string, Set<string>>();
  for (const r of commentRows) {
    if (!r.author_channel_id) continue;
    authorCommentsMap.set(r.author_channel_id, (authorCommentsMap.get(r.author_channel_id) ?? 0) + 1);
    if (!authorChannelsMap.has(r.author_channel_id)) authorChannelsMap.set(r.author_channel_id, new Set());
    authorChannelsMap.get(r.author_channel_id)!.add(r.channel_id);
  }
  const authorCounts = [...authorCommentsMap.values()];

  // cross-channel distribution: how many authors comment across N distinct channels
  const crossChannelHistogram = new Map<number, number>();
  for (const set of authorChannelsMap.values()) {
    const k = set.size;
    crossChannelHistogram.set(k, (crossChannelHistogram.get(k) ?? 0) + 1);
  }
  const crossChannelArr = [...crossChannelHistogram.entries()]
    .map(([channelsFollowed, authors]) => ({ channelsFollowed, authors }))
    .sort((a, b) => a.channelsFollowed - b.channelsFollowed);

  // Top 25 authors by comment count (need names from DB)
  const topAuthorsRow = await db.execute<{
    author_channel_id: string;
    author_name: string | null;
    comments: number;
    channels: number;
    total_likes: number;
    hearted: number;
  }>(sql`
    SELECT
      c.author_channel_id,
      MAX(c.author_name) AS author_name,
      count(*)::int AS comments,
      count(DISTINCT v.channel_id)::int AS channels,
      COALESCE(sum(c.like_count), 0)::int AS total_likes,
      count(*) FILTER (WHERE c.is_hearted)::int AS hearted
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    WHERE c.author_channel_id IS NOT NULL
    GROUP BY c.author_channel_id
    ORDER BY comments DESC
    LIMIT 25
  `);

  const authors = {
    nAuthors: authorCommentsMap.size,
    gini: gini(authorCounts),
    lorenz: lorenz(authorCounts, 31),
    pareto: paretoSplit(authorCounts, [0.01, 0.05, 0.1, 0.2, 0.5]),
    crossChannelDistribution: crossChannelArr,
    superfanCount: [...authorChannelsMap.values()].filter((s) => s.size >= 2).length,
    topAuthors: topAuthorsRow.map((r) => ({
      authorChannelId: r.author_channel_id,
      authorName: r.author_name,
      comments: Number(r.comments),
      channels: Number(r.channels),
      totalLikes: Number(r.total_likes),
      hearted: Number(r.hearted),
    })),
  };

  // --- engagement by author tier ---
  let creatorLikes = 0, creatorCount = 0;
  let verifiedLikes = 0, verifiedCount = 0;
  let regularLikes = 0, regularCount = 0;
  for (const r of commentRows) {
    const l = Number(r.like_count);
    if (r.author_is_creator) {
      creatorLikes += l;
      creatorCount++;
    } else if (r.author_is_verified) {
      verifiedLikes += l;
      verifiedCount++;
    } else {
      regularLikes += l;
      regularCount++;
    }
  }
  const engagement = {
    creator: { count: creatorCount, totalLikes: creatorLikes, meanLikes: creatorCount ? creatorLikes / creatorCount : 0 },
    verified: { count: verifiedCount, totalLikes: verifiedLikes, meanLikes: verifiedCount ? verifiedLikes / verifiedCount : 0 },
    regular: { count: regularCount, totalLikes: regularLikes, meanLikes: regularCount ? regularLikes / regularCount : 0 },
  };

  // --- reply distribution (replies *per top-level comment*; reply rows excluded) ---
  const replyHist = (() => {
    const buckets: Record<string, number> = { "0": 0, "1": 0, "2-5": 0, "6-20": 0, "21+": 0 };
    for (const row of commentRows) {
      if (row.reply_level > 0) continue;
      const r = Number(row.reply_count);
      if (r === 0) buckets["0"]!++;
      else if (r === 1) buckets["1"]!++;
      else if (r <= 5) buckets["2-5"]!++;
      else if (r <= 20) buckets["6-20"]!++;
      else buckets["21+"]!++;
    }
    return Object.entries(buckets).map(([label, count]) => ({ label, count }));
  })();

  // --- length-vs-likes scatter (subsample to 1500 random for chart) ---
  const lvlPoints: Array<{ words: number; likes: number }> = [];
  for (const r of commentRows) {
    const w = Number(r.word_count);
    const l = Number(r.like_count);
    if (w > 0) lvlPoints.push({ words: w, likes: l });
  }
  let lvlSample = lvlPoints;
  if (lvlSample.length > 1500) {
    const stride = Math.ceil(lvlSample.length / 1500);
    lvlSample = lvlSample.filter((_, i) => i % stride === 0);
  }

  // --- per-channel comparison ---
  const perChannelRow = await db.execute<{
    channel_id: string;
    title: string | null;
    comments: number;
    unique_authors: number;
    total_likes: number;
    avg_like: number;
    hearted_pct: number;
    question_pct: number;
  }>(sql`
    SELECT
      v.channel_id,
      MAX(c2.title) AS title,
      count(*)::int AS comments,
      count(DISTINCT cm.author_channel_id)::int AS unique_authors,
      COALESCE(sum(cm.like_count), 0)::int AS total_likes,
      COALESCE(avg(cm.like_count), 0)::float AS avg_like,
      (count(*) FILTER (WHERE cm.is_hearted)::float / GREATEST(count(*), 1) * 100) AS hearted_pct,
      (count(*) FILTER (WHERE cm.text ~ '\\?')::float / GREATEST(count(*), 1) * 100) AS question_pct
    FROM comments cm
    JOIN videos v ON v.id = cm.video_id
    JOIN channels c2 ON c2.id = v.channel_id
    GROUP BY v.channel_id
    ORDER BY comments DESC
  `);
  const perChannel = perChannelRow.map((r) => ({
    channelId: r.channel_id,
    title: r.title,
    comments: Number(r.comments),
    uniqueAuthors: Number(r.unique_authors),
    totalLikes: Number(r.total_likes),
    avgLike: Number(r.avg_like),
    heartedPct: Number(r.hearted_pct),
    questionPct: Number(r.question_pct),
  }));

  // --- top liked comments across corpus ---
  const topLikedRow = await db.execute<{
    id: string;
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    author_name: string | null;
    text: string;
    like_count: number;
    reply_count: number;
    is_hearted: boolean;
  }>(sql`
    SELECT
      cm.id, cm.video_id, v.channel_id,
      ch.title AS channel_title,
      vt.title AS video_title,
      cm.author_name, cm.text,
      COALESCE(cm.like_count, 0)::int AS like_count,
      COALESCE(cm.reply_count, 0)::int AS reply_count,
      COALESCE(cm.is_hearted, false) AS is_hearted
    FROM comments cm
    JOIN videos v ON v.id = cm.video_id
    JOIN channels ch ON ch.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    ORDER BY cm.like_count DESC NULLS LAST
    LIMIT 30
  `);

  // --- aggregate text features across the corpus (from per-video analysis JSON) ---
  const aggWords = await db.execute<{ phrase: string; total: number; videos: number }>(sql`
    SELECT lower(x.phrase) AS phrase, sum(x.n)::int AS total, count(DISTINCT av.video_id)::int AS videos
    FROM analysis_comments_video av,
         jsonb_to_recordset(av.data->'topUnigrams') AS x(phrase text, n int)
    GROUP BY lower(x.phrase)
    HAVING sum(x.n) > 2
    ORDER BY total DESC LIMIT 50
  `);
  const aggBigrams = await db.execute<{ phrase: string; total: number; videos: number }>(sql`
    SELECT lower(x.phrase) AS phrase, sum(x.n)::int AS total, count(DISTINCT av.video_id)::int AS videos
    FROM analysis_comments_video av,
         jsonb_to_recordset(av.data->'topBigrams') AS x(phrase text, n int)
    GROUP BY lower(x.phrase)
    HAVING sum(x.n) > 2
    ORDER BY total DESC LIMIT 50
  `);
  const aggTrigrams = await db.execute<{ phrase: string; total: number; videos: number }>(sql`
    SELECT lower(x.phrase) AS phrase, sum(x.n)::int AS total, count(DISTINCT av.video_id)::int AS videos
    FROM analysis_comments_video av,
         jsonb_to_recordset(av.data->'topTrigrams') AS x(phrase text, n int)
    GROUP BY lower(x.phrase)
    HAVING sum(x.n) > 1
    ORDER BY total DESC LIMIT 50
  `);
  const aggEmojis = await db.execute<{ emoji: string; total: number }>(sql`
    SELECT x.emoji, sum(x.n)::int AS total
    FROM analysis_comments_video av,
         jsonb_to_recordset(av.data->'topEmojis') AS x(emoji text, n int)
    GROUP BY x.emoji
    ORDER BY total DESC LIMIT 30
  `);
  const aggMentions = await db.execute<{ handle: string; total: number }>(sql`
    SELECT x.handle, sum(x.n)::int AS total
    FROM analysis_comments_video av,
         jsonb_to_recordset(av.data->'topMentions') AS x(handle text, n int)
    GROUP BY x.handle
    ORDER BY total DESC LIMIT 25
  `);

  // --- aggregate intent rates ---
  const intentAggRow = await db.execute<{
    purchase: number; product: number; content: number; howto: number;
    gratitude: number; disappointment: number; praise: number; correction: number;
    comparison: number; affiliation: number;
  }>(sql`
    SELECT
      COALESCE(sum((data->'intents'->>'purchaseIntent')::int), 0)::int AS purchase,
      COALESCE(sum((data->'intents'->>'productInquiry')::int), 0)::int AS product,
      COALESCE(sum((data->'intents'->>'contentRequest')::int), 0)::int AS content,
      COALESCE(sum((data->'intents'->>'howToQuestion')::int), 0)::int AS howto,
      COALESCE(sum((data->'intents'->>'gratitude')::int), 0)::int AS gratitude,
      COALESCE(sum((data->'intents'->>'disappointment')::int), 0)::int AS disappointment,
      COALESCE(sum((data->'intents'->>'praise')::int), 0)::int AS praise,
      COALESCE(sum((data->'intents'->>'correction')::int), 0)::int AS correction,
      COALESCE(sum((data->'intents'->>'comparison')::int), 0)::int AS comparison,
      COALESCE(sum((data->'intents'->>'affiliation')::int), 0)::int AS affiliation
    FROM analysis_comments_video
  `);
  const it = intentAggRow[0];
  const intents = [
    { key: "praise", label: "Lob", count: Number(it?.praise ?? 0) },
    { key: "gratitude", label: "Dank", count: Number(it?.gratitude ?? 0) },
    { key: "contentRequest", label: "Content-Wünsche", count: Number(it?.content ?? 0) },
    { key: "howToQuestion", label: "How-to-Fragen", count: Number(it?.howto ?? 0) },
    { key: "productInquiry", label: "Produkt-/Modellfragen", count: Number(it?.product ?? 0) },
    { key: "purchaseIntent", label: "Kaufabsicht", count: Number(it?.purchase ?? 0) },
    { key: "comparison", label: "Vergleiche", count: Number(it?.comparison ?? 0) },
    { key: "disappointment", label: "Enttäuschung", count: Number(it?.disappointment ?? 0) },
    { key: "correction", label: "Korrektur", count: Number(it?.correction ?? 0) },
    { key: "affiliation", label: "Fan-Zugehörigkeit", count: Number(it?.affiliation ?? 0) },
  ].sort((a, b) => b.count - a.count);

  // --- sentiment distribution (per-video aggregates → distribution of average sentiment) ---
  const sentimentRow = await db.execute<{ score: number; n: number }>(sql`
    SELECT
      (data->'sentiment'->>'score')::int AS score,
      (data->>'commentCount')::int AS n
    FROM analysis_comments_video
    WHERE data ? 'sentiment'
  `);
  // weighted histogram of mean sentiment per video
  const meanSentVals: number[] = [];
  for (const r of sentimentRow) {
    const s = Number(r.score);
    const n = Number(r.n);
    if (n > 0 && isFinite(s)) meanSentVals.push(s / n);
  }
  const sentSorted = meanSentVals.slice().sort(asc);
  const sentLo = sentSorted[0] ?? -1;
  const sentHi = sentSorted[sentSorted.length - 1] ?? 1;
  const sentBound = Math.max(Math.abs(sentLo), Math.abs(sentHi), 0.5);
  const sentiment = {
    n: meanSentVals.length,
    mean: mean(meanSentVals),
    median: quantile(sentSorted, 0.5),
    p10: quantile(sentSorted, 0.1),
    p90: quantile(sentSorted, 0.9),
    histogram: linHistogram(meanSentVals, 30, -sentBound, sentBound),
  };

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      comments: Number(totals.comments),
      uniqueAuthors: Number(totals.unique_authors),
      videosWithComments: Number(totals.videos_with_comments),
      channelsWithComments: Number(totals.channels_with_comments),
      totalLikes: Number(totals.total_likes),
      totalReplies: Number(totals.total_replies),
      hearted: Number(totals.hearted),
      fromCreator: Number(totals.from_creator),
      verifiedAuthors: Number(totals.verified_authors),
      withReplies: Number(totals.with_replies),
      topLevel: Number(totals.top_level),
      fetchedReplies: Number(totals.fetched_replies),
      creatorReplies: Number(totals.creator_replies),
    },
    likes: likeDist,
    length: lengthDist,
    authors,
    engagement,
    replyDistribution: replyHist,
    lengthVsLikes: lvlSample,
    perChannel,
    intents,
    sentiment,
    topWords: aggWords.map((r) => ({ word: r.phrase, total: Number(r.total), videos: Number(r.videos) })),
    topBigrams: aggBigrams.map((r) => ({ phrase: r.phrase, total: Number(r.total), videos: Number(r.videos) })),
    topTrigrams: aggTrigrams.map((r) => ({ phrase: r.phrase, total: Number(r.total), videos: Number(r.videos) })),
    topEmojis: aggEmojis.map((r) => ({ emoji: r.emoji, total: Number(r.total) })),
    topMentions: aggMentions.map((r) => ({ handle: r.handle, total: Number(r.total) })),
    topLikedComments: topLikedRow.map((r) => ({
      id: r.id,
      videoId: r.video_id,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      videoTitle: r.video_title,
      authorName: r.author_name,
      text: r.text,
      likes: Number(r.like_count),
      replies: Number(r.reply_count),
      isHearted: r.is_hearted,
    })),
    timing: {
      parsedN: timeParsedN,
      totalN: commentRows.length,
      hourResolutionN,
      dayResolutionN,
      monthResolutionN,
      granularityCounts,
      monthly: monthsSorted,
      hourOfDay: hourCounts.map((c, h) => ({ hour: h, count: c })),
      dayOfWeek: dowCounts.map((c, d) => ({ dow: d, count: c })),
      dowHourGrid: dowHourGrid.flatMap((row, d) => row.map((c, h) => ({ dow: d, hour: h, count: c }))),
    },
    corpusSentiment,
    rankedSentiment: {
      mostPositive: mostPositive.map(compact),
      mostNegative: mostNegative.map(compact),
    },
    moodExamples: {
      positive: moodPositive.map(compact),
      negative: moodNegative.map(compact),
      mixed: moodMixed.map(compact),
      neutral: moodNeutral.map(compact),
    },
  };
}
