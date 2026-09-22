import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Wie politisch ist die Szene?" — the political layer behind the kiosk "Politik"
// tab. Like the sponsors tab, everything is rolled up from the per-video Claude
// analysis (`analysis_llm_video.data`, see packages/analysis/src/llm.ts):
//
//   videoStats.hasPolitics            — video contains political commentary
//   creatorStyle.politicalLean        — expressed lean (low-confidence enum)
//   creatorStyle.politicalTopics[]    — concrete political themes raised
//
// Only LLM-analysed videos contribute, so the whole tab gates on analyzedVideos>0
// and fills in as the backfill runner processes more videos. The lean enum and
// the free-text topics are surfaced as-is; the model is told to keep leans
// low-confidence and only infer from explicit commentary.
// -----------------------------------------------------------------------------

export type PoliticsExampleVideo = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  views: number;
};

export type LeanBucket = {
  lean: string;
  videos: number;
  examples: PoliticsExampleVideo[];
};

export type TopicAgg = {
  topic: string;
  videos: number;
  channels: number;
  examples: PoliticsExampleVideo[];
};

export type ChannelPoliticsRate = {
  channelId: string;
  title: string | null;
  analyzed: number;
  political: number;
  politicalPct: number;
  topLean: string | null;
};

export type Politics =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      analyzedVideos: number;
      totals: {
        videosWithPolitics: number;
        politicalPct: number;
        distinctTopics: number;
      };
      leanDistribution: LeanBucket[];
      topTopics: TopicAgg[];
      perChannel: ChannelPoliticsRate[];
    };

// Treat empty/missing lean as "none" everywhere, mirroring the model default.
const LEAN_EXPR = sql`COALESCE(NULLIF(trim(a.data->'creatorStyle'->>'politicalLean'), ''), 'none')`;

