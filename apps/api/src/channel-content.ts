import { createDb, sql } from "@datenkrake/db";

// Channel-level "Inhalt" rollup: what the new per-video content signals say about a
// whole channel. The headline is the "most replayed" heatmap aggregated across every
// video that has one — the channel's *typical* replay shape, how strongly it hooks in
// the opening, where the single most-rewatched moment tends to land, and a leaderboard
// of the strongest individual hooks. Plus the credited-music rollup (which artists /
// songs recur across the catalogue). Mirrors the compute*/cachedStats pattern.

type RawMarker = { startMs?: number; durationMs?: number; score?: number };

const CURVE_BINS = 50; // resolution of the averaged channel curve
const SPARK_BINS = 48; // resolution of each leaderboard sparkline
const HOOK_FRAC = 0.1; // first/last 10% of the timeline = "opening" / "ending"
// A transcript marker only knows where a sponsor *phrase* starts; widen it to a
// plausible read length so it contributes a band (not a spike) to the ad overlay.
const TRANSCRIPT_READ_MS = 45_000;
const MIN_AD_VIDEOS = 3; // below this the "typical ad position" is just noise

// Sponsor-aligned ("peri-event") replay average with both endpoints warped to match:
// each sponsor read is time-stretched onto a fixed band so start and end always line up
// across videos, with proportional context on either side (SP_LEAD / SP_TAIL read-lengths
// of lead-in / tail). This needs a real [start,end] range, so it's SponsorBlock-only.
// Categories are the actual ad reads (sponsor/selfpromo); interaction reminders /
// intros / outros sit where replay is naturally skewed.
const SP_LEAD = 0.5; // lead-in shown = half a read length before the start
const SP_TAIL = 1.0; // tail shown = one read length after the end
const SP_BINS = 60;
const SP_CATS = new Set(["sponsor", "selfpromo"]);

type RawAdSegment = { startMs?: number; endMs?: number | null; category?: string; source?: string };

export type ChannelContentVideo = {
  videoId: string;
  title: string | null;
  views: number | null;
  durationMs: number;
  hookScore: number; // mean replay in the opening ÷ mean over the whole video
  endScore: number; // same for the closing tenth
  peakPos: number; // 0…1 position of the single most-replayed moment
  peakMs: number;
  shape: "hook" | "even" | "end" | "mixed";
  spark: number[]; // normalised curve (0…1), SPARK_BINS points, for a mini chart
};

export type ChannelContentResp =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      heatmap: {
        videos: number;
        avgHookScore: number | null;
        avgEndScore: number | null;
        avgCurve: number[]; // channel's typical replay shape, CURVE_BINS points (0…1)
        peakDistribution: { label: string; value: number }[];
        topByHook: ChannelContentVideo[];
        // Whether the channel has any Shorts with a replay graph — drives the
        // "Shorts einbeziehen" toggle. Shorts are excluded by default (their replay
        // shape differs wildly from regular videos and skews the channel average).
        hasShorts: boolean;
        // Where the ads / sponsor reads typically sit, to overlay on the curve. Null
        // when too few videos have positional data to be meaningful.
        adSegments: {
          videos: number; // videos contributing positional ad data
          sponsorblockVideos: number; // …of which had exact SponsorBlock ranges
          transcriptVideos: number; // …of which had a transcript-detected sponsor read
          density: number[]; // CURVE_BINS points, share (0…1) of ad-videos with an ad here
          peakPos: number; // 0…1 position where ads cluster most
          peakShare: number; // share of ad-videos that have an ad at peakPos
        } | null;
        // The typical replay shape *around* a sponsor read: each video's replay curve
        // re-centred on the sponsor start and averaged. Null when too few videos have
        // both a replay graph and a sponsor segment.
        sponsorReplay: {
          videos: number; // distinct videos contributing
          events: number; // sponsor reads aligned (a video can have several)
          startFrac: number; // 0…1 plot position where every read starts (warped)
          endFrac: number; // 0…1 plot position where every read ends (warped)
          curve: number[]; // SP_BINS points, relative replay (1 = the video's own average)
          coverage: number[]; // SP_BINS points, share of events that reach this offset
          medianDurS: number | null; // median sponsor-read length (s), for the label only
          beforeAvg: number; // mean relative replay in the lead-in, just before the read
          insideAvg: number; // mean relative replay across the read band
        } | null;
      } | null;
      music: {
        creditedVideos: number;
        topArtists: { artist: string; videos: number }[];
        topTracks: { title: string; artist: string | null; videos: number }[];
      } | null;
      storyboards: number;
    };

