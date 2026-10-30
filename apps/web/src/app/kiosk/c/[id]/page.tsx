import { api, type GraphResp, type VideoRow } from "@/lib/api";
import { fmtNum, fmtShort, fmtDuration, fmtAgo, fmtDec, fmtRate, fmtPct } from "@/lib/fmt";
import { thumbHref } from "@/lib/thumbs";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ViewTimeline, type TLMarker, type TLItem } from "@/components/ViewTimeline";
import { PublishHeatmap } from "@/components/PublishHeatmap";
import { HBars, SentimentBar, LorenzCurve } from "@/components/KioskCharts";
import { Section } from "@/components/Section";
import { ThumbnailMap } from "@/app/netzwerk/thumbnails/ThumbnailMap";
import { ThumbnailStats } from "@/app/netzwerk/thumbnails/ThumbnailStats";
import { EmbeddedGraph } from "@/app/netzwerk/EmbeddedGraph";
import { VideoIdeas } from "../../VideoIdeas";
import { SponsorsPanel, SponsorsEmpty } from "../../SponsorsPanel";
import { ChannelRhythm } from "../../ChannelRhythm";
import { ChannelBarcode } from "../../ChannelBarcode";
import { TranscriptPanel } from "../../TranscriptPanel";
import { ChannelPosts } from "@/components/ChannelPosts";
import { ChannelContent } from "@/components/ChannelContent";
import { resolveChannelTab } from "../../channelTabs";
import { assertChannelVisible } from "@/lib/kioskChannels";
import { ChannelSteckbrief } from "../../ChannelSteckbrief";

export const dynamic = "force-dynamic";

// MDI glyphs for the video badges (same icon set as the rest of the kiosk).
const ICON_EURO =
  "M6.9,5.5C8.16,5.5 9.3,6.27 9.76,7.45L11.62,6.66C10.84,4.79 9.04,3.5 6.9,3.5C4.07,3.5 1.74,5.71 1.5,8.5H0V10H1.41C1.4,10.16 1.4,10.33 1.4,10.5C1.4,10.67 1.4,10.84 1.41,11H0V12.5H1.5C1.74,15.29 4.07,17.5 6.9,17.5C9.04,17.5 10.84,16.21 11.62,14.34L9.76,13.55C9.3,14.73 8.16,15.5 6.9,15.5C5.18,15.5 3.74,14.27 3.42,12.5H7V11H3.31C3.3,10.84 3.3,10.67 3.3,10.5C3.3,10.33 3.3,10.16 3.31,10H7V8.5H3.42C3.74,6.73 5.18,5.5 6.9,5.5Z";
// mdiRobotOutline
const ICON_AI =
  "M17.5,15.5A1,1 0 0,1 16.5,16.5A1,1 0 0,1 15.5,15.5A1,1 0 0,1 16.5,14.5A1,1 0 0,1 17.5,15.5M8.5,14.5A1,1 0 0,0 7.5,15.5A1,1 0 0,0 8.5,16.5A1,1 0 0,0 9.5,15.5A1,1 0 0,0 8.5,14.5M23,15V18A1,1 0 0,1 22,19H21V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V19H2A1,1 0 0,1 1,18V15A1,1 0 0,1 2,14H3C3,10.13 6.13,7 10,7H11V5.73A2,2 0 0,1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4A2,2 0 0,1 13,5.73V7H14C17.87,7 21,10.13 21,14H22A1,1 0 0,1 23,15M21,16H19V14A5,5 0 0,0 14,9H10A5,5 0 0,0 5,14V16H3V17H5V20H19V17H21V16Z";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

// Gini coefficient (0 = every video draws equal views, →1 = a few hits dominate).
// Standard formula over ascending-sorted values: G = (2·Σ i·xᵢ)/(n·Σ xᵢ) − (n+1)/n.
function giniCoefficient(values: number[]): number | null {
  const xs = values.filter((v) => v > 0).sort((a, b) => a - b);
  const n = xs.length;
  if (n < 2) return null;
  let sum = 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    sum += xs[i];
    weighted += (i + 1) * xs[i];
  }
  if (sum === 0) return null;
  return (2 * weighted) / (n * sum) - (n + 1) / n;
}

