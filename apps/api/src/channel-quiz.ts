import { sql, type createDb } from "@datenkrake/db";
import { blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";

// "Wessen Kanal?" — each round shows a single video thumbnail and four channels.
// The player taps the channel that actually published the video. The correct
// answer is the video's own channel; the three decoys are other tracked channels
// picked at random. Mirrors the sponsor quiz shape so the kiosk can reuse the
// same round engine on the client.

// Every round shows exactly this many options (one correct + decoys).
const OPTIONS_PER_ROUND = 4;

export type ChannelQuizOption = {
  id: string;
  title: string;
  isCorrect: boolean;
};

export type ChannelQuizRound = {
  videoId: string;
  videoTitle: string | null;
  thumbnail: string | null;
  channels: ChannelQuizOption[];
};

export type ChannelQuizResponse = {
  rounds: ChannelQuizRound[];
};

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

export async function computeChannelQuiz(
  db: ReturnType<typeof createDb>,
  limit: number = 20,
  difficult: boolean = false,
): Promise<ChannelQuizResponse> {
  const blocked = await blockedChannelsSql(db);
  // The decoy pool: every tracked channel that has a name. Need at least
  // OPTIONS_PER_ROUND channels for a round to have enough distinct options.
  const channelRows = await db.execute<{ id: string; title: string }>(sql`
    SELECT DISTINCT c.id, c.title
    FROM channels c
    JOIN videos v ON v.channel_id = c.id
    WHERE NULLIF(trim(c.title), '') IS NOT NULL
      AND c.id <> ALL(${blocked})
  `);

  if (channelRows.length < OPTIONS_PER_ROUND) {
    return { rounds: [] };
  }

  // Difficult mode drops the easy tell: thumbnails with exactly one prominent
  // face. We keep only videos whose analysed thumbnail shows no face or several
  // faces, forcing the player to read framing/colour/typography instead of just
  // recognising a creator's mug. Requires the thumbnail to have been face-analysed.
  const difficultFilter = difficult
    ? sql`
      AND EXISTS (
        SELECT 1 FROM thumbnail_features tf
        WHERE tf.video_id = v.id
          AND (tf.data->>'faces') IS NOT NULL
          AND ((tf.data->>'faces')::int = 0 OR (tf.data->>'faces')::int >= 2)
      )`
    : sql``;

  // Random regular uploads (no Shorts — their thumbnails are vertical and would
  // sit oddly in the 16:9 card) that have at least one stored thumbnail. We pull
  // the most-observed thumbnail per video, i.e. the one that actually ran most.
  const rows = await db.execute<{
    video_id: string;
    video_title: string | null;
    thumbnail_path: string | null;
    channel_id: string;
    channel_title: string;
  }>(sql`
    SELECT
      v.id AS video_id,
      (SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true
       ORDER BY last_seen_at DESC LIMIT 1) AS video_title,
      (SELECT storage_path FROM thumbnails WHERE video_id = v.id
       ORDER BY observation_n DESC, last_seen_at DESC LIMIT 1) AS thumbnail_path,
      v.channel_id,
      c.title AS channel_title
    FROM videos v
    JOIN channels c ON c.id = v.channel_id
    WHERE NULLIF(trim(c.title), '') IS NOT NULL
      AND v.channel_id <> ALL(${blocked})
      AND EXISTS (SELECT 1 FROM thumbnails t WHERE t.video_id = v.id)
      -- Forced channels skip the quality gates (no-Shorts, difficult-mode face
      -- filter); a stored thumbnail stays required — it IS the question.
      AND (
        v.channel_id = ANY(${FORCED_CHANNELS_SQL})
        OR (COALESCE(v.is_short, false) = false ${difficultFilter})
      )
    ORDER BY (v.channel_id = ANY(${FORCED_CHANNELS_SQL})) DESC, random()
    LIMIT ${limit * 4}
  `);

  if (rows.length === 0) {
    return { rounds: [] };
  }

  // Forced channels keep a reserved slice of the deal; the rest is random.
  const picked = mixWithForced(
    rows.filter((r) => r.thumbnail_path),
    (r) => isForcedChannel(r.channel_id),
    limit,
  );

  const rounds: ChannelQuizRound[] = [];
  for (const r of picked) {
    const correct: ChannelQuizOption = {
      id: r.channel_id,
      title: r.channel_title,
      isCorrect: true,
    };

    // Three decoys: other channels from the pool, never the correct one.
    const decoys = shuffle(channelRows.filter((c) => c.id !== r.channel_id))
      .slice(0, OPTIONS_PER_ROUND - 1)
      .map((c) => ({ id: c.id, title: c.title, isCorrect: false }));

    if (decoys.length < OPTIONS_PER_ROUND - 1) continue;

    rounds.push({
      videoId: r.video_id,
      videoTitle: r.video_title,
      thumbnail: r.thumbnail_path,
      channels: shuffle([correct, ...decoys]),
    });

    if (rounds.length >= limit) break;
  }

  return { rounds };
}
