import { cache } from "react";
import { notFound } from "next/navigation";
import { api, type ChannelRow } from "@/lib/api";

// Which channels the kiosk may show. The API deliberately serves the full list
// (the dashboard and the shared /stats, /netzwerk, /suche endpoints need it), so
// the kiosk does its own filtering — here, in one place, for every kiosk page and
// route handler.
//
// React's cache() makes this request-scoped: the kiosk layout and the page below
// it both need the channel list, and this way they share one fetch per render.

type KioskChannels = {
  /** Everything the API returned — empty only when the API itself has no data. */
  all: ChannelRow[];
  /** What the kiosk may show. */
  visible: ChannelRow[];
  hiddenIds: Set<string>;
  /** Titles of hidden channels, for payloads that carry no channel id. */
  hiddenTitles: Set<string>;
};

export const kioskChannels = cache(async (): Promise<KioskChannels> => {
  const { channels } = await api.channels();
  const hidden = channels.filter((c) => c.hidden);
  return {
    all: channels,
    visible: channels.filter((c) => !c.hidden),
    hiddenIds: new Set(hidden.map((c) => c.id)),
    hiddenTitles: new Set(
      hidden.map((c) => c.title).filter((t): t is string => t !== null && t.trim() !== ""),
    ),
  };
});

/** The ids the kiosk must not name. Empty set = nothing hidden (the normal case). */
export async function hiddenChannelIds(): Promise<Set<string>> {
  return (await kioskChannels()).hiddenIds;
}

export async function hiddenChannelTitles(): Promise<Set<string>> {
  return (await kioskChannels()).hiddenTitles;
}

export async function isChannelHidden(id: string | null | undefined): Promise<boolean> {
  if (id == null) return false;
  return (await kioskChannels()).hiddenIds.has(id);
}

/** Guard for the kiosk's own channel/video routes: a hidden channel is a 404. */
export async function assertChannelVisible(id: string): Promise<void> {
  if (await isChannelHidden(id)) notFound();
}

/**
 * The channel list a kiosk page should render. Throws only when the API has no
 * data at all — that's the existing "API is down, let nginx serve the stale page"
 * signal, and it must stay distinguishable from "the operator hid everything".
 */
export async function visibleChannels(): Promise<ChannelRow[]> {
  return (await kioskChannels()).visible;
}

// Route handlers run outside a page render, but they still want the hidden set
// without paying for a /channels round-trip on every poll. They share the same
// request-scoped cache when called from a render, and fall back to a short TTL
// otherwise.
const TTL_MS = 15_000;
let handlerCache: { at: number; ids: Set<string>; titles: Set<string> } | null = null;

export async function hiddenForRouteHandler(): Promise<{ ids: Set<string>; titles: Set<string> }> {
  const now = Date.now();
  if (handlerCache && now - handlerCache.at < TTL_MS) return handlerCache;
  try {
    const { hiddenIds, hiddenTitles } = await kioskChannels();
    handlerCache = { at: now, ids: hiddenIds, titles: hiddenTitles };
  } catch {
    // Reuse the last known set rather than silently un-hiding a channel because
    // the API hiccuped mid-event. A cold start with a dead API hides nothing,
    // which matches how the rest of the kiosk degrades.
    if (!handlerCache) return { ids: new Set(), titles: new Set() };
  }
  return handlerCache!;
}
