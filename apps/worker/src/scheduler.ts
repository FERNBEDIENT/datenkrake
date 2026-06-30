import { Queue, Worker, QueueEvents } from "bullmq";
import { createDb, channels, videos, transcripts, commentsMeta, analysisCommentsVideo, eq, desc, sql, lt, isNull, or } from "@datenkrake/db";
import { createLogger, env } from "@datenkrake/shared";
import { createRedis } from "./redis.js";
import { discoverChannel } from "./jobs/discover-channel.js";
import { pollStats } from "./jobs/poll-stats.js";
import { pollVariants } from "./jobs/poll-variants.js";
import { pollTranscript } from "./jobs/poll-transcript.js";
import { pollStoryboard } from "./jobs/poll-storyboard.js";
import { pollAdSegments } from "./jobs/poll-ad-segments.js";
import { pollPosts } from "./jobs/poll-posts.js";
import { pollComments } from "./jobs/poll-comments.js";
import { analyzeOneVideo } from "./jobs/analyze-video.js";
import { analyzeOneChannel } from "./jobs/analyze-channel.js";
import { analyzeOneVideoComments } from "./jobs/analyze-comments-video.js";
import { analyzeOneChannelComments } from "./jobs/analyze-comments-channel.js";
import { analyzeNetwork } from "./jobs/analyze-network.js";
import { analyzeCommenterNetwork } from "./jobs/analyze-commenter-network.js";
import { analyzeKeywordNetwork } from "./jobs/analyze-keyword-network.js";
import { analyzeBrandNetwork } from "./jobs/analyze-brand-network.js";
import { analyzeTranscriptNetwork } from "./jobs/analyze-transcript-network.js";
import { analyzeThumbnailNetwork } from "./jobs/analyze-thumbnail-network.js";
import { analyzeThumbImage } from "./jobs/analyze-thumb-image.js";

const log = createLogger("scheduler");

const connection = createRedis();
const db = createDb(env.DATABASE_URL());

export const channelQueue = new Queue("discover-channel", { connection });
export const statsQueue = new Queue("poll-stats", { connection });
export const variantsQueue = new Queue("poll-variants", { connection });
export const transcriptQueue = new Queue("poll-transcript", { connection });
export const storyboardQueue = new Queue("poll-storyboard", { connection });
export const adSegmentsQueue = new Queue("poll-ad-segments", { connection });
export const postsQueue = new Queue("poll-posts", { connection });
export const commentsQueue = new Queue("poll-comments", { connection });
export const analyzeCommentsVideoQueue = new Queue("analyze-comments-video", { connection });
export const analyzeCommentsChannelQueue = new Queue("analyze-comments-channel", { connection });
export const analyzeVideoQueue = new Queue("analyze-video", { connection });
export const analyzeChannelQueue = new Queue("analyze-channel", { connection });
export const analyzeNetworkQueue = new Queue("analyze-network", { connection });
export const channelGraphsQueue = new Queue("analyze-channel-graphs", { connection });
export const thumbImageQueue = new Queue("analyze-thumb-image", { connection });

const concurrency = 2;

new Worker(
  "discover-channel",
  async (job) => {
    const newVideoIds = await discoverChannel(db, job.data.channelId as string);
    // Fresh uploads: grab stats + A/B variants immediately rather than waiting
    // for the next tiered tick, so we catch early title/thumbnail experiments.
    for (const id of newVideoIds) {
      await statsQueue.add(
        "stats",
        { videoId: id },
        { jobId: `stats-new-${id}`, removeOnComplete: 1000, removeOnFail: 100 },
      );
      await variantsQueue.add(
        "variants",
        { videoId: id },
        { jobId: `variants-new-${id}`, removeOnComplete: 200, removeOnFail: 50 },
      );
    }
  },
  { connection, concurrency },
);

new Worker(
  "poll-stats",
  async (job) => pollStats(db, job.data.videoId as string),
  { connection, concurrency: 4 },
);

new Worker(
  "poll-variants",
  async (job) => pollVariants(db, job.data.videoId as string),
  { connection, concurrency: 2 },
);

new Worker(
  "poll-transcript",
  async (job) => pollTranscript(db, job.data.videoId as string),
  { connection, concurrency: 6 },
);

new Worker(
  "poll-comments",
  async (job) => pollComments(db, job.data.videoId as string),
  { connection, concurrency: 2 },
);