// Sorted (centerMs, score) pairs for one video, dropping malformed markers.
function toPairs(markers: RawMarker[]): Array<{ c: number; s: number }> {
  const pairs: Array<{ c: number; s: number }> = [];
  for (const m of markers) {
    const start = Number(m?.startMs);
    const dur = Number(m?.durationMs);
    const score = Number(m?.score);
    if (!Number.isFinite(start) || !Number.isFinite(score)) continue;
    pairs.push({ c: start + (Number.isFinite(dur) ? dur : 0) / 2, s: score });
  }
  pairs.sort((a, b) => a.c - b.c);
  return pairs;
}

// Resample a curve onto `bins` evenly spaced points across [0, total] (nearest marker).
function resample(pairs: Array<{ c: number; s: number }>, total: number, bins: number): number[] {
  const out = new Array<number>(bins).fill(0);
  if (pairs.length === 0 || total <= 0) return out;
  let j = 0;
  for (let i = 0; i < bins; i++) {
    const t = (i / (bins - 1)) * total;
    while (j + 1 < pairs.length && Math.abs(pairs[j + 1]!.c - t) <= Math.abs(pairs[j]!.c - t)) j++;
    out[i] = pairs[j]!.s;
  }
  return out;
}

function mean(a: number[]): number {
  return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
}

function classify(hook: number, end: number): ChannelContentVideo["shape"] {
  const hookStrong = hook >= 1.15;
  const endStrong = end >= 1.15;
  if (hookStrong && !endStrong) return "hook";
  if (endStrong && !hookStrong) return "end";
  if (!hookStrong && !endStrong) return "even";
  return "mixed";
}

// Where ads / sponsor reads typically sit across a channel, as a per-position density.
// Each video's segments are normalised to its own 0…1 timeline, then we count, per bin,
// the share of videos that have *any* ad covering that position. Returns null when too
// few videos have positional data (the overlay would be noise).
type AdSegmentsRollup = NonNullable<
  NonNullable<Extract<ChannelContentResp, { status: "ok" }>["heatmap"]>["adSegments"]
