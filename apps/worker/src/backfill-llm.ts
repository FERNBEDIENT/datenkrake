/**
 * On-demand LLM (Claude) analysis backfill for the kiosk.
 *
 * Analyses the most recent N videos of one channel (or all channels) using the
 * data already in the DB (transcript + description + comments) and writes the
 * result into analysis_llm_video. Manual / cost-controlled — NOT wired into the
 * scheduler. Requires ANTHROPIC_API_KEY (read from the env / .env by the SDK).
 *
 * Run on the server:
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm worker node dist/backfill-llm.js [channelId|all] [count]
 * or locally (DB must be reachable):
 *   pnpm --filter @datenkrake/worker exec tsx src/backfill-llm.ts [channelId|all] [count]
 *
 * Defaults: channel UCM1jNA8DM90LE4ywxBe8RmA, last 5 videos.
 * Env: LLM_MODEL (default claude-haiku-4-5), LLM_FORCE=1 to re-analyse existing.
 */
import { createDb, channels, videos, sql } from "@datenkrake/db";
import { env, createLogger } from "@datenkrake/shared";
import { analyzeLlmVideo } from "./jobs/analyze-llm-video.js";

const log = createLogger("backfill-llm");

const TARGET = process.argv[2] ?? "UCM1jNA8DM90LE4ywxBe8RmA";
const COUNT = Number(process.argv[3] ?? 5);
const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";
const FORCE = process.env.LLM_FORCE === "1";

async function recentVideoIds(db: ReturnType<typeof createDb>, channelId: string, n: number): Promise<string[]> {
  const rows = await db.execute<{ id: string }>(sql`
    SELECT id FROM ${videos}
    WHERE channel_id = ${channelId}
    ORDER BY published_at DESC NULLS LAST, first_seen_at DESC
    LIMIT ${n}
  `);
  return rows.map((r) => r.id);
}

async function main(): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    log.error("ANTHROPIC_API_KEY not set; aborting.");
    process.exit(1);
  }
  const db = createDb(env.DATABASE_URL());

  let channelIds: string[];
  if (TARGET === "all") {
    const rows = await db.select({ id: channels.id }).from(channels);
    channelIds = rows.map((r) => r.id);
  } else {
    channelIds = [TARGET];
  }

  log.info(`backfill model=${MODEL} force=${FORCE} channels=${channelIds.length} countPerChannel=${COUNT}`);

  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let totalCost = 0;

  for (const channelId of channelIds) {
    const ids = await recentVideoIds(db, channelId, COUNT);
    log.info(`channel ${channelId}: ${ids.length} recent video(s)`);
    for (const id of ids) {
      const res = await analyzeLlmVideo(db, id, { model: MODEL, force: FORCE });
      if (res.ok) {
        ok++;
        totalCost += res.cost;
      } else if (res.reason === "exists" || res.reason === "no-input") {
        skipped++;
      } else {
        failed++;
        log.warn(`  ${id}: ${res.reason}`);
      }
    }
  }

  log.info(`done: ok=${ok} skipped=${skipped} failed=${failed} totalCost=$${totalCost.toFixed(4)}`);
  process.exit(0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
