import { sql, type createDb } from "@datenkrake/db";
import { sentiment as scoreSentiment, tokenize, superfanVideoThreshold, SUPERFAN_MIN_VIDEO_SHARE } from "@datenkrake/analysis";
import { parseGermanRelative, granularityRank } from "./comment-stats.js";

// -----------------------------------------------------------------------------
// Superfans = viewers who commented on a real share of a channel's catalogue
// (≥ SUPERFAN_MIN_VIDEO_SHARE of the captured videos, floor 2), excluding the
// channel's own account. The stored channel analysis only embeds a top-15
// preview; these helpers serve the full roster (list endpoint) and a single
// fan's comments + stats (detail endpoint) live from the comments table, so the
// kiosk drill-down shows real numbers.
// -----------------------------------------------------------------------------

const asc = (a: number, b: number) => a - b;

/** Gini coefficient over non-negative values (0 = equal, →1 = concentrated). */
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

/** Lorenz curve points (cumulative share of total vs. share of population). */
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

export type ChannelSuperfans = Awaited<ReturnType<typeof computeChannelSuperfans>>;

/** Full superfan roster for a channel, sorted by videos engaged then comments. */
export async function computeChannelSuperfans(db: ReturnType<typeof createDb>, channelId: string) {
  // The superfan threshold scales with the channel's catalogue: a fan must have
  // commented on ≥ SUPERFAN_MIN_VIDEO_SHARE of the videos we captured comments for
  // (floor of 2). Computed here and applied in the HAVING below.
  const capRow = (await db.execute<{ captured: number }>(sql`
    SELECT count(DISTINCT c.video_id)::int AS captured
    FROM comments c JOIN videos v ON v.id = c.video_id
    WHERE v.channel_id = ${channelId}
  `))[0];
  const capturedVideos = Number(capRow?.captured ?? 0);
  const minVideos = superfanVideoThreshold(capturedVideos);

  const rows = await db.execute<{
    author_channel_id: string;
    author_name: string | null;
    comments: number;
    videos: number;
    total_likes: number;
    hearted: number;
    first_seen: Date;
    last_seen: Date;
  }>(sql`
    SELECT
      c.author_channel_id,
      MAX(c.author_name) AS author_name,
      count(*)::int AS comments,
      count(DISTINCT c.video_id)::int AS videos,
      COALESCE(sum(c.like_count), 0)::int AS total_likes,
      count(*) FILTER (WHERE c.is_hearted)::int AS hearted,
      min(c.first_seen_at) AS first_seen,
      max(c.first_seen_at) AS last_seen
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    WHERE v.channel_id = ${channelId}
      AND c.author_channel_id IS NOT NULL
      AND c.author_channel_id <> ${channelId}        -- exclude the channel's own account
      AND NOT COALESCE(c.author_is_creator, false)    -- ...and anything YouTube badges as the creator
    GROUP BY c.author_channel_id
    HAVING count(DISTINCT c.video_id) >= ${minVideos}
    ORDER BY count(DISTINCT c.video_id) DESC, count(*) DESC
  `);

  const superfans = rows.map((r) => ({
    authorChannelId: r.author_channel_id,
    authorName: r.author_name,
    comments: Number(r.comments),
    videos: Number(r.videos),
    totalLikes: Number(r.total_likes),
    hearted: Number(r.hearted),
    avgLikes: Number(r.comments) > 0 ? Number(r.total_likes) / Number(r.comments) : 0,
    firstSeen: new Date(r.first_seen).toISOString(),
    lastSeen: new Date(r.last_seen).toISOString(),
  }));

  const commentCounts = superfans.map((s) => s.comments);
  const totalComments = commentCounts.reduce((a, b) => a + b, 0);
  const totalLikes = superfans.reduce((a, b) => a + b.totalLikes, 0);

  // How many channel comments overall, so we can show what share superfans drive.
  const totRow = (await db.execute<{ total: number }>(sql`
    SELECT count(*)::int AS total
    FROM comments c JOIN videos v ON v.id = c.video_id
    WHERE v.channel_id = ${channelId}
  `))[0];
  const channelTotalComments = Number(totRow?.total ?? 0);

  return {
    channelId,
    superfanCount: superfans.length,
    minVideos,
    minShare: SUPERFAN_MIN_VIDEO_SHARE,
    capturedVideos,
    totalComments,
    totalLikes,
    channelTotalComments,
    commentShare: channelTotalComments > 0 ? totalComments / channelTotalComments : 0,
    gini: gini(commentCounts),
    lorenz: lorenz(commentCounts, 31),
    superfans,
  };
}

