import {
  browseChannel,
  browseChannelHome,
  browseContinuation,
  CHANNEL_STREAMS_PARAMS,
  CHANNEL_SHORTS_PARAMS,
} from "./innertube.js";

export type ChannelMeta = {
  id: string;
  handle: string | null;
  title: string | null;
  description: string | null;
  subscribers: number | null;
  videoCount: number | null;
  totalViews: number | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
};

export type DiscoveredVideo = {
  id: string;
  title: string;
  publishedTimeText: string | null;
  durationS: number | null;
  thumbnailUrl: string | null;
  viewsText: string | null;
};

function parseShortNumber(s: string | undefined | null): number | null {
  if (!s) return null;
  // German thousands separator: period between digit groups (period followed by exactly 3 digits then non-digit/end).
  let cleaned = s.replace(/\.(?=\d{3}(?:\D|$))/g, "");
  // German decimal: comma followed by digits → convert to dot.
  cleaned = cleaned.replace(/,(\d)/g, ".$1");
  const m = cleaned.match(/([0-9]+(?:\.[0-9]+)?)\s*(Tsd|Mio|Mrd|K|M|B)?/i);
  if (!m) return null;
  const n = parseFloat(m[1] ?? "");
  if (!isFinite(n)) return null;
  const suffix = (m[2] ?? "").toLowerCase();
  const mult =
    suffix === "tsd" || suffix === "k" ? 1e3 :
    suffix === "mio" || suffix === "m" ? 1e6 :
    suffix === "mrd" || suffix === "b" ? 1e9 :
    1;
  return Math.round(n * mult);
}

function findAll<T>(obj: unknown, predicate: (v: any) => T | undefined, out: T[] = []): T[] {
  if (obj == null) return out;
  const v = predicate(obj as any);
  if (v !== undefined) out.push(v);
  if (Array.isArray(obj)) for (const item of obj) findAll(item, predicate, out);
  else if (typeof obj === "object") for (const k in obj as object) findAll((obj as any)[k], predicate, out);
  return out;
}

function durationToSeconds(text: string | null | undefined): number | null {
  if (!text) return null;
  const parts = text.split(":").map((p) => parseInt(p, 10));
  if (parts.some(isNaN)) return null;
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return parts[0] ?? null;
}

const SUBS_RE = /\b(Abonnent|subscriber|Abonnement)/i;
const VIDEOS_RE = /\bVideos?\b/i;
const VIEWS_RE = /\b(views?|Aufrufe|Aufrufen|Aufrufaufrufe)\b/i;

// Largest variant from an InnerTube image source list ({url,width,height}[]).
function largestSource(sources: unknown): string | null {
  if (!Array.isArray(sources) || sources.length === 0) return null;
  let best: { url?: string; width?: number } | null = null;
  for (const s of sources as Array<{ url?: string; width?: number }>) {
    if (typeof s?.url !== "string") continue;
    if (!best || (s.width ?? 0) > (best.width ?? 0)) best = s;
  }
  return best?.url ?? null;
}

// Avatars come as small renders (=s160…) of an arbitrarily scalable
// googleusercontent image; bump the size token so we mirror a usable copy.
function upscaleAvatar(url: string | null): string | null {
  if (!url) return null;
  return url.replace(/=s\d+(?=-)/, "=s512");
}