>;
async function aggregateAdSegments(
  db: ReturnType<typeof createDb>,
  channelId: string,
  bins: number,
  includeShorts: boolean,
): Promise<AdSegmentsRollup | null> {
  const rows = await db.execute<{ is_short: boolean | null; duration_ms: number | null; segments: RawAdSegment[] }>(sql`
    SELECT v.is_short, a.duration_ms, a.segments
    FROM video_ad_segments a
    JOIN videos v ON v.id = a.video_id
    WHERE v.channel_id = ${channelId}
      AND jsonb_typeof(a.segments) = 'array'
      AND jsonb_array_length(a.segments) > 0
    LIMIT 2000
  `);

  const coverAcc = new Array<number>(bins).fill(0); // videos covering each bin
  let adVideos = 0;
  let sbVideos = 0;
  let trVideos = 0;

  for (const r of rows) {
    if (r.is_short && !includeShorts) continue; // match the curve's shorts filter
    const total = r.duration_ms && r.duration_ms > 0 ? Number(r.duration_ms) : 0;
    if (total <= 0) continue;
    const segs = Array.isArray(r.segments) ? r.segments : [];

    // Union of this video's segments onto the bin grid (one vote per bin per video,
    // so a long sponsor read doesn't outweigh a short one).
    const covered = new Array<boolean>(bins).fill(false);
    let hasSb = false;
    let hasTr = false;
    for (const s of segs) {
      const start = Number(s?.startMs);
      if (!Number.isFinite(start)) continue;
      const rawEnd = s?.endMs;
      const end = rawEnd != null && Number.isFinite(Number(rawEnd)) ? Number(rawEnd) : start + TRANSCRIPT_READ_MS;
      if (s?.source === "sponsorblock") hasSb = true;
      else hasTr = true;
      const a = Math.max(0, Math.min(1, start / total));
      const b = Math.max(0, Math.min(1, end / total));
      const loBin = Math.floor(a * (bins - 1));
      const hiBin = Math.ceil(b * (bins - 1));
      for (let i = loBin; i <= hiBin && i < bins; i++) if (i >= 0) covered[i] = true;
    }
    if (!covered.some(Boolean)) continue;

    adVideos++;
    if (hasSb) sbVideos++;
    if (hasTr) trVideos++;
    for (let i = 0; i < bins; i++) if (covered[i]) coverAcc[i]! += 1;
  }

  if (adVideos < MIN_AD_VIDEOS) return null;

  const density = coverAcc.map((c) => Math.round((c / adVideos) * 1000) / 1000);
  let peakBin = 0;
  for (let i = 1; i < bins; i++) if (density[i]! > density[peakBin]!) peakBin = i;

  return {
    videos: adVideos,
    sponsorblockVideos: sbVideos,
    transcriptVideos: trVideos,
    density,
    peakPos: Math.round((peakBin / (bins - 1)) * 1000) / 1000,
    peakShare: density[peakBin]!,
  };
}

// Nearest-marker replay score at an absolute time `t` (ms) on a sorted pair list.
function sampleAt(pairs: Array<{ c: number; s: number }>, t: number): number {
  let lo = 0;
  let hi = pairs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pairs[mid]!.c < t) lo = mid + 1;
    else hi = mid;
  }
  // lo is the first marker at/after t; compare it with its predecessor.
  const a = pairs[Math.max(0, lo - 1)]!;
  const b = pairs[lo]!;
  return Math.abs(a.c - t) <= Math.abs(b.c - t) ? a.s : b.s;
}

// The typical replay shape around a sponsor read, with both endpoints warped to match.
// For every video with a replay graph and an exact sponsor range, we time-stretch the
// read onto a fixed band (SP_LEAD read-lengths of lead-in, the read itself, SP_TAIL of
// tail) and read off the per-video–normalised replay at each warped position, then
// average across all events. A dip below 1.0 across the band = viewers rewatch the read
// less than the rest of the video (typically they seek past it).
type SponsorReplayRollup = NonNullable<
  NonNullable<Extract<ChannelContentResp, { status: "ok" }>["heatmap"]>["sponsorReplay"]
