import {
  createDb,
  videos,
  videoTitles,
  thumbnails,
  videoVariants,
  eq,
  and,
  sql,
} from "@datenkrake/db";
import { discoverVariants, downloadThumbnail, thumbnailUrlFor, player } from "@datenkrake/yt";
import { createLogger, env } from "@datenkrake/shared";

const log = createLogger("poll-variants");

export async function pollVariants(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const row = await db.select().from(videos).where(eq(videos.id, videoId)).limit(1);
  const v = row[0];
  if (!v) {
    log.warn(`unknown video ${videoId}`);
    return;
  }

  let canonicalTitle: string | null = null;
  try {
    const p = await player(videoId);
    canonicalTitle = p.videoDetails?.title ?? null;
  } catch {
    // non-fatal
  }
  if (canonicalTitle) {
    await upsertTitle(db, videoId, canonicalTitle, true);
  }

  // A/B title/thumbnail experiments only run shortly after upload. For videos
  // older than the variant window we skip the expensive search loop and just
  // refresh the canonical thumbnail. Fall back to first_seen_at when YouTube
  // hasn't given us a publish/upload timestamp yet (brand-new videos → age ~0).
  const refTime = v.publishedAt ?? v.uploadedAt ?? v.firstSeenAt;
  const ageDays = refTime ? (Date.now() - new Date(refTime).getTime()) / 86_400_000 : 0;
  if (ageDays > env.VARIANT_MAX_AGE_DAYS()) {
    await downloadCanonicalThumb(db, videoId);
    log.info(`${videoId} age=${ageDays.toFixed(1)}d > ${env.VARIANT_MAX_AGE_DAYS()}d: thumbnail-only`);
    return;
  }

  const query = v.searchQuery;
  if (!query) {
    log.warn(`no search query for ${videoId}`);
    return;
  }

  const bundles = await discoverVariants(videoId, query, env.VARIANT_SEARCH_REPEATS());
  log.info(`${videoId} found ${bundles.length} bundle(s)`);

  for (const b of bundles) {
    const titleId = await upsertTitle(db, videoId, b.title, false);

    try {
      const dl = await downloadThumbnail(b.thumbnailUrl, env.THUMB_DIR(), videoId);
      const thumbId = await upsertThumbnail(db, {
        videoId,
        phash: dl.phash,
        width: dl.width,
        height: dl.height,
        bytes: dl.contentLength,
        storagePath: dl.storagePath,
        customSlot: b.customSlot,
      });
      await upsertVariant(db, videoId, titleId, thumbId, b.customSlot);
    } catch (e) {
      log.warn(`thumb download failed slot=${b.customSlot ?? "default"}: ${String(e)}`);
    }
  }
}

/** Fetch + store the current canonical thumbnail (no A/B search). Used for aged-out videos. */
async function downloadCanonicalThumb(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  for (const size of ["max", "hq"] as const) {
    try {
      const dl = await downloadThumbnail(thumbnailUrlFor(videoId, size), env.THUMB_DIR(), videoId);
      await upsertThumbnail(db, {
        videoId,
        phash: dl.phash,
        width: dl.width,
        height: dl.height,
        bytes: dl.contentLength,
        storagePath: dl.storagePath,
        customSlot: null,
      });
      return;
    } catch (e) {
      log.warn(`canonical thumb ${size} failed for ${videoId}: ${String(e)}`);
    }
  }
}

async function upsertTitle(
  db: ReturnType<typeof createDb>,
  videoId: string,
  title: string,
  isCanonical: boolean,
): Promise<number> {
  const inserted = await db
    .insert(videoTitles)
    .values({ videoId, title, isCanonical })
    .onConflictDoUpdate({
      target: [videoTitles.videoId, videoTitles.title],
      set: {
        lastSeenAt: new Date(),
        observationN: sql`${videoTitles.observationN} + 1`,
        isCanonical: sql`${videoTitles.isCanonical} OR ${isCanonical}`,
      },
    })
    .returning({ id: videoTitles.id });
  return inserted[0]!.id;
}

async function upsertThumbnail(
  db: ReturnType<typeof createDb>,
  args: {
    videoId: string;
    phash: Buffer;
    width: number;
    height: number;
    bytes: number;
    storagePath: string;
    customSlot: number | null;
  },
): Promise<number> {
  const inserted = await db
    .insert(thumbnails)
    .values({
      videoId: args.videoId,
      phash: args.phash,
      width: args.width,
      height: args.height,
      bytes: args.bytes,
      storagePath: args.storagePath,
      customSlot: args.customSlot,
    })
    .onConflictDoUpdate({
      target: [thumbnails.videoId, thumbnails.phash],
      set: {
        lastSeenAt: new Date(),
        observationN: sql`${thumbnails.observationN} + 1`,
      },
    })
    .returning({ id: thumbnails.id });
  return inserted[0]!.id;
}

async function upsertVariant(
  db: ReturnType<typeof createDb>,
  videoId: string,
  titleId: number,
  thumbnailId: number,
  customSlot: number | null,
): Promise<void> {
  await db
    .insert(videoVariants)
    .values({ videoId, titleId, thumbnailId, customSlot })
    .onConflictDoUpdate({
      target: [videoVariants.videoId, videoVariants.titleId, videoVariants.thumbnailId],
      set: {
        lastSeenAt: new Date(),
        observationN: sql`${videoVariants.observationN} + 1`,
      },
    });
}
