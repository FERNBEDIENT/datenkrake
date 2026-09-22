import { sql, type createDb } from "@datenkrake/db";
import { validateSponsor, SPONSORS, type SponsorInfo } from "./sponsors-config.js";
import { blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";

// Every round shows exactly this many options (one correct + decoys).
const OPTIONS_PER_ROUND = 4;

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
  const blocked = await blockedChannelsSql(db);
  // Which sponsors the dashboard has switched off (absent = on). Applies to both
  // the correct answer and the decoys, so a disabled brand never appears.
  const cfg = await db.execute<{ sponsor_key: string }>(sql`
    SELECT sponsor_key FROM sponsor_quiz_config WHERE enabled = false
  `);
  const disabled = new Set(cfg.map((r) => r.sponsor_key));
  const isEnabled = (s: SponsorInfo) => !disabled.has(s.key);

  // Find videos with sponsors mentioned in their ad segments.
  // For each video, extract all sponsors and use them to create quiz options.
  const rows = await db.execute<{
    video_id: string;
    channel_id: string;
    video_title: string | null;
    thumbnail_path: string | null;
    channel_title: string | null;
    sponsor: string;
    position: number;
  }>(sql`
    SELECT
      a.video_id,
      v.channel_id,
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
      AND v.channel_id <> ALL(${blocked})
    -- Forced channels first so they always reach the sample; mixWithForced
    -- rebalances the final deal below.
    ORDER BY (v.channel_id = ANY(${FORCED_CHANNELS_SQL})) DESC, random()
    LIMIT ${limit * 20}
  `);

  if (rows.length === 0) {
    return { rounds: [] };
  }

  // Group by video and construct quiz rounds
  type VideoSponsors = {
    channelId: string;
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
        channelId: r.channel_id,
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

  // Validate all sponsors against whitelist, deduped by canonical key. (A plain
  // Set wouldn't collapse aliases that resolve to distinct objects with the same
  // display name, e.g. "hellofresh"/"hello fresh" — which would let one brand show
  // up twice in a round.)
  const validSponsors = Array.from(
    new Map(
      Array.from(byVideo.values())
        .flatMap(d => d.sponsors.map(s => s.name))
        .map(name => validateSponsor(name))
        .filter((s) => s !== null)
        .filter(isEnabled)
        .map((s) => [s.key, s] as const)
    ).values()
  );

  // Need at least one valid sponsor to have a correct answer; decoys are
  // backfilled from the whitelist below, so we don't require a deep pool here.
  if (validSponsors.length === 0) {
    return { rounds: [] };
  }

  const rounds: Array<SponsorQuizRound & { channelId: string }> = [];
  for (const [videoId, data] of byVideo) {
    // Sort sponsors by position (appearance order in video). The correct answer
    // must be an *enabled* sponsor; if this video's sponsors are all switched off,
    // skip it as a round.
    const sorted = [...data.sponsors]
      .map(s => ({ ...s, validated: validateSponsor(s.name) }))
      .filter(s => s.validated !== null && isEnabled(s.validated))
      .sort((a, b) => a.position - b.position);

    if (sorted.length === 0) continue;

    const correctSponsor = sorted[0]!.validated!;

    // Build exactly OPTIONS_PER_ROUND distinct options: the correct sponsor plus
    // decoys. Prefer decoys that actually appear elsewhere in the data, then
    // backfill from the full whitelist with random brands so a round always has
    // four options — decoys need not come from the same channel. Dedupe by both
    // canonical key and display name (aliases like "hellofresh"/"hello fresh"
    // share a name) so no brand shows up twice.
    const usedKeys = new Set([correctSponsor.key]);
    const usedNames = new Set([correctSponsor.name.toLowerCase()]);
    const decoys: SponsorInfo[] = [];
    const take = (pool: SponsorInfo[]) => {
      for (const s of pool) {
        if (decoys.length >= OPTIONS_PER_ROUND - 1) break;
        if (usedKeys.has(s.key) || usedNames.has(s.name.toLowerCase())) continue;
        decoys.push(s);
        usedKeys.add(s.key);
        usedNames.add(s.name.toLowerCase());
      }
    };
    take([...validSponsors].sort(() => Math.random() - 0.5));
    take(SPONSORS.filter(isEnabled).sort(() => Math.random() - 0.5));

    const options = [correctSponsor, ...decoys]
      .sort(() => Math.random() - 0.5);

    rounds.push({
      videoId,
      channelId: data.channelId,
      videoTitle: data.videoTitle,
      thumbnail: data.thumbnail,
      channelTitle: data.channelTitle,
      sponsors: options.map((s) => ({
        name: s.name,
        isCorrect: s.key === correctSponsor.key,
      })),
    });
  }

  // Forced channels keep a reserved slice of the deal; the rest is random.
  return {
    rounds: mixWithForced(rounds, (r) => isForcedChannel(r.channelId), limit).map(
      ({ channelId: _c, ...r }) => r,
    ),
  };
}
