import { sql, type createDb } from "@datenkrake/db";
import { blockedChannelsSql, FORCED_CHANNELS_SQL, isForcedChannel, mixWithForced } from "./game-channels.js";

// -----------------------------------------------------------------------------
// "Video-Börse" (Aktien-Modus) — read a video's launch curve like a stock chart.
//
// `video_stats` snapshots the cumulative view counter (5-min hot polling), so for
// every video caught at birth we can reconstruct its launch. A round freezes the
// curve at a decision age (6/12/24/48 h after publish): the player sees the rise
// so far and the "Markterwartung" — the median multiple by which a video at that
// age still grows out to the 14-day horizon. They go long (KAUFEN: Dauerbrenner,
// beats the expectation) or short (VERKAUFEN: Strohfeuer, falls short). The reveal
// animates the rest of the curve and pays out on how far it beat or missed.
//
// The expectation per decision age is the median remaining-growth ratio across the
// WHOLE qualifying pool (not just the dealt sample), so a round is a genuine ~50/50
// and the payout is symmetric. The series is downsampled in SQL (hourly for the
// first 48 h, daily after) exactly like the half-life chart, so this stays cheap
// enough to share the hourly stats cache on the OOM-prone box.
// -----------------------------------------------------------------------------

const FIRST_SNAPSHOT_MAX_H = 12; // must be caught near publish to have a launch
const MIN_TRACK_DAYS = 14; // horizon: tracked long enough to know the outcome
const HORIZON_H = MIN_TRACK_DAYS * 24;
const MAX_AGE = sql`interval '3 years'`; // keep the pool modern/relatable

// Decision points: how far into the launch the player is asked to call it.
const DECISION_AGES_H = [6, 12, 24, 48];
const MIN_DECISION_VIEWS = 50; // a meaningful base for the growth ratio
const MIN_HORIZON_VIEWS = 1000; // real stakes by the horizon
const POOL = 48; // rounds returned; the client rotates through them (recency)

// Plotting checkpoints: hourly through 48 h, then daily to the 14-day horizon.
// Sampling at the snapshot series' native resolution keeps the curve smooth
// without inventing data; the decision ages are all in the hourly stretch.
const CURVE_CHECKPOINTS_H = [
  ...Array.from({ length: 48 }, (_, i) => i + 1), // 1 h … 48 h
  ...Array.from({ length: MIN_TRACK_DAYS - 2 }, (_, i) => (i + 3) * 24), // day 3 … day 14
];

export type StockRound = {
  // videoId doubles as the recency key (one round per video).
  id: string;
  videoId: string;
  videoTitle: string | null;
  channelId: string;
  channelTitle: string | null;
  thumbnail: string | null; // storage_path; convert to a /thumbs/ URL on the client
  publishedAt: string | null;
  horizonDays: number;
  // Parallel sampled launch curve (age in hours, cumulative views), starting at
  // the (0,0) origin. decisionIdx marks the point the player calls.
  t: number[];
  v: number[];
  decisionIdx: number;
  decisionAgeH: number;
  decisionViews: number;
  horizonViews: number;
  // Median remaining-growth multiple at this decision age across the pool: the
  // "Markterwartung". The real outcome is horizonViews / decisionViews; beating
  // this multiple is a KAUFEN win, falling short a VERKAUFEN win.
  expectedRemaining: number;
};

export type StockGameResponse = { rounds: StockRound[] };

// One qualifying video with its launch curve fully reconstructed. Building these
// (the heavy DB + interpolation work) is what gets cached hourly; turning a random
// subset of them into rounds happens per request, so the deal stays random even
// though the universe behind it is cached. See computeStockUniverse / sampleStockRounds.
export type StockCandidate = {
  videoId: string;
  videoTitle: string | null;
  channelId: string;
  channelTitle: string | null;
  thumbnail: string | null;
  publishedAt: string | null;
  t: number[];
  v: number[];
  horizonViews: number;
  // Valid decision points (checkpoint ages with a real base and room to grow, and
  // for which a pool-wide expectation exists). One is chosen at random per deal.
  decisions: Array<{ ageH: number; idx: number; views: number }>;
};

export type StockUniverse = {
  horizonDays: number;
  expectedByAge: Record<number, number>;
  candidates: StockCandidate[];
};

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

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}


