import { sql, type createDb } from "@datenkrake/db";
import { blockedChannelsSql } from "./game-channels.js";

// "Hype-Friedhof" — Gibt's das schon? Each round names a real smart-home product
// the LLM extracted and asks where in its lifecycle the video placed it: a mere
// rumour, a concept/study, an announcement, actually on sale, or already dead.
//
// The answer is the LLM's `products[].status` (a fixed lifecycle enum), so it's a
// reading of what the creator actually said — never our guess. Most products are
// "available", which would make a naive draw a one-button game, so we round-robin
// across the five lifecycle stages when dealing: the rare vaporware/graveyard
// cases get top billing and every hand is a real mix. Mirrors the price-quiz draw
// (never cached — the random, balanced sample IS the game).

// The five lifecycle stages, ordered birth → grave. "preorder" folds into
// "announced" (announced + buyable, but the gadget isn't really out yet). The raw
// enum also has "unknown", which we drop — there's nothing to guess.
export type StatusKey = "rumor" | "concept" | "announced" | "available" | "discontinued";

export const STATUS_ORDER: StatusKey[] = ["rumor", "concept", "announced", "available", "discontinued"];

// Raw enum (packages/analysis/src/llm.ts) → our 5-stage lifecycle.
const RAW_TO_STAGE: Record<string, StatusKey> = {
  rumor: "rumor",
  concept: "concept",
  announced: "announced",
  preorder: "announced",
  available: "available",
  discontinued: "discontinued",
};

export type StatusQuizRound = {
  // Stable per-round id (video + product): one video can contribute several
  // products, so videoId alone isn't unique. Doubles as the client recency key.
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  name: string;
  brand: string;
  category: string;
  // The LLM's justification for the status — shown on reveal as the "Beleg", never
  // before the guess (it would give the answer away).
  context: string;
  status: StatusKey;
};

export type StatusQuizResponse = {
  rounds: StatusQuizRound[];
};

type RawRow = {
  video_id: string;
  video_title: string | null;
  channel_title: string | null;
  thumbnail: string | null;
  published_at: string | null;
  name: string;
  brand: string;
  category: string;
  context: string | null;
  status: string;
};

export async function computeStatusQuiz(
  db: ReturnType<typeof createDb>,
  limit: number = 24,
): Promise<StatusQuizResponse> {
  const blocked = await blockedChannelsSql(db);
  // One row per product that carries a usable lifecycle status, with the video it
  // came from for visual context. Oversample heavily (random order) so the JS
  // balancing below has plenty to draw a varied hand from.
  const rows = await db.execute<RawRow>(sql`
    SELECT
      a.video_id,
      (SELECT title FROM video_titles WHERE video_id = a.video_id AND is_canonical = true
       ORDER BY last_seen_at DESC LIMIT 1) AS video_title,
      c.title AS channel_title,
      (SELECT storage_path FROM thumbnails WHERE video_id = a.video_id
       ORDER BY observation_n DESC, last_seen_at DESC LIMIT 1) AS thumbnail,
      v.published_at,
      trim(p->>'name') AS name,
      trim(p->>'brand') AS brand,
      COALESCE(p->>'category', 'other') AS category,
      trim(COALESCE(p->>'context', '')) AS context,
      (p->>'status') AS status
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN channels c ON c.id = v.channel_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
    WHERE v.channel_id <> ALL(${blocked})
      AND (p->>'status') IN ('rumor', 'concept', 'announced', 'preorder', 'available', 'discontinued')
      AND NULLIF(trim(p->>'name'), '') IS NOT NULL
      AND NULLIF(trim(p->>'brand'), '') IS NOT NULL
    ORDER BY random()
    LIMIT ${limit * 30}
  `);

  // Bucket by mapped lifecycle stage, deduping by brand+product across the whole
  // draw so the same gadget can't surface twice (the first random occurrence wins).
  const seen = new Set<string>();
  const buckets = new Map<StatusKey, StatusQuizRound[]>();
  for (const key of STATUS_ORDER) buckets.set(key, []);

  for (const r of rows) {
    const status = RAW_TO_STAGE[r.status];
    if (!status) continue;
    const key = `${r.brand.toLowerCase()}::${r.name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    buckets.get(status)!.push({
      id: `${r.video_id}::${r.name}`,
      videoId: r.video_id,
      videoTitle: r.video_title,
      channelTitle: r.channel_title,
      thumbnail: r.thumbnail,
      publishedAt: r.published_at,
      name: r.name,
      brand: r.brand,
      category: r.category,
      context: r.context ?? "",
      status,
    });
  }

  // Round-robin across the stages so a hand is a genuine spread — the abundant
  // "available" entries can't crowd out the rare rumour/concept/discontinued ones,
  // which are the interesting calls. Each bucket is already in random order.
  const rounds: StatusQuizRound[] = [];
  for (let i = 0; rounds.length < limit; i++) {
    let drewAny = false;
    for (const key of STATUS_ORDER) {
      const b = buckets.get(key)!;
      if (i < b.length) {
        rounds.push(b[i]!);
        drewAny = true;
        if (rounds.length >= limit) break;
      }
    }
    if (!drewAny) break; // every bucket exhausted
  }

  return { rounds };
}
