import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { resolve } from "node:path";
import { createDb, channels, videos, videoStats, channelStats, videoTitles, thumbnails, videoVariants, transcripts, videoHeatmap, videoAdSegments, videoStoryboard, videoMusic, channelPosts, analysisVideo, analysisChannel, analysisCommentsVideo, analysisCommentsChannel, analysisCommentSignals, analysisLlmVideo, comments, commentsMeta, sponsorQuizConfig, kioskChannelConfig, eq, desc, asc, sql, and } from "@datenkrake/db";
import { SPONSORS, validateSponsor } from "./sponsors-config.js";
import { env, createLogger } from "@datenkrake/shared";
import { createMetrics } from "./metrics.js";
import { getCorpusLists } from "./corpus-lists.js";
import { getLongestCommentWords } from "./comment-words.js";
import { getAlliterations } from "./alliterations.js";
import { computeOverallStats } from "./stats.js";
import { computeCommentStats } from "./comment-stats.js";
import { computeCommunityEffect } from "./community-effect.js";
import { computeEngagementTiming } from "./engagement-timing.js";
import { computeUploadSuccess } from "./upload-success.js";
import { computeHalfLife } from "./half-life.js";
import { computeChannelGrowth } from "./channel-growth.js";
import { computeUploadRhythm } from "./upload-rhythm.js";
import { computeAbTests } from "./ab-tests.js";
import { computeVideoChanges } from "./video-changes.js";
import { computeThumbnailStats } from "./thumbnail-stats.js";
import { computeTranscriptStats } from "./transcript-stats.js";
import { computeChannelBarcode } from "./barcode.js";
import { computeChannelContent } from "./channel-content.js";
import { computeChannelSuperfans, computeSuperfanDetail } from "./channel-superfans.js";
import { computeViewDuel } from "./view-duel.js";
import { computeStockUniverse, sampleStockRounds } from "./stock-game.js";
import { computeConnections } from "./connections.js";
import { computeSponsors } from "./sponsors.js";
import { computeSponsorInsights } from "./sponsor-insights.js";
import { computeSponsorQuiz } from "./sponsor-quiz.js";
import { computePriceQuiz } from "./price-quiz.js";
import { computeStatusQuiz } from "./status-quiz.js";
import { computeChannelQuiz } from "./channel-quiz.js";
import { computeCommentQuiz } from "./comment-quiz.js";
import { resolvePlayer, setPlayerName, submitScore, getLeaderboard, getSeen, addSeen, getBalance, setBalance } from "./kiosk-play.js";
import { blockedChannelIds, blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";
import { setChannelVisibility } from "./channel-visibility.js";
import { computePolitics } from "./politics.js";
import { generateVideoIdeas } from "./video-ideas.js";
import { computePublishing } from "./publishing.js";
import { computeKeywordTrends, parseKeywords } from "./keyword-trends.js";
import { search, type Scope } from "./search.js";
import {
  getNetwork,
  getCommenterNetwork,
  getKeywordNetwork,
  getGraph,
  GRAPH_SCOPES,
  toGexf,
  toNodesCsv,
  toEdgesCsv,
  commenterGexf,
  commenterNodesCsv,
  commenterEdgesCsv,
  keywordGexf,
  keywordNodesCsv,
  keywordEdgesCsv,
  graphGexf,
  graphNodesCsv,
  graphEdgesCsv,
} from "./network.js";

const log = createLogger("api");
const db = createDb(env.DATABASE_URL());
const metrics = createMetrics(db, env.REDIS_URL());

const app = Fastify({ logger: false });

// Surface the actual exception in docker logs instead of a silent 500.
app.setErrorHandler((err: Error, req, reply) => {
  log.error(`${req.method} ${req.url} -> ${err.message}`);
  if (err.stack) log.error(err.stack.split("\n").slice(0, 6).join("\n"));
  reply.status(500).send({ error: err.message });
});

await app.register(fastifyStatic, {
  root: resolve(env.THUMB_DIR()),
  prefix: "/thumbs/",
  decorateReply: false,
});

app.get("/health", async () => ({ ok: true, ts: new Date().toISOString() }));

// In-process TTL cache for the expensive read-only aggregations. The kiosk hits
// these on every render and they recompute live (comment-stats ~30s), which melts
// the single-threaded API under concurrent requests. The underlying data only
// changes as the worker ingests, so a long cache is fine; the in-flight promise is
// shared, so concurrent callers never stampede the same computation.
const STATS_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes
const statsCache = new Map<string, { at: number; value: Promise<unknown> }>();
function cachedStats<T>(key: string, compute: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = statsCache.get(key);
  if (hit && now - hit.at < STATS_CACHE_TTL_MS) return hit.value as Promise<T>;
  const entry = { at: now, value: undefined as unknown as Promise<unknown> };
  entry.value = compute().catch((err) => {
    // Never cache a failure — evict so the next request recomputes.
    if (statsCache.get(key) === entry) statsCache.delete(key);
    throw err;
  });
  statsCache.set(key, entry);
  return entry.value as Promise<T>;
}

app.get("/stats", async () => cachedStats("stats", () => computeOverallStats(db)));

// comment-stats is the heaviest aggregation and can OOM the RAM-starved box on a
// cold recompute. COMMENT_STATS_ENABLED=0 pauses it: reply 503 without computing, so
// the web (which safe()-wraps this fetch) simply renders without comment data.
app.get("/comment-stats", async (_req, reply) => {
  if (process.env.COMMENT_STATS_ENABLED === "0") {
    reply.code(503);
    return { error: "comment-stats paused" };
  }
  return cachedStats("comment-stats", () => computeCommentStats(db));
});

// "Herzt der Creator, wird mehr geredet?" — a cheap split-out of one comment-stats
// card so it survives even while the heavy comment-stats stays paused. Aggregation
// only (no comment text in memory), so it is intentionally NOT gated behind
// COMMENT_STATS_ENABLED.
app.get("/community-effect", async () => cachedStats("community-effect", () => computeCommunityEffect(db)));

app.get("/engagement-timing", async () => cachedStats("engagement-timing", () => computeEngagementTiming(db)));

app.get("/upload-success", async () => cachedStats("upload-success", () => computeUploadSuccess(db)));

app.get("/upload-rhythm", async () => cachedStats("upload-rhythm", () => computeUploadRhythm(db)));

app.get("/half-life", async () => cachedStats("half-life", () => computeHalfLife(db)));

app.get("/channel-growth", async () => cachedStats("channel-growth", () => computeChannelGrowth(db)));

// "Video-Börse": read a launch curve like a stock chart, go long/short on whether
// it beats the market expectation. The heavy part — reconstructing 14-day curves
// for the whole qualifying pool + the per-age expectation medians — is cached
// hourly (like the half-life chart, to spare the OOM-prone box). But the deal
// itself is sampled fresh per request from that cached universe (random subset of
// videos, random decision age each), so the game stays random despite the cache.
app.get("/stock-game", async () => {
  const universe = await cachedStats("stock-game", () => computeStockUniverse(db));
  // The universe is an hour old at worst; re-apply the block list at deal time so
  // hiding a channel takes effect on the next request rather than the next hour.
  return sampleStockRounds(universe, undefined, await blockedChannelIds(db));
});

app.get("/ab-tests", async () => cachedStats("ab-tests", () => computeAbTests(db)));

app.get("/video-changes", async () => cachedStats("video-changes", () => computeVideoChanges(db)));

app.get<{ Querystring: { channel?: string } }>("/sponsors", async (req) =>
  cachedStats(`sponsors:${req.query.channel ?? ""}`, () =>
    computeSponsors(db, req.query.channel),
  ),
);

app.get("/sponsor-insights", async () => cachedStats("sponsor-insights", () => computeSponsorInsights(db)));

app.get<{ Querystring: { limit?: string } }>("/sponsor-quiz", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "20", 10) || 20, 60);
  return computeSponsorQuiz(db, limit);
});

