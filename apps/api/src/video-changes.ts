import { sql, type createDb } from "@datenkrake/db";
import { windowVph } from "./ab-tests.js";

// -----------------------------------------------------------------------------
// Title/thumbnail change forensics — the data behind the kiosk "Änderungen" page.
//
// Creators rename videos and swap thumbnails after release, usually when the
// numbers disappoint. Our poller records every title (`video_titles`) and every
// distinct thumbnail (`thumbnails`, keyed by phash) with first/last-seen windows,
// so an *edit* shows up as one window ending and another beginning. That makes it
// distinguishable from an A/B rotation, where the competing windows overlap:
//
//   * change event = consecutive title (or thumbnail) windows on a video whose
//     overlap is at most ROTATION_TOLERANCE — anything overlapping longer is
//     YouTube rotating variants, not the creator editing, and is skipped;
//   * the old state must have been live for a while (window length + observation
//     count gates) so the initial publish flux doesn't count as a "change";
//   * a title edit and a thumbnail swap discovered close together merge into one
//     "both" event — creators typically change them in one sitting;
//   * velocity = views/hour in the 72 h before vs after the change, from
//     `video_stats`, answering the only question that matters: did it work?
//   * spark — hourly view series around the change; `sparkEndIdx` marks the last
//     sample where the old state was definitely still live (the change happened
//     between that sample and the next discovery).
// -----------------------------------------------------------------------------

const ROTATION_TOLERANCE_MS = 30 * 60 * 1000; // windows overlapping longer = A/B rotation
const OLD_MIN_WINDOW_MS = 60 * 60 * 1000; // old state must have been live >= 1 h
const OLD_MIN_OBS = 2; // ... and seen at least twice
const MERGE_WINDOW_MS = 6 * 60 * 60 * 1000; // title+thumb edits this close merge to "both"
const MAX_EVENTS = 60; // events returned (most recent first)
const MAX_DETAILED = 40; // events that get stats series + velocity
const VELOCITY_WINDOW_H = 72;
const VELOCITY_MIN_SPAN_H = 8;
const VELOCITY_MIN_BEFORE_VPH = 0.5; // below this the % change is noise on noise
const SPARK_MAX_POINTS = 72;
// YouTube re-encodes thumbnails (new CDN render, other resolution) which shifts the
// phash by a couple of bits without the image changing. Only a substantial phash
// distance is a real swap.
const PHASH_MIN_HAMMING = 10; // of 64 bits
const MIN_WINDOW_GROWTH = 10; // views the chart window must gain for the event to show
// Around an active A/B rotation the per-title/per-thumbnail windows can *look*
// sequential just because rarely-served variants are rarely sampled. Events whose
// discovery bracket touches a rotation period (± padding) are dropped.
const ROTATION_PAD_MS = 2 * 60 * 60 * 1000;

export type VideoChangeKind = "title" | "thumbnail" | "both";

export type VideoChange = {
  videoId: string;
  channelId: string;
  channelTitle: string | null;
  videoTitle: string | null; // current canonical title
  publishedAt: string | null;
  kind: VideoChangeKind;
  changedAt: string; // last sighting of the old state
  discoveredAt: string; // first sighting of the new state
  videoAgeDaysAtChange: number | null;
  oldTitle: string | null;
  newTitle: string | null;
  oldThumb: string | null; // storage_path; the client converts to a /thumbs/ URL
  newThumb: string | null;
  velocity: { beforeVph: number; afterVph: number; changePct: number } | null;
  spark: { t: string; views: number }[] | null;
  sparkEndIdx: number | null;
};

export type VideoChangesResp = {
  generatedAt: string;
  summary: {
    totalChanges: number;
    titleChanges: number;
    thumbnailChanges: number;
    bothChanges: number;
    medianAgeDays: number | null;
  };
  changes: VideoChange[];
};

type Window = {
  value: string; // title text or thumbnail storage_path
  phash: string | null; // hex, thumbnails only
  obs: number;
  firstSeen: number; // epoch ms
  lastSeen: number;
};

// Bit distance between two 64-bit phashes in hex.
function hammingHex(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16);
    while (x) {
      d += x & 1;
      x >>= 1;
    }
  }
  return d;
}

type RawEvent = {
  videoId: string;
  kind: "title" | "thumbnail";
  old: Window;
  next: Window;
};

const iso = (ms: number) => new Date(ms).toISOString();

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

