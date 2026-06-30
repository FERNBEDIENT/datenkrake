const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const CLIENT_CONTEXT = {
  client: {
    clientName: "WEB",
    clientVersion: "2.20260101.00.00",
    hl: "de",
    gl: "DE",
  },
};

async function post(path: string, body: unknown): Promise<unknown> {
  const res = await fetch(`https://www.youtube.com/youtubei/v1/${path}?prettyPrint=false`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      Origin: "https://www.youtube.com",
      Referer: "https://www.youtube.com/",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`InnerTube ${path} -> ${res.status}`);
  return res.json();
}

export type PlayerResponse = {
  videoDetails?: {
    videoId: string;
    title: string;
    lengthSeconds: string;
    viewCount: string;
    channelId: string;
    author: string;
    shortDescription?: string;
    thumbnail?: { thumbnails: { url: string; width: number; height: number }[] };
  };
  microformat?: {
    playerMicroformatRenderer?: {
      publishDate?: string;
      uploadDate?: string;
      category?: string;
      lengthSeconds?: string;
      viewCount?: string;
    };
  };
};

export async function player(videoId: string): Promise<PlayerResponse> {
  return (await post("player", { context: CLIENT_CONTEXT, videoId })) as PlayerResponse;
}

export type SearchResponse = unknown;

export async function search(query: string): Promise<SearchResponse> {
  return post("search", { context: CLIENT_CONTEXT, query });
}

/** The watch-next payload. Carries the like count (the /player payload does not). */
export async function next(videoId: string): Promise<unknown> {
  return post("next", { context: CLIENT_CONTEXT, videoId });
}

/**
 * Parse a German-formatted count into an integer.
 *   "57"            → 57
 *   "1.234.567"     → 1234567   ('.' is the thousands separator)
 *   "1,2 Mio."      → 1200000   ('Mio.'/'Millionen', ',' decimal)
 *   "15 Tsd."       → 15000
 * Abbreviated magnitudes are inherently approximate (YouTube rounds them); exact
 * values only come through for small counts. Returns null when no digits are found.
 */
export function parseGermanCount(s: string | null | undefined): number | null {
  if (s == null) return null;
  const t = String(s).replace(/ /g, " ").trim();
  const m = t.match(/([\d.,]+)\s*(Tsd\.?|Tausend|Mio\.?|Millionen|Mrd\.?|Milliarden)/i);
  if (m) {
    const num = parseFloat(m[1]!.replace(/\./g, "").replace(",", "."));
    const u = m[2]!.toLowerCase();
    const mult = u.startsWith("t") ? 1e3 : /mi[ol]/.test(u) ? 1e6 : 1e9;
    return Math.round(num * mult);
  }
  const only = t.replace(/[^\d]/g, "");
  return only ? parseInt(only, 10) : null;
}

/**
 * Best-effort like count from a /next payload. Prefers the "Likes" factoid
 * (exact for small counts), falling back to the like-button accessibility label
 * ("… bisher N positive Bewertungen"). Returns null when the shape doesn't match,
 * so callers can store null rather than guess.
 */
export function extractLikes(nextJson: unknown): number | null {
  let likes: number | null = null;
  const walk = (o: unknown): void => {
    if (likes != null || !o || typeof o !== "object") return;
    const node = o as Record<string, unknown>;
    const factoid = node.factoidRenderer as
      | { label?: { simpleText?: string }; value?: { simpleText?: string }; accessibilityText?: string }
      | undefined;
    if (factoid && /^(Likes|Mag ich)/i.test(factoid.label?.simpleText ?? "")) {
      likes = parseGermanCount(factoid.accessibilityText) ?? parseGermanCount(factoid.value?.simpleText);
      if (likes != null) return;
    }
    if (typeof node.accessibilityText === "string") {
      const m = node.accessibilityText.match(/bisher\s+([\d.,]+)\s+positive Bewertungen/i);
      if (m) {
        likes = parseGermanCount(m[1]);
        if (likes != null) return;
      }
    }
    for (const k of Object.keys(node)) walk(node[k]);
  };
  walk(nextJson);
  return likes;
}

/** One bucket of the "most replayed" graph. `score` is YouTube's already-normalised
 * replay intensity (0…1, where 1 is the single most-rewatched moment of the video). */
export type HeatmapMarker = { startMs: number; durationMs: number; score: number };

