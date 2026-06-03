import { createDb, comments, analysisCommentsVideo, eq } from "@datenkrake/db";
import { analyzeComments, type CommentInput } from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";

const log = createLogger("analyze-comments-video");

export async function analyzeOneVideoComments(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const rows = await db.select().from(comments).where(eq(comments.videoId, videoId));
  if (rows.length === 0) return;

  const input: CommentInput[] = rows.map((r) => ({
    id: r.id,
    authorName: r.authorName,
    authorChannelId: r.authorChannelId,
    authorIsCreator: r.authorIsCreator,
    authorIsVerified: r.authorIsVerified,
    text: r.text,
    likeCount: r.likeCount,
    replyCount: r.replyCount,
    isHearted: r.isHearted,
    replyLevel: r.replyLevel,
  }));
  const result = sanitizeForJsonb(analyzeComments(input));

  await db
    .insert(analysisCommentsVideo)
    .values({ videoId, data: result })
    .onConflictDoUpdate({
      target: analysisCommentsVideo.videoId,
      set: { data: result, generatedAt: new Date() },
    });
  log.info(`${videoId} comments=${result.commentCount} authors=${result.uniqueAuthors} questions=${result.questionCount}`);
}
