// SponsorBlock — the public, crowd-sourced database of skippable in-video segments
// (sponsor reads, self-promo, intros/outros, interaction reminders). It's the only
// source of *exact* ad/sponsor positions: YouTube's anonymous player response only
// ever exposes the pre-roll at 0:00, never the mid-roll/sponsor offsets. Coverage is
// partial (popular videos get crowd-submitted segments; many of our German channels
// have none), so callers treat an empty result as normal, not an error.
//
// API: https://wiki.sponsor.ajay.app/w/API_Docs — no key needed. We send the plain
// videoID (a public YouTube id); a 404 means "no segments submitted for this video".

// Categories worth plotting as "where the ads are": the creator's own ad reads
// (sponsor), their self-promotion (selfpromo), and the like/subscribe reminders
// (interaction). Intro/outro are not ads and are left out.
const CATEGORIES = ["sponsor", "selfpromo", "interaction"] as const;

export type SponsorBlockCategory = (typeof CATEGORIES)[number];

export type SponsorBlockSegment = {
  startMs: number;
  endMs: number;
  category: SponsorBlockCategory;
  votes: number;
};

const UA = "datenkrake-tracker/1.0 (+youtube research dashboard)";

/**
 * Fetch SponsorBlock segments for a video. Returns [] when the video has none
 * (HTTP 404) — that's the common case, not a failure. Throws only on a real
 * transport/HTTP error so the caller can distinguish "checked, none" from "couldn't
 * reach the service" (and avoid storing a misleading empty sentinel).
 */
export async function fetchSponsorBlock(videoId: string): Promise<SponsorBlockSegment[]> {
  const cats = encodeURIComponent(JSON.stringify(CATEGORIES));
  const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(videoId)}&categories=${cats}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (res.status === 404) return []; // no segments submitted for this video
  if (!res.ok) throw new Error(`sponsorblock ${videoId} -> ${res.status}`);

  const raw = (await res.json()) as Array<{
    segment?: [number, number];
    category?: string;
    votes?: number;
  }>;
  if (!Array.isArray(raw)) return [];

  const out: SponsorBlockSegment[] = [];
  for (const s of raw) {
    const seg = s?.segment;
    const cat = s?.category;
    if (!Array.isArray(seg) || seg.length < 2) continue;
    if (!cat || !(CATEGORIES as readonly string[]).includes(cat)) continue;
    const startMs = Math.round(Number(seg[0]) * 1000);
    const endMs = Math.round(Number(seg[1]) * 1000);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;
    // Drop net-negative segments (community voted them down as wrong).
    const votes = Number(s?.votes ?? 0);
    if (votes < 0) continue;
    out.push({ startMs, endMs, category: cat as SponsorBlockCategory, votes });
  }
  out.sort((a, b) => a.startMs - b.startMs);
  return out;
}
