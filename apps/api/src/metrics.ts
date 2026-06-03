import { Registry, Gauge, collectDefaultMetrics } from "prom-client";
import IORedis from "ioredis";
import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";

export function createMetrics(db: ReturnType<typeof createDb>, redisUrl: string) {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry, prefix: "datenkrake_" });

  const redis = new IORedis(redisUrl, { maxRetriesPerRequest: null, lazyConnect: true });
  redis.connect().catch(() => {});

  // ── global counters ────────────────────────────────────────────────────────
  const totalChannels = new Gauge({ name: "datenkrake_channels_total", help: "tracked channels", registers: [registry] });
  const totalVideos = new Gauge({ name: "datenkrake_videos_total", help: "tracked videos", registers: [registry] });
  const totalVideosByTier = new Gauge({
    name: "datenkrake_videos_by_tier_total",
    help: "tracked videos by polling tier",
    labelNames: ["tier"],
    registers: [registry],
  });
  const totalStats = new Gauge({ name: "datenkrake_video_stats_total", help: "video stats observations", registers: [registry] });
  const totalTitles = new Gauge({ name: "datenkrake_titles_total", help: "distinct titles observed", registers: [registry] });
  const totalThumbnails = new Gauge({ name: "datenkrake_thumbnails_total", help: "distinct thumbnails captured", registers: [registry] });
  const totalVariants = new Gauge({ name: "datenkrake_variants_total", help: "A/B variant bundles observed", registers: [registry] });
  const totalTranscripts = new Gauge({ name: "datenkrake_transcripts_total", help: "transcripts captured", registers: [registry] });
  const totalComments = new Gauge({ name: "datenkrake_comments_total", help: "comments captured", registers: [registry] });

  // ── per-channel ────────────────────────────────────────────────────────────
  const channelSubscribers = new Gauge({
    name: "datenkrake_channel_subscribers",
    help: "current subscriber count (latest snapshot)",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTotalViews = new Gauge({
    name: "datenkrake_channel_total_views",
    help: "total channel views (latest snapshot)",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelVideoCount = new Gauge({
    name: "datenkrake_channel_video_count",
    help: "video count reported by channel (latest snapshot)",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTrackedVideos = new Gauge({
    name: "datenkrake_channel_tracked_videos",
    help: "videos tracked by datenkrake for this channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTranscripts = new Gauge({
    name: "datenkrake_channel_transcripts",
    help: "videos with a transcript captured for this channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelMissingTranscripts = new Gauge({
    name: "datenkrake_channel_missing_transcripts",
    help: "videos where transcript is known unavailable for this channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelVariants = new Gauge({
    name: "datenkrake_channel_variants",
    help: "total A/B variant bundles seen across this channel's videos",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTitleChanges = new Gauge({
    name: "datenkrake_channel_title_changes",
    help: "extra title variations observed (distinct titles beyond first per video)",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelThumbChanges = new Gauge({
    name: "datenkrake_channel_thumbnail_changes",
    help: "extra thumbnail variations observed (distinct thumbs beyond first per video)",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelCommentsCaptured = new Gauge({
    name: "datenkrake_channel_comments_captured",
    help: "comments captured across this channel's videos",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTotalViewsTracked = new Gauge({
    name: "datenkrake_channel_views_tracked",
    help: "sum of latest views across tracked videos of the channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelTotalLikes = new Gauge({
    name: "datenkrake_channel_likes_tracked",
    help: "sum of latest like counts across tracked videos of the channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });
  const channelHeartedComments = new Gauge({
    name: "datenkrake_channel_hearted_comments",
    help: "comments hearted by the creator across this channel",
    labelNames: ["channel_id", "channel"],
    registers: [registry],
  });

  // ── per-video (top N most-viewed, to bound cardinality) ────────────────────
  const PER_VIDEO_LIMIT = 200;
  const videoViews = new Gauge({
    name: "datenkrake_video_views",
    help: "video views (latest snapshot)",
    labelNames: ["video_id", "channel_id", "channel", "title"],
    registers: [registry],
  });
  const videoLikes = new Gauge({
    name: "datenkrake_video_likes",
    help: "video likes (latest snapshot)",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoCommentCount = new Gauge({
    name: "datenkrake_video_comment_count",
    help: "video comment count (latest snapshot)",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoVariantCount = new Gauge({
    name: "datenkrake_video_variant_count",
    help: "A/B variant bundles seen for the video",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoThumbnailCount = new Gauge({
    name: "datenkrake_video_thumbnail_count",
    help: "distinct thumbnails captured for the video",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoTitleCount = new Gauge({
    name: "datenkrake_video_title_count",
    help: "distinct titles observed for the video",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoPublishedTs = new Gauge({
    name: "datenkrake_video_published_timestamp_seconds",
    help: "unix timestamp of YouTube publishDate (0 if unknown)",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoFirstSeenTs = new Gauge({
    name: "datenkrake_video_first_seen_timestamp_seconds",
    help: "unix timestamp of first discovery by datenkrake",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoAgeHours = new Gauge({
    name: "datenkrake_video_age_hours",
    help: "video age in hours since publish",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });
  const videoViewsPerHour = new Gauge({
    name: "datenkrake_video_views_per_hour",
    help: "average views/hour since publish (latest views / age)",
    labelNames: ["video_id", "channel_id", "channel", "title"],
    registers: [registry],
  });
  const videoLikeRate = new Gauge({
    name: "datenkrake_video_like_rate",
    help: "likes / views ratio (latest snapshot)",
    labelNames: ["video_id", "channel_id", "channel"],
    registers: [registry],
  });

  // ── change-rate gauges (24h windows) ───────────────────────────────────────
  const titleChanges24h = new Gauge({
    name: "datenkrake_title_changes_24h",
    help: "title variations newly observed across all videos in last 24h",
    registers: [registry],
  });
  const thumbChanges24h = new Gauge({
    name: "datenkrake_thumbnail_changes_24h",
    help: "thumbnail variations newly observed across all videos in last 24h",
    registers: [registry],
  });
  const newVideos24h = new Gauge({
    name: "datenkrake_new_videos_24h",
    help: "new videos discovered in last 24h",
    registers: [registry],
  });
  const newCommentsObs24h = new Gauge({
    name: "datenkrake_new_comments_24h",
    help: "new comments first-seen in last 24h",
    registers: [registry],
  });
  const statsObs24h = new Gauge({
    name: "datenkrake_stats_observations_24h",
    help: "video_stats rows written in last 24h",
    registers: [registry],
  });

  // ── queue health ───────────────────────────────────────────────────────────
  const queueDepth = new Gauge({
    name: "datenkrake_queue_jobs",
    help: "BullMQ jobs by queue and state",
    labelNames: ["queue", "state"],
    registers: [registry],
  });

  // Cache the collected snapshot for a short interval so /metrics scrapes from
  // Prometheus (default 30s) don't hammer the DB on every poll.
  let lastCollectedAt = 0;
  let inflight: Promise<void> | null = null;
  const CACHE_MS = 15_000;

  async function refresh() {
    const now = Date.now();
    if (now - lastCollectedAt < CACHE_MS) return;
    if (inflight) return inflight;
    inflight = (async () => {
      try {
        await collectAll();
        lastCollectedAt = Date.now();
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  async function collectAll() {
    // ── totals + 24h windows ───────────────────────────────────────────────
    const totals = await db.execute<{
      channels: string;
      videos: string;
      stats: string;
      titles: string;
      thumbnails: string;
      variants: string;
      transcripts: string;
      comments: string;
      stats_24h: string;
      titles_24h: string;
      thumbs_24h: string;
      videos_24h: string;
      comments_24h: string;
    }>(sql`
      SELECT
        (SELECT count(*) FROM channels)::text       AS channels,
        (SELECT count(*) FROM videos)::text         AS videos,
        (SELECT count(*) FROM video_stats)::text    AS stats,
        (SELECT count(*) FROM video_titles)::text   AS titles,
        (SELECT count(*) FROM thumbnails)::text     AS thumbnails,
        (SELECT count(*) FROM video_variants)::text AS variants,
        (SELECT count(*) FROM transcripts WHERE no_transcript IS NOT TRUE)::text AS transcripts,
        (SELECT count(*) FROM comments)::text       AS comments,
        (SELECT count(*) FROM video_stats   WHERE observed_at   >= now() - interval '24 hours')::text AS stats_24h,
        (SELECT count(*) FROM video_titles  WHERE first_seen_at >= now() - interval '24 hours')::text AS titles_24h,
        (SELECT count(*) FROM thumbnails    WHERE first_seen_at >= now() - interval '24 hours')::text AS thumbs_24h,
        (SELECT count(*) FROM videos        WHERE first_seen_at >= now() - interval '24 hours')::text AS videos_24h,
        (SELECT count(*) FROM comments      WHERE first_seen_at >= now() - interval '24 hours')::text AS comments_24h
    `);
    const t = totals[0]!;
    totalChannels.set(Number(t.channels));
    totalVideos.set(Number(t.videos));
    totalStats.set(Number(t.stats));
    totalTitles.set(Number(t.titles));
    totalThumbnails.set(Number(t.thumbnails));
    totalVariants.set(Number(t.variants));
    totalTranscripts.set(Number(t.transcripts));
    totalComments.set(Number(t.comments));
    statsObs24h.set(Number(t.stats_24h));
    titleChanges24h.set(Number(t.titles_24h));
    thumbChanges24h.set(Number(t.thumbs_24h));
    newVideos24h.set(Number(t.videos_24h));
    newCommentsObs24h.set(Number(t.comments_24h));

    // ── videos by tier ─────────────────────────────────────────────────────
    const byTier = await db.execute<{ tier: string; n: string }>(
      sql`SELECT tier, count(*)::text AS n FROM videos GROUP BY tier`,
    );
    totalVideosByTier.reset();
    for (const row of byTier) totalVideosByTier.labels(row.tier).set(Number(row.n));

    // ── per channel (one row per channel) ──────────────────────────────────
    const chans = await db.execute<{
      id: string;
      title: string | null;
      subscribers: string | null;
      total_views: string | null;
      video_count: string | null;
      tracked: string;
      transcripts: string;
      missing_transcripts: string;
      variants: string;
      title_changes: string;
      thumb_changes: string;
      comments_captured: string;
      views_tracked: string;
      likes_tracked: string;
      hearted: string;
    }>(sql`
      SELECT
        c.id,
        c.title,
        cs.subscribers::text,
        cs.total_views::text,
        cs.video_count::text,
        (SELECT count(*) FROM videos v WHERE v.channel_id = c.id)::text AS tracked,
        (SELECT count(*) FROM transcripts t
           JOIN videos v ON v.id = t.video_id
           WHERE v.channel_id = c.id AND t.no_transcript IS NOT TRUE)::text AS transcripts,
        (SELECT count(*) FROM transcripts t
           JOIN videos v ON v.id = t.video_id
           WHERE v.channel_id = c.id AND t.no_transcript = TRUE)::text AS missing_transcripts,
        (SELECT count(*) FROM video_variants vv
           JOIN videos v ON v.id = vv.video_id
           WHERE v.channel_id = c.id)::text AS variants,
        (SELECT GREATEST(0, count(*) - count(DISTINCT vt.video_id))
           FROM video_titles vt
           JOIN videos v ON v.id = vt.video_id
           WHERE v.channel_id = c.id)::text AS title_changes,
        (SELECT GREATEST(0, count(*) - count(DISTINCT th.video_id))
           FROM thumbnails th
           JOIN videos v ON v.id = th.video_id
           WHERE v.channel_id = c.id)::text AS thumb_changes,
        (SELECT count(*) FROM comments cm
           JOIN videos v ON v.id = cm.video_id
           WHERE v.channel_id = c.id)::text AS comments_captured,
        (SELECT COALESCE(SUM(latest.views), 0) FROM (
           SELECT DISTINCT ON (vs.video_id) vs.views
           FROM video_stats vs
           JOIN videos v ON v.id = vs.video_id
           WHERE v.channel_id = c.id
           ORDER BY vs.video_id, vs.observed_at DESC
         ) latest)::text AS views_tracked,
        (SELECT COALESCE(SUM(latest.likes), 0) FROM (
           SELECT DISTINCT ON (vs.video_id) vs.likes
           FROM video_stats vs
           JOIN videos v ON v.id = vs.video_id
           WHERE v.channel_id = c.id
           ORDER BY vs.video_id, vs.observed_at DESC
         ) latest)::text AS likes_tracked,
        (SELECT count(*) FROM comments cm
           JOIN videos v ON v.id = cm.video_id
           WHERE v.channel_id = c.id AND cm.is_hearted = TRUE)::text AS hearted
      FROM channels c
      LEFT JOIN LATERAL (
        SELECT subscribers, total_views, video_count
        FROM channel_stats
        WHERE channel_id = c.id
        ORDER BY observed_at DESC LIMIT 1
      ) cs ON true
    `);
    channelSubscribers.reset();
    channelTotalViews.reset();
    channelVideoCount.reset();
    channelTrackedVideos.reset();
    channelTranscripts.reset();
    channelMissingTranscripts.reset();
    channelVariants.reset();
    channelTitleChanges.reset();
    channelThumbChanges.reset();
    channelCommentsCaptured.reset();
    channelTotalViewsTracked.reset();
    channelTotalLikes.reset();
    channelHeartedComments.reset();
    for (const c of chans) {
      const labels = { channel_id: c.id, channel: c.title ?? c.id };
      if (c.subscribers != null) channelSubscribers.labels(labels).set(Number(c.subscribers));
      if (c.total_views != null) channelTotalViews.labels(labels).set(Number(c.total_views));
      if (c.video_count != null) channelVideoCount.labels(labels).set(Number(c.video_count));
      channelTrackedVideos.labels(labels).set(Number(c.tracked));
      channelTranscripts.labels(labels).set(Number(c.transcripts));
      channelMissingTranscripts.labels(labels).set(Number(c.missing_transcripts));
      channelVariants.labels(labels).set(Number(c.variants));
      channelTitleChanges.labels(labels).set(Number(c.title_changes));
      channelThumbChanges.labels(labels).set(Number(c.thumb_changes));
      channelCommentsCaptured.labels(labels).set(Number(c.comments_captured));
      channelTotalViewsTracked.labels(labels).set(Number(c.views_tracked));
      channelTotalLikes.labels(labels).set(Number(c.likes_tracked));
      channelHeartedComments.labels(labels).set(Number(c.hearted));
    }

    // ── top N videos by views (incl. age + velocity) ───────────────────────
    const vids = await db.execute<{
      id: string;
      channel_id: string;
      channel_title: string | null;
      title: string | null;
      views: string | null;
      likes: string | null;
      comments_count: string | null;
      variants: string;
      thumbs: string;
      titles_count: string;
      published_at_ts: string | null;
      first_seen_ts: string | null;
    }>(sql`
      SELECT v.id, v.channel_id, ch.title AS channel_title, ct.title,
        vs.views::text,
        vs.likes::text,
        vs.comments::text  AS comments_count,
        (SELECT count(DISTINCT title_id) FROM video_variants WHERE video_id = v.id)::text AS variants,
        (SELECT count(*) FROM thumbnails WHERE video_id = v.id)::text AS thumbs,
        (SELECT count(*) FROM video_titles WHERE video_id = v.id)::text AS titles_count,
        EXTRACT(epoch FROM v.published_at)::text AS published_at_ts,
        EXTRACT(epoch FROM v.first_seen_at)::text AS first_seen_ts
      FROM videos v
      JOIN channels ch ON ch.id = v.channel_id
      LEFT JOIN LATERAL (
        SELECT title FROM video_titles
        WHERE video_id = v.id AND is_canonical = true
        ORDER BY last_seen_at DESC LIMIT 1
      ) ct ON true
      LEFT JOIN LATERAL (
        SELECT views, likes, comments FROM video_stats WHERE video_id = v.id
        ORDER BY observed_at DESC LIMIT 1
      ) vs ON true
      ORDER BY (vs.views) DESC NULLS LAST
      LIMIT ${PER_VIDEO_LIMIT}
    `);
    videoViews.reset();
    videoLikes.reset();
    videoCommentCount.reset();
    videoVariantCount.reset();
    videoThumbnailCount.reset();
    videoTitleCount.reset();
    videoPublishedTs.reset();
    videoFirstSeenTs.reset();
    videoAgeHours.reset();
    videoViewsPerHour.reset();
    videoLikeRate.reset();
    const nowSec = Date.now() / 1000;
    for (const v of vids) {
      const baseLabels = { video_id: v.id, channel_id: v.channel_id, channel: v.channel_title ?? v.channel_id };
      const titleLabels = { ...baseLabels, title: v.title ?? "(unknown)" };
      const views = v.views == null ? null : Number(v.views);
      const likes = v.likes == null ? null : Number(v.likes);
      const cmts = v.comments_count == null ? null : Number(v.comments_count);
      if (views != null) videoViews.labels(titleLabels).set(views);
      if (likes != null) videoLikes.labels(baseLabels).set(likes);
      if (cmts != null) videoCommentCount.labels(baseLabels).set(cmts);
      videoVariantCount.labels(baseLabels).set(Number(v.variants));
      videoThumbnailCount.labels(baseLabels).set(Number(v.thumbs));
      videoTitleCount.labels(baseLabels).set(Number(v.titles_count));

      const publishedTs = v.published_at_ts ? Number(v.published_at_ts) : 0;
      const firstSeenTs = v.first_seen_ts ? Number(v.first_seen_ts) : 0;
      if (publishedTs > 0) videoPublishedTs.labels(baseLabels).set(publishedTs);
      if (firstSeenTs > 0) videoFirstSeenTs.labels(baseLabels).set(firstSeenTs);

      if (publishedTs > 0 && nowSec > publishedTs) {
        const ageHours = (nowSec - publishedTs) / 3600;
        videoAgeHours.labels(baseLabels).set(ageHours);
        if (views != null && ageHours > 0.5) {
          videoViewsPerHour.labels(titleLabels).set(views / ageHours);
        }
      }
      if (views != null && likes != null && views > 0) {
        videoLikeRate.labels(baseLabels).set(likes / views);
      }
    }

    // ── BullMQ queue depths ────────────────────────────────────────────────
    queueDepth.reset();
    const queues = [
      "discover-channel",
      "poll-stats",
      "poll-variants",
      "poll-transcript",
      "poll-comments",
      "analyze-video",
      "analyze-channel",
      "analyze-comments-video",
      "analyze-comments-channel",
    ];
    const states: Array<{ state: string; pattern: (q: string) => string }> = [
      { state: "waiting", pattern: (q) => `bull:${q}:wait` },
      { state: "active", pattern: (q) => `bull:${q}:active` },
      { state: "delayed", pattern: (q) => `bull:${q}:delayed` },
      { state: "failed", pattern: (q) => `bull:${q}:failed` },
    ];
    for (const q of queues) {
      for (const s of states) {
        try {
          const key = s.pattern(q);
          const type = await redis.type(key);
          let n = 0;
          if (type === "list") n = await redis.llen(key);
          else if (type === "zset") n = await redis.zcard(key);
          else if (type === "set") n = await redis.scard(key);
          if (n > 0 || s.state === "waiting" || s.state === "active") {
            queueDepth.labels(q, s.state).set(n);
          }
        } catch {
          // queue may not exist yet
        }
      }
    }
  }

  return {
    registry,
    refresh,
  };
}
