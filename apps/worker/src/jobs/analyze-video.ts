import { createDb, transcripts, analysisVideo, videos, eq } from "@datenkrake/db";
import { analyzeVideo } from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";

const log = createLogger("analyze-video");

type Segment = { text: string; start: number; duration: number };

export async function analyzeOneVideo(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const t = await db.select().from(transcripts).where(eq(transcripts.videoId, videoId)).limit(1);
  const tr = t[0];
  if (!tr || tr.noTranscript || !Array.isArray(tr.segments) || tr.segments.length === 0) return;

  const result = sanitizeForJsonb(analyzeVideo(tr.segments as Segment[], { language: tr.lang ?? null }));

  await db
    .insert(analysisVideo)
    .values({ videoId, data: result })
    .onConflictDoUpdate({
      target: analysisVideo.videoId,
      set: { data: result, generatedAt: new Date() },
    });
  log.info(`${videoId} tokens=${result.tokenCount} unique=${result.uniqueTokens} fillers=${result.fillerCount}`);
}