// "Preis-Alarm": guess a smart-home product's price. Like the other quiz draws
// this is never cached — the random sample of priced products IS the game.
app.get<{ Querystring: { limit?: string } }>("/price-quiz", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "24", 10) || 24, 60);
  return computePriceQuiz(db, limit);
});

// "Hype-Friedhof": place a product in its lifecycle stage (Gerücht … Eingestellt).
// Like the other quiz draws this is never cached — the random, stage-balanced
// sample of products IS the game.
app.get<{ Querystring: { limit?: string } }>("/status-quiz", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "24", 10) || 24, 60);
  return computeStatusQuiz(db, limit);
});

// ---- sponsor quiz whitelist config (dashboard settings page) ----
// The master brand list lives in code (sponsors-config); this exposes it as one
// row per display name with its on/off state and how many analysed videos
// actually mention it, so the operator can pick which brands appear in the game.
type SponsorConfigItem = { name: string; enabled: boolean; videoCount: number };

// Distinct display names from SPONSORS → the canonical keys that share that name
// (e.g. HelloFresh's two aliases), so a single toggle controls all of them.
function sponsorNameGroups(): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const s of SPONSORS) {
    const keys = groups.get(s.name) ?? [];
    keys.push(s.key);
    groups.set(s.name, keys);
  }
  return groups;
}

app.get("/sponsor-config", async () => {
  const disabledRows = await db.execute<{ sponsor_key: string }>(sql`
    SELECT sponsor_key FROM ${sponsorQuizConfig} WHERE enabled = false
  `);
  const disabled = new Set(disabledRows.map((r) => r.sponsor_key));

  // How many analysed videos mention each whitelisted brand (matched the same way
  // the quiz does: the free-text sponsor field run through validateSponsor).
  const usage = await db.execute<{ sponsor: string; n: number }>(sql`
    SELECT LOWER(trim(s->>'sponsor')) AS sponsor, count(DISTINCT a.video_id)::int AS n
    FROM ${analysisLlmVideo} a
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
      AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
    GROUP BY 1
  `);
  const countByKey = new Map<string, number>();
  for (const r of usage) {
    const v = validateSponsor(r.sponsor);
    if (!v) continue;
    countByKey.set(v.key, (countByKey.get(v.key) ?? 0) + Number(r.n));
  }

  const items: SponsorConfigItem[] = [...sponsorNameGroups()].map(([name, keys]) => ({
    name,
    // A brand is on unless every one of its keys is explicitly disabled.
    enabled: !keys.every((k) => disabled.has(k)),
    videoCount: keys.reduce((sum, k) => sum + (countByKey.get(k) ?? 0), 0),
  }));
  items.sort((a, b) => a.name.localeCompare(b.name, "de"));
  return { sponsors: items };
});

// Persist the selection. Body: { enabled: string[] } — the display names that
// should be active. We write an explicit row for every whitelisted key so the
// state is unambiguous regardless of which brands existed when it was first saved.
app.post<{ Body: { enabled?: unknown } }>("/sponsor-config", async (req, reply) => {
  const raw = req.body?.enabled;
  if (!Array.isArray(raw) || raw.some((x) => typeof x !== "string")) {
    return reply.code(400).send({ error: "expected { enabled: string[] }" });
  }
  const enabledNames = new Set(raw as string[]);

  const rows = SPONSORS.map(
    (s) => sql`(${s.key}, ${enabledNames.has(s.name)}, now())`,
  );
  await db.execute(sql`
    INSERT INTO ${sponsorQuizConfig} (sponsor_key, enabled, updated_at)
    VALUES ${sql.join(rows, sql`, `)}
    ON CONFLICT (sponsor_key) DO UPDATE
      SET enabled = EXCLUDED.enabled, updated_at = now()
  `);
  return { ok: true, enabled: SPONSORS.filter((s) => enabledNames.has(s.name)).length };
});

// ---- kiosk channel visibility (dashboard settings page) ----
// Which tracked channels the public kiosk shows. Used for the venue monitors: a
// channel switched off here disappears from the kiosk sidebar, from every
// per-channel breakdown, from all games, and its own kiosk pages 404 — while the
// dashboard keeps listing it as before. A channel with no row counts as visible.
type KioskChannelConfigItem = {
  id: string;
  title: string | null;
  handle: string | null;
  avatarPath: string | null;
  subscribers: number | null;
  trackedVideos: number;
  visible: boolean;
};

app.get("/kiosk-channel-config", async () => {
  const rows = await db.execute<{
    id: string;
    title: string | null;
    handle: string | null;
    avatar_path: string | null;
    subscribers: number | null;
    tracked_videos: number;
    visible: boolean;
  }>(sql`
    SELECT
      c.id, c.title, c.handle, c.avatar_path,
      cs.subscribers,
      (SELECT count(*) FROM ${videos} v WHERE v.channel_id = c.id) AS tracked_videos,
      COALESCE(kcc.visible, true) AS visible
    FROM ${channels} c
    LEFT JOIN ${kioskChannelConfig} kcc ON kcc.channel_id = c.id
    LEFT JOIN LATERAL (
      SELECT subscribers
      FROM ${channelStats}
      WHERE channel_id = c.id
      ORDER BY observed_at DESC
      LIMIT 1
    ) cs ON true
    ORDER BY cs.subscribers DESC NULLS LAST, c.title
  `);
  const items: KioskChannelConfigItem[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    handle: r.handle,
    avatarPath: r.avatar_path,
    subscribers: r.subscribers,
    trackedVideos: Number(r.tracked_videos),
    visible: r.visible,
  }));
  return { channels: items };
});

// Persist the selection. Body: { visible: string[] } — the channel ids that should
// stay on the kiosk. setChannelVisibility writes an explicit row for every channel
// that actually exists (ids come from the table, not the body) and drops the
// in-process cache the games read.
app.post<{ Body: { visible?: unknown } }>("/kiosk-channel-config", async (req, reply) => {
  const raw = req.body?.visible;
  if (!Array.isArray(raw) || raw.some((x) => typeof x !== "string")) {
    return reply.code(400).send({ error: "expected { visible: string[] }" });
  }
  const result = await setChannelVisibility(db, new Set(raw as string[]));
  // The stock game deals from an hourly cached universe; drop it so the next deal
  // is rebuilt without the newly hidden channels instead of only masking them.
  statsCache.delete("stock-game");
  return { ok: true, ...result };
});

app.get<{ Querystring: { limit?: string; difficult?: string } }>("/channel-quiz", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "20", 10) || 20, 60);
  const difficult = req.query.difficult === "1" || req.query.difficult === "true";
  return computeChannelQuiz(db, limit, difficult);
});

app.get<{ Querystring: { limit?: string } }>("/comment-quiz", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "20", 10) || 20, 60);
  return computeCommentQuiz(db, limit);
});

// ---- kiosk game gating: badge players + recorded scores + leaderboard ----

