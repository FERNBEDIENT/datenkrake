// One-off backfill of thumbnail image features.
//   COLOR_ONLY=1 → fast colour pass (sharp only) so the map can be rebuilt now.
//   (default)    → full pass (colour + faces + OCR), slower.
// Run: docker compose -f infra/compose.prod.yml --env-file .env run --rm \
//        -e COLOR_ONLY=1 backfill-thumb-images
import { createDb, sql } from "@datenkrake/db";
import { createLogger, env } from "@datenkrake/shared";
import { analyzeThumbColorOnly, analyzeThumbImage } from "./jobs/analyze-thumb-image.js";

const log = createLogger("backfill-thumb-images");
const db = createDb(env.DATABASE_URL());

const colorOnly = process.env.COLOR_ONLY === "1";
const limit = parseInt(process.env.LIMIT ?? "100000", 10);

const where = colorOnly ? sql`tf.video_id IS NULL` : sql`tf.video_id IS NULL OR tf.data->>'phase' = 'color'`;
const rows = await db.execute<{ id: string }>(sql`
  SELECT v.id
  FROM videos v
  JOIN (SELECT DISTINCT video_id FROM thumbnails) t ON t.video_id = v.id
  LEFT JOIN thumbnail_features tf ON tf.video_id = v.id
  WHERE ${where}
  ORDER BY v.id
  LIMIT ${limit}
`);

log.info(`backfill ${rows.length} thumbnails (colorOnly=${colorOnly})`);
let done = 0;
const t0 = Date.now();
for (const r of rows) {
  try {
    if (colorOnly) await analyzeThumbColorOnly(db, r.id);
    else await analyzeThumbImage(db, r.id);
  } catch (e) {
    log.warn(`${r.id} failed: ${String(e)}`);
  }
  if (++done % 200 === 0) log.info(`  ${done}/${rows.length} (${Math.round(done / ((Date.now() - t0) / 1000))}/s)`);
}
log.info(`done ${done}/${rows.length} in ${Math.round((Date.now() - t0) / 1000)}s`);
process.exit(0);