/**
 * The "most replayed" heatmap from a /next payload. It rides along the anonymous WEB
 * watch-next response under frameworkUpdates → an entity whose markersList.markerType
 * is "MARKER_TYPE_HEATMAP". Only videos with enough watch data carry it, so this
 * returns null (not an empty array) when no heatmap exists, letting callers skip the
 * write rather than store a meaningless empty graph.
 */
export function extractHeatmap(nextJson: unknown): HeatmapMarker[] | null {
  let out: HeatmapMarker[] | null = null;
  const walk = (o: unknown): void => {
    if (out || !o || typeof o !== "object") return;
    const node = o as Record<string, unknown>;
    const ml = node.markersList as
      | { markerType?: string; markers?: Array<Record<string, unknown>> }
      | undefined;
    if (ml && ml.markerType === "MARKER_TYPE_HEATMAP" && Array.isArray(ml.markers)) {
      const markers = ml.markers
        .map((m) => ({
          startMs: parseInt(String(m.startMillis ?? ""), 10),
          durationMs: parseInt(String(m.durationMillis ?? ""), 10),
          score: Number(m.intensityScoreNormalized ?? 0),
        }))
        .filter((m) => Number.isFinite(m.startMs) && Number.isFinite(m.durationMs));
      if (markers.length > 0) {
        out = markers;
        return;
      }
    }
    for (const k of Object.keys(node)) walk(node[k]);
  };
  walk(nextJson);
  return out;
}

/** One entry of the "Music in this video" shelf: the credited song, its artist(s)
 * and album, plus a link to the official track and its cover art. */
export type MusicTrack = {
  title: string;
  artist: string | null;
  album: string | null;
  videoId: string | null; // the official song video this card links to
  coverUrl: string | null;
};

/**
 * "Music in this video" from a /next payload. Each song is a `videoAttributeViewModel`
 * carried in the anonymous watch-next response (also present in the watch HTML).
 * Returns an empty array when the video credits no identified music. De-duplicates
 * across the panel + any inline copies.
 */
export function extractMusic(nextJson: unknown): MusicTrack[] {
  const out: MusicTrack[] = [];
  const seen = new Set<string>();
  const walk = (o: unknown): void => {
    if (!o || typeof o !== "object") return;
    const node = o as Record<string, unknown>;
    const vm = node.videoAttributeViewModel as
      | {
          title?: string;
          subtitle?: string;
          secondarySubtitle?: { content?: string };
          onTap?: { innertubeCommand?: { watchEndpoint?: { videoId?: string } } };
          image?: { sources?: Array<{ url?: string }> };
        }
      | undefined;
    if (vm && typeof vm.title === "string" && vm.title.length > 0) {
      const videoId = vm.onTap?.innertubeCommand?.watchEndpoint?.videoId ?? null;
      const artist = typeof vm.subtitle === "string" ? vm.subtitle : null;
      const key = videoId ?? `${vm.title}|${artist ?? ""}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          title: vm.title,
          artist,
          album: vm.secondarySubtitle?.content ?? null,
          videoId,
          coverUrl: vm.image?.sources?.[0]?.url ?? null,
        });
      }
    }
    for (const k of Object.keys(node)) walk(node[k]);
  };
  walk(nextJson);
  return out;
}

/** browse `params` selecting a channel's Streams tab (base64 of the protobuf tab id). */
export const CHANNEL_STREAMS_PARAMS = "EgdzdHJlYW1z8gYECgJ6AA%3D%3D";

/** browse `params` selecting a channel's Shorts tab. Shorts never appear in the
 * Videos tab, so they must be discovered separately, like Streams. */
export const CHANNEL_SHORTS_PARAMS = "EgZzaG9ydHPyBgUKA5oBAA%3D%3D";

export async function browseChannel(channelId: string, tabParams = "EgZ2aWRlb3PyBgQKAjoA"): Promise<unknown> {
  return post("browse", {
    context: CLIENT_CONTEXT,
    browseId: channelId,
    params: tabParams,
  });
}

export async function browseChannelHome(channelId: string): Promise<unknown> {
  return post("browse", { context: CLIENT_CONTEXT, browseId: channelId });
}

export async function browseContinuation(token: string): Promise<unknown> {
  return post("browse", { context: CLIENT_CONTEXT, continuation: token });
}
