import { createDb, channels, videos, channelStats, videoTitles, eq, sql, inArray } from "@datenkrake/db";
import {
  fetchChannelMeta,
  listChannelVideos,
  listChannelStreams,
  listChannelShorts,
  downloadChannelImage,
  type DiscoveredVideo,
} from "@datenkrake/yt";
import { createLogger, env } from "@datenkrake/shared";

const log = createLogger("discover-channel");

/** Mirror the channel's avatar/banner when its source URL changed (googleusercontent
 * URLs are content-addressed, so same URL = same image — no bytes fetched then).
 * Best-effort: an image failure must never break discovery. */
async function syncChannelImages(
  db: ReturnType<typeof createDb>,
  channelId: string,
  meta: { avatarUrl: string | null; bannerUrl: string | null },
): Promise<void> {
  const existing = (
    await db
      .select({ avatarUrl: channels.avatarUrl, bannerUrl: channels.bannerUrl })
      .from(channels)
      .where(eq(channels.id, channelId))
  )[0];

  for (const kind of ["avatar", "banner"] as const) {
    const url = kind === "avatar" ? meta.avatarUrl : meta.bannerUrl;
    const known = kind === "avatar" ? existing?.avatarUrl : existing?.bannerUrl;
    if (!url || url === known) continue;
    try {
      const dl = await downloadChannelImage(url, env.THUMB_DIR(), channelId, kind);
      await db
        .update(channels)
        .set(kind === "avatar" ? { avatarUrl: url, avatarPath: dl.storagePath } : { bannerUrl: url, bannerPath: dl.storagePath })
        .where(eq(channels.id, channelId));
      log.info(`channel ${channelId} new ${kind} (${Math.round(dl.bytes / 1024)} KB)`);
    } catch (err) {
      log.warn(`channel ${channelId} ${kind} download failed: ${(err as Error).message}`);
    }
  }
}

/** Decide a video's polling tier from YouTube's relative-time string.
 * Handles both German ("vor 3 Stunden", "vor 2 Tagen") and English
 * ("3 hours ago", "2 days ago"). Anything ≤48 h old is HOT (5-min poll),
 * anything ≤30 d is WARM (1-h poll), anything ≤6 mo is COOL (6-h), older
 * is COLD (daily). Returns null if the text doesn't parse — caller defaults
 * to "warm". */
function tierFromPublishedTimeText(text: string | null | undefined): "hot" | "warm" | "cool" | "cold" | null {
  if (!text) return null;
  const m = text.match(/(\d+)\s*(sek(?:und)?|sec(?:ond)?|min(?:ut)?|stund|hour|hr|tag|day|woche|week|monat|month|jahr|year)/i);
  if (!m) {
    // catch "gerade eben", "just now"
    if (/gerade|just/i.test(text)) return "hot";
    return null;
  }
  const n = parseInt(m[1] ?? "0", 10);
  const u = (m[2] ?? "").toLowerCase();
  let hours = 0;
  if (u.startsWith("sek") || u.startsWith("sec")) hours = n / 3600;
  else if (u.startsWith("min")) hours = n / 60;
  else if (u.startsWith("stund") || u.startsWith("hour") || u.startsWith("hr")) hours = n;
  else if (u.startsWith("tag") || u.startsWith("day")) hours = n * 24;
  else if (u.startsWith("woche") || u.startsWith("week")) hours = n * 24 * 7;
  else if (u.startsWith("monat") || u.startsWith("month")) hours = n * 24 * 30;
  else if (u.startsWith("jahr") || u.startsWith("year")) hours = n * 24 * 365;
  else return null;
  if (hours <= 48) return "hot";
  if (hours <= 30 * 24) return "warm";
  if (hours <= 180 * 24) return "cool";
  return "cold";
}

/** Discover a channel's videos. Returns the IDs of videos not previously seen,
 * so the caller can fast-track stats + variant capture for fresh uploads. */
