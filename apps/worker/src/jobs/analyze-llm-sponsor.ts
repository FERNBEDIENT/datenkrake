import { createDb, analysisLlmSponsor, sql, eq } from "@datenkrake/db";
import {
  LLM_SPONSOR_SCHEMA,
  LLM_SPONSOR_SYSTEM,
  buildLlmSponsorPrompt,
  selectSponsorComments,
  type LlmSponsorAnalysis,
  type LlmSponsorVideoInput,
  type LlmSponsorCommentInput,
} from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import Anthropic from "@anthropic-ai/sdk";

const log = createLogger("analyze-llm-sponsor");

const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";
const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS ?? 8000);
const MAX_VIDEOS = 30;
const MAX_COMMENTS = 150;
// Pin OpenRouter's upstream to a single provider (default Google Vertex) so inference
// runs only there, no fallback. Set OPENROUTER_ONLY_PROVIDER="" to let OpenRouter pick:
// then only fp8 providers that honour the strict json_schema, cheapest first.
const ONLY_PROVIDER = process.env.OPENROUTER_ONLY_PROVIDER ?? "google-vertex";
const PROVIDER = ONLY_PROVIDER
  ? { only: [ONLY_PROVIDER], allow_fallbacks: false }
  : { require_parameters: true, quantizations: ["fp8"], sort: "price" };
// Reasoning models (DeepSeek V4+) bill thinking as output tokens; "low" keeps that small.
const REASONING_EFFORT = process.env.LLM_REASONING_EFFORT ?? "";

// $ per 1M tokens (input, output). OpenRouter slugs contain a "/".
const PRICING: Record<string, { in: number; out: number }> = {
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-sonnet-4-6": { in: 3.0, out: 15.0 },
  "claude-opus-4-8": { in: 5.0, out: 25.0 },
  "deepseek/deepseek-chat-v3.1": { in: 0.21, out: 0.79 },
  "deepseek/deepseek-v4.1-flash": { in: 0.15, out: 0.6 },
  "google/gemini-2.5-flash": { in: 0.3, out: 2.5 },
  "google/gemini-2.5-flash-lite": { in: 0.1, out: 0.4 },
};

const isOpenRouter = (model: string): boolean => model.includes("/");

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export type SponsorJobResult =
  | { ok: true; cost: number; inputTokens: number; outputTokens: number; videos: number; comments: number }
  | { ok: false; reason: string };

// cost: what OpenRouter actually billed, when it reports it.
type Completion = { text: string; inputTokens: number; outputTokens: number; cost?: number };

async function callAnthropic(model: string, system: string, user: string): Promise<Completion> {
  const resp = await anthropic().messages.create({
    model,
    max_tokens: MAX_TOKENS,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: { type: "json_schema", schema: LLM_SPONSOR_SCHEMA as unknown as Record<string, unknown> } },
  });
  const textBlock = resp.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  if (!textBlock) throw new Error("no text block");
  return { text: textBlock.text, inputTokens: resp.usage.input_tokens, outputTokens: resp.usage.output_tokens };
}

async function callOpenRouter(model: string, system: string, user: string): Promise<Completion> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY not set");

  const post = async (useSchema: boolean) => {
    const body: Record<string, unknown> = {
      model,
      max_tokens: MAX_TOKENS,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      usage: { include: true },
      provider: PROVIDER,
      ...(REASONING_EFFORT ? { reasoning: { effort: REASONING_EFFORT, exclude: true } } : {}),
      response_format: useSchema
        ? { type: "json_schema", json_schema: { name: "sponsor_analysis", strict: true, schema: LLM_SPONSOR_SCHEMA } }
        : { type: "json_object" },
    };
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "datenkrake-llm" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as any;
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  };

  let j: any;
  try {
    j = await post(true);
  } catch {
    log.warn(`${model} strict json_schema rejected; falling back to json_object`);
    j = await post(false);
  }
  const text: string = j.choices?.[0]?.message?.content ?? "";
  const u = j.usage ?? {};
  return {
    text,
    inputTokens: u.prompt_tokens ?? 0,
    outputTokens: u.completion_tokens ?? 0,
    cost: typeof u.cost === "number" ? u.cost : undefined,
  };
}

/**
 * Analyse ONE sponsor brand: gather its ad-read videos (across all channels) and
 * every comment that names the brand, run the LLM, and upsert the synthesis into
 * analysis_llm_sponsor. `brandKey` must be the lowercased brand; `brand` is the
 * display name. Routes to Anthropic or OpenRouter based on the model id.
 */
