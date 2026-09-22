// Pure, synchronous shapers that strip hidden channels out of API payloads before
// the kiosk renders them. Kept separate from kioskChannels.ts (which does the I/O)
// so pages and route handlers can share them, and so each one is readable on its
// own next to the payload it trims.
//
// Every function short-circuits on an empty hidden set — that is the normal state,
// and it keeps the feature free when nothing is hidden.
//
// Scope note: these drop the places a channel is *named*. Aggregate totals
// (overall view counts, entropy, word corpora) still include hidden channels;
// that is deliberate, see the settings page copy.

import type {
  Activity,
  ChannelGrowthResp,
  CommentStats,
  HalfLifeResp,
  KeywordTrendsResult,
  NetworkResp,
  OverallStats,
  SearchResult,
  SponsorsResp,
  TranscriptStats,
  UploadRhythm,
  UploadRhythmPeriodKey,
  VideoChangesResp,
} from "@/lib/api";

type Ids = Set<string>;

export function omitHidden<T>(
  xs: T[] | undefined,
  id: (x: T) => string | null | undefined,
  hidden: Ids,
): T[] {
  if (!xs) return [];
  if (hidden.size === 0) return xs;
  return xs.filter((x) => {
    const v = id(x);
    return v == null || !hidden.has(v);
  });
}

// For the few payloads that carry only a channel title (LLM-written sponsor
// comment picks). Less exact than an id — a renamed channel slips through — but
// those rows have no id to match on.
export function omitHiddenByTitle<T>(
  xs: T[] | undefined,
  title: (x: T) => string | null | undefined,
  hiddenTitles: Set<string>,
): T[] {
  if (!xs) return [];
  if (hiddenTitles.size === 0) return xs;
  return xs.filter((x) => {
    const t = title(x);
    return t == null || !hiddenTitles.has(t);
  });
}

export function filterCommentStats(cs: CommentStats | null, hidden: Ids): CommentStats | null {
  if (!cs || hidden.size === 0) return cs;
  return {
    ...cs,
    perChannel: omitHidden(cs.perChannel, (c) => c.channelId, hidden),
    topLikedComments: omitHidden(cs.topLikedComments, (c) => c.channelId, hidden),
  };
}

export function filterStats(s: OverallStats | null, hidden: Ids): OverallStats | null {
  if (!s || hidden.size === 0) return s;
  return {
    ...s,
    channels: {
      ...s.channels,
      distribution: omitHidden(s.channels.distribution, (d) => d.channelId, hidden),
    },
    publishingPerChannel: {
      ...s.publishingPerChannel,
      channels: omitHidden(s.publishingPerChannel.channels, (c) => c.id, hidden),
    },
  };
}

// Drop the hidden channels' nodes AND every edge that touched one, or the graph
// renders lines into nothing.
export function filterNetwork(net: NetworkResp | null, hidden: Ids): NetworkResp | null {
  if (!net || net.status !== "ok" || hidden.size === 0) return net;
  const nodes = net.nodes.filter((n) => !hidden.has(n.id));
  const kept = new Set(nodes.map((n) => n.id));
  return {
    ...net,
    nodes,
    edges: net.edges.filter((e) => kept.has(e.source) && kept.has(e.target)),
  };
}

export function filterGrowth(g: ChannelGrowthResp | null, hidden: Ids): ChannelGrowthResp | null {
  if (!g || g.status !== "ok" || hidden.size === 0) return g;
  return {
    ...g,
    channels: omitHidden(g.channels, (c) => c.id, hidden),
    race: { ...g.race, lines: omitHidden(g.race.lines, (l) => l.id, hidden) },
  };
}

export function filterHalfLife(
  hl: HalfLifeResp | null,
  hidden: Ids,
): HalfLifeResp | null {
  if (!hl || hl.status !== "ok" || hidden.size === 0) return hl;
  return {
    ...hl,
    channels: omitHidden(hl.channels, (c) => c.channelId, hidden),
    curves: omitHidden(hl.curves, (c) => c.channelId, hidden),
    fastest: omitHidden(hl.fastest, (v) => v.channelId, hidden),
    slowest: omitHidden(hl.slowest, (v) => v.channelId, hidden),
  };
}

