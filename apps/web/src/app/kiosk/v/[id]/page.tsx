import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDuration, fmtDateTime, fmtDec, fmtAgo, fmtRate, fmtPct } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SentimentBar } from "@/components/KioskCharts";
import { ViewTimeline, type TLMarker, type TLItem } from "@/components/ViewTimeline";
import { Heatmap } from "@/components/Heatmap";
import { Storyboard } from "@/components/Storyboard";
import { Music } from "@/components/Music";
import type { CtaStats, PronounStats } from "@/lib/api";
import { VIDEO_TABS, resolveVideoTab, videoTabHref } from "../../videoTabs";
import { TabPicker } from "../../TabPicker";
import { isChannelHidden, visibleChannels } from "@/lib/kioskChannels";
import { categoryDe } from "@/lib/kioskCategories";
import { trendsHref } from "../../overviewTabs";
import { CommentSignalsPanel } from "../../CommentSignalsPanel";

export const dynamic = "force-dynamic";

const SENT_DE: Record<string, string> = {
  "very positive": "sehr positiv",
  positive: "positiv",
  mixed: "gemischt",
  negative: "negativ",
  "very negative": "sehr negativ",
};

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

// "claude-haiku-5-5" -> "Haiku 5.5", "deepseek/deepseek-v4.1-flash" -> "DeepSeek".
function modelLabel(model: string | null | undefined): string {
  if (!model) return "KI";
  const m = /claude-(haiku|sonnet|opus)-(\d+)-(\d+)/.exec(model);
  if (m) return `${m[1]![0]!.toUpperCase()}${m[1]!.slice(1)} ${m[2]}.${m[3]}`;
  if (model.includes("deepseek")) return "DeepSeek";
  return model;
}

function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

// LLM contradictions come as a single string like "Video: <claim>. Kommentar:
// <pushback>". Split it into the two sides so it can render as a diff; fall back
// to a plain quote when the shape doesn't match.
function splitContradiction(s: string): { video: string; community: string } | null {
  const m = s.match(/^\s*(?:Video|Aussage)\s*:?\s*(.+?)\s+(?:Kommentar(?:e)?|Feedback[^:]*|Community)\s*:\s*(.+)$/is);
  if (!m) return null;
  return { video: m[1]!.trim().replace(/[.;,\s]+$/, ""), community: m[2]!.trim() };
}

// A figure tile that opens the tab holding its detail; on that tab it stays plain.
function TabTile({ id, tab, to, v, l }: { id: string; tab: string; to: string; v: string; l: string }) {
  const body = (
    <>
      <div className="v">{v}</div>
      <div className="l">{l}</div>
    </>
  );
  return tab === to ? (
    <div className="k-tile">{body}</div>
  ) : (
    <Link className="k-tile k-tile-link" href={videoTabHref(id, to)}>{body}</Link>
  );
}

// Products: video-confirmed and cross-confirmed first, then comment-only mentions.
const PROD_RANK: Record<string, number> = { both: 0, video: 1, comments: 2 };

// Channel-wide register label → plain German.
const REGISTER_DE: Record<string, string> = {
  "very-informal-du": "sehr locker · durchgängig „du“",
  "informal-du": "locker · „du“",
  mixed: "gemischt · „du“ und „Sie“",
  "formal-sie": "förmlich · „Sie“",
};

// Anrede-Profil: who the speaker talks as (ich/wir) and how they address the
// audience (du/ihr vs. förmliches Sie), as share-of-total bars. Used both for the
// single video (va.pronouns) and the channel aggregate (pronounProfile).
function AnredeProfil({
  pronouns,
  scope,
  registerLabel,
}: {
  pronouns: PronounStats;
  scope: string;
  registerLabel?: string;
}) {
  const rows = [
    { label: "ich (Sprecher:in)", value: pronouns.ich },
    { label: "du (direkte Ansprache)", value: pronouns.du },
    { label: "wir (Team / inklusiv)", value: pronouns.wir },
    { label: "ihr · euch (Publikum)", value: pronouns.ihrPlural },
    { label: "Sie (förmlich)", value: pronouns.siePolite },
  ].filter((r) => r.value > 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = pronouns.total || 1;
  const note =
    registerLabel ??
    (pronouns.duToSieRatio == null
      ? "Durchgängig „du“, keine förmliche Anrede erkannt."
      : pronouns.duToSieRatio >= 3
        ? "Überwiegend „du“."
        : pronouns.duToSieRatio <= 0.34
          ? "Überwiegend „Sie“."
          : "Gemischte Anrede („du“ und „Sie“).");
  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Anrede-Profil</span>
        <span className="k-card-note" style={{ margin: 0 }}>{scope}</span>
      </div>
      {rows.length === 0 ? (
        <p className="k-empty">Keine Anrede-Pronomen erkannt.</p>
      ) : (
        <>
          <div className="k-titlelist">
            {rows.map((r, i) => (
              <div className="k-titlerow" key={i}>
                <span className="k-titlerow-t" style={{ flex: 1 }}>{r.label}</span>
                <span className="k-bar-track" style={{ flex: "0 0 160px", maxWidth: 160 }}>
                  <span className="k-bar-fill" style={{ width: `${(r.value / max) * 100}%` }} />
                </span>
                <span className="k-titlerow-m">{fmtPct((r.value / total) * 100)}</span>
              </div>
            ))}
          </div>
          <p className="k-card-note" style={{ margin: "12px 0 0" }}>{note}</p>
        </>
      )}
    </section>
  );
}

