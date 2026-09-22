import { createDb, sql } from "@datenkrake/db";
import { blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";

// "Höher oder Tiefer" (classic higher-lower chain): the API deals a random pool
// of videos drawn across the whole scene; the client chains them — the current
// video's view count is shown, the player guesses whether the next one has more
// or fewer views, and a correct guess extends the streak. Only recent videos
// (≤3 years) with a real audience (>5k views) qualify, so ancient outliers and
// barely-seen uploads don't decide rounds. Shorts and livestreams are excluded
// so the visuals stay comparable (vertical shorts thumbnails and stream archives
// follow very different view dynamics). Hand-tuned exceptions live in
// game-channels.ts: blocked channels are never dealt, forced channels always are.
export type DuelVideo = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  title: string | null;
  thumb: string | null; // storage_path; convert to a /thumbs/ URL on the client
  views: number;
  publishedAt: string;
};

export type ViewDuel = { videos: DuelVideo[] };

const MIN_VIEWS = 5000;
const MAX_AGE = sql`interval '3 years'`;

export async function computeViewDuel(db: ReturnType<typeof createDb>, limit: number): Promise<ViewDuel> {
  const blocked = await blockedChannelsSql(db);
  // Oversample random candidates in SQL (the missing-title/thumb/views filters
  // below thin the sample), keep the random order — it IS the deal. Never cached;
  // a fresh draw on every visit, like /guess-variants.
  const rows = await db.execute<{
    id: string;
    channel_id: string;
    channel_title: string | null;
    published_at: string;
    title: string | null;
    storage_path: string | null;
    views: number | null;
  }>(sql`
    WITH cand AS (
      SELECT v.id, v.channel_id, v.published_at, vs.views
      FROM videos v
      JOIN LATERAL (
        SELECT views FROM video_stats
        WHERE video_id = v.id AND views IS NOT NULL
        ORDER BY observed_at DESC LIMIT 1
      ) vs ON true
      WHERE v.published_at IS NOT NULL
        AND v.channel_id <> ALL(${blocked})
        -- Forced channels skip the quality gates; the data requirements (views,
        -- title, thumbnail) still apply below.
        AND (
          v.channel_id = ANY(${FORCED_CHANNELS_SQL})
          OR (
            v.published_at >= now() - ${MAX_AGE}
            AND COALESCE(v.is_short, false) = false
            AND v.was_livestream = false
            AND vs.views >= ${MIN_VIEWS}
          )
        )
      -- Weighted random sampling (Efraimidis–Spirakis): a video's chance of being
      -- drawn scales with ln(views), so popular videos show up a bit more often
      -- without crowding out the long tail. Forced channels come first so they
      -- always reach the sample; mixWithForced rebalances the final deal.
      ORDER BY (v.channel_id = ANY(${FORCED_CHANNELS_SQL})) DESC,
        power(random(), 1.0 / ln(greatest(vs.views, exp(1.0)))) DESC
      LIMIT ${limit * 4}
    )
    SELECT
      cand.id, cand.channel_id, cand.published_at, cand.views,
      c.title AS channel_title, ct.title, th.storage_path
    FROM cand
    JOIN channels c ON c.id = cand.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = cand.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    LEFT JOIN LATERAL (
      SELECT storage_path FROM thumbnails
      WHERE video_id = cand.id
      ORDER BY last_seen_at DESC LIMIT 1
    ) th ON true
  `);

  const pool: DuelVideo[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    const views = Number(r.views);
    if (!Number.isFinite(views) || (views < MIN_VIEWS && !isForcedChannel(r.channel_id))) continue;
    if (!r.title || !r.storage_path) continue;
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    pool.push({
      videoId: r.id,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      title: r.title,
      thumb: r.storage_path,
      views,
      publishedAt: r.published_at,
    });
  }

  // The deal: forced channels keep their reserved slice, everything else fills up
  // from the (already randomly ordered) pool.
  return { videos: mixWithForced(pool, (v) => isForcedChannel(v.channelId), limit) };
}
