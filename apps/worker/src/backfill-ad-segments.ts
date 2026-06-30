/**
 * One-shot backfill: capture ad/sponsor positions (SponsorBlock + transcript) for
 * videos that don't have a `video_ad_segments` row yet. Mirrors what the scheduler
 * does, but on demand so you don't have to wait for the gentle per-tick backfill to
 * populate the channel "Typische Wiederholungs-Kurve" ad overlay.
 *
 * Resumable: `all` only touches videos missing a row, so a re-run is cheap once the
 * corpus is done. A single <videoId> always refreshes. Only videos with a transcript
 * are eligible (the broad-coverage source needs something to scan).
 *
 * Run on the server:
 *   docker compose -f infra/compose.prod.yml --env-file .env \
 *     run --rm --no-deps worker pnpm --filter @datenkrake/worker exec \
 *     tsx src/backfill-ad-segments.ts [all|<videoId>] [limit]
 */
import { createDb, sql } from "@datenkrake/db";
import { createLogger, env } from "@datenkrake/shared";
import { pollAdSegments } from "./jobs/poll-ad-segments.js";

const log = createLogger("backfill-ad-segments");

const CONCURRENCY = Number(process.env.BACKFILL_CONCURRENCY ?? 3);
const DELAY_MS = Number(process.env.BACKFILL_DELAY_MS ?? 250);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function main(): Promise<void> {
  const db = createDb(env.DATABASE_URL());

  const arg = process.argv[2];
  const limitArg = process.argv[3];

  let ids: string[];
  if (arg && arg !== "all") {
    ids = [arg];
  } else {
    const limit = limitArg ? Math.max(1, parseInt(limitArg, 10)) : null;
    const rows = await db.execute<{ id: string }>(sql`
      SELECT v.id
      FROM videos v
      JOIN transcripts t ON t.video_id = v.id AND t.no_transcript = false
      LEFT JOIN video_ad_segments a ON a.video_id = v.id
      WHERE a.video_id IS NULL
      ORDER BY v.published_at DESC NULLS LAST
      ${limit ? sql`LIMIT ${limit}` : sql``}
    `);
    ids = rows.map((r) => r.id);
  }

  log.info(`backfilling ad segments for ${ids.length} video(s)`);

  let ok = 0;
  let fail = 0;
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < ids.length) {
      const id = ids[cursor++]!;
      try {
        await pollAdSegments(db, id);
        ok++;
      } catch (e) {
        fail++;
        log.warn(`ad-segments ${id} failed: ${String(e)}`);
      }
      const done = ok + fail;
      if (done % 100 === 0) log.info(`progress ${done}/${ids.length} (ok=${ok} fail=${fail})`);
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  log.info(`done: ok=${ok} fail=${fail} of ${ids.length}`);
  process.exit(0);
}

main().catch((e) => {
  log.error(`fatal: ${String(e)}`);
  process.exit(1);
});
