import { createDb, transcripts, videoDescriptions, videoTitles, comments, eq, desc } from "@datenkrake/db";
import { buildLlmVideoPrompt, formatTimedTranscript, type LlmCommentInput } from "@datenkrake/analysis";

type Segment = { text: string; start: number; duration: number };

/**
 * Build the per-video LLM user prompt (title, description, timestamped transcript,
 * top comments) from what is already in the DB. Returns null when the video has no
 * transcript, no comments and no description, so there is nothing to analyse.
 *
 * Same inputs as analyzeLlmVideo; the batch runner (backfill-llm-batch.ts) uses it.
 */
export async function loadLlmVideoPrompt(db: ReturnType<typeof createDb>, videoId: string): Promise<string | null> {
  const tr = (await db.select().from(transcripts).where(eq(transcripts.videoId, videoId)).limit(1))[0];
  // Timestamped transcript ([m:ss] markers) so the model can locate ad reads.
  const transcript =
    tr && !tr.noTranscript && Array.isArray(tr.segments)
      ? formatTimedTranscript(tr.segments as Segment[])
      : "";
  const transcriptNote = tr && !tr.noTranscript
    ? `lang=${tr.lang} generated=${tr.isGenerated} translated=${tr.isTranslated}, timestamped`
    : "none";

  const descRow = (
    await db.select().from(videoDescriptions).where(eq(videoDescriptions.videoId, videoId)).orderBy(desc(videoDescriptions.lastSeenAt)).limit(1)
  )[0];
  const description = descRow?.description ?? "";

  const titleRow = (
    await db.select().from(videoTitles).where(eq(videoTitles.videoId, videoId)).orderBy(desc(videoTitles.isCanonical), desc(videoTitles.lastSeenAt)).limit(1)
  )[0];
  const title = titleRow?.title ?? videoId;

  const commentRows = await db.select().from(comments).where(eq(comments.videoId, videoId));
  const commentInput: LlmCommentInput[] = commentRows.map((c) => ({
    authorName: c.authorName,
    text: c.text,
    likeCount: c.likeCount,
    replyCount: c.replyCount,
    replyLevel: c.replyLevel,
    authorIsCreator: c.authorIsCreator,
    isHearted: c.isHearted,
  }));

  if (!transcript && commentInput.length === 0 && !description) return null;
  return buildLlmVideoPrompt({ title, description, transcript, transcriptNote, comments: commentInput });
}
