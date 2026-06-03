import { readFile } from "node:fs/promises";
import { createDb, thumbnailFeatures, sql } from "@datenkrake/db";
import { imageColorFeatures } from "@datenkrake/yt";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import { detectFaces } from "./thumb-image/face.js";
import { ocrTextAmount } from "./thumb-image/ocr.js";

const log = createLogger("analyze-thumb-image");

const FEATURES_VERSION = 1;

async function loadLatestThumb(
  db: ReturnType<typeof createDb>,
  videoId: string,
): Promise<{ bytes: Buffer; phash: Buffer } | null> {
  const thumb = (
    await db.execute<{ storage_path: string; phash: Buffer | Uint8Array }>(sql`
      SELECT storage_path, phash FROM thumbnails
      WHERE video_id = ${videoId} ORDER BY last_seen_at DESC LIMIT 1
    `)
  )[0];
  if (!thumb) return null;
  const phash = thumb.phash instanceof Buffer ? thumb.phash : Buffer.from(thumb.phash);
  try {
    return { bytes: await readFile(thumb.storage_path), phash };
  } catch (e) {
    log.warn(`${videoId} read failed: ${String(e)}`);
    return null;
  }
}

async function existing(
  db: ReturnType<typeof createDb>,
  videoId: string,
): Promise<{ phash: Buffer | null; phase: string | null }> {
  const row = (
    await db.execute<{ source_phash: Buffer | Uint8Array | null; phase: string | null }>(sql`
      SELECT source_phash, data->>'phase' AS phase FROM thumbnail_features WHERE video_id = ${videoId}
    `)
  )[0];
  const ph = row?.source_phash ? (row.source_phash instanceof Buffer ? row.source_phash : Buffer.from(row.source_phash)) : null;
  return { phash: ph, phase: row?.phase ?? null };
}

/** Fast pass: colour/structure only (sharp). Populates the map quickly; leaves
 * face/OCR null for the full pass to fill in. */
export async function analyzeThumbColorOnly(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const ex = await existing(db, videoId);
  const t = await loadLatestThumb(db, videoId);
  if (!t) return;
  if (ex.phash && ex.phash.equals(t.phash)) return; // already have at least colour for this image
  const color = await imageColorFeatures(t.bytes);
  await upsert(db, videoId, t.phash, { phase: "color", ...color, faces: null, biggestFaceFrac: null, textCoverage: null, textWords: null });
}

/** Full pass: colour + faces (ONNX) + text amount (OCR). */
export async function analyzeThumbImage(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const ex = await existing(db, videoId);
  const t = await loadLatestThumb(db, videoId);
  if (!t) return;
  if (ex.phash && ex.phash.equals(t.phash) && ex.phase === "full") return; // already fully done

  const color = await imageColorFeatures(t.bytes);
  const face = await detectFaces(t.bytes);
  const ocr = await ocrTextAmount(t.bytes);
  await upsert(db, videoId, t.phash, {
    phase: "full",
    ...color,
    faces: face?.faces ?? null,
    biggestFaceFrac: face?.biggestFaceFrac ?? null,
    textCoverage: ocr?.textCoverage ?? null,
    textWords: ocr?.textWords ?? null,
  });
}

async function upsert(db: ReturnType<typeof createDb>, videoId: string, phash: Buffer, features: Record<string, unknown>): Promise<void> {
  const data = sanitizeForJsonb({ featuresVersion: FEATURES_VERSION, ...features });
  await db
    .insert(thumbnailFeatures)
    .values({ videoId, sourcePhash: phash, data })
    .onConflictDoUpdate({
      target: thumbnailFeatures.videoId,
      set: { sourcePhash: phash, data, generatedAt: new Date() },
    });
}