// Resolve a scanned datamatrix code to a known player name (null = new badge).
app.post<{ Body: { code?: unknown } }>("/kiosk/players/resolve", async (req, reply) => {
  const res = await resolvePlayer(db, req.body?.code);
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

// Register / rename a player (the name typed once on a new badge's first scan).
app.post<{ Body: { code?: unknown; name?: unknown } }>("/kiosk/players", async (req, reply) => {
  const res = await setPlayerName(db, req.body?.code, req.body?.name);
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

// Record one finished play-through; returns the player's standing for that game.
app.post<{ Body: { code?: unknown; game?: unknown; score?: unknown; max?: unknown; label?: unknown } }>(
  "/kiosk/scores",
  async (req, reply) => {
    const res = await submitScore(db, req.body ?? {});
    if ("error" in res) return reply.code(400).send(res);
    return res;
  },
);

// Per-game leaderboard (best run per player); include a code to also get that
// player's standing and recent history.
app.get<{ Querystring: { game?: string; code?: string; limit?: string } }>(
  "/kiosk/leaderboard",
  async (req, reply) => {
    const limit = Math.min(parseInt(req.query.limit ?? "20", 10) || 20, 100);
    const res = await getLeaderboard(db, req.query.game, req.query.code ?? null, limit);
    if ("error" in res) return reply.code(400).send(res);
    return res;
  },
);

// The items a player has already seen in a game (so the kiosk deals only fresh
// rounds) — read from the shared DB so the history follows the badge across devices.
app.get<{ Querystring: { game?: string; code?: string } }>("/kiosk/seen", async (req, reply) => {
  const res = await getSeen(db, req.query.code, req.query.game);
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

// Mark items as seen by a player in a game (called as rounds are played).
app.post<{ Body: { code?: unknown; game?: unknown; ids?: unknown } }>("/kiosk/seen", async (req, reply) => {
  const res = await addSeen(db, req.body ?? {});
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

// A player's persistent balance for a game (the Video-Börse depot), so money carries
// across play-throughs and across devices.
app.get<{ Querystring: { game?: string; code?: string } }>("/kiosk/balance", async (req, reply) => {
  const res = await getBalance(db, req.query.code, req.query.game);
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

app.post<{ Body: { code?: unknown; game?: unknown; balance?: unknown } }>("/kiosk/balance", async (req, reply) => {
  const res = await setBalance(db, req.body ?? {});
  if ("error" in res) return reply.code(400).send(res);
  return res;
});

// Keyword trends ("Google Trends" over transcripts). Each distinct keyword is
// cached individually inside computeKeywordTrends, so repeat comparisons of
// known keywords are free; only genuinely new words pay the transcript scan.
app.get<{ Querystring: { q?: string } }>("/keyword-trends", async (req) =>
  computeKeywordTrends(db, parseKeywords(req.query.q ?? ""), cachedStats),
);

app.get<{ Querystring: { channel?: string } }>("/politics", async (req) =>
  cachedStats(`politics:${req.query.channel ?? ""}`, () =>
    computePolitics(db, req.query.channel),
  ),
);

app.get<{ Querystring: { channel?: string } }>("/thumbnail-stats", async (req) =>
  cachedStats(`thumbnail-stats:${req.query.channel ?? ""}`, () => computeThumbnailStats(db, req.query.channel)),
);

app.get<{ Querystring: { channel?: string } }>("/transcript-stats", async (req) =>
  cachedStats(`transcript-stats:${req.query.channel ?? ""}`, () => computeTranscriptStats(db, req.query.channel)),
);

app.get("/metrics", async (_req, reply) => {
  await metrics.refresh();
  reply.header("Content-Type", metrics.registry.contentType);
  return metrics.registry.metrics();
});

// The full channel list, unfiltered: the dashboard shows every channel, and the
// kiosk does its own hiding in the web layer (the same rows also feed /stats,
// /netzwerk and the admin pages, which must keep seeing everything). `hidden` is
// carried along so both the admin marker and the kiosk filter come out of the
// fetch each already makes.
app.get("/channels", async () => {
  const rows = await db.execute<{
    id: string;
    handle: string | null;
    title: string | null;
    avatar_path: string | null;
    subscribers: number | null;
    total_views: number | null;
    video_count: number | null;
    tracked_videos: number;
    hidden: boolean;
  }>(sql`
    SELECT
      c.id, c.handle, c.title, c.avatar_path,
      cs.subscribers, cs.total_views, cs.video_count,
      (SELECT count(*) FROM ${videos} v WHERE v.channel_id = c.id) AS tracked_videos,
      (COALESCE(kcc.visible, true) = false) AS hidden
    FROM ${channels} c
    LEFT JOIN ${kioskChannelConfig} kcc ON kcc.channel_id = c.id
    LEFT JOIN LATERAL (
      SELECT subscribers, total_views, video_count
      FROM ${channelStats}
      WHERE channel_id = c.id
      ORDER BY observed_at DESC
      LIMIT 1
    ) cs ON true
    ORDER BY cs.subscribers DESC NULLS LAST, c.title
  `);
  return { channels: rows };
});

app.get<{ Params: { id: string } }>("/channels/:id", async (req) => {
  const id = req.params.id;
  const channel = (await db.select().from(channels).where(eq(channels.id, id)))[0];
  if (!channel) return { error: "not found" };

  const vids = await db.execute<{
    id: string;
    title: string | null;
    published_at: string | null;
    duration_s: number | null;
    is_short: boolean | null;
    tier: string;
    views: number | null;
    views_recent: number | null;
    views_gained: number | null;
    likes_gained: number | null;
    variant_count: number;
    thumb_count: number;
    has_ai: boolean;
    is_sponsored: boolean;
    sponsor_name: string | null;
    comment_badges: Array<{ key: string; level: number }> | null;
  }>(sql`
    SELECT
      v.id, ct.title, v.published_at, v.duration_s, v.is_short, v.tier,
      vs.views,
      -- views newly counted in (roughly) the last 30 days: latest snapshot minus the
      -- snapshot from ~30 days ago, falling back to the earliest snapshot for videos
      -- tracked for less than that. NULL when there is no second snapshot to diff.
      CASE
        WHEN COALESCE(vb.views, vf.views) IS NULL THEN NULL
        ELSE GREATEST(0, vs.views - COALESCE(vb.views, vf.views))
      END AS views_recent,
      -- views gained across the whole tracked window: latest snapshot minus the very
      -- first one. NULL when there is no snapshot to diff against.
      CASE
        WHEN vs.views IS NULL OR vf.views IS NULL THEN NULL
        ELSE GREATEST(0, vs.views - vf.views)
      END AS views_gained,
      -- likes gained across the whole tracked window: latest snapshot minus the very
      -- first one. NULL when likes are hidden in either snapshot.
      CASE
        WHEN vs.likes IS NULL OR vf.likes IS NULL THEN NULL
        ELSE GREATEST(0, vs.likes - vf.likes)
      END AS likes_gained,
      (SELECT count(DISTINCT title_id) FROM ${videoVariants} vv WHERE vv.video_id = v.id) AS variant_count,
      (SELECT count(*) FROM ${thumbnails} t WHERE t.video_id = v.id) AS thumb_count,
      (la.present IS NOT NULL) AS has_ai,
      (COALESCE(la.sponsor_count, 0) > 0) AS is_sponsored,
      la.sponsor_name,
      (SELECT cs.data->'badges' FROM ${analysisCommentSignals} cs WHERE cs.video_id = v.id) AS comment_badges
    FROM ${videos} v
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles}
      WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    LEFT JOIN LATERAL (
      SELECT views, likes FROM ${videoStats}
      WHERE video_id = v.id
      ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    LEFT JOIN LATERAL (
      SELECT views FROM ${videoStats}
      WHERE video_id = v.id AND observed_at <= now() - interval '30 days'
      ORDER BY observed_at DESC LIMIT 1
    ) vb ON true
    LEFT JOIN LATERAL (
      SELECT views, likes FROM ${videoStats}
      WHERE video_id = v.id
      ORDER BY observed_at ASC LIMIT 1
    ) vf ON true
    LEFT JOIN LATERAL (
      SELECT
        1 AS present,
        CASE WHEN jsonb_typeof(al.data->'description'->'sponsors') = 'array'
             THEN jsonb_array_length(al.data->'description'->'sponsors')
             ELSE 0 END AS sponsor_count,
        CASE WHEN jsonb_typeof(al.data->'description'->'sponsors') = 'array'
             THEN al.data->'description'->'sponsors'->>0
             ELSE NULL END AS sponsor_name
      FROM ${analysisLlmVideo} al
      WHERE al.video_id = v.id
      LIMIT 1
    ) la ON true
    WHERE v.channel_id = ${id}
    ORDER BY v.published_at DESC NULLS LAST
    LIMIT 5000
  `);

  // Subscriber trend from the very first recorded observation through today.
  // discover-channel writes a row every ~5 min (288/day), so a raw LIMIT would only
  // cover the last day or two. Subscriber counts are coarse/rounded, so we downsample
  // to the last observation of each day (Europe/Berlin) — full history, bounded rows.
  const subSeries = await db.execute<{ observed_at: string; subscribers: number | null }>(sql`
    SELECT DISTINCT ON (date_trunc('day', observed_at AT TIME ZONE 'Europe/Berlin'))
      observed_at, subscribers
    FROM ${channelStats}
    WHERE channel_id = ${id} AND subscribers IS NOT NULL
    ORDER BY date_trunc('day', observed_at AT TIME ZONE 'Europe/Berlin') DESC, observed_at DESC
    LIMIT 500
  `);

  // publishing time: weekday × hour heatmap (Europe/Berlin), scoped to this channel.
  const heatmapRows = await db.execute<{ dow: number; hour: number; n: number }>(sql`
    SELECT
      EXTRACT(ISODOW FROM (published_at AT TIME ZONE 'Europe/Berlin'))::int AS dow,
      EXTRACT(HOUR   FROM (published_at AT TIME ZONE 'Europe/Berlin'))::int AS hour,
      count(*)::int AS n
    FROM ${videos}
    WHERE channel_id = ${id} AND published_at IS NOT NULL
    GROUP BY 1, 2
  `);
  const heatGrid: number[][] = Array.from({ length: 7 }, () => new Array(24).fill(0));
  for (const r of heatmapRows) {
    const dow = Number(r.dow);
    const hour = Number(r.hour);
    if (dow >= 1 && dow <= 7 && hour >= 0 && hour <= 23) heatGrid[dow - 1]![hour] = Number(r.n);
  }
  const heatmap: Array<{ dow: number; hour: number; count: number }> = [];
  let peakDow = 1;
  let peakHour = 0;
  let peakN = -1;
  let totalDated = 0;
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const n = heatGrid[d]![h]!;
      totalDated += n;
      heatmap.push({ dow: d + 1, hour: h, count: n });
      if (n > peakN) { peakN = n; peakDow = d + 1; peakHour = h; }
    }
  }

  return {
    channel,
    videos: vids,
    subscriberSeries: subSeries,
    publishing: { n: totalDated, peakDow, peakHour, heatmap },
    publishingDetail: await computePublishing(db, id),
  };
});

// Thumbnail-colour barcode for the channel's rhythm page: one stripe per dated
// video. Cheap enough to compute live, but cached anyway since the kiosk loops.
app.get<{ Params: { id: string } }>("/channels/:id/barcode", async (req) =>
  cachedStats(`barcode:${req.params.id}`, () => computeChannelBarcode(db, req.params.id)),
);

app.get<{ Params: { id: string } }>("/videos/:id", async (req) => {
  const id = req.params.id;
  const video = (await db.select().from(videos).where(eq(videos.id, id)))[0];
  if (!video) return { error: "not found" };

  const titles = await db.select().from(videoTitles).where(eq(videoTitles.videoId, id)).orderBy(desc(videoTitles.lastSeenAt));
  const thumbs = await db.select().from(thumbnails).where(eq(thumbnails.videoId, id)).orderBy(desc(thumbnails.lastSeenAt));
  const variants = await db.select().from(videoVariants).where(eq(videoVariants.videoId, id)).orderBy(desc(videoVariants.lastSeenAt));

  // Views-over-time series, from the very first observation (discovery) through now.
  // Hot polling writes a row every ~5 min (288/day), so a raw LIMIT would only cover
  // the last day or two — the chart must start where data collection began. Decimate
  // uniformly across the full history to a bounded ~500 rows, always keeping the first
  // and last point so both the discovery baseline and the current count stay exact.
  const stats = await db.execute<{
    videoId: string;
    observedAt: string;
    views: number | null;
    likes: number | null;
    comments: number | null;
  }>(sql`
    WITH ordered AS (
      SELECT video_id, observed_at, views, likes, comments,
             row_number() OVER (ORDER BY observed_at ASC) AS rn,
             count(*) OVER () AS total
      FROM ${videoStats}
      WHERE video_id = ${id}
    )
    SELECT video_id AS "videoId", observed_at AS "observedAt", views, likes, comments
    FROM ordered
    WHERE total <= 500
       OR rn = 1
       OR rn = total
       OR (rn - 1) % GREATEST(1, (total + 499) / 500) = 0
    ORDER BY observed_at DESC
  `);

  return { video, titles, thumbnails: thumbs, variants, stats };
});

app.get<{ Params: { id: string } }>("/videos/:id/transcript", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(transcripts).where(eq(transcripts.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_fetched" as const };
  if (row.noTranscript) return { status: "unavailable" as const };
  return {
    status: "ok" as const,
    lang: row.lang,
    isGenerated: row.isGenerated,
    isTranslated: row.isTranslated,
    fetchedAt: row.fetchedAt,
    segments: row.segments,
  };
});

// "Most replayed" heatmap (captured by poll-stats from the /next payload), plus this
// video's ad/sponsor segments (SponsorBlock + transcript) to overlay on the curve so
// you can see where the ads sit relative to the replay peaks/dips.
app.get<{ Params: { id: string } }>("/videos/:id/heatmap", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(videoHeatmap).where(eq(videoHeatmap.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  const adRow = (await db.select().from(videoAdSegments).where(eq(videoAdSegments.videoId, id)).limit(1))[0];
  const adSegments = adRow && Array.isArray(adRow.segments) ? adRow.segments : [];
  return { status: "ok" as const, capturedAt: row.capturedAt, durationMs: row.durationMs, markers: row.markers, adSegments };
});

// Scrubber storyboard: grid geometry + the mirrored sprite-sheet URLs (under /thumbs),
// from which the client slices individual frames. sheet_count 0 is the "none" sentinel.
app.get<{ Params: { id: string } }>("/videos/:id/storyboard", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(videoStoryboard).where(eq(videoStoryboard.videoId, id)).limit(1))[0];
  if (!row || row.sheetCount === 0) return { status: "not_ready" as const };
  const sheets = Array.from({ length: row.sheetCount }, (_, m) => `/thumbs/${row.relDir}/M${m}.${row.ext}`);
  return {
    status: "ok" as const,
    level: row.level,
    frameWidth: row.frameWidth,
    frameHeight: row.frameHeight,
    cols: row.cols,
    rows: row.rows,
    intervalMs: row.intervalMs,
    totalFrames: row.totalFrames,
    sheets,
  };
});

// "Music in this video": the songs YouTube credits (captured by poll-stats).
app.get<{ Params: { id: string } }>("/videos/:id/music", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(videoMusic).where(eq(videoMusic.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, capturedAt: row.capturedAt, tracks: row.tracks };
});

app.get<{ Params: { id: string } }>("/videos/:id/analysis", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisVideo).where(eq(analysisVideo.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, generatedAt: row.generatedAt, data: row.data };
});

// A channel's community posts (captured by poll-posts), newest-first.
app.get<{ Params: { id: string } }>("/channels/:id/posts", async (req) => {
  const id = req.params.id;
  const rows = await db
    .select({ data: channelPosts.data })
    .from(channelPosts)
    .where(eq(channelPosts.channelId, id))
    .orderBy(asc(channelPosts.sortIndex))
    .limit(200);
  return { posts: rows.map((r) => r.data) };
});

app.get<{ Params: { id: string } }>("/channels/:id/analysis", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisChannel).where(eq(analysisChannel.channelId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, generatedAt: row.generatedAt, data: row.data };
});

// Channel "Inhalt" rollup: the most-replayed heatmaps aggregated over the channel
// (typical replay shape, hook strength, peak-position spread, hook leaderboard) plus
// the credited-music rollup. Cached hourly like the other read-only aggregations.
app.get<{ Params: { id: string }; Querystring: { shorts?: string } }>("/channels/:id/content", async (req) => {
  const includeShorts = req.query.shorts === "1";
  return cachedStats(`channel-content:${req.params.id}:${includeShorts ? "s1" : "s0"}`, () =>
    computeChannelContent(db, req.params.id, includeShorts),
  );
});

app.get<{ Params: { id: string } }>("/videos/:id/comments-analysis", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisCommentsVideo).where(eq(analysisCommentsVideo.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, generatedAt: row.generatedAt, data: row.data };
});

// Per-comment LLM labels rolled up per video (recompute-comment-signals.ts), with the
// example comments resolved so the page can list them.
app.get<{ Params: { id: string } }>("/videos/:id/comment-signals", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisCommentSignals).where(eq(analysisCommentSignals.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  const data = row.data as { examples?: Record<string, string[]> };
  const ids = [...new Set(Object.values(data.examples ?? {}).flat())];
  const rows = ids.length
    ? await db.execute<{ id: string; author_name: string | null; text: string | null; like_count: number | null; reply_level: number }>(sql`
        SELECT id, author_name, text, like_count, reply_level FROM ${comments}
        WHERE id IN (${sql.join(ids.map((x) => sql`${x}`), sql`, `)})
      `)
    : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const examples = Object.fromEntries(
    Object.entries(data.examples ?? {}).map(([kind, list]) => [
      kind,
      list
        .map((cid) => byId.get(cid))
        .filter((c): c is NonNullable<typeof c> => !!c?.text)
        .map((c) => ({ id: c.id, author: c.author_name, text: c.text!, likes: c.like_count ?? 0, isReply: c.reply_level > 0 })),
    ]),
  );
  return { status: "ok" as const, generatedAt: row.generatedAt, data: row.data, examples };
});

app.get<{ Params: { id: string } }>("/channels/:id/comments-analysis", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisCommentsChannel).where(eq(analysisCommentsChannel.channelId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, generatedAt: row.generatedAt, data: row.data };
});

// Full superfan roster for a channel (live from the comments table — the stored
// analysis only embeds a top-15 preview). Cached like the other read aggregations.
app.get<{ Params: { id: string } }>("/channels/:id/superfans", async (req) => {
  return cachedStats(`channel-superfans:${req.params.id}`, () => computeChannelSuperfans(db, req.params.id));
});

// A single superfan's comments on a channel + derived stats and timeline.
app.get<{ Params: { id: string; authorId: string } }>("/channels/:id/superfans/:authorId", async (req) => {
  return cachedStats(`superfan-detail:${req.params.id}:${req.params.authorId}`, () =>
    computeSuperfanDetail(db, req.params.id, req.params.authorId),
  );
});

// Per-video LLM (Claude) analysis (populated on demand by the worker backfill).
app.get<{ Params: { id: string } }>("/videos/:id/llm-analysis", async (req) => {
  const id = req.params.id;
  const row = (await db.select().from(analysisLlmVideo).where(eq(analysisLlmVideo.videoId, id)).limit(1))[0];
  if (!row) return { status: "not_ready" as const };
  return { status: "ok" as const, generatedAt: row.generatedAt, model: row.model, data: row.data };
});

// Channel-level LLM rollup: most-mentioned products + recurring viewer questions
// aggregated over the channel's LLM-analysed videos.
app.get<{ Params: { id: string } }>("/channels/:id/llm-summary", async (req) => {
  const id = req.params.id;
  const countRow = (await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM ${analysisLlmVideo} a JOIN ${videos} v ON v.id = a.video_id
    WHERE v.channel_id = ${id}
  `))[0];
  const analyzedVideos = Number(countRow?.n ?? 0);
  if (analyzedVideos === 0) return { status: "not_ready" as const };

  const products = await db.execute<{ name: string; brand: string; category: string; mentions: number; videos: number }>(sql`
    WITH prods AS (
      SELECT a.video_id,
             NULLIF(trim(p->>'name'), '') AS name,
             p->>'brand' AS brand, p->>'category' AS category
      FROM ${analysisLlmVideo} a
      JOIN ${videos} v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
      WHERE v.channel_id = ${id}
    )
    SELECT max(name) AS name, max(brand) AS brand, max(category) AS category,
           count(*)::int AS mentions, count(DISTINCT video_id)::int AS videos
    FROM prods WHERE name IS NOT NULL
    GROUP BY lower(name)
    ORDER BY videos DESC, mentions DESC
    LIMIT 40
  `);

  const questions = await db.execute<{ video_id: string; video_title: string | null; question: string }>(sql`
    SELECT a.video_id, ct.title AS video_title, q AS question
    FROM ${analysisLlmVideo} a
    JOIN ${videos} v ON v.id = a.video_id
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles} WHERE video_id = a.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(a.data->'comments'->'commonQuestions', '[]'::jsonb)) q
    WHERE v.channel_id = ${id} AND length(trim(q)) > 0
    LIMIT 60
  `);

  return { status: "ok" as const, analyzedVideos, products, questions };
});

// On-demand channel "Ideen-Generator": aggregates the channel's recent LLM
// analyses and asks OpenRouter for fresh video ideas + matching sponsors. POST
// (it's an on-demand generation, not a cached read) and never cached — each click
// produces a fresh draw. Returns not_ready when the channel has no analysed videos.
app.post<{ Params: { id: string } }>("/channels/:id/video-ideas", async (req) =>
  generateVideoIdeas(db, req.params.id),
);

// Scene-wide LLM trends: most-mentioned products/brands across every analysed video.
app.get("/llm-trends", async () =>
  cachedStats("llm-trends", async () => {
    const countRow = (await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM ${analysisLlmVideo}`))[0];
    const analyzedVideos = Number(countRow?.n ?? 0);
    if (analyzedVideos === 0) return { status: "not_ready" as const };

    const products = await db.execute<{ name: string; brand: string; category: string; mentions: number; videos: number }>(sql`
      WITH prods AS (
        SELECT a.video_id,
               NULLIF(trim(p->>'name'), '') AS name,
               p->>'brand' AS brand, p->>'category' AS category
        FROM ${analysisLlmVideo} a
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
      )
      SELECT max(name) AS name, max(brand) AS brand, max(category) AS category,
             count(*)::int AS mentions, count(DISTINCT video_id)::int AS videos
      FROM prods WHERE name IS NOT NULL
      GROUP BY lower(name)
      ORDER BY videos DESC, mentions DESC
      LIMIT 50
    `);

    const categories = await db.execute<{ category: string; mentions: number }>(sql`
      SELECT NULLIF(trim(lower(p->>'category')), '') AS category, count(*)::int AS mentions
      FROM ${analysisLlmVideo} a
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
      GROUP BY 1
      HAVING NULLIF(trim(lower(p->>'category')), '') IS NOT NULL
      ORDER BY mentions DESC
      LIMIT 16
    `);

    return { status: "ok" as const, analyzedVideos, products, categories };
  }),
);