// A single video card, reused by the "Übersicht" preview row and the "Alle Videos" grid.
function VideoCard({ v }: { v: VideoRow }) {
  return (
    <Link className="k-vid" href={`/kiosk/v/${v.id}`}>
      <div className="k-vid-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" />
        {(v.is_sponsored || v.has_ai) && (
          <div className="k-vid-badges">
            {v.is_sponsored && (
              <span
                className="k-vid-badge k-vid-badge-sponsor"
                title={v.sponsor_name ? `Gesponsert von ${v.sponsor_name}` : "Gesponsert"}
              >
                <svg viewBox="-1.2 3.5 14 14" aria-hidden="true"><path d={ICON_EURO} /></svg>
                <span className="k-vid-badge-label">{v.sponsor_name ?? "Gesponsert"}</span>
              </span>
            )}
            {v.has_ai && (
              <span className="k-vid-badge" title="KI-Analyse vorhanden">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON_AI} /></svg>
              </span>
            )}
          </div>
        )}
      </div>
      <div className="k-vid-title">{v.title ?? v.id}</div>
      <div className="k-vid-meta">
        {fmtShort(v.views)} Aufrufe · {fmtDuration(v.duration_s)}
        {v.published_at ? ` · ${fmtAgo(v.published_at)}` : ""}
        {v.variant_count > 1 ? ` · ${v.variant_count} Titel-Tests` : ""}
      </div>
    </Link>
  );
}

