/**
 * Label every viewer comment that has no label yet (comment_labels), through Anthropic's
 * Message Batches API (half price, results usually within the hour).
 *
 * Comments are labelled per video in chunks (buildCommentLabelChunks): threads stay
 * together, creator comments and already-labelled comments come along as context. Videos
 * with the most unlabelled comments go first, because badges need enough comments.
 * Comments the model skipped stay unlabelled and are picked up by the next run.
 *
 * Batches still open are kept in a state file with the comment ids behind every request,
 * so a restart with the same file collects them instead of paying again.
 *
 * Run on the server (needs the DB):
 *   sudo docker compose -f infra/compose.prod.yml --env-file .env run --rm --no-deps \
 *     -v /var/lib/datenkrake/llm-batches/state:/state -e LLM_BATCH_STATE=/state/comment-labels.json \
 *     -e LLM_BUDGET_USD=25 worker pnpm --filter @datenkrake/worker exec tsx src/backfill-comment-labels.ts
 * Afterwards: tsx src/recompute-comment-signals.ts
 *
 * Env: LLM_MODEL (default claude-haiku-5-5), LLM_EFFORT (default low), LLM_MAX_TOKENS,
 * LLM_BUDGET_USD (default 10; batches in flight count with their estimate), LLM_LIMIT
 * (max videos, 0 = all), LLM_BATCH_REQUESTS (requests per batch, default 2000),
 * LLM_MAX_INFLIGHT (open batches at once, default 4), LLM_BATCH_STATE.
 */
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { createDb, commentLabels, sql } from "@datenkrake/db";
import {
  buildCommentLabelChunks,
  parseCommentLabels,
  COMMENT_LABEL_SYSTEM,
  COMMENT_LABEL_SCHEMA,
  type CommentLabelInput,
  type CommentLabelChunk,
} from "@datenkrake/analysis";
import { env, createLogger, stripLoneSurrogates } from "@datenkrake/shared";

const log = createLogger("backfill-comment-labels");

const MODEL = process.env.LLM_MODEL ?? "claude-haiku-5-5";
const EFFORT = (process.env.LLM_EFFORT ?? "low") as Anthropic.OutputConfig["effort"];
const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS ?? 16000);
const BUDGET_USD = Number(process.env.LLM_BUDGET_USD ?? 10);
const LIMIT = Number(process.env.LLM_LIMIT ?? 0);
const BATCH_REQUESTS = Math.max(1, Number(process.env.LLM_BATCH_REQUESTS ?? 2000));
const MAX_INFLIGHT = Math.max(1, Number(process.env.LLM_MAX_INFLIGHT ?? 4));
const STATE_FILE = process.env.LLM_BATCH_STATE ?? "comment-label-batches.json";
const POLL_MS = 60_000;
// The API takes at most 256 MB per batch; stay well below it.
const MAX_BATCH_BYTES = 150 * 1024 * 1024;

// $ per 1M tokens at normal rates; batches cost half.
const PRICING: Record<string, { in: number; out: number }> = {
  "claude-haiku-5-5": { in: 0.1, out: 0.5 },
  "claude-sonnet-5-5": { in: 2.0, out: 10.0 },
};
const BATCH_DISCOUNT = 0.5;
// Estimate before sending, from the probe on 30.10.: ~3 characters per token, the schema
// on top, ~60 output tokens per labelled comment at effort low.
const CHARS_PER_TOKEN = 3;
const SCHEMA_OVERHEAD_TOKENS = 1500;
const OUTPUT_TOKENS_PER_COMMENT = 60;

const batchCost = (model: string, inTok: number, outTok: number) => {
  const p = PRICING[model];
  return p ? (BATCH_DISCOUNT * (inTok * p.in + outTok * p.out)) / 1e6 : 0;
};

type PendingChunk = { videoId: string; ids: string[] };
type Pending = { id: string; chunks: PendingChunk[]; estCost: number; submittedAt: string };
type State = { pending: Pending[] };

function loadState(): State {
  if (!existsSync(STATE_FILE)) return { pending: [] };
  return JSON.parse(readFileSync(STATE_FILE, "utf8")) as State;
}

function saveState(state: State): void {
  writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state));
  renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
}

const CUSTOM_ID = /^c(\d+)$/;

