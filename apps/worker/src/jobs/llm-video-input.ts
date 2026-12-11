import { createDb, transcripts, videoDescriptions, videoTitles, comments, eq, desc, and, sql } from "@datenkrake/db";
import { buildLlmVideoPrompt, commenterMasker, formatTimedTranscript, type LlmCommentInput, type NameMasker } from "@datenkrake/analysis";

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

/**
 * The masker for one video's LLM result: the names of everyone who commented,
 * except the creator, with the video's own words exempt from bare matches.
 */
export async function loadCommenterMasker(db: ReturnType<typeof createDb>, videoId: string): Promise<NameMasker> {
  const authors = await db
    .selectDistinct({ name: comments.authorName })
    .from(comments)
    .where(and(eq(comments.videoId, videoId), sql`${comments.authorIsCreator} IS NOT TRUE`));
  const title = (await db.select({ t: videoTitles.title }).from(videoTitles).where(eq(videoTitles.videoId, videoId))).map((r) => r.t);
  const descs = (await db.select({ d: videoDescriptions.description }).from(videoDescriptions).where(eq(videoDescriptions.videoId, videoId))).map((r) => r.d);
  const tr = (await db.select({ s: transcripts.segments }).from(transcripts).where(eq(transcripts.videoId, videoId)).limit(1))[0];
  const spoken = Array.isArray(tr?.s) ? (tr.s as Segment[]).map((x) => x.text).join(" ") : "";
  return commenterMasker(authors.map((a) => a.name), [...title, ...descs, spoken].join("\n"));
}
