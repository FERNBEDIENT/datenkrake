import { sql, type createDb } from "@datenkrake/db";

// Detailed publishing-time analytics, computed from `published_at` interpreted
// in Europe/Berlin. Shared by the global /stats page and per-channel pages.
// Scope to one channel by passing `channelId`; omit it for the whole corpus.

export type HalfHourCell = { dow: number; slot: number; count: number }; // dow 1..7, slot 0..47 (½-hour)
export type YearAvgPoint = { year: number; n: number; avgHour: number; stdHours: number };
export type MonthCount = { month: string; count: number };

export type PublishingDetail = {
  n: number;
  halfHourHeatmap: HalfHourCell[];
  byYear: YearAvgPoint[];
  monthly: MonthCount[];
  onHourPct: number; // uploaded exactly at :00
  onQuarterPct: number; // uploaded at :00/:15/:30/:45
  weekdayPct: number; // Mon–Fri
  weekendPct: number; // Sat–Sun
  medianGapDays: number | null; // median time between a channel's consecutive uploads
  peakSlotDow: number;
  peakSlotSlot: number; // 0..47
  fiveMinOfDay: number[]; // 288 bins (00:00..24:00, 5-min steps)
  minuteOfHour: number[]; // 60 bins (which minute within the hour)
  dayOfMonth: number[]; // 31 bins (index 0 = day 1)
  weekOfYear: number[]; // 53 bins (index 0 = ISO week 1)
  dayOfYear: number[]; // 366 bins (index 0 = day 1)
};

const BERLIN = sql`AT TIME ZONE 'Europe/Berlin'`;

export async function computePublishing(
  db: ReturnType<typeof createDb>,
  channelId?: string,
): Promise<PublishingDetail> {
  const chan = channelId ? sql`AND channel_id = ${channelId}` : sql``;
  // local timestamp expression reused across queries
  const lt = sql`(published_at ${BERLIN})`;

  // Generic 1-D histogram: GROUP BY a bucket expression into a fixed-size array.
  // `offset` shifts the bucket value into the array index (e.g. day-of-month is 1-based).
  async function hist(bucketExpr: ReturnType<typeof sql>, size: number, offset = 0): Promise<number[]> {
    const rows = await db.execute<{ b: number; n: number }>(sql`
      SELECT (${bucketExpr})::int AS b, count(*)::int AS n
      FROM videos
      WHERE published_at IS NOT NULL ${chan}
      GROUP BY 1
    `);
    const arr = new Array<number>(size).fill(0);
    for (const r of rows) {
      const i = Number(r.b) - offset;
      if (i >= 0 && i < size) arr[i] = Number(r.n);
    }
    return arr;
  }

  const secOfDay = sql`EXTRACT(EPOCH FROM (${lt})::time)`;
  const [fiveMinOfDay, minuteOfHour, dayOfMonth, weekOfYear, dayOfYear] = await Promise.all([
    hist(sql`floor(${secOfDay} / 300)`, 288, 0),
    hist(sql`EXTRACT(MINUTE FROM ${lt})`, 60, 0),
    hist(sql`EXTRACT(DAY FROM ${lt})`, 31, 1),
    hist(sql`EXTRACT(WEEK FROM ${lt})`, 53, 1),
    hist(sql`EXTRACT(DOY FROM ${lt})`, 366, 1),
  ]);

  // --- ½-hour weekday heatmap (7 × 48) ---
  const heatRows = await db.execute<{ dow: number; slot: number; n: number }>(sql`
    SELECT
      EXTRACT(ISODOW FROM ${lt})::int AS dow,
      (EXTRACT(HOUR FROM ${lt})::int * 2 + (EXTRACT(MINUTE FROM ${lt})::int / 30))::int AS slot,
      count(*)::int AS n
    FROM videos
    WHERE published_at IS NOT NULL ${chan}
    GROUP BY 1, 2
  `);
  const halfHourHeatmap: HalfHourCell[] = [];
  let peakSlotDow = 1;
  let peakSlotSlot = 0;
  let peakN = -1;
  for (const r of heatRows) {
    const dow = Number(r.dow);
    const slot = Number(r.slot);
    const count = Number(r.n);
    if (dow < 1 || dow > 7 || slot < 0 || slot > 47) continue;
    halfHourHeatmap.push({ dow, slot, count });
    if (count > peakN) { peakN = count; peakSlotDow = dow; peakSlotSlot = slot; }
  }

  // --- average time-of-day per year (circular mean) + spread ---
  const yearRows = await db.execute<{ year: number; n: number; s: number; c: number; std_sec: number | null }>(sql`
    SELECT
      EXTRACT(YEAR FROM ${lt})::int AS year,
      count(*)::int AS n,
      avg(sin(2 * pi() * EXTRACT(EPOCH FROM (${lt})::time) / 86400)) AS s,
      avg(cos(2 * pi() * EXTRACT(EPOCH FROM (${lt})::time) / 86400)) AS c,
      stddev_pop(EXTRACT(EPOCH FROM (${lt})::time)) AS std_sec
    FROM videos
    WHERE published_at IS NOT NULL ${chan}
    GROUP BY 1
    ORDER BY 1
  `);
  const byYear: YearAvgPoint[] = yearRows.map((r) => {
    let theta = Math.atan2(Number(r.s), Number(r.c)); // [-π, π]
    if (theta < 0) theta += 2 * Math.PI;
    const avgHour = (theta / (2 * Math.PI)) * 24;
    return {
      year: Number(r.year),
      n: Number(r.n),
      avgHour,
      stdHours: r.std_sec == null ? 0 : Number(r.std_sec) / 3600,
    };
  });

  // --- monthly cadence (full history) ---
  const monthRows = await db.execute<{ month: string; n: number }>(sql`
    SELECT to_char(date_trunc('month', ${lt}), 'YYYY-MM') AS month, count(*)::int AS n
    FROM videos
    WHERE published_at IS NOT NULL ${chan}
    GROUP BY 1
    ORDER BY 1
  `);
  const monthly: MonthCount[] = monthRows.map((r) => ({ month: r.month, count: Number(r.n) }));

  // --- alignment + weekday/weekend split ---
  const aggRows = await db.execute<{
    n: number; on_hour: number; on_quarter: number; weekday: number; weekend: number;
  }>(sql`
    SELECT
      count(*)::int AS n,
      count(*) FILTER (WHERE EXTRACT(MINUTE FROM ${lt})::int = 0)::int AS on_hour,
      count(*) FILTER (WHERE EXTRACT(MINUTE FROM ${lt})::int IN (0, 15, 30, 45))::int AS on_quarter,
      count(*) FILTER (WHERE EXTRACT(ISODOW FROM ${lt})::int <= 5)::int AS weekday,
      count(*) FILTER (WHERE EXTRACT(ISODOW FROM ${lt})::int >= 6)::int AS weekend
    FROM videos
    WHERE published_at IS NOT NULL ${chan}
  `);
  const agg = aggRows[0] ?? { n: 0, on_hour: 0, on_quarter: 0, weekday: 0, weekend: 0 };
  const n = Number(agg.n);
  const pct = (x: number) => (n > 0 ? (Number(x) / n) * 100 : 0);

  // --- median gap between a channel's consecutive uploads (days) ---
  const gapRows = await db.execute<{ median_gap_days: number | null }>(sql`
    WITH g AS (
      SELECT
        EXTRACT(EPOCH FROM (
          (${lt}) - lag(${lt}) OVER (PARTITION BY channel_id ORDER BY published_at)
        )) / 86400 AS gap_days
      FROM videos
      WHERE published_at IS NOT NULL ${chan}
    )
    SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY gap_days) AS median_gap_days
    FROM g
    WHERE gap_days IS NOT NULL
  `);
  const medianGapRaw = gapRows[0]?.median_gap_days;
  const medianGapDays = medianGapRaw == null ? null : Number(medianGapRaw);

  return {
    n,
    halfHourHeatmap,
    byYear,
    monthly,
    onHourPct: pct(agg.on_hour),
    onQuarterPct: pct(agg.on_quarter),
    weekdayPct: pct(agg.weekday),
    weekendPct: pct(agg.weekend),
    medianGapDays,
    peakSlotDow,
    peakSlotSlot,
    fiveMinOfDay,
    minuteOfHour,
    dayOfMonth,
    weekOfYear,
    dayOfYear,
  };
}