export async function fetchChannelMeta(channelId: string): Promise<ChannelMeta> {
  const resp: any = await browseChannelHome(channelId);
  const md = resp?.metadata?.channelMetadataRenderer ?? {};
  const phvm = resp?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel ?? {};

  // Canonical title + handle come from the channel's own pageHeaderViewModel,
  // NOT from a recursive scan (which would pick up sidebar-channel widgets).
  const title =
    phvm?.title?.dynamicTextViewModel?.text?.content ??
    md?.title ??
    resp?.header?.c4TabbedHeaderRenderer?.title ??
    null;

  let handle: string | null =
    md?.vanityChannelUrl?.split("/").pop()?.replace(/^@/, "") ?? null;

  let subscribers: number | null = null;
  let videoCount: number | null = null;
  let totalViews: number | null = null;

  // The channel's own subs / video-count / total-views are inside the header's
  // metadataRows. Each metadataPart's text.content is a short label like
  // "196.000 Abonnenten", "288 Videos", "12 Mio. Aufrufe", or "@handle".
  const rows = phvm?.metadata?.contentMetadataViewModel?.metadataRows ?? [];
  for (const row of rows) {
    for (const part of row?.metadataParts ?? []) {
      const content = part?.text?.content;
      if (typeof content !== "string") continue;
      const label = part?.text?.accessibilityLabel as string | undefined;
      const source = label && /[.,]\d{3}/.test(label) ? label : content; // prefer label when it has full digits (no K/M abbreviation)

      if (content.startsWith("@")) {
        if (!handle) handle = content.slice(1).trim();
        continue;
      }
      if (SUBS_RE.test(content)) {
        const n = parseShortNumber(source);
        if (n != null) subscribers = n;
        continue;
      }
      if (VIDEOS_RE.test(content)) {
        const n = parseShortNumber(source);
        if (n != null) videoCount = n;
        continue;
      }
      if (VIEWS_RE.test(content)) {
        const n = parseShortNumber(source);
        if (n != null) totalViews = n;
        continue;
      }
    }
  }

  // Avatar + banner. The modern pageHeaderViewModel nests the avatar inside a
  // decorated view model; older c4TabbedHeaderRenderer and channelMetadataRenderer
  // layouts are kept as fallbacks since InnerTube serves either depending on flags.
  const avatarUrl = upscaleAvatar(
    largestSource(phvm?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources) ??
      largestSource(resp?.header?.c4TabbedHeaderRenderer?.avatar?.thumbnails) ??
      largestSource(md?.avatar?.thumbnails),
  );
  const bannerUrl =
    largestSource(phvm?.banner?.imageBannerViewModel?.image?.sources) ??
    largestSource(resp?.header?.c4TabbedHeaderRenderer?.banner?.thumbnails);

  return {
    id: channelId,
    handle,
    title,
    description: md?.description ?? null,
    subscribers,
    videoCount,
    totalViews,
    avatarUrl,
    bannerUrl,
  };
}

