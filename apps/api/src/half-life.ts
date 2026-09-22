import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Halbwertszeit" — how fast a video earns its lifetime views.
//
// `video_stats` snapshots the cumulative view counter (5-min hot polling), so for
// every video we caught at birth we can reconstruct its whole launch curve. A
// video qualifies when the first snapshot landed within FIRST_SNAPSHOT_MAX_H of
// publish (otherwise the interesting part is missing) and it has been tracked for
// at least MIN_TRACK_DAYS. Views at min(last snapshot, REF_DAYS) serve as the
// video's reference total; the half-life is the (interpolated) age at which the
// counter crossed 50% of that reference. Normalising each curve by its reference
// makes videos of any size comparable, and the per-channel median at fixed age
// checkpoints is that channel's decay fingerprint.
//
// The snapshot series is downsampled in SQL (hourly for the first 48 h, daily
// after) so a few hundred qualifying videos stay at well under ~100 rows each —
// cheap enough for the shared hourly stats cache on the OOM-prone box. Counter
// corrections (views going down) are smoothed away with a running max.
// -----------------------------------------------------------------------------

const FIRST_SNAPSHOT_MAX_H = 12;
const MIN_TRACK_DAYS = 14;
const REF_DAYS = 28;
const MIN_REF_VIEWS = 200;
const MIN_CHANNEL_VIDEOS = 4;
const MIN_VIDEOS_PER_CHECKPOINT = 3;
const EXTREME_MIN_REF_VIEWS = 1000;
const EXTREME_N = 5;

// Age checkpoints (hours since publish) at which every curve is sampled. The
// snapshot series is bucketed hourly for the first 48 h and daily afterwards, so
// sample at that native resolution: every hour up to 48 h, then every day out to
// REF_DAYS. Denser checkpoints = smoother curves without inventing data.
const CHECKPOINTS_H = [
  ...Array.from({ length: 48 }, (_, i) => i + 1), // 1 h … 48 h, hourly
  ...Array.from({ length: REF_DAYS - 2 }, (_, i) => (i + 3) * 24), // day 3 … day 28, daily
];

// Window of the "all videos in one graph" chart: every qualifying video is
// tracked for at least MIN_TRACK_DAYS, so the first two weeks is the longest
// span on which all curves are comparable.
const TWO_WEEKS_H = MIN_TRACK_DAYS * 24;

export type HalfLifeVideo = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  halfLifeH: number;
  day1Share: number;
  refViews: number;
  refAgeDays: number;
};

// One video's normalised launch curve over the first two weeks: share of its
// reference views (same denominator as the half-life) sampled at the checkpoints
// up to TWO_WEEKS_H. `kind` flags the highlighted extremes so the "all videos"
// chart can lift the Strohfeuer/Dauerbrenner out of the background.
export type HalfLifeCurve = {
  videoId: string;
  title: string | null;
  channelId: string;
  channelTitle: string | null;
  halfLifeH: number;
  refViews: number;
  kind: "fast" | "slow" | null;
  curve: number[];
};

export type HalfLifeChannel = {
  channelId: string;
  title: string | null;
  n: number;
  medianHalfLifeH: number;
  medianDay1Share: number;
  medianWeek1Share: number;
  // Median share of reference views per checkpoint; null where fewer than
  // MIN_VIDEOS_PER_CHECKPOINT videos have data (video younger than checkpoint).
  curve: (number | null)[];
};

export type HalfLife =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      params: {
        refDays: number;
        minTrackDays: number;
        maxFirstSnapshotHours: number;
        minRefViews: number;
        minChannelVideos: number;
      };
      checkpointsH: number[];
      curveCheckpointsH: number[];
      overallCurve: (number | null)[];
      n: number;
      overall: { medianHalfLifeH: number; medianDay1Share: number; medianWeek1Share: number };
      channels: HalfLifeChannel[];
      curves: HalfLifeCurve[];
      fastest: HalfLifeVideo[];
      slowest: HalfLifeVideo[];
    };

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

type Point = { age: number; views: number };

// Linear interpolation on a monotone (age, views) series; clamps outside.
function interp(points: Point[], age: number): number {
  if (points.length === 0) return 0;
  if (age <= points[0]!.age) return points[0]!.views;
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    if (p.age >= age) {
      const q = points[i - 1]!;
      const span = p.age - q.age;
      return span <= 0 ? p.views : q.views + ((age - q.age) / span) * (p.views - q.views);
    }
  }
  return points[points.length - 1]!.views;
}

