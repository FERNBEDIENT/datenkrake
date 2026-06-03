import { createDb, comments, commentsMeta, eq, sql } from "@datenkrake/db";
import { fetchTopComments } from "@datenkrake/yt";
import { createLogger, stripLoneSurrogates, env } from "@datenkrake/shared";

const log = createLogger("poll-comments");

export async function pollComments(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  let result;
  try {
    result = await fetchTopComments(videoId, env.COMMENTS_PER_VIDEO());
  } catch (e) {
    log.warn(`fetch failed ${videoId}: ${String(e)}`);
    return;
  }

  if (result.commentsDisabled) {
    await db
      .insert(commentsMeta)
      .values({ videoId, totalFetched: 0, commentsDisabled: true })
      .onConflictDoUpdate({
        target: commentsMeta.videoId,
        set: { commentsDisabled: true, lastFetchedAt: new Date() },
      });
    log.info(`${videoId} comments disabled`);
    return;
  }

  let rank = 0;
  for (const c of result.comments) {
    // Only top-level comments get a rank (their order on the page); replies don't.
    const rankSnapshot = c.replyLevel === 0 ? ++rank : null;
    await db
      .insert(comments)
      .values({
        id: c.id,
        videoId,
        parentId: c.parentId,
        replyLevel: c.replyLevel,
        authorName: c.authorName ? stripLoneSurrogates(c.authorName) : c.authorName,
        authorChannelId: c.authorChannelId,
        authorIsCreator: c.authorIsCreator,
        authorIsVerified: c.authorIsVerified,
        text: c.text ? stripLoneSurrogates(c.text) : c.text,
        likeCount: c.likeCount,
        replyCount: c.replyCount,
        isHearted: c.isHearted,
        publishedTimeText: c.publishedTimeText,
        rankSnapshot,
      })
      .onConflictDoUpdate({
        target: comments.id,
        set: {
          likeCount: c.likeCount,
          replyCount: c.replyCount,
          isHearted: c.isHearted,
          rankSnapshot,
          lastSeenAt: new Date(),
          observationN: sql`${comments.observationN} + 1`,
        },
      });
  }

  await db
    .insert(commentsMeta)
    .values({ videoId, totalFetched: result.comments.length, commentsDisabled: false })
    .onConflictDoUpdate({
      target: commentsMeta.videoId,
      set: { totalFetched: result.comments.length, commentsDisabled: false, lastFetchedAt: new Date() },
    });

  log.info(`${videoId} stored ${result.comments.length} comment(s)`);
}