// Storyboard capture: a 1.5MB watch-page scrape + a dozen small sprite downloads
// per video. Network-bound and one-shot per video, so keep concurrency low on the
// shared box.
new Worker(
  "poll-storyboard",
  async (job) => pollStoryboard(db, job.data.videoId as string),
  { connection, concurrency: 2 },
);

new Worker(
  "poll-posts",
  async (job) => pollPosts(db, job.data.channelId as string),
  { connection, concurrency: 2 },
);

// Ad/sponsor positions: one SponsorBlock API call + a transcript scan per video.
// Light and one-shot per video (positions are static once a video matures), so keep
// concurrency low and let the staleness gate refresh slowly.
new Worker(
  "poll-ad-segments",
  async (job) => pollAdSegments(db, job.data.videoId as string),
  { connection, concurrency: 2 },
);

new Worker(
  "analyze-video",
  async (job) => analyzeOneVideo(db, job.data.videoId as string),
  { connection, concurrency: 3 },
);

new Worker(
  "analyze-channel",
  async (job) => analyzeOneChannel(db, job.data.channelId as string),
  { connection, concurrency: 1 },
);

new Worker(
  "analyze-comments-video",
  async (job) => analyzeOneVideoComments(db, job.data.videoId as string),
  { connection, concurrency: 3 },
);

new Worker(
  "analyze-comments-channel",
  async (job) => analyzeOneChannelComments(db, job.data.channelId as string),
  { connection, concurrency: 1 },
);

// Heavy per-image analysis (sharp + ONNX face + OCR). Concurrency 1 to stay light
// on the shared box; the session/OCR worker are loaded once and reused.
new Worker(
  "analyze-thumb-image",
  async (job) => analyzeThumbImage(db, job.data.videoId as string),
  { connection, concurrency: 1 },
);

new Worker(
  "analyze-network",
  async () => {
    // Channels first (cheap); the commenter + keyword maps reuse its hub positions + communities.
    await analyzeNetwork(db);
    await analyzeCommenterNetwork(db);
    await analyzeKeywordNetwork(db);
    // Content / visual maps (independent of the above).
    await analyzeBrandNetwork(db);
    await analyzeTranscriptNetwork(db);
    await analyzeThumbnailNetwork(db);
    // Per-channel variants are computed one channel per job (see analyze-channel-graphs)
    // so memory stays bounded on the shared box — not in this burst.
  },
  { connection, concurrency: 1 },
);

// One channel's thumbnail/brand/term graphs per job — keeps peak memory to a single
// channel's worth of work (the all-at-once loop OOM-killed the process).
new Worker(
  "analyze-channel-graphs",
  async (job) => {
    const ch = job.data.channelId as string;
    await analyzeThumbnailNetwork(db, ch);
    await analyzeBrandNetwork(db, ch);
    await analyzeTranscriptNetwork(db, ch);
  },
  { connection, concurrency: 1 },
);

new QueueEvents("discover-channel", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`discover-channel ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-stats", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-stats ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-variants", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-variants ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-transcript", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-transcript ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-comments", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-comments ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-storyboard", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-storyboard ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-ad-segments", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-ad-segments ${jobId} failed: ${failedReason}`),
);
new QueueEvents("poll-posts", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`poll-posts ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-video", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-video ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-channel", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-channel ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-comments-video", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-comments-video ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-comments-channel", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-comments-channel ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-network", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-network ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-thumb-image", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-thumb-image ${jobId} failed: ${failedReason}`),
);
new QueueEvents("analyze-channel-graphs", { connection }).on("failed", ({ jobId, failedReason }) =>
  log.error(`analyze-channel-graphs ${jobId} failed: ${failedReason}`),
);

/** Periodic tick: refill the queues based on tiered cadence.
 *
 * Priority order while there's a transcript backlog:
 *   1. discover channels (cheap, finds new videos)
 *   2. poll-stats (cheap video metadata: views + publishedAt)
 *   3. poll-transcript (the big drain — most important to finish first)
 *   4. analyze-video (depends on transcripts; runs in parallel with the transcript drain)
 *
 * Skipped while there's a transcript backlog (avoids burning capacity + YouTube quota):
 *   - poll-variants
 *   - poll-comments
 *   - analyze-comments-video
 *   - analyze-channel / analyze-comments-channel (deferred to once per ~10 min anyway, but skipped during drain)
 *
 * Backlog threshold: BACKLOG_THRESHOLD videos without a transcripts row. Once below that we resume
 * the full pipeline.
 */
const TRANSCRIPT_BATCH = 300;
const STATS_PRIORITY_BATCH = 600;
const ANALYZE_BATCH = 60;
const BACKLOG_THRESHOLD = 50;