app.get<{ Params: { id: string } }>("/videos/:id/comments", async (req) => {
  const id = req.params.id;
  const meta = (await db.select().from(commentsMeta).where(eq(commentsMeta.videoId, id)).limit(1))[0];
  if (!meta) return { status: "not_fetched" as const };
  if (meta.commentsDisabled) return { status: "disabled" as const, lastFetchedAt: meta.lastFetchedAt };
  // Take the top 80 threads by their top-level comment's likes, then return each
  // top-level comment immediately followed by its replies (replies ranked by likes).
  const rows = await db.execute<{
    id: string;
    video_id: string;
    parent_id: string | null;
    reply_level: number;
    author_name: string | null;
    author_channel_id: string | null;
    author_is_creator: boolean | null;
    author_is_verified: boolean | null;
    text: string | null;
    like_count: number | null;
    reply_count: number | null;
    is_hearted: boolean | null;
    published_time_text: string | null;
    rank_snapshot: number | null;
    first_seen_at: Date;
    last_seen_at: Date;
    observation_n: number;
  }>(sql`
    WITH ranked_threads AS (
      SELECT id, ROW_NUMBER() OVER (ORDER BY like_count DESC NULLS LAST, first_seen_at DESC) AS rn
      FROM ${comments}
      WHERE video_id = ${id} AND reply_level = 0
    )
    SELECT c.*
    FROM ${comments} c
    JOIN ranked_threads rt ON rt.id = COALESCE(c.parent_id, c.id)
    WHERE c.video_id = ${id} AND rt.rn <= 80
    ORDER BY rt.rn, c.reply_level, c.like_count DESC NULLS LAST, c.first_seen_at
  `);
  return {
    status: "ok" as const,
    lastFetchedAt: meta.lastFetchedAt,
    totalFetched: meta.totalFetched,
    comments: rows.map((r) => ({
      id: r.id,
      videoId: r.video_id,
      parentId: r.parent_id,
      replyLevel: Number(r.reply_level),
      authorName: r.author_name,
      authorChannelId: r.author_channel_id,
      authorIsCreator: r.author_is_creator,
      authorIsVerified: r.author_is_verified,
      text: r.text,
      likeCount: r.like_count,
      replyCount: r.reply_count,
      isHearted: r.is_hearted,
      publishedTimeText: r.published_time_text,
      rankSnapshot: r.rank_snapshot,
      firstSeenAt: r.first_seen_at,
      lastSeenAt: r.last_seen_at,
      observationN: Number(r.observation_n),
    })),
  };
});