// Display order for CTAs, with the audience-facing ones (Abo/Like/Glocke/Teilen/Link)
// leading, as the user reads them.
const CTA_LABELS: Array<{ key: keyof CtaStats; label: string }> = [
  { key: "subscribe", label: "Abo" },
  { key: "like", label: "Like" },
  { key: "bell", label: "Glocke" },
  { key: "share", label: "Teilen" },
  { key: "link", label: "Link" },
  { key: "comment", label: "Kommentar" },
];

// CTAs / Handlungsaufrufe: how often the video asks viewers to subscribe, like,
// hit the bell, share, etc. Used for the single video (va.ctas) and channel-wide.
function CtaProfil({ ctas, scope, perVideo }: { ctas: CtaStats; scope: string; perVideo?: number }) {
  const rows = CTA_LABELS.map(({ key, label }) => ({ label, value: ctas[key] })).filter((r) => r.value > 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Handlungsaufrufe (CTAs)</span>
        <span className="k-card-note" style={{ margin: 0 }}>{scope}</span>
      </div>
      {rows.length === 0 ? (
        <p className="k-empty">Keine Abo-/Like-/Glocken-Aufrufe erkannt.</p>
      ) : (
        <div className="k-titlelist">
          {rows.map((r, i) => (
            <div className="k-titlerow" key={i}>
              <span className="k-titlerow-t" style={{ flex: 1 }}>{r.label}</span>
              <span className="k-bar-track" style={{ flex: "0 0 160px", maxWidth: 160 }}>
                <span className="k-bar-fill" style={{ width: `${(r.value / max) * 100}%` }} />
              </span>
              <span className="k-titlerow-m">{fmtNum(r.value)}×</span>
            </div>
          ))}
        </div>
      )}
      <p className="k-card-note" style={{ margin: "12px 0 0" }}>
        {perVideo != null
          ? `Ø ${fmtRate(perVideo)} Aufrufe pro Video · ${fmtNum(ctas.total)} insgesamt erkannt`
          : `${fmtNum(ctas.total)} Aufrufe im Transkript erkannt`}
      </p>
    </section>
  );
}

