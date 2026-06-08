import { createDb, videos, videoStats, transcripts, eq, sql } from "@datenkrake/db";
import { player, next, extractLikes } from "@datenkrake/yt";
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

  // Likes aren't in the /player payload — they live in /next. Best-effort: a failed
  // or unparsable fetch must never block the views sample, so it falls back to null.
  // (Comments stay null here; comment *timing* is reconstructed from the comments
  // table's parsed timestamps, which is a better source than a periodic count.)
  let likes: number | null = null;
  try {
    likes = extractLikes(await next(videoId));
  } catch (e) {
    log.warn(`next ${videoId} failed: ${String(e)}`);
  }

  await db.insert(videoStats).values({
    videoId,
    observedAt: new Date(),
    views: isFinite(views) ? views : null,
    likes,
    comments: null,
  });

  const description = d.shortDescription ?? null;
  if (description) {
    // Description tracking is best-effort: never let it abort the stats sample or
    // the last_polled_at update below (a failure here used to freeze polling and
    // starve the queue). Conflict target matches the md5 expression index (0009).
    try {
      await db.execute(sql`
        INSERT INTO video_descriptions (video_id, description)
        VALUES (${videoId}, ${description})
        ON CONFLICT (video_id, md5(description)) DO UPDATE SET last_seen_at = now()
      `);
    } catch (e) {
      log.warn(`description upsert ${videoId} failed: ${String(e)}`);
    }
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
