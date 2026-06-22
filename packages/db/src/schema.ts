import {
  pgTable,
  text,
  timestamp,
  bigint,
  integer,
  boolean,
  bigserial,
  jsonb,
  uniqueIndex,
  index,
  customType,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const bytea = customType<{ data: Buffer; default: false }>({
  dataType() {
    return "bytea";
  },
});

export const channels = pgTable("channels", {
  id: text("id").primaryKey(),
  handle: text("handle"),
  title: text("title"),
  description: text("description"),
  country: text("country"),
  // Channel avatar + banner, mirrored to disk by discover-channel. The source URL
  // is stored alongside the local path so a changed image (googleusercontent URLs
  // are content-addressed) triggers a re-download without fetching bytes to compare.
  avatarUrl: text("avatar_url"),
  avatarPath: text("avatar_path"),
  bannerUrl: text("banner_url"),
  bannerPath: text("banner_path"),
  createdAt: timestamp("created_at", { withTimezone: true }),
  insertedAt: timestamp("inserted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const videos = pgTable(
  "videos",
  {
    id: text("id").primaryKey(),
    channelId: text("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
    durationS: integer("duration_s"),
    isShort: boolean("is_short"),
    // True when the video was discovered via the channel's Streams tab, i.e. it is
    // a (now-ended) livestream archive rather than a regular upload.
    wasLivestream: boolean("was_livestream").notNull().default(false),
    searchQuery: text("search_query"),
    tier: text("tier").notNull().default("warm"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastPolledAt: timestamp("last_polled_at", { withTimezone: true }),
  },
  (t) => ({
    chanIdx: index("videos_channel_idx").on(t.channelId, t.publishedAt),
    tierIdx: index("videos_tier_idx").on(t.tier),
  }),
);

export const videoStats = pgTable(
  "video_stats",
  {
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    views: bigint("views", { mode: "number" }),
    likes: integer("likes"),
    comments: integer("comments"),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.videoId, t.observedAt] }),
  }),
);

export const channelStats = pgTable(
  "channel_stats",
  {
    channelId: text("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    subscribers: bigint("subscribers", { mode: "number" }),
    totalViews: bigint("total_views", { mode: "number" }),
    videoCount: integer("video_count"),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.channelId, t.observedAt] }),
  }),
);

export const videoTitles = pgTable(
  "video_titles",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    isCanonical: boolean("is_canonical").notNull().default(false),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    observationN: integer("observation_n").notNull().default(1),
  },
  (t) => ({
    uniq: uniqueIndex("video_titles_uniq").on(t.videoId, t.title),
  }),
);

export const videoDescriptions = pgTable(
  "video_descriptions",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    // Dedup distinct descriptions per video. Index the md5 of the description, not
    // the raw text: a btree key maxes out at ~2704 bytes and YouTube descriptions
    // routinely exceed that, which previously made the upsert (and thus the whole
    // poll-stats job) throw. See migration 0009.
    uniq: uniqueIndex("video_descriptions_uniq").on(t.videoId, sql`md5(${t.description})`),
  }),
);

export const thumbnails = pgTable(
  "thumbnails",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    phash: bytea("phash").notNull(),
    width: integer("width"),
    height: integer("height"),
    bytes: integer("bytes"),
    storagePath: text("storage_path").notNull(),
    customSlot: integer("custom_slot"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    observationN: integer("observation_n").notNull().default(1),
  },
  (t) => ({
    uniq: uniqueIndex("thumbnails_uniq").on(t.videoId, t.phash),
  }),
);

export const videoVariants = pgTable(
  "video_variants",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    titleId: bigint("title_id", { mode: "number" })
      .notNull()
      .references(() => videoTitles.id, { onDelete: "cascade" }),
    thumbnailId: bigint("thumbnail_id", { mode: "number" })
      .notNull()
      .references(() => thumbnails.id, { onDelete: "cascade" }),
    customSlot: integer("custom_slot"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    observationN: integer("observation_n").notNull().default(1),
  },
  (t) => ({
    uniq: uniqueIndex("video_variants_uniq").on(t.videoId, t.titleId, t.thumbnailId),
  }),
);

export const transcripts = pgTable("transcripts", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  lang: text("lang"),
  isGenerated: boolean("is_generated"),
  isTranslated: boolean("is_translated"),
  segments: jsonb("segments").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  noTranscript: boolean("no_transcript").notNull().default(false),
});

export const analysisVideo = pgTable("analysis_video", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

// YouTube's "most replayed" heatmap for a video — the normalised replay-intensity
// graph shown on the scrubber. One row per video, refreshed slowly by poll-stats
// (it changes little once a video matures). `markers` is HeatmapMarker[] from
// packages/yt; `durationMs` is the end of the last marker, for scaling the chart.
export const videoHeatmap = pgTable("video_heatmap", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  durationMs: integer("duration_ms"),
  markers: jsonb("markers").notNull(),
});

