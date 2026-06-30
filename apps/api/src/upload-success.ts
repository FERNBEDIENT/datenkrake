import { sql, type createDb } from "@datenkrake/db";

// -----------------------------------------------------------------------------
// "Erfolg vs. Upload-Zeit" — does the clock time a video goes up predict how
// well it does?
//
// Raw view counts can't be compared across channels (a small channel's hit has
// fewer views than a big channel's flop) or across age (a five-year-old video
// has had far longer to accumulate views). So success is measured as a video's
// VIEW PERCENTILE *within its own channel and upload year*: 0 = the channel's
// worst that year, 100 = its best. Partitioning by year strips out most of the
// age advantage — we only ever compare videos that had the same time to grow.
//
// Each video's percentile is then bucketed by its upload weekday × daypart
// (Europe/Berlin). A bucket scoring above 50 means videos uploaded then tend to
// land in the upper half of their channel's catalogue. Shorts and livestream
// archives are excluded; only (channel, year) groups with enough videos to rank
// meaningfully are kept.
// -----------------------------------------------------------------------------

const BERLIN = sql`AT TIME ZONE 'Europe/Berlin'`;
const MIN_PER_GROUP = 5; // videos a (channel, year) needs before its ranks count

// Daypart blocks (local hour → block index), labelled for the kiosk.
export const DAYPARTS = [
  { label: "Nacht", hours: "0–5" },
  { label: "Vormittag", hours: "6–11" },
  { label: "Nachmittag", hours: "12–17" },
  { label: "Abend", hours: "18–23" },
] as const;
const blockOf = (hour: number) => Math.min(3, Math.floor(hour / 6));

export type UploadSuccessBucket = { key: number; n: number; score: number }; // score = mean percentile 0–100
export type UploadSuccessCell = { dow: number; block: number; n: number; score: number };

export type UploadSuccess = {
  generatedAt: string;
  n: number; // videos included
  channels: number;
  minPerGroup: number;
  baseline: number; // 50 — a video's own-channel median
  byDow: UploadSuccessBucket[]; // dow 1..7
  byBlock: UploadSuccessBucket[]; // block 0..3
  grid: UploadSuccessCell[]; // dow × daypart, only populated cells
};

export async function computeUploadSuccess(
  db: ReturnType<typeof createDb>,
): Promise<UploadSuccess> {
  const lt = sql`(v.published_at ${BERLIN})`;
  const rows = await db.execute<{
    dow: number;
    hour: number;
    channel_id: string;
    pr: number | string;
  }>(sql`
    WITH latest AS (
      SELECT
        v.channel_id,
        EXTRACT(ISODOW FROM ${lt})::int AS dow,
        EXTRACT(HOUR FROM ${lt})::int AS hour,
        EXTRACT(YEAR FROM ${lt})::int AS yr,
        (SELECT vs.views FROM video_stats vs WHERE vs.video_id = v.id ORDER BY vs.observed_at DESC LIMIT 1) AS views
      FROM videos v
      WHERE v.published_at IS NOT NULL
        AND COALESCE(v.is_short, false) = false
        AND v.was_livestream = false
    ),
    pos AS (
      SELECT *, count(*) OVER (PARTITION BY channel_id, yr) AS grp_n
      FROM latest
      WHERE views IS NOT NULL AND views > 0
    )
    SELECT
      dow, hour, channel_id,
      percent_rank() OVER (PARTITION BY channel_id, yr ORDER BY views) AS pr
    FROM pos
    WHERE grp_n >= ${MIN_PER_GROUP}
  `);

  // Accumulate sum-of-percentile and count per weekday, daypart, and the 7×4 grid.
  const dowSum = new Array<number>(8).fill(0); // index by dow 1..7
  const dowN = new Array<number>(8).fill(0);
  const blockSum = new Array<number>(4).fill(0);
  const blockN = new Array<number>(4).fill(0);
  const cellSum = new Map<string, number>();
  const cellN = new Map<string, number>();
  const channels = new Set<string>();
  let n = 0;

  for (const r of rows) {
    const dow = Number(r.dow);
    const hour = Number(r.hour);
    if (dow < 1 || dow > 7 || hour < 0 || hour > 23) continue;
    const pct = Number(r.pr) * 100;
    const block = blockOf(hour);
    n += 1;
    channels.add(r.channel_id);
    dowSum[dow]! += pct;
    dowN[dow]! += 1;
    blockSum[block]! += pct;
    blockN[block]! += 1;
    const key = `${dow}:${block}`;
    cellSum.set(key, (cellSum.get(key) ?? 0) + pct);
    cellN.set(key, (cellN.get(key) ?? 0) + 1);
  }

  const byDow: UploadSuccessBucket[] = [];
  for (let d = 1; d <= 7; d++) {
    const c = dowN[d]!;
    byDow.push({ key: d, n: c, score: c > 0 ? dowSum[d]! / c : 0 });
  }
  const byBlock: UploadSuccessBucket[] = [];
  for (let b = 0; b < 4; b++) {
    const c = blockN[b]!;
    byBlock.push({ key: b, n: c, score: c > 0 ? blockSum[b]! / c : 0 });
  }
  const grid: UploadSuccessCell[] = [];
  for (let d = 1; d <= 7; d++) {
    for (let b = 0; b < 4; b++) {
      const key = `${d}:${b}`;
      const c = cellN.get(key) ?? 0;
      grid.push({ dow: d, block: b, n: c, score: c > 0 ? cellSum.get(key)! / c : 0 });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    n,
    channels: channels.size,
    minPerGroup: MIN_PER_GROUP,
    baseline: 50,
    byDow,
    byBlock,
    grid,
  };
}
