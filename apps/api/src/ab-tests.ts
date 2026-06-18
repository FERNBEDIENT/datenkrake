import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// A/B-test autopsies — the data behind the kiosk "A/B-Tests" page.
//
// YouTube's "Test & Compare" rotates competing thumbnail (+title) bundles and our
// anonymous poller records every bundle it is served in `video_variants`. This
// module reconstructs each test post-mortem:
//
//   * a test = a video whose variants span >= 2 distinct thumbnails (visual test;
//     mere title edits don't qualify), collapsed to one option per thumbnail;
//   * status — "running" (>= 2 variants still in rotation), "decided" (one variant
//     survived the others by a clear margin: the rotation collapsed), or "faded"
//     (polling stopped while still rotating, e.g. the video left the hot tier);
//   * winner — the *surviving* variant for decided tests (what the creator/YouTube
//     settled on, regardless of which one we happened to see most), otherwise the
//     most-served variant;
//   * velocity — views/hour in the 48 h before vs after the rotation collapsed,
//     from the `video_stats` 5-minute snapshots, so the page can show whether the
//     winning thumbnail actually changed the video's trajectory;
//   * spark — an hourly view series around the test for a small inline chart.
//
// Variant observations only exist for hot-polled videos, so the corpus is small;
// the expensive part is the per-video stats series, which we bound to the top
// MAX_DETAILED most recent tests and an explicit time window per video.
// -----------------------------------------------------------------------------

const MIN_OBSERVATIONS = 6; // below this the rotation shares are noise
const MAX_VARIANT_ROWS = 12; // more bundles than this is rotation noise, not a test
const MAX_DETAILED = 40; // tests that get stats series + velocity
const RUNNING_WINDOW_H = 48; // >=2 variants seen this recently → still rotating
const COLLAPSE_MARGIN_H = 24; // survivor must outlive the runner-up by this much
const VELOCITY_WINDOW_H = 72; // views/hour window on each side of the collapse
const VELOCITY_MIN_SPAN_H = 8; // samples in a window must span at least this long
const SPARK_MAX_POINTS = 72;

export type AbVariant = {
  thumbnailId: number;
  title: string; // most-observed title that ran with this thumbnail
  thumb: string; // storage_path; the client converts to a /thumbs/ URL
  customSlot: number | null;
  observationN: number;
  sharePct: number;
  firstSeenAt: string;
  lastSeenAt: string;
  isWinner: boolean;
};

export type AbSparkPoint = { t: string; views: number };

export type AbTest = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  publishedAt: string | null;
  status: "running" | "decided" | "faded";
  testStart: string;
  testEnd: string; // collapse moment (decided) or last variant observation
  durationHours: number;
  totalObservations: number;
  variants: AbVariant[]; // winner first, then by share descending
  velocity: { beforeVph: number; afterVph: number; changePct: number } | null;
  spark: AbSparkPoint[] | null;
  sparkEndIdx: number | null; // index of the point nearest testEnd
};

export type AbTestsResp = {
  generatedAt: string;
  summary: {
    totalTests: number;
    running: number;
    decided: number;
    faded: number;
    medianDurationHours: number | null;
  };
  tests: AbTest[];
};

type VariantAcc = {
  thumbnailId: number;
  title: string;
  titleObs: number; // observations of the representative title bundle
  thumb: string;
  customSlot: number | null;
  observationN: number;
  firstSeen: number; // epoch ms
  lastSeen: number;
};

type VideoAcc = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null;
  publishedAt: number | null;
  byThumb: Map<number, VariantAcc>;
};

const iso = (ms: number) => new Date(ms).toISOString();

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

// Views/hour over the series points inside [fromMs, toMs]: the slope between the
// first and last sample in the window, using their actual timestamps. Sampling is
// 5-minutely for hot videos but can be 6-24 h apart on warm polling, so we accept
// any window with >= 2 samples spanning at least `minSpanH` hours.
// Shared with video-changes.ts, which measures the same before/after velocity
// around manual title/thumbnail edits.
export function windowVph(
  series: { t: number; views: number }[],
  fromMs: number,
  toMs: number,
  minSpanH: number,
): number | null {
  let first: { t: number; views: number } | null = null;
  let last: { t: number; views: number } | null = null;
  for (const p of series) {
    if (p.t < fromMs || p.t > toMs) continue;
    if (!first) first = p;
    last = p;
  }
  if (!first || !last) return null;
  const spanH = (last.t - first.t) / 3_600_000;
  if (spanH < minSpanH) return null;
  return (last.views - first.views) / spanH;
}