// Sequential transitions in a video's windows: for each window (in first-seen
// order) take the longest-surviving predecessor; if their overlap is within the
// rotation tolerance it's an edit, otherwise it's variant rotation and skipped.
function transitions(videoId: string, kind: "title" | "thumbnail", windows: Window[]): RawEvent[] {
  const sorted = [...windows].sort((a, b) => a.firstSeen - b.firstSeen);
  const events: RawEvent[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]!;
    let prev: Window | null = null;
    for (let j = 0; j < i; j++) {
      if (!prev || sorted[j]!.lastSeen > prev.lastSeen) prev = sorted[j]!;
    }
    if (!prev) continue;
    const overlap = prev.lastSeen - cur.firstSeen;
    if (overlap > ROTATION_TOLERANCE_MS) continue; // rotating variants, not an edit
    if (prev.lastSeen - prev.firstSeen < OLD_MIN_WINDOW_MS) continue; // publish flux
    if (prev.obs < OLD_MIN_OBS) continue;
    if (
      kind === "thumbnail" &&
      prev.phash != null &&
      cur.phash != null &&
      hammingHex(prev.phash, cur.phash) < PHASH_MIN_HAMMING
    )
      continue; // same image re-encoded, not a swap
    events.push({ videoId, kind, old: prev, next: cur });
  }
  return events;
}

