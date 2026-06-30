import { createDb, sql } from "@datenkrake/db";
import { fetchStoryboard, downloadStoryboardSheet } from "@datenkrake/yt";
import { createLogger, env } from "@datenkrake/shared";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const log = createLogger("poll-storyboard");

// Fetch a video's scrubber storyboard, mirror its sprite sheets to disk under the
// /thumbs tree, and record the grid geometry. Runs once per video (storyboards are
// effectively static once a video matures) for hot/popular videos only. Best-effort:
// any failure leaves the video without a row so a later tick can retry.
export async function pollStoryboard(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  let spec;
  try {
    spec = await fetchStoryboard(videoId);
  } catch (e) {
    log.warn(`storyboard ${videoId} failed: ${String(e)}`);
    return;
  }

  // No storyboard (Short / too fresh / non-playable): store a sentinel row so the
  // scheduler stops asking. The enqueue gate lets sentinels be retried after a week.
  if (!spec) {
    await db.execute(sql`
      INSERT INTO video_storyboard
        (video_id, level, frame_width, frame_height, cols, rows, interval_ms, total_frames, sheet_count, rel_dir, ext, captured_at)
      VALUES (${videoId}, 0, 0, 0, 0, 0, 0, 0, 0, '', '', now())
      ON CONFLICT (video_id) DO UPDATE SET sheet_count = 0, captured_at = now()
    `);
    log.info(`storyboard ${videoId}: none available (sentinel)`);
    return;
  }

  const relDir = `sb/${videoId}/L${spec.level}`;
  const absDir = join(env.THUMB_DIR(), relDir);
  await mkdir(absDir, { recursive: true });

  let ext = "jpg";
  for (let m = 0; m < spec.sheetUrls.length; m++) {
    const sheet = await downloadStoryboardSheet(spec.sheetUrls[m]!);
    ext = sheet.ext;
    await writeFile(join(absDir, `M${m}.${ext}`), sheet.bytes);
  }

  await db.execute(sql`
    INSERT INTO video_storyboard
      (video_id, level, frame_width, frame_height, cols, rows, interval_ms, total_frames, sheet_count, rel_dir, ext, captured_at)
    VALUES (
      ${videoId}, ${spec.level}, ${spec.frameWidth}, ${spec.frameHeight}, ${spec.cols}, ${spec.rows},
      ${spec.intervalMs}, ${spec.totalFrames}, ${spec.sheetCount}, ${relDir}, ${ext}, now()
    )
    ON CONFLICT (video_id) DO UPDATE SET
      level = excluded.level,
      frame_width = excluded.frame_width,
      frame_height = excluded.frame_height,
      cols = excluded.cols,
      rows = excluded.rows,
      interval_ms = excluded.interval_ms,
      total_frames = excluded.total_frames,
      sheet_count = excluded.sheet_count,
      rel_dir = excluded.rel_dir,
      ext = excluded.ext,
      captured_at = now()
  `);

  log.info(`storyboard ${videoId}: ${spec.sheetCount} sheets, ${spec.totalFrames} frames @ L${spec.level} (${ext})`);
}
