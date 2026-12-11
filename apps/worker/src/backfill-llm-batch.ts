/**
 * Backfill analysis_llm_video for every video that has none, through Anthropic's
 * Message Batches API (half the normal price, results within 24 h, usually within
 * the hour).
 *
 * Claude can't take the whole LLM_VIDEO_SCHEMA as one structured output, so each
 * video becomes two requests with the same prompt, one per LLM_VIDEO_SCHEMA_PARTS
 * entry; the two halves are merged into one row. A video is only saved when both
 * halves came back.
 *
 * Long videos first, Shorts last, newest first within each. Batches still open are
 * kept in a state file, so a restart with the same file collects them instead of
 * paying for the same videos again.
 *
 * Run on the server (needs the DB):
 *   sudo docker compose -f infra/compose.prod.yml --env-file .env run --rm \
 *     -v /var/lib/datenkrake/llm-batches:/state -e LLM_BATCH_STATE=/state/batches.json \
 *     -e LLM_BUDGET_USD=60 worker pnpm --filter @datenkrake/worker exec tsx src/backfill-llm-batch.ts
 *
 * Env: LLM_MODEL (default claude-haiku-5-5), LLM_EFFORT (default medium),
 * LLM_BUDGET_USD (default 20; batches in flight count with their estimate),
 * LLM_LIMIT (max videos, 0 = all), LLM_BATCH_VIDEOS (videos per batch, default 400),
 * LLM_MAX_INFLIGHT (open batches at once, default 4), LLM_BATCH_STATE.
 */
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { createDb, analysisLlmVideo, sql } from "@datenkrake/db";
import { LLM_VIDEO_SYSTEM, LLM_VIDEO_SCHEMA_PARTS, maskLlmVideoData } from "@datenkrake/analysis";
import { env, createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import { loadCommenterMasker, loadLlmVideoPrompt } from "./jobs/llm-video-input.js";

const log = createLogger("backfill-llm-batch");

const MODEL = process.env.LLM_MODEL ?? "claude-haiku-5-5";
const EFFORT = (process.env.LLM_EFFORT ?? "medium") as Anthropic.OutputConfig["effort"];
const MAX_TOKENS = Number(process.env.LLM_MAX_TOKENS ?? 16000);
const BUDGET_USD = Number(process.env.LLM_BUDGET_USD ?? 20);
const LIMIT = Number(process.env.LLM_LIMIT ?? 0);
const BATCH_VIDEOS = Math.max(1, Number(process.env.LLM_BATCH_VIDEOS ?? 400));
const MAX_INFLIGHT = Math.max(1, Number(process.env.LLM_MAX_INFLIGHT ?? 4));
const STATE_FILE = process.env.LLM_BATCH_STATE ?? "llm-batches.json";
const POLL_MS = 60_000;
// The API takes at most 256 MB per batch; stay well below it.
const MAX_BATCH_BYTES = 150 * 1024 * 1024;

// $ per 1M tokens at normal rates; batches cost half. Haiku 5.5 prompts over 100K
// tokens are billed at the long rate.
const PRICING: Record<string, { in: number; out: number; longIn?: number; longOut?: number }> = {
  "claude-haiku-5-5": { in: 0.1, out: 0.5, longIn: 0.5, longOut: 2.5 },
  "claude-sonnet-5-5": { in: 2.0, out: 10.0 },
  "claude-opus-5-5": { in: 4.0, out: 20.0 },
};
const BATCH_DISCOUNT = 0.5;
// Estimate before sending: ~3 characters per token for German text, plus the schema
// the API adds, and a typical half-analysis as output. Corrected by real usage later.
const CHARS_PER_TOKEN = 3;
const SCHEMA_OVERHEAD_TOKENS = 1500;
const EST_OUTPUT_TOKENS = 3500;

function batchCost(model: string, inputTokens: number, outputTokens: number): number {
  const p = PRICING[model];
  if (!p) return 0;
  const long = p.longIn !== undefined && inputTokens > 100_000;
  const inRate = long ? p.longIn! : p.in;
  const outRate = long ? p.longOut! : p.out;
  return (BATCH_DISCOUNT * (inputTokens * inRate + outputTokens * outRate)) / 1e6;
}

type Pending = { id: string; videoIds: string[]; estCost: number; submittedAt: string };
type State = { pending: Pending[] };

function loadState(): State {
  if (!existsSync(STATE_FILE)) return { pending: [] };
  return JSON.parse(readFileSync(STATE_FILE, "utf8")) as State;
}

function saveState(state: State): void {
  writeFileSync(`${STATE_FILE}.tmp`, JSON.stringify(state, null, 2));
  renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
}

const customId = (part: number, videoId: string) => `p${part}_${videoId}`;
const CUSTOM_ID = /^p(\d+)_(.+)$/;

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
  let ok = 0;
  let noInput = 0;
  const failures = new Map<string, number>();
  const fail = (reason: string) => failures.set(reason, (failures.get(reason) ?? 0) + 1);

  async function collect(p: Pending): Promise<void> {
    const halves = new Map<string, unknown[]>();
    const models = new Map<string, string>();
    const failed = new Map<string, string>();
    let cost = 0;
    for await (const r of await client.messages.batches.results(p.id)) {
      const m = CUSTOM_ID.exec(r.custom_id);
      if (!m) continue;
      const part = Number(m[1]);
      const videoId = m[2]!;
      if (r.result.type !== "succeeded") {
        failed.set(videoId, r.result.type === "errored" ? `errored:${r.result.error.error.type}` : r.result.type);
        continue;
      }
      const msg = r.result.message;
      cost += batchCost(msg.model, msg.usage.input_tokens, msg.usage.output_tokens);
      if (msg.stop_reason !== "end_turn") {
        failed.set(videoId, `stop:${msg.stop_reason}`);
        continue;
      }
      const text = msg.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
      try {
        const list = halves.get(videoId) ?? [];
        list[part] = JSON.parse(text ?? "");
        halves.set(videoId, list);
        models.set(videoId, msg.model);
      } catch {
        failed.set(videoId, "bad-json");
      }
    }

    let saved = 0;
    for (const [videoId, list] of halves) {
      if (failed.has(videoId)) continue;
      if (LLM_VIDEO_SCHEMA_PARTS.some((_, i) => !list[i])) {
        failed.set(videoId, "missing-part");
        continue;
      }
      const data = maskLlmVideoData(sanitizeForJsonb(Object.assign({}, ...list)), await loadCommenterMasker(db, videoId));
      const model = models.get(videoId)!;
      await db
        .insert(analysisLlmVideo)
        .values({ videoId, model, data })
        .onConflictDoUpdate({ target: analysisLlmVideo.videoId, set: { data, model, generatedAt: new Date() } });
      saved++;
    }
    for (const reason of failed.values()) fail(reason);
    spent += cost;
    ok += saved;
    log.info(
      `batch ${p.id} collected: saved=${saved} failed=${failed.size} cost=$${cost.toFixed(2)} ` +
        `(estimate $${p.estCost.toFixed(2)}) total ok=${ok} spent=$${spent.toFixed(2)}`,
    );
  }

  // Videos without an analysis, minus those already in an open batch.
  const inFlight = new Set(state.pending.flatMap((p) => p.videoIds));
  const rows = await db.execute<{ id: string }>(sql`
    SELECT v.id FROM videos v
    LEFT JOIN analysis_llm_video a ON a.video_id = v.id
    WHERE a.video_id IS NULL
    ORDER BY v.is_short ASC, v.published_at DESC NULLS LAST, v.first_seen_at DESC
  `);
  const queue = rows.map((r) => r.id).filter((id) => !inFlight.has(id));
  if (LIMIT > 0) queue.length = Math.min(queue.length, LIMIT);
  log.info(
    `model=${MODEL} effort=${EFFORT} budget=$${BUDGET_USD} queue=${queue.length} ` +
      `resuming=${state.pending.length} batches state=${STATE_FILE}`,
  );

  let budgetHit = false;
  // Set when the API refuses a new batch (e.g. the account's spend limit). Batches already
  // in flight are still collected; nothing new is submitted for the rest of the run.
  let refused = "";
  const inFlightEstimate = () => state.pending.reduce((s, p) => s + p.estCost, 0);

  /** Build and submit one batch from the head of the queue; false when nothing was sent. */
  async function submitNext(): Promise<boolean> {
    const requests: Anthropic.Messages.BatchCreateParams.Request[] = [];
    const videoIds: string[] = [];
    let estCost = 0;
    let bytes = 0;
    while (queue.length && videoIds.length < BATCH_VIDEOS && bytes < MAX_BATCH_BYTES) {
      const videoId = queue[0]!;
      const user = await loadLlmVideoPrompt(db, videoId);
      if (!user) {
        queue.shift();
        noInput++;
        continue;
      }
      const inTokens = (LLM_VIDEO_SYSTEM.length + user.length) / CHARS_PER_TOKEN + SCHEMA_OVERHEAD_TOKENS;
      const est = LLM_VIDEO_SCHEMA_PARTS.length * batchCost(MODEL, inTokens, EST_OUTPUT_TOKENS);
      if (spent + inFlightEstimate() + estCost + est > BUDGET_USD) {
        budgetHit = true;
        break;
      }
      queue.shift();
      LLM_VIDEO_SCHEMA_PARTS.forEach((schema, part) => {
        requests.push({
          custom_id: customId(part, videoId),
          params: {
            model: MODEL,
            max_tokens: MAX_TOKENS,
            system: LLM_VIDEO_SYSTEM,
            messages: [{ role: "user", content: user }],
            output_config: { effort: EFFORT, format: { type: "json_schema", schema } },
          },
        });
      });
      videoIds.push(videoId);
      estCost += est;
      bytes += LLM_VIDEO_SCHEMA_PARTS.length * (user.length + LLM_VIDEO_SYSTEM.length) * 2;
    }
    if (!requests.length) return false;
    let batch: Anthropic.Messages.MessageBatch;
    try {
      batch = await client.messages.batches.create({ requests });
    } catch (e) {
      queue.unshift(...videoIds);
      refused = String(e);
      log.error(`batch not submitted, collecting the ${state.pending.length} in flight and stopping: ${refused}`);
      return false;
    }
    state.pending.push({ id: batch.id, videoIds, estCost, submittedAt: new Date().toISOString() });
    saveState(state);
    log.info(`batch ${batch.id} submitted: videos=${videoIds.length} estimate=$${estCost.toFixed(2)} queue left=${queue.length}`);
    return true;
  }

  for (;;) {
    while (!budgetHit && !refused && state.pending.length < MAX_INFLIGHT && queue.length) {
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
    `done: ok=${ok} noInput=${noInput} failed: ${failText} spent=$${spent.toFixed(2)} ` +
      `left in queue=${queue.length}${budgetHit ? " (budget reached)" : ""}${refused ? " (submit refused)" : ""}`,
  );
  process.exit(refused ? 1 : 0);
}

main().catch((e) => {
  log.error(String(e));
  process.exit(1);
});