export default async function KioskChannelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; shorts?: string }>;
}) {
  const { id } = await params;
  // Hidden from the kiosk (dashboard setting) — the admin /c/<id> still works.
  await assertChannelVisible(id);
  const sp = await searchParams;
  const tab = resolveChannelTab(sp.tab);
  const includeShorts = sp.shorts === "1";

  // Let api.channel throw if the API is down (→ 500, which nginx serves stale-good
  // for instead of caching an empty page); only 404 when the channel truly isn't found.
  // The rest is fetched only for the tab that needs it, and degrades gracefully.
  const dataP = api.channel(id);
  const overviewP =
    tab === "ueberblick"
      ? Promise.all([safe(api.channelCommentsAnalysis(id)), safe(api.channelLlmSummary(id))])
      : Promise.resolve([null, null] as const);
  const mapsP =
    tab === "maps"
      ? Promise.all([
          safe(api.graph(`thumbnails:${id}`)),
          safe(api.graph(`brands:${id}`)),
          safe(api.graph(`transcript_terms:${id}`)),
        ])
      : Promise.resolve([null, null, null] as const);
  const sponsorsP = tab === "werbung" ? safe(api.sponsors(id)) : Promise.resolve(null);
  const postsP = tab === "posts" ? safe(api.channelPosts(id)) : Promise.resolve(null);
  const contentP = tab === "inhalt" ? safe(api.channelContent(id, includeShorts)) : Promise.resolve(null);
  // The cross-channel rhythm endpoint carries this channel's regularity/schedule
  // scores; degrade gracefully (the page still computes the weekly series itself).
  const rhythmP =
    tab === "rhythmus"
      ? Promise.all([safe(api.uploadRhythm()), safe(api.channelBarcode(id))])
      : Promise.resolve([null, null] as const);

  const [data, [commentsAnalysis, llmSummary], [thumbGraph, brandGraph, termGraph], sponsorsResp, [rhythmResp, barcode], postsResp, contentResp] =
    await Promise.all([dataP, overviewP, mapsP, sponsorsP, rhythmP, postsP, contentP]);
  const sponsors = sponsorsResp?.status === "ok" ? sponsorsResp : null;

  if (!("channel" in data) || !data.channel) notFound();
  const { channel, videos, subscriberSeries, publishing, publishingDetail } = data;
  const channelRhythm = rhythmResp?.periods.all.find((c) => c.id === id) ?? null;

  const latestSubs = subscriberSeries[0]?.subscribers ?? null;
  const totalViews = videos.reduce((a, v) => a + Number(v.views ?? 0), 0);
  const abTests = videos.filter((v) => v.variant_count > 1).length;

  // subscriberSeries is newest-first; reverse for a left-to-right trend and keep
  // timestamps so video-release markers can be placed by time.
  const subPoints = [...subscriberSeries]
    .reverse()
    .map((s) => ({ t: Date.parse(s.observed_at), v: Number(s.subscribers ?? 0) }))
    .filter((p) => p.v > 0 && Number.isFinite(p.t));
  const tMin = subPoints[0]?.t ?? 0;
  const tMax = subPoints[subPoints.length - 1]?.t ?? 0;

  // Video releases that fall inside the tracked window, grouped by day so a burst
  // of uploads reads as one stacked marker.
  const relGroups = new Map<string, { t: number; items: TLItem[] }>();
  for (const v of videos) {
    if (!v.published_at) continue;
    const t = Date.parse(v.published_at);
    if (!Number.isFinite(t) || t < tMin || t > tMax) continue;
    const day = v.published_at.slice(0, 10);
    let g = relGroups.get(day);
    if (!g) {
      g = { t, items: [] };
      relGroups.set(day, g);
    }
    g.items.push({
      thumbUrl: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      title: v.title ?? v.id,
      meta:
        `${fmtShort(v.views)} Aufrufe · ${fmtDuration(v.duration_s)}` +
        (v.variant_count > 1 ? ` · ${v.variant_count} Titel-Tests` : ""),
      href: `/kiosk/v/${v.id}`,
    });
  }
  const subMarkers: TLMarker[] = [...relGroups.values()]
    .sort((a, b) => a.t - b.t)
    .map((g) => {
      const previews = g.items.map((it) => it.thumbUrl).filter((u): u is string => !!u);
      return {
        t: g.t,
        dateLabel: new Date(g.t).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }),
        thumbUrl: previews[0] ?? null,
        thumbUrls: previews,
        count: g.items.length,
        kindLabel: `${g.items.length} Video${g.items.length > 1 ? "s" : ""} veröffentlicht`,
        items: g.items,
      };
    });

  // Subscribers gained per like / per view gained over the tracked period: net
  // subscriber change across the window against the likes and views the catalogue
  // accumulated in the same time (sum of per-video deltas since tracking began). All
  // three are "gained while tracking", so the ratios read as new subscribers per new
  // like / view.
  const subGain =
    subPoints.length >= 2 ? subPoints[subPoints.length - 1].v - subPoints[0].v : null;
  const likesGained = videos.reduce((a, v) => a + Math.max(0, Number(v.likes_gained ?? 0)), 0);
  const viewsGained = videos.reduce((a, v) => a + Math.max(0, Number(v.views_gained ?? 0)), 0);
  const subsPerLike = subGain != null && likesGained > 0 ? subGain / likesGained : null;
  const subsPerView = subGain != null && viewsGained > 0 ? subGain / viewsGained : null;
  // A bare ratio like 0.014 is unreadable on a tile; show enough precision when small.
  // Formats the magnitude; the call sites add the sign.
  const fmtRatio = (r: number | null): string | null => {
    if (r == null) return null;
    const a = Math.abs(r);
    if (a >= 1 || a === 0) return fmtRate(a);
    return a >= 0.001 ? fmtDec(a, 3) : a.toExponential(1).replace(".", ",");
  };
  const subsPerLikeLabel = fmtRatio(subsPerLike);
  const subsPerViewLabel = fmtRatio(subsPerView);

  const c = commentsAnalysis?.status === "ok" ? commentsAnalysis.data : null;
  const llm = llmSummary?.status === "ok" ? llmSummary : null;
  const recent = videos.slice(0, 8);
  const TOP_N = 10;
  const viewsDesc = [...videos].map((v) => Number(v.views ?? 0)).sort((a, b) => b - a);
  const topByViews = [...videos]
    .sort((a, b) => Number(b.views ?? 0) - Number(a.views ?? 0))
    .slice(0, TOP_N)
    .map((v) => ({ id: v.id, label: v.title ?? v.id, value: Number(v.views ?? 0) }));
  // View concentration: how unevenly views spread across the catalogue, and how
  // much of the total the strongest TOP_N videos pull.
  const gini = giniCoefficient(viewsDesc);
  const topShare =
    totalViews > 0 ? viewsDesc.slice(0, TOP_N).reduce((a, v) => a + v, 0) / totalViews : null;
  // Newly counted views by video age: of the views the tracker recorded in (roughly)
  // the last 30 days, how many came from fresh uploads vs. the back-catalogue. Uses
  // per-video view deltas (views_recent), not cumulative lifetime totals.
  const DAY = 86_400_000;
  const nowMs = Date.now();
  const ageBuckets = [
    { label: "≤ 1 Monat (neu)", maxDays: 30 },
    { label: "1–3 Monate", maxDays: 90 },
    { label: "3–12 Monate", maxDays: 365 },
    { label: "älter als 1 Jahr", maxDays: Infinity },
  ];
  const ageStats = ageBuckets.map((b) => ({ label: b.label, videos: 0, views: 0 }));
  let datedViews = 0;
  for (const v of videos) {
    if (!v.published_at || v.views_recent == null) continue;
    const t = Date.parse(v.published_at);
    if (!Number.isFinite(t)) continue;
    const ageDays = (nowMs - t) / DAY;
    const idx = ageBuckets.findIndex((b) => ageDays <= b.maxDays);
    const bucket = ageStats[idx < 0 ? ageStats.length - 1 : idx];
    bucket.videos += 1;
    bucket.views += Number(v.views_recent ?? 0);
    datedViews += Number(v.views_recent ?? 0);
  }
  const ageBars = ageStats
    .filter((b) => b.videos > 0 && b.views > 0)
    .map((b) => ({
      label:
        `${b.label} · ${fmtNum(b.videos)} Video${b.videos === 1 ? "" : "s"}` +
        (datedViews > 0 ? ` · ${fmtPct((b.views / datedViews) * 100)}` : ""),
      value: b.views,
    }));

  // Lorenz curve: cumulative share of videos (p) vs. cumulative share of views (q),
  // ascending — the diagonal is perfect equality, the sag below it is the Gini area.
  const viewsAsc = viewsDesc.filter((v) => v > 0).slice().reverse();
  const lorenzPoints =
    viewsAsc.length > 1 && totalViews > 0
      ? (() => {
          const pts = [{ p: 0, q: 0 }];
          let cum = 0;
          for (let i = 0; i < viewsAsc.length; i++) {
            cum += viewsAsc[i];
            pts.push({ p: (i + 1) / viewsAsc.length, q: cum / totalViews });
          }
          return pts;
        })()
      : [];
  // Newest-first, for the "Alle Videos" grid. Shorts get their own tab (mirroring
  // YouTube's own Videos/Shorts split), so keep them out of the regular grid.
  const allVideos = [...videos].sort(
    (a, b) => (b.published_at ? Date.parse(b.published_at) : 0) - (a.published_at ? Date.parse(a.published_at) : 0),
  );
  const regularVideos = allVideos.filter((v) => !v.is_short);
  const shortVideos = allVideos.filter((v) => v.is_short);

  const intentRows = c
    ? ([
        ["Content-Wünsche", c.intentsRatePer100.contentRequest],
        ["Produkt-/Modellfragen", c.intentsRatePer100.productInquiry],
        ["Kaufabsicht", c.intentsRatePer100.purchaseIntent],
        ["How-to-Fragen", c.intentsRatePer100.howToQuestion],
        ["Vergleiche", c.intentsRatePer100.comparison],
        ["Lob", c.intentsRatePer100.praise],
        ["Dank", c.intentsRatePer100.gratitude],
        ["Kritik / Enttäuschung", c.intentsRatePer100.disappointment],
      ] as [string, number][])
        .sort((a, b) => b[1] - a[1])
        .map(([label, value]) => ({ label, value: Math.round(value) }))
    : [];

  return (
    // data-kpage / data-tab: hooks for the portrait-touchscreen rules (a second
    // class would do, but these keep the page's box paths stable for the survey)
    <div className="k-page" data-kpage="channel" data-tab={tab}>
      {channel.bannerPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="k-chan-banner" src={thumbHref(channel.bannerPath)} alt="" />
      )}
      <div className="k-hero k-chan-head">
        {channel.avatarPath && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="k-chan-head-avatar" src={thumbHref(channel.avatarPath)} alt="" />
        )}
        <div>
          <h1>{channel.title ?? "(unbekannt)"}</h1>
          <p>{channel.handle ?? channel.id} · {fmtShort(latestSubs)} Abonnenten · {videos.length} erfasste Videos</p>
        </div>
      </div>

      {tab === "ueberblick" && (
        <>
          <div className="k-tiles">
            <div className="k-tile">
              <div className="v">{fmtShort(latestSubs)}</div>
              <div className="l">Abonnenten</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtNum(videos.length)}</div>
              <div className="l">erfasste Videos</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(totalViews)}</div>
              <div className="l">Aufrufe (erfasst)</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtNum(abTests)}</div>
              <div className="l">Videos mit A/B-Tests</div>
            </div>
            {subsPerLikeLabel != null && (
              <div className="k-tile" title={`Netto ${subGain! >= 0 ? "+" : "−"}${fmtNum(Math.abs(subGain!))} Abonnenten gegen ${fmtNum(likesGained)} im Zeitraum neu gewonnene Likes (≈ ${fmtNum(Math.round(likesGained / Math.max(1, subGain!)))} Likes pro Abo)`}>
                <div className="v">{subsPerLike! >= 0 ? "" : "−"}{subsPerLikeLabel}</div>
                <div className="l">Abos pro Like (Zeitraum)</div>
              </div>
            )}
            {subsPerViewLabel != null && (
              <div className="k-tile" title={`Netto ${subGain! >= 0 ? "+" : "−"}${fmtNum(Math.abs(subGain!))} Abonnenten gegen ${fmtNum(viewsGained)} im Zeitraum neu gezählte Aufrufe (≈ ${fmtNum(Math.round(viewsGained / Math.max(1, subGain!)))} Aufrufe pro Abo)`}>
                <div className="v">{subsPerView! >= 0 ? "" : "−"}{subsPerViewLabel}</div>
                <div className="l">Abos pro Aufruf (Zeitraum)</div>
              </div>
            )}
            {c && (
              <>
                <div className="k-tile">
                  <div className="v">{fmtShort(c.totalComments)}</div>
                  <div className="l">Kommentare</div>
                </div>
                <div className="k-tile">
                  <div className="v">{fmtShort(c.uniqueCommenters)}</div>
                  <div className="l">Kommentierende</div>
                </div>
                <div className="k-tile">
                  <div className="v">{fmtPct(c.positivePct)}</div>
                  <div className="l">positiv</div>
                </div>
                <Link className="k-tile k-tile-link" href={`/kiosk/c/${id}/fans`}>
                  <div className="v">{fmtNum(c.superfanCount ?? c.topSuperfans?.length ?? 0)}</div>
                  <div className="l">Superfans →</div>
                </Link>
              </>
            )}
          </div>

          <ChannelSteckbrief channelId={id} />

          {subPoints.length > 3 && (
            <section className="k-card">
              <div className="k-card-h"><span>Abonnenten-Verlauf</span></div>
              <ViewTimeline points={subPoints} markers={subMarkers} height={200} valueLabel="Abonnenten" markerLabel="Video-Releases" />
              <p className="k-card-note">
                {fmtNum(subPoints.length)} Messpunkte · aktuell {fmtShort(latestSubs)}
                {subMarkers.length > 0 ? " · Marker = Video-Releases (tippen für Details)" : ""}
                {subsPerLikeLabel != null
                  ? ` · ${subGain! >= 0 ? "+" : "−"}${fmtShort(Math.abs(subGain!))} Abonnenten gegen ${fmtShort(likesGained)} neue Likes ≈ ${subsPerLikeLabel} Abos pro Like`
                  : ""}
                {/* the tiles explain this in a hover title only; a touchscreen has none */}
                {subsPerViewLabel != null
                  ? ` und gegen ${fmtShort(viewsGained)} neue Aufrufe ≈ ${subsPerViewLabel} Abos pro Aufruf`
                  : ""}
              </p>
            </section>
          )}

          {recent.length > 0 && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Neueste Videos</span>
                <Link href={`/kiosk/c/${id}?tab=videos`} className="k-card-cta">Alle Videos →</Link>
              </div>
              <div className="k-vid-grid">
                {recent.map((v) => (
                  <VideoCard key={v.id} v={v} />
                ))}
              </div>
            </section>
          )}

          {topByViews.length > 0 && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Erfolgreichste Videos</span>
                {gini != null && (
                  <span className="k-card-note" style={{ margin: 0 }}>
                    {gini < 0.3 ? "gleichmäßig" : gini < 0.5 ? "moderat" : gini < 0.7 ? "konzentriert" : "stark konzentriert"}
                  </span>
                )}
              </div>
              <HBars data={topByViews} href={(vid) => `/kiosk/v/${vid}`} />
              {lorenzPoints.length > 1 && gini != null && (
                <>
                  <div className="k-sub-h" style={{ marginTop: 16 }}>Ungleichheit der Aufrufe</div>
                  <LorenzCurve
                    points={lorenzPoints}
                    gini={gini}
                    caption={
                      topShare != null
                        ? `Die Top ${Math.min(TOP_N, videos.length)} Videos machen ${fmtPct(topShare * 100)} aller erfassten Aufrufe aus. Je tiefer die Kurve unter der Diagonale, desto stärker dominieren wenige Hits.`
                        : "Je tiefer die Kurve unter der Diagonale, desto stärker dominieren wenige Hits."
                    }
                  />
                </>
              )}
            </section>
          )}

          {ageBars.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Neue Aufrufe nach Video-Alter</span></div>
              <HBars data={ageBars} />
              <p className="k-card-note">
                Nur die in den letzten ~30 Tagen neu gezählten Aufrufe (Zuwachs, nicht Gesamtsumme) — aufgeteilt nach
                Alter des Videos. Zeigt, wie viel Reichweite aus frischen Uploads gegenüber dem Back-Katalog kommt.
              </p>
            </section>
          )}

          {llm && (llm.products.length > 0 || llm.questions.length > 0) && (
            <section className="k-card">
              <div className="k-card-h">
                <span>KI-Analyse: Produkte &amp; Fragen</span>
                <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(llm.analyzedVideos)} Videos analysiert</span>
              </div>
              <div className="k-grid-2">
                {llm.products.length > 0 && (
                  <div>
                    <div className="k-sub-h">Meistgenannte Produkte &amp; Marken</div>
                    <div className="k-titlelist">
                      {llm.products.slice(0, 20).map((p, i) => (
                        <div className="k-titlerow" key={i}>
                          <span className="k-titlerow-t">{p.name}</span>
                          <span className="k-titlerow-m">
                            {[p.brand, p.category].filter(Boolean).join(" · ")} · {fmtNum(p.videos)}×&nbsp;Video
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {llm.questions.length > 0 && (
                  <div>
                    <div className="k-sub-h">Wiederkehrende Fragen der Community</div>
                    <div className="k-titlelist">
                      {llm.questions.slice(0, 14).map((q, i) => (
                        // the row is the link, so the target is the row and not one line of text
                        <Link className="k-titlerow" key={i} href={`/kiosk/v/${q.video_id}`}>
                          <span className="k-titlerow-t">{q.question}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {publishing && publishing.n > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Wann wird hochgeladen?</span></div>
              <PublishHeatmap
                cells={publishing.heatmap}
                n={publishing.n}
                peakDow={publishing.peakDow}
                peakHour={publishing.peakHour}
              />
            </section>
          )}

          {c && (
            <>
              <div className="k-grid-2">
                <section className="k-card">
                  <div className="k-card-h"><span>Stimmung der Community</span></div>
                  <SentimentBar
                    positivePct={c.positivePct}
                    neutralPct={Math.max(0, 100 - c.positivePct - c.negativePct)}
                    negativePct={c.negativePct}
                  />
                  {intentRows.length > 0 && (
                    <>
                      <div className="k-sub-h">Was das Publikum will (pro 100 Kommentare)</div>
                      <HBars data={intentRows} />
                    </>
                  )}
                </section>

                <section className="k-card">
                  <div className="k-card-h"><span>Worüber gesprochen wird</span></div>
                  <div className="k-chips">
                    {(c.topEntities ?? []).slice(0, 24).map((e, i) => (
                      <span key={i} className="k-chip" style={{ fontSize: `${Math.min(28, 14 + e.total / 40)}px` }}>
                        {e.word}
                      </span>
                    ))}
                  </div>
                  {(c.topSuperfans?.length ?? 0) > 0 && (
                    <>
                      <div className="k-sub-h k-sub-h-row">
                        <span>Superfans</span>
                        <Link href={`/kiosk/c/${id}/fans`} className="k-card-cta">
                          Alle {fmtNum(c.superfanCount ?? c.topSuperfans?.length ?? 0)} →
                        </Link>
                      </div>
                      <div className="k-fans">
                        {(c.topSuperfans ?? []).slice(0, 8).map((f, i) =>
                          f.channelId ? (
                            <Link className="k-fan k-fan-link" key={i} href={`/kiosk/c/${id}/fans/${f.channelId}`}>
                              <span className="k-fan-name">{f.author}</span>
                              <span className="k-fan-meta">{fmtNum(f.videos)} Videos · {fmtNum(f.comments)} Komm.</span>
                            </Link>
                          ) : (
                            <div className="k-fan" key={i}>
                              <span className="k-fan-name">{f.author}</span>
                              <span className="k-fan-meta">{fmtNum(f.videos)} Videos · {fmtNum(f.comments)} Komm.</span>
                            </div>
                          ),
                        )}
                      </div>
                    </>
                  )}
                </section>
              </div>

              <section className="k-card">
                <div className="k-card-h"><span>Beliebteste Kommentare</span></div>
                <div className="k-comments k-comments-2col">
                  {(c.topLikedComments?.length ?? 0) === 0 ? (
                    <p className="k-empty">noch keine Daten</p>
                  ) : (
                    (c.topLikedComments ?? []).slice(0, 8).map((cm, i) => (
                      <div className="k-comment" key={i}>
                        <div className="k-comment-top">
                          <span className="k-comment-author">{cm.author ?? "(anonym)"}</span>
                          <span className="k-comment-likes">{fmtShort(cm.likes)} ♥</span>
                        </div>
                        <div className="k-comment-text">{cm.text}</div>
                        <div className="k-comment-meta">{cm.videoTitle ?? ""}</div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </>
      )}

      {tab === "videos" && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Alle Videos</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(regularVideos.length)} erfasst</span>
          </div>
          {regularVideos.length === 0 ? (
            <p className="k-empty">Noch keine Videos entdeckt.</p>
          ) : (
            <div className="k-vid-grid">
              {regularVideos.map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "shorts" && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Shorts</span>
            <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(shortVideos.length)} erfasst</span>
          </div>
          {shortVideos.length === 0 ? (
            <p className="k-empty">Noch keine Shorts entdeckt — werden beim nächsten Kanal-Scan erfasst.</p>
          ) : (
            <div className="k-vid-grid">
              {shortVideos.map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "posts" && <ChannelPosts posts={postsResp?.posts ?? []} />}

      {tab === "inhalt" && (
        <ChannelContent content={contentResp ?? { status: "not_ready" }} channelId={id} includeShorts={includeShorts} />
      )}

      {tab === "rhythmus" && (
        <>
          <ChannelRhythm videos={videos} detail={publishingDetail} rhythm={channelRhythm} />
          <ChannelBarcode barcode={barcode} />
        </>
      )}

      {tab === "maps" && (
        <>
          <p className="k-card-note" style={{ margin: "0 4px" }}>
            Karten dieses Kanals — Knoten ziehen zum Umordnen, Farbe = Cluster. Dieselben Visualisierungen wie im
            Dashboard.
          </p>

          {thumbGraph?.status === "ok" && thumbGraph.nodes.length > 0 ? (
            <Section id="thumbnails" title="Thumbnail-Karte & Bildmerkmale" count={thumbGraph.nodes.length} open>
              <ThumbnailMap data={thumbGraph} />
              <ThumbnailStats channelId={id} />
            </Section>
          ) : (
            <Section
              id="thumbnails"
              title="Thumbnail-Karte & Bildmerkmale"
              hint="Thumbnails dieses Kanals werden noch analysiert — in ein paar Minuten neu laden."
            >
              <span />
            </Section>
          )}

          <EmbeddedGraph
            id="marken"
            title="Marken & Produkte (in diesem Kanal)"
            data={brandGraph ?? ({ status: "not_ready" } as GraphResp)}
            weightLabel="gemeinsame Videos"
            open
          />
          <EmbeddedGraph
            id="themen"
            title="Themen-Map (in diesem Kanal)"
            data={termGraph ?? ({ status: "not_ready" } as GraphResp)}
            weightLabel="gemeinsame Videos"
            open
          />

          <Section id="sprache" title="Sprechweise (aus Transkripten)" open>
            <TranscriptPanel channelId={id} />
          </Section>
        </>
      )}

      {tab === "werbung" &&
        (sponsors ? <SponsorsPanel sponsors={sponsors} scope="channel" /> : <SponsorsEmpty scope="channel" />)}

      {tab === "ideen" && (
        <VideoIdeas channelId={id} analyzedVideos={videos.filter((v) => v.has_ai).length} />
      )}
    </div>
  );
}
