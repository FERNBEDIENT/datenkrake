import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Wer wächst?" — channel growth from the `channel_stats` time series.
//
// channel_stats snapshots subscribers + total_views per channel as the worker
// polls. Two very different signals live in there:
//
//   subscribers  — YouTube rounds these to ~3 significant figures, so over a short
//                  tracking window a small channel may not move a single rounded
//                  step. The number is headline-friendly but coarse: we report the
//                  change since tracking began and a compounded per-30-day rate,
//                  and lean on it only for channels with a real, multi-day span.
//   total_views  — the cumulative view counter across the whole catalogue. It ticks
//                  continuously and is *not* coarsely rounded, so views-per-day is
//                  the robust, honest growth signal: how much the back-catalogue is
//                  still being watched right now.
//
// We downsample to the last snapshot of each Berlin day (subscriber counts barely
// move intraday) so a channel tracked for months is still a few hundred rows. The
// "race" chart is each channel's value indexed to 100 at its own first observation,
// plotted against days-since-tracking — so every line starts together and diverges,
// regardless of when the channel was discovered.
// -----------------------------------------------------------------------------

const MIN_SPAN_DAYS = 7; // below this, a growth rate is just rounding noise
const MIN_POINTS = 4; // need a few daily snapshots to draw a trajectory
const RACE_TOP_N = 8; // channels drawn in the multi-line race (by current subs)
const RACE_MAX_POINTS = 60; // even-sampled points per race line
const DAY_MS = 86_400_000;

export type GrowthChannel = {
  id: string;
  title: string | null;
  spanDays: number;
  points: number;
  firstAt: string;
  lastAt: string;
  // subscribers (coarse, YouTube-rounded)
  subsFirst: number | null;
  subsLast: number | null;
  subsDelta: number | null;
  subsPctTotal: number | null; // change over the whole tracked span
  subsPctPer30d: number | null; // compounded monthly rate
  subsPerDay: number | null; // absolute, linear
  // total views (continuous, robust)
  viewsFirst: number | null;
  viewsLast: number | null;
  viewsDelta: number | null;
  viewsPerDay: number | null;
  viewsPctPer30d: number | null;
};

export type GrowthRaceLine = {
  id: string;
  title: string | null;
  // index = value / first * 100, sampled at the shared day offsets below.
  subs: (number | null)[];
  views: (number | null)[];
};

export type ChannelGrowth =
  | { status: "not_ready" }
  | {
      status: "ok";
      generatedAt: string;
      minSpanDays: number;
      n: number;
      // Window actually covered by the data (max span across qualifying channels).
      maxSpanDays: number;
      channels: GrowthChannel[]; // every qualifying channel, sorted by 30d sub growth
      race: {
        dayOffsets: number[]; // shared x-axis: days since each line's own t0
        lines: GrowthRaceLine[]; // top-N channels by current subscribers
      };
    };

type Row = {
  channel_id: string;
  title: string | null;
  observed_at: string;
  subscribers: string | null;
  total_views: string | null;
};

type Snap = { t: number; subs: number | null; views: number | null };

// Linear interpolation of an indexed series at an arbitrary day offset; the inputs
// are (dayOffset, indexValue) pairs sorted ascending. Returns null past the end so
// a shorter-tracked channel's line simply stops rather than flat-lining.
function interpIndex(xs: number[], ys: number[], at: number): number | null {
  if (xs.length === 0) return null;
  if (at < xs[0]!) return null;
  if (at > xs[xs.length - 1]!) return null;
  for (let i = 1; i < xs.length; i++) {
    if (xs[i]! >= at) {
      const x0 = xs[i - 1]!;
      const x1 = xs[i]!;
      const span = x1 - x0;
      if (span <= 0) return ys[i]!;
      return ys[i - 1]! + ((at - x0) / span) * (ys[i]! - ys[i - 1]!);
    }
  }
  return ys[ys.length - 1]!;
}