app.get<{ Querystring: { q?: string; scope?: string; limit?: string } }>("/search", async (req) => {
  const q = req.query.q ?? "";
  const scopeRaw = req.query.scope ?? "all";
  const scope: Scope = (["all", "comments", "users", "transcripts"] as const).includes(scopeRaw as Scope)
    ? (scopeRaw as Scope)
    : "all";
  const limit = Math.min(parseInt(req.query.limit ?? "200", 10) || 200, 500);
  return search(db, q, scope, limit);
});

app.get<{ Querystring: { limit?: string } }>("/top-words", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "200", 10) || 200, 500);
  const lists = await getCorpusLists(db);
  return { words: lists.topWords.slice(0, limit), computedAt: new Date(lists.computedAt).toISOString() };
});

app.get<{ Querystring: { limit?: string } }>("/commentators", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "200", 10) || 200, 500);
  const rows = await db.execute<{
    commenter_key: string;
    author_name: string | null;
    author_channel_id: string | null;
    total_comments: number;
    total_likes: number;
    channel_count: number;
    video_count: number;
    hearted_count: number;
    channels: Array<{ channel_id: string; channel_title: string | null; count: number }>;
  }>(sql`
    WITH per_commenter_channel AS (
      SELECT
        COALESCE(co.author_channel_id, 'name:' || co.author_name) AS commenter_key,
        co.author_name,
        co.author_channel_id,
        v.channel_id,
        COUNT(*)::int AS n,
        SUM(COALESCE(co.like_count, 0))::int AS likes,
        SUM(CASE WHEN co.is_hearted THEN 1 ELSE 0 END)::int AS hearted,
        COUNT(DISTINCT co.video_id)::int AS videos
      FROM comments co
      JOIN videos v ON v.id = co.video_id
      WHERE co.author_name IS NOT NULL
      GROUP BY 1, 2, 3, 4
    ),
    totals AS (
      SELECT
        commenter_key,
        MAX(author_name) AS author_name,
        MAX(author_channel_id) AS author_channel_id,
        SUM(n)::int AS total_comments,
        SUM(likes)::int AS total_likes,
        SUM(hearted)::int AS hearted_count,
        SUM(videos)::int AS video_count,
        COUNT(DISTINCT channel_id)::int AS channel_count
      FROM per_commenter_channel
      GROUP BY commenter_key
      HAVING SUM(n) >= 2
    ),
    ranked AS (
      SELECT * FROM totals
      ORDER BY total_comments DESC, total_likes DESC
      LIMIT ${limit}
    )
    SELECT
      r.commenter_key,
      r.author_name,
      r.author_channel_id,
      r.total_comments,
      r.total_likes,
      r.hearted_count,
      r.channel_count,
      r.video_count,
      COALESCE(
        (
          SELECT jsonb_agg(jsonb_build_object(
            'channel_id', pcc.channel_id,
            'channel_title', ch.title,
            'count', pcc.n
          ) ORDER BY pcc.n DESC)
          FROM per_commenter_channel pcc
          LEFT JOIN channels ch ON ch.id = pcc.channel_id
          WHERE pcc.commenter_key = r.commenter_key
        ),
        '[]'::jsonb
      ) AS channels
    FROM ranked r
    ORDER BY r.total_comments DESC, r.total_likes DESC
  `);

  const summary = await db.execute<{
    total_commenters: number;
    single_channel: number;
    multi_channel: number;
    total_comments: number;
  }>(sql`
    WITH per_commenter AS (
      SELECT
        COALESCE(co.author_channel_id, 'name:' || co.author_name) AS commenter_key,
        COUNT(DISTINCT v.channel_id) AS channel_count,
        COUNT(*) AS n
      FROM comments co
      JOIN videos v ON v.id = co.video_id
      WHERE co.author_name IS NOT NULL
      GROUP BY 1
    )
    SELECT
      COUNT(*)::int AS total_commenters,
      SUM(CASE WHEN channel_count = 1 THEN 1 ELSE 0 END)::int AS single_channel,
      SUM(CASE WHEN channel_count > 1 THEN 1 ELSE 0 END)::int AS multi_channel,
      SUM(n)::int AS total_comments
    FROM per_commenter
  `);

  return {
    commenters: rows,
    summary: summary[0] ?? { total_commenters: 0, single_channel: 0, multi_channel: 0, total_comments: 0 },
  };
});