export type SuperfanDetail = Awaited<ReturnType<typeof computeSuperfanDetail>>;

/** A single superfan's comments on a channel + derived stats and timeline. */
export async function computeSuperfanDetail(
  db: ReturnType<typeof createDb>,
  channelId: string,
  authorChannelId: string,
) {
  const commentRows = await db.execute<{
    id: string;
    video_id: string;
    video_title: string | null;
    author_name: string | null;
    text: string | null;
    like_count: number;
    reply_count: number;
    is_hearted: boolean;
    reply_level: number;
    first_seen_at: Date;
    published_time_text: string | null;
  }>(sql`
    SELECT
      c.id, c.video_id,
      vt.title AS video_title,
      c.author_name, c.text,
      COALESCE(c.like_count, 0)::int AS like_count,
      COALESCE(c.reply_count, 0)::int AS reply_count,
      COALESCE(c.is_hearted, false) AS is_hearted,
      COALESCE(c.reply_level, 0)::int AS reply_level,
      c.first_seen_at,
      c.published_time_text
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE v.channel_id = ${channelId} AND c.author_channel_id = ${authorChannelId}
    ORDER BY c.like_count DESC NULLS LAST, c.first_seen_at DESC
  `);

  if (commentRows.length === 0) {
    return { status: "not_found" as const };
  }

  let authorName: string | null = null;
  let totalLikes = 0;
  let hearted = 0;
  let positive = 0;
  let negative = 0;
  let firstSeen = new Date(commentRows[0]!.first_seen_at).getTime();
  let lastSeen = firstSeen;

  // Per-video roll-up and approximate posting-time monthly timeline.
  const perVideo = new Map<string, { videoId: string; title: string | null; count: number; likes: number }>();
  const monthCounts = new Map<string, number>();

  const comments = commentRows.map((r) => {
    const text = r.text ?? "";
    if (!authorName && r.author_name) authorName = r.author_name;
    const likes = Number(r.like_count);
    totalLikes += likes;
    if (r.is_hearted) hearted++;

    const sent = scoreSentiment(tokenize(text));
    if (sent.score > 0) positive++;
    else if (sent.score < 0) negative++;

    const seenMs = new Date(r.first_seen_at).getTime();
    if (seenMs < firstSeen) firstSeen = seenMs;
    if (seenMs > lastSeen) lastSeen = seenMs;

    const pv = perVideo.get(r.video_id) ?? { videoId: r.video_id, title: r.video_title, count: 0, likes: 0 };
    pv.count++;
    pv.likes += likes;
    if (!pv.title && r.video_title) pv.title = r.video_title;
    perVideo.set(r.video_id, pv);

    // Approximate posting month from the YouTube relative-time text. Only month-or-finer
    // granularity is reliable enough to bucket (matches comment-stats.ts).
    const parsed = parseGermanRelative(r.published_time_text, new Date(r.first_seen_at));
    let postedAt: string | null = null;
    if (parsed) {
      postedAt = parsed.postedAt.toISOString();
      if (granularityRank(parsed.granularity) <= granularityRank("month")) {
        const local = new Date(parsed.postedAt.getTime() + 60 * 60 * 1000); // ~Europe/Berlin
        const key = `${local.getUTCFullYear()}-${String(local.getUTCMonth() + 1).padStart(2, "0")}`;
        monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
      }
    }

    return {
      id: r.id,
      videoId: r.video_id,
      videoTitle: r.video_title,
      text: text.slice(0, 600),
      likes,
      replies: Number(r.reply_count),
      isHearted: r.is_hearted,
      replyLevel: Number(r.reply_level),
      postedAt,
    };
  });

  const n = comments.length;
  const byVideo = [...perVideo.values()].sort((a, b) => b.count - a.count || b.likes - a.likes);
  const monthly = [...monthCounts.entries()]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return {
    status: "ok" as const,
    channelId,
    author: {
      authorChannelId,
      authorName,
      comments: n,
      videos: perVideo.size,
      totalLikes,
      avgLikes: n > 0 ? totalLikes / n : 0,
      hearted,
      firstSeen: new Date(firstSeen).toISOString(),
      lastSeen: new Date(lastSeen).toISOString(),
      positivePct: n > 0 ? (positive / n) * 100 : 0,
      negativePct: n > 0 ? (negative / n) * 100 : 0,
    },
    byVideo,
    monthly,
    comments,
  };
}
