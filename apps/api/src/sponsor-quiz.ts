import { sql, type createDb } from "@datenkrake/db";
import { validateSponsor } from "./sponsors-config.js";

export type SponsorQuizRound = {
  videoId: string;
  videoTitle: string | null;
  thumbnail: string | null;
  channelTitle: string | null;
  sponsors: Array<{
    name: string;
    isCorrect: boolean;
  }>;
};

export type SponsorQuizResponse = {
  rounds: SponsorQuizRound[];
};

export async function computeSponsorQuiz(
  db: ReturnType<typeof createDb>,
  limit: number = 20,
): Promise<SponsorQuizResponse> {
  // Find videos with sponsors mentioned in their ad segments.
  // For each video, extract all sponsors and use them to create quiz options.
  const rows = await db.execute<{
    video_id: string;
    video_title: string | null;
    thumbnail_path: string | null;
    channel_title: string | null;
    sponsor: string;
    position: number;
  }>(sql`
    SELECT
      a.video_id,
      (SELECT title FROM video_titles WHERE video_id = a.video_id AND is_canonical = true
       ORDER BY last_seen_at DESC LIMIT 1) AS video_title,
      (SELECT storage_path FROM thumbnails WHERE video_id = a.video_id
       ORDER BY last_seen_at DESC LIMIT 1) AS thumbnail_path,
      c.title AS channel_title,
      LOWER(NULLIF(trim(s->>'sponsor'), '')) AS sponsor,
      ROW_NUMBER() OVER (PARTITION BY a.video_id ORDER BY (s->>'approxSeconds')::numeric) AS position
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN channels c ON c.id = v.channel_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
      AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
    ORDER BY random()
    LIMIT ${limit * 20}
  `);

  if (rows.length === 0) {
    return { rounds: [] };
  }

  // Group by video and construct quiz rounds
  type VideoSponsors = {
    videoTitle: string | null;
    thumbnail: string | null;
    channelTitle: string | null;
    sponsors: Array<{ name: string; position: number }>;
  };
  const byVideo = new Map<string, VideoSponsors>();

  for (const r of rows) {
    let acc = byVideo.get(r.video_id);
    if (!acc) {
      acc = {
        videoTitle: r.video_title,
        thumbnail: r.thumbnail_path,
        channelTitle: r.channel_title,
        sponsors: [],
      };
      byVideo.set(r.video_id, acc);
    }
    acc.sponsors.push({
      name: r.sponsor,
      position: Number(r.position),
    });
  }

  // Validate all sponsors against whitelist
  const validSponsors = Array.from(new Set(
    Array.from(byVideo.values())
      .flatMap(d => d.sponsors.map(s => s.name))
      .map(name => validateSponsor(name))
      .filter((s) => s !== null)
  ));

  // If we don't have enough valid sponsors, return empty
  if (validSponsors.length < 2) {
    return { rounds: [] };
  }

  const rounds: SponsorQuizRound[] = [];
  for (const [videoId, data] of byVideo) {
    // Sort sponsors by position (appearance order in video)
    const sorted = [...data.sponsors]
      .map(s => ({ ...s, validated: validateSponsor(s.name) }))
      .filter(s => s.validated !== null)
      .sort((a, b) => a.position - b.position);

    if (sorted.length === 0) continue;

    const correctSponsor = sorted[0]!.validated!;

    // Pick up to 3 decoys from other valid sponsors
    let decoys = validSponsors
      .filter(s => s.key !== correctSponsor.key)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    // Pad to 3 decoys by repeating available sponsors
    while (decoys.length < 3) {
      decoys.push(...validSponsors.filter(s => s.key !== correctSponsor.key).sort(() => Math.random() - 0.5).slice(0, 1));
    }

    const options = [correctSponsor, ...decoys]
      .sort(() => Math.random() - 0.5);

    rounds.push({
      videoId,
      videoTitle: data.videoTitle,
      thumbnail: data.thumbnail,
      channelTitle: data.channelTitle,
      sponsors: options.map((s) => ({
        name: s.name,
        isCorrect: s.key === correctSponsor.key,
      })),
    });
  }

  // Shuffle and return up to `limit` rounds
  const shuffle = <T>(xs: T[]): T[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [xs[i], xs[j]] = [xs[j]!, xs[i]!];
    }
    return xs;
  };

  return { rounds: shuffle(rounds).slice(0, limit) };
}
