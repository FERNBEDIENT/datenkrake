import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";
import { STOPWORDS, FILLERS } from "@datenkrake/analysis";

export type TopWord = {
  word: string;
  count: number;
  videos: number;
  channels: number;
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number;
};

type TranscriptSegment = { start?: number; duration?: number; text?: string };

type WordMeta = {
  count: number;
  firstVideoId: string;
  firstTs: number;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  original: string;
  videos: Set<string>;
  channels: Set<string>;
};

const TOKEN_RE = /[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß\-']{2,}[A-Za-zÄÖÜäöüß]/g;

type Cache = { computedAt: number; topWords: TopWord[] };

let cache: Cache | null = null;
let inflight: Promise<Cache> | null = null;
const CACHE_MS = 15 * 60 * 1000;

export async function getCorpusLists(db: ReturnType<typeof createDb>): Promise<Cache> {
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
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    segments: TranscriptSegment[];
  }>(sql`
    SELECT t.video_id, v.channel_id, c.title AS channel_title, ct.title AS video_title, t.segments
    FROM transcripts t
    JOIN videos v ON v.id = t.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = t.video_id AND is_canonical = TRUE
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON TRUE
    WHERE t.no_transcript IS NOT TRUE
  `);

  const idx = new Map<string, WordMeta>();

  for (const r of rows) {
    const segs = (r.segments ?? []) as TranscriptSegment[];
    for (const seg of segs) {
      const text = seg.text ?? "";
      if (!text) continue;
      const tokens = text.match(TOKEN_RE);
      if (!tokens) continue;
      const start = Math.max(0, Math.floor(seg.start ?? 0));
      for (const tok of tokens) {
        const lo = tok.toLowerCase();
        if (lo.length < 4) continue;
        if (STOPWORDS.has(lo)) continue;
        if (FILLERS.has(lo)) continue;
        const existing = idx.get(lo);
        if (existing) {
          existing.count++;
          existing.videos.add(r.video_id);
          existing.channels.add(r.channel_id);
        } else {
          idx.set(lo, {
            count: 1,
            firstVideoId: r.video_id,
            firstTs: start,
            channelId: r.channel_id,
            channelTitle: r.channel_title,
            videoTitle: r.video_title,
            original: tok,
            videos: new Set([r.video_id]),
            channels: new Set([r.channel_id]),
          });
        }
      }
    }
  }

  const topOut: TopWord[] = [];
  for (const [, m] of idx) {
    if (m.count < 2) continue;
    topOut.push({
      word: m.original,
      count: m.count,
      videos: m.videos.size,
      channels: m.channels.size,
      video_id: m.firstVideoId,
      channel_id: m.channelId,
      channel_title: m.channelTitle,
      video_title: m.videoTitle,
      first_ts: m.firstTs,
    });
  }
  topOut.sort((a, b) => b.count - a.count || b.videos - a.videos || a.word.localeCompare(b.word));

  return {
    computedAt: Date.now(),
    topWords: topOut.slice(0, 500),
  };
}
