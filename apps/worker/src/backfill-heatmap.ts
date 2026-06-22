/**
 * One-shot backfill: capture the "most replayed" heatmap for videos that don't
 * have a `video_heatmap` row yet. Mirrors what poll-stats does from the /next
 * payload, but on demand so you don't have to wait for the warm/cool poll
 * cadence (warm = hourly) to populate a video for testing/launch.
 *
 * Resumable: `all` only touches videos missing a row, so a re-run is cheap once
 * the corpus is done. A single <videoId> always refreshes.
 *
 * Run on the server:
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm --no-deps worker pnpm --filter @datenkrake/worker exec \
 *     tsx src/backfill-heatmap.ts [all|<videoId>] [limit]
 *
 * Args:
 *   <videoId>     capture just that video (always refreshes)
 *   all [limit]   capture all videos missing a heatmap row (optional cap)
 *   (no args)     same as `all`
 */
import { createDb, sql } from "@datenkrake/db";
import { next, extractHeatmap } from "@datenkrake/yt";
import { createLogger, env } from "@datenkrake/shared";

const log = createLogger("backfill-heatmap");

const CONCURRENCY = Number(process.env.BACKFILL_CONCURRENCY ?? 3);
const DELAY_MS = Number(process.env.BACKFILL_DELAY_MS ?? 250);
// Many videos legitimately have no heatmap (short/old/low-traffic), so "none" is
// normal and NOT a throttle signal. Only a run of hard fetch errors means the IP
// is being rate-limited — bail then so we don't hammer a blocked IP.
const FAIL_ABORT_AFTER = Number(process.env.BACKFILL_FAIL_ABORT ?? 40);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

type Outcome = "ok" | "none" | "fail";

async function captureOne(db: ReturnType<typeof createDb>, videoId: string): Promise<Outcome> {
  let nextJson: unknown;
  try {
    nextJson = await next(videoId);
  } catch (e) {
    log.warn(`next ${videoId} failed: ${String(e)}`);
    return "fail";
  }
  const markers = extractHeatmap(nextJson);
  if (!markers || markers.length === 0) return "none";

  const last = markers[markers.length - 1]!;
  const durationMs = last.startMs + last.durationMs;
  await db.execute(sql`
    INSERT INTO video_heatmap (video_id, markers, duration_ms, captured_at)
    VALUES (${videoId}, ${JSON.stringify(markers)}::jsonb, ${durationMs}, now())
    ON CONFLICT (video_id) DO UPDATE
      SET markers = excluded.markers,
          duration_ms = excluded.duration_ms,
          captured_at = now()
  `);
  return "ok";
}

async function main(): Promise<void> {
  const db = createDb(env.DATABASE_URL());

  const arg = process.argv[2];
  const limitArg = process.argv[3];

  let ids: string[];
  if (arg && arg !== "all") {
    ids = [arg];
  } else {
    // Videos with no heatmap row yet (resumable).
    const limit = limitArg ? Math.max(1, parseInt(limitArg, 10)) : null;
    const rows = await db.execute<{ id: string }>(sql`
      SELECT v.id
      FROM videos v
      LEFT JOIN video_heatmap h ON h.video_id = v.id
      WHERE h.video_id IS NULL
      ORDER BY v.published_at DESC NULLS LAST
      ${limit ? sql`LIMIT ${limit}` : sql``}
    `);
    ids = rows.map((r) => r.id);
  }

  log.info(`backfilling heatmaps for ${ids.length} video(s)`);

  let ok = 0;
  let none = 0;
  let fail = 0;
  let cursor = 0;
  let consecutiveFail = 0;
  let aborted = false;

  async function worker(): Promise<void> {
    while (cursor < ids.length && !aborted) {
      const id = ids[cursor++]!;
      const res = await captureOne(db, id);
      if (res === "ok") ok++;
      else if (res === "none") none++;
      else fail++;

      if (res === "fail") {
        consecutiveFail++;
        if (consecutiveFail >= FAIL_ABORT_AFTER) {
          aborted = true;
          log.warn(
            `aborting: ${consecutiveFail} consecutive fetch failures ` +
              `(YouTube is likely rate-limiting this IP). Re-run later to resume.`,
          );
          break;
        }
      } else {
        consecutiveFail = 0;
      }

      const done = ok + none + fail;
      if (done % 100 === 0) {
        log.info(`progress ${done}/${ids.length} (ok=${ok} none=${none} fail=${fail})`);
      }
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  log.info(`done${aborted ? " (aborted: throttled)" : ""}: ok=${ok} none=${none} fail=${fail} of ${ids.length}`);
  process.exit(aborted ? 2 : 0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
