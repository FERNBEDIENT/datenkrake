import { createDb, sql } from "@datenkrake/db";
import { fetchSponsorBlock } from "@datenkrake/yt";
import { sponsorDetection, type Segment } from "@datenkrake/analysis";
import { createLogger } from "@datenkrake/shared";

const log = createLogger("poll-ad-segments");

// One stored ad/sponsor segment. `source` records where it came from so the UI can
// say "SponsorBlock + Transkript"; `endMs` is null only for a transcript point that
// we widen at aggregation time. Kept deliberately small (this is plotted, not read).
type AdSegment = {
  startMs: number;
  endMs: number | null;
  category: string;
  source: "sponsorblock" | "transcript";
};

/**
 * Capture where the ads / sponsor reads sit in a video, merging two sources:
 *   - SponsorBlock: exact crowd-sourced [start,end] ranges (sponsor/selfpromo/…).
 *   - our own timed transcript: the start of any sponsor-indicative phrase (SPONSOR_RE).
 *
 * Stores a row (possibly with an empty `segments` array, as a "checked, none" sentinel)
 * so the scheduler's staleness gate stops re-asking every tick. Best-effort: if the
 * only signal (SponsorBlock) couldn't be fetched and the transcript yields nothing, we
 * skip the write so a later tick retries instead of poisoning the sentinel.
 */
export async function pollAdSegments(db: ReturnType<typeof createDb>, videoId: string): Promise<void> {
  // Video length for normalising positions later; transcript fallback if unknown.
  const vrow = (await db.execute<{ duration_s: number | null }>(sql`
    SELECT duration_s FROM videos WHERE id = ${videoId} LIMIT 1
  `))[0];
  let durationMs = vrow?.duration_s ? Number(vrow.duration_s) * 1000 : null;

  const segments: AdSegment[] = [];

  // ---- SponsorBlock (exact, partial coverage) ----
  let sbFailed = false;
  try {
    const sb = await fetchSponsorBlock(videoId);
    for (const s of sb) {
      segments.push({ startMs: s.startMs, endMs: s.endMs, category: s.category, source: "sponsorblock" });
    }
  } catch (e) {
    sbFailed = true;
    log.warn(`sponsorblock ${videoId} failed: ${String(e)}`);
  }

  // ---- our transcript (broad coverage, fuzzy point markers) ----
  const trow = (await db.execute<{ segments: Segment[] }>(sql`
    SELECT segments FROM transcripts WHERE video_id = ${videoId} AND no_transcript = false LIMIT 1
  `))[0];
  const tsegs = Array.isArray(trow?.segments) ? (trow!.segments as Segment[]) : [];
  if (tsegs.length > 0) {
    // Transcript timestamps are seconds; the last segment's end is a good duration
    // fallback when videos.duration_s is missing.
    if (durationMs == null) {
      const last = tsegs[tsegs.length - 1];
      const end = last ? Number(last.start) + Number(last.duration ?? 0) : 0;
      if (end > 0) durationMs = Math.round(end * 1000);
    }
    const det = sponsorDetection(tsegs);
    for (const sample of det.samples) {
      segments.push({
        startMs: Math.round(Number(sample.start) * 1000),
        endMs: null,
        category: "sponsor",
        source: "transcript",
      });
    }
  }

  // Nothing to store and we never reached SponsorBlock → retry next time rather than
  // writing a sentinel that hides a transient fetch failure.
  if (segments.length === 0 && sbFailed) {
    log.info(`ad-segments ${videoId}: no transcript signal + sponsorblock unreachable, skipping`);
    return;
  }

  segments.sort((a, b) => a.startMs - b.startMs);

  await db.execute(sql`
    INSERT INTO video_ad_segments (video_id, duration_ms, segments, captured_at)
    VALUES (${videoId}, ${durationMs}, ${JSON.stringify(segments)}::jsonb, now())
    ON CONFLICT (video_id) DO UPDATE
      SET duration_ms = excluded.duration_ms,
          segments = excluded.segments,
          captured_at = now()
  `);

  const sbN = segments.filter((s) => s.source === "sponsorblock").length;
  const tN = segments.length - sbN;
  log.info(`ad-segments ${videoId}: ${sbN} sponsorblock + ${tN} transcript`);
}

export type { AdSegment };
