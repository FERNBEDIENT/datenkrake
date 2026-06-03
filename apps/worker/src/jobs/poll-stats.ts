import { createDb, videos, videoStats, videoDescriptions, transcripts, eq, sql } from "@datenkrake/db";
import { player } from "@datenkrake/yt";
import { createLogger } from "@datenkrake/shared";

const log = createLogger("poll-stats");

export async function pollStats(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  let p;
  try {
    p = await player(videoId);
  } catch (e) {
    log.warn(`player ${videoId} failed: ${String(e)}`);
    return;
  }
  const d = p.videoDetails;
  if (!d) return;

  const views = parseInt(d.viewCount ?? "0", 10);
  await db.insert(videoStats).values({
    videoId,
    observedAt: new Date(),
    views: isFinite(views) ? views : null,
    likes: null,
    comments: null,
  });

  const description = d.shortDescription ?? null;
  if (description) {
    await db
      .insert(videoDescriptions)
      .values({ videoId, description })
      .onConflictDoUpdate({
        target: [videoDescriptions.videoId, videoDescriptions.description],
        set: { lastSeenAt: new Date() },
      });
  }

  // Both publishDate and uploadDate are full ISO-8601 timestamps (with time + tz),
  // not date-only. They diverge for premieres/scheduled videos: uploadDate is the
  // actual upload moment, publishDate is when it went public.
  const mf = p.microformat?.playerMicroformatRenderer;
  const publishedAt = mf?.publishDate ? new Date(mf.publishDate) : null;
  const uploadedAt = mf?.uploadDate ? new Date(mf.uploadDate) : null;

  await db
    .update(videos)
    .set({
      lastPolledAt: new Date(),
      publishedAt: publishedAt ?? sql`${videos.publishedAt}`,
      uploadedAt: uploadedAt ?? sql`${videos.uploadedAt}`,
    })
    .where(eq(videos.id, videoId));
}
