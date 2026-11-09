/**
 * On-demand LLM analysis backfill for the kiosk.
 *
 * Analyses the most recent N NON-LIVESTREAM videos UNDER 1H of each channel (or
 * one channel) using data already in the DB (transcript + description +
 * comments) and writes the result into analysis_llm_video. Manual /
 * cost-controlled — NOT wired into the scheduler.
 *
 * Routes to Anthropic (claude-*) or OpenRouter (slug with a "/", e.g.
 * deepseek/deepseek-chat-v3.1) based on LLM_MODEL.
 *
 * Run on the server (DeepSeek, all channels, 10 in parallel, skip existing):
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm \
 *     -v /opt/datenkrake/packages/analysis/src/llm.ts:/app/packages/analysis/src/llm.ts \
 *     -v /opt/datenkrake/apps/worker/src/backfill-llm.ts:/app/apps/worker/src/backfill-llm.ts \
 *     -v /opt/datenkrake/apps/worker/src/jobs/analyze-llm-video.ts:/app/apps/worker/src/jobs/analyze-llm-video.ts \
 *     -e LLM_MODEL=deepseek/deepseek-chat-v3.1 -e LLM_CONCURRENCY=10 \
 *     worker pnpm --filter @datenkrake/worker exec tsx src/backfill-llm.ts all 10
 *
 * Target: a channel id, "all" (last N per channel) or "recent" (the N newest videos
 * without an analysis, across all channels).
 * Defaults: channel UCM1jNA8DM90LE4ywxBe8RmA, last 5 videos, concurrency 4.
 * Env: LLM_MODEL, LLM_CONCURRENCY, LLM_FORCE=1 to re-analyse existing, LLM_BUDGET_USD,
 * LLM_SHARD=i/n (recent only) to split the backlog between parallel runs.
 */
import { createDb, channels, videos, sql } from "@datenkrake/db";
import { env, createLogger } from "@datenkrake/shared";
import { analyzeLlmVideo } from "./jobs/analyze-llm-video.js";

const log = createLogger("backfill-llm");

const TARGET = process.argv[2] ?? "UCM1jNA8DM90LE4ywxBe8RmA";
const COUNT = Number(process.argv[3] ?? 5);
const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";
const CONCURRENCY = Math.max(1, Number(process.env.LLM_CONCURRENCY ?? 4));
const FORCE = process.env.LLM_FORCE === "1";
// Stop starting new calls once this many dollars are spent (0 = no limit). Calls already
// in flight still finish, so the overshoot is at most CONCURRENCY calls.
const BUDGET_USD = Number(process.env.LLM_BUDGET_USD ?? 0);
// "i/n": only videos whose id hashes to shard i of n, so parallel runs never pick the same video.
const [SHARD_I, SHARD_N] = (process.env.LLM_SHARD ?? "0/1").split("/").map(Number) as [number, number];
const MAX_DURATION_S = 3600; // only videos under 1 hour
// Optional scope limits (0 = unlimited).
const MAX_AGE_YEARS = Number(process.env.LLM_MAX_AGE_YEARS ?? 0); // only videos newer than N years
const MAX_CHANNELS = Number(process.env.LLM_MAX_CHANNELS ?? 0); // only the N biggest channels (TARGET=all)

/** Most recent N non-livestream videos under 1h (and < MAX_AGE_YEARS old) for a channel. */
async function recentVideoIds(db: ReturnType<typeof createDb>, channelId: string, n: number): Promise<string[]> {
  const ageClause = MAX_AGE_YEARS > 0 ? sql`AND published_at >= now() - make_interval(years => ${MAX_AGE_YEARS})` : sql``;
  const rows = await db.execute<{ id: string }>(sql`
    SELECT id FROM ${videos}
    WHERE channel_id = ${channelId}
      AND was_livestream = false
      AND duration_s IS NOT NULL
      AND duration_s < ${MAX_DURATION_S}
      ${ageClause}
    ORDER BY published_at DESC NULLS LAST, first_seen_at DESC
    LIMIT ${n}
  `);
  return rows.map((r) => r.id);
}

