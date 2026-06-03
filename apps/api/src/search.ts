import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";

export type CommentHit = {
  id: string;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  author_name: string | null;
  author_channel_id: string | null;
  reply_level: number;
  text: string | null;
  like_count: number | null;
  is_hearted: boolean | null;
  published_time_text: string | null;
  author_match: boolean;
};

export type TranscriptHit = {
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  lang: string | null;
  text: string;
  start_s: number;
};

export type Scope = "all" | "comments" | "users" | "transcripts";

export type SearchResult = {
  query: string;
  scope: Scope;
  comments: CommentHit[];
  transcripts: TranscriptHit[];
  truncated: { comments: boolean; transcripts: boolean };
};

// Build a case-insensitive "contains" pattern, escaping the LIKE metacharacters
// so a user typing %, _ or \ searches for those literal characters.
function likePattern(q: string): string {
  const escaped = q.replace(/[\\%_]/g, (c) => `\\${c}`);
  return `%${escaped}%`;
}

export async function search(
  db: ReturnType<typeof createDb>,
  rawQuery: string,
  scope: Scope,
  limit: number,
): Promise<SearchResult> {
  const q = rawQuery.trim();
  const empty: SearchResult = {
    query: q,
    scope,
    comments: [],
    transcripts: [],
    truncated: { comments: false, transcripts: false },
  };
  if (q.length < 2) return empty;

  const pattern = likePattern(q);
  const fetchN = limit + 1; // fetch one extra to detect truncation

  const wantComments = scope === "all" || scope === "comments" || scope === "users";
  const wantTranscripts = scope === "all" || scope === "transcripts";

  let comments: CommentHit[] = [];
  if (wantComments) {
    // For "users" scope match author names only; otherwise match text or author.
    const where =
      scope === "users"
        ? sql`co.author_name ILIKE ${pattern}`
        : sql`(co.text ILIKE ${pattern} OR co.author_name ILIKE ${pattern})`;
    comments = await db.execute<CommentHit>(sql`
      SELECT
        co.id, co.video_id, v.channel_id, c.title AS channel_title,
        ct.title AS video_title,
        co.author_name, co.author_channel_id, co.reply_level,
        co.text, co.like_count, co.is_hearted, co.published_time_text,
        (co.author_name ILIKE ${pattern}) AS author_match
      FROM comments co
      JOIN videos v ON v.id = co.video_id
      JOIN channels c ON c.id = v.channel_id
      LEFT JOIN LATERAL (
        SELECT title FROM video_titles
        WHERE video_id = co.video_id AND is_canonical = TRUE
        ORDER BY last_seen_at DESC LIMIT 1
      ) ct ON TRUE
      WHERE ${where}
      ORDER BY co.like_count DESC NULLS LAST, co.first_seen_at DESC
      LIMIT ${fetchN}
    `);
  }

  let transcripts: TranscriptHit[] = [];
  if (wantTranscripts) {
    transcripts = await db.execute<TranscriptHit>(sql`
      SELECT
        t.video_id, v.channel_id, c.title AS channel_title, ct.title AS video_title,
        t.lang,
        seg->>'text' AS text,
        FLOOR((seg->>'start')::float)::int AS start_s
      FROM transcripts t
      JOIN videos v ON v.id = t.video_id
      JOIN channels c ON c.id = v.channel_id
      LEFT JOIN LATERAL (
        SELECT title FROM video_titles
        WHERE video_id = t.video_id AND is_canonical = TRUE
        ORDER BY last_seen_at DESC LIMIT 1
      ) ct ON TRUE,
      jsonb_array_elements(t.segments) seg
      WHERE t.no_transcript = FALSE AND seg->>'text' ILIKE ${pattern}
      ORDER BY t.video_id, start_s
      LIMIT ${fetchN}
    `);
  }

  const commentsTruncated = comments.length > limit;
  const transcriptsTruncated = transcripts.length > limit;

  return {
    query: q,
    scope,
    comments: comments.slice(0, limit).map((r) => ({
      ...r,
      reply_level: Number(r.reply_level),
      author_match: Boolean(r.author_match),
    })),
    transcripts: transcripts.slice(0, limit).map((r) => ({ ...r, start_s: Number(r.start_s) })),
    truncated: { comments: commentsTruncated, transcripts: transcriptsTruncated },
  };
}