export async function tick(): Promise<void> {
  const allChannels = await db.select({ id: channels.id }).from(channels);
  const discoverInterval = env.DISCOVER_INTERVAL_MS();
  for (const c of allChannels) {
    const bucket = Math.floor(Date.now() / discoverInterval);
    await channelQueue.add(
      "discover",
      { channelId: c.id },
      {
        jobId: `discover-${c.id}-${bucket}`,
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    );
  }

  const hotInterval = env.HOT_INTERVAL_MS();
  const warmInterval = env.WARM_INTERVAL_MS();
  const coolInterval = env.COOL_INTERVAL_MS();
  const coldInterval = env.COLD_INTERVAL_MS();
  const now = Date.now();

  // How much transcript backlog do we have?
  const backlogRow = await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM ${videos} v
    LEFT JOIN ${transcripts} t ON t.video_id = v.id
    WHERE t.video_id IS NULL
  `);
  const transcriptBacklog = Number(backlogRow[0]?.n ?? 0);
  const inDrainMode = transcriptBacklog > BACKLOG_THRESHOLD;

  // --- 1. poll-stats: lightweight video metadata, always runs. ---
  // While in drain mode, prefer videos that never got a stats sample yet.
  const statsRows = await db.execute<{ id: string; tier: string; last_polled_at: Date | null }>(sql`
    SELECT v.id, v.tier, v.last_polled_at
    FROM ${videos} v
    WHERE v.last_polled_at IS NULL
       OR v.last_polled_at < now() - (
            CASE v.tier
              WHEN 'hot'  THEN make_interval(secs => ${hotInterval / 1000})
              WHEN 'warm' THEN make_interval(secs => ${warmInterval / 1000})
              WHEN 'cool' THEN make_interval(secs => ${coolInterval / 1000})
              ELSE             make_interval(secs => ${coldInterval / 1000})
            END
          )
    -- Poll by tier priority first (a fresh hot video must not wait behind a large
    -- cold backlog), then oldest-first within a tier.
    ORDER BY
      CASE v.tier WHEN 'hot' THEN 0 WHEN 'warm' THEN 1 WHEN 'cool' THEN 2 ELSE 3 END,
      v.last_polled_at NULLS FIRST
    LIMIT ${STATS_PRIORITY_BATCH}
  `);

  let queuedStats = 0;
  for (const v of statsRows) {
    const tier = v.tier;
    const interval =
      tier === "hot" ? hotInterval : tier === "warm" ? warmInterval : tier === "cool" ? coolInterval : coldInterval;
    const bucket = Math.floor(now / interval);
    await statsQueue.add(
      "stats",
      { videoId: v.id },
      {
        jobId: `stats-${v.id}-${bucket}`,
        deduplication: { id: `stats-${v.id}-${bucket}`, ttl: interval },
        removeOnComplete: 1000,
        removeOnFail: 100,
      },
    );
    queuedStats++;
  }

  // --- 2. poll-transcript: the priority drain. ---
  const missingTranscripts = await db.execute<{ id: string }>(sql`
    SELECT v.id FROM ${videos} v
    LEFT JOIN ${transcripts} t ON t.video_id = v.id
    WHERE t.video_id IS NULL
    ORDER BY v.published_at DESC NULLS LAST, v.first_seen_at DESC
    LIMIT ${TRANSCRIPT_BATCH}
  `);
  for (const m of missingTranscripts) {
    await transcriptQueue.add(
      "transcript",
      { videoId: m.id },
      { jobId: `transcript-${m.id}`, removeOnComplete: 200, removeOnFail: 50 },
    );
  }

  // --- 3. analyze-video: cheap CPU work that converts a transcript into report data. ---
  const toAnalyze = await db.execute<{ id: string }>(sql`
    SELECT v.id FROM ${videos} v
    JOIN ${transcripts} t ON t.video_id = v.id AND t.no_transcript = false
    LEFT JOIN analysis_video av ON av.video_id = v.id
    WHERE av.video_id IS NULL OR av.generated_at < t.fetched_at
    LIMIT ${ANALYZE_BATCH}
  `);
  for (const m of toAnalyze) {
    await analyzeVideoQueue.add(
      "analyze",
      { videoId: m.id },
      { jobId: `analyze-${m.id}-${Math.floor(now / 60000)}`, removeOnComplete: 200, removeOnFail: 50 },
    );
  }

  log.info(
    `tick: backlog=${transcriptBacklog} drain=${inDrainMode} ` +
      `stats=${queuedStats} transcripts=${missingTranscripts.length} analyze=${toAnalyze.length} ` +
      `channels=${allChannels.length}`,
  );

  if (inDrainMode) {
    // While we're still fetching transcripts in bulk, skip the heavy jobs.
    return;
  }

  // ---- post-drain: full pipeline ----

  // poll-variants: only for videos whose transcript was at least attempted, on tiered cadence.
  const variantCandidates = await db.execute<{ id: string; tier: string; last_polled_at: Date | null }>(sql`
    SELECT v.id, v.tier, v.last_polled_at
    FROM ${videos} v
    JOIN ${transcripts} t ON t.video_id = v.id
    WHERE v.tier IN ('hot', 'warm')
    ORDER BY v.last_polled_at NULLS FIRST
    LIMIT 200
  `);
  let queuedVariants = 0;
  for (const v of variantCandidates) {
    const interval = v.tier === "hot" ? hotInterval : warmInterval;
    const last = v.last_polled_at ? new Date(v.last_polled_at).getTime() : 0;
    if (now - last < interval) continue;
    const bucket = Math.floor(now / interval);
    await variantsQueue.add(
      "variants",
      { videoId: v.id },
      { jobId: `variants-${v.id}-${bucket}`, removeOnComplete: 200, removeOnFail: 50 },
    );
    queuedVariants++;
  }

  // poll-comments
  const commentCandidates = await db.execute<{ id: string; tier: string; last_fetched_at: Date | null }>(sql`
    SELECT v.id, v.tier, cm.last_fetched_at
    FROM ${videos} v
    LEFT JOIN ${commentsMeta} cm ON cm.video_id = v.id
    WHERE cm.comments_disabled IS NOT TRUE
    ORDER BY cm.last_fetched_at NULLS FIRST
    LIMIT 30
  `);
  let queuedComments = 0;
  for (const c of commentCandidates) {
    const interval = c.tier === "hot" ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const last = c.last_fetched_at ? new Date(c.last_fetched_at).getTime() : 0;
    if (now - last < interval) continue;
    const bucket = Math.floor(now / interval);
    await commentsQueue.add(
      "comments",
      { videoId: c.id },
      { jobId: `comments-${c.id}-${bucket}`, removeOnComplete: 200, removeOnFail: 50 },
    );
    queuedComments++;
  }

  // comment analysis
  const toAnalyzeComments = await db.execute<{ id: string }>(sql`
    SELECT cm.video_id AS id
    FROM ${commentsMeta} cm
    LEFT JOIN ${analysisCommentsVideo} acv ON acv.video_id = cm.video_id
    WHERE cm.comments_disabled = false
      AND (acv.video_id IS NULL OR acv.generated_at < cm.last_fetched_at)
    LIMIT 30
  `);
  for (const m of toAnalyzeComments) {
    await analyzeCommentsVideoQueue.add(
      "analyze",
      { videoId: m.id },
      { jobId: `acv-${m.id}-${Math.floor(now / 60000)}`, removeOnComplete: 200, removeOnFail: 50 },
    );
  }

  // community posts: one fetch per channel per hour (posts change slowly).
  const postsBucket = Math.floor(now / (60 * 60 * 1000));
  for (const c of allChannels) {
    await postsQueue.add(
      "posts",
      { channelId: c.id },
      { jobId: `posts-${c.id}-${postsBucket}`, removeOnComplete: 50, removeOnFail: 20 },
    );
  }

  // channel aggregates every ~10 min
  const aggBucket = Math.floor(now / (10 * 60 * 1000));
  for (const c of allChannels) {
    await analyzeChannelQueue.add(
      "aggregate",
      { channelId: c.id },
      { jobId: `agg-${c.id}-${aggBucket}`, removeOnComplete: 100, removeOnFail: 30 },
    );
    await analyzeCommentsChannelQueue.add(
      "aggregate",
      { channelId: c.id },
      { jobId: `acc-${c.id}-${aggBucket}`, removeOnComplete: 100, removeOnFail: 30 },
    );
  }

  // thumbnail image features: gentle backfill of videos whose current thumbnail
  // hasn't been pixel-analysed yet (colour + faces + OCR text amount).
  const thumbBacklog = await db.execute<{ id: string }>(sql`
    SELECT v.id
    FROM ${videos} v
    JOIN (SELECT DISTINCT video_id FROM thumbnails) t ON t.video_id = v.id
    LEFT JOIN thumbnail_features tf ON tf.video_id = v.id
    WHERE tf.video_id IS NULL OR tf.data->>'phase' = 'color'
    LIMIT 16
  `);
  for (const t of thumbBacklog) {
    await thumbImageQueue.add(
      "thumb",
      { videoId: t.id },
      { jobId: `thumbimg-${t.id}`, removeOnComplete: 200, removeOnFail: 100 },
    );
  }

  // Storyboards: hot-tier or high-view, non-Short videos that haven't been captured
  // yet (or whose "none available" sentinel is a week stale, in case it has since
  // crossed YouTube's threshold). Gentle backfill — a few per tick — since each job
  // scrapes a full watch page. Mirrored to disk, so storage stays bounded to the
  // videos most likely to be shown on the kiosk.
  const storyboardBacklog = await db.execute<{ id: string }>(sql`
    SELECT v.id
    FROM ${videos} v
    LEFT JOIN video_storyboard sb ON sb.video_id = v.id
    LEFT JOIN LATERAL (
      SELECT vs.views FROM video_stats vs WHERE vs.video_id = v.id ORDER BY vs.observed_at DESC LIMIT 1
    ) s ON true
    WHERE v.is_short IS NOT TRUE
      AND (v.tier = 'hot' OR s.views > 100000)
      AND (sb.video_id IS NULL OR (sb.sheet_count = 0 AND sb.captured_at < now() - interval '7 days'))
    ORDER BY v.published_at DESC NULLS LAST
    LIMIT 6
  `);
  for (const s of storyboardBacklog) {
    await storyboardQueue.add(
      "storyboard",
      { videoId: s.id },
      { jobId: `sb-${s.id}`, removeOnComplete: 200, removeOnFail: 100 },
    );
  }

  // Ad/sponsor positions: same audience as storyboards (hot or high-view non-Shorts),
  // for the channel "Typische Wiederholungs-Kurve" overlay. One SponsorBlock call + a
  // transcript scan each, so a few per tick. Refresh a row at most weekly (positions
  // are static; SponsorBlock votes drift slowly). Requires a transcript so the
  // broad-coverage source has something to scan.
  const adSegBacklog = await db.execute<{ id: string }>(sql`
    SELECT v.id
    FROM ${videos} v
    JOIN ${transcripts} t ON t.video_id = v.id AND t.no_transcript = false
    LEFT JOIN video_ad_segments a ON a.video_id = v.id
    LEFT JOIN LATERAL (
      SELECT vs.views FROM video_stats vs WHERE vs.video_id = v.id ORDER BY vs.observed_at DESC LIMIT 1
    ) s ON true
    WHERE v.is_short IS NOT TRUE
      AND (v.tier = 'hot' OR s.views > 100000)
      AND (a.video_id IS NULL OR a.captured_at < now() - interval '7 days')
    ORDER BY v.published_at DESC NULLS LAST
    LIMIT 6
  `);
  for (const a of adSegBacklog) {
    await adSegmentsQueue.add(
      "ad-segments",
      { videoId: a.id },
      { jobId: `ads-${a.id}`, removeOnComplete: 200, removeOnFail: 100 },
    );
  }

  // Network + content maps are heavy (loads all transcripts, builds the 20k-node
  // commenter map, etc.) and the host runs near its memory ceiling. The data changes
  // slowly, so recompute only every ~3h to keep memory spikes rare and non-overlapping.
  // Gated behind MAPS_ENABLED so they can be turned off entirely to relieve memory
  // pressure (the kiosk keeps serving the last computed maps from cache).
  if (env.MAPS_ENABLED()) {
    const netBucket = Math.floor(now / (3 * 60 * 60 * 1000));
    await analyzeNetworkQueue.add(
      "network",
      {},
      { jobId: `network-${netBucket}`, removeOnComplete: 10, removeOnFail: 5 },
    );

    // Per-channel graphs: one job per channel (processed one-at-a-time, concurrency 1),
    // deduped per 30-min bucket. Bounds peak memory vs. the all-at-once loop.
    for (const c of allChannels) {
      await channelGraphsQueue.add(
        "chgraphs",
        { channelId: c.id },
        { jobId: `chgraphs-${c.id}-${netBucket}`, removeOnComplete: 50, removeOnFail: 20 },
      );
    }
  } else {
    log.info("tick: maps disabled (MAPS_ENABLED=0), skipping network + channel-graph recompute");
  }

  log.info(`tick: variants=${queuedVariants} comments=${queuedComments} commentsAnalysis=${toAnalyzeComments.length}`);
}