app.get<{ Querystring: { limit?: string } }>("/longest-words", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "50", 10) || 50, 200);
  const rows = await db.execute<{
    word: string;
    len: number;
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    first_ts: number | null;
  }>(sql`
    WITH all_words AS (
      SELECT
        av.video_id,
        elem->>'word' AS word,
        (elem->>'len')::int AS len
      FROM ${analysisVideo} av,
           jsonb_array_elements(av.data->'longestWords') AS elem
    ),
    top_per_word AS (
      SELECT DISTINCT ON (LOWER(word)) word, len, video_id
      FROM all_words
      ORDER BY LOWER(word), len DESC
    ),
    top_n AS (
      SELECT word, len, video_id FROM top_per_word
      ORDER BY len DESC, LOWER(word)
      LIMIT ${limit}
    )
    SELECT
      tw.word,
      tw.len,
      tw.video_id,
      v.channel_id,
      c.title AS channel_title,
      ct.title AS video_title,
      (
        SELECT FLOOR((seg->>'start')::float)::int
        FROM transcripts t,
             jsonb_array_elements(t.segments) seg
        WHERE t.video_id = tw.video_id
          AND LOWER(seg->>'text') LIKE '%' || LOWER(tw.word) || '%'
        ORDER BY (seg->>'start')::float ASC
        LIMIT 1
      ) AS first_ts
    FROM top_n tw
    JOIN ${videos} v ON v.id = tw.video_id
    JOIN ${channels} c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles}
      WHERE video_id = tw.video_id AND is_canonical = TRUE
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON TRUE
    ORDER BY tw.len DESC, LOWER(tw.word)
  `);
  return { words: rows };
});

