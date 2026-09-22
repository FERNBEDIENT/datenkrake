import { sql, type createDb } from "@datenkrake/db";
import { blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";

// "Top-Kommentar" — each round shows a video thumbnail and four real top-level
// comments from that video. The player taps the one they think collected the most
// likes; the reveal shows every comment's like count and whether the creator
// hearted it. The correct answer is the comment with the highest like_count.
//
// To keep a round decidable (and not a coin flip) we only use videos where the
// most-liked comment clearly leads: the winner must out-like every shown decoy by
// at least MIN_RATIO. Decoys are the closest contenders that still respect that
// gap, so the question stays hard but fair. Mirrors the sponsor/channel quiz shape
// so the kiosk reuses the same windowed round engine on the client.

const OPTIONS_PER_ROUND = 4;

// The winner must beat every shown decoy by at least this factor — below it the
// crowd basically split the vote and the round becomes a coin flip (cf. ViewDuel's
// MIN_RATIO). Decoys can still have plenty of likes; they just can't tie the lead.
const MIN_RATIO = 1.25;

// Floor on the winning comment's likes so rounds have real stakes — a video whose
// top comment scraped three likes isn't interesting to guess.
const MIN_WINNER_LIKES = 25;

// Trim comment text for the card; the body is clamped in CSS, but cut runaway
// essays server-side so the payload stays small.
const MAX_TEXT = 320;

export type CommentQuizOption = {
  id: string;
  author: string | null;
  text: string;
  likes: number;
  isHearted: boolean;
  isCreator: boolean;
  isCorrect: boolean;
};

export type CommentQuizRound = {
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null;
  options: CommentQuizOption[];
};

export type CommentQuizResponse = {
  rounds: CommentQuizRound[];
};

type RawComment = {
  id: string;
  author_name: string | null;
  text: string;
  like_count: number;
  is_hearted: boolean | null;
  author_is_creator: boolean | null;
};

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

function cleanText(t: string): string {
  // Collapse whitespace/newlines so cards stay compact, then clip overlong bodies.
  const norm = t.replace(/\s+/g, " ").trim();
  return norm.length > MAX_TEXT ? norm.slice(0, MAX_TEXT - 1).trimEnd() + "…" : norm;
}

export async function computeCommentQuiz(
  db: ReturnType<typeof createDb>,
  limit: number = 20,
): Promise<CommentQuizResponse> {
  const blocked = await blockedChannelsSql(db);
  // Oversample random videos that have enough qualifying top-level comments. The
  // per-video comment list is aggregated as JSON in a lateral so a round needs a
  // single row; we do the winner/decoy selection (and the MIN_RATIO gate) in JS.
  const rows = await db.execute<{
    video_id: string;
    channel_id: string;
    video_title: string | null;
    channel_title: string | null;
    thumbnail: string | null;
    comments: RawComment[];
  }>(sql`
    WITH cand AS (
      SELECT v.id AS video_id, v.channel_id
      FROM videos v
      WHERE v.channel_id <> ALL(${blocked})
        -- Forced channels skip the no-Shorts gate; enough comments to fill a round
        -- stays required — they ARE the options.
        AND (v.channel_id = ANY(${FORCED_CHANNELS_SQL}) OR COALESCE(v.is_short, false) = false)
        AND (
          SELECT count(*) FROM comments c
          WHERE c.video_id = v.id
            AND c.reply_level = 0
            AND c.like_count IS NOT NULL
            AND NULLIF(btrim(c.text), '') IS NOT NULL
        ) >= ${OPTIONS_PER_ROUND}
      ORDER BY (v.channel_id = ANY(${FORCED_CHANNELS_SQL})) DESC, random()
      LIMIT ${limit * 5}
    )
    SELECT
      cand.video_id,
      cand.channel_id,
      ch.title AS channel_title,
      vt.title AS video_title,
      th.storage_path AS thumbnail,
      cm.comments
    FROM cand
    JOIN channels ch ON ch.id = cand.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = cand.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    LEFT JOIN LATERAL (
      SELECT storage_path FROM thumbnails
      WHERE video_id = cand.video_id
      ORDER BY observation_n DESC, last_seen_at DESC LIMIT 1
    ) th ON true
    JOIN LATERAL (
      SELECT json_agg(x) AS comments FROM (
        SELECT id, author_name, text, like_count, is_hearted, author_is_creator
        FROM comments
        WHERE video_id = cand.video_id
          AND reply_level = 0
          AND like_count IS NOT NULL
          AND NULLIF(btrim(text), '') IS NOT NULL
        ORDER BY like_count DESC
        LIMIT 12
      ) x
    ) cm ON true
  `);

  const rounds: Array<CommentQuizRound & { channelId: string }> = [];
  for (const r of rows) {
    if (!r.thumbnail || !Array.isArray(r.comments)) continue;
    const forced = isForcedChannel(r.channel_id);

    // Dedupe identical comment bodies (reposts/copypasta) — keep the first (most
    // liked, since the list arrives sorted) and drop ties so options stay distinct.
    const seenText = new Set<string>();
    const pool = r.comments.filter((c) => {
      const key = cleanText(c.text).toLowerCase();
      if (key.length < 2 || seenText.has(key)) return false;
      seenText.add(key);
      return true;
    });
    if (pool.length < OPTIONS_PER_ROUND) continue;

    const winner = pool[0]!;
    if (winner.like_count < MIN_WINNER_LIKES && !forced) continue;

    // Decoys: the closest contenders that the winner still beats by ≥ MIN_RATIO.
    // Taking the highest eligible makes the round genuinely hard (four popular
    // comments) without ever being a toss-up. Forced channels skip the fairness
    // gates and just take the next contenders.
    const eligible = forced
      ? pool.slice(1)
      : pool.slice(1).filter((c) => winner.like_count >= MIN_RATIO * Math.max(c.like_count, 1));
    if (eligible.length < OPTIONS_PER_ROUND - 1) continue;
    const decoys = eligible.slice(0, OPTIONS_PER_ROUND - 1);

    const toOption = (c: RawComment, isCorrect: boolean): CommentQuizOption => ({
      id: c.id,
      author: c.author_name,
      text: cleanText(c.text),
      likes: c.like_count,
      isHearted: c.is_hearted === true,
      isCreator: c.author_is_creator === true,
      isCorrect,
    });

    rounds.push({
      videoId: r.video_id,
      channelId: r.channel_id,
      videoTitle: r.video_title,
      channelTitle: r.channel_title,
      thumbnail: r.thumbnail,
      options: shuffle([toOption(winner, true), ...decoys.map((c) => toOption(c, false))]),
    });
  }

  // Forced channels keep a reserved slice of the deal; the rest is random.
  return {
    rounds: mixWithForced(rounds, (r) => isForcedChannel(r.channelId), limit).map(
      ({ channelId: _c, ...r }) => r,
    ),
  };
}
