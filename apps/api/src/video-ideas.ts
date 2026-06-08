import { sql, type createDb } from "@datenkrake/db";
import {
  VIDEO_IDEAS_SCHEMA,
  VIDEO_IDEAS_SYSTEM,
  buildVideoIdeasPrompt,
  type IdeaContext,
  type VideoIdeasResult,
} from "@datenkrake/analysis";
import { createLogger } from "@datenkrake/shared";

// -----------------------------------------------------------------------------
// Channel "Ideen-Generator" — behind the kiosk channel "Ideen" tab.
//
// On demand (POST), we aggregate the channel's most recent per-video LLM
// analyses (analysis_llm_video.data) into a compact profile — recent summaries,
// top products, past sponsors, viewer requests, open questions, core topics —
// then ask an LLM (OpenRouter, OpenAI-compatible) to propose NEW video ideas and
// matching sponsors. Nothing is stored: it's generated fresh each click.
//
// The schema + system prompt + prompt builder live in @datenkrake/analysis
// (packages/analysis/src/ideas.ts); this file owns the DB aggregation and the
// OpenRouter call. OPENROUTER_API_KEY comes from the shared .env (same as the
// worker's backfill-llm runner).
// -----------------------------------------------------------------------------

const log = createLogger("video-ideas");

// Gemini 2.5 Flash: fast (~10s vs DeepSeek's ~60s) and capable. The ideas schema
// is simple (free German text + two small enums, no controlled vocabulary), so
// Gemini's looser json_schema handling is fine here, and the short call sidesteps
// the long-held-connection keep-alive drop. Override with IDEAS_MODEL (any
// OpenRouter slug, e.g. deepseek/deepseek-chat-v3.1).
const MODEL = process.env.IDEAS_MODEL ?? "google/gemini-2.5-flash";
const MAX_TOKENS = Number(process.env.IDEAS_MAX_TOKENS ?? 6000);
// Hard cap on the upstream LLM call so a slow/stuck OpenRouter request can never
// hang the Fastify handler (and drop the web→api socket); fails cleanly instead.
const TIMEOUT_MS = Number(process.env.IDEAS_TIMEOUT_MS ?? 90_000);
const OR_URL = "https://openrouter.ai/api/v1/chat/completions";

export type VideoIdeasResponse =
  | { status: "not_ready" }
  | { status: "error"; reason: string }
  | {
      status: "ok";
      generatedAt: string;
      model: string;
      analyzedVideos: number;
      basedOn: { recentVideos: number; products: number; pastSponsors: number; viewerRequests: number; openQuestions: number };
      result: VideoIdeasResult;
    };

/** Aggregate the channel's recent LLM analyses into the idea-generation context. */
export async function computeIdeaContext(
  db: ReturnType<typeof createDb>,
  channelId: string,
): Promise<IdeaContext | null> {
  const head = (await db.execute<{ analyzed: number; title: string | null }>(sql`
    SELECT
      (SELECT count(*)::int FROM analysis_llm_video a JOIN videos v ON v.id = a.video_id WHERE v.channel_id = ${channelId}) AS analyzed,
      (SELECT title FROM channels WHERE id = ${channelId}) AS title
  `))[0];
  const analyzedVideos = Number(head?.analyzed ?? 0);
  if (analyzedVideos === 0) return null;

  // Newest analysed videos: summary + format + target audience.
  const recentRows = await db.execute<{ title: string | null; summary: string | null; content_type: string | null; audience: string | null }>(sql`
    SELECT ct.title,
      a.data->>'summary' AS summary,
      a.data->'videoStats'->>'contentType' AS content_type,
      a.data->>'targetAudience' AS audience
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = a.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    WHERE v.channel_id = ${channelId}
    ORDER BY v.published_at DESC NULLS LAST, v.first_seen_at DESC
    LIMIT 12
  `);

  // Most-covered products/brands (mirrors /channels/:id/llm-summary).
  const productRows = await db.execute<{ name: string; brand: string | null; category: string | null; videos: number }>(sql`
    WITH prods AS (
      SELECT a.video_id,
             NULLIF(trim(p->>'name'), '') AS name,
             p->>'brand' AS brand, p->>'category' AS category
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'products', '[]'::jsonb)) p
      WHERE v.channel_id = ${channelId}
    )
    SELECT max(name) AS name, max(brand) AS brand, max(category) AS category,
           count(DISTINCT video_id)::int AS videos
    FROM prods WHERE name IS NOT NULL
    GROUP BY lower(name)
    ORDER BY videos DESC
    LIMIT 25
  `);

  // Sponsors already worked with: located external ad reads + named description sponsors.
  const sponsorRows = await db.execute<{ sponsor: string; videos: number }>(sql`
    WITH src AS (
      SELECT a.video_id, NULLIF(trim(s->>'sponsor'), '') AS sponsor
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
      WHERE v.channel_id = ${channelId} AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
      UNION ALL
      SELECT a.video_id, NULLIF(trim(sp), '') AS sponsor
      FROM analysis_llm_video a
      JOIN videos v ON v.id = a.video_id
      CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(a.data->'description'->'sponsors', '[]'::jsonb)) sp
      WHERE v.channel_id = ${channelId}
    )
    SELECT max(sponsor) AS sponsor, count(DISTINCT video_id)::int AS videos
    FROM src WHERE sponsor IS NOT NULL
    GROUP BY lower(sponsor)
    ORDER BY videos DESC
    LIMIT 15
  `);

  // What the audience asked to see next: videoRequests + topRequestedTopics.
  const requestRows = await db.execute<{ text: string; n: number }>(sql`
    SELECT max(trim(q)) AS text, count(*)::int AS n
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements_text(
      COALESCE(a.data->'comments'->'videoRequests', '[]'::jsonb)
      || COALESCE(a.data->'comments'->'stats'->'topRequestedTopics', '[]'::jsonb)
    ) q
    WHERE v.channel_id = ${channelId} AND length(trim(q)) > 2
    GROUP BY lower(trim(q))
    ORDER BY n DESC
    LIMIT 25
  `);

  // Recurring / unanswered viewer questions.
  const questionRows = await db.execute<{ text: string; n: number }>(sql`
    SELECT max(trim(q)) AS text, count(*)::int AS n
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements_text(
      COALESCE(a.data->'comments'->'commonQuestions', '[]'::jsonb)
      || COALESCE(a.data->'crossSource'->'unansweredQuestions', '[]'::jsonb)
    ) q
    WHERE v.channel_id = ${channelId} AND length(trim(q)) > 2
    GROUP BY lower(trim(q))
    ORDER BY n DESC
    LIMIT 20
  `);

  // Core topics from the controlled tag vocabulary.
  const topicRows = await db.execute<{ tag: string; videos: number }>(sql`
    SELECT t AS tag, count(DISTINCT a.video_id)::int AS videos
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(a.data->'tags', '[]'::jsonb)) t
    WHERE v.channel_id = ${channelId} AND length(trim(t)) > 0
    GROUP BY t
    ORDER BY videos DESC
    LIMIT 12
  `);

  return {
    channelTitle: head?.title ?? null,
    analyzedVideos,
    recentVideos: recentRows.map((r) => ({
      title: r.title,
      summary: r.summary ?? "",
      contentType: r.content_type ?? "other",
      audience: r.audience ?? "",
    })),
    topProducts: productRows.map((r) => ({ name: r.name, brand: r.brand ?? "", category: r.category ?? "", videos: Number(r.videos) })),
    pastSponsors: sponsorRows.map((r) => ({ sponsor: r.sponsor, videos: Number(r.videos) })),
    viewerRequests: requestRows.map((r) => r.text).filter(Boolean),
    openQuestions: questionRows.map((r) => r.text).filter(Boolean),
    topics: topicRows.map((r) => ({ tag: r.tag, videos: Number(r.videos) })),
  };
}

