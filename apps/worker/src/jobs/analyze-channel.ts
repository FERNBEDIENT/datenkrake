import { createDb, transcripts, analysisChannel, videos, videoTitles, eq, and, sql, desc } from "@datenkrake/db";
import { analyzeChannel, type PerVideoInput } from "@datenkrake/analysis";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";

const log = createLogger("analyze-channel");

type Segment = { text: string; start: number; duration: number };

export async function analyzeOneChannel(db: ReturnType<typeof createDb>, channelId: string): Promise<void> {
  const rows = await db.execute<{
    video_id: string;
    title: string | null;
    published_at: Date | null;
    segments: Segment[];
  }>(sql`
    SELECT v.id AS video_id, ct.title, v.published_at, t.segments
    FROM ${videos} v
    JOIN ${transcripts} t ON t.video_id = v.id AND t.no_transcript = false
    LEFT JOIN LATERAL (
      SELECT title FROM ${videoTitles}
      WHERE video_id = v.id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    WHERE v.channel_id = ${channelId}
  `);

  if (rows.length === 0) {
    log.info(`${channelId} has no analyzable transcripts yet`);
    return;
  }

  const input: PerVideoInput[] = rows.map((r) => ({
    videoId: r.video_id,
    title: r.title,
    publishedAt: r.published_at ? new Date(r.published_at) : null,
    segments: r.segments,
  }));

  const result = sanitizeForJsonb(analyzeChannel(input));

  await db
    .insert(analysisChannel)
    .values({ channelId, data: result })
    .onConflictDoUpdate({
      target: analysisChannel.channelId,
      set: { data: result, generatedAt: new Date() },
    });
  log.info(`${channelId} videos=${result.videoCount} tokens=${result.totalTokens} vocab=${result.vocabularySize}`);
}
