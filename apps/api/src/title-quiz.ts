import { createDb, sql } from "@datenkrake/db";

// "Welcher Titel gehört dazu?" — each round shows one thumbnail that carries NO
// text overlay (OCR found zero words, so the image can't spell out its own title)
// and four titles from the same channel: the real one plus three decoys. Decoys
// are picked by topical similarity (IDF-weighted keyword overlap with the real
// title), so a thumbnail of a Shelly relay gets other Shelly/relay titles as
// options instead of a free elimination round — but near-duplicates of the real
// title are excluded so exactly one answer stays defensible.
export type TitleQuizOption = {
  title: string;
  real: boolean;
};

export type TitleQuizRound = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  thumb: string; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  options: TitleQuizOption[]; // shuffled; exactly one has real=true
};

export type TitleQuiz = { rounds: TitleQuizRound[] };

const OPTIONS_PER_ROUND = 4;
// A channel needs enough other titles to draw topical decoys from.
const MIN_POOL = 8;

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

// Crude German/English stopwords — just enough that decoy scoring keys on words
// like "shelly"/"zigbee"/"matter", not on "der"/"mit"/"the".
const STOP = new Set([
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "und",
  "oder", "aber", "mit", "ohne", "für", "fuer", "von", "vom", "zum", "zur", "auf", "aus",
  "bei", "ist", "sind", "war", "wird", "werden", "kann", "noch", "nur", "auch", "wie", "was",
  "wer", "wenn", "dann", "doch", "mein", "meine", "dein", "deine", "euch", "ihr", "ihre",
  "nicht", "kein", "keine", "mehr", "alle", "alles", "ganz", "sehr", "neue", "neuer", "neues",
  "ich", "wir", "sie", "ihn", "ihm", "mich", "dich", "sich", "uns", "man", "mal", "schon",
  "jetzt", "hier", "heute", "habe", "haben", "hatte", "hab", "gibt", "geht", "macht", "beim",
  "nach", "über", "ueber", "unter", "gegen", "diese", "dieser", "dieses", "etwas", "wirklich",
  "the", "and", "for", "with", "this", "that", "you", "your", "how", "what", "why", "not",
  "new", "all", "but", "are", "was", "can", "now",
]);

function tokens(title: string): Set<string> {
  const out = new Set<string>();
  for (const raw of title.toLowerCase().split(/[^a-zäöüß0-9]+/i)) {
    if (raw.length < 3 || STOP.has(raw)) continue;
    out.add(raw);
  }
  return out;
}

export async function computeTitleQuiz(db: ReturnType<typeof createDb>, limit: number): Promise<TitleQuiz> {
  // Round candidates: random videos whose CURRENT thumbnail went through the OCR
  // pass and contained zero readable words. The thumbnail path prefers the exact
  // image the features describe (source_phash) and falls back to the latest seen.
  // Shorts and stream archives are excluded for visual comparability, mirroring
  // the view duel. Oversampled; the JS below drops rounds with a thin title pool.
  const cands = await db.execute<{
    id: string;
    channel_id: string;
    channel_title: string | null;
    published_at: string | null;
    title: string | null;
    storage_path: string | null;
  }>(sql`
    WITH cand AS (
      SELECT v.id, v.channel_id, v.published_at
      FROM videos v
      JOIN thumbnail_features tf ON tf.video_id = v.id
      WHERE (tf.data->>'textWords')::int = 0
        AND COALESCE(v.is_short, false) = false
        AND v.was_livestream = false
      ORDER BY random()
      LIMIT ${limit * 3}
    )
    SELECT
      cand.id, cand.channel_id, cand.published_at,
      c.title AS channel_title, ct.title, th.storage_path
    FROM cand
    JOIN channels c ON c.id = cand.channel_id
    JOIN thumbnail_features tf ON tf.video_id = cand.id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = cand.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    LEFT JOIN LATERAL (
      SELECT storage_path FROM thumbnails
      WHERE video_id = cand.id
      ORDER BY (phash = tf.source_phash) DESC NULLS LAST, last_seen_at DESC
      LIMIT 1
    ) th ON true
  `);

  const picked = cands.filter((c) => c.title && c.storage_path);
  if (picked.length === 0) return { rounds: [] };

  // Decoy pool: every canonical title in the picked videos' channels (one query
  // for all channels; a channel tops out around a thousand titles).
  const channelIds = [...new Set(picked.map((c) => c.channel_id))];
  const pool = await db.execute<{ video_id: string; channel_id: string; title: string }>(sql`
    SELECT v.id AS video_id, v.channel_id, ct.title
    FROM videos v
    JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    WHERE v.channel_id IN (${sql.join(channelIds.map((id) => sql`${id}`), sql`, `)})
  `);

  type PoolEntry = { videoId: string; title: string; toks: Set<string> };
  const poolByChannel = new Map<string, PoolEntry[]>();
  // Document frequency per channel: rare shared words (product names) should
  // outweigh channel-boilerplate words that appear in half the titles.
  const dfByChannel = new Map<string, Map<string, number>>();
  for (const r of pool) {
    const toks = tokens(r.title);
    let entries = poolByChannel.get(r.channel_id);
    if (!entries) {
      entries = [];
      poolByChannel.set(r.channel_id, entries);
      dfByChannel.set(r.channel_id, new Map());
    }
    entries.push({ videoId: r.video_id, title: r.title, toks });
    const df = dfByChannel.get(r.channel_id)!;
    for (const t of toks) df.set(t, (df.get(t) ?? 0) + 1);
  }

  const rounds: TitleQuizRound[] = [];
  for (const c of picked) {
    const entries = poolByChannel.get(c.channel_id) ?? [];
    const df = dfByChannel.get(c.channel_id) ?? new Map<string, number>();
    const realToks = tokens(c.title!);
    const realNorm = c.title!.trim().toLowerCase();

    // Score every other title in the channel by IDF-weighted overlap with the
    // real one. Skip near-duplicates (high Jaccard) — a decoy that fits the
    // thumbnail as well as the answer makes the round unfair, not hard.
    const scored: Array<{ entry: PoolEntry; score: number }> = [];
    const seenTitles = new Set([realNorm]);
    for (const e of entries) {
      if (e.videoId === c.id) continue;
      const norm = e.title.trim().toLowerCase();
      if (seenTitles.has(norm)) continue;
      let shared = 0;
      let score = 0;
      for (const t of e.toks) {
        if (!realToks.has(t)) continue;
        shared++;
        score += 1 / Math.log(2 + (df.get(t) ?? 1));
      }
      const union = realToks.size + e.toks.size - shared;
      if (union > 0 && shared / union > 0.6) continue; // near-duplicate of the answer
      seenTitles.add(norm);
      scored.push({ entry: e, score });
    }
    if (scored.length < MIN_POOL) continue;

    // Top decoys by topical score; ties (incl. the all-zero case on channels
    // without keyword overlap) are broken by the shuffle below.
    shuffle(scored);
    scored.sort((a, b) => b.score - a.score);
    const decoys = scored.slice(0, OPTIONS_PER_ROUND - 1);

    const options: TitleQuizOption[] = shuffle([
      { title: c.title!, real: true },
      ...decoys.map((d) => ({ title: d.entry.title, real: false })),
    ]);

    rounds.push({
      videoId: c.id,
      channelId: c.channel_id,
      channelTitle: c.channel_title,
      thumb: c.storage_path!,
      publishedAt: c.published_at,
      options,
    });
  }

  return { rounds: shuffle(rounds).slice(0, limit) };
}
