import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// Per-channel upload-rhythm analytics — the data behind the kiosk "Upload" page.
//
// Everything is derived from `published_at` interpreted in Europe/Berlin (so the
// clock-time questions read in the local timezone the channels actually post in).
// For every channel we answer: how often do they upload, at what time of day, how
// big are the gaps, how *regular* is the cadence, and how *fixed* is the posting
// time — i.e. does it look scheduled (always the same slot) or random?
//
//   regularityScore  — steadiness of the gaps between uploads. Built from the
//                       coefficient of variation of the gaps (std / mean); a metronome
//                       channel (every gap identical) → CV 0 → score 100.
//   scheduleScore    — concentration of the time-of-day, the mean resultant length R
//                       of the upload angles on a 24h circle. Always 14:00 → R≈1 →
//                       score 100; uniformly spread across the day → R≈0 → score 0.
//   onQuarterPct     — share of uploads landing exactly on :00/:15/:30/:45, the
//                       fingerprint of a scheduled/automated release.
//
// Only ~14 channels and a few thousand dated videos, so we pull the rows once
// (ordered) and do the circular + gap maths in JS rather than in SQL.
// -----------------------------------------------------------------------------

const BERLIN = sql`AT TIME ZONE 'Europe/Berlin'`;
const MIN_UPLOADS = 5; // below this, rhythm metrics are too noisy to rank fairly
// Cadence and time-of-day are dominated by a few extremes (a months-long hiatus, a
// single off-hours upload). We drop the largest 5% before measuring steadiness so an
// otherwise metronomic channel isn't punished for one break.
const TRIM_FRAC = 0.05;

export type UploadRhythmChannel = {
  id: string;
  title: string | null;
  n: number;
  firstUpload: string | null;
  lastUpload: string | null;
  spanDays: number;
  uploadsPerWeek: number;
  uploadsPerMonth: number;
  medianGapDays: number | null;
  meanGapDays: number | null;
  gapCv: number | null; // coefficient of variation of gaps (lower = steadier)
  regularityScore: number; // 0..100 from gapCv
  typicalHour: number; // 0..24, circular mean of upload time-of-day
  hourSpreadHours: number; // circular std dev in hours (lower = fixed time)
  scheduleScore: number; // 0..100 from time-of-day concentration (R)
  onHourPct: number; // share landing exactly on :00
  onQuarterPct: number; // share on :00/:15/:30/:45
  weekdayPct: number; // Mon–Fri
  weekendPct: number;
  topDow: number; // 1..7 (1=Mon) most frequent weekday
  topDowPct: number;
  heatmap: number[]; // length 168, index = (dow-1)*24 + hour
};

// Time windows the kiosk lets you compare the rhythm over. Each is recomputed from
// scratch on its own slice of uploads so every metric (cadence, schedule, heatmap)
// reflects only that window. Bundled together so the client can switch instantly
// without a round trip. `days: null` = all time.
export const UPLOAD_RHYTHM_PERIODS = [
  { key: "3m", days: 91 },
  { key: "1y", days: 365 },
  { key: "3y", days: 1096 },
  { key: "all", days: null },
] as const;

export type UploadRhythmPeriodKey = (typeof UPLOAD_RHYTHM_PERIODS)[number]["key"];

export type UploadRhythm = {
  generatedAt: string;
  minUploads: number;
  // Per period, channels ordered by upload count (within that window), descending.
  periods: Record<UploadRhythmPeriodKey, UploadRhythmChannel[]>;
};

type Acc = {
  title: string | null;
  ts: number[];
  dow: number[];
  hour: number[];
  minute: number[];
  sod: number[];
};

