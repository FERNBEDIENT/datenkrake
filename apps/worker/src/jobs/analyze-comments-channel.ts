import { createDb, comments, videos, videoTitles, analysisCommentsChannel, eq, sql } from "@datenkrake/db";
import { analyzeChannelComments, type CommentInput, type PerVideoCommentInput } from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";

const log = createLogger("analyze-comments-channel");

export async function analyzeOneChannelComments(db: ReturnType<typeof createDb>, channelId: string): Promise<void> {
  const rows = await db.execute<{
    video_id: string;
    title: string | null;
    comment_id: string | null;
    author_name: string | null;
    author_channel_id: string | null;
    author_is_creator: boolean | null;
    author_is_verified: boolean | null;
    text: string | null;
    like_count: number | null;
    reply_count: number | null;
    is_hearted: boolean | null;
    reply_level: number | null;
  }>(sql`
    SELECT v.id AS video_id, ct.title,
           c.id AS comment_id, c.author_name, c.author_channel_id, c.author_is_creator, c.author_is_verified,
           c.text, c.like_count, c.reply_count, c.is_hearted, c.reply_level
    FROM ${videos} v
    LEFT JOIN ${comments} c ON c.video_id = v.id
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles}
      WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    WHERE v.channel_id = ${channelId}
  `);

  // Group by videoId
  const perVideo = new Map<string, PerVideoCommentInput>();
  for (const r of rows) {
    if (!perVideo.has(r.video_id)) {
      perVideo.set(r.video_id, { videoId: r.video_id, title: r.title, comments: [] });
    }
    if (r.comment_id) {
      perVideo.get(r.video_id)!.comments.push({
        id: r.comment_id,
        authorName: r.author_name,
        authorChannelId: r.author_channel_id,
        authorIsCreator: r.author_is_creator,
        authorIsVerified: r.author_is_verified,
        text: r.text,
        likeCount: r.like_count,
        replyCount: r.reply_count,
        isHearted: r.is_hearted,
        replyLevel: r.reply_level,
      } satisfies CommentInput);
    }
  }

  if (perVideo.size === 0) return;
  const result = sanitizeForJsonb(analyzeChannelComments([...perVideo.values()]));
  await db
    .insert(analysisCommentsChannel)
    .values({ channelId, data: result })
    .onConflictDoUpdate({
      target: analysisCommentsChannel.channelId,
      set: { data: result, generatedAt: new Date() },
    });
  log.info(`${channelId} videos=${result.videosWithComments} comments=${result.totalComments} fans=${result.topSuperfans.length}`);
}