export async function analyzeLlmSponsor(
  db: ReturnType<typeof createDb>,
  brandKey: string,
  brand: string,
  opts: { model?: string; force?: boolean } = {},
): Promise<SponsorJobResult> {
  const model = opts.model ?? MODEL;

  if (!opts.force) {
    const existing = await db
      .select({ brandKey: analysisLlmSponsor.brandKey })
      .from(analysisLlmSponsor)
      .where(eq(analysisLlmSponsor.brandKey, brandKey))
      .limit(1);
    if (existing[0]) return { ok: false, reason: "exists" };
  }

  // Ad-read videos this brand appears in (external sponsorships, across all channels).
  const videoRows = await db.execute<{
    title: string | null;
    channel_title: string | null;
    description: string | null;
    product: string | null;
  }>(sql`
    SELECT vt.title, c.title AS channel_title, vd.description, ad.product
    FROM (
      SELECT a.video_id, max(NULLIF(trim(s->>'product'), '')) AS product
      FROM analysis_llm_video a
      CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
      WHERE lower(NULLIF(trim(s->>'sponsor'), '')) = ${brandKey}
        AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
      GROUP BY a.video_id
    ) ad
    JOIN videos v ON v.id = ad.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) vt ON true
    LEFT JOIN LATERAL (
      SELECT description FROM video_descriptions WHERE video_id = v.id
      ORDER BY last_seen_at DESC LIMIT 1
    ) vd ON true
    ORDER BY v.id
  `);

  // Every top-level, non-creator comment across all channels that names the brand.
  const commentRows = await db.execute<{
    author_name: string | null;
    text: string | null;
    like_count: number | null;
    channel_title: string | null;
    video_id: string;
  }>(sql`
    SELECT c.author_name, c.text, c.like_count, ch.title AS channel_title, c.video_id
    FROM comments c
    JOIN videos v ON v.id = c.video_id
    JOIN channels ch ON ch.id = v.channel_id
    WHERE c.reply_level = 0
      AND c.author_is_creator IS NOT TRUE
      AND c.text IS NOT NULL
      AND strpos(lower(c.text), ${brandKey}) > 0
    ORDER BY c.like_count DESC NULLS LAST
    LIMIT 400
  `);

  if (videoRows.length === 0 && commentRows.length === 0) {
    return { ok: false, reason: "no-input" };
  }

  const videos: LlmSponsorVideoInput[] = videoRows.map((v) => ({
    title: v.title ?? "(ohne Titel)",
    channelTitle: v.channel_title,
    description: v.description ?? "",
    product: v.product,
  }));
  const comments: LlmSponsorCommentInput[] = commentRows.map((c) => ({
    author: c.author_name,
    text: c.text,
    likes: c.like_count,
    channelTitle: c.channel_title,
    videoId: c.video_id,
  }));

  // The exact comments fed to the model, in prompt order — the LLM's positive/negative
  // comment refs index into THIS list, so we use the same selection to resolve them.
  const fedComments = selectSponsorComments(comments, MAX_COMMENTS);
  const videosFed = Math.min(videos.length, MAX_VIDEOS);
  const commentsFed = fedComments.length;

  const user = buildLlmSponsorPrompt({ brand, videos, comments, maxVideos: MAX_VIDEOS, maxComments: MAX_COMMENTS });

  let parsed: LlmSponsorAnalysis;
  let inputTokens: number;
  let outputTokens: number;
  let billed: number | undefined;
  try {
    const c = isOpenRouter(model)
      ? await callOpenRouter(model, LLM_SPONSOR_SYSTEM, user)
      : await callAnthropic(model, LLM_SPONSOR_SYSTEM, user);
    if (!c.text) return { ok: false, reason: "no-text" };
    parsed = JSON.parse(c.text) as LlmSponsorAnalysis;
    inputTokens = c.inputTokens;
    outputTokens = c.outputTokens;
    billed = c.cost;
  } catch (e) {
    log.warn(`${brand} llm failed: ${String(e)}`);
    return { ok: false, reason: `llm:${String(e)}` };
  }

  // Resolve the model's picked comment indices back to real, clickable rows. Bounds-
  // checked and de-duplicated; capped at 6 each. These feed the kiosk sponsor tap-out.
  const resolveRefs = (refs: unknown): Array<{ text: string; likes: number; videoId: string; videoTitle: null; channelTitle: string | null }> => {
    if (!Array.isArray(refs)) return [];
    const out: Array<{ text: string; likes: number; videoId: string; videoTitle: null; channelTitle: string | null }> = [];
    const seen = new Set<number>();
    for (const r of refs) {
      const i = Number(r);
      if (!Number.isInteger(i) || i < 0 || i >= fedComments.length || seen.has(i)) continue;
      seen.add(i);
      const c = fedComments[i]!;
      if (!c.text || !c.videoId) continue;
      out.push({ text: c.text.slice(0, 280), likes: Number(c.likes ?? 0), videoId: c.videoId, videoTitle: null, channelTitle: c.channelTitle });
      if (out.length >= 6) break;
    }
    return out;
  };
  const pickedPositiveComments = resolveRefs(parsed.positiveCommentRefs);
  const pickedNegativeComments = resolveRefs(parsed.negativeCommentRefs);

  const data = sanitizeForJsonb({ ...parsed, pickedPositiveComments, pickedNegativeComments });
  await db
    .insert(analysisLlmSponsor)
    .values({ brandKey, brand, model, data, videosAnalyzed: videosFed, commentsAnalyzed: commentsFed })
    .onConflictDoUpdate({
      target: analysisLlmSponsor.brandKey,
      set: { brand, data, model, videosAnalyzed: videosFed, commentsAnalyzed: commentsFed, generatedAt: new Date() },
    });

  const price = PRICING[model] ?? { in: 0, out: 0 };
  const cost = billed ?? (inputTokens * price.in + outputTokens * price.out) / 1e6;
  log.info(`${brand} ok model=${model} ${inputTokens}/${outputTokens} tok $${cost.toFixed(4)} videos=${videosFed} comments=${commentsFed} picked=+${pickedPositiveComments.length}/-${pickedNegativeComments.length}`);
  return { ok: true, cost, inputTokens, outputTokens, videos: videosFed, comments: commentsFed };
}