export async function computeUploadRhythm(
  db: ReturnType<typeof createDb>,
): Promise<UploadRhythm> {
  const rows = await db.execute<{
    channel_id: string;
    title: string | null;
    ts: string; // epoch seconds (UTC) — used for gap ordering/diffs
    dow: number; // 1..7 (ISODOW)
    hour: number; // 0..23
    minute: number; // 0..59
    sod: string; // seconds-of-day, local Berlin time (0..86400)
  }>(sql`
    SELECT
      v.channel_id,
      c.title,
      EXTRACT(EPOCH FROM v.published_at) AS ts,
      EXTRACT(ISODOW FROM (v.published_at ${BERLIN}))::int AS dow,
      EXTRACT(HOUR   FROM (v.published_at ${BERLIN}))::int AS hour,
      EXTRACT(MINUTE FROM (v.published_at ${BERLIN}))::int AS minute,
      EXTRACT(EPOCH FROM (v.published_at ${BERLIN})::time) AS sod
    FROM videos v
    JOIN channels c ON c.id = v.channel_id
    WHERE v.published_at IS NOT NULL
    ORDER BY v.channel_id, v.published_at
  `);

  const byChan = new Map<string, Acc>();
  for (const r of rows) {
    let a = byChan.get(r.channel_id);
    if (!a) {
      a = { title: r.title, ts: [], dow: [], hour: [], minute: [], sod: [] };
      byChan.set(r.channel_id, a);
    }
    a.ts.push(Number(r.ts));
    a.dow.push(Number(r.dow));
    a.hour.push(Number(r.hour));
    a.minute.push(Number(r.minute));
    a.sod.push(Number(r.sod));
  }

  const nowTs = Date.now() / 1000;
  const periods = {} as Record<UploadRhythmPeriodKey, UploadRhythmChannel[]>;
  for (const { key, days } of UPLOAD_RHYTHM_PERIODS) {
    const cutoff = days == null ? -Infinity : nowTs - days * 86400;
    const channels: UploadRhythmChannel[] = [];
    for (const [id, a] of byChan) {
      // Rows are time-ordered, so the kept tail starts at the first ts >= cutoff.
      const start = cutoff === -Infinity ? 0 : lowerBound(a.ts, cutoff);
      if (start >= a.ts.length) continue; // no uploads in this window
      const c = computeChannel(id, a, start);
      if (c) channels.push(c);
    }
    channels.sort((x, y) => y.n - x.n);
    periods[key] = channels;
  }

  return { generatedAt: new Date().toISOString(), minUploads: MIN_UPLOADS, periods };
}

