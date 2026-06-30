import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Does creator engagement go with livelier comment sections?"
//
// A deliberately lightweight aggregation, split out from the heavy comment-stats
// so the kiosk card renders even when comment-stats is paused (COMMENT_STATS_ENABLED=0
// on the OOM-prone box). It never pulls comment *text* into memory — just one
// GROUP BY over the comments table plus a per-video latest-stats lookup — so it's
// cheap enough to compute live and cache hourly like the other read aggregations.
//
// For every video we have fetched comments for, flag whether the creator hearted
// any comment and/or replied, then compare comment volume — measured as the number of
// comments we've actually fetched for that video — between the engaged and non-engaged
// groups. (video_stats.comments is always null: poll-stats deliberately doesn't store a
// periodic YouTube comment count, so the fetched-comment count is the only per-video
// volume signal we have. It samples top threads rather than every comment, so it's a
// relative proxy, not the true total.) Normalise by views so a big-reach hit doesn't
// masquerade as "engaged". Correlation, not cause — the kiosk caption says so.
// -----------------------------------------------------------------------------

const asc = (a: number, b: number) => a - b;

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

type EffectRow = { hearted: number; creator_replies: number; views: number; comments: number };

function effectGroup(rows: EffectRow[]) {
  const per1k = rows.map((r) => (Number(r.comments) / Number(r.views)) * 1000).sort(asc);
  const comm = rows.map((r) => Number(r.comments)).sort(asc);
  return {
    nVideos: rows.length,
    medianComments: quantile(comm, 0.5),
    medianCommentsPer1k: quantile(per1k, 0.5),
    meanCommentsPer1k: mean(per1k),
  };
}

export type CommunityEffect = Awaited<ReturnType<typeof computeCommunityEffect>>;

export async function computeCommunityEffect(db: ReturnType<typeof createDb>) {
  const rows = await db.execute<EffectRow>(sql`
    WITH per_video AS (
      SELECT
        c.video_id,
        count(*)::int AS comments,
        count(*) FILTER (WHERE c.is_hearted)::int AS hearted,
        count(*) FILTER (WHERE c.reply_level > 0 AND c.author_is_creator)::int AS creator_replies
      FROM comments c
      GROUP BY c.video_id
    )
    SELECT pv.hearted, pv.creator_replies, pv.comments, vs.views::bigint AS views
    FROM per_video pv
    JOIN LATERAL (
      SELECT views FROM video_stats
      WHERE video_id = pv.video_id
      ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    WHERE vs.views IS NOT NULL AND vs.views > 0
  `);
  const all = rows as unknown as EffectRow[];

  return {
    generatedAt: new Date().toISOString(),
    nVideos: all.length,
    hearted: {
      active: effectGroup(all.filter((r) => Number(r.hearted) > 0)),
      passive: effectGroup(all.filter((r) => Number(r.hearted) === 0)),
    },
    replied: {
      active: effectGroup(all.filter((r) => Number(r.creator_replies) > 0)),
      passive: effectGroup(all.filter((r) => Number(r.creator_replies) === 0)),
    },
  };
}