export default async function KioskVideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const tab = resolveVideoTab((await searchParams).tab);
  const [data, commentsAnalysis, llmAnalysis, videoAnalysis, heatmapResp, storyboardResp, musicResp] =
    await Promise.all([
      api.video(id),
      safe(api.videoCommentsAnalysis(id)),
      safe(api.videoLlmAnalysis(id)),
      safe(api.videoAnalysis(id)),
      safe(api.videoHeatmap(id)),
      safe(api.videoStoryboard(id)),
      safe(api.videoMusic(id)),
    ]);
  if (!("video" in data) || !data.video) notFound();
  const { video, titles, thumbnails, variants, stats } = data;
  // A video of a channel hidden from the kiosk is a 404 here too, or the channel
  // would still be named on every one of its video pages.
  if (await isChannelHidden(video.channelId)) notFound();
  // The channel's name for the line under the title; the list is the request-cached
  // one the kiosk layout already loaded.
  const channel = (await safe(visibleChannels()))?.find((c) => c.id === video.channelId) ?? null;

  // The channel-wide language profile ("gesamt") gives context to this video's
  // own numbers; only needed on the Sprache tab, and degrades gracefully.
  const channelAnalysisResp = tab === "sprache" ? await safe(api.channelAnalysis(video.channelId)) : null;
  const chProfile = channelAnalysisResp?.status === "ok" ? channelAnalysisResp.data : null;
  // Per-comment labels rolled up for this video; only the Community tab shows them.
  const signalsResp = tab === "community" ? await safe(api.videoCommentSignals(id)) : null;
  const signals = signalsResp?.status === "ok" ? signalsResp : null;

  const canonical = titles.find((t) => t.isCanonical) ?? titles[0];
  const latest = stats[0];
  const thumbsById = new Map(thumbnails.map((t) => [t.id, t]));
  const titlesById = new Map(titles.map((t) => [t.id, t]));

  // Series are newest-first; reverse for chronological charts.
  const chrono = [...stats].reverse();
  const viewSeries = chrono.map((s) => Number(s.views ?? 0)).filter((n) => n > 0);

  // Likes/comments ride along the same observations — summarise their growth over
  // the tracked window beside the views figure.
  const growth = (pick: (s: (typeof chrono)[number]) => number | null) => {
    const series = chrono.map((s) => Number(pick(s) ?? 0)).filter((n) => n > 0);
    if (series.length === 0) return null;
    const first = series[0]!;
    const last = series[series.length - 1]!;
    return { first, last, gained: last - first };
  };
  const viewsGrowth = growth((s) => s.views);
  const likesGrowth = growth((s) => s.likes);
  const commentsGrowth = growth((s) => s.comments);

  // Timeline points keep their timestamps so markers can be placed by time.
  const tlPoints = chrono
    .map((s) => ({
      t: Date.parse(s.observedAt),
      v: Number(s.views ?? 0),
      likes: s.likes != null ? Number(s.likes) : null,
      comments: s.comments != null ? Number(s.comments) : null,
    }))
    .filter((p) => p.v > 0 && Number.isFinite(p.t));

  const ca = commentsAnalysis?.status === "ok" ? commentsAnalysis.data : null;
  const llm = llmAnalysis?.status === "ok" ? llmAnalysis.data : null;
  const llmModelLabel = llmAnalysis?.status === "ok" ? modelLabel(llmAnalysis.model) : "KI";
  const monetization = llm
    ? [...llm.description.sponsors, ...llm.description.affiliateOrDiscountCodes]
    : [];
  const va = videoAnalysis?.status === "ok" ? videoAnalysis.data : null;
  const heatmap = heatmapResp?.status === "ok" ? heatmapResp : null;
  const storyboard = storyboardResp?.status === "ok" ? storyboardResp : null;
  const music = musicResp?.status === "ok" && musicResp.tracks.length > 0 ? musicResp : null;

  // Sponsorship: prefer the LLM-extracted sponsor names (the "by who"); fall back
  // to transcript sponsor mentions for a plain yes when no name could be parsed.
  const sponsorNames = llm?.description.sponsors ?? [];
  const sponsorMentions = va?.sponsorMentionCount ?? 0;
  // Without any analysis we can't say either way — distinguish "not analysed" from
  // an analysed "no sponsor" so the tile doesn't claim a false negative.
  const hasSponsorData = llm != null || va != null;
  const isSponsored = sponsorNames.length > 0 || sponsorMentions > 0;
  // every name, not "Nuki +1" with the rest in a hover title the touchscreen never shows
  const sponsorBy =
    sponsorNames.length > 0
      ? sponsorNames.join(", ")
      : null;

  // Like-Quote: likes per view, the engagement signal that's comparable across videos.
  const viewsNum = Number(latest?.views ?? 0);
  const likeRate =
    viewsNum > 0 && latest?.likes != null ? (Number(latest.likes) / viewsNum) * 100 : null;
  const productCount = llm?.products.length ?? 0;

  // Comment intent signals (per 100 comments), strongest first.
  const intentLabels: Record<string, string> = {
    contentRequest: "Content-Wünsche",
    productInquiry: "Produkt-/Modellfragen",
    purchaseIntent: "Kaufabsicht",
    howToQuestion: "How-to-Fragen",
    comparison: "Vergleiche",
    praise: "Lob",
    gratitude: "Dank",
    disappointment: "Kritik / Enttäuschung",
    correction: "Korrekturen",
    affiliation: "Eigene Erfahrung",
  };
  const intentRates = (ca?.intentRates ?? {}) as Record<string, number>;
  const intentRows = ca
    ? Object.entries(intentLabels)
        .map(([k, label]) => ({ label, value: Math.round(intentRates[k] ?? 0) }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
    : [];
  const maxIntent = Math.max(1, ...intentRows.map((r) => r.value));
  const variantTotal = variants.reduce((a, v) => a + v.observationN, 0) || 1;

  // A/B discovery markers: group titles, thumbnails and variants by the day they
  // were first seen, so a title+thumbnail rolled out together reads as one event.
  const thumbUrlOf = (tid: number): string | null => {
    const th = thumbsById.get(tid);
    return th ? thumbHref(th.storagePath) : null;
  };
  const defaultThumb = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
  type Group = {
    t: number;
    titles: string[];
    thumbUrls: string[];
    thumbCount: number;
    variants: TLItem[];
  };
  const groups = new Map<string, Group>();
  const groupFor = (firstSeenAt: string): Group => {
    const day = firstSeenAt.slice(0, 10);
    let g = groups.get(day);
    if (!g) {
      g = { t: Date.parse(firstSeenAt), titles: [], thumbUrls: [], thumbCount: 0, variants: [] };
      groups.set(day, g);
    }
    return g;
  };
  for (const t of titles) groupFor(t.firstSeenAt).titles.push(t.title);
  for (const th of thumbnails) {
    const g = groupFor(th.firstSeenAt);
    g.thumbCount += 1;
    const u = thumbHref(th.storagePath);
    if (u) g.thumbUrls.push(u);
  }
  for (const v of variants) {
    groupFor(v.firstSeenAt).variants.push({
      title: titlesById.get(v.titleId)?.title ?? "(unbekannt)",
      thumbUrl: thumbUrlOf(v.thumbnailId),
      meta: `${fmtPct((v.observationN / variantTotal) * 100)} Ausspielung · ${fmtNum(v.observationN)}× · Slot ${v.customSlot ?? "–"}`,
    });
  }
  // Only worth marking when something actually changed (>1 event or real A/B tests).
  const showMarkers = groups.size > 1 || variants.length > 0;
  const tlMarkers: TLMarker[] = !showMarkers
    ? []
    : [...groups.values()]
        .sort((a, b) => a.t - b.t)
        .map((g) => {
          const parts: string[] = [];
          if (g.titles.length) parts.push(`${g.titles.length} neuer Titel`);
          if (g.thumbCount) parts.push(`${g.thumbCount} neues Thumbnail`);
          if (g.variants.length) parts.push(`${g.variants.length} A/B-Variante${g.variants.length > 1 ? "n" : ""}`);
          // Distinct previews to stack in the flag: the day's new thumbnails plus
          // any variant thumbnails, deduped, so a multi-variant rollout shows a deck.
          const previews: string[] = [];
          for (const u of [...g.thumbUrls, ...g.variants.map((v) => v.thumbUrl)]) {
            if (u && !previews.includes(u)) previews.push(u);
          }
          // Popover rows: the A/B variants if present, else the new titles (paired
          // with a preview) or bare new thumbnails.
          let items: TLItem[];
          if (g.variants.length) {
            items = g.variants;
          } else if (g.titles.length) {
            items = g.titles.map((t, i) => ({ thumbUrl: previews[i] ?? previews[0] ?? defaultThumb, title: t, meta: "neuer Titel" }));
          } else {
            items = previews.map((u) => ({ thumbUrl: u, title: "Neues Thumbnail" }));
          }
          const count = g.variants.length || Math.max(g.titles.length, previews.length, 1);
          return {
            t: g.t,
            dateLabel: new Date(g.t).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }),
            thumbUrl: previews[0] ?? defaultThumb,
            thumbUrls: previews,
            count,
            kindLabel: parts.join(" · ") || "Erfasst",
            items,
          };
        });

  // Products ranked so cross-confirmed / video-confirmed lead, comment-only trail.
  const products = llm
    ? [...llm.products].sort((a, b) => (PROD_RANK[a.source] ?? 3) - (PROD_RANK[b.source] ?? 3))
    : [];
  const shownProducts = products.slice(0, 18);

  const facts = llm
    ? [
        llm.videoTone && { l: "Tonfall", v: llm.videoTone },
        llm.targetAudience && { l: "Zielgruppe", v: llm.targetAudience },
        { l: "Kommentar-Stimmung", v: SENT_DE[llm.comments.overallSentiment] ?? llm.comments.overallSentiment },
      ].filter(Boolean as unknown as (x: unknown) => x is { l: string; v: string })
    : [];

  // Section visibility — only draw a chapter divider when content follows.
  const hasOverview = !!llm && (llm.keyTakeaways.length > 0 || llm.notableClaims.length > 0 || products.length > 0);
  const hasCommunity =
    !!ca ||
    (!!llm &&
      (llm.comments.praise.length > 0 ||
        llm.comments.criticism.length > 0 ||
        llm.comments.standoutComments.length > 0 ||
        llm.comments.commonQuestions.length > 0 ||
        llm.comments.videoRequests.length > 0 ||
        llm.comments.themes.length > 0 ||
        llm.crossSource.unansweredQuestions.length > 0 ||
        llm.crossSource.contradictions.length > 0 ||
        monetization.length > 0 ||
        llm.description.callsToAction.length > 0));

  return (
    <div className="k-page" data-kpage="video" data-tab={tab} data-channel={video.channelId}>
      <div className="k-hero">
        <h1>{canonical?.title ?? video.id}</h1>
        <p>
          <Link href={`/kiosk/c/${video.channelId}`}>{channel?.title ?? channel?.handle ?? "Kanal"}</Link> ·{" "}
          {fmtShort(latest?.views ?? null)} Aufrufe · {fmtDuration(video.durationS)} ·{" "}
          veröffentlicht am {fmtDateTime(video.publishedAt)}
        </p>
      </div>

      <div className="k-vid-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="k-vid-hero-img" src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="k-tiles k-vid-tiles">
            <div className="k-tile"><div className="v">{fmtShort(latest?.views ?? null)}</div><div className="l">Aufrufe</div></div>
            {latest?.likes != null && <div className="k-tile"><div className="v">{fmtShort(latest.likes)}</div><div className="l">Likes</div></div>}
            {latest?.comments != null && <TabTile id={video.id} tab={tab} to="community" v={fmtShort(latest.comments)} l="Kommentare" />}
            {likeRate != null && <div className="k-tile"><div className="v">{fmtPct(likeRate)}</div><div className="l">Like-Quote</div></div>}
            <div className="k-tile"><div className="v">{fmtDuration(video.durationS)}</div><div className="l">{video.isShort ? "Short" : "Dauer"}</div></div>
            {hasSponsorData && (
            <div className="k-tile">
              <div
                className={`v${isSponsored && sponsorBy ? " k-tile-text" : ""}`}
                style={isSponsored ? { color: "var(--warn)" } : undefined}
              >
                {isSponsored ? (sponsorBy ?? "Ja") : "Nein"}
              </div>
              <div className="l">{isSponsored && sponsorBy ? "Gesponsert von" : "Gesponsert"}</div>
            </div>
            )}
            {productCount > 0 && <TabTile id={video.id} tab={tab} to="inhalt" v={fmtNum(productCount)} l="Produkte" />}
            <TabTile id={video.id} tab={tab} to="verlauf" v={fmtNum(variants.length)} l="A/B-Varianten" />
            <TabTile id={video.id} tab={tab} to="verlauf" v={fmtNum(thumbnails.length)} l="Thumbnails" />
            <TabTile id={video.id} tab={tab} to="verlauf" v={fmtNum(titles.length)} l="Titel-Versionen" />
            {video.lastPolledAt && (
              <div className="k-tile"><div className="v k-tile-text">{fmtAgo(video.lastPolledAt)}</div><div className="l">zuletzt gemessen</div></div>
            )}
          </div>
        </div>
      </div>

      {/* Lead: the KI summary as a single prominent block with at-a-glance facts. */}
      {tab === "ueberblick" && llm?.summary && (
        <section className="k-card">
          <div className="k-card-h">
            <span>KI-Überblick</span>
            <span className="k-card-note" style={{ margin: 0 }}>{llmModelLabel}</span>
          </div>
          <p className="k-lead">{llm.summary}</p>
          {facts.length > 0 && (
            <div className="k-facts">
              {facts.map((f, i) => (
                <div className="k-fact" key={i}>
                  <span className="k-fact-l">{f.l}</span>
                  <span className="k-fact-v">{f.v}</span>
                </div>
              ))}
            </div>
          )}
          {llm.topics.length > 0 && (
            <div className="k-chips" style={{ marginTop: 18 }}>
              {llm.topics.slice(0, 14).map((t, i) => <span key={i} className="k-chip">{t}</span>)}
            </div>
          )}
        </section>
      )}

      {tab === "ueberblick" && (viewSeries.length > 2 ? (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe über Zeit</span></div>
          <ViewTimeline points={tlPoints} markers={tlMarkers} height={200} />
          <div className="k-facts" style={{ marginTop: 14 }}>
            {([
              { l: "Aufrufe", g: viewsGrowth },
              { l: "Likes", g: likesGrowth },
              { l: "Kommentare", g: commentsGrowth },
            ] as const).map(
              ({ l, g }) =>
                g && (
                  <div className="k-fact" key={l}>
                    <span className="k-fact-l">{l}</span>
                    <span className="k-fact-v">
                      {fmtNum(g.first)} → {fmtNum(g.last)}
                      {g.gained > 0 ? <span style={{ color: "var(--good)" }}> +{fmtShort(g.gained)}</span> : ""}
                    </span>
                  </div>
                ),
            )}
          </div>
          <p className="k-card-note" style={{ margin: "10px 0 0" }}>
            {fmtNum(viewSeries.length)} Messpunkte im Messzeitraum
            {tlMarkers.length > 0 ? " · Marker = neue Titel/Thumbnails (tippen für Varianten)" : ""}
          </p>
        </section>
      ) : (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe über Zeit</span></div>
          <p className="k-empty">Noch zu wenige Messpunkte, dieses Video wird gerade erst verfolgt.</p>
        </section>
      ))}

      {tab === "verlauf" && variants.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>A/B-Tests: Titel &amp; Thumbnails</span>
            <span className="k-card-note" style={{ margin: 0 }}>{variants.length} Varianten</span>
          </div>
          <p className="k-card-note">
            YouTube zeigt verschiedene Titel-/Thumbnail-Bündel und verschiebt die Anteile danach, wie das Publikum klickt und schaut. Der Balken zeigt, wie oft die Datenkrake jede Variante
            gesehen hat.
          </p>
          <div className="k-variants">
            {variants
              .slice()
              .sort((a, b) => b.observationN - a.observationN)
              .map((vv) => {
                const t = titlesById.get(vv.titleId);
                const th = thumbsById.get(vv.thumbnailId);
                const share = (vv.observationN / variantTotal) * 100;
                return (
                  <div className="k-variant" key={vv.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={th ? thumbHref(th.storagePath) : `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" />
                    <div className="k-variant-title">{t?.title ?? "(unbekannt)"}</div>
                    <div className="k-bar-track"><span className="k-bar-fill" style={{ width: `${share}%` }} /></div>
                    <div className="k-variant-meta">
                      {fmtPct(share)} Ausspielung · {fmtNum(vv.observationN)}× gesehen · Slot {vv.customSlot ?? "–"}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* ───────── Worum es geht ───────── */}
      {tab === "inhalt" &&
        (hasOverview || (heatmap && heatmap.markers.length > 1) || storyboard || music) && (
          <div className="k-section-h">Worum es geht</div>
        )}

      {tab === "inhalt" && music && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Musik im Video</span>
            <span className="k-card-note" style={{ margin: 0 }}>
              {music.tracks.length} {music.tracks.length === 1 ? "Song" : "Songs"}
            </span>
          </div>
          <Music tracks={music.tracks} />
        </section>
      )}

      {tab === "inhalt" && heatmap && heatmap.markers.length > 1 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Meist wiederholte &amp; vorgesprungene Stellen</span>
            <span className="k-card-note" style={{ margin: 0 }}>YouTube „Most replayed“</span>
          </div>
          <p className="k-card-note">
            Wohin die Zuschauer:innen zurückspulen: je höher die Kurve, desto öfter wurde diese Stelle erneut
            angesehen. Eine direkte Spur dessen, was beim Publikum hängenbleibt.
          </p>
          <Heatmap markers={heatmap.markers} durationMs={heatmap.durationMs} adSegments={heatmap.adSegments} />
        </section>
      )}

      {tab === "inhalt" && llm && (llm.keyTakeaways.length > 0 || llm.notableClaims.length > 0) && (
        <div className="k-grid-2">
          {llm.keyTakeaways.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Kernaussagen</span></div>
              <div className="k-ranklist">
                {llm.keyTakeaways.slice(0, 8).map((t, i) => (
                  <div className="k-rankrow" key={i}>
                    <span className="k-ranknum">{String(i + 1).padStart(2, "0")}</span>
                    <span className="k-ranktext">{t}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          {llm.notableClaims.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Bemerkenswerte Aussagen</span></div>
              <div className="k-quotes">
                {llm.notableClaims.slice(0, 6).map((t, i) => (
                  <div className="k-quote" key={i}>{t}</div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "inhalt" && products.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Produkte &amp; Marken</span>
            <span className="k-card-note" style={{ margin: 0 }}>{products.length} erkannt</span>
          </div>
          <div className="k-prodgrid">
            {shownProducts.map((p, i) => {
              // the brand says more over time than a model name like "Opener"
              const term = p.brand || p.name;
              return (
                <Link className="k-prod" key={i} href={trendsHref(term)}>
                  <div className="k-prod-name">{p.name}</div>
                  <div className="k-prod-tags">
                    {p.brand && <span className="k-prod-tag">{p.brand}</span>}
                    {categoryDe(p.category) && <span className="k-prod-tag">{categoryDe(p.category)}</span>}
                    {p.source === "comments" && <span className="k-prod-tag src">aus Kommentaren</span>}
                    {p.source === "both" && <span className="k-prod-tag src">Video + Kommentare</span>}
                  </div>
                  {p.context && <div className="k-prod-ctx">{p.context}</div>}
                  <span className="k-prod-go">{term} im Verlauf →</span>
                </Link>
              );
            })}
          </div>
          {products.length > shownProducts.length && (
            <p className="k-card-note" style={{ margin: "14px 0 0" }}>
              + {products.length - shownProducts.length} weitere genannt
            </p>
          )}
        </section>
      )}

      {/* last on the tab: hundreds of frames, which would push the key points and
          products screens down */}
      {tab === "inhalt" && storyboard && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Vorschaubilder</span>
            <span className="k-card-note" style={{ margin: 0 }}>Storyboard · {storyboard.totalFrames} Bilder</span>
          </div>
          <Storyboard data={storyboard} />
        </section>
      )}

      {tab === "community" && signals && <CommentSignalsPanel resp={signals} />}

      {/* ───────── Resonanz in der Community ───────── */}
      {tab === "community" && hasCommunity && <div className="k-section-h">Resonanz in der Community</div>}

      {tab === "community" && ca && (
        <div className="k-grid-2">
          <section className="k-card">
            <div className="k-card-h"><span>Kommentar-Stimmung</span></div>
            <div className="k-tiles" style={{ marginBottom: 16 }}>
              <div className="k-tile"><div className="v">{fmtShort(ca.commentCount)}</div><div className="l">Kommentare</div></div>
              <div className="k-tile"><div className="v">{fmtShort(ca.uniqueAuthors)}</div><div className="l">Personen</div></div>
              <div className="k-tile"><div className="v">{fmtPct(ca.questionRate)}</div><div className="l">Fragen</div></div>
              <div className="k-tile"><div className="v">{fmtShort(ca.totalLikes)}</div><div className="l">Likes</div></div>
            </div>
            <SentimentBar
              positivePct={(ca.positiveCount / Math.max(1, ca.commentCount)) * 100}
              neutralPct={(ca.neutralCount / Math.max(1, ca.commentCount)) * 100}
              negativePct={(ca.negativeCount / Math.max(1, ca.commentCount)) * 100}
            />
            {ca.topEntities.length > 0 && (
              <div className="k-chips" style={{ marginTop: 16 }}>
                {ca.topEntities.slice(0, 16).map((e, i) => <span key={i} className="k-chip">{e.word}</span>)}
              </div>
            )}
          </section>

          <section className="k-card">
            <div className="k-card-h"><span>Top-Kommentare</span></div>
            <div className="k-comments">
              {ca.topByLikes.slice(0, 6).map((cm) => (
                <div className="k-comment" key={cm.id}>
                  <div className="k-comment-top">
                    <span className="k-comment-author">{cm.author ?? "(anonym)"}</span>
                    <span className="k-comment-likes">{fmtShort(cm.likes)} ♥</span>
                  </div>
                  <div className="k-comment-text">{cm.text}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "community" && llm && (llm.comments.praise.length > 0 || llm.comments.criticism.length > 0) && (
        <div className="k-grid-2">
          {llm.comments.praise.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Lob</span></div>
              <div className="k-pclist">
                {llm.comments.praise.slice(0, 7).map((t, i) => <div className="k-pc good" key={i}>{t}</div>)}
              </div>
            </section>
          )}
          {llm.comments.criticism.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Kritik</span></div>
              <div className="k-pclist">
                {llm.comments.criticism.slice(0, 7).map((t, i) => <div className="k-pc bad" key={i}>{t}</div>)}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "community" && llm && llm.comments.standoutComments.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Bemerkenswerte Kommentare</span></div>
          <div className="k-quotes">
            {llm.comments.standoutComments.slice(0, 5).map((s, i) => (
              <div className="k-quote accent" key={i}>{s.replace(/^['"]|['"]$/g, "")}</div>
            ))}
          </div>
        </section>
      )}

      {tab === "community" && llm && (llm.comments.commonQuestions.length > 0 || llm.crossSource.unansweredQuestions.length > 0) && (
        <div className="k-grid-2">
          {llm.comments.commonQuestions.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Häufige Fragen</span></div>
              <div className="k-titlelist">
                {llm.comments.commonQuestions.slice(0, 7).map((q, i) => (
                  <div className="k-titlerow" key={i}><span className="k-titlerow-t">{q}</span></div>
                ))}
              </div>
            </section>
          )}
          {llm.crossSource.unansweredQuestions.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Offene Fragen</span></div>
              <div className="k-titlelist">
                {llm.crossSource.unansweredQuestions.slice(0, 7).map((t, i) => (
                  <div className="k-titlerow" key={i}><span className="k-titlerow-t">{t}</span></div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "community" && llm && (llm.comments.videoRequests.length > 0 || llm.comments.themes.length > 0) && (
        <div className="k-grid-2">
          {llm.comments.videoRequests.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Video-Wünsche</span></div>
              <div className="k-titlelist">
                {llm.comments.videoRequests.slice(0, 8).map((t, i) => (
                  <div className="k-titlerow" key={i}><span className="k-titlerow-t">{t}</span></div>
                ))}
              </div>
            </section>
          )}
          {llm.comments.themes.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Diskussionsthemen</span></div>
              <div className="k-chips">
                {llm.comments.themes.slice(0, 16).map((t, i) => <span key={i} className="k-chip">{t}</span>)}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "community" && llm && llm.crossSource.contradictions.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Video gegen Community</span></div>
          <p className="k-card-note">Wo Kommentare den Aussagen im Video widersprechen oder sie einordnen.</p>
          <div className="k-diff">
            {llm.crossSource.contradictions.slice(0, 6).map((c, i) => {
              const split = splitContradiction(c);
              return split ? (
                <div className="k-diff-row" key={i}>
                  <div className="k-diff-side video">
                    <span className="k-diff-tag">Im Video</span>
                    {split.video}
                  </div>
                  <div className="k-diff-side comm">
                    <span className="k-diff-tag">Aus den Kommentaren</span>
                    {split.community}
                  </div>
                </div>
              ) : (
                <div className="k-quote accent" key={i}>{c}</div>
              );
            })}
          </div>
        </section>
      )}

      {tab === "community" && intentRows.length > 0 && (
        <section className="k-card">
          <div className="k-card-h">
            <span>Was das Publikum will</span>
            <span className="k-card-note" style={{ margin: 0 }}>pro 100 Kommentare</span>
          </div>
          <div className="k-titlelist">
            {intentRows.map((r, i) => (
              <div className="k-titlerow" key={i}>
                <span className="k-titlerow-t" style={{ flex: 1 }}>{r.label}</span>
                <span className="k-bar-track" style={{ flex: "0 0 160px", maxWidth: 160 }}>
                  <span className="k-bar-fill" style={{ width: `${(r.value / maxIntent) * 100}%` }} />
                </span>
                <span className="k-titlerow-m">{r.value}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "community" && llm && (monetization.length > 0 || llm.description.callsToAction.length > 0) && (
        <section className="k-card">
          <div className="k-card-h"><span>Monetarisierung &amp; Aufrufe</span></div>
          <div className="k-chips">
            {monetization.slice(0, 12).map((m, i) => <span key={`m${i}`} className="k-chip">{m}</span>)}
            {llm.description.callsToAction.slice(0, 8).map((m, i) => <span key={`c${i}`} className="k-chip">{m}</span>)}
          </div>
        </section>
      )}

      {/* ───────── Sprache & Vortrag ───────── */}
      {tab === "sprache" && (
        <>
          <div className="k-section-h">Sprache &amp; Vortrag</div>
          {va ? (
          <section className="k-card">
            <div className="k-card-h"><span>Transkript-Analyse</span></div>
            <div className="k-tiles" style={{ marginBottom: va.catchphrases.length > 0 || va.topFillers.length > 0 ? 16 : 0 }}>
              {va.wordsPerMinute != null && (
                <div className="k-tile"><div className="v">{Math.round(va.wordsPerMinute)}</div><div className="l">Wörter/Min.</div></div>
              )}
              {va.fleschGerman != null && (
                <div className="k-tile"><div className="v">{Math.round(va.fleschGerman)}</div><div className="l">Lesbarkeit (Flesch)</div></div>
              )}
              <div className="k-tile"><div className="v">{Math.round(va.fillerRate)}</div><div className="l">Füllwörter/1000</div></div>
              <div className="k-tile"><div className="v">{Math.round(va.mtld)}</div><div className="l">Wortvielfalt (MTLD)</div></div>
              <div className="k-tile"><div className="v">{fmtDec(va.sentiment.normalizedScore, 2)}</div><div className="l">Stimmung (−1…1)</div></div>
              <div className="k-tile"><div className="v">{fmtPct(va.lexicalDensity * 100)}</div><div className="l">Inhaltswörter</div></div>
              {va.sponsorMentionCount > 0 && (
                <div className="k-tile"><div className="v">{va.sponsorMentionCount}</div><div className="l">Sponsor-Hinweise</div></div>
              )}
              {va.pricesSpoken > 0 && (
                <div className="k-tile"><div className="v">{va.pricesSpoken}</div><div className="l">Preise genannt</div></div>
              )}
            </div>
            {va.catchphrases.length > 0 && (
              <>
                <div className="k-sub-h">Wiederkehrende Phrasen</div>
                <div className="k-chips">
                  {va.catchphrases.slice(0, 14).map((c, i) => <span key={i} className="k-chip">{c.phrase}</span>)}
                </div>
              </>
            )}
            {va.topFillers.length > 0 && (
              <>
                <div className="k-sub-h">Häufigste Füllwörter</div>
                <div className="k-chips">
                  {va.topFillers.slice(0, 12).map((f, i) => <span key={i} className="k-chip">{f.phrase} · {fmtNum(f.n)}</span>)}
                </div>
              </>
            )}
          </section>
          ) : (
            <p className="k-empty">Für dieses Video liegt noch keine Transkript-Analyse vor.</p>
          )}

          {va && (
            <div className="k-grid-2">
              <AnredeProfil pronouns={va.pronouns} scope="dieses Video" />
              <CtaProfil ctas={va.ctas} scope="dieses Video" />
            </div>
          )}

          {chProfile && (
            <>
              <div className="k-section-h">Kanal-Sprachprofil (gesamt)</div>
              <p className="k-card-note" style={{ margin: "0 4px 4px" }}>
                Alle erfassten Videos dieses Kanals zusammen, zum Vergleich mit diesem Video.
              </p>
              <div className="k-grid-2">
                <AnredeProfil
                  pronouns={chProfile.pronounProfile}
                  scope="Kanal gesamt"
                  registerLabel={REGISTER_DE[chProfile.registerLabel] ?? chProfile.registerLabel}
                />
                <CtaProfil ctas={chProfile.ctaProfile} scope="Kanal gesamt" perVideo={chProfile.ctaPerVideo} />
              </div>
            </>
          )}
        </>
      )}

      {/* ───────── Verlauf ───────── */}
      {tab === "verlauf" && titles.length > 1 && (
        <>
          <section className="k-card">
            <div className="k-card-h"><span>Titel-Verlauf</span></div>
            <div className="k-titlelist">
              {titles.map((t) => (
                <div className="k-titlerow" key={t.id}>
                  <span className="k-titlerow-t">{t.isCanonical ? "★ " : ""}{t.title}</span>
                  <span className="k-titlerow-m">{fmtAgo(t.firstSeenAt)} · {fmtNum(t.observationN)}×</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <TabPicker tabs={VIDEO_TABS} active={tab} href={(k) => videoTabHref(id, k)} />
    </div>
  );
}