>;
async function aggregateSponsorReplay(
  db: ReturnType<typeof createDb>,
  channelId: string,
  includeShorts: boolean,
): Promise<SponsorReplayRollup | null> {
  const rows = await db.execute<{
    is_short: boolean | null;
    h_dur: number | null;
    a_dur: number | null;
    markers: RawMarker[];
    segments: RawAdSegment[];
  }>(sql`
    SELECT v.is_short, h.duration_ms AS h_dur, a.duration_ms AS a_dur, h.markers, a.segments
    FROM video_heatmap h
    JOIN videos v ON v.id = h.video_id
    JOIN video_ad_segments a ON a.video_id = h.video_id
    WHERE v.channel_id = ${channelId}
      AND jsonb_typeof(h.markers) = 'array' AND jsonb_array_length(h.markers) > 4
      AND jsonb_typeof(a.segments) = 'array' AND jsonb_array_length(a.segments) > 0
    LIMIT 1000
  `);

  // Warped axis: phase runs from -SP_LEAD to 1+SP_TAIL in units of read-length, so the
  // read always occupies [0,1]. span = total phase width; the read band sits at
  // [startFrac, endFrac] once mapped onto [0,1] plot fractions.
  const span = SP_LEAD + 1 + SP_TAIL;
  const startFrac = SP_LEAD / span;
  const endFrac = (SP_LEAD + 1) / span;

  const sumAcc = new Array<number>(SP_BINS).fill(0);
  const cntAcc = new Array<number>(SP_BINS).fill(0);
  const durs: number[] = []; // sponsor-read lengths (s) for the label
  let videos = 0;
  let events = 0;

  for (const r of rows) {
    if (r.is_short && !includeShorts) continue;
    const total = r.h_dur && r.h_dur > 0 ? Number(r.h_dur) : r.a_dur && r.a_dur > 0 ? Number(r.a_dur) : 0;
    if (total <= 0) continue;
    const pairs = toPairs((r.markers ?? []) as RawMarker[]);
    if (pairs.length < 5) continue;
    const avg = mean(pairs.map((p) => p.s));
    if (avg <= 0) continue;

    const segs = Array.isArray(r.segments) ? r.segments : [];
    let videoContributed = false;
    for (const s of segs) {
      if (!SP_CATS.has(String(s?.category))) continue;
      const start = Number(s?.startMs);
      const rawEnd = s?.endMs;
      // Both endpoints required to warp; transcript point markers (endMs null) can't.
      if (!Number.isFinite(start) || rawEnd == null || !Number.isFinite(Number(rawEnd))) continue;
      const end = Number(rawEnd);
      const dur = end - start;
      if (dur <= 0) continue;

      // Sample the warped window: phase p maps to absolute time start + p·dur, so the
      // read [start,end] always lands on phase [0,1]. Skip offsets off the timeline.
      let hitAny = false;
      for (let i = 0; i < SP_BINS; i++) {
        const p = -SP_LEAD + (i / (SP_BINS - 1)) * span;
        const t = start + p * dur;
        if (t < 0 || t > total) continue;
        sumAcc[i]! += sampleAt(pairs, t) / avg;
        cntAcc[i]! += 1;
        hitAny = true;
      }
      if (!hitAny) continue;

      events++;
      videoContributed = true;
      durs.push(dur / 1000);
    }
    if (videoContributed) videos++;
  }

  if (videos < MIN_AD_VIDEOS || events === 0) return null;

  // Per-bin mean, gaps (offsets no event reached) filled by carrying the nearest
  // covered value so the line stays continuous; `coverage` lets the UI fade thin ends.
  const raw = sumAcc.map((s, i) => (cntAcc[i]! > 0 ? s / cntAcc[i]! : null));
  const filled = raw.slice();
  for (let i = 0; i < SP_BINS; i++) if (filled[i] == null) for (let j = i - 1; j >= 0; j--) { const v = filled[j]; if (v != null) { filled[i] = v; break; } }
  for (let i = SP_BINS - 1; i >= 0; i--) if (filled[i] == null) for (let j = i + 1; j < SP_BINS; j++) { const v = filled[j]; if (v != null) { filled[i] = v; break; } }
  const curve = filled.map((v) => Math.round((v ?? 1) * 1000) / 1000);
  const coverage = cntAcc.map((c) => Math.round((c / events) * 1000) / 1000);

  durs.sort((a, b) => a - b);
  const medianDurS = durs.length ? Math.round(durs[Math.floor(durs.length / 2)]!) : null;

  // Plot-fraction → bin index, clamped into the window.
  const binAt = (f: number) => Math.round(Math.max(0, Math.min(1, f)) * (SP_BINS - 1));
  const meanBins = (loF: number, hiF: number) => {
    const lo = binAt(loF);
    const hi = binAt(hiF);
    let sum = 0;
    let n = 0;
    for (let i = lo; i <= hi; i++) { sum += curve[i]!; n++; }
    return n ? Math.round((sum / n) * 1000) / 1000 : 1;
  };

  return {
    videos,
    events,
    startFrac: Math.round(startFrac * 1000) / 1000,
    endFrac: Math.round(endFrac * 1000) / 1000,
    curve,
    coverage,
    medianDurS,
    beforeAvg: meanBins(0, startFrac), // the lead-in
    insideAvg: meanBins(startFrac, endFrac), // the read band
  };
}