export async function computeVideoChanges(
  db: ReturnType<typeof createDb>,
): Promise<VideoChangesResp> {
  // All title and thumbnail windows of videos that have more than one of either.
  const titleRows = await db.execute<{
    video_id: string;
    title: string;
    observation_n: number;
    fs: string;
    ls: string;
  }>(sql`
    SELECT vt.video_id, vt.title, vt.observation_n,
           EXTRACT(EPOCH FROM vt.first_seen_at) AS fs,
           EXTRACT(EPOCH FROM vt.last_seen_at) AS ls
    FROM video_titles vt
    JOIN (
      SELECT video_id FROM video_titles GROUP BY video_id HAVING count(*) >= 2
    ) m USING (video_id)
  `);
  const thumbRows = await db.execute<{
    video_id: string;
    storage_path: string;
    phash: string;
    observation_n: number;
    fs: string;
    ls: string;
  }>(sql`
    SELECT th.video_id, th.storage_path, encode(th.phash, 'hex') AS phash, th.observation_n,
           EXTRACT(EPOCH FROM th.first_seen_at) AS fs,
           EXTRACT(EPOCH FROM th.last_seen_at) AS ls
    FROM thumbnails th
    JOIN (
      SELECT video_id FROM thumbnails GROUP BY video_id HAVING count(*) >= 2
    ) m USING (video_id)
  `);
  // Bundle windows of every variant-rotating video, to mask change events that
  // merely echo an A/B test.
  const variantRows = await db.execute<{ video_id: string; fs: string; ls: string }>(sql`
    SELECT vv.video_id,
           EXTRACT(EPOCH FROM vv.first_seen_at) AS fs,
           EXTRACT(EPOCH FROM vv.last_seen_at) AS ls
    FROM video_variants vv
    JOIN (
      SELECT video_id FROM video_variants GROUP BY video_id HAVING count(*) >= 2
    ) m USING (video_id)
  `);

  const titleWins = new Map<string, Window[]>();
  for (const r of titleRows) {
    const w: Window = {
      value: r.title,
      phash: null,
      obs: Number(r.observation_n),
      firstSeen: Number(r.fs) * 1000,
      lastSeen: Number(r.ls) * 1000,
    };
    (titleWins.get(r.video_id) ?? titleWins.set(r.video_id, []).get(r.video_id)!).push(w);
  }
  const thumbWins = new Map<string, Window[]>();
  for (const r of thumbRows) {
    const w: Window = {
      value: r.storage_path,
      phash: r.phash,
      obs: Number(r.observation_n),
      firstSeen: Number(r.fs) * 1000,
      lastSeen: Number(r.ls) * 1000,
    };
    (thumbWins.get(r.video_id) ?? thumbWins.set(r.video_id, []).get(r.video_id)!).push(w);
  }

  // Rotation periods per video: spans where >= 2 bundle windows overlap.
  const rotationPeriods = new Map<string, { from: number; to: number }[]>();
  {
    const winsByVideo = new Map<string, { fs: number; ls: number }[]>();
    for (const r of variantRows) {
      const w = { fs: Number(r.fs) * 1000, ls: Number(r.ls) * 1000 };
      (winsByVideo.get(r.video_id) ?? winsByVideo.set(r.video_id, []).get(r.video_id)!).push(w);
    }
    for (const [vid, wins] of winsByVideo) {
      const periods: { from: number; to: number }[] = [];
      for (let i = 0; i < wins.length; i++) {
        for (let j = i + 1; j < wins.length; j++) {
          const from = Math.max(wins[i]!.fs, wins[j]!.fs);
          const to = Math.min(wins[i]!.ls, wins[j]!.ls);
          if (to - from > ROTATION_TOLERANCE_MS) {
            periods.push({ from: from - ROTATION_PAD_MS, to: to + ROTATION_PAD_MS });
          }
        }
      }
      if (periods.length) rotationPeriods.set(vid, periods);
    }
  }
  const inRotation = (videoId: string, from: number, to: number): boolean => {
    const periods = rotationPeriods.get(videoId);
    if (!periods) return false;
    return periods.some((p) => from <= p.to && to >= p.from);
  };

  const raw: RawEvent[] = [];
  for (const [vid, wins] of titleWins) raw.push(...transitions(vid, "title", wins));
  for (const [vid, wins] of thumbWins) raw.push(...transitions(vid, "thumbnail", wins));
  const cleaned = raw.filter(
    (e) => !inRotation(e.videoId, e.old.lastSeen, Math.max(e.next.firstSeen, e.old.lastSeen)),
  );

  // Merge a title edit and a thumbnail swap on the same video into one "both"
  // event when their change moments are close — one editing session.
  type Merged = {
    videoId: string;
    kind: VideoChangeKind;
    changedAt: number;
    discoveredAt: number;
    oldTitle: string | null;
    newTitle: string | null;
    oldThumb: string | null;
    newThumb: string | null;
  };
  const merged: Merged[] = [];
  const byVideo = new Map<string, RawEvent[]>();
  for (const e of cleaned) {
    (byVideo.get(e.videoId) ?? byVideo.set(e.videoId, []).get(e.videoId)!).push(e);
  }
  for (const [videoId, events] of byVideo) {
    const titles = events.filter((e) => e.kind === "title");
    const thumbs = events.filter((e) => e.kind === "thumbnail");
    const usedThumb = new Set<RawEvent>();
    for (const te of titles) {
      const partner = thumbs.find(
        (th) => !usedThumb.has(th) && Math.abs(th.old.lastSeen - te.old.lastSeen) <= MERGE_WINDOW_MS,
      );
      if (partner) usedThumb.add(partner);
      merged.push({
        videoId,
        kind: partner ? "both" : "title",
        changedAt: partner ? Math.min(te.old.lastSeen, partner.old.lastSeen) : te.old.lastSeen,
        discoveredAt: partner
          ? Math.max(te.next.firstSeen, partner.next.firstSeen)
          : te.next.firstSeen,
        oldTitle: te.old.value,
        newTitle: te.next.value,
        oldThumb: partner ? partner.old.value : null,
        newThumb: partner ? partner.next.value : null,
      });
    }
    for (const th of thumbs) {
      if (usedThumb.has(th)) continue;
      merged.push({
        videoId,
        kind: "thumbnail",
        changedAt: th.old.lastSeen,
        discoveredAt: th.next.firstSeen,
        oldTitle: null,
        newTitle: null,
        oldThumb: th.old.value,
        newThumb: th.next.value,
      });
    }
  }

  merged.sort((a, b) => b.changedAt - a.changedAt);

  // Video metadata for the events we return.
  const top = merged.slice(0, MAX_EVENTS);
  const ids = [...new Set(top.map((m) => m.videoId))];
  const metaRows = ids.length
    ? await db.execute<{
        id: string;
        channel_id: string;
        channel_title: string | null;
        video_title: string | null;
        published_at: string | null;
      }>(sql`
        SELECT v.id, v.channel_id, c.title AS channel_title, ct.title AS video_title,
               EXTRACT(EPOCH FROM v.published_at) AS published_at
        FROM videos v
        JOIN channels c ON c.id = v.channel_id
        LEFT JOIN LATERAL (
          SELECT title FROM video_titles
          WHERE video_id = v.id AND is_canonical = true
          ORDER BY last_seen_at DESC LIMIT 1
        ) ct ON true
        WHERE v.id IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
      `)
    : [];
  const meta = new Map(metaRows.map((r) => [r.id, r]));

  const now = Date.now();
  const changes: VideoChange[] = top.map((m) => {
    const mt = meta.get(m.videoId);
    const publishedMs = mt?.published_at == null ? null : Number(mt.published_at) * 1000;
    return {
      videoId: m.videoId,
      channelId: mt?.channel_id ?? "",
      channelTitle: mt?.channel_title ?? null,
      videoTitle: mt?.video_title ?? null,
      publishedAt: publishedMs == null ? null : iso(publishedMs),
      kind: m.kind,
      changedAt: iso(m.changedAt),
      // The bracket can invert by up to the rotation tolerance (slightly
      // overlapping windows); clamp so discovery never precedes the change.
      discoveredAt: iso(Math.max(m.discoveredAt, m.changedAt)),
      videoAgeDaysAtChange:
        publishedMs == null ? null : Math.max(0, (m.changedAt - publishedMs) / 86_400_000),
      oldTitle: m.oldTitle,
      newTitle: m.newTitle,
      oldThumb: m.oldThumb,
      newThumb: m.newThumb,
      velocity: null,
      spark: null,
      sparkEndIdx: null,
    };
  });

  // Hourly view series + before/after velocity per event, bounded like ab-tests.
  // Events whose chart window shows a dead video (no views, or fewer than
  // MIN_WINDOW_GROWTH views gained) are dropped — a change on a video nobody
  // watches is not a story.
  const dropped = new Set<VideoChange>();
  for (const ch of changes.slice(0, MAX_DETAILED)) {
    const endTs = Date.parse(ch.changedAt);
    const win = VELOCITY_WINDOW_H * 3_600_000;
    const startMs = endTs - win - 24 * 3_600_000;
    const endMs = Math.min(now, endTs + win);
    const statRows = await db.execute<{ h: string; views: string | null }>(sql`
      SELECT EXTRACT(EPOCH FROM date_trunc('hour', observed_at)) AS h, max(views) AS views
      FROM video_stats
      WHERE video_id = ${ch.videoId}
        AND observed_at BETWEEN to_timestamp(${startMs / 1000}) AND to_timestamp(${endMs / 1000})
        AND views IS NOT NULL
      GROUP BY 1
      ORDER BY 1
    `);
    const series = statRows
      .map((r) => ({ t: Number(r.h) * 1000, views: Number(r.views) }))
      .filter((p) => Number.isFinite(p.views));
    if (series.length < 2) continue;
    const maxViews = Math.max(...series.map((p) => p.views));
    const growth = series[series.length - 1]!.views - series[0]!.views;
    if (maxViews <= 0 || growth < MIN_WINDOW_GROWTH) {
      dropped.add(ch);
      continue;
    }

    const beforeVph = windowVph(series, endTs - win, endTs, VELOCITY_MIN_SPAN_H);
    const afterVph = windowVph(series, endTs, endTs + win, VELOCITY_MIN_SPAN_H);
    if (beforeVph != null && afterVph != null && beforeVph >= VELOCITY_MIN_BEFORE_VPH) {
      ch.velocity = {
        beforeVph,
        afterVph,
        changePct: ((afterVph - beforeVph) / beforeVph) * 100,
      };
    }

    // A chart needs some substance; sparser series still get velocity above.
    if (series.length < 6) continue;
    const step = Math.max(1, Math.ceil(series.length / SPARK_MAX_POINTS));
    const spark = series.filter((_, i) => i % step === 0 || i === series.length - 1);
    ch.spark = spark.map((p) => ({ t: iso(p.t), views: p.views }));
    // Mark the last sample where the old title/thumbnail was definitely still
    // live; the actual change happened between this sample and the next one.
    let endIdx: number | null = null;
    for (let i = 0; i < spark.length; i++) {
      if (spark[i]!.t <= endTs) endIdx = i;
    }
    ch.sparkEndIdx = endIdx;
  }

  const kept = changes.filter((c) => !dropped.has(c));
  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalChanges: merged.length - dropped.size,
      titleChanges: kept.filter((c) => c.kind === "title").length,
      thumbnailChanges: kept.filter((c) => c.kind === "thumbnail").length,
      bothChanges: kept.filter((c) => c.kind === "both").length,
      medianAgeDays: median(
        kept.map((c) => c.videoAgeDaysAtChange).filter((d): d is number => d != null),
      ),
    },
    changes: kept,
  };
}