export const analysisChannel = pgTable("analysis_channel", {
  channelId: text("channel_id")
    .primaryKey()
    .references(() => channels.id, { onDelete: "cascade" }),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

export const comments = pgTable(
  "comments",
  {
    id: text("id").primaryKey(),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    // Parent (top-level) comment id for replies; null for top-level comments.
    parentId: text("parent_id"),
    // 0 = top-level comment, 1 = reply (YouTube flattens deeper replies to 1).
    replyLevel: integer("reply_level").notNull().default(0),
    authorName: text("author_name"),
    authorChannelId: text("author_channel_id"),
    authorIsCreator: boolean("author_is_creator"),
    authorIsVerified: boolean("author_is_verified"),
    text: text("text"),
    likeCount: integer("like_count"),
    replyCount: integer("reply_count"),
    isHearted: boolean("is_hearted"),
    publishedTimeText: text("published_time_text"),
    rankSnapshot: integer("rank_snapshot"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    observationN: integer("observation_n").notNull().default(1),
  },
  (t) => ({
    byVideo: index("comments_video_idx").on(t.videoId, t.likeCount),
    byParent: index("comments_parent_idx").on(t.parentId),
  }),
);

// Per-video LLM (Claude) analysis: summary, products/brands, comment insights,
// monetization. Populated on demand by the worker's backfill-llm runner (not the
// auto scheduler), mirroring the analysis_video / analysis_comments_video shape.
export const analysisLlmVideo = pgTable("analysis_llm_video", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  model: text("model"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

// Per-brand "sponsor deep-dive" LLM pass (separate from analysis_llm_video). Seeded
// from the brands the biggest channels are sponsored by, then fed EVERY comment across
// all channels that names the brand plus the brand's ad-read videos, to synthesise a
// community-reception + creator-framing profile. Manual / cost-controlled runner
// (backfill-llm-sponsors), not scheduled. Keyed by the lowercased canonical brand.
export const analysisLlmSponsor = pgTable("analysis_llm_sponsor", {
  brandKey: text("brand_key").primaryKey(),
  brand: text("brand").notNull(),
  model: text("model"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  videosAnalyzed: integer("videos_analyzed").notNull().default(0),
  commentsAnalyzed: integer("comments_analyzed").notNull().default(0),
  data: jsonb("data").notNull(),
});

export const analysisCommentsVideo = pgTable("analysis_comments_video", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

export const analysisCommentsChannel = pgTable("analysis_comments_channel", {
  channelId: text("channel_id")
    .primaryKey()
    .references(() => channels.id, { onDelete: "cascade" }),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

// Singleton cache for expensive, site-wide graph computations (e.g. the
// channel↔channel "shared audience" network rendered for Gephi). One row per
// scope (currently just "channels"); recomputed periodically by the worker so
// the API never has to run the ~1.5s self-join per request.
export const analysisNetwork = pgTable("analysis_network", {
  scope: text("scope").primaryKey(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

// Pixel-level analysis of a video's current thumbnail image (colour/brightness/
// contrast/colourfulness/busyness via sharp, face count via a small ONNX detector,
// and text coverage via OCR). Keyed by video; `sourcePhash` lets us skip re-analysis
// unless the thumbnail actually changed.
export const thumbnailFeatures = pgTable("thumbnail_features", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  sourcePhash: bytea("source_phash"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  data: jsonb("data").notNull(),
});

export const commentsMeta = pgTable("comments_meta", {
  videoId: text("video_id")
    .primaryKey()
    .references(() => videos.id, { onDelete: "cascade" }),
  totalFetched: integer("total_fetched").notNull().default(0),
  lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }).notNull().defaultNow(),
  commentsDisabled: boolean("comments_disabled").notNull().default(false),
});

// Which whitelisted sponsors are active in the kiosk sponsor quiz. The master
// list of available brands lives in code (apps/api/src/sponsors-config.ts); this
// table only records the on/off choices made from the dashboard settings page.
// A sponsor with no row counts as enabled, so the quiz keeps working untouched
// until someone first saves a selection.
export const sponsorQuizConfig = pgTable("sponsor_quiz_config", {
  sponsorKey: text("sponsor_key").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const apiCalls = pgTable(
  "api_calls",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull().defaultNow(),
    endpoint: text("endpoint").notNull(),
    units: integer("units").notNull(),
    ok: boolean("ok").notNull().default(true),
  },
  (t) => ({
    byTime: index("api_calls_time_idx").on(t.observedAt),
  }),
);