export async function computeChannelContent(
  db: ReturnType<typeof createDb>,
  channelId: string,
  includeShorts = false,
): Promise<ChannelContentResp> {
  // Heatmaps for this channel's videos, newest/most-watched first, with a canonical
  // title and the latest view count for the leaderboard. Shorts are fetched too (so we
  // can tell whether the toggle is worth showing) but skipped in the loop by default.
  const rows = await db.execute<{
    video_id: string;
    is_short: boolean | null;
    title: string | null;
    views: number | null;
    duration_ms: number | null;
    markers: RawMarker[];
  }>(sql`
    SELECT h.video_id, v.is_short, ct.title, vs.views, h.duration_ms, h.markers
    FROM video_heatmap h
    JOIN videos v ON v.id = h.video_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = h.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    LEFT JOIN LATERAL (
      SELECT views FROM video_stats WHERE video_id = h.video_id ORDER BY observed_at DESC LIMIT 1
    ) vs ON true
    WHERE v.channel_id = ${channelId}
      AND jsonb_typeof(h.markers) = 'array'
      AND jsonb_array_length(h.markers) > 4
    LIMIT 1000
  `);

  const per: ChannelContentVideo[] = [];
  const curveAcc = new Array<number>(CURVE_BINS).fill(0);
  let curveN = 0;
  let hasShorts = false;

  for (const r of rows) {
    if (r.is_short) {
      hasShorts = true;
      if (!includeShorts) continue; // excluded from the channel average by default
    }
    const pairs = toPairs((r.markers ?? []) as RawMarker[]);
    if (pairs.length < 5) continue;
    const total = r.duration_ms && r.duration_ms > 0 ? r.duration_ms : pairs[pairs.length - 1]!.c;
    if (total <= 0) continue;

    const all = pairs.map((p) => p.s);
    const avg = mean(all);
    if (avg <= 0) continue;

    const opening = pairs.filter((p) => p.c <= HOOK_FRAC * total).map((p) => p.s);
    const closing = pairs.filter((p) => p.c >= (1 - HOOK_FRAC) * total).map((p) => p.s);
    const hookScore = opening.length ? mean(opening) / avg : all[0]! / avg;
    const endScore = closing.length ? mean(closing) / avg : all[all.length - 1]! / avg;

    let peak = pairs[0]!;
    for (const p of pairs) if (p.s > peak.s) peak = p;

    // Per-video curve normalised to its own peak, so videos contribute shape (not
    // absolute replay magnitude) to the channel average.
    const curve = resample(pairs, total, CURVE_BINS);
    const cMax = Math.max(...curve) || 1;
    for (let i = 0; i < CURVE_BINS; i++) curveAcc[i]! += curve[i]! / cMax;
    curveN++;

    const sparkRaw = resample(pairs, total, SPARK_BINS);
    const sMax = Math.max(...sparkRaw) || 1;

    per.push({
      videoId: r.video_id,
      title: r.title,
      views: r.views !== null ? Number(r.views) : null,
      durationMs: Math.round(total),
      hookScore: Math.round(hookScore * 100) / 100,
      endScore: Math.round(endScore * 100) / 100,
      peakPos: Math.round((peak.c / total) * 1000) / 1000,
      peakMs: Math.round(peak.c),
      shape: classify(hookScore, endScore),
      spark: sparkRaw.map((v) => Math.round((v / sMax) * 1000) / 1000),
    });
  }

  // ---- credited music rollup ----
  const creditedRow = (await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM video_music m JOIN videos v ON v.id = m.video_id
    WHERE v.channel_id = ${channelId}
  `))[0];
  const creditedVideos = Number(creditedRow?.n ?? 0);

  const artists = creditedVideos
    ? await db.execute<{ artist: string; videos: number }>(sql`
        SELECT max(trim(t->>'artist')) AS artist, count(DISTINCT m.video_id)::int AS videos
        FROM video_music m JOIN videos v ON v.id = m.video_id
        CROSS JOIN LATERAL jsonb_array_elements(m.tracks) t
        WHERE v.channel_id = ${channelId} AND NULLIF(trim(t->>'artist'), '') IS NOT NULL
        GROUP BY lower(trim(t->>'artist'))
        ORDER BY videos DESC, artist ASC
        LIMIT 20
      `)
    : [];

  const tracks = creditedVideos
    ? await db.execute<{ title: string; artist: string | null; videos: number }>(sql`
        SELECT max(trim(t->>'title')) AS title, max(NULLIF(trim(t->>'artist'), '')) AS artist,
               count(DISTINCT m.video_id)::int AS videos
        FROM video_music m JOIN videos v ON v.id = m.video_id
        CROSS JOIN LATERAL jsonb_array_elements(m.tracks) t
        WHERE v.channel_id = ${channelId} AND NULLIF(trim(t->>'title'), '') IS NOT NULL
        GROUP BY lower(trim(t->>'title')), lower(COALESCE(trim(t->>'artist'), ''))
        ORDER BY videos DESC, title ASC
        LIMIT 20
      `)
    : [];

  const sbRow = (await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM video_storyboard sb JOIN videos v ON v.id = sb.video_id
    WHERE v.channel_id = ${channelId} AND sb.sheet_count > 0
  `))[0];
  const storyboards = Number(sbRow?.n ?? 0);

  const music =
    creditedVideos > 0
      ? {
          creditedVideos,
          topArtists: artists.map((a) => ({ artist: a.artist, videos: Number(a.videos) })),
          topTracks: tracks.map((t) => ({ title: t.title, artist: t.artist, videos: Number(t.videos) })),
        }
      : null;

  // Nothing to show at all → let the page render its empty state.
  if (per.length === 0 && !music && storyboards === 0) return { status: "not_ready" };

  let heatmap: Extract<ChannelContentResp, { status: "ok" }>["heatmap"] = null;
  if (per.length > 0) {
    const avgCurve =
      curveN > 0 ? curveAcc.map((v) => Math.round((v / curveN) * 1000) / 1000) : new Array<number>(CURVE_BINS).fill(0);

    const buckets = [
      { label: "Anfang", lo: 0, hi: 0.2 },
      { label: "früh", lo: 0.2, hi: 0.4 },
      { label: "Mitte", lo: 0.4, hi: 0.6 },
      { label: "spät", lo: 0.6, hi: 0.8 },
      { label: "Ende", lo: 0.8, hi: 1.01 },
    ];
    const peakDistribution = buckets.map((b) => ({
      label: b.label,
      value: per.filter((p) => p.peakPos >= b.lo && p.peakPos < b.hi).length,
    }));

    const topByHook = [...per].sort((a, b) => b.hookScore - a.hookScore).slice(0, 10);

    const adSegments = await aggregateAdSegments(db, channelId, CURVE_BINS, includeShorts);
    const sponsorReplay = await aggregateSponsorReplay(db, channelId, includeShorts);

    heatmap = {
      videos: per.length,
      avgHookScore: Math.round(mean(per.map((p) => p.hookScore)) * 100) / 100,
      avgEndScore: Math.round(mean(per.map((p) => p.endScore)) * 100) / 100,
      avgCurve,
      peakDistribution,
      topByHook,
      hasShorts,
      adSegments,
      sponsorReplay,
    };
  }

  return { status: "ok", generatedAt: new Date().toISOString(), heatmap, music, storyboards };
}