app.get<{ Querystring: { limit?: string } }>("/longest-comment-words", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "200", 10) || 200, 500);
  const lists = await getLongestCommentWords(db);
  return { words: lists.words.slice(0, limit), computedAt: new Date(lists.computedAt).toISOString() };
});

app.get<{ Querystring: { limit?: string } }>("/alliterations", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "200", 10) || 200, 500);
  const lists = await getAlliterations(db);
  return {
    titles: lists.titles.slice(0, limit),
    comments: lists.comments.slice(0, limit),
    transcripts: lists.transcripts.slice(0, limit),
    computedAt: new Date(lists.computedAt).toISOString(),
  };
});

// Channel co-commenter network (cached in analysis_network by the worker).
app.get("/network", async () => {
  const g = await getNetwork(db);
  if (!g) return { status: "not_ready" as const };
  return { status: "ok" as const, ...g };
});

app.get("/network/export.gexf", async (_req, reply) => {
  const g = await getNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "application/gexf+xml; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-channel-network.gexf"');
  return toGexf(g);
});

app.get("/network/nodes.csv", async (_req, reply) => {
  const g = await getNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-channel-nodes.csv"');
  return toNodesCsv(g);
});

app.get("/network/edges.csv", async (_req, reply) => {
  const g = await getNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-channel-edges.csv"');
  return toEdgesCsv(g);
});

// Commenter↔channel network (cross-channel commenters, community-coloured).
app.get("/network/commenters", async () => {
  const g = await getCommenterNetwork(db);
  if (!g) return { status: "not_ready" as const };
  return { status: "ok" as const, ...g };
});

app.get("/network/commenters/export.gexf", async (_req, reply) => {
  const g = await getCommenterNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "application/gexf+xml; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-commenter-network.gexf"');
  return commenterGexf(db, g);
});

app.get("/network/commenters/nodes.csv", async (_req, reply) => {
  const g = await getCommenterNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-commenter-nodes.csv"');
  return commenterNodesCsv(g);
});

app.get("/network/commenters/edges.csv", async (_req, reply) => {
  const g = await getCommenterNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-commenter-edges.csv"');
  return commenterEdgesCsv(db, g);
});

// Keyword map (important words from titles/transcripts/comments, placed by channel).
app.get("/network/keywords", async () => {
  const g = await getKeywordNetwork(db);
  if (!g) return { status: "not_ready" as const };
  return { status: "ok" as const, ...g };
});

app.get("/network/keywords/export.gexf", async (_req, reply) => {
  const g = await getKeywordNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "application/gexf+xml; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-keyword-map.gexf"');
  return keywordGexf(g);
});

app.get("/network/keywords/nodes.csv", async (_req, reply) => {
  const g = await getKeywordNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-keyword-nodes.csv"');
  return keywordNodesCsv(g);
});

app.get("/network/keywords/edges.csv", async (_req, reply) => {
  const g = await getKeywordNetwork(db);
  if (!g) return reply.status(404).send({ error: "not ready" });
  reply.header("Content-Type", "text/csv; charset=utf-8");
  reply.header("Content-Disposition", 'attachment; filename="datenkrake-keyword-edges.csv"');
  return keywordEdgesCsv(g);
});

// Generic content/visual maps: brands, transcript_terms, thumbnails — optionally
// suffixed with ":<channelId>" for the per-channel variants.
function asScope(s: string): string | null {
  const base = s.split(":")[0]!;
  return (GRAPH_SCOPES as readonly string[]).includes(base) && /^[\w:-]+$/.test(s) ? s : null;
}

app.get<{ Params: { scope: string } }>("/graph/:scope", async (req, reply) => {
  const scope = asScope(req.params.scope);
  if (!scope) return reply.status(404).send({ error: "unknown scope" });
  const g = await getGraph(db, scope);
  if (!g) return { status: "not_ready" as const };
  return { status: "ok" as const, ...g };
});

app.get<{ Params: { scope: string; file: string } }>("/graph/:scope/:file", async (req, reply) => {
  const scope = asScope(req.params.scope);
  if (!scope) return reply.status(404).send({ error: "unknown scope" });
  const g = await getGraph(db, scope);
  if (!g) return reply.status(404).send({ error: "not ready" });
  const file = req.params.file;
  if (file === "export.gexf") {
    reply.header("Content-Type", "application/gexf+xml; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="datenkrake-${scope}.gexf"`);
    return graphGexf(g);
  }
  if (file === "nodes.csv") {
    reply.header("Content-Type", "text/csv; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="datenkrake-${scope}-nodes.csv"`);
    return graphNodesCsv(g);
  }
  if (file === "edges.csv") {
    reply.header("Content-Type", "text/csv; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="datenkrake-${scope}-edges.csv"`);
    return graphEdgesCsv(g);
  }
  return reply.status(404).send({ error: "unknown file" });
});

app.get<{ Querystring: { limit?: string } }>("/recent-changes", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "50", 10) || 50, 200);
  const rows = await db.execute<{
    kind: "title" | "thumbnail";
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    detail: string;
    first_seen_at: string;
  }>(sql`
    (
      SELECT 'title'::text AS kind, vt.video_id, v.channel_id, c.title AS channel_title,
             vt.title AS detail, vt.first_seen_at
      FROM ${videoTitles} vt
      JOIN ${videos} v ON v.id = vt.video_id
      JOIN ${channels} c ON c.id = v.channel_id
    )
    UNION ALL
    (
      SELECT 'thumbnail'::text AS kind, t.video_id, v.channel_id, c.title AS channel_title,
             t.storage_path AS detail, t.first_seen_at
      FROM ${thumbnails} t
      JOIN ${videos} v ON v.id = t.video_id
      JOIN ${channels} c ON c.id = v.channel_id
    )
    ORDER BY first_seen_at DESC
    LIMIT ${limit}
  `);
  return { changes: rows };
});

// Activity feed for the public kiosk's notification drawer. Unlike /recent-changes
// (which lists every recorded title/thumbnail, including each video's original), this
// surfaces only genuine events: newly published videos, plus titles/thumbnails that
// changed AFTER upload. The first title/thumbnail observed for a video is its baseline
// (window rn = 1) and is excluded; anything later (rn > 1) is a real change/test.
app.get<{ Querystring: { limit?: string } }>("/recent-activity", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "60", 10) || 60, 200);
  const rows = await db.execute<{
    kind: "video" | "title" | "thumbnail";
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    detail: string;
    first_seen_at: string;
  }>(sql`
    (
      SELECT 'video'::text AS kind, v.id AS video_id, v.channel_id, c.title AS channel_title,
             COALESCE(
               (SELECT vt.title FROM ${videoTitles} vt
                WHERE vt.video_id = v.id
                ORDER BY vt.is_canonical DESC, vt.first_seen_at ASC, vt.id ASC
                LIMIT 1),
               v.id
             ) AS detail,
             COALESCE(v.published_at, v.uploaded_at, v.first_seen_at) AS first_seen_at
      FROM ${videos} v
      JOIN ${channels} c ON c.id = v.channel_id
    )
    UNION ALL
    (
      SELECT 'title'::text AS kind, x.video_id, x.channel_id, x.channel_title, x.detail, x.first_seen_at
      FROM (
        SELECT vt.video_id, v.channel_id, c.title AS channel_title, vt.title AS detail,
               vt.first_seen_at,
               ROW_NUMBER() OVER (PARTITION BY vt.video_id ORDER BY vt.first_seen_at ASC, vt.id ASC) AS rn
        FROM ${videoTitles} vt
        JOIN ${videos} v ON v.id = vt.video_id
        JOIN ${channels} c ON c.id = v.channel_id
      ) x
      WHERE x.rn > 1
    )
    UNION ALL
    (
      SELECT 'thumbnail'::text AS kind, x.video_id, x.channel_id, x.channel_title, x.detail, x.first_seen_at
      FROM (
        SELECT t.video_id, v.channel_id, c.title AS channel_title, t.storage_path AS detail,
               t.first_seen_at,
               ROW_NUMBER() OVER (PARTITION BY t.video_id ORDER BY t.first_seen_at ASC, t.id ASC) AS rn
        FROM ${thumbnails} t
        JOIN ${videos} v ON v.id = t.video_id
        JOIN ${channels} c ON c.id = v.channel_id
      ) x
      WHERE x.rn > 1
    )
    ORDER BY first_seen_at DESC
    LIMIT ${limit}
  `);
  return { activity: rows };
});

