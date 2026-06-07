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
  type LlmVideoAnalysis,
  type LlmCommentInput,
} from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import Anthropic from "@anthropic-ai/sdk";

const log = createLogger("analyze-llm-video");

const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";

// $ per 1M tokens (input, output).
const PRICING: Record<string, { in: number; out: number }> = {
  "claude-haiku-4-5": { in: 1.0, out: 5.0 },
  "claude-sonnet-4-6": { in: 3.0, out: 15.0 },
  "claude-opus-4-8": { in: 5.0, out: 25.0 },
};

type Segment = { text: string; start: number; duration: number };

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export type LlmJobResult = { ok: true; cost: number; inputTokens: number; outputTokens: number } | { ok: false; reason: string };

/**
 * Analyse one video with Claude from data already in the DB (transcript +
 * description + comments) and upsert the result into analysis_llm_video.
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
  const transcript =
    tr && !tr.noTranscript && Array.isArray(tr.segments)
      ? (tr.segments as Segment[]).map((s) => s.text).join(" ")
      : "";
  const transcriptNote = tr && !tr.noTranscript
    ? `lang=${tr.lang} generated=${tr.isGenerated} translated=${tr.isTranslated}`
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
  try {
    const resp = await anthropic().messages.create({
      model,
      max_tokens: 8000,
      system: LLM_VIDEO_SYSTEM,
      messages: [{ role: "user", content: user }],
      output_config: { format: { type: "json_schema", schema: LLM_VIDEO_SCHEMA as unknown as Record<string, unknown> } },
    });
    const textBlock = resp.content.find((b): b is Anthropic.TextBlock => b.type === "text");
    if (!textBlock) return { ok: false, reason: "no-text" };
    parsed = JSON.parse(textBlock.text) as LlmVideoAnalysis;
    inputTokens = resp.usage.input_tokens;
    outputTokens = resp.usage.output_tokens;
  } catch (e) {
    log.warn(`${videoId} claude failed: ${String(e)}`);
    return { ok: false, reason: `claude:${String(e)}` };
  }

  const data = sanitizeForJsonb(parsed);
  await db
    .insert(analysisLlmVideo)
    .values({ videoId, model, data })
    .onConflictDoUpdate({
      target: analysisLlmVideo.videoId,
      set: { data, model, generatedAt: new Date() },
    });

  const price = PRICING[model] ?? { in: 0, out: 0 };
  const cost = (inputTokens * price.in + outputTokens * price.out) / 1e6;
  log.info(`${videoId} ok model=${model} ${inputTokens}/${outputTokens} tok $${cost.toFixed(4)} products=${parsed.products.length}`);
  return { ok: true, cost, inputTokens, outputTokens };
}
