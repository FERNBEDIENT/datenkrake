/**
 * On-demand "sponsor deep-dive" LLM backfill for the kiosk.
 *
 * Seeds the brand list from the external ad reads of the TOP_CHANNELS biggest
 * channels (latest subscriber snapshot), then for each distinct brand runs one
 * LLM pass over ALL comments across every channel that name the brand plus the
 * brand's ad-read videos, writing the synthesis into analysis_llm_sponsor.
 * Manual / cost-controlled — NOT wired into the scheduler.
 *
 * Routes to Anthropic (claude-*) or OpenRouter (slug with a "/") via LLM_MODEL,
 * matching the per-video pass.
 *
 * Run on the server (DeepSeek, top 3 channels, 4 in parallel, skip existing):
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm \
 *     -v /opt/datenkrake/packages/analysis/src/llm-sponsor.ts:/app/packages/analysis/src/llm-sponsor.ts \
 *     -v /opt/datenkrake/apps/worker/src/backfill-llm-sponsors.ts:/app/apps/worker/src/backfill-llm-sponsors.ts \
 *     -v /opt/datenkrake/apps/worker/src/jobs/analyze-llm-sponsor.ts:/app/apps/worker/src/jobs/analyze-llm-sponsor.ts \
 *     -e LLM_MODEL=deepseek/deepseek-chat-v3.1 -e LLM_CONCURRENCY=4 \
 *     worker pnpm --filter @datenkrake/worker exec tsx src/backfill-llm-sponsors.ts
 *
 * Args: [topChannels=3]. Env: LLM_MODEL, LLM_CONCURRENCY, LLM_FORCE=1, LLM_TOP_CHANNELS, LLM_BUDGET_USD.
 */
import { createDb, sql } from "@datenkrake/db";
import { env, createLogger } from "@datenkrake/shared";
import { analyzeLlmSponsor } from "./jobs/analyze-llm-sponsor.js";

const log = createLogger("backfill-llm-sponsors");

// 0 = seed brands from ALL channels (default); >0 = only the N biggest channels.
const TOP_CHANNELS = Math.max(0, Number(process.argv[2] ?? process.env.LLM_TOP_CHANNELS ?? 0));
const MODEL = process.env.LLM_MODEL ?? "claude-haiku-4-5";
const CONCURRENCY = Math.max(1, Number(process.env.LLM_CONCURRENCY ?? 4));
const FORCE = process.env.LLM_FORCE === "1";
// Stop starting new calls once this many dollars are spent (0 = no limit). Calls already
// in flight still finish, so the overshoot is at most CONCURRENCY calls.
const BUDGET_USD = Number(process.env.LLM_BUDGET_USD ?? 0);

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

  // The brand set is seeded from channels' external ad reads. By default we draw from
  // ALL channels (TOP_CHANNELS=0); pass a positive N to restrict to the N biggest
  // channels by latest subscriber snapshot. Either way, each brand is analysed ONCE,
  // aggregating its videos + comments across every channel (the unit is the brand,
  // not the channel).
  let channelFilter = sql``;
  let scopeLabel = "all channels";
  if (TOP_CHANNELS > 0) {
    const chanRows = await db.execute<{ id: string }>(sql`
      SELECT c.id FROM channels c
      LEFT JOIN LATERAL (
        SELECT subscribers FROM channel_stats WHERE channel_id = c.id ORDER BY observed_at DESC LIMIT 1
      ) cs ON true
      ORDER BY cs.subscribers DESC NULLS LAST, c.id
      LIMIT ${TOP_CHANNELS}
    `);
    const channelIds = chanRows.map((r) => r.id);
    if (channelIds.length === 0) {
      log.error("no channels found; aborting.");
      process.exit(1);
    }
    channelFilter = sql`AND v.channel_id = ANY(${channelIds})`;
    scopeLabel = `top ${channelIds.length} channels`;
  }

  // Distinct external brands (>=3 chars), busiest first.
  const brandRows = await db.execute<{ brand_key: string; brand: string; reads: number }>(sql`
    SELECT lower(NULLIF(trim(s->>'sponsor'), '')) AS brand_key,
      max(NULLIF(trim(s->>'sponsor'), '')) AS brand,
      count(*)::int AS reads
    FROM analysis_llm_video a
    JOIN videos v ON v.id = a.video_id
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.data->'adSegments', '[]'::jsonb)) s
    WHERE NULLIF(trim(s->>'sponsor'), '') IS NOT NULL
      AND COALESCE((s->>'isOwnProduct')::boolean, false) = false
      ${channelFilter}
    GROUP BY lower(NULLIF(trim(s->>'sponsor'), ''))
    HAVING char_length(max(NULLIF(trim(s->>'sponsor'), ''))) >= 3
    ORDER BY count(*) DESC
  `);

  log.info(`sponsor backfill model=${MODEL} force=${FORCE} concurrency=${CONCURRENCY} budget=$${BUDGET_USD || "none"} scope=${scopeLabel} brands=${brandRows.length}`);

  let ok = 0;
  let skipped = 0;
  let failed = 0;
  let done = 0;
  let totalCost = 0;
  let overBudget = 0;

  await pool(brandRows, CONCURRENCY, async (b) => {
    if (BUDGET_USD > 0 && totalCost >= BUDGET_USD) {
      overBudget++;
      return;
    }
    const res = await analyzeLlmSponsor(db, b.brand_key, b.brand, { model: MODEL, force: FORCE });
    done++;
    if (res.ok) {
      ok++;
      totalCost += res.cost;
    } else if (res.reason === "exists" || res.reason === "no-input") {
      skipped++;
    } else {
      failed++;
      log.warn(`  ${b.brand}: ${res.reason}`);
    }
    if (done % 5 === 0 || done === brandRows.length) {
      log.info(`progress ${done}/${brandRows.length} ok=${ok} skipped=${skipped} failed=${failed} cost=$${totalCost.toFixed(4)}`);
    }
  });

  log.info(`done: ok=${ok} skipped=${skipped} failed=${failed} notStarted(budget)=${overBudget} totalCost=${totalCost.toFixed(4)}`);
  process.exit(0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