function extractLockupsFromPage(resp: any): { videos: DiscoveredVideo[]; continuationToken: string | null } {
  const lockups = findAll<any>(resp, (n) => (n?.lockupViewModel ? n.lockupViewModel : undefined));
  const videos: DiscoveredVideo[] = [];

  for (const lv of lockups) {
    if (lv?.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") continue;
    const id = lv?.contentId;
    if (!id) continue;

    const title = lv?.metadata?.lockupMetadataViewModel?.title?.content ?? "";

    const rows = lv?.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows ?? [];
    let viewsText: string | null = null;
    let publishedTimeText: string | null = null;
    for (const row of rows) {
      for (const part of row?.metadataParts ?? []) {
        const t = part?.text?.content;
        if (typeof t !== "string") continue;
        if (/view|aufruf/i.test(t)) viewsText = t;
        else if (/ago|day|hour|minute|year|month|week|stunde|tag|woche|monat|jahr|minute|vor /i.test(t)) publishedTimeText = t;
      }
    }

    let durationText: string | null = null;
    for (const badge of findAll<any>(lv?.contentImage?.thumbnailViewModel?.overlays, (n) =>
      n?.thumbnailBadgeViewModel ? n.thumbnailBadgeViewModel : undefined,
    )) {
      const text = badge?.text;
      if (typeof text === "string" && /^\d+:\d+/.test(text)) durationText = text;
    }

    const sources = lv?.contentImage?.thumbnailViewModel?.image?.sources ?? [];
    const thumbnailUrl = sources[sources.length - 1]?.url ?? null;

    videos.push({
      id,
      title,
      publishedTimeText,
      durationS: durationToSeconds(durationText),
      thumbnailUrl,
      viewsText,
    });
  }

  const tokens = findAll<string>(resp, (n) => n?.continuationCommand?.token);
  const continuationToken = tokens[0] ?? null;

  return { videos, continuationToken };
}

// The Shorts tab uses shortsLockupViewModel instead of lockupViewModel: the video id
// is in the reelWatchEndpoint, title/views in overlayMetadata, and there is no
// duration or publish-time badge (Shorts shelves omit both).
function extractShortsFromPage(resp: any): { videos: DiscoveredVideo[]; continuationToken: string | null } {
  const lockups = findAll<any>(resp, (n) => (n?.shortsLockupViewModel ? n.shortsLockupViewModel : undefined));
  const videos: DiscoveredVideo[] = [];

  for (const s of lockups) {
    const id =
      findAll<string>(s, (n) => n?.reelWatchEndpoint?.videoId)[0] ??
      (typeof s?.entityId === "string" && s.entityId.startsWith("shorts-shelf-item-")
        ? s.entityId.slice("shorts-shelf-item-".length)
        : null);
    if (!id) continue;

    const title = s?.overlayMetadata?.primaryText?.content ?? "";
    const viewsText = s?.overlayMetadata?.secondaryText?.content ?? null;
    const sources = findAll<any[]>(s?.thumbnailViewModel, (n) => (Array.isArray(n?.sources) ? n.sources : undefined))[0] ?? [];
    const thumbnailUrl = sources[sources.length - 1]?.url ?? null;

    videos.push({ id, title, publishedTimeText: null, durationS: null, thumbnailUrl, viewsText });
  }

  const tokens = findAll<string>(resp, (n) => n?.continuationCommand?.token);
  return { videos, continuationToken: tokens[0] ?? null };
}

type PageExtractor = (resp: any) => { videos: DiscoveredVideo[]; continuationToken: string | null };

/** Walk a single channel tab (Videos, Streams or Shorts), following continuation
 * tokens, and return the de-duplicated entries it contains. `tabParams` selects the
 * tab; `extract` parses its (per-tab) item shape. */
async function listChannelTab(
  channelId: string,
  tabParams: string,
  maxVideos: number,
  maxPages: number,
  extract: PageExtractor = extractLockupsFromPage,
): Promise<DiscoveredVideo[]> {
  const out: DiscoveredVideo[] = [];
  const seen = new Set<string>();

  function ingest(page: { videos: DiscoveredVideo[]; continuationToken: string | null }): string | null {
    for (const v of page.videos) {
      if (seen.has(v.id)) continue;
      seen.add(v.id);
      out.push(v);
      if (out.length >= maxVideos) return null;
    }
    return page.continuationToken;
  }

  let token: string | null = null;
  try {
    token = ingest(extract(await browseChannel(channelId, tabParams)));
  } catch {
    // 403 / network error on first page: return empty, let the scheduler retry next tick
    return out;
  }

  for (let i = 0; i < maxPages && token && out.length < maxVideos; i++) {
    try {
      const page = extract(await browseContinuation(token));
      const before = out.length;
      token = ingest(page);
      if (out.length === before) break; // no new ids -> stop
    } catch {
      break;
    }
  }

  return out;
}

/** List a channel's regular uploads (the Videos tab). */
export async function listChannelVideos(channelId: string, maxVideos = 2000, maxPages = 80): Promise<DiscoveredVideo[]> {
  // Default tabParams on browseChannel is the Videos tab.
  return listChannelTab(channelId, "EgZ2aWRlb3PyBgQKAjoA", maxVideos, maxPages);
}

/** List a channel's livestream archives (the Streams tab). Many channels keep ended
 * streams out of the Videos tab entirely, so these must be discovered separately.
 * Lockups here are ordinary `LOCKUP_CONTENT_TYPE_VIDEO` entries with a duration badge
 * and a "vor X gestreamt" / "streamed X ago" time string, so they parse like videos. */
export async function listChannelStreams(channelId: string, maxVideos = 2000, maxPages = 80): Promise<DiscoveredVideo[]> {
  return listChannelTab(channelId, CHANNEL_STREAMS_PARAMS, maxVideos, maxPages);
}

/** List a channel's Shorts (the Shorts tab). Shorts never appear in the Videos tab,
 * so they must be discovered separately. The shelf carries no duration or publish
 * time — callers mark these as Shorts explicitly, and poll-stats fills in views /
 * publish date later (a Short is watchable as an ordinary /watch?v= video). */
export async function listChannelShorts(channelId: string, maxVideos = 2000, maxPages = 80): Promise<DiscoveredVideo[]> {
  return listChannelTab(channelId, CHANNEL_SHORTS_PARAMS, maxVideos, maxPages, extractShortsFromPage);
}
