import { search } from "./innertube.js";

export type VariantBundle = {
  videoId: string;
  title: string;
  customSlot: number | null;
  thumbnailUrl: string;
};

const VIDEO_RENDERER_RE = /\{"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]*?(?=\{"videoRenderer"|\}\],"trackingParams")/g;
const TITLE_RUNS_RE = /"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/;
const TITLE_SIMPLE_RE = /"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/;
const THUMB_URL_RE = /"url":"(https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/[^"]+)"/g;
const CUSTOM_SLOT_RE = /hq720_custom_(\d)\.jpg/;

function unescapeJson(s: string): string {
  return s
    .replace(/\\u0026/g, "&")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\")
    .replace(/\\n/g, "\n");
}

/** Parse one InnerTube /search response, extract every (title, thumbnail) pair for the given videoId. */
export function extractBundlesForVideo(searchJson: unknown, targetVideoId: string): VariantBundle[] {
  const text = JSON.stringify(searchJson);
  const bundles: VariantBundle[] = [];

  for (const m of text.matchAll(VIDEO_RENDERER_RE)) {
    if (m[1] !== targetVideoId) continue;
    const blob = m[0];

    const titleMatch = blob.match(TITLE_RUNS_RE) ?? blob.match(TITLE_SIMPLE_RE);
    if (!titleMatch) continue;
    const title = unescapeJson(titleMatch[1] ?? "");

    let bestThumb: { url: string; slot: number | null } | null = null;
    for (const tm of blob.matchAll(THUMB_URL_RE)) {
      const url = unescapeJson(tm[1] ?? "");
      const slotMatch = url.match(CUSTOM_SLOT_RE);
      const slot = slotMatch ? Number(slotMatch[1]) : null;
      if (slot !== null) {
        bestThumb = { url, slot };
        break;
      }
      bestThumb = bestThumb ?? { url, slot: null };
    }
    if (!bestThumb) continue;

    bundles.push({ videoId: targetVideoId, title, customSlot: bestThumb.slot, thumbnailUrl: bestThumb.url });
  }

  return bundles;
}

/** Repeat a /search query N times, collect deduped (title, slot) bundles. */
export async function discoverVariants(
  videoId: string,
  query: string,
  repeats = 10,
  jitterMs = 250,
): Promise<VariantBundle[]> {
  const seen = new Map<string, VariantBundle>();
  for (let i = 0; i < repeats; i++) {
    let resp: unknown;
    try {
      resp = await search(query);
    } catch {
      await sleep(jitterMs * 2);
      continue;
    }
    for (const b of extractBundlesForVideo(resp, videoId)) {
      const key = `${b.title}::${b.customSlot ?? "default"}`;
      const existing = seen.get(key);
      if (existing) {
        existing.thumbnailUrl = b.thumbnailUrl;
      } else {
        seen.set(key, b);
      }
    }
    await sleep(jitterMs + Math.random() * jitterMs);
  }
  return [...seen.values()];
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