// Compute one channel's rhythm metrics over the slice a[start..] (already time-ordered).
function computeChannel(id: string, a: Acc, start: number): UploadRhythmChannel | null {
  const ts = a.ts.slice(start);
  const dowArr = a.dow.slice(start);
  const hourArr = a.hour.slice(start);
  const minuteArr = a.minute.slice(start);
  const sodArr = a.sod.slice(start);
  const n = ts.length;
  if (n === 0) return null;
  {

    // --- cadence: gaps between consecutive uploads (rows arrive time-ordered) ---
    // Median stays on the full set (already robust); mean/CV use the trimmed gaps so
    // the steadiness score reflects the normal rhythm, not the occasional hiatus.
    const gaps: number[] = [];
    for (let i = 1; i < n; i++) gaps.push((ts[i]! - ts[i - 1]!) / 86400);
    const gapsTrimmed = dropLargest(gaps, TRIM_FRAC);
    const medianGapDays = gaps.length ? median(gaps) : null;
    const meanGapDays = gapsTrimmed.length ? mean(gapsTrimmed) : null;
    const gapCv =
      meanGapDays && meanGapDays > 0
        ? std(gapsTrimmed, meanGapDays) / meanGapDays
        : null;
    const regularityScore = gapCv == null ? 0 : Math.round(100 / (1 + gapCv));

    // --- time-of-day: circular statistics on the 24h clock ---
    // Drop the uploads whose time-of-day sits farthest from the provisional mean
    // (the rare off-schedule post) before measuring how tightly the slot is held.
    const angles = sodArr.map((s) => (2 * Math.PI * s) / 86400);
    const provMean = Math.atan2(
      mean(angles.map(Math.sin)),
      mean(angles.map(Math.cos)),
    );
    const keep = keepMaskDropLargest(
      angles.map((ang) => angularDist(ang, provMean)),
      TRIM_FRAC,
    );
    let sumSin = 0;
    let sumCos = 0;
    let nTime = 0;
    for (let i = 0; i < angles.length; i++) {
      if (!keep[i]) continue;
      sumSin += Math.sin(angles[i]!);
      sumCos += Math.cos(angles[i]!);
      nTime++;
    }
    const mSin = sumSin / nTime;
    const mCos = sumCos / nTime;
    const R = Math.min(1, Math.sqrt(mSin * mSin + mCos * mCos)); // 0..1 concentration
    let theta = Math.atan2(mSin, mCos);
    if (theta < 0) theta += 2 * Math.PI;
    const typicalHour = (theta / (2 * Math.PI)) * 24;
    const circStdRad = R > 1e-6 ? Math.sqrt(-2 * Math.log(R)) : Math.PI;
    const hourSpreadHours = Math.min(12, (circStdRad / (2 * Math.PI)) * 24);
    const scheduleScore = Math.round(R * 100);

    // --- alignment, weekday split, weekday profile, dow×hour heatmap ---
    let onHour = 0;
    let onQuarter = 0;
    let weekday = 0;
    let weekend = 0;
    const dowCounts = new Array<number>(8).fill(0);
    const heatmap = new Array<number>(168).fill(0);
    for (let i = 0; i < n; i++) {
      if (minuteArr[i] === 0) onHour++;
      if (minuteArr[i]! % 15 === 0) onQuarter++;
      const d = dowArr[i]!;
      if (d <= 5) weekday++;
      else weekend++;
      dowCounts[d]!++;
      heatmap[(d - 1) * 24 + hourArr[i]!]!++;
    }
    let topDow = 1;
    let topDowN = -1;
    for (let d = 1; d <= 7; d++) {
      if (dowCounts[d]! > topDowN) {
        topDowN = dowCounts[d]!;
        topDow = d;
      }
    }

    const firstTs = ts[0]!;
    const lastTs = ts[n - 1]!;
    const spanDays = (lastTs - firstTs) / 86400;
    const uploadsPerWeek = spanDays > 0 ? (n - 1) / (spanDays / 7) : 0;
    const uploadsPerMonth = spanDays > 0 ? (n - 1) / (spanDays / 30.437) : 0;

    return {
      id,
      title: a.title,
      n,
      firstUpload: new Date(firstTs * 1000).toISOString(),
      lastUpload: new Date(lastTs * 1000).toISOString(),
      spanDays,
      uploadsPerWeek,
      uploadsPerMonth,
      medianGapDays,
      meanGapDays,
      gapCv,
      regularityScore,
      typicalHour,
      hourSpreadHours,
      scheduleScore,
      onHourPct: (onHour / n) * 100,
      onQuarterPct: (onQuarter / n) * 100,
      weekdayPct: (weekday / n) * 100,
      weekendPct: (weekend / n) * 100,
      topDow,
      topDowPct: (topDowN / n) * 100,
      heatmap,
    };
  }
}

// First index i where xs[i] >= target, for an ascending array (binary search).
function lowerBound(xs: number[], target: number): number {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
// Return xs with the largest ⌊frac·n⌋ values removed (one-sided trim).
function dropLargest(xs: number[], frac: number): number[] {
  const k = Math.floor(xs.length * frac);
  if (k <= 0) return xs;
  return [...xs].sort((a, b) => a - b).slice(0, xs.length - k);
}
// Boolean keep-mask (aligned to the input order) that flags the largest ⌊frac·n⌋
// values for dropping — used to trim points by their distance from a centre.
function keepMaskDropLargest(values: number[], frac: number): boolean[] {
  const mask = new Array<boolean>(values.length).fill(true);
  const k = Math.floor(values.length * frac);
  if (k <= 0) return mask;
  const order = values.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
  for (let j = 0; j < k; j++) mask[order[j]![1]!] = false;
  return mask;
}
// Shortest angular distance between two angles (radians), in [0, π].
function angularDist(a: number, b: number): number {
  const d = Math.abs(a - b) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
}
function std(xs: number[], m: number): number {
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) * (b - m), 0) / xs.length);
}
function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}
