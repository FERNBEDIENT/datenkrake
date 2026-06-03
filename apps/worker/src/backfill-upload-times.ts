/**
 * One-shot backfill: fetch the exact publish/upload timestamps for every video
 * that is still missing `uploaded_at` and write both `published_at` and
 * `uploaded_at`.
 *
 * Both microformat fields (`publishDate` / `uploadDate`) are full ISO-8601
 * timestamps with time + timezone, so this fills in the precise upload moment
 * rather than a date-only value. Safe to re-run: it only touches videos whose
 * `uploaded_at` is still NULL, so a second run is cheap once the corpus is done.
 *
 * Run on the server:
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm backfill-upload-times
 * or directly:
 *   pnpm --filter @datenkrake/worker exec tsx src/backfill-upload-times.ts
 */
import { createDb, videos, eq, sql, isNull } from "@datenkrake/db";
import { player } from "@datenkrake/yt";
import { createLogger, env } from "@datenkrake/shared";

const log = createLogger("backfill-upload-times");

// Anonymous InnerTube /player throttles per-IP under sustained load: once tripped
// it returns playabilityStatus=LOGIN_REQUIRED with no microformat (looks like a
// "skip"). Keep the request rate low (~6/s) and bail out early on a run of
// throttled responses instead of hammering a blocked IP.
const CONCURRENCY = Number(process.env.BACKFILL_CONCURRENCY ?? 2);
const DELAY_MS = Number(process.env.BACKFILL_DELAY_MS ?? 300);
const THROTTLE_ABORT_AFTER = Number(process.env.BACKFILL_THROTTLE_ABORT ?? 60);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

type Outcome = "ok" | "skip" | "throttled" | "fail";

async function backfillOne(db: ReturnType<typeof createDb>, videoId: string): Promise<Outcome> {
  let p;
  try {
    p = await player(videoId);
  } catch (e) {
    log.warn(`player ${videoId} failed: ${String(e)}`);
    return "fail";
  }
  const mf = p.microformat?.playerMicroformatRenderer;
  const publishedAt = mf?.publishDate ? new Date(mf.publishDate) : null;
  const uploadedAt = mf?.uploadDate ? new Date(mf.uploadDate) : null;
  if (!publishedAt && !uploadedAt) {
    // No dates: either a genuinely undated/removed video, or the IP is being
    // throttled (LOGIN_REQUIRED). Distinguish so the caller can back off.
    const status = (p as { playabilityStatus?: { status?: string } }).playabilityStatus?.status;
    return status === "LOGIN_REQUIRED" || status === "ERROR" ? "throttled" : "skip";
  }

  await db
    .update(videos)
    .set({
      publishedAt: publishedAt ?? sql`${videos.publishedAt}`,
      uploadedAt: uploadedAt ?? sql`${videos.uploadedAt}`,
    })
    .where(eq(videos.id, videoId));
  return "ok";
}

async function main(): Promise<void> {
  const db = createDb(env.DATABASE_URL());

  const rows = await db
    .select({ id: videos.id })
    .from(videos)
    .where(isNull(videos.uploadedAt));

  const ids = rows.map((r) => r.id);
  log.info(`backfilling upload times for ${ids.length} video(s)`);

  let ok = 0;
  let skip = 0;
  let throttled = 0;
  let fail = 0;
  let cursor = 0;
  let consecutiveThrottle = 0;
  let aborted = false;

  async function worker(): Promise<void> {
    while (cursor < ids.length && !aborted) {
      const id = ids[cursor++]!;
      const res = await backfillOne(db, id);
      if (res === "ok") ok++;
      else if (res === "skip") skip++;
      else if (res === "throttled") throttled++;
      else fail++;

      if (res === "throttled") {
        consecutiveThrottle++;
        if (consecutiveThrottle >= THROTTLE_ABORT_AFTER) {
          aborted = true;
          log.warn(
            `aborting: ${consecutiveThrottle} consecutive throttled responses ` +
              `(YouTube is rate-limiting this IP). Re-run later to resume.`,
          );
          break;
        }
      } else {
        consecutiveThrottle = 0;
      }

      const done = ok + skip + throttled + fail;
      if (done % 100 === 0) {
        log.info(`progress ${done}/${ids.length} (ok=${ok} skip=${skip} throttled=${throttled} fail=${fail})`);
      }
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  log.info(`done${aborted ? " (aborted: throttled)" : ""}: ok=${ok} skip=${skip} throttled=${throttled} fail=${fail} of ${ids.length}`);
  process.exit(aborted ? 2 : 0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