export async function computeChannelGrowth(db: ReturnType<typeof createDb>): Promise<ChannelGrowth> {
  // Last snapshot of each Berlin day per channel — bounded rows, full history.
  const rows = await db.execute<Row>(sql`
    SELECT DISTINCT ON (cs.channel_id, date_trunc('day', cs.observed_at AT TIME ZONE 'Europe/Berlin'))
      cs.channel_id,
      c.title,
      cs.observed_at,
      cs.subscribers,
      cs.total_views
    FROM channel_stats cs
    JOIN channels c ON c.id = cs.channel_id
    WHERE cs.subscribers IS NOT NULL OR cs.total_views IS NOT NULL
    ORDER BY cs.channel_id,
             date_trunc('day', cs.observed_at AT TIME ZONE 'Europe/Berlin'),
             cs.observed_at DESC
  `);
  if (rows.length === 0) return { status: "not_ready" };

  const byChannel = new Map<string, { title: string | null; snaps: Snap[] }>();
  for (const r of rows) {
    let acc = byChannel.get(r.channel_id);
    if (!acc) byChannel.set(r.channel_id, (acc = { title: r.title, snaps: [] }));
    acc.snaps.push({
      t: new Date(r.observed_at).getTime(),
      subs: r.subscribers == null ? null : Number(r.subscribers),
      views: r.total_views == null ? null : Number(r.total_views),
    });
  }

  const channels: Array<GrowthChannel & { snaps: Snap[] }> = [];
  for (const [id, { title, snaps }] of byChannel) {
    snaps.sort((a, b) => a.t - b.t);
    if (snaps.length < MIN_POINTS) continue;
    const spanDays = (snaps[snaps.length - 1]!.t - snaps[0]!.t) / DAY_MS;
    if (spanDays < MIN_SPAN_DAYS) continue;

    const firstSubs = snaps.find((s) => s.subs != null)?.subs ?? null;
    const lastSubs = [...snaps].reverse().find((s) => s.subs != null)?.subs ?? null;
    const firstViews = snaps.find((s) => s.views != null)?.views ?? null;
    const lastViews = [...snaps].reverse().find((s) => s.views != null)?.views ?? null;

    const subsDelta = firstSubs != null && lastSubs != null ? lastSubs - firstSubs : null;
    const subsPctTotal = firstSubs && subsDelta != null ? subsDelta / firstSubs : null;
    const subsPctPer30d =
      firstSubs && lastSubs != null && firstSubs > 0
        ? Math.pow(lastSubs / firstSubs, 30 / spanDays) - 1
        : null;
    const subsPerDay = subsDelta != null && spanDays > 0 ? subsDelta / spanDays : null;

    const viewsDelta = firstViews != null && lastViews != null ? lastViews - firstViews : null;
    const viewsPerDay = viewsDelta != null && spanDays > 0 ? viewsDelta / spanDays : null;
    const viewsPctPer30d =
      firstViews && lastViews != null && firstViews > 0
        ? Math.pow(lastViews / firstViews, 30 / spanDays) - 1
        : null;

    channels.push({
      id,
      title,
      spanDays,
      points: snaps.length,
      firstAt: new Date(snaps[0]!.t).toISOString(),
      lastAt: new Date(snaps[snaps.length - 1]!.t).toISOString(),
      subsFirst: firstSubs,
      subsLast: lastSubs,
      subsDelta,
      subsPctTotal,
      subsPctPer30d,
      subsPerDay,
      viewsFirst: firstViews,
      viewsLast: lastViews,
      viewsDelta,
      viewsPerDay,
      viewsPctPer30d,
      snaps,
    });
  }
  if (channels.length === 0) return { status: "not_ready" };

  const maxSpanDays = Math.max(...channels.map((c) => c.spanDays));

  // Race chart: index each channel to 100 at its own first observation, sampled
  // at a shared set of day offsets so the lines share an x-axis.
  const dayOffsets = Array.from(
    { length: RACE_MAX_POINTS },
    (_, i) => (i / (RACE_MAX_POINTS - 1)) * maxSpanDays,
  );
  const racePick = [...channels]
    .sort((a, b) => (b.subsLast ?? 0) - (a.subsLast ?? 0))
    .slice(0, RACE_TOP_N);
  const lines: GrowthRaceLine[] = racePick.map((c) => {
    const t0 = c.snaps[0]!.t;
    const subX: number[] = [];
    const subY: number[] = [];
    const viewX: number[] = [];
    const viewY: number[] = [];
    const subBase = c.subsFirst;
    const viewBase = c.viewsFirst;
    for (const s of c.snaps) {
      const off = (s.t - t0) / DAY_MS;
      if (s.subs != null && subBase) {
        subX.push(off);
        subY.push((s.subs / subBase) * 100);
      }
      if (s.views != null && viewBase) {
        viewX.push(off);
        viewY.push((s.views / viewBase) * 100);
      }
    }
    return {
      id: c.id,
      title: c.title,
      subs: dayOffsets.map((d) => roundOrNull(interpIndex(subX, subY, d))),
      views: dayOffsets.map((d) => roundOrNull(interpIndex(viewX, viewY, d))),
    };
  });

  // Lead with the strongest sub growth; coarse-but-headline. Channels with no
  // subscriber movement sort to the bottom but stay listed.
  channels.sort((a, b) => (b.subsPctPer30d ?? -Infinity) - (a.subsPctPer30d ?? -Infinity));

  return {
    status: "ok",
    generatedAt: new Date().toISOString(),
    minSpanDays: MIN_SPAN_DAYS,
    n: channels.length,
    maxSpanDays,
    channels: channels.map(strip),
    race: { dayOffsets: dayOffsets.map((d) => Math.round(d * 10) / 10), lines },
  };
}

function roundOrNull(v: number | null): number | null {
  return v == null ? null : Math.round(v * 100) / 100;
}

function strip(c: GrowthChannel & { snaps: Snap[] }): GrowthChannel {
  const { snaps: _snaps, ...rest } = c;
  void _snaps;
  return rest;
}
