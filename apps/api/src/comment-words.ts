import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";
import { STOPWORDS, FILLERS } from "@datenkrake/analysis";

export type LongCommentWord = {
  word: string;
  len: number;
  count: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  comment_id: string;
  sample: string;
};

type WordMeta = {
  count: number;
  original: string;
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  commentId: string;
  sample: string;
  videos: Set<string>;
};

// Letters only (incl. German umlauts), 4+ chars. Excludes URLs, @mentions, numbers, emoji.
const TOKEN_RE = /[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß\-']{2,}[A-Za-zÄÖÜäöüß]/g;

// Strip URLs first so pasted link slugs (e.g. amazon "M-Smart-APP-Control-RGBW-...")
// don't get tokenized into giant fake "words".
const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;

// Reject elongated spam ("hahahahaha", "ahhhhhhhh", "loooool") that would otherwise
// dominate a length ranking: a real long word has a decent variety of letters.
function looksLikeSpam(lo: string): boolean {
  const distinct = new Set(lo).size;
  if (distinct <= 3) return true;
  // a single character repeated for more than half the word
  const counts = new Map<string, number>();
  for (const ch of lo) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const maxRun = Math.max(...counts.values());
  return maxRun > lo.length * 0.5;
}

type Cache = { computedAt: number; words: LongCommentWord[] };

let cache: Cache | null = null;
let inflight: Promise<Cache> | null = null;
const CACHE_MS = 15 * 60 * 1000;

export async function getLongestCommentWords(db: ReturnType<typeof createDb>): Promise<Cache> {
  if (cache && Date.now() - cache.computedAt < CACHE_MS) return cache;
  if (inflight) return inflight;
  inflight = compute(db)
    .then((c) => {
      cache = c;
      return c;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

async function compute(db: ReturnType<typeof createDb>): Promise<Cache> {
  const rows = await db.execute<{
    comment_id: string;
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    text: string | null;
  }>(sql`
    SELECT co.id AS comment_id, co.video_id, v.channel_id, c.title AS channel_title, ct.title AS video_title, co.text
    FROM comments co
    JOIN videos v ON v.id = co.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = co.video_id AND is_canonical = TRUE
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON TRUE
    WHERE co.text IS NOT NULL
  `);

  const idx = new Map<string, WordMeta>();

  for (const r of rows) {
    const text = r.text ?? "";
    if (!text) continue;
    const tokens = text.replace(URL_RE, " ").match(TOKEN_RE);
    if (!tokens) continue;
    for (const tok of tokens) {
      const lo = tok.toLowerCase();
      if (lo.length < 12) continue; // long words only (matches transcript longest-words threshold)
      // Reject URL-slug leftovers / kebab-case ("blue-print-to-work-with-..."): a real
      // (compound) word has at most one hyphen; multi-hyphen tokens are pasted slugs.
      if ((lo.match(/-/g)?.length ?? 0) >= 2) continue;
      if (STOPWORDS.has(lo) || FILLERS.has(lo)) continue;
      if (looksLikeSpam(lo)) continue;
      const existing = idx.get(lo);
      if (existing) {
        existing.count++;
        existing.videos.add(r.video_id);
      } else {
        idx.set(lo, {
          count: 1,
          original: tok,
          videoId: r.video_id,
          channelId: r.channel_id,
          channelTitle: r.channel_title,
          videoTitle: r.video_title,
          commentId: r.comment_id,
          sample: text.slice(0, 200),
          videos: new Set([r.video_id]),
        });
      }
    }
  }

  const out: LongCommentWord[] = [];
  for (const [lo, m] of idx) {
    out.push({
      word: m.original,
      len: lo.length,
      count: m.count,
      video_id: m.videoId,
      channel_id: m.channelId,
      channel_title: m.channelTitle,
      video_title: m.videoTitle,
      comment_id: m.commentId,
      sample: m.sample,
    });
  }
  out.sort((a, b) => b.len - a.len || b.count - a.count || a.word.localeCompare(b.word));

  return { computedAt: Date.now(), words: out.slice(0, 500) };
}
