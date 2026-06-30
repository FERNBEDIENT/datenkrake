import { createDb, channelPosts } from "@datenkrake/db";
import { listChannelPosts } from "@datenkrake/yt";
import { createLogger } from "@datenkrake/shared";

const log = createLogger("poll-posts");

// Capture a channel's community posts (the Posts tab), upserting each by its stable
// postId. `sortIndex` records the feed position so the UI can show newest-first.
// Best-effort: a failure leaves the existing rows untouched.
export async function pollPosts(db: ReturnType<typeof createDb>, channelId: string): Promise<void> {
  let posts;
  try {
    posts = await listChannelPosts(channelId);
  } catch (e) {
    log.warn(`posts ${channelId} failed: ${String(e)}`);
    return;
  }
  if (posts.length === 0) return;

  for (let i = 0; i < posts.length; i++) {
    const p = posts[i]!;
    await db
      .insert(channelPosts)
      .values({
        id: p.id,
        channelId,
        sortIndex: i,
        publishedText: p.publishedText ?? null,
        votesText: p.votesText ?? null,
        data: p,
      })
      .onConflictDoUpdate({
        target: channelPosts.id,
        set: {
          sortIndex: i,
          publishedText: p.publishedText ?? null,
          votesText: p.votesText ?? null,
          data: p,
          capturedAt: new Date(),
        },
      });
  }

  log.info(`posts ${channelId}: ${posts.length} captured`);
}
