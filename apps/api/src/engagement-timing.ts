import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Wann wird geschaut/geliked?" — engagement rhythm by clock time.
//
// We have no event log; what we have is `video_stats`, periodic snapshots of the
// cumulative view and like counters (views come from /player, likes from /next —
// see poll-stats). Comments stay null here on purpose: comment *timing* is
// reconstructed from the comments table's parsed timestamps (comment-stats), a
// better source than a periodic count.
//
// The gain between two consecutive snapshots tells us how much engagement happened
// in that interval; the interval's end timestamp tells us *when* (weekday × hour,
// Europe/Berlin). Attribution is only honest for short intervals — a gain across a
// 5-minute hot-poll lands cleanly in one hour, a day-long gap would smear across
// 24 and is dropped (≤ MAX_GAP_MIN). That restricts the signal to densely-polled
// hot/warm videos, exactly where clock attribution means something. Negative deltas
// (counter corrections / unlikes) are clamped to zero; a bounded look-back keeps the
// scan cheap on the OOM-prone box. Likes are captured going forward, so the like
// grid stays empty until enough post-rollout snapshots accrue.
// -----------------------------------------------------------------------------

const WINDOW_DAYS = 120;
const MAX_GAP_MIN = 90;
const BERLIN = sql`AT TIME ZONE 'Europe/Berlin'`;

export type EngagementTimingCell = {
  dow: number; // 1=Mon .. 7=Sun (ISODOW)
  hour: number; // 0..23
  views: number;
  likes: number;
  intervals: number;
};

export type EngagementTiming = {
  generatedAt: string;
  windowDays: number;
  maxGapMinutes: number;
  sampledIntervals: number;
  totalViews: number;
  totalLikes: number;
  grid: EngagementTimingCell[];
};

export async function computeEngagementTiming(
  db: ReturnType<typeof createDb>,
): Promise<EngagementTiming> {
  const rows = await db.execute<{
    dow: number;
    hour: number;
    views: string;
    likes: string;
    intervals: string;
  }>(sql`
    WITH deltas AS (
      SELECT
        observed_at,
        views - lag(views) OVER w AS dv,
        likes - lag(likes) OVER w AS dl,
        EXTRACT(EPOCH FROM (observed_at - lag(observed_at) OVER w)) AS gap_s
      FROM video_stats
      WHERE observed_at >= now() - (${WINDOW_DAYS} * interval '1 day')
      WINDOW w AS (PARTITION BY video_id ORDER BY observed_at)
    )
    SELECT
      EXTRACT(ISODOW FROM (observed_at ${BERLIN}))::int AS dow,
      EXTRACT(HOUR   FROM (observed_at ${BERLIN}))::int AS hour,
      sum(GREATEST(COALESCE(dv, 0), 0))::bigint AS views,
      sum(GREATEST(COALESCE(dl, 0), 0))::bigint AS likes,
      count(*)::bigint AS intervals
    FROM deltas
    WHERE gap_s IS NOT NULL AND gap_s > 0 AND gap_s <= ${MAX_GAP_MIN * 60}
    GROUP BY 1, 2
  `);

  const grid: EngagementTimingCell[] = [];
  let totalViews = 0;
  let totalLikes = 0;
  let sampledIntervals = 0;
  for (const r of rows) {
    const dow = Number(r.dow);
    const hour = Number(r.hour);
    if (dow < 1 || dow > 7 || hour < 0 || hour > 23) continue;
    const views = Number(r.views);
    const likes = Number(r.likes);
    grid.push({ dow, hour, views, likes, intervals: Number(r.intervals) });
    totalViews += views;
    totalLikes += likes;
    sampledIntervals += Number(r.intervals);
  }

  return {
    generatedAt: new Date().toISOString(),
    windowDays: WINDOW_DAYS,
    maxGapMinutes: MAX_GAP_MIN,
    sampledIntervals,
    totalViews,
    totalLikes,
    grid,
  };
}