/** Run `worker` over `items` with at most `limit` in flight at once. */
async function pool<T>(items: T[], limit: number, worker: (item: T) => Promise<void>): Promise<void> {
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await worker(items[idx]!);
    }
  });
  await Promise.all(runners);
}

async function main(): Promise<void> {
  const openrouter = MODEL.includes("/");
  if (openrouter && !process.env.OPENROUTER_API_KEY) {
    log.error("OPENROUTER_API_KEY not set; aborting.");
    process.exit(1);
  }
  if (!openrouter && !process.env.ANTHROPIC_API_KEY) {
    log.error("ANTHROPIC_API_KEY not set; aborting.");
    process.exit(1);
  }
  const db = createDb(env.DATABASE_URL());

  let channelIds: string[];
  if (TARGET === "recent") {
    channelIds = [];
  } else if (TARGET === "all") {
    // Biggest channels first (latest subscriber snapshot) so the most important
    // data lands first and a resumed/interrupted run has the big channels done.
    const rows = await db.execute<{ id: string }>(sql`
      SELECT c.id FROM ${channels} c
      LEFT JOIN LATERAL (
        SELECT subscribers FROM channel_stats WHERE channel_id = c.id ORDER BY observed_at DESC LIMIT 1
      ) cs ON true
      ORDER BY cs.subscribers DESC NULLS LAST, c.id
    `);
    channelIds = rows.map((r) => r.id);
    if (MAX_CHANNELS > 0) channelIds = channelIds.slice(0, MAX_CHANNELS);
  } else {
    channelIds = [TARGET];
  }

  // Resolve the target video set first (per-channel last N), then process the
  // flattened list with a global concurrency pool.
  const targets: string[] = [];
  if (TARGET === "recent") {
    const rows = await db.execute<{ id: string }>(sql`
      SELECT v.id FROM ${videos} v
      LEFT JOIN analysis_llm_video a ON a.video_id = v.id
      WHERE a.video_id IS NULL
        AND v.was_livestream = false
        AND v.duration_s IS NOT NULL
        AND v.duration_s < ${MAX_DURATION_S}
        AND mod(abs(hashtext(v.id)), ${SHARD_N}) = ${SHARD_I}
      ORDER BY v.published_at DESC NULLS LAST, v.first_seen_at DESC
      LIMIT ${COUNT}
    `);
    targets.push(...rows.map((r) => r.id));
  } else {
    for (const channelId of channelIds) {
      const ids = await recentVideoIds(db, channelId, COUNT);
      targets.push(...ids);
    }
  }

  log.info(`backfill model=${MODEL} force=${FORCE} concurrency=${CONCURRENCY} budget=$${BUDGET_USD || "none"} shard=${SHARD_I}/${SHARD_N} channels=${channelIds.length} targets=${targets.length}`);

  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let done = 0;
  let totalCost = 0;
  let overBudget = 0;

  await pool(targets, CONCURRENCY, async (id) => {
    if (BUDGET_USD > 0 && totalCost >= BUDGET_USD) {
      overBudget++;
      return;
    }
    const res = await analyzeLlmVideo(db, id, { model: MODEL, force: FORCE });
    done++;
    if (res.ok) {
      ok++;
      totalCost += res.cost;
    } else if (res.reason === "exists" || res.reason === "no-input") {
      skipped++;
    } else {
      failed++;
      log.warn(`  ${id}: ${res.reason}`);
    }
    if (done % 10 === 0 || done === targets.length) {
      log.info(`progress ${done}/${targets.length} ok=${ok} skipped=${skipped} failed=${failed} cost=$${totalCost.toFixed(4)}`);
    }
  });

  log.info(`done: ok=${ok} skipped=${skipped} failed=${failed} notStarted(budget)=${overBudget} totalCost=${totalCost.toFixed(4)}`);
  process.exit(0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