// -----------------------------------------------------------------------------
// Per-channel breakdown of the 1-D publishing distributions, for the colour-coded
// overlays on the global /stats page. Each distribution is [channelIndex][bin].
// -----------------------------------------------------------------------------

export type PublishingPerChannel = {
  channels: { id: string; title: string | null; n: number }[]; // ordered; colour index = position
  fiveMinOfDay: number[][]; // [ch][288]
  minuteOfHour: number[][]; // [ch][60]
  dayOfMonth: number[][]; // [ch][31]
  weekOfYear: number[][]; // [ch][53]
  dayOfYear: number[][]; // [ch][366]
};

export async function computePublishingPerChannel(
  db: ReturnType<typeof createDb>,
): Promise<PublishingPerChannel> {
  const lt = sql`(published_at ${BERLIN})`;

  const chanRows = await db.execute<{ id: string; title: string | null; n: number }>(sql`
    SELECT v.channel_id AS id, c.title, count(*)::int AS n
    FROM videos v
    JOIN channels c ON c.id = v.channel_id
    WHERE v.published_at IS NOT NULL
    GROUP BY 1, 2
    ORDER BY n DESC
  `);
  const channels = chanRows.map((r) => ({ id: r.id, title: r.title, n: Number(r.n) }));
  const indexOf = new Map(channels.map((c, i) => [c.id, i]));

  // GROUP BY channel + bucket, then scatter into [channelIndex][bin].
  async function histByChannel(bucketExpr: ReturnType<typeof sql>, size: number, offset = 0): Promise<number[][]> {
    const rows = await db.execute<{ ch: string; b: number; n: number }>(sql`
      SELECT channel_id AS ch, (${bucketExpr})::int AS b, count(*)::int AS n
      FROM videos
      WHERE published_at IS NOT NULL
      GROUP BY 1, 2
    `);
    const out = channels.map(() => new Array<number>(size).fill(0));
    for (const r of rows) {
      const ci = indexOf.get(r.ch);
      if (ci == null) continue;
      const i = Number(r.b) - offset;
      if (i >= 0 && i < size) out[ci]![i] = Number(r.n);
    }
    return out;
  }

  const secOfDay = sql`EXTRACT(EPOCH FROM (${lt})::time)`;
  const [fiveMinOfDay, minuteOfHour, dayOfMonth, weekOfYear, dayOfYear] = await Promise.all([
    histByChannel(sql`floor(${secOfDay} / 300)`, 288, 0),
    histByChannel(sql`EXTRACT(MINUTE FROM ${lt})`, 60, 0),
    histByChannel(sql`EXTRACT(DAY FROM ${lt})`, 31, 1),
    histByChannel(sql`EXTRACT(WEEK FROM ${lt})`, 53, 1),
    histByChannel(sql`EXTRACT(DOY FROM ${lt})`, 366, 1),
  ]);

  return { channels, fiveMinOfDay, minuteOfHour, dayOfMonth, weekOfYear, dayOfYear };
}
