import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";

// "Google Trends" over everything we collect: for a set of user-supplied keywords,
// how many videos per month (and per channel) carry the word — spoken in the
// transcript, in any title version, in the description, or in the comments under
// the video. Comments are bucketed by the video they sit under (their own
// timestamps are only fuzzy "vor 2 Jahren" strings). The share denominator is
// per-source: e.g. only videos whose comments were actually fetched count for the
// comments source, so coverage gaps don't read as trend dips.
//
// Each keyword costs a few sequential scans (transcript segments + comment texts
// are the heavy ones), so results are cached per keyword by the caller — comparing
// new combinations of already-seen keywords costs nothing.

export type TrendSource = "any" | "transcript" | "title" | "description" | "comments";

export type KeywordTrendRow = {
  month: string;
  channelId: string;
  source: TrendSource;
  videos: number;
  mentions: number;
};

export type KeywordTrendSeries = {
  keyword: string;
  totals: Record<TrendSource, { videos: number; mentions: number }>;
  debut: { month: string; videoId: string; title: string | null; channelId: string } | null;
  rows: KeywordTrendRow[];
  topVideos: Array<{ videoId: string; title: string | null; channelId: string; month: string; mentions: number }>;
};

export type KeywordTrendsBaselineRow = {
  month: string;
  channelId: string;
  videos: number;
  videosTranscript: number;
  videosDescription: number;
  videosComments: number;
};

export type KeywordTrendsBaseline = {
  months: string[];
  channels: Array<{ id: string; title: string | null }>;
  rows: KeywordTrendsBaselineRow[];
};

export type KeywordTrendsResult = {
  status: "ok";
  months: string[];
  channels: Array<{ id: string; title: string | null }>;
  baselineRows: KeywordTrendsBaselineRow[];
  series: KeywordTrendSeries[];
};

const MAX_KEYWORDS = 6;
const MIN_LEN = 2;
const MAX_LEN = 40;

/** Normalize the comma-separated ?q= into distinct lowercase keywords. */
export function parseKeywords(raw: string): string[] {
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const kw = part.trim().replace(/\s+/g, " ").toLowerCase();
    if (kw.length < MIN_LEN || kw.length > MAX_LEN) continue;
    if (!out.includes(kw)) out.push(kw);
    if (out.length >= MAX_KEYWORDS) break;
  }
  return out;
}