export async function computeStockUniverse(db: ReturnType<typeof createDb>): Promise<StockUniverse> {
  const blocked = await blockedChannelsSql(db);
  // Qualifying videos: caught near publish, old enough to have a full 14-day
  // horizon, real uploads (no shorts/streams). Mirrors the half-life filter.
  const qualified = sql`
    q AS (
      SELECT v.id, v.channel_id, v.published_at
      FROM videos v
      WHERE v.published_at IS NOT NULL
        AND v.channel_id <> ALL(${blocked})
        -- Forced channels skip the quality gates; catching the launch (below) and
        -- the tracked horizon stay required — without them there is no curve.
        AND (
          v.channel_id = ANY(${FORCED_CHANNELS_SQL})
          OR (
            v.published_at >= now() - ${MAX_AGE}
            AND COALESCE(v.is_short, false) = false
            AND v.was_livestream = false
          )
        )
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
    thumbnail: string | null;
    published_at: string;
  }>(sql`
    WITH ${qualified}
    SELECT ok.id, ok.channel_id, ok.published_at,
           c.title AS channel_title, vt.title AS video_title, th.storage_path AS thumbnail
    FROM ok
    JOIN channels c ON c.id = ok.channel_id
    LEFT JOIN LATERAL (
      SELECT title FROM video_titles
      WHERE video_id = ok.id
      ORDER BY is_canonical DESC, last_seen_at DESC
      LIMIT 1
    ) vt ON true
    LEFT JOIN LATERAL (
      SELECT storage_path FROM thumbnails
      WHERE video_id = ok.id
      ORDER BY observation_n DESC, last_seen_at DESC
      LIMIT 1
    ) th ON true
  `);
  if (metaRows.length === 0) return { horizonDays: MIN_TRACK_DAYS, expectedByAge: {}, candidates: [] };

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
        AND s.observed_at <= ok.published_at + (${MIN_TRACK_DAYS} * interval '1 day')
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

  // Reconstruct each launch curve, anchored at (0,0) on publish with a running
  // max to smooth counter corrections, and pre-compute everything a round needs.
  type Candidate = {
    videoId: string;
    points: Point[];
    horizonViews: number;
    validAges: number[];
  };
  const candidates: Candidate[] = [];
  for (const [videoId, raw] of byVideo) {
    if (!meta.has(videoId) || raw.length < 4) continue;
    // Forced channels only need a curve with any real base — the view floors are
    // quality gates, not structure.
    const forced = isForcedChannel(meta.get(videoId)!.channel_id);
    raw.sort((a, b) => a.age - b.age);
    const points: Point[] = [{ age: 0, views: 0 }];
    let run = 0;
    for (const p of raw) {
      run = Math.max(run, p.views);
      points.push({ age: p.age, views: run });
    }
    const horizonViews = interp(points, HORIZON_H);
    if (horizonViews < (forced ? 1 : MIN_HORIZON_VIEWS)) continue;
    // A decision age is usable only if there's a real base to grow from and room
    // left to grow (so neither side of the bet is a foregone conclusion).
    const validAges = DECISION_AGES_H.filter((a) => {
      const dv = interp(points, a);
      return dv >= (forced ? 1 : MIN_DECISION_VIEWS) && dv < horizonViews * 0.999;
    });
    if (validAges.length === 0) continue;
    candidates.push({ videoId, points, horizonViews, validAges });
  }
  if (candidates.length === 0) return { horizonDays: MIN_TRACK_DAYS, expectedByAge: {}, candidates: [] };

  // "Markterwartung" per decision age: median remaining-growth multiple across
  // the whole qualifying pool. Computed over every candidate that reaches the
  // age (not just any one deal) so each round is a fair ~50/50.
  const expectedByAge: Record<number, number> = {};
  for (const age of DECISION_AGES_H) {
    const ratios: number[] = [];
    for (const c of candidates) {
      const dv = interp(c.points, age);
      if (dv >= MIN_DECISION_VIEWS && dv < c.horizonViews) ratios.push(c.horizonViews / dv);
    }
    if (ratios.length > 0) expectedByAge[age] = median(ratios);
  }

  // Materialise each candidate's plotted curve + its valid decision points. The
  // curve is shared across decision ages (only the chosen point differs), so we
  // build it once here; the per-request sampler just picks a decision.
  const t = [0, ...CURVE_CHECKPOINTS_H];
  const out: StockCandidate[] = [];
  for (const c of candidates) {
    const m = meta.get(c.videoId)!;
    const decisions = c.validAges
      .filter((a) => expectedByAge[a] != null)
      .map((ageH) => ({ ageH, idx: t.indexOf(ageH), views: Math.round(interp(c.points, ageH)) }))
      .filter((d) => d.idx >= 0);
    if (decisions.length === 0) continue;
    out.push({
      videoId: c.videoId,
      videoTitle: m.video_title,
      channelId: m.channel_id,
      channelTitle: m.channel_title,
      thumbnail: m.thumbnail,
      publishedAt: m.published_at,
      t,
      v: t.map((age) => Math.round(interp(c.points, age))),
      horizonViews: Math.round(c.horizonViews),
      decisions,
    });
  }

  return { horizonDays: MIN_TRACK_DAYS, expectedByAge, candidates: out };
}

// Deal a fresh random hand from the (cached) universe: a random subset of videos,
// each with a randomly chosen decision point. Runs per request — so even though
// computeStockUniverse is cached hourly, every visit gets a different set of
// videos AND different decision ages. Mirrors how /view-duel's random draw "is"
// the game, just sampling an in-memory pool instead of re-hitting the DB.
// `blocked` is applied again here, on top of the SQL filter in computeStockUniverse:
// the universe is cached for an hour, so a channel hidden from the kiosk in the
// meantime would otherwise keep being dealt until the cache expires.
export function sampleStockRounds(
  universe: StockUniverse,
  limit: number = POOL,
  blocked: Set<string> = new Set(),
): StockGameResponse {
  const rounds: StockRound[] = [];
  const candidates =
    blocked.size === 0
      ? universe.candidates
      : universe.candidates.filter((c) => !blocked.has(c.channelId));
  // Forced channels keep a reserved slice of every deal; the rest is random.
  for (const c of mixWithForced(candidates, (x) => isForcedChannel(x.channelId), limit)) {
    if (rounds.length >= limit) break;
    const d = c.decisions[Math.floor(Math.random() * c.decisions.length)]!;
    rounds.push({
      id: c.videoId,
      videoId: c.videoId,
      videoTitle: c.videoTitle,
      channelId: c.channelId,
      channelTitle: c.channelTitle,
      thumbnail: c.thumbnail,
      publishedAt: c.publishedAt,
      horizonDays: universe.horizonDays,
      t: c.t,
      v: c.v,
      decisionIdx: d.idx,
      decisionAgeH: d.ageH,
      decisionViews: d.views,
      horizonViews: c.horizonViews,
      expectedRemaining: universe.expectedByAge[d.ageH]!,
    });
  }
  return { rounds };
}