async function main(): Promise<void> {
  if (!PRICING[MODEL]) {
    log.error(`no price for ${MODEL}; add it to PRICING so the budget can be enforced`);
    process.exit(1);
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    log.error("ANTHROPIC_API_KEY not set; aborting.");
    process.exit(1);
  }
  const db = createDb(env.DATABASE_URL());
  const client = new Anthropic();
  const state = loadState();

  let spent = 0;
  let saved = 0;
  let skipped = 0;
  const failures = new Map<string, number>();
  const fail = (reason: string, n = 1) => failures.set(reason, (failures.get(reason) ?? 0) + n);

  async function collect(p: Pending): Promise<void> {
    let cost = 0;
    let batchSaved = 0;
    let batchSkipped = 0;
    for await (const r of await client.messages.batches.results(p.id)) {
      const m = CUSTOM_ID.exec(r.custom_id);
      const chunk = m ? p.chunks[Number(m[1])] : undefined;
      if (!chunk) continue;
      if (r.result.type !== "succeeded") {
        fail(r.result.type === "errored" ? `errored:${r.result.error.error.type}` : r.result.type);
        continue;
      }
      const msg = r.result.message;
      cost += batchCost(msg.model, msg.usage.input_tokens, msg.usage.output_tokens);
      if (msg.stop_reason !== "end_turn") {
        fail(`stop:${msg.stop_reason}`);
        continue;
      }
      const text = msg.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
      let output;
      try {
        output = JSON.parse(text ?? "");
      } catch {
        fail("bad-json");
        continue;
      }
      const { labels, missing } = parseCommentLabels({ ids: chunk.ids, prompt: "" }, output);
      batchSkipped += missing.length;
      const rows = [...labels].map(([commentId, l]) => ({
        commentId,
        videoId: chunk.videoId,
        model: msg.model,
        kinds: l.kinds,
        sentiment: l.sentiment,
        toxicity: l.toxicity,
        answered: l.answered,
        target: l.target,
        aboutAd: l.aboutAd,
        brands: l.brands.map(stripLoneSurrogates),
        products: l.products.map(stripLoneSurrogates),
        times: l.times,
      }));
      if (!rows.length) continue;
      await db
        .insert(commentLabels)
        .values(rows)
        .onConflictDoUpdate({
          target: commentLabels.commentId,
          set: {
            model: sql`excluded.model`,
            kinds: sql`excluded.kinds`,
            sentiment: sql`excluded.sentiment`,
            toxicity: sql`excluded.toxicity`,
            answered: sql`excluded.answered`,
            target: sql`excluded.target`,
            aboutAd: sql`excluded.about_ad`,
            brands: sql`excluded.brands`,
            products: sql`excluded.products`,
            times: sql`excluded.times`,
            labelledAt: sql`now()`,
          },
        });
      batchSaved += rows.length;
    }
    spent += cost;
    saved += batchSaved;
    skipped += batchSkipped;
    log.info(
      `batch ${p.id} collected: comments=${batchSaved} skipped=${batchSkipped} cost=$${cost.toFixed(2)} ` +
        `(estimate $${p.estCost.toFixed(2)}) total=${saved} spent=$${spent.toFixed(2)}`,
    );
  }

  // Videos with unlabelled viewer comments, most first, minus those in an open batch.
  const inFlight = new Set(state.pending.flatMap((p) => p.chunks.map((c) => c.videoId)));
  const rows = await db.execute<{ video_id: string; n: number }>(sql`
    SELECT c.video_id, count(*)::int AS n
    FROM comments c
    LEFT JOIN comment_labels l ON l.comment_id = c.id
    WHERE l.comment_id IS NULL
      AND c.author_is_creator IS NOT TRUE
      AND coalesce(btrim(c.text), '') <> ''
    GROUP BY c.video_id
    ORDER BY n DESC, c.video_id
  `);
  const queue = rows.map((r) => r.video_id).filter((id) => !inFlight.has(id));
  if (LIMIT > 0) queue.length = Math.min(queue.length, LIMIT);
  const unlabelled = rows.reduce((n, r) => n + (inFlight.has(r.video_id) ? 0 : r.n), 0);
  log.info(
    `model=${MODEL} effort=${EFFORT} budget=$${BUDGET_USD} videos=${queue.length} ` +
      `unlabelled comments=${unlabelled} resuming=${state.pending.length} batches state=${STATE_FILE}`,
  );

  async function loadVideo(videoId: string): Promise<CommentLabelChunk[]> {
    const [meta] = await db.execute<{ channel_title: string | null; title: string | null; summary: string | null }>(sql`
      SELECT ch.title AS channel_title,
        (SELECT title FROM video_titles WHERE video_id = v.id AND is_canonical ORDER BY last_seen_at DESC LIMIT 1) AS title,
        (SELECT data->>'summary' FROM analysis_llm_video WHERE video_id = v.id) AS summary
      FROM videos v JOIN channels ch ON ch.id = v.channel_id
      WHERE v.id = ${videoId}
    `);
    const comments = await db.execute<{
      id: string;
      parent_id: string | null;
      reply_level: number;
      author_is_creator: boolean | null;
      is_hearted: boolean | null;
      like_count: number | null;
      text: string | null;
      labelled: boolean;
    }>(sql`
      SELECT c.id, c.parent_id, c.reply_level, c.author_is_creator, c.is_hearted, c.like_count, c.text,
        (l.comment_id IS NOT NULL) AS labelled
      FROM comments c LEFT JOIN comment_labels l ON l.comment_id = c.id
      WHERE c.video_id = ${videoId}
    `);
    const input: CommentLabelInput[] = comments.map((c) => ({
      id: c.id,
      parentId: c.parent_id,
      replyLevel: c.reply_level,
      authorIsCreator: c.author_is_creator,
      isHearted: c.is_hearted,
      likeCount: c.like_count,
      text: c.text,
    }));
    const only = new Set(comments.filter((c) => !c.labelled).map((c) => c.id));
    return buildCommentLabelChunks(
      { channelTitle: meta?.channel_title ?? null, title: meta?.title ?? null, summary: meta?.summary ?? "" },
      input,
      { only },
    );
  }

  let budgetHit = false;
  let refused = "";
  const inFlightEstimate = () => state.pending.reduce((s, p) => s + p.estCost, 0);
  // Chunks built for a video that didn't fit into the last batch.
  let carry: PendingChunk[] = [];
  let carryPrompts: string[] = [];

  /** Build and submit one batch from the head of the queue; false when nothing was sent. */
  async function submitNext(): Promise<boolean> {
    const requests: Anthropic.Messages.BatchCreateParams.Request[] = [];
    const chunks: PendingChunk[] = [];
    const ests: number[] = [];
    const takenVideos: string[] = [];
    let bytes = 0;
    const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
    const add = (chunk: PendingChunk, prompt: string): boolean => {
      const inTok = (COMMENT_LABEL_SYSTEM.length + prompt.length) / CHARS_PER_TOKEN + SCHEMA_OVERHEAD_TOKENS;
      const est = batchCost(MODEL, inTok, chunk.ids.length * OUTPUT_TOKENS_PER_COMMENT);
      if (spent + inFlightEstimate() + sum(ests) + est > BUDGET_USD) {
        budgetHit = true;
        return false;
      }
      requests.push({
        custom_id: `c${chunks.length}`,
        params: {
          model: MODEL,
          max_tokens: MAX_TOKENS,
          system: COMMENT_LABEL_SYSTEM,
          messages: [{ role: "user", content: prompt }],
          output_config: { effort: EFFORT, format: { type: "json_schema", schema: COMMENT_LABEL_SCHEMA as unknown as Record<string, unknown> } },
        },
      });
      chunks.push(chunk);
      ests.push(est);
      bytes += (prompt.length + COMMENT_LABEL_SYSTEM.length) * 2;
      return true;
    };

    // A video's chunks go into the same batch, so a video is either fully in flight or not.
    while (requests.length < BATCH_REQUESTS && bytes < MAX_BATCH_BYTES && !budgetHit) {
      let videoChunks = carry;
      let prompts = carryPrompts;
      if (!videoChunks.length) {
        const videoId = queue[0];
        if (!videoId) break;
        const built = await loadVideo(videoId);
        queue.shift();
        if (!built.length) continue;
        videoChunks = built.map((ch) => ({ videoId, ids: ch.ids }));
        prompts = built.map((ch) => ch.prompt);
      }
      if (requests.length && requests.length + videoChunks.length > BATCH_REQUESTS) {
        carry = videoChunks;
        carryPrompts = prompts;
        break;
      }
      const before = requests.length;
      const ok = videoChunks.every((ch, i) => add(ch, prompts[i]!));
      if (!ok) {
        // Over budget: undo this video's partial requests and keep it for later.
        requests.length = before;
        chunks.length = before;
        ests.length = before;
        carry = videoChunks;
        carryPrompts = prompts;
        break;
      }
      carry = [];
      carryPrompts = [];
      takenVideos.push(videoChunks[0]!.videoId);
    }
    if (!requests.length) return false;
    const estCost = sum(ests);
    let batch: Anthropic.Messages.MessageBatch;
    try {
      batch = await client.messages.batches.create({ requests });
    } catch (e) {
      queue.unshift(...takenVideos);
      refused = String(e);
      log.error(`batch not submitted, collecting the ${state.pending.length} in flight and stopping: ${refused}`);
      return false;
    }
    state.pending.push({ id: batch.id, chunks, estCost, submittedAt: new Date().toISOString() });
    saveState(state);
    const comments = chunks.reduce((n, c) => n + c.ids.length, 0);
    log.info(
      `batch ${batch.id} submitted: videos=${takenVideos.length} requests=${requests.length} comments=${comments} ` +
        `estimate=$${estCost.toFixed(2)} videos left=${queue.length + (carry.length ? 1 : 0)}`,
    );
    return true;
  }

  for (;;) {
    while (!budgetHit && !refused && state.pending.length < MAX_INFLIGHT && (queue.length || carry.length)) {
      if (!(await submitNext())) break;
    }
    if (!state.pending.length) break;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    for (const p of [...state.pending]) {
      const b = await client.messages.batches.retrieve(p.id);
      if (b.processing_status !== "ended") continue;
      await collect(p);
      state.pending = state.pending.filter((x) => x.id !== p.id);
      saveState(state);
      // Real costs replace the estimate, which may free budget for more batches.
      budgetHit = false;
    }
  }

  const failText = [...failures].map(([k, v]) => `${k}=${v}`).join(" ") || "none";
  log.info(
    `done: labelled=${saved} skipped=${skipped} failed requests: ${failText} spent=$${spent.toFixed(2)} ` +
      `videos left=${queue.length + (carry.length ? 1 : 0)}${budgetHit ? " (budget reached)" : ""}${refused ? " (submit refused)" : ""}`,
  );
  process.exit(refused ? 1 : 0);
}

main().catch((e) => {
  log.error(String(e));
  process.exit(1);
});
