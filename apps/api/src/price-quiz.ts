import { sql, type createDb } from "@datenkrake/db";
import { blockedChannelsSql } from "./game-channels.js";

// "Preis-Alarm": guess the euro price of a smart-home product. The pool is every
// product the LLM extracted with an explicitly stated price (products[].priceEur),
// so the answer is a real number a creator actually named — never our estimate.

export type PriceQuizRound = {
  // Stable per-round id (video + product) for client-side recency dealing — a
  // single video can contribute several priced products, so videoId isn't unique.
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  name: string;
  brand: string;
  category: string;
  priceEur: number;
};

export type PriceQuizResponse = {
  rounds: PriceQuizRound[];
};

// Sane bounds: below ~4 € the "price" is usually a misparse (a model number, a
// percentage), above 5000 € it's a car/PV-inverter outlier that makes the slider
// useless. Keep the game in the range where price intuition is actually testable.
const MIN_EUR = 4;
const MAX_EUR = 5000;

export async function computePriceQuiz(
  db: ReturnType<typeof createDb>,
  limit: number = 20,
): Promise<PriceQuizResponse> {
  const blocked = await blockedChannelsSql(db);
  // One row per priced product, with the video it came from for visual context.
  // priceEur is a free-text string in the JSON; the regex keeps only clean numerics
  // ("39.99", "129") before the cast so a stray "ca. 40€" can't blow up the query.
  const rows = await db.execute<{
    video_id: string;
    video_title: string | null;
    thumbnail_path: string | null;
    channel_title: string | null;
    name: string;
    brand: string;
    category: string;
    price: string;
  }>(sql`
    SELECT
      a.video_id,
      (SELECT title FROM video_titles WHERE video_id = a.video_id AND is_canonical = true
       ORDER BY last_seen_at DESC LIMIT 1) AS video_title,
      (SELECT storage_path FROM thumbnails WHERE video_id = a.video_id
       ORDER BY last_seen_at DESC LIMIT 1) AS thumbnail_path,
      c.title AS channel_title,
      trim(p->>'name') AS name,
      trim(p->>'brand') AS brand,
      COALESCE(p->>'category', 'other') AS category,
      (p->>'priceEur') AS price
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN channels c ON c.id = v.channel_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
    WHERE v.channel_id <> ALL(${blocked})
      AND (p->>'priceEur') ~ '^[0-9]+(\\.[0-9]+)?$'
      AND (p->>'priceEur')::numeric BETWEEN ${MIN_EUR} AND ${MAX_EUR}
      AND NULLIF(trim(p->>'name'), '') IS NOT NULL
      AND NULLIF(trim(p->>'brand'), '') IS NOT NULL
    ORDER BY random()
    LIMIT ${limit * 30}
  `);

  // Dedupe by brand+product so the same gadget can't show up twice in a session;
  // the first occurrence (random row order) keeps whichever priced mention won.
  const seen = new Set<string>();
  const rounds: PriceQuizRound[] = [];
  for (const r of rows) {
    const key = `${r.brand.toLowerCase()}::${r.name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rounds.push({
      id: `${r.video_id}::${r.name}`,
      videoId: r.video_id,
      videoTitle: r.video_title,
      channelTitle: r.channel_title,
      thumbnail: r.thumbnail_path,
      name: r.name,
      brand: r.brand,
      category: r.category,
      priceEur: Number(r.price),
    });
    if (rounds.length >= limit) break;
  }

  return { rounds };
}