export async function discoverChannel(db: ReturnType<typeof createDb>, channelId: string): Promise<string[]> {
  const meta = await fetchChannelMeta(channelId);
  log.info(`channel ${channelId} ${meta.title ?? "?"} subs=${meta.subscribers ?? "?"}`);

  await db
    .insert(channels)
    .values({
      id: channelId,
      handle: meta.handle,
      title: meta.title,
      description: meta.description,
    })
    .onConflictDoUpdate({
      target: channels.id,
      set: {
        handle: meta.handle,
        title: meta.title,
        description: meta.description,
      },
    });

  // After the upsert so the UPDATE inside always has a row to hit.
  await syncChannelImages(db, channelId, meta);

  if (meta.subscribers !== null || meta.totalViews !== null || meta.videoCount !== null) {
    await db.insert(channelStats).values({
      channelId,
      observedAt: new Date(),
      subscribers: meta.subscribers ?? null,
      totalViews: meta.totalViews ?? null,
      videoCount: meta.videoCount ?? null,
    });
  }

  const cap = env.MAX_VIDEOS_PER_CHANNEL();
  const [uploads, streams, shorts] = await Promise.all([
    listChannelVideos(channelId, cap),
    // Ended livestreams live in a separate tab and are often absent from Videos.
    listChannelStreams(channelId, cap),
    // Shorts never appear in the Videos tab either — discovered separately.
    listChannelShorts(channelId, cap),
  ]);
  // Merge across the three tabs. Streams-tab entries are livestreams; Shorts-tab
  // entries are Shorts (which carry no duration badge, so the duration heuristic
  // can't catch them — we flag them explicitly). When a video appears in more than
  // one tab, keep the richest metadata (Videos/Streams carry duration + publish
  // time; the Shorts shelf carries neither) while OR-ing the flags on.
  const merged = new Map<string, { v: DiscoveredVideo; wasLivestream: boolean; isShort: boolean }>();
  for (const v of uploads) {
    merged.set(v.id, { v, wasLivestream: false, isShort: (v.durationS ?? 0) > 0 && (v.durationS ?? 0) <= 60 });
  }
  for (const v of streams) merged.set(v.id, { v, wasLivestream: true, isShort: false });
  for (const v of shorts) {
    const prev = merged.get(v.id);
    merged.set(v.id, { v: prev?.v ?? v, wasLivestream: prev?.wasLivestream ?? false, isShort: true });
  }
  const list = [...merged.values()];
  log.info(
    `channel ${channelId} got ${uploads.length} videos + ${streams.length} streams + ${shorts.length} shorts = ${list.length} unique`,
  );

  // Anything we haven't recorded yet is a brand-new upload to fast-track.
  const listedIds = list.map(({ v }) => v.id);
  const known = listedIds.length
    ? await db.select({ id: videos.id }).from(videos).where(inArray(videos.id, listedIds))
    : [];
  const knownIds = new Set(known.map((r) => r.id));
  const newVideoIds: string[] = [];

  for (const { v, wasLivestream, isShort } of list) {
    if (!knownIds.has(v.id)) newVideoIds.push(v.id);
    const query = `${meta.title ?? ""} ${v.title}`.trim().slice(0, 120);
    const tier = tierFromPublishedTimeText(v.publishedTimeText) ?? "warm";
    // A livestream archive is never a Short, regardless of its duration badge.
    const shortFlag = !wasLivestream && isShort;
    await db
      .insert(videos)
      .values({
        id: v.id,
        channelId,
        durationS: v.durationS ?? null,
        isShort: shortFlag,
        wasLivestream,
        searchQuery: query,
        tier,
      })
      .onConflictDoUpdate({
        target: videos.id,
        set: {
          searchQuery: query,
          durationS: v.durationS ?? sql`${videos.durationS}`,
          // Only ever promote to livestream; a later Videos-tab sighting must not
          // clear a flag an earlier Streams-tab sighting set.
          wasLivestream: sql`${videos.wasLivestream} OR ${wasLivestream}`,
          // Same one-way promotion for Shorts: a video first seen in the Videos tab
          // and later in the Shorts tab gets flagged, never un-flagged.
          isShort: sql`${videos.isShort} OR ${shortFlag}`,
          // refresh tier — keeps freshly-uploaded videos in HOT, demotes
          // aging hot videos to warm/cool/cold as their relative-time
          // string crosses thresholds on each rediscovery pass.
          tier,
        },
      });

    if (v.title) {
      await db
        .insert(videoTitles)
        .values({ videoId: v.id, title: v.title, isCanonical: true })
        .onConflictDoUpdate({
          target: [videoTitles.videoId, videoTitles.title],
          set: {
            lastSeenAt: new Date(),
            observationN: sql`${videoTitles.observationN} + 1`,
            isCanonical: sql`true`,
          },
        });
    }
  }

  if (newVideoIds.length) log.info(`channel ${channelId} ${newVideoIds.length} new video(s)`);
  return newVideoIds;
}