export function filterRhythm(r: UploadRhythm | null, hidden: Ids): UploadRhythm | null {
  if (!r || hidden.size === 0) return r;
  const periods = {} as UploadRhythm["periods"];
  for (const key of Object.keys(r.periods) as UploadRhythmPeriodKey[]) {
    periods[key] = omitHidden(r.periods[key], (c) => c.id, hidden);
  }
  return { ...r, periods };
}

export function filterVideoChanges(
  vc: VideoChangesResp | null,
  hidden: Ids,
): VideoChangesResp | null {
  if (!vc || hidden.size === 0) return vc;
  return { ...vc, changes: omitHidden(vc.changes, (c) => c.channelId, hidden) };
}

export function filterSponsors(
  sp: SponsorsResp | null,
  hidden: Ids,
  hiddenTitles: Set<string>,
): SponsorsResp | null {
  if (!sp || sp.status !== "ok" || hidden.size === 0) return sp;
  return {
    ...sp,
    perChannel: omitHidden(sp.perChannel, (c) => c.channelId, hidden),
    codes: omitHidden(sp.codes, (c) => c.channelId, hidden),
    topSponsors: sp.topSponsors.map((s) => ({
      ...s,
      examples: omitHidden(s.examples, (e) => e.channelId, hidden),
      // These come straight out of the worker's LLM blob and carry no id.
      positiveComments: omitHiddenByTitle(s.positiveComments, (c) => c.channelTitle, hiddenTitles),
      negativeComments: omitHiddenByTitle(s.negativeComments, (c) => c.channelTitle, hiddenTitles),
    })),
    selfPromo: sp.selfPromo.map((b) => ({
      ...b,
      examples: omitHidden(b.examples, (e) => e.channelId, hidden),
    })),
    commercialIntentHistogram: sp.commercialIntentHistogram.map((b) => ({
      ...b,
      examples: omitHidden(b.examples, (e) => e.channelId, hidden),
    })),
  };
}

export function filterActivity(list: Activity[] | undefined, hidden: Ids): Activity[] {
  return omitHidden(list, (a) => a.channel_id, hidden);
}

export function filterSearchResult(sr: SearchResult, hidden: Ids): SearchResult {
  if (hidden.size === 0) return sr;
  return {
    ...sr,
    comments: omitHidden(sr.comments, (c) => c.channel_id, hidden),
    transcripts: omitHidden(sr.transcripts, (t) => t.channel_id, hidden),
  };
}

export function filterKeywordTrends(
  kt: KeywordTrendsResult,
  hidden: Ids,
): KeywordTrendsResult {
  if (hidden.size === 0) return kt;
  return {
    ...kt,
    channels: omitHidden(kt.channels, (c) => c.id, hidden),
    baselineRows: omitHidden(kt.baselineRows, (r) => r.channelId, hidden),
    series: kt.series.map((s) => ({
      ...s,
      rows: omitHidden(s.rows, (r) => r.channelId, hidden),
      topVideos: omitHidden(s.topVideos, (v) => v.channelId, hidden),
      debut: s.debut && hidden.has(s.debut.channelId) ? null : s.debut,
    })),
  };
}

export function filterTranscriptStats(
  ts: TranscriptStats | null,
  hidden: Ids,
): TranscriptStats | null {
  if (!ts || hidden.size === 0) return ts;
  return { ...ts, channels: omitHidden(ts.channels, (c) => c.channelId, hidden) };
}

// The commenter map's labelled channel hubs. The commenter dots themselves are
// anonymous aggregates, so only the hubs need dropping. Typed loosely because the
// payload is proxied as opaque JSON rather than through the api client.
export function filterCommenterGraph(g: unknown, hidden: Ids): unknown {
  if (hidden.size === 0 || g == null || typeof g !== "object") return g;
  const graph = g as { hubs?: Array<{ id: string }> };
  if (!Array.isArray(graph.hubs)) return g;
  return { ...graph, hubs: graph.hubs.filter((h) => !hidden.has(h.id)) };
}
