// One-off: mask the commenters' names in every stored LLM video analysis.
// Analyses written before the prompt stopped sending author names quote them
// ("Kommentator blaumeise99 widerspricht"), and analysis_llm_video is public.
//
// First copies the table to archive.analysis_llm_video_names (once), then
// rewrites each row whose text changes. Safe to run again.
//
//   docker compose -f infra/compose.prod.yml --env-file .env run --rm scrub-llm-commenters
//   DRY_RUN=1 ... prints what would change without writing.
import { createDb, analysisLlmVideo, eq, sql } from "@datenkrake/db";
import { maskLlmVideoData } from "@datenkrake/analysis";
import { createLogger, env } from "@datenkrake/shared";
import { loadCommenterMasker } from "./jobs/llm-video-input.js";

const log = createLogger("scrub-llm-commenters");
const db = createDb(env.DATABASE_URL());
const dryRun = process.env.DRY_RUN === "1";

if (!dryRun) {
  await db.execute(sql`CREATE SCHEMA IF NOT EXISTS archive`);
  await db.execute(sql`REVOKE ALL ON SCHEMA archive FROM PUBLIC`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS archive.analysis_llm_video_names AS
    SELECT * FROM public.analysis_llm_video`);
}

const ids = (await db.select({ id: analysisLlmVideo.videoId }).from(analysisLlmVideo)).map((r) => r.id);
let changed = 0;
let shown = 0;
for (const [i, videoId] of ids.entries()) {
  const row = (await db.select().from(analysisLlmVideo).where(eq(analysisLlmVideo.videoId, videoId)))[0];
  if (!row) continue;
  const masked = maskLlmVideoData(row.data, await loadCommenterMasker(db, videoId));
  if (JSON.stringify(masked) === JSON.stringify(row.data)) continue;
  changed++;
  if (dryRun) {
    if (shown++ < 20) log.info(`${videoId}: ${diffSample(row.data, masked)}`);
  } else {
    await db.update(analysisLlmVideo).set({ data: masked }).where(eq(analysisLlmVideo.videoId, videoId));
  }
  if ((i + 1) % 1000 === 0) log.info(`${i + 1}/${ids.length} checked, ${changed} changed`);
}
log.info(`${dryRun ? "would change" : "changed"} ${changed} of ${ids.length} analyses`);
process.exit(0);

/** The first string that differs, before and after. */
function diffSample(a: unknown, b: unknown): string {
  if (typeof a === "string" && typeof b === "string") return a === b ? "" : `"${a}" -> "${b}"`;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of Object.keys(a)) {
      const d = diffSample((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
      if (d) return d;
    }
  }
  return "";
}