export async function computePolitics(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<Politics> {
  // Optional per-channel scope. Every query aliases `videos` as `v`, so the same
  // filter fragment can be appended to each WHERE; empty for the global view.
  const onChan = channelId ? sql`AND v.channel_id = ${channelId}` : sql``;

  const head = (await db.execute<{ analyzed: number; with_politics: number }>(sql`
    SELECT
      count(*)::int AS analyzed,
      count(*) FILTER (
        WHERE COALESCE((a.data->'videoStats'->>'hasPolitics')::boolean, false)
      )::int AS with_politics
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    WHERE TRUE ${onChan}
  `))[0];

  const analyzedVideos = Number(head?.analyzed ?? 0);
  if (analyzedVideos === 0) return { status: "not_ready" };

  // Distribution of expressed lean across analysed videos.
  const leanRows = await db.execute<{ lean: string; videos: number }>(sql`
    SELECT ${LEAN_EXPR} AS lean, count(*)::int AS videos
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    WHERE TRUE ${onChan}
    GROUP BY 1
  `);

  // Up to 6 example videos per lean (most-viewed first), so tapping a lean bar can
  // reveal what e.g. "right-leaning" actually looks like.
  const leanExampleRows = await db.execute<{
    lean: string;
    video_id: string;
    title: string | null;
    channel_id: string;
    channel_title: string | null;
    views: number;
  }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    ),
    ranked AS (
      SELECT
        a.video_id,
        ${LEAN_EXPR} AS lean,
        COALESCE(lv.views, 0) AS views,
        row_number() OVER (
          PARTITION BY ${LEAN_EXPR}
          ORDER BY COALESCE(lv.views, 0) DESC, a.video_id
        ) AS rn
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      LEFT JOIN latest_views lv ON lv.video_id = a.video_id
      WHERE TRUE ${onChan}
    )
    SELECT r.lean, r.video_id, r.views::bigint AS views,
      vt.title AS title,
      v.channel_id, c.title AS channel_title
    FROM ranked r
    JOIN videos v ON v.id = r.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = r.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE r.rn <= 6
    ORDER BY r.lean, r.views DESC
  `);

  const examplesByLean = new Map<string, PoliticsExampleVideo[]>();
  for (const r of leanExampleRows) {
    const list = examplesByLean.get(r.lean) ?? [];
    list.push({
      videoId: r.video_id,
      title: r.title,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      views: Number(r.views),
    });
    examplesByLean.set(r.lean, list);
  }

  // Concrete political topics raised. Free text, aggregated case-insensitively;
  // each row keeps a representative spelling plus how many videos/channels touch it.
  const topicRows = await db.execute<{
    topic_key: string;
    topic: string;
    videos: number;
    channels: number;
  }>(sql`
    WITH topics AS (
      SELECT a.video_id, v.channel_id,
        lower(NULLIF(trim(t), '')) AS topic_key,
        NULLIF(trim(t), '') AS topic
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements_text(
        COALESCE(a.data->'creatorStyle'->'politicalTopics', '[]'::jsonb)
      ) t
      WHERE TRUE ${onChan}
    )
    SELECT topic_key, max(topic) AS topic,
      count(DISTINCT video_id)::int AS videos,
      count(DISTINCT channel_id)::int AS channels
    FROM topics
    WHERE topic_key IS NOT NULL
    GROUP BY topic_key
    ORDER BY videos DESC, channels DESC, topic_key
    LIMIT 40
  `);

  // Example videos per topic (most-viewed first), keyed by the same lowercased topic.
  const topicExampleRows = await db.execute<{
    topic_key: string;
    video_id: string;
    title: string | null;
    channel_id: string;
    channel_title: string | null;
    views: number;
  }>(sql`
    WITH latest_views AS (
      SELECT DISTINCT ON (video_id) video_id, views
      FROM video_stats
      ORDER BY video_id, observed_at DESC
    ),
    topics AS (
      SELECT a.video_id, lower(NULLIF(trim(t), '')) AS topic_key
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements_text(
        COALESCE(a.data->'creatorStyle'->'politicalTopics', '[]'::jsonb)
      ) t
      WHERE TRUE ${onChan}
    ),
    ranked AS (
      SELECT tp.topic_key, tp.video_id,
        COALESCE(lv.views, 0) AS views,
        row_number() OVER (
          PARTITION BY tp.topic_key
          ORDER BY COALESCE(lv.views, 0) DESC, tp.video_id
        ) AS rn
      FROM topics tp
      LEFT JOIN latest_views lv ON lv.video_id = tp.video_id
      WHERE tp.topic_key IS NOT NULL
    )
    SELECT r.topic_key, r.video_id, r.views::bigint AS views,
      vt.title AS title,
      v.channel_id, c.title AS channel_title
    FROM ranked r
    JOIN videos v ON v.id = r.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = r.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    WHERE r.rn <= 6
    ORDER BY r.topic_key, r.views DESC
  `);

  const examplesByTopic = new Map<string, PoliticsExampleVideo[]>();
  for (const r of topicExampleRows) {
    const list = examplesByTopic.get(r.topic_key) ?? [];
    list.push({
      videoId: r.video_id,
      title: r.title,
      channelId: r.channel_id,
      channelTitle: r.channel_title,
      views: Number(r.views),
    });
    examplesByTopic.set(r.topic_key, list);
  }

  const distinctTopics = (await db.execute<{ n: number }>(sql`
    SELECT count(DISTINCT lower(NULLIF(trim(t), '')))::int AS n
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements_text(
      COALESCE(a.data->'creatorStyle'->'politicalTopics', '[]'::jsonb)
    ) t
    WHERE NULLIF(trim(t), '') IS NOT NULL ${onChan}
  `))[0];

  // Per-channel political share (≥3 analysed videos, at least one political).
  const perChannelRows = await db.execute<{
    channel_id: string;
    title: string | null;
    analyzed: number;
    political: number;
  }>(sql`
    SELECT v.channel_id, c.title,
      count(*)::int AS analyzed,
      count(*) FILTER (
        WHERE COALESCE((a.data->'videoStats'->>'hasPolitics')::boolean, false)
      )::int AS political
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    JOIN channels c ON c.id = v.channel_id
    WHERE TRUE ${onChan}
    GROUP BY v.channel_id, c.title
    HAVING count(*) >= 3
      AND count(*) FILTER (WHERE COALESCE((a.data->'videoStats'->>'hasPolitics')::boolean, false)) > 0
    ORDER BY
      (count(*) FILTER (WHERE COALESCE((a.data->'videoStats'->>'hasPolitics')::boolean, false)))::float
        / count(*) DESC,
      analyzed DESC
    LIMIT 14
  `);

  // Lean tallies per channel, to derive each channel's dominant (non-neutral) lean.
  const channelLeanRows = await db.execute<{ channel_id: string; lean: string; n: number }>(sql`
    SELECT v.channel_id, ${LEAN_EXPR} AS lean, count(*)::int AS n
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    WHERE TRUE ${onChan}
    GROUP BY v.channel_id, ${LEAN_EXPR}
  `);

  const topLeanByChannel = new Map<string, string>();
  const leanTally = new Map<string, { lean: string; n: number }[]>();
  for (const r of channelLeanRows) {
    const list = leanTally.get(r.channel_id) ?? [];
    list.push({ lean: r.lean, n: Number(r.n) });
    leanTally.set(r.channel_id, list);
  }
  for (const [chan, list] of leanTally) {
    const stance = list
      .filter((l) => l.lean !== "none" && l.lean !== "apolitical")
      .sort((a, b) => b.n - a.n)[0];
    if (stance) topLeanByChannel.set(chan, stance.lean);
  }

  const withPolitics = Number(head?.with_politics ?? 0);

  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    analyzedVideos,
    totals: {
      videosWithPolitics: withPolitics,
      politicalPct: (withPolitics / analyzedVideos) * 100,
      distinctTopics: Number(distinctTopics?.n ?? 0),
    },
    leanDistribution: leanRows.map((r) => ({
      lean: r.lean,
      videos: Number(r.videos),
      examples: examplesByLean.get(r.lean) ?? [],
    })),
    topTopics: topicRows.map((r) => ({
      topic: r.topic,
      videos: Number(r.videos),
      channels: Number(r.channels),
      examples: examplesByTopic.get(r.topic_key) ?? [],
    })),
    perChannel: perChannelRows.map((r) => {
      const analyzed = Number(r.analyzed);
      const political = Number(r.political);
      return {
        channelId: r.channel_id,
        title: r.title,
        analyzed,
        political,
        politicalPct: analyzed > 0 ? (political / analyzed) * 100 : 0,
        topLean: topLeanByChannel.get(r.channel_id) ?? null,
      };
    }),
  };
}