// First (interpolated) age at which the counter crossed `target` views.
function crossingAge(points: Point[], target: number): number {
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (p.views >= target) {
      const q = i > 0 ? points[i - 1]! : { age: 0, views: 0 };
      const dv = p.views - q.views;
      return dv <= 0 ? p.age : q.age + ((target - q.views) / dv) * (p.age - q.age);
    }
  }
  return points[points.length - 1]!.age;
}

export async function computeHalfLife(db: ReturnType<typeof createDb>): Promise<HalfLife> {
  // Qualifying videos. `first_seen_at` cheaply pre-filters to videos discovered
  // near publish before the per-video stats aggregate confirms the actual first
  // snapshot; premieres can be discovered before their publish time, hence the
  // one-sided bound.
  const qualified = sql`
    q AS (
      SELECT v.id, v.channel_id, v.published_at
      FROM videos v
      WHERE v.published_at IS NOT NULL
        AND COALESCE(v.is_short, false) = false
        AND v.was_livestream = false
        AND v.first_seen_at <= v.published_at + (${FIRST_SNAPSHOT_MAX_H} * interval '1 hour')
        AND v.published_at <= now() - (${MIN_TRACK_DAYS} * interval '1 day')
    ),
    b AS (
      SELECT q.id, q.channel_id, q.published_at,
             min(s.observed_at) AS first_obs,
             max(s.observed_at) AS last_obs
      FROM q
      JOIN video_stats s ON s.video_id = q.id AND s.views IS NOT NULL
      GROUP BY q.id, q.channel_id, q.published_at
    ),
    ok AS (
      SELECT b.id, b.channel_id, b.published_at
      FROM b
      WHERE b.first_obs <= b.published_at + (${FIRST_SNAPSHOT_MAX_H} * interval '1 hour')
        AND b.last_obs >= b.published_at + (${MIN_TRACK_DAYS} * interval '1 day')
    )
  `;

  const metaRows = await db.execute<{
    id: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
  }>(sql`
    WITH ${qualified}
    SELECT ok.id, ok.channel_id, c.title AS channel_title, vt.title AS video_title
    FROM ok
    JOIN channels c ON c.id = ok.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = ok.id
      ORDER BY is_canonical DESC, last_seen_at DESC
      LIMIT 1
    ) vt ON true
  `);
  if (metaRows.length === 0) return { status: "not_ready" };

  const seriesRows = await db.execute<{ video_id: string; age_h: string; views: string }>(sql`
    WITH ${qualified}
    SELECT DISTINCT ON (y.video_id, y.bucket) y.video_id, y.age_h, y.views
    FROM (
      SELECT s.video_id,
             EXTRACT(EPOCH FROM (s.observed_at - ok.published_at)) / 3600.0 AS age_h,
             s.views,
             s.observed_at,
             CASE WHEN s.observed_at < ok.published_at + interval '48 hours'
                  THEN date_trunc('hour', s.observed_at)
                  ELSE date_trunc('day', s.observed_at) END AS bucket
      FROM video_stats s
      JOIN ok ON ok.id = s.video_id
      WHERE s.views IS NOT NULL
        AND s.observed_at >= ok.published_at
        AND s.observed_at <= ok.published_at + (${REF_DAYS} * interval '1 day')
    ) y
    ORDER BY y.video_id, y.bucket, y.observed_at
  `);

  const meta = new Map(metaRows.map((m) => [m.id, m]));
  const byVideo = new Map<string, Point[]>();
  for (const r of seriesRows) {
    let pts = byVideo.get(r.video_id);
    if (!pts) byVideo.set(r.video_id, (pts = []));
    pts.push({ age: Number(r.age_h), views: Number(r.views) });
  }

  const videos: Array<HalfLifeVideo & { week1Share: number; refAgeH: number; points: Point[] }> = [];
  for (const [videoId, raw] of byVideo) {
    const m = meta.get(videoId);
    if (!m || raw.length < 4) continue;
    raw.sort((a, b) => a.age - b.age);
    // The counter is cumulative and starts at 0 on publish; anchor there and
    // smooth corrections (drops) away with a running max.
    const points: Point[] = [{ age: 0, views: 0 }];
    let run = 0;
    for (const p of raw) {
      run = Math.max(run, p.views);
      points.push({ age: p.age, views: run });
    }
    const last = points[points.length - 1]!;
    const refViews = last.views;
    if (refViews < MIN_REF_VIEWS) continue;
    videos.push({
      videoId,
      title: m.video_title,
      channelId: m.channel_id,
      channelTitle: m.channel_title,
      halfLifeH: crossingAge(points, refViews / 2),
      day1Share: interp(points, 24) / refViews,
      week1Share: interp(points, 168) / refViews,
      refViews,
      refAgeDays: last.age / 24,
      refAgeH: last.age,
      points,
    });
  }
  if (videos.length === 0) return { status: "not_ready" };

  // Per-channel fingerprint: median normalised curve + median half-life.
  const byChannel = new Map<string, typeof videos>();
  for (const v of videos) {
    let list = byChannel.get(v.channelId);
    if (!list) byChannel.set(v.channelId, (list = []));
    list.push(v);
  }
  const channels: HalfLifeChannel[] = [];
  for (const [channelId, vids] of byChannel) {
    if (vids.length < MIN_CHANNEL_VIDEOS) continue;
    const curve = CHECKPOINTS_H.map((h) => {
      const shares = vids
        .filter((v) => h <= v.refAgeH)
        .map((v) => interp(v.points, h) / v.refViews);
      return shares.length >= MIN_VIDEOS_PER_CHECKPOINT ? median(shares) : null;
    });
    channels.push({
      channelId,
      title: vids[0]!.channelTitle,
      n: vids.length,
      medianHalfLifeH: median(vids.map((v) => v.halfLifeH)),
      medianDay1Share: median(vids.map((v) => v.day1Share)),
      medianWeek1Share: median(vids.map((v) => v.week1Share)),
      curve,
    });
  }
  channels.sort((a, b) => a.medianHalfLifeH - b.medianHalfLifeH);

  // Average launch curve across all qualifying videos: mean share of reference
  // views at each checkpoint (only counting videos already old enough to have
  // data there). Drawn as the reference line in both charts.
  const overallCurve = CHECKPOINTS_H.map((h) => {
    const shares = videos.filter((v) => h <= v.refAgeH).map((v) => interp(v.points, h) / v.refViews);
    return shares.length >= MIN_VIDEOS_PER_CHECKPOINT
      ? shares.reduce((a, b) => a + b, 0) / shares.length
      : null;
  });

  const strip = ({ videoId, title, channelId, channelTitle, halfLifeH, day1Share, refViews, refAgeDays }: (typeof videos)[number]): HalfLifeVideo =>
    ({ videoId, title, channelId, channelTitle, halfLifeH, day1Share, refViews, refAgeDays });
  const extremes = videos.filter((v) => v.refViews >= EXTREME_MIN_REF_VIEWS);
  extremes.sort((a, b) => a.halfLifeH - b.halfLifeH);
  const fastest = extremes.slice(0, EXTREME_N);
  const slowest = extremes.slice(-EXTREME_N).reverse();

  // Per-video curves for the single "all videos in two weeks" graph. Same
  // normalisation as the half-life (share of reference views), but only sampled
  // through TWO_WEEKS_H so every curve spans the full common window. The handful
  // of extremes get tagged so the chart can highlight them above the rest.
  const curveCheckpointsH = CHECKPOINTS_H.filter((h) => h <= TWO_WEEKS_H);
  const fastIds = new Set(fastest.map((v) => v.videoId));
  const slowIds = new Set(slowest.map((v) => v.videoId));
  const curves: HalfLifeCurve[] = videos
    .slice()
    .sort((a, b) => a.halfLifeH - b.halfLifeH)
    .map((v) => ({
      videoId: v.videoId,
      title: v.title,
      channelId: v.channelId,
      channelTitle: v.channelTitle,
      halfLifeH: v.halfLifeH,
      refViews: v.refViews,
      kind: fastIds.has(v.videoId) ? "fast" : slowIds.has(v.videoId) ? "slow" : null,
      curve: curveCheckpointsH.map((h) => interp(v.points, h) / v.refViews),
    }));

  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    params: {
      refDays: REF_DAYS,
      minTrackDays: MIN_TRACK_DAYS,
      maxFirstSnapshotHours: FIRST_SNAPSHOT_MAX_H,
      minRefViews: MIN_REF_VIEWS,
      minChannelVideos: MIN_CHANNEL_VIDEOS,
    },
    checkpointsH: CHECKPOINTS_H,
    curveCheckpointsH,
    overallCurve,
    n: videos.length,
    overall: {
      medianHalfLifeH: median(videos.map((v) => v.halfLifeH)),
      medianDay1Share: median(videos.map((v) => v.day1Share)),
      medianWeek1Share: median(videos.map((v) => v.week1Share)),
    },
    channels,
    curves,
    fastest: fastest.map(strip),
    slowest: slowest.map(strip),
  };
}