// Title/thumbnail guessing game ("Rate-Spiel"): each round is a video that ran a
// real A/B test. The player guesses which variant YouTube served most; observation_n
// is the answer (how often the anonymous poller saw each variant, our proxy for how
// hard YouTube pushed it). To make every round a fair, distinct visual choice we:
//   - keep it a *thumbnail* game: each option is a different thumbnail of the same
//     video, so title-only variants (same image) are collapsed to one representative
//     (the most-seen variant for that thumbnail);
//   - require a clear winner: the top option's share of observations must beat the
//     runner-up's by at least MIN_GAP_PCT percentage points, so it's never a toss-up.
// We oversample candidate videos in SQL, apply both rules in JS (dropping rounds that
// no longer qualify), then randomise round and option order. Never cached — a fresh
// draw on every visit.
app.get<{ Querystring: { limit?: string } }>("/guess-variants", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "24", 10) || 24, 60);
  const MIN_GAP_PCT = 5; // winner must lead the runner-up by ≥5 percentage points
  const blocked = await blockedChannelsSql(db);
  const rows = await db.execute<{
    video_id: string;
    channel_id: string;
    variant_id: number;
    thumbnail_id: number;
    observation_n: number;
    custom_slot: number | null;
    title: string;
    storage_path: string;
    channel_title: string | null;
    channel_avatar: string | null;
    video_title: string | null;
  }>(sql`
    WITH eligible AS (
      SELECT vv.video_id
      FROM ${videoVariants} vv
      JOIN ${videos} ev ON ev.id = vv.video_id
      WHERE ev.channel_id <> ALL(${blocked})
      GROUP BY vv.video_id
      -- at least two *different thumbnails* so the choice is visual, not just textual
      HAVING count(DISTINCT vv.thumbnail_id) >= 2 AND count(*) <= 12
    ),
    picked AS (
      -- Forced channels first so they always reach the sample; mixWithForced
      -- rebalances the final deal below.
      SELECT e.video_id FROM eligible e
      JOIN ${videos} pv ON pv.id = e.video_id
      ORDER BY (pv.channel_id = ANY(${FORCED_CHANNELS_SQL})) DESC, random()
      LIMIT ${limit * 4}
    )
    SELECT
      vv.video_id, v.channel_id, vv.id AS variant_id, vv.thumbnail_id, vv.observation_n, vv.custom_slot,
      vt.title AS title, th.storage_path,
      c.title AS channel_title, c.avatar_path AS channel_avatar, ct.title AS video_title
    FROM ${videoVariants} vv
    JOIN picked p ON p.video_id = vv.video_id
    JOIN ${videoTitles} vt ON vt.id = vv.title_id
    JOIN ${thumbnails} th ON th.id = vv.thumbnail_id
    JOIN ${videos} v ON v.id = vv.video_id
    JOIN ${channels} c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles}
      WHERE video_id = vv.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    ORDER BY vv.video_id
  `);

  type GuessVariant = { id: number; title: string; thumb: string; observationN: number; customSlot: number | null };
  type GuessRound = { videoId: string; videoTitle: string | null; channelTitle: string | null; channelAvatar: string | null; variants: GuessVariant[] };

  // Group raw rows per video, collapsing to one representative variant per thumbnail
  // (the most-observed), so each option is a visually distinct image.
  type Acc = { channelId: string; videoTitle: string | null; channelTitle: string | null; channelAvatar: string | null; byThumb: Map<number, GuessVariant> };
  const byVideo = new Map<string, Acc>();
  for (const r of rows) {
    let acc = byVideo.get(r.video_id);
    if (!acc) {
      acc = { channelId: r.channel_id, videoTitle: r.video_title, channelTitle: r.channel_title, channelAvatar: r.channel_avatar, byThumb: new Map() };
      byVideo.set(r.video_id, acc);
    }
    const obs = Number(r.observation_n);
    const existing = acc.byThumb.get(Number(r.thumbnail_id));
    if (!existing || obs > existing.observationN) {
      acc.byThumb.set(Number(r.thumbnail_id), {
        id: Number(r.variant_id),
        title: r.title,
        thumb: r.storage_path,
        observationN: obs,
        customSlot: r.custom_slot == null ? null : Number(r.custom_slot),
      });
    }
  }

  const shuffle = <T>(xs: T[]): T[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [xs[i], xs[j]] = [xs[j]!, xs[i]!];
    }
    return xs;
  };

  const rounds: Array<GuessRound & { channelId: string }> = [];
  for (const [videoId, acc] of byVideo) {
    // Show every distinct thumbnail the video tested, ordered most-seen first, then
    // require the winner to lead the runner-up by ≥MIN_GAP_PCT points of total share
    // (forced channels skip the margin gate — their tests are always dealt).
    const opts = [...acc.byThumb.values()].sort((a, b) => b.observationN - a.observationN);
    if (opts.length < 2) continue;
    const total = opts.reduce((s, v) => s + v.observationN, 0) || 1;
    const gapPct = ((opts[0]!.observationN - opts[1]!.observationN) / total) * 100;
    if (gapPct < MIN_GAP_PCT && !isForcedChannel(acc.channelId)) continue;
    rounds.push({ videoId, channelId: acc.channelId, videoTitle: acc.videoTitle, channelTitle: acc.channelTitle, channelAvatar: acc.channelAvatar, variants: shuffle(opts) });
  }

  return {
    rounds: mixWithForced(rounds, (r) => isForcedChannel(r.channelId), limit).map(
      ({ channelId: _c, ...r }) => r,
    ),
  };
});

// "Höher oder Tiefer" higher-lower chain: a random pool of videos the client
// chains through (guess whether the next has more or fewer views). Like
// /guess-variants this is never cached — every visit deals a fresh hand (the
// random sample IS the game).
app.get<{ Querystring: { limit?: string } }>("/view-duel", async (req) => {
  const limit = Math.min(parseInt(req.query.limit ?? "60", 10) || 60, 120);
  return computeViewDuel(db, limit);
});

// "Verbindungen" (Connections): puzzles assembled from the curated group pool
// (connections-groups.ts) — a square board per difficulty (3×3 / 4×4 / 5×5) to
// re-sort. No DB/LLM at runtime; never cached (the random draw of groups is the game).
app.get<{ Querystring: { limit?: string } }>("/connections", async (req) => {
  const perRank = Math.min(parseInt(req.query.limit ?? "30", 10) || 30, 80);
  return computeConnections(perRank);
});

const port = env.API_PORT();
await app.listen({ host: "0.0.0.0", port });
log.info(`api on :${port}`);

// Graceful shutdown: close the listener before exiting so a restart (tsx watch
// on file save, or `docker stop`) releases the port instead of leaving a wedged
// process that collides with EADDRINUSE on the next bind.
for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.once(sig, () => {
    app.close().then(
      () => process.exit(0),
      () => process.exit(1),
    );
  });
}
