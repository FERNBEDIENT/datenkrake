import type { createDb } from "@datenkrake/db";
import { sql } from "@datenkrake/db";
import { STOPWORDS } from "@datenkrake/analysis";

export type AlliterationSource = "title" | "comment" | "transcript";

export type Alliteration = {
  source: AlliterationSource;
  phrase: string;
  letter: string; // shared onset, uppercased (e.g. "S")
  degree: number; // number of alliterating (content) words in the run
  span: number; // total tokens in the phrase incl. bridged stopwords
  video_id: string;
  channel_id: string;
  channel_title: string | null;
  video_title: string | null;
  first_ts: number | null; // transcript only — start of the run in seconds
  comment_id: string | null; // comment only
};

export type AlliterationLists = {
  computedAt: number;
  titles: Alliteration[];
  comments: Alliteration[];
  transcripts: Alliteration[];
};

// Words: letters incl. German umlauts, 2+ chars. Keeps surface form for display.
const TOKEN_RE = /[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß'\-]*/g;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;

type Tok = { surface: string; lower: string; onset: string; content: boolean; start: number | null };

/**
 * Onset = first letter, lowercased, umlauts folded to their base vowel and ß to s,
 * so "Über"/"und" share onset "u" and "ßeltsam"/"selten" share "s". A run of
 * consecutive content words sharing an onset is an alliteration.
 */
function onsetOf(lower: string): string {
  const c = lower[0] ?? "";
  switch (c) {
    case "ä":
      return "a";
    case "ö":
      return "o";
    case "ü":
      return "u";
    case "ß":
      return "s";
    default:
      return c;
  }
}

function toToken(surface: string, start: number | null): Tok {
  const lower = surface.toLowerCase();
  // Content word = carries the alliteration: 3+ letters and not a stopword.
  // Stopwords (and short words) are allowed to bridge a run but never anchor it.
  const content = lower.length >= 3 && !STOPWORDS.has(lower);
  return { surface, lower, onset: onsetOf(lower), content, start };
}

function tokensFromText(text: string): Tok[] {
  const cleaned = text.replace(URL_RE, " ");
  const matches = cleaned.match(TOKEN_RE);
  if (!matches) return [];
  return matches.map((m) => toToken(m, null));
}

function tokensFromSegments(segments: { text: string; start: number; duration: number }[]): Tok[] {
  const out: Tok[] = [];
  for (const seg of segments) {
    const matches = (seg.text ?? "").replace(URL_RE, " ").match(TOKEN_RE);
    if (!matches) continue;
    const step = (seg.duration ?? 0) / Math.max(matches.length, 1);
    for (let i = 0; i < matches.length; i++) {
      out.push(toToken(matches[i]!, seg.start + i * step));
    }
  }
  return out;
}

const MIN_DEGREE = 3; // at least 3 same-letter content words
const MAX_BRIDGE = 1; // at most one stopword may sit between two alliterating words

type Run = { phrase: string; letter: string; degree: number; span: number; start: number | null };

/** Find every maximal alliterative run in a token stream. */
function findRuns(tokens: Tok[]): Run[] {
  const runs: Run[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (!tokens[i]!.content) {
      i++;
      continue;
    }
    const onset = tokens[i]!.onset;
    const members = [i]; // indices of the alliterating content words
    let last = i; // index of the final content word in the run
    let gap = 0;
    let k = i + 1;
    while (k < tokens.length) {
      const t = tokens[k]!;
      if (t.content && t.onset === onset) {
        members.push(k);
        last = k;
        gap = 0;
        k++;
      } else if (!t.content && gap < MAX_BRIDGE) {
        gap++;
        k++;
      } else {
        break;
      }
    }
    if (members.length >= MIN_DEGREE) {
      const distinct = new Set(members.map((m) => tokens[m]!.lower)).size;
      // Reject pure repetition / chants ("mama mama mama") — want real word play.
      if (distinct >= 2) {
        const phrase = tokens
          .slice(i, last + 1)
          .map((t) => t.surface)
          .join(" ");
        runs.push({
          phrase,
          letter: onset.toUpperCase(),
          degree: members.length,
          span: last - i + 1,
          start: tokens[i]!.start,
        });
      }
    }
    i = last + 1; // continue after the run (do not re-scan its words)
  }
  return runs;
}

function rank(list: Alliteration[], limit: number): Alliteration[] {
  // Dedup identical phrases (case-insensitive), keep the strongest occurrence.
  const seen = new Map<string, Alliteration>();
  for (const a of list) {
    const key = a.phrase.toLowerCase();
    const prev = seen.get(key);
    if (!prev || a.degree > prev.degree) seen.set(key, a);
  }
  return [...seen.values()]
    .sort((a, b) => b.degree - a.degree || b.phrase.length - a.phrase.length || a.phrase.localeCompare(b.phrase))
    .slice(0, limit);
}

type Cache = AlliterationLists;
let cache: Cache | null = null;
let inflight: Promise<Cache> | null = null;
const CACHE_MS = 15 * 60 * 1000;
const PER_SOURCE = 500;

export async function getAlliterations(db: ReturnType<typeof createDb>): Promise<Cache> {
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
  // --- Titles (canonical only, one row per video) ---
  const titleRows = await db.execute<{
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    title: string;
  }>(sql`
    SELECT vt.video_id, v.channel_id, c.title AS channel_title, vt.title
    FROM video_titles vt
    JOIN videos v ON v.id = vt.video_id
    JOIN channels c ON c.id = v.channel_id
    WHERE vt.is_canonical = TRUE
  `);

  const titles: Alliteration[] = [];
  for (const r of titleRows) {
    for (const run of findRuns(tokensFromText(r.title))) {
      titles.push({
        source: "title",
        phrase: run.phrase,
        letter: run.letter,
        degree: run.degree,
        span: run.span,
        video_id: r.video_id,
        channel_id: r.channel_id,
        channel_title: r.channel_title,
        video_title: r.title,
        first_ts: null,
        comment_id: null,
      });
    }
  }

  // --- Comments ---
  const commentRows = await db.execute<{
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

  const comments: Alliteration[] = [];
  for (const r of commentRows) {
    if (!r.text) continue;
    for (const run of findRuns(tokensFromText(r.text))) {
      comments.push({
        source: "comment",
        phrase: run.phrase,
        letter: run.letter,
        degree: run.degree,
        span: run.span,
        video_id: r.video_id,
        channel_id: r.channel_id,
        channel_title: r.channel_title,
        video_title: r.video_title,
        first_ts: null,
        comment_id: r.comment_id,
      });
    }
  }

  // --- Transcripts (timestamped) ---
  const transcriptRows = await db.execute<{
    video_id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    segments: { text: string; start: number; duration: number }[];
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
    WHERE t.no_transcript = FALSE
  `);

  const transcripts: Alliteration[] = [];
  for (const r of transcriptRows) {
    const segs = Array.isArray(r.segments) ? r.segments : [];
    for (const run of findRuns(tokensFromSegments(segs))) {
      transcripts.push({
        source: "transcript",
        phrase: run.phrase,
        letter: run.letter,
        degree: run.degree,
        span: run.span,
        video_id: r.video_id,
        channel_id: r.channel_id,
        channel_title: r.channel_title,
        video_title: r.video_title,
        first_ts: run.start != null ? Math.floor(run.start) : null,
        comment_id: null,
      });
    }
  }

  return {
    computedAt: Date.now(),
    titles: rank(titles, PER_SOURCE),
    comments: rank(comments, PER_SOURCE),
    transcripts: rank(transcripts, PER_SOURCE),
  };
}
