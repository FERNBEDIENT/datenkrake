import {
  createDb,
  transcripts,
  videoDescriptions,
  videoTitles,
  comments,
  analysisLlmVideo,
  eq,
  desc,
} from "@datenkrake/db";
import {
  LLM_VIDEO_SCHEMA,
  LLM_VIDEO_SYSTEM,
  buildLlmVideoPrompt,
  formatTimedTranscript,
  maskLlmVideoData,
  type LlmVideoAnalysis,
  type LlmCommentInput,
} from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import Anthropic from "@anthropic-ai/sdk";
import { loadCommenterMasker } from "./llm-video-input.js";

const log = createLogger("analyze-llm-video");

const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";
const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS ?? 12000);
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

type Segment = { text: string; start: number; duration: number };

const isOpenRouter = (model: string): boolean => model.includes("/");

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export type LlmJobResult = { ok: true; cost: number; inputTokens: number; outputTokens: number } | { ok: false; reason: string };

// cost: what OpenRouter actually billed, when it reports it.
type Completion = { text: string; inputTokens: number; outputTokens: number; cost?: number };

/** Anthropic structured-output call. */
async function callAnthropic(model: string, system: string, user: string): Promise<Completion> {
  const resp = await anthropic().messages.create({
    model,
    max_tokens: MAX_TOKENS,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: { type: "json_schema", schema: LLM_VIDEO_SCHEMA as unknown as Record<string, unknown> } },
  });
  const textBlock = resp.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  if (!textBlock) throw new Error("no text block");
  return { text: textBlock.text, inputTokens: resp.usage.input_tokens, outputTokens: resp.usage.output_tokens };
}

/** OpenRouter (OpenAI-compatible) structured-output call; falls back to json_object. */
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
        ? { type: "json_schema", json_schema: { name: "video_analysis", strict: true, schema: LLM_VIDEO_SCHEMA } }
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
    // Some models reject strict json_schema — degrade to json_object (prompt-guided).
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
 * Analyse one video from data already in the DB (transcript + description +
 * comments) and upsert the result into analysis_llm_video. Routes to Anthropic
 * or OpenRouter based on the model id (OpenRouter slugs contain a "/").
 *
 * `force` re-runs even if a row already exists.
 */
export async function analyzeLlmVideo(
  db: ReturnType<typeof createDb>,
  videoId: string,
  opts: { model?: string; force?: boolean } = {},
): Promise<LlmJobResult> {
  const model = opts.model ?? MODEL;

  if (!opts.force) {
    const existing = await db.select({ videoId: analysisLlmVideo.videoId }).from(analysisLlmVideo).where(eq(analysisLlmVideo.videoId, videoId)).limit(1);
    if (existing[0]) return { ok: false, reason: "exists" };
  }

  // --- gather inputs from the DB ---
  const tr = (await db.select().from(transcripts).where(eq(transcripts.videoId, videoId)).limit(1))[0];
  // Timestamped transcript ([m:ss] markers) so the model can locate ad reads.
  const transcript =
    tr && !tr.noTranscript && Array.isArray(tr.segments)
      ? formatTimedTranscript(tr.segments as Segment[])
      : "";
  const transcriptNote = tr && !tr.noTranscript
    ? `lang=${tr.lang} generated=${tr.isGenerated} translated=${tr.isTranslated}, timestamped`
    : "none";

  const descRow = (
    await db.select().from(videoDescriptions).where(eq(videoDescriptions.videoId, videoId)).orderBy(desc(videoDescriptions.lastSeenAt)).limit(1)
  )[0];
  const description = descRow?.description ?? "";

  const titleRow = (
    await db.select().from(videoTitles).where(eq(videoTitles.videoId, videoId)).orderBy(desc(videoTitles.isCanonical), desc(videoTitles.lastSeenAt)).limit(1)
  )[0];
  const title = titleRow?.title ?? videoId;

  const commentRows = await db.select().from(comments).where(eq(comments.videoId, videoId));
  const commentInput: LlmCommentInput[] = commentRows.map((c) => ({
    authorName: c.authorName,
    text: c.text,
    likeCount: c.likeCount,
    replyCount: c.replyCount,
    replyLevel: c.replyLevel,
    authorIsCreator: c.authorIsCreator,
    isHearted: c.isHearted,
  }));

  // Nothing useful to analyse: no transcript AND no comments AND no description.
  if (!transcript && commentInput.length === 0 && !description) {
    return { ok: false, reason: "no-input" };
  }

  const user = buildLlmVideoPrompt({ title, description, transcript, transcriptNote, comments: commentInput });

  let parsed: LlmVideoAnalysis;
  let inputTokens: number;
  let outputTokens: number;
  let billed: number | undefined;
  try {
    const c = isOpenRouter(model)
      ? await callOpenRouter(model, LLM_VIDEO_SYSTEM, user)
      : await callAnthropic(model, LLM_VIDEO_SYSTEM, user);
    if (!c.text) return { ok: false, reason: "no-text" };
    parsed = JSON.parse(c.text) as LlmVideoAnalysis;
    inputTokens = c.inputTokens;
    outputTokens = c.outputTokens;
    billed = c.cost;
  } catch (e) {
    log.warn(`${videoId} llm failed: ${String(e)}`);
    return { ok: false, reason: `llm:${String(e)}` };
  }

  const data = maskLlmVideoData(sanitizeForJsonb(parsed), await loadCommenterMasker(db, videoId));
  await db
    .insert(analysisLlmVideo)
    .values({ videoId, model, data })
    .onConflictDoUpdate({
      target: analysisLlmVideo.videoId,
      set: { data, model, generatedAt: new Date() },
    });

  const price = PRICING[model] ?? { in: 0, out: 0 };
  const cost = billed ?? (inputTokens * price.in + outputTokens * price.out) / 1e6;
  log.info(`${videoId} ok model=${model} ${inputTokens}/${outputTokens} tok $${cost.toFixed(4)} products=${Array.isArray(parsed.products) ? parsed.products.length : "?"}`);
  return { ok: true, cost, inputTokens, outputTokens };
}