export async function computeAbTests(db: ReturnType<typeof createDb>): Promise<AbTestsResp> {
  const rows = await db.execute<{
    video_id: string;
    thumbnail_id: number;
    observation_n: number;
    custom_slot: number | null;
    first_seen: string; // epoch seconds
    last_seen: string;
    title: string;
    storage_path: string;
    channel_id: string;
    channel_title: string | null;
    video_title: string | null;
    published_at: string | null; // epoch seconds
  }>(sql`
    WITH eligible AS (
      SELECT vv.video_id
      FROM video_variants vv
      GROUP BY vv.video_id
      HAVING count(DISTINCT vv.thumbnail_id) >= 2
         AND count(*) <= ${MAX_VARIANT_ROWS}
         AND sum(vv.observation_n) >= ${MIN_OBSERVATIONS}
    )
    SELECT
      vv.video_id, vv.thumbnail_id, vv.observation_n, vv.custom_slot,
      EXTRACT(EPOCH FROM vv.first_seen_at) AS first_seen,
      EXTRACT(EPOCH FROM vv.last_seen_at) AS last_seen,
      vt.title, th.storage_path,
      v.channel_id, c.title AS channel_title, ct.title AS video_title,
      EXTRACT(EPOCH FROM v.published_at) AS published_at
    FROM video_variants vv
    JOIN eligible e ON e.video_id = vv.video_id
    JOIN video_titles vt ON vt.id = vv.title_id
    JOIN thumbnails th ON th.id = vv.thumbnail_id
    JOIN videos v ON v.id = vv.video_id
    JOIN channels c ON c.id = v.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = vv.video_id AND is_canonical = true
      ORDER BY last_seen_at DESC LIMIT 1
    ) ct ON true
    ORDER BY vv.video_id
  `);

  // Group rows per video, collapsing to one option per distinct thumbnail. The
  // representative title is the most-observed bundle for that thumbnail; the
  // observation count and seen-window aggregate over all of its bundles.
  const byVideo = new Map<string, VideoAcc>();
  for (const r of rows) {
    let acc = byVideo.get(r.video_id);
    if (!acc) {
      acc = {
        videoId: r.video_id,
        channelId: r.channel_id,
        channelTitle: r.channel_title,
        videoTitle: r.video_title,
        publishedAt: r.published_at == null ? null : Number(r.published_at) * 1000,
        byThumb: new Map(),
      };
      byVideo.set(r.video_id, acc);
    }
    const thumbId = Number(r.thumbnail_id);
    const obs = Number(r.observation_n);
    const first = Number(r.first_seen) * 1000;
    const last = Number(r.last_seen) * 1000;
    const v = acc.byThumb.get(thumbId);
    if (!v) {
      acc.byThumb.set(thumbId, {
        thumbnailId: thumbId,
        title: r.title,
        titleObs: obs,
        thumb: r.storage_path,
        customSlot: r.custom_slot == null ? null : Number(r.custom_slot),
        observationN: obs,
        firstSeen: first,
        lastSeen: last,
      });
    } else {
      v.observationN += obs;
      v.firstSeen = Math.min(v.firstSeen, first);
      v.lastSeen = Math.max(v.lastSeen, last);
      if (obs > v.titleObs) {
        v.title = r.title;
        v.titleObs = obs;
      }
    }
  }

  const now = Date.now();
  const tests: AbTest[] = [];

  for (const acc of byVideo.values()) {
    const variants = [...acc.byThumb.values()];
    if (variants.length < 2) continue;

    // Require real rotation: at least two distinct thumbnails whose observation
    // windows overlap. A sequential change (old thumbnail disappears, the new one
    // appears) is a manual thumbnail *edit*, not an A/B test.
    const OVERLAP_MIN_MS = 30 * 60 * 1000;
    const rotated = variants.some((a) =>
      variants.some(
        (b) =>
          a !== b &&
          Math.min(a.lastSeen, b.lastSeen) - Math.max(a.firstSeen, b.firstSeen) >= OVERLAP_MIN_MS,
      ),
    );
    if (!rotated) continue;

    const total = variants.reduce((s, v) => s + v.observationN, 0) || 1;
    const testStart = Math.min(...variants.map((v) => v.firstSeen));
    const lastSeens = variants.map((v) => v.lastSeen).sort((a, b) => b - a);
    const lastObs = lastSeens[0]!;
    const runnerUpLast = lastSeens[1]!;

    let status: AbTest["status"];
    let testEnd: number;
    let winner: VariantAcc;
    if (now - runnerUpLast < RUNNING_WINDOW_H * 3_600_000) {
      // Two or more variants still in rotation: no autopsy yet, just a leader.
      status = "running";
      testEnd = lastObs;
      winner = variants.reduce((a, b) => (b.observationN > a.observationN ? b : a));
    } else if (lastObs - runnerUpLast > COLLAPSE_MARGIN_H * 3_600_000) {
      // The rotation collapsed: one variant kept being served well after the
      // others disappeared. The survivor is the winner; the collapse moment is
      // when the runner-up was last seen.
      status = "decided";
      testEnd = runnerUpLast;
      winner = variants.reduce((a, b) => (b.lastSeen > a.lastSeen ? b : a));
    } else {
      // All variants stopped being observed around the same time — the video
      // left hot polling while still rotating. Fall back to the served share.
      status = "faded";
      testEnd = lastObs;
      winner = variants.reduce((a, b) => (b.observationN > a.observationN ? b : a));
    }

    const sorted = variants.sort((a, b) => {
      if (a === winner) return -1;
      if (b === winner) return 1;
      return b.observationN - a.observationN;
    });

    tests.push({
      videoId: acc.videoId,
      channelId: acc.channelId,
      channelTitle: acc.channelTitle,
      videoTitle: acc.videoTitle,
      publishedAt: acc.publishedAt == null ? null : iso(acc.publishedAt),
      status,
      testStart: iso(testStart),
      testEnd: iso(testEnd),
      durationHours: Math.max(0, (testEnd - testStart) / 3_600_000),
      totalObservations: total,
      variants: sorted.map((v) => ({
        thumbnailId: v.thumbnailId,
        title: v.title,
        thumb: v.thumb,
        customSlot: v.customSlot,
        observationN: v.observationN,
        sharePct: (v.observationN / total) * 100,
        firstSeenAt: iso(v.firstSeen),
        lastSeenAt: iso(v.lastSeen),
        isWinner: v === winner,
      })),
      velocity: null,
      spark: null,
      sparkEndIdx: null,
    });
  }

  // Most recent activity first; running tests lead so the wall shows live drama.
  tests.sort((a, b) => {
    if ((a.status === "running") !== (b.status === "running")) {
      return a.status === "running" ? -1 : 1;
    }
    return Date.parse(b.testEnd) - Date.parse(a.testEnd);
  });

  const detailed = tests.slice(0, MAX_DETAILED);

  // Hourly view series per test video, bounded to the test window plus enough
  // padding to measure the post-collapse trajectory. One indexed query per video
  // ((video_id, observed_at) PK) — bounded by MAX_DETAILED.
  for (const t of detailed) {
    const endTsForWindow = Date.parse(t.testEnd);
    // Cover the full pre-collapse velocity window even for tests shorter than it.
    const startMs =
      Math.min(Date.parse(t.testStart), endTsForWindow - VELOCITY_WINDOW_H * 3_600_000) -
      24 * 3_600_000;
    const endMs = Math.min(now, endTsForWindow + VELOCITY_WINDOW_H * 3_600_000);
    const statRows = await db.execute<{ h: string; views: string | null }>(sql`
      SELECT EXTRACT(EPOCH FROM date_trunc('hour', observed_at)) AS h, max(views) AS views
      FROM video_stats
      WHERE video_id = ${t.videoId}
        AND observed_at BETWEEN to_timestamp(${startMs / 1000}) AND to_timestamp(${endMs / 1000})
        AND views IS NOT NULL
      GROUP BY 1
      ORDER BY 1
    `);
    const series = statRows
      .map((r) => ({ t: Number(r.h) * 1000, views: Number(r.views) }))
      .filter((p) => Number.isFinite(p.views));
    if (series.length < 2) continue;

    const endTs = Date.parse(t.testEnd);

    // Velocity before/after the collapse — only meaningful when the test was
    // decided while we kept polling, and only when each window has real coverage.
    if (t.status === "decided") {
      const win = VELOCITY_WINDOW_H * 3_600_000;
      const beforeVph = windowVph(series, endTs - win, endTs, VELOCITY_MIN_SPAN_H);
      const afterVph = windowVph(series, endTs, endTs + win, VELOCITY_MIN_SPAN_H);
      if (beforeVph != null && afterVph != null && beforeVph > 0) {
        t.velocity = {
          beforeVph,
          afterVph,
          changePct: ((afterVph - beforeVph) / beforeVph) * 100,
        };
      }
    }

    // Downsample to at most SPARK_MAX_POINTS evenly spaced samples.
    const step = Math.max(1, Math.ceil(series.length / SPARK_MAX_POINTS));
    const spark = series.filter((_, i) => i % step === 0 || i === series.length - 1);
    t.spark = spark.map((p) => ({ t: iso(p.t), views: p.views }));
    // The change is *discovered* at the first sample after the runner-up's last
    // sighting, and that sample's views already reflect the new state (hourly
    // buckets carry max(views)). Mark the last sample at/before testEnd instead —
    // the final point where the old rotation was definitely still live — so the
    // line sits one discovery point before the visible kink.
    let endIdx: number | null = null;
    for (let i = 0; i < spark.length; i++) {
      if (spark[i]!.t <= endTs) endIdx = i;
    }
    t.sparkEndIdx = endIdx;
  }

  const finished = tests.filter((t) => t.status !== "running");
  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalTests: tests.length,
      running: tests.filter((t) => t.status === "running").length,
      decided: tests.filter((t) => t.status === "decided").length,
      faded: tests.filter((t) => t.status === "faded").length,
      medianDurationHours: median(finished.map((t) => t.durationHours)),
    },
    tests: detailed,
  };
}