// Whole-word, case-insensitive regex for the keyword. Word boundaries (\m/\M) only
// attach where the keyword actually starts/ends with a word character — otherwise
// the regex could never match. Whole-word keeps short terms usable ("KI" must not
// match "Kind"); hyphenated compounds like "Zigbee-Stick" still match because the
// hyphen is itself a boundary.
function wordRegex(keyword: string): string {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`);
  const pre = /^[\p{L}\p{N}]/u.test(keyword) ? "\\m" : "";
  const post = /[\p{L}\p{N}]$/u.test(keyword) ? "\\M" : "";
  return `${pre}${escaped}${post}`;
}

function monthRange(min: string, max: string): string[] {
  const out: string[] = [];
  let [y, m] = min.split("-").map(Number) as [number, number];
  const [ey, em] = max.split("-").map(Number) as [number, number];
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** Per-source denominators: videos per month × channel, and how many of those
 * have a usable transcript / any description / fetched comments. (Every video
 * has a title, so the title denominator is the plain video count.) */
export async function computeKeywordTrendsBaseline(
  db: ReturnType<typeof createDb>,
): Promise<KeywordTrendsBaseline> {
  const rows = await db.execute<{
    month: string;
    channel_id: string;
    videos: number;
    videos_transcript: number;
    videos_description: number;
    videos_comments: number;
  }>(sql`
    SELECT
      to_char(v.published_at AT TIME ZONE 'Europe/Berlin', 'YYYY-MM') AS month,
      v.channel_id,
      count(*)::int AS videos,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM transcripts t WHERE t.video_id = v.id AND t.no_transcript = FALSE
      ))::int AS videos_transcript,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM video_descriptions d WHERE d.video_id = v.id
      ))::int AS videos_description,
      count(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM comments_meta cm WHERE cm.video_id = v.id AND cm.total_fetched > 0
      ))::int AS videos_comments
    FROM videos v
    WHERE v.published_at IS NOT NULL
    GROUP BY 1, 2
    ORDER BY 1
  `);
  const channels = await db.execute<{ id: string; title: string | null }>(sql`
    SELECT id, title FROM channels ORDER BY title NULLS LAST
  `);
  const months =
    rows.length > 0 ? monthRange(rows[0]!.month, rows[rows.length - 1]!.month) : [];
  return {
    months,
    channels: channels.map((c) => ({ id: c.id, title: c.title })),
    rows: rows.map((r) => ({
      month: r.month,
      channelId: r.channel_id,
      videos: Number(r.videos),
      videosTranscript: Number(r.videos_transcript),
      videosDescription: Number(r.videos_description),
      videosComments: Number(r.videos_comments),
    })),
  };
}

type HitRow = { video_id: string; channel_id: string; month: string; published_at: string | Date; mentions: number };

const PER_SOURCE: Array<Exclude<TrendSource, "any">> = ["transcript", "title", "description", "comments"];

/** One keyword: per-video hits in every source, aggregated to month × channel × source. */
export async function computeKeywordTrend(
  db: ReturnType<typeof createDb>,
  keyword: string,
): Promise<KeywordTrendSeries> {
  const rx = wordRegex(keyword);

  // Shared tail: attach publish month + channel and drop undated videos.
  const meta = (hits: ReturnType<typeof sql>) => sql`
    SELECT
      h.video_id, h.mentions, v.channel_id,
      to_char(v.published_at AT TIME ZONE 'Europe/Berlin', 'YYYY-MM') AS month,
      v.published_at
    FROM (${hits}) h
    JOIN videos v ON v.id = h.video_id
    WHERE v.published_at IS NOT NULL
    ORDER BY v.published_at
  `;

  const [transcript, title, description, commentRows] = await Promise.all([
    // Spoken: number of transcript segments containing the word.
    db.execute<HitRow>(meta(sql`
      SELECT t.video_id, count(*)::int AS mentions
      FROM transcripts t
      CROSS JOIN LATERAL jsonb_array_elements(t.segments) seg
      WHERE t.no_transcript = FALSE AND seg->>'text' ~* ${rx}
      GROUP BY t.video_id
    `)),
    // Titles: every observed version counts (A/B variants included), video counted once.
    db.execute<HitRow>(meta(sql`
      SELECT vt.video_id, count(DISTINCT vt.title)::int AS mentions
      FROM video_titles vt
      WHERE vt.title ~* ${rx}
      GROUP BY vt.video_id
    `)),
    // Descriptions: presence only — versions of the same description would double-count.
    db.execute<HitRow>(meta(sql`
      SELECT vd.video_id, 1 AS mentions
      FROM video_descriptions vd
      WHERE vd.description ~* ${rx}
      GROUP BY vd.video_id
    `)),
    // Comments: number of matching comments under the video.
    db.execute<HitRow>(meta(sql`
      SELECT co.video_id, count(*)::int AS mentions
      FROM comments co
      WHERE co.text ~* ${rx}
      GROUP BY co.video_id
    `)),
  ]);

  // Merge to one record per video with per-source mention counts.
  type PerVideo = {
    channelId: string;
    month: string;
    publishedAtMs: number;
    bySource: Partial<Record<Exclude<TrendSource, "any">, number>>;
  };
  const perVideo = new Map<string, PerVideo>();
  const ingest = (rows: HitRow[], source: Exclude<TrendSource, "any">) => {
    for (const r of rows) {
      let v = perVideo.get(r.video_id);
      if (!v) {
        v = {
          channelId: r.channel_id,
          month: r.month,
          publishedAtMs: new Date(r.published_at).getTime(),
          bySource: {},
        };
        perVideo.set(r.video_id, v);
      }
      v.bySource[source] = Number(r.mentions);
    }
  };
  ingest(transcript, "transcript");
  ingest(title, "title");
  ingest(description, "description");
  ingest(commentRows, "comments");

  // Aggregate month × channel × source (+ combined "any").
  const cells = new Map<string, KeywordTrendRow>();
  const bump = (month: string, channelId: string, source: TrendSource, mentions: number) => {
    const key = `${month}|${channelId}|${source}`;
    const cell = cells.get(key);
    if (cell) {
      cell.videos += 1;
      cell.mentions += mentions;
    } else {
      cells.set(key, { month, channelId, source, videos: 1, mentions });
    }
  };

  const totals: KeywordTrendSeries["totals"] = {
    any: { videos: 0, mentions: 0 },
    transcript: { videos: 0, mentions: 0 },
    title: { videos: 0, mentions: 0 },
    description: { videos: 0, mentions: 0 },
    comments: { videos: 0, mentions: 0 },
  };

  let debutId: string | null = null;
  let debutAtMs = Infinity;
  const ranked: Array<{ videoId: string; channelId: string; month: string; mentions: number }> = [];

  for (const [videoId, v] of perVideo) {
    let sum = 0;
    for (const source of PER_SOURCE) {
      const m = v.bySource[source];
      if (m == null) continue;
      sum += m;
      totals[source].videos += 1;
      totals[source].mentions += m;
      bump(v.month, v.channelId, source, m);
    }
    totals.any.videos += 1;
    totals.any.mentions += sum;
    bump(v.month, v.channelId, "any", sum);
    if (v.publishedAtMs < debutAtMs) {
      debutId = videoId;
      debutAtMs = v.publishedAtMs;
    }
    ranked.push({ videoId, channelId: v.channelId, month: v.month, mentions: sum });
  }
  ranked.sort((a, b) => b.mentions - a.mentions);
  const top = ranked.slice(0, 5);

  // Canonical titles for the handful of videos we surface by name.
  const nameIds = [...new Set([...(debutId ? [debutId] : []), ...top.map((t) => t.videoId)])];
  const titleMap = new Map<string, string | null>();
  if (nameIds.length > 0) {
    const titleRows = await db.execute<{ video_id: string; title: string | null }>(sql`
      SELECT DISTINCT ON (video_id) video_id, title
      FROM video_titles
      WHERE is_canonical = TRUE AND video_id IN (${sql.join(nameIds.map((id) => sql`${id}`), sql`, `)})
      ORDER BY video_id, last_seen_at DESC
    `);
    for (const r of titleRows) titleMap.set(r.video_id, r.title);
  }

  const debutVideo = debutId ? perVideo.get(debutId)! : null;
  return {
    keyword,
    totals,
    debut:
      debutId && debutVideo
        ? {
            month: debutVideo.month,
            videoId: debutId,
            title: titleMap.get(debutId) ?? null,
            channelId: debutVideo.channelId,
          }
        : null,
    rows: [...cells.values()],
    topVideos: top.map((t) => ({
      videoId: t.videoId,
      title: titleMap.get(t.videoId) ?? null,
      channelId: t.channelId,
      month: t.month,
      mentions: t.mentions,
    })),
  };
}

/** Full payload for ?q=a,b,c — baseline plus one cached series per keyword. */
export async function computeKeywordTrends(
  db: ReturnType<typeof createDb>,
  keywords: string[],
  cached: <T>(key: string, compute: () => Promise<T>) => Promise<T>,
): Promise<KeywordTrendsResult> {
  // "v2" cache keys: the payload shape changed when sources beyond transcripts
  // were added; stale v1 entries must not be served for the remainder of their TTL.
  const [baseline, ...series] = await Promise.all([
    cached("keyword-trends-v2:baseline", () => computeKeywordTrendsBaseline(db)),
    ...keywords.map((kw) => cached(`keyword-trend-v2:${kw}`, () => computeKeywordTrend(db, kw))),
  ]);
  return {
    status: "ok",
    months: baseline.months,
    channels: baseline.channels,
    baselineRows: baseline.rows,
    series,
  };
}
