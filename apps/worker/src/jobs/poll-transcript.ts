import { createDb, transcripts, videos, eq, sql } from "@datenkrake/db";
import { fetchGermanTranscript } from "@datenkrake/yt";
import { createLogger } from "@datenkrake/shared";

const log = createLogger("poll-transcript");

export async function pollTranscript(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  const existing = await db.select().from(transcripts).where(eq(transcripts.videoId, videoId)).limit(1);
  if (existing[0]) return;

  let t;
  try {
    t = await fetchGermanTranscript(videoId);
  } catch (e) {
    log.warn(`fetch failed ${videoId}: ${String(e)}`);
    return;
  }

  if (!t) {
    await db
      .insert(transcripts)
      .values({ videoId, lang: null, isGenerated: null, isTranslated: null, segments: [], noTranscript: true })
      .onConflictDoNothing();
    log.info(`${videoId} no transcript available`);
    return;
  }

  await db
    .insert(transcripts)
    .values({
      videoId,
      lang: t.lang,
      isGenerated: t.isGenerated,
      isTranslated: t.isTranslated,
      segments: t.segments,
      noTranscript: false,
    })
    .onConflictDoUpdate({
      target: transcripts.videoId,
      set: {
        lang: t.lang,
        isGenerated: t.isGenerated,
        isTranslated: t.isTranslated,
        segments: t.segments,
        noTranscript: false,
        fetchedAt: new Date(),
      },
    });
  log.info(`${videoId} stored ${t.segments.length} segments (lang=${t.lang} gen=${t.isGenerated} tr=${t.isTranslated})`);
}
