import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtAgo, fmtRate, fmtPct, NBSP } from "@/lib/fmt";
import { PublishHeatmap } from "@/components/PublishHeatmap";
import { NetworkGraph } from "@/app/netzwerk/NetworkGraph";
import { BarsV, SentimentBar, HBars } from "@/components/KioskCharts";
import {
  BigStat,
  StatGrid,
  Scatter,
  ParetoBars,
  CrossChannelBars,
  CompareBars,
  ActivityGrid,
} from "@/components/KioskStats";
import type { EngagementTimingCell } from "@/lib/api";
import Link from "next/link";
import { kioskChannels } from "@/lib/kioskChannels";
import {
  filterActivity,
  filterCommentStats,
  filterGrowth,
  filterHalfLife,
  filterNetwork,
  filterRhythm,
  filterSponsors,
  filterStats,
  filterVideoChanges,
} from "@/lib/kioskFilters";
import { OVERVIEW_TABS, resolveTab, tabHref, trendsHref } from "./overviewTabs";
import { TabPicker } from "./TabPicker";
import { HalfLifePanel, HalfLifeEmpty } from "./HalfLifePanel";
import { KeywordTrends } from "./KeywordTrends";
import { SponsorsPanel, SponsorsEmpty } from "./SponsorsPanel";
import { SponsorInsights } from "./SponsorInsights";
import { RhythmLeaderboard } from "./RhythmLeaderboard";
import { UploadSuccess } from "./UploadSuccess";
import { VideoChanges } from "./VideoChanges";
import { ChannelGrowth, ChannelGrowthEmpty } from "./ChannelGrowth";
import { TranscriptPanel } from "./TranscriptPanel";
import talkFacts from "./funfacts/vortrag.json";
import { EightMinutes } from "./EightMinutes";
import { LightsCard } from "./LightsCard";
import { categoryDe } from "@/lib/kioskCategories";
import { topShare } from "@/lib/lorenz";

export const dynamic = "force-dynamic";

// Lengths of the log-scaled histogram bins, readable: 30 Sek., 12 Min., 1,4 Std.
function binLabel(s: number): string {
  if (s < 60) return `${Math.round(s)}${NBSP}Sek.`;
  if (s < 3600) return `${Math.round(s / 60)}${NBSP}Min.`;
  return `${fmtRate(s / 3600)}${NBSP}Std.`;
}