/** OpenRouter (OpenAI-compatible) structured-output call; falls back to json_object. */
async function callOpenRouter(system: string, user: string): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY not set");

  const post = async (useSchema: boolean) => {
    const body: Record<string, unknown> = {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Crank creativity so ideas explore instead of converging on the safe,
      // generic pick; the prompt keeps them grounded in the channel's real data.
      temperature: Number(process.env.IDEAS_TEMPERATURE ?? 1.0),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      usage: { include: true },
      response_format: useSchema
        ? { type: "json_schema", json_schema: { name: "video_ideas", strict: true, schema: VIDEO_IDEAS_SCHEMA } }
        : { type: "json_object" },
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    let r: Response;
    try {
      r = await fetch(OR_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "datenkrake-ideas" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
    } catch (e) {
      if (ctrl.signal.aborted) throw new Error(`OpenRouter timed out after ${TIMEOUT_MS / 1000}s`);
      throw e;
    } finally {
      clearTimeout(timer);
    }
    const j = (await r.json()) as any;
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  };

  let j: any;
  try {
    j = await post(true);
  } catch {
    log.warn(`${MODEL} strict json_schema rejected; falling back to json_object`);
    j = await post(false);
  }
  return j.choices?.[0]?.message?.content ?? "";
}

/** Build context + generate fresh video ideas for a channel. */
export async function generateVideoIdeas(
  db: ReturnType<typeof createDb>,
  channelId: string,
): Promise<VideoIdeasResponse> {
  if (!process.env.OPENROUTER_API_KEY) return { status: "error", reason: "OPENROUTER_API_KEY not configured" };

  const ctx = await computeIdeaContext(db, channelId);
  if (!ctx) return { status: "not_ready" };

  let result: VideoIdeasResult;
  try {
    const text = await callOpenRouter(VIDEO_IDEAS_SYSTEM, buildVideoIdeasPrompt(ctx));
    if (!text) return { status: "error", reason: "empty response from model" };
    result = JSON.parse(text) as VideoIdeasResult;
    // Guard against a model that returned valid JSON in the wrong shape (e.g. the
    // json_object fallback drifting off the field names) — better a clean error
    // than rendering an empty/garbled panel.
    if (!Array.isArray(result.videoIdeas) || !Array.isArray(result.sponsorSuggestions)) {
      return { status: "error", reason: "model returned an unexpected shape" };
    }
  } catch (e) {
    log.warn(`${channelId} ideas failed: ${String(e)}`);
    return { status: "error", reason: String(e) };
  }

  log.info(`${channelId} ideas ok model=${MODEL} ideas=${result.videoIdeas?.length ?? 0} sponsors=${result.sponsorSuggestions?.length ?? 0}`);
  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    model: MODEL,
    analyzedVideos: ctx.analyzedVideos,
    basedOn: {
      recentVideos: ctx.recentVideos.length,
      products: ctx.topProducts.length,
      pastSponsors: ctx.pastSponsors.length,
      viewerRequests: ctx.viewerRequests.length,
      openQuestions: ctx.openQuestions.length,
    },
    result,
  };
}