type TalkFact = { id: string; de: string; big?: string; highlight?: number; stand?: string; chart: { labels: string[] } };

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export default async function KioskHome({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; kw?: string }>;
}) {
  const sp = await searchParams;
  const tab = resolveTab(sp.tab);
  // terms opened from a chip elsewhere (trendsHref), same limits as typing them in
  const trendTerms = (sp.kw ?? "")
    .split(",")
    .map((t) => t.trim().replace(/\s+/g, " "))
    .filter((t) => t.length >= 2 && t.length <= 40)
    .slice(0, 5);

  // Fetch only what the active tab needs. The channel list is essential and lets
  // the page 500 (which nginx serves stale-good for) if the API is down; the rest
  // degrade gracefully.
  const needNetwork = tab === "ueberblick";
  const needStats = tab === "ueberblick" || tab === "videos" || tab === "kanaele" || tab === "woerter";
  const needComments =
    tab === "ueberblick" ||
    tab === "kanaele" ||
    tab === "community" ||
    tab === "woerter" ||
    tab === "aktivitaet";
  const needLlm = tab === "ueberblick" || tab === "videos";
  const needEngagement = tab === "aktivitaet";
  const needHalfLife = tab === "halbwertszeit";
  const needRecent = tab === "videos";
  const needSponsors = tab === "werbung";
  const needRhythm = tab === "aktivitaet";
  const needUploadSuccess = tab === "aktivitaet";
  const needChanges = tab === "videos";
  const needGrowth = tab === "kanaele";
  // creatorEffect is its own cheap endpoint so the card renders even when the heavy
  // comment-stats is paused (COMMENT_STATS_ENABLED=0) and `comments` comes back null.
  const needCommunityEffect = tab === "community";
  const [
    chanResp,
    net,
    commentsResp,
    statsResp,
    llmTrends,
    engagement,
    halfLifeResp,
    recentResp,
    sponsorsResp,
    sponsorInsightsResp,
    rhythmResp,
    changesResp,
    growthResp,
    uploadSuccessResp,
    communityEffectResp,
  ] = await Promise.all([
    api.channels(),
    needNetwork ? safe(api.network()) : Promise.resolve(null),
    needComments ? safe(api.commentStats()) : Promise.resolve(null),
    needStats ? safe(api.stats()) : Promise.resolve(null),
    needLlm ? safe(api.llmTrends()) : Promise.resolve(null),
    needEngagement ? safe(api.engagementTiming()) : Promise.resolve(null),
    needHalfLife ? safe(api.halfLife()) : Promise.resolve(null),
    needRecent ? safe(api.recentActivity(120)) : Promise.resolve(null),
    needSponsors ? safe(api.sponsors()) : Promise.resolve(null),
    needSponsors ? safe(api.sponsorInsights()) : Promise.resolve(null),
    needRhythm ? safe(api.uploadRhythm()) : Promise.resolve(null),
    needChanges ? safe(api.videoChanges()) : Promise.resolve(null),
    needGrowth ? safe(api.channelGrowth()) : Promise.resolve(null),
    needUploadSuccess ? safe(api.uploadSuccess()) : Promise.resolve(null),
    needCommunityEffect ? safe(api.communityEffect()) : Promise.resolve(null),
  ]);
  const communityEffect = communityEffectResp ?? null;

  // Channels the dashboard has hidden from the kiosk. Everything below is stripped
  // of them before it renders: the aggregates keep their totals (see lib/kioskFilters),
  // but a hidden channel is never named. `hiddenIds` is empty in the normal case and
  // every filter short-circuits on that.
  const { hiddenIds, hiddenTitles } = await kioskChannels();

  // The talk's six headline findings for the top of the overview; a fact that names a
  // channel hidden since the talk is left out, like on the fun-facts page.
  const hiddenLower = [...hiddenTitles].map((t) => t.toLowerCase()).filter((t) => t.length > 2);
  const finds = (talkFacts as TalkFact[])
    .filter((f) => f.highlight && f.big)
    .filter((f) => !hiddenLower.some((h) => `${f.de} ${f.chart.labels.join(" ")}`.toLowerCase().includes(h)))
    .sort((a, b) => a.highlight! - b.highlight!);

  // Newest published videos for the bottom of the Videos tab. The activity feed
  // mixes in post-upload title/thumbnail edits, so keep only genuine uploads.
  const newestVideos = filterActivity(recentResp?.activity, hiddenIds)
    .filter((a) => a.kind === "video")
    .slice(0, 12);
  const llm = llmTrends?.status === "ok" ? llmTrends : null;
  const halfLifeFiltered = filterHalfLife(halfLifeResp, hiddenIds);
  const halfLife = halfLifeFiltered?.status === "ok" ? halfLifeFiltered : null;
  const sponsorsFiltered = filterSponsors(sponsorsResp, hiddenIds, hiddenTitles);
  const sponsors = sponsorsFiltered?.status === "ok" ? sponsorsFiltered : null;
  const sponsorInsights =
    sponsorInsightsResp?.status === "ok" ? sponsorInsightsResp : null;
  const rhythm = filterRhythm(rhythmResp, hiddenIds);
  const uploadSuccess = uploadSuccessResp ?? null;
  const changes = filterVideoChanges(changesResp, hiddenIds);
  const growthFiltered = filterGrowth(growthResp, hiddenIds);
  const growth = growthFiltered?.status === "ok" ? growthFiltered : null;

  // The throw is the "API has no data" signal nginx serves the stale page for, so
  // it must stay on the raw response — hiding every channel is a config choice,
  // not an outage, and renders an empty kiosk instead of a 500.
  const allChannels = chanResp?.channels ?? [];
  if (allChannels.length === 0) throw new Error("kiosk: no channel data");
  const channels = allChannels.filter((c) => !c.hidden);
  const totalSubs = channels.reduce((a, c) => a + Number(c.subscribers ?? 0), 0);
  const topChannels = [...channels]
    .sort((a, b) => Number(b.subscribers ?? 0) - Number(a.subscribers ?? 0))
    .slice(0, 12);
  const maxSub = Math.max(1, ...topChannels.map((c) => Number(c.subscribers ?? 0)));

  const comments = filterCommentStats(commentsResp, hiddenIds);
  const stats = filterStats(statsResp, hiddenIds);
  const netFiltered = filterNetwork(net, hiddenIds);
  const netOk = netFiltered?.status === "ok" ? netFiltered : null;
  const topLiked = comments?.topLikedComments?.slice(0, 8) ?? [];
  const topEmojis = comments?.topEmojis?.slice(0, 16) ?? [];

  const durationBins =
    stats?.durations.histogram.map((b) => ({
      label: binLabel(b.binStart),
      value: b.count,
    })) ?? [];
  const monthly =
    comments?.timing.monthly.slice(-18).map((m) => ({ label: m.month.slice(2), value: m.count })) ?? [];
  const topWords = comments?.topWords?.slice(0, 60) ?? [];
  const byComments =
    comments?.perChannel
      ?.slice()
      .sort((a, b) => b.comments - a.comments)
      .slice(0, 12)
      .map((p) => ({ id: p.channelId, label: p.title ?? p.channelId, value: p.comments })) ?? [];

  // ---- derived headline numbers ----
  const totalVideos = stats?.totals.videos ?? null;
  const totalViews = stats?.totals.totalViews ?? null;
  const watchHours = stats ? stats.totals.totalDurationSeconds / 3600 : null;
  const avgViews = totalViews && totalVideos ? Math.round(totalViews / totalVideos) : null;
  const top1 = stats?.views.pareto.find((p) => p.topPct === 1);
  const likesPer1k = stats ? Math.round(stats.views.medianLikesPerView * 1000) : null;

  // Every channel switched off in den Einstellungen. A deliberate state, not an
  // outage — say so instead of rendering a page of empty charts.
  if (channels.length === 0) {
    return (
      <div className="k-page">
        <section className="k-card">
          <div className="k-card-h"><span>Keine Kanäle freigegeben</span></div>
          <p className="k-empty">
            Für den Kiosk ist aktuell kein Kanal freigegeben. In der Datenkrake unter
            „Kiosk-Kanäle" lässt sich wieder einer sichtbar schalten.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="k-page" data-ov={tab}>
      {tab === "ueberblick" && (
        <>
          <div className="k-hero">
            <h1>Smart-Home auf YouTube</h1>
            <p>
              {channels.length} Kanäle der deutschen Smart-Home-Szene, laufend abgefragt. Oben die Ansichten, links
              die Kanäle, unter „Finde dich selbst“ deine eigenen Kommentare.
            </p>
          </div>

          {/* this screen's DMX light; renders nothing on screens without one */}
          <LightsCard />

          <div className="k-tiles">
            <div className="k-tile">
              <div className="v">{fmtNum(channels.length)}</div>
              <div className="l">Kanäle</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(totalSubs)}</div>
              <div className="l">Abonnenten gesamt</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(totalVideos)}</div>
              <div className="l">erfasste Videos</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(totalViews)}</div>
              <div className="l">Aufrufe gesamt</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(comments?.totals.comments ?? null)}</div>
              <div className="l">Kommentare</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtShort(comments?.totals.uniqueAuthors ?? null)}</div>
              <div className="l">Kommentierende</div>
            </div>
          </div>

          {finds.length > 0 && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Aufgefallen</span>
                <Link href="/kiosk/funfacts" className="k-card-cta">Alle Fun Facts →</Link>
              </div>
              <div className="k-finds">
                {finds.map((f) => (
                  <Link key={f.id} href={`/kiosk/funfacts?id=${f.id}`} className="k-find">
                    <span className="k-find-v">{f.big}</span>
                    <span className="k-find-t">{f.de}</span>
                  </Link>
                ))}
              </div>
              <p className="k-card-note" style={{ margin: "14px 0 0" }}>
                Aus der Auswertung für den Gastspiel-Vortrag, Stand {finds[0]!.stand}. Ein Tipp zeigt das Diagramm dazu.
              </p>
            </section>
          )}

          <section className="k-card">
            <div className="k-card-h"><span>Die Szene in Zahlen</span></div>
            <StatGrid>
              {watchHours != null && (
                <BigStat
                  value={fmtShort(Math.round(watchHours))}
                  label="Stunden Videomaterial"
                  context={`Am Stück abgespielt liefen die erfassten Videos rund ${fmtNum(Math.round(watchHours / 24))} Tage durch.`}
                />
              )}
              {top1 && (
                <BigStat
                  value={fmtPct(top1.shareOfTotal * 100)}
                  label={"aller Aufrufe gehen an 1\u202f% der Videos"}
                  context={`Das sind die ${fmtNum(top1.count)} meistgesehenen${totalVideos ? ` von ${fmtShort(totalVideos)}` : ""}.`}
                  tone="accent"
                />
              )}
              {likesPer1k != null && (
                <BigStat
                  value={fmtNum(likesPer1k)}
                  label="Likes je 1.000 Aufrufe"
                  context="Im Median: so viele drücken auf 1.000 Aufrufe den Daumen."
                />
              )}
              {comments && comments.totals.fromCreator > 0 && (
                <BigStat
                  value={fmtShort(comments.totals.fromCreator)}
                  label="Kommentare von Creatorn"
                  context={`${fmtShort(comments.totals.creatorReplies)} davon sind direkte Antworten an die Community.`}
                />
              )}
            </StatGrid>
          </section>

          {llm && llm.products.length > 0 && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Welche Produkte die Szene bewegt</span>
                <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(llm.analyzedVideos)} Videos KI-analysiert</span>
              </div>
              <p className="k-card-note">
                Produkte, Marken und Integrationen, die Claude aus Transkripten und Kommentaren herausgelesen hat.
                Je größer, desto mehr Videos nennen sie. Antippen zeigt den Verlauf.
              </p>
              <div className="k-chips">
                {llm.products.slice(0, 40).map((p, i) => (
                  <Link key={i} href={trendsHref(p.name)} className="k-chip" style={{ fontSize: `${Math.min(30, 14 + p.videos * 3)}px` }}>
                    {p.name}
                    {/* the video count a mouse got from a hover title */}
                    <span className="k-chip-count k-tap-only">{fmtNum(p.videos)}</span>
                  </Link>
                ))}
              </div>
              {llm.categories.length > 0 && (
                <>
                  <div className="k-sub-h">Kategorien</div>
                  <div className="k-chips">
                    {llm.categories
                      .filter((c) => categoryDe(c.category))
                      .slice(0, 12)
                      .map((c, i) => (
                        <span key={i} className="k-chip">
                          {categoryDe(c.category)} · {fmtNum(c.mentions)}
                        </span>
                      ))}
                  </div>
                </>
              )}
            </section>
          )}

          {netOk && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Wer kommentiert wo?</span>
                <Link href="/kiosk/me" className="k-card-cta">Finde dich →</Link>
              </div>
              <p className="k-card-note">
                Zwei Kanäle sind verbunden, wenn dieselbe Person bei beiden kommentiert. Gleiche Farbe heißt: oft
                dieselben Leute.
              </p>
              <NetworkGraph
                nodes={netOk.nodes}
                edges={netOk.edges}
                palette={netOk.palette}
                nodeHrefBase="/kiosk/c/"
                touch
              />
            </section>
          )}
        </>
      )}

      {tab === "kanaele" && (
        <>
          <section className="k-card">
            <div className="k-card-h"><span>Größte Kanäle</span></div>
            <div className="k-bars">
              {topChannels.map((c) => (
                <Link key={c.id} href={`/kiosk/c/${c.id}`} className="k-bar-row">
                  <span className="k-bar-label">{c.title ?? c.handle ?? c.id}</span>
                  <span className="k-bar-track">
                    <span
                      className="k-bar-fill"
                      style={{ width: `${(Number(c.subscribers ?? 0) / maxSub) * 100}%` }}
                    />
                  </span>
                  <span className="k-bar-val">{fmtShort(c.subscribers)}</span>
                </Link>
              ))}
            </div>
          </section>

          {needGrowth && (growth ? <ChannelGrowth data={growth} /> : <ChannelGrowthEmpty />)}

          {(() => {
            // How much of the scene sits with a few channels: subscribers and uploads.
            const subsTop5 = [...channels]
              .map((c) => Number(c.subscribers ?? 0))
              .sort((a, b) => b - a)
              .slice(0, 5)
              .reduce((a, v) => a + v, 0);
            const dist = stats?.channels.distribution ?? [];
            const vidsTop5 = dist.slice(0, 5).reduce((a, d) => a + d.share, 0);
            const lead = dist[0];
            if (totalSubs <= 0 && dist.length === 0) return null;
            return (
              <section className="k-card">
                <div className="k-card-h">
                  <span>
                    {totalSubs > 0
                      ? `Die fünf größten Kanäle haben ${fmtPct((subsTop5 / totalSubs) * 100)} aller Abos`
                      : "Wer lädt am meisten hoch?"}
                  </span>
                </div>
                {totalSubs > 0 && (
                  <p className="k-card-note">
                    Die {fmtNum(channels.length)} Kanäle haben zusammen {fmtShort(totalSubs)} Abos.
                  </p>
                )}
                <StatGrid>
                  {dist.length >= 5 && (
                    <BigStat
                      value={fmtPct(vidsTop5 * 100)}
                      label="der Videos von den fünf fleißigsten Kanälen"
                      context={dist.slice(0, 5).map((d) => d.title ?? d.channelId).join(", ")}
                    />
                  )}
                  {lead && (
                    <BigStat
                      value={fmtShort(lead.videos)}
                      label="Videos vom fleißigsten Kanal"
                      context={`${lead.title ?? lead.channelId}, ${fmtPct(lead.share * 100)} aller Videos`}
                    />
                  )}
                </StatGrid>
              </section>
            );
          })()}

          {(() => {
            // Reach efficiency: lifetime channel views per subscriber.
            const eff = channels
              .filter((c) => Number(c.subscribers ?? 0) > 0 && Number(c.total_views ?? 0) > 0)
              .map((c) => ({
                id: c.id,
                label: c.title ?? c.handle ?? c.id,
                value: Math.round(Number(c.total_views) / Number(c.subscribers)),
              }))
              .sort((a, b) => b.value - a.value)
              .slice(0, 12);
            return eff.length > 0 ? (
              <section className="k-card">
                <div className="k-card-h"><span>Reichweite je Abonnent</span></div>
                <p className="k-card-note">
                  Gesamt-Aufrufe geteilt durch Abonnenten. Hoch = die Videos laufen weit über die eigene Fangemeinde hinaus.
                </p>
                <HBars data={eff} href={(cid) => `/kiosk/c/${cid}`} />
              </section>
            ) : null;
          })()}

          {(() => {
            // Subscribers ↔ comment activity: do bigger channels really get more talk?
            const subMap = new Map(channels.map((c) => [c.id, Number(c.subscribers ?? 0)]));
            const sc =
              comments?.perChannel
                ?.map((p) => ({ x: subMap.get(p.channelId) ?? 0, y: p.comments }))
                .filter((p) => p.x > 0 && p.y > 0) ?? [];
            return sc.length >= 3 ? (
              <section className="k-card">
                <div className="k-card-h"><span>Größe vs. Gesprächigkeit</span></div>
                <p className="k-card-note">
                  Jeder Punkt ein Kanal: Abonnenten gegen erfasste Kommentare. Mehr Abos heißt nicht automatisch mehr Diskussion.
                </p>
                <Scatter points={sc} xLabel="Abonnenten" yLabel="Kommentare" log />
              </section>
            ) : null;
          })()}

          {byComments.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Aktivste Communitys</span></div>
              <p className="k-card-note">Kanäle mit den meisten erfassten Kommentaren.</p>
              <HBars data={byComments} href={(cid) => `/kiosk/c/${cid}`} />
            </section>
          )}
        </>
      )}

      {tab === "community" && (
        <>
          {comments && (
            <section className="k-card">
              <div className="k-card-h"><span>Die Community in Zahlen</span></div>
              <StatGrid>
                <BigStat
                  value={fmtShort(comments.totals.uniqueAuthors)}
                  label="verschiedene Stimmen"
                  context={`schrieben zusammen ${fmtShort(comments.totals.comments)} Kommentare.`}
                />
                <BigStat value={fmtShort(comments.totals.totalLikes)} label="Likes auf Kommentare" />
                <BigStat
                  value={fmtShort(comments.totals.hearted)}
                  label="vom Creator geherzt ♥"
                  context="Kommentare, die einen Creator zum Herz-Antippen brachten."
                  tone="bad"
                />
                {(() => {
                  const s1 = topShare(comments.likes.lorenz, 0.01);
                  return s1 != null ? (
                    <BigStat
                      value={fmtPct(s1 * 100)}
                      label={"aller Kommentar-Likes gehen an 1\u202f% der Kommentare"}
                    />
                  ) : null;
                })()}
                <BigStat
                  value={fmtNum(Math.round(comments.length.median))}
                  label="Wörter im Median-Kommentar"
                  context={`längster erfasster Kommentar: ${fmtNum(comments.length.max)} Wörter.`}
                />
                <BigStat
                  value={fmtShort(comments.authors.superfanCount)}
                  label="Mehr-Kanal-Superfans"
                  tone="good"
                  context="kommentieren bei mehreren Kanälen."
                />
              </StatGrid>
            </section>
          )}

          <section className="k-card">
            <div className="k-card-h"><span>Beliebteste Kommentare</span></div>
            <div className="k-comments k-comments-2col">
              {topLiked.length === 0 ? (
                <p className="k-empty">noch keine Daten</p>
              ) : (
                topLiked.map((cm) => (
                  <Link className="k-comment k-comment-link" key={cm.id} href={`/kiosk/v/${cm.videoId}?tab=community`}>
                    <div className="k-comment-top">
                      <span className="k-comment-author">{cm.authorName ?? "(anonym)"}</span>
                      <span className="k-comment-likes">{fmtShort(cm.likes)} ♥</span>
                    </div>
                    <div className="k-comment-text">{cm.text}</div>
                    <div className="k-comment-meta">
                      {cm.channelTitle ?? ""}
                      {cm.videoTitle ? ` · ${cm.videoTitle}` : ""}
                    </div>
                  </Link>
                ))
              )}
            </div>
            {topEmojis.length > 0 && (
              <>
                <div className="k-sub-h">Häufigste Emojis</div>
                <div className="k-emojis">
                  {topEmojis.map((e, i) => (
                    <span key={i} className="k-emoji" title={String(e.total)}>
                      {e.emoji}
                      <span className="k-emoji-n k-tap-only">{fmtShort(e.total)}</span>
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>

          <div className="k-grid-2">
            {comments && (
              <section className="k-card">
                <div className="k-card-h"><span>Stimmung der Community</span></div>
                <SentimentBar
                  positivePct={comments.corpusSentiment.positivePct}
                  neutralPct={comments.corpusSentiment.neutralPct}
                  negativePct={comments.corpusSentiment.negativePct}
                />
                <p className="k-card-note" style={{ margin: "16px 0 0" }}>
                  Automatische Tonanalyse über {fmtShort(comments.corpusSentiment.n)} Kommentare.
                </p>
              </section>
            )}
            {comments && comments.authors.crossChannelDistribution.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Bei wie vielen Kanälen?</span></div>
                <CrossChannelBars data={comments.authors.crossChannelDistribution} />
                <p className="k-card-note" style={{ margin: "10px 0 0" }}>
                  Anzahl Kommentierende nach Zahl der Kanäle, bei denen sie auftauchen.
                </p>
              </section>
            )}
          </div>

          <div className="k-grid-2">
            {comments && comments.likes.lorenz.length > 1 && (() => {
              const n = comments.totals.comments;
              const slices = [1, 5, 10, 20, 50]
                .map((t) => ({ topPct: t, shareOfTotal: topShare(comments.likes.lorenz, t / 100), count: Math.round((n * t) / 100) }))
                .filter((s): s is { topPct: number; shareOfTotal: number; count: number } => s.shareOfTotal != null);
              const s1 = slices[0];
              return slices.length > 0 ? (
                <section className="k-card">
                  <div className="k-card-h">
                    <span>{s1 ? `1\u202f% der Kommentare hat ${fmtPct(s1.shareOfTotal * 100)} aller Likes` : "Wer bekommt die Likes?"}</span>
                  </div>
                  <ParetoBars slices={slices} unit="Kommentare" metric="Likes" />
                </section>
              ) : null;
            })()}
            {(() => {
              const tiers = comments
                ? [
                    { label: "Creator", value: comments.engagement.creator.meanLikes, color: "var(--accent-color)" },
                    { label: "Verifiziert", value: comments.engagement.verified.meanLikes, color: "var(--good)" },
                    { label: "Normal", value: comments.engagement.regular.meanLikes },
                  ].filter((t) => t.value > 0)
                : [];
              return tiers.length > 0 ? (
                <section className="k-card">
                  <div className="k-card-h"><span>Wer bekommt die Likes?</span></div>
                  <p className="k-card-note">Durchschnittliche Likes pro Kommentar nach Autor-Typ.</p>
                  <CompareBars data={tiers} fmt={fmtRate} />
                </section>
              ) : null;
            })()}
          </div>

          {(() => {
            const ce = communityEffect;
            // Need both groups populated enough to compare without single-video noise.
            const ready =
              ce &&
              ce.hearted.active.nVideos >= 5 &&
              ce.hearted.passive.nVideos >= 5;
            if (!ready) return null;
            const lift = (a: number, p: number) => (p > 0 ? (a / p - 1) * 100 : null);
            const heartLift = lift(ce.hearted.active.medianCommentsPer1k, ce.hearted.passive.medianCommentsPer1k);
            const replyReady = ce.replied.active.nVideos >= 5 && ce.replied.passive.nVideos >= 5;
            return (
              <section className="k-card">
                <div className="k-card-h"><span>Herzt der Creator, wird mehr geredet?</span></div>
                <p className="k-card-note">
                  Pro Video: Greift der Creator in die Kommentare ein (Herz vergeben, selbst antworten), und
                  bekommt das Video dann mehr Kommentare je 1.000 Aufrufe? Verglichen über{" "}
                  {fmtNum(ce.nVideos)} Videos mit erfassten Kommentaren. Henne-Ei: viele Kommentare laden
                  auch eher zum Herzen ein, also belegt das keine Ursache.
                </p>
                {heartLift != null && (
                  <StatGrid>
                    <BigStat
                      value={fmtPct(heartLift, { signed: true })}
                      label="mehr Kommentare je 1.000 Aufrufe"
                      context="wenn der Creator mindestens einen Kommentar geherzt hat (Median-Vergleich)."
                      tone={heartLift >= 0 ? "good" : "bad"}
                    />
                    <BigStat
                      value={fmtRate(ce.hearted.active.medianCommentsPer1k)}
                      label="Kommentare / 1.000 Aufrufe (mit Herz)"
                      context={`über ${fmtNum(ce.hearted.active.nVideos)} Videos, in denen geherzt wurde.`}
                    />
                    <BigStat
                      value={fmtRate(ce.hearted.passive.medianCommentsPer1k)}
                      label="Kommentare / 1.000 Aufrufe (ohne Herz)"
                      context={`über ${fmtNum(ce.hearted.passive.nVideos)} Videos ohne geherzten Kommentar.`}
                    />
                  </StatGrid>
                )}
                <div className="k-sub-h">Kommentare je 1.000 Aufrufe (Median)</div>
                <CompareBars
                  fmt={fmtRate}
                  data={[
                    { label: "Creator herzt", value: ce.hearted.active.medianCommentsPer1k, color: "var(--good)" },
                    { label: "kein Herz", value: ce.hearted.passive.medianCommentsPer1k },
                    ...(replyReady
                      ? [
                          { label: "Creator antwortet", value: ce.replied.active.medianCommentsPer1k, color: "var(--accent-color)" },
                          { label: "keine Antwort", value: ce.replied.passive.medianCommentsPer1k },
                        ]
                      : []),
                  ]}
                />
              </section>
            );
          })()}

          {comments && comments.timing.dowHourGrid.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Wann wird kommentiert?</span></div>
              <ActivityGrid
                cells={comments.timing.dowHourGrid}
                caption="Wochentag × Stunde. Dunkler = mehr Kommentare zu dieser Zeit (soweit der Zeitpunkt bekannt ist)."
              />
            </section>
          )}

          {(() => {
            const fans = comments?.authors.topAuthors?.filter((a) => a.channels > 1).slice(0, 10) ?? [];
            return fans.length > 0 ? (
              <section className="k-card">
                <div className="k-card-h"><span>Größte Superfans</span></div>
                <p className="k-card-note">Personen, die über die meisten verschiedenen Kanäle hinweg kommentieren.</p>
                <div className="k-fans">
                  {fans.map((a) => (
                    <div className="k-fan" key={a.authorChannelId}>
                      <span className="k-fan-name">{a.authorName ?? "(anonym)"}</span>
                      <span className="k-fan-meta">
                        {a.channels} Kanäle · {fmtNum(a.comments)} Kommentare · {fmtShort(a.totalLikes)} ♥
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null;
          })()}

          {monthly.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Kommentar-Aktivität (Monat)</span></div>
              <BarsV data={monthly} height={180} fmt={fmtNum} />
            </section>
          )}
        </>
      )}

      {tab === "woerter" && (
        <>
          {/* a term opened from a chip elsewhere: its trend first, where the visitor lands */}
          {trendTerms.length > 0 && <KeywordTrends key={trendTerms.join(",")} initial={trendTerms} />}

          <section className="k-card">
            <div className="k-card-h">
              <span>Häufigste Wörter</span>
              <Link href="/kiosk/woerter" className="k-card-cta">Wörter-Karte →</Link>
            </div>
            <p className="k-card-note">
              Worüber über alle Kanäle hinweg am meisten gesprochen wird. Größe = Häufigkeit. Antippen zeigt den
              Verlauf.
            </p>
            {topWords.length === 0 ? (
              <p className="k-empty">noch keine Daten</p>
            ) : (
              <div className="k-chips">
                {topWords.map((w, i) => (
                  <Link key={i} href={trendsHref(w.word)} className="k-chip" style={{ fontSize: `${Math.min(34, 14 + w.total / 300)}px` }}>
                    {w.word}
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="k-grid-2">
            {comments && comments.topBigrams && comments.topBigrams.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Häufigste Wortpaare</span></div>
                <p className="k-card-note">Wörter, die in Kommentaren am häufigsten zusammen stehen. Antippen zeigt den Verlauf.</p>
                <div className="k-titlelist">
                  {comments.topBigrams.slice(0, 12).map((b, i) => (
                    <Link className="k-titlerow" key={i} href={trendsHref(b.phrase)}>
                      <span className="k-titlerow-t">{b.phrase}</span>
                      <span className="k-titlerow-m">{fmtNum(b.total)}×</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            {comments && comments.topMentions && comments.topMentions.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Wer wird erwähnt?</span></div>
                <p className="k-card-note">Häufigste @-Erwähnungen in den Kommentaren.</p>
                <div className="k-titlelist">
                  {comments.topMentions.slice(0, 12).map((m, i) => (
                    <div className="k-titlerow" key={i}>
                      <span className="k-titlerow-t">@{m.handle}</span>
                      <span className="k-titlerow-m">{fmtNum(m.total)}×</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* "Trends" merged in: term-share-over-time, the old standalone tab. */}
          {trendTerms.length === 0 && <KeywordTrends />}
        </>
      )}

      {tab === "werbung" &&
        (sponsors ? (
          <>
            <SponsorsPanel sponsors={sponsors} scope="global" />
            {sponsorInsights && sponsorInsights.sponsors.length > 0 && (
              <SponsorInsights sponsors={sponsorInsights.sponsors} />
            )}
          </>
        ) : (
          <SponsorsEmpty scope="global" />
        ))}

      {tab === "videos" && (
        <>
          {stats && (
            <section className="k-card">
              <div className="k-card-h"><span>Videos in Zahlen</span></div>
              <StatGrid>
                <BigStat
                  value={fmtShort(stats.views.median)}
                  label="Aufrufe im Median"
                  context={`Die Hälfte aller Videos liegt darunter. Der Durchschnitt liegt bei ${fmtShort(avgViews)}, weil wenige Hits ihn hochziehen.`}
                />
                <BigStat
                  value={fmtShort(stats.views.p90)}
                  label={"Aufrufe ab dem Top\u00a010\u202f%"}
                  context="Ab hier beginnen die Hits."
                />
                <BigStat
                  value={fmtShort(stats.views.max)}
                  label="Aufrufe des Spitzenreiters"
                  tone="accent"
                />
                {stats.publishingDetail && stats.publishingDetail.medianGapDays != null && (
                  <BigStat
                    value={`${fmtRate(stats.publishingDetail.medianGapDays)}${NBSP}Tage`}
                    label="zwischen zwei Uploads eines Kanals (Median)"
                  />
                )}
                {stats.publishingDetail && (
                  <BigStat
                    value={fmtPct(stats.publishingDetail.weekdayPct)}
                    label="der Uploads werktags"
                    context={`${fmtPct(stats.publishingDetail.weekendPct)} am Wochenende. Bei langen Videos ist trotzdem der Sonntag der stärkste Tag.`}
                  />
                )}
              </StatGrid>
            </section>
          )}

          <div className="k-grid-2">
            {durationBins.length > 0 && (
              <section className="k-card">
                <div className="k-card-h">
                  <span>Ein typisches Video dauert {Math.round((stats?.durations.medianS ?? 0) / 60)}&nbsp;Minuten</span>
                </div>
                <BarsV data={durationBins} height={180} fmt={fmtNum} />
                <p className="k-card-note">Videos nach Länge, die Stufen werden nach rechts immer breiter.</p>
              </section>
            )}
          </div>

          <EightMinutes />

          {stats && stats.views.pareto.length > 0 && (
            <section className="k-card">
              <div className="k-card-h">
                <span>
                  {(() => {
                    const s20 = stats.views.pareto.find((p) => p.topPct === 20);
                    return s20
                      ? `Ein Fünftel der Videos holt ${fmtPct(s20.shareOfTotal * 100)} aller Aufrufe`
                      : "Wenige Videos holen die meisten Aufrufe";
                  })()}
                </span>
              </div>
              <p className="k-card-note">So viel aller Aufrufe geht an die meistgesehenen Videos.</p>
              <ParetoBars slices={stats.views.pareto} unit="Videos" metric="Aufrufe" />
            </section>
          )}

          {stats && stats.publishing.n > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Wann wird veröffentlicht?</span></div>
              <p className="k-card-note">Nach dem Zeitpunkt, ab dem ein Video öffentlich war.</p>
              <PublishHeatmap
                cells={stats.publishing.heatmap}
                n={stats.publishing.n}
                peakDow={stats.publishing.peakDow}
                peakHour={stats.publishing.peakHour}
              />
            </section>
          )}

          {changes && <VideoChanges data={changes} />}

          {newestVideos.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Neueste Videos</span></div>
              <p className="k-card-note">Die zuletzt veröffentlichten Videos über alle Kanäle hinweg.</p>
              <div className="k-vid-grid">
                {newestVideos.map((v) => (
                  <Link key={v.video_id} className="k-vid" href={`/kiosk/v/${v.video_id}`}>
                    <div className="k-vid-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`} alt="" loading="lazy" />
                    </div>
                    <div className="k-vid-title">{v.detail}</div>
                    <div className="k-vid-meta">
                      {v.channel_title ?? "–"} · {fmtAgo(v.first_seen_at)}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {tab === "aktivitaet" && (() => {
        const DOW = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
        const peakLabel = (p: { dow: number; hour: number } | null) =>
          p ? `${DOW[p.dow]} ${String(p.hour).padStart(2, "0")}:00` : "–";
        // dowBase shifts a cell's dow into the 0-based DOW label index.
        const peakOf = (
          cells: { dow: number; hour: number; count: number }[],
          dowBase: number,
        ) => {
          let best: { dow: number; hour: number; v: number } | null = null;
          for (const c of cells) {
            if (c.count > 0 && (!best || c.count > best.v)) best = { dow: c.dow - dowBase, hour: c.hour, v: c.count };
          }
          return best;
        };

        const viewsReady = !!engagement && engagement.sampledIntervals > 0;
        const viewCells = engagement
          ? engagement.grid.map((c: EngagementTimingCell) => ({ dow: c.dow, hour: c.hour, count: c.views }))
          : [];
        const likeCells = engagement
          ? engagement.grid.map((c: EngagementTimingCell) => ({ dow: c.dow, hour: c.hour, count: c.likes }))
          : [];
        const likesReady = !!engagement && engagement.totalLikes > 0;
        const commentCells = comments?.timing.dowHourGrid ?? [];
        const commentsReady = commentCells.some((c) => c.count > 0);
        const commentTotal = commentCells.reduce((a, c) => a + c.count, 0);

        if (!viewsReady && !commentsReady) {
          return (
            <section className="k-card">
              <div className="k-card-h"><span>Wann ist was los?</span></div>
              <p className="k-empty">
                Noch zu wenige dicht liegende Messpunkte, um den
                Tagesrhythmus abzuleiten.
              </p>
            </section>
          );
        }

        return (
          <>
            <div className="k-hero">
              <h1>Wann ist was los?</h1>
              <p>
                Der Tagesrhythmus der Szene (Wochentag × Stunde, Europe/Berlin). Aufrufe und Likes stammen
                aus dem Zuwachs zwischen zwei Messungen. Nur kurze Abstände (≤ {engagement?.maxGapMinutes ?? 90}&nbsp;Min.)
                zählen, daher prägen vor allem die heiß verfolgten Videos das Bild. Kommentare nach ihrem
                (von YouTube gerundeten) Veröffentlichungszeitpunkt.
              </p>
            </div>

            <section className="k-card">
              <div className="k-card-h"><span>Aktivität im Zeitraum</span></div>
              <StatGrid>
                <BigStat
                  value={fmtShort(engagement?.totalViews ?? 0)}
                  label="Aufrufe dazugewonnen"
                  context={viewsReady ? `Stärkste Phase: ${peakLabel(peakOf(viewCells, 1))}.` : "Noch zu wenige Messpunkte."}
                  tone="accent"
                />
                <BigStat
                  value={likesReady ? fmtShort(engagement!.totalLikes) : "–"}
                  label="Likes dazugewonnen"
                  context={likesReady ? `Stärkste Phase: ${peakLabel(peakOf(likeCells, 1))}.` : "Wird ab jetzt erfasst."}
                  tone="good"
                />
                <BigStat
                  value={fmtShort(commentTotal)}
                  label="Kommentare mit Zeitstempel"
                  context={commentsReady ? `Stärkste Phase: ${peakLabel(peakOf(commentCells, 0))}.` : "Noch keine Zeitpunkte bekannt."}
                />
              </StatGrid>
              {!likesReady && (
                <p className="k-card-note" style={{ margin: "14px 0 0" }}>
                  Like-Zeiten werden seit Kurzem mitgeschrieben; die Heatmap füllt sich, sobald genug
                  Messpunkte mit Like-Zahlen vorliegen. Ein historischer Verlauf existiert nicht.
                </p>
              )}
            </section>

            {viewsReady && (
              <section className="k-card">
                <div className="k-card-h">
                  <span>Wann wird geschaut?</span>
                  <span className="k-card-note" style={{ margin: 0 }}>{fmtShort(engagement!.totalViews)} Aufrufe</span>
                </div>
                <ActivityGrid
                  cells={viewCells}
                  dowBase={1}
                  caption={`Aufruf-Zuwachs nach Wochentag × Stunde. Dunkler = mehr. Stärkste Phase: ${peakLabel(peakOf(viewCells, 1))}.`}
                />
              </section>
            )}

            {likesReady && (
              <section className="k-card">
                <div className="k-card-h">
                  <span>Wann wird geliked?</span>
                  <span className="k-card-note" style={{ margin: 0 }}>{fmtShort(engagement!.totalLikes)} Likes</span>
                </div>
                <ActivityGrid
                  cells={likeCells}
                  dowBase={1}
                  caption={`Like-Zuwachs nach Wochentag × Stunde. Dunkler = mehr. Stärkste Phase: ${peakLabel(peakOf(likeCells, 1))}.`}
                />
              </section>
            )}

            {commentsReady && (
              <section className="k-card">
                <div className="k-card-h">
                  <span>Wann wird kommentiert?</span>
                  <span className="k-card-note" style={{ margin: 0 }}>{fmtShort(commentTotal)} Kommentare</span>
                </div>
                <ActivityGrid
                  cells={commentCells}
                  caption={`Kommentare nach Wochentag × Stunde, soweit der Zeitpunkt bekannt ist. Stärkste Phase: ${peakLabel(peakOf(commentCells, 0))}.`}
                />
              </section>
            )}

            {/* Does the upload time predict how well a video does? */}
            {uploadSuccess && <UploadSuccess data={uploadSuccess} />}

            {/* Upload-Rhythmus leaderboard folded in from the old sidebar page. */}
            {rhythm && <RhythmLeaderboard rhythm={rhythm} />}
          </>
        );
      })()}

      {tab === "halbwertszeit" &&
        (halfLife ? <HalfLifePanel data={halfLife} /> : <HalfLifeEmpty />)}

      {tab === "sprache" && <TranscriptPanel />}

      <TabPicker tabs={OVERVIEW_TABS} active={tab} href={tabHref} />
    </div>
  );
}
