import { api } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { PublishHeatmap } from "@/components/PublishHeatmap";
import { NetworkGraph } from "@/app/netzwerk/NetworkGraph";
import { BarsV, LorenzCurve, SentimentBar, HBars } from "@/components/KioskCharts";
import {
  BigStat,
  StatGrid,
  CorrelationBars,
  Scatter,
  BenfordChart,
  ZipfChart,
  ParetoBars,
  CrossChannelBars,
  CompareBars,
  ActivityGrid,
} from "@/components/KioskStats";
import type { EngagementTimingCell } from "@/lib/api";
import Link from "next/link";
import { resolveTab } from "./overviewTabs";
import { VariantGuess } from "./VariantGuess";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

// Spearman pairs come back keyed by raw metric column names; map to readable labels.
const METRIC_LABELS: Record<string, string> = {
  views: "Aufrufe",
  likes: "Likes",
  comments: "Kommentare",
  duration_s: "Videolänge",
  wpm: "Sprechtempo",
  mtld: "Wortvielfalt",
  sentiment: "Stimmung",
  filler_rate: "Füllwörter",
};
const metricLabel = (k: string) => METRIC_LABELS[k] ?? k;

export default async function KioskHome({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const tab = resolveTab((await searchParams).tab);

  // Fetch only what the active tab needs. The channel list is essential and lets
  // the page 500 (which nginx serves stale-good for) if the API is down; the rest
  // degrade gracefully.
  const needNetwork = tab === "ueberblick";
  const needStats = tab === "ueberblick" || tab === "videos" || tab === "kanaele" || tab === "woerter";
  const needComments = tab !== "videos" && tab !== "werbung" && tab !== "spiel";
  const needLlm = tab === "ueberblick" || tab === "videos";
  const needEngagement = tab === "aktivitaet";
  const needSponsors = tab === "werbung";
  const needGuess = tab === "spiel";
  const [chanResp, net, comments, stats, llmTrends, engagement, sponsorsResp, guessResp] = await Promise.all([
    api.channels(),
    needNetwork ? safe(api.network()) : Promise.resolve(null),
    needComments ? safe(api.commentStats()) : Promise.resolve(null),
    needStats ? safe(api.stats()) : Promise.resolve(null),
    needLlm ? safe(api.llmTrends()) : Promise.resolve(null),
    needEngagement ? safe(api.engagementTiming()) : Promise.resolve(null),
    needSponsors ? safe(api.sponsors()) : Promise.resolve(null),
    needGuess ? safe(api.guessVariants()) : Promise.resolve(null),
  ]);
  const llm = llmTrends?.status === "ok" ? llmTrends : null;
  const sponsors = sponsorsResp?.status === "ok" ? sponsorsResp : null;
  const guessRounds = guessResp?.rounds ?? [];

  const channels = chanResp?.channels ?? [];
  if (channels.length === 0) throw new Error("kiosk: no channel data");
  const totalSubs = channels.reduce((a, c) => a + Number(c.subscribers ?? 0), 0);
  const topChannels = [...channels]
    .sort((a, b) => Number(b.subscribers ?? 0) - Number(a.subscribers ?? 0))
    .slice(0, 12);
  const maxSub = Math.max(1, ...topChannels.map((c) => Number(c.subscribers ?? 0)));

  const netOk = net?.status === "ok" ? net : null;
  const topLiked = comments?.topLikedComments?.slice(0, 8) ?? [];
  const topEmojis = comments?.topEmojis?.slice(0, 16) ?? [];

  const durationBins =
    stats?.durations.histogram.map((b) => ({
      label: `${Math.round(b.binStart / 60)}m`,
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

  // Correlation pairs. Drop the trivial views↔likes self-correlation (shown as a
  // scatter elsewhere), then deliberately keep BOTH the strongest positive and the
  // strongest negative relations — otherwise the top-by-strength list is all
  // positive and the "rot = gegenläufig" legend never shows a red bar. Pairs
  // arrive sorted by |rho| descending, so each filtered slice is already by
  // magnitude.
  const corrPairs = stats?.spearman.pairs.filter((p) => !(p.a === "views" && p.b === "likes")) ?? [];
  const toCorr = (p: { a: string; b: string; rho: number; n: number }) => ({
    label: `${metricLabel(p.a)} ↔ ${metricLabel(p.b)}`,
    rho: p.rho,
    n: p.n,
  });
  const corr = [
    ...corrPairs.filter((p) => p.rho >= 0).slice(0, 5).map(toCorr),
    ...corrPairs.filter((p) => p.rho < 0).slice(0, 3).map(toCorr),
  ];

  return (
    <div className="k-page">
      {tab === "ueberblick" && (
        <>
          <div className="k-hero">
            <h1>Smart-Home auf YouTube</h1>
            <p>
              {channels.length} Kanäle live verfolgt — Videos, Titel- und Thumbnail-Tests, Kommentare und Communitys.
              Tippe oben eine Ansicht an, links einen Kanal — oder finde dich selbst in der Kommentar-Karte.
            </p>
          </div>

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

          <section className="k-card">
            <div className="k-card-h"><span>Zahlen, die überraschen</span></div>
            <StatGrid>
              {watchHours != null && (
                <BigStat
                  value={fmtShort(Math.round(watchHours))}
                  label="Stunden Videomaterial"
                  context={`Am Stück abgespielt liefen die erfassten Videos rund ${fmtNum(Math.round(watchHours / 24))} Tage durch.`}
                />
              )}
              {avgViews != null && (
                <BigStat
                  value={fmtShort(avgViews)}
                  label="Aufrufe pro Video (Ø)"
                  context="Der Schnitt täuscht — wenige Hits ziehen ihn nach oben."
                />
              )}
              {top1 && (
                <BigStat
                  value={`${Math.round(top1.shareOfTotal * 100)}%`}
                  label="der Aufrufe vom Top-1%"
                  context={`Nur ${fmtNum(top1.count)} Videos sammeln so viel wie der ganze Rest zusammen.`}
                  tone="accent"
                />
              )}
              {stats && (
                <BigStat
                  value={stats.views.gini.toFixed(2)}
                  label="Gini der Aufrufe"
                  context="1,0 = ein Video bekommt alles, 0 = alle gleich. Reichweite ist extrem ungleich verteilt."
                />
              )}
              {stats && stats.views.hill.alpha > 0 && (
                <BigStat
                  value={`α ${stats.views.hill.alpha.toFixed(2)}`}
                  label="Potenzgesetz-Exponent"
                  context="Aufrufe folgen einem Power-Law — dieselbe Mathematik wie Erdbeben und Vermögen."
                />
              )}
              {likesPer1k != null && (
                <BigStat
                  value={fmtNum(likesPer1k)}
                  label="Likes je 1.000 Aufrufe"
                  context="Mittlere Resonanz: so viele drücken auf 1.000 Views den Daumen."
                />
              )}
              {comments && (
                <BigStat
                  value={fmtShort(comments.authors.superfanCount)}
                  label="Superfans"
                  context="Personen, die bei mehreren Kanälen kommentieren — das Bindegewebe der Szene."
                  tone="good"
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
                <span className="k-card-note" style={{ margin: 0 }}>{llm.analyzedVideos} Videos KI-analysiert</span>
              </div>
              <p className="k-card-note">
                Von Claude aus Transkripten und Kommentaren extrahierte Produkte, Marken und Integrationen.
                Größe = in wie vielen Videos genannt.
              </p>
              <div className="k-chips">
                {llm.products.slice(0, 40).map((p, i) => (
                  <span key={i} className="k-chip" style={{ fontSize: `${Math.min(30, 14 + p.videos * 3)}px` }} title={`${p.videos}× Video · ${p.mentions} Nennungen`}>
                    {p.name}
                  </span>
                ))}
              </div>
              {llm.categories.length > 0 && (
                <>
                  <div className="k-sub-h">Kategorien</div>
                  <div className="k-chips">
                    {llm.categories.slice(0, 12).map((c, i) => (
                      <span key={i} className="k-chip">{c.category} · {c.mentions}</span>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}

          {corr.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Was hängt zusammen?</span></div>
              <p className="k-card-note">
                Rangkorrelation (Spearman ρ) zwischen Video-Kennzahlen. Grün = wächst gemeinsam, rot = gegenläufig —
                je länger der Balken, desto stärker. Spannend sind die roten: je mehr Füllwörter, desto kleiner der
                Wortschatz; und je länger ein Video, desto öfter wiederholen sich die Wörter.
              </p>
              <CorrelationBars data={corr} />
            </section>
          )}

          {netOk && (
            <section className="k-card">
              <div className="k-card-h">
                <span>Wer kommentiert wo?</span>
                <Link href="/kiosk/me" className="k-card-cta">Finde dich →</Link>
              </div>
              <p className="k-card-note">
                Zwei Kanäle sind verbunden, wenn dieselbe Person bei beiden kommentiert. Knoten ziehen zum Umordnen ·
                Farbe = Community.
              </p>
              <NetworkGraph nodes={netOk.nodes} edges={netOk.edges} palette={netOk.palette} />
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

          {stats && (
            <section className="k-card">
              <div className="k-card-h"><span>Wie konzentriert ist die Szene?</span></div>
              <StatGrid>
                <BigStat
                  value={`${Math.round(stats.channels.entropyNormalized * 100)}%`}
                  label="Gleichverteilung der Uploads"
                  context={`100% hieße: jeder Kanal lädt gleich viel. Bei ${channels.length} Kanälen liegt die Vielfalt hier.`}
                />
                <BigStat
                  value={stats.channels.entropy.toFixed(2)}
                  label="Shannon-Entropie (Bit)"
                  context={`von max. ${stats.channels.entropyMax.toFixed(2)} Bit — Maß für die Themen-/Kanalvielfalt.`}
                />
                {(() => {
                  const lead = stats.channels.distribution[0];
                  return lead ? (
                    <BigStat
                      value={`${Math.round(lead.share * 100)}%`}
                      label="aller Videos vom aktivsten Kanal"
                      context={lead.title ?? lead.channelId}
                      tone="accent"
                    />
                  ) : null;
                })()}
              </StatGrid>
            </section>
          )}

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
                <BigStat
                  value={fmtShort(comments.totals.totalLikes)}
                  label="Likes auf Kommentare"
                  context="Die Community bewertet auch sich selbst."
                />
                <BigStat
                  value={fmtShort(comments.totals.hearted)}
                  label="vom Creator geherzt ♥"
                  context="Kommentare, die einen Creator zum Herz-Antippen brachten."
                  tone="bad"
                />
                <BigStat
                  value={comments.likes.gini.toFixed(2)}
                  label="Gini der Kommentar-Likes"
                  context="Auch unter Kommentaren gilt: wenige ernten fast alle Likes."
                />
                <BigStat
                  value={fmtNum(Math.round(comments.length.median))}
                  label="Wörter im Median-Kommentar"
                  context={`längster erfasster Kommentar: ${fmtNum(comments.length.max)} Wörter.`}
                />
                <BigStat
                  value={fmtShort(comments.authors.superfanCount)}
                  label="Mehr-Kanal-Superfans"
                  tone="good"
                  context="kommentieren quer durch die Szene."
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
                  <div className="k-comment" key={cm.id}>
                    <div className="k-comment-top">
                      <span className="k-comment-author">{cm.authorName ?? "(anonym)"}</span>
                      <span className="k-comment-likes">{fmtShort(cm.likes)} ♥</span>
                    </div>
                    <div className="k-comment-text">{cm.text}</div>
                    <div className="k-comment-meta">{cm.channelTitle ?? ""}</div>
                  </div>
                ))
              )}
            </div>
            {topEmojis.length > 0 && (
              <>
                <div className="k-sub-h">Häufigste Emojis</div>
                <div className="k-emojis">
                  {topEmojis.map((e, i) => (
                    <span key={i} className="k-emoji" title={String(e.total)}>{e.emoji}</span>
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
            {comments && comments.likes.lorenz.length > 1 && (
              <section className="k-card">
                <div className="k-card-h"><span>Ungleichheit der Kommentar-Likes</span></div>
                <LorenzCurve
                  points={comments.likes.lorenz}
                  gini={comments.likes.gini}
                  caption="Ein kleiner Teil der Kommentare zieht fast alle Likes. Je tiefer die Kurve, desto ungleicher."
                />
              </section>
            )}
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
                  <CompareBars data={tiers} fmt={(n) => n.toFixed(1)} />
                </section>
              ) : null;
            })()}
          </div>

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
          <section className="k-card">
            <div className="k-card-h">
              <span>Häufigste Wörter</span>
              <Link href="/kiosk/woerter" className="k-card-cta">Wörter-Karte →</Link>
            </div>
            <p className="k-card-note">
              Worüber über alle Kanäle hinweg am meisten gesprochen wird. Größe = Häufigkeit.
            </p>
            {topWords.length === 0 ? (
              <p className="k-empty">noch keine Daten</p>
            ) : (
              <div className="k-chips">
                {topWords.map((w, i) => (
                  <span key={i} className="k-chip" style={{ fontSize: `${Math.min(34, 14 + w.total / 300)}px` }}>
                    {w.word}
                  </span>
                ))}
              </div>
            )}
          </section>

          {stats && stats.zipf.topN.length > 2 && (
            <section className="k-card">
              <div className="k-card-h"><span>Zipfsches Gesetz</span></div>
              <p className="k-card-note">
                Das häufigste Wort kommt etwa doppelt so oft vor wie das zweithäufigste, dreimal so oft wie das dritte …
                Auf log·log-Achsen wird daraus eine fast gerade Linie — die Signatur natürlicher Sprache.
              </p>
              <ZipfChart topN={stats.zipf.topN} exponent={stats.zipf.exponent} r2={stats.zipf.r2} />
            </section>
          )}

          {stats && (
            <section className="k-card">
              <div className="k-card-h"><span>Wortschatz der Szene</span></div>
              <StatGrid>
                {stats.heaps.beta > 0 && (
                  <BigStat
                    value={stats.heaps.beta.toFixed(2)}
                    label="Heaps-Exponent β"
                    context="Mit jedem neuen Video wächst der Wortschatz — aber immer langsamer (β < 1)."
                  />
                )}
                <BigStat
                  value={stats.zipf.exponent.toFixed(2)}
                  label="Zipf-Exponent"
                  context={`R² ${stats.zipf.r2.toFixed(2)} — wie sauber die Sprache dem Gesetz folgt.`}
                />
              </StatGrid>
            </section>
          )}

          <div className="k-grid-2">
            {comments && comments.topBigrams && comments.topBigrams.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Häufigste Wortpaare</span></div>
                <p className="k-card-note">In Kommentaren am häufigsten zusammen — was die Community wirklich umtreibt.</p>
                <div className="k-titlelist">
                  {comments.topBigrams.slice(0, 12).map((b, i) => (
                    <div className="k-titlerow" key={i}>
                      <span className="k-titlerow-t">{b.phrase}</span>
                      <span className="k-titlerow-m">{fmtNum(b.total)}×</span>
                    </div>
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
        </>
      )}

      {tab === "videos" && (
        <>
          {stats && (
            <section className="k-card">
              <div className="k-card-h"><span>Videos in Zahlen</span></div>
              <StatGrid>
                <BigStat
                  value={fmtShort(stats.views.median)}
                  label="Aufrufe im Median"
                  context={`Die Hälfte aller Videos liegt darunter — der Schnitt (${fmtShort(avgViews)}) liegt weit höher.`}
                />
                <BigStat
                  value={fmtShort(stats.views.p90)}
                  label="Aufrufe ab dem Top-10%"
                  context="Ab hier beginnen die Hits."
                />
                <BigStat
                  value={fmtShort(stats.views.max)}
                  label="Aufrufe des Spitzenreiters"
                  tone="accent"
                />
                <BigStat
                  value={`${Math.round((stats.durations.medianS / 60))} min`}
                  label="Median-Videolänge"
                  context={stats.durations.bimodalityCoefficient > 0.555
                    ? "Die Längen sind zweigipflig — kurze Shorts und lange Erklärvideos, wenig dazwischen."
                    : "Verteilung der Videolängen."}
                />
                {stats.publishingDetail && stats.publishingDetail.medianGapDays != null && (
                  <BigStat
                    value={`${stats.publishingDetail.medianGapDays.toFixed(1)} T`}
                    label="zwischen zwei Uploads (Median)"
                    context="Typischer Abstand zwischen zwei Videos eines Kanals."
                  />
                )}
                {stats.publishingDetail && (
                  <BigStat
                    value={`${Math.round(stats.publishingDetail.weekdayPct)}%`}
                    label="der Uploads werktags"
                    context={`nur ${Math.round(stats.publishingDetail.weekendPct)}% am Wochenende — YouTube ist hier ein Bürojob.`}
                  />
                )}
              </StatGrid>
            </section>
          )}

          <div className="k-grid-2">
            {durationBins.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Video-Längen</span></div>
                <BarsV data={durationBins} height={180} fmt={fmtNum} />
                <p className="k-card-note">
                  Verteilung der Videodauer (Minuten). Median {Math.round((stats?.durations.medianS ?? 0) / 60)} min.
                </p>
              </section>
            )}
            {stats && stats.views.lorenz.length > 1 && (
              <section className="k-card">
                <div className="k-card-h"><span>Aufruf-Ungleichheit</span></div>
                <LorenzCurve
                  points={stats.views.lorenz}
                  gini={stats.views.gini}
                  caption="Wenige Videos sammeln die meisten Aufrufe. Je weiter die Kurve durchhängt, desto ungleicher."
                />
              </section>
            )}
          </div>

          {stats && stats.views.pareto.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Wenige Videos, fast alle Aufrufe</span></div>
              <p className="k-card-note">
                So viel Prozent aller Aufrufe entfallen auf die meistgesehenen Videos — die 80/20-Regel in echt.
              </p>
              <ParetoBars slices={stats.views.pareto} unit="Videos" metric="Aufrufe" />
            </section>
          )}

          {stats && stats.scatter.viewsVsLikes.length >= 3 && (
            <section className="k-card">
              <div className="k-card-h"><span>Skalierung der Resonanz</span></div>
              <p className="k-card-note">
                Jeder Punkt ein Video: Aufrufe gegen Likes. Auf log·log-Achsen liegt fast alles auf einer Geraden —
                Likes wachsen verlässlich mit Aufrufen. Die Steigung verrät, wie stark.
              </p>
              <Scatter
                points={stats.scatter.viewsVsLikes.map((p) => ({ x: p.views, y: p.likes }))}
                fit={stats.scatter.viewsLikesFit}
                xLabel="Aufrufe"
                yLabel="Likes"
                log
              />
            </section>
          )}

          {stats && stats.views.benford.digits.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Benfords Gesetz</span></div>
              <p className="k-card-note">
                Wie oft beginnt eine Aufrufzahl mit 1, 2, 3 …? Bei natürlich gewachsenen Zahlen ist die 1 mit Abstand
                am häufigsten — und die echten Werte folgen der Erwartungskurve verblüffend genau.
              </p>
              <BenfordChart digits={stats.views.benford.digits} chiSquare={stats.views.benford.chiSquare} />
            </section>
          )}

          {stats && stats.publishing.n > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Wann wird hochgeladen?</span></div>
              <PublishHeatmap
                cells={stats.publishing.heatmap}
                n={stats.publishing.n}
                peakDow={stats.publishing.peakDow}
                peakHour={stats.publishing.peakHour}
              />
            </section>
          )}
        </>
      )}

      {tab === "aktivitaet" && (() => {
        const DOW = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
        const peakLabel = (p: { dow: number; hour: number } | null) =>
          p ? `${DOW[p.dow]} ${String(p.hour).padStart(2, "0")}:00` : "—";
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
                Aktivitätsdaten noch nicht verfügbar — es braucht genug eng getaktete Messpunkte, um den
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
                aus dem Zuwachs zwischen zwei Messungen — nur kurze Intervalle (≤ {engagement?.maxGapMinutes ?? 90} Min.)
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
                  value={likesReady ? fmtShort(engagement!.totalLikes) : "—"}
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
          </>
        );
      })()}

      {tab === "werbung" && (() => {
        const PLACEMENT_LABEL: Record<string, string> = {
          "pre-roll": "Am Anfang",
          "mid-roll": "In der Mitte",
          integrated: "Eingebaut",
          "post-roll": "Am Ende",
          unknown: "Unklar",
        };
        const SELFPROMO_LABEL: Record<string, string> = {
          membership: "Mitgliedschaft",
          merch: "Merch",
          "event-tickets": "Event-Tickets",
          newsletter: "Newsletter",
          patreon: "Patreon",
          "own-shop": "Eigener Shop",
          social: "Social Media",
          "other-video": "Andere Videos",
          other: "Sonstiges",
        };
        const DISCOUNT_LABEL: Record<string, string> = {
          percentage: "Prozent",
          "fixed-amount": "Festbetrag",
          "free-shipping": "Gratis-Versand",
          bundle: "Bundle",
          giveaway: "Gewinnspiel",
          "sale-event": "Sale",
          unknown: "",
        };

        if (!sponsors) {
          return (
            <section className="k-card">
              <div className="k-card-h"><span>Wer zahlt?</span></div>
              <p className="k-empty">
                Noch keine KI-Analysen ausgewertet — die Werbe-Auswertung füllt sich, sobald genug
                Videos durch die Inhaltsanalyse gelaufen sind.
              </p>
            </section>
          );
        }

        const adMinutes = sponsors.totals.totalAdSeconds / 60;
        const topSponsorBars = sponsors.topSponsors
          .slice(0, 12)
          .map((s) => ({ label: s.sponsor, value: s.videos }));
        const placementBars = sponsors.placements.map((p) => ({
          label: PLACEMENT_LABEL[p.placement] ?? p.placement,
          value: p.count,
        }));
        const selfPromoBars = sponsors.selfPromo
          .slice(0, 9)
          .map((s) => ({ label: SELFPROMO_LABEL[s.type] ?? s.type, value: s.count }));
        const ciBars = Array.from({ length: 6 }, (_, i) => ({
          label: String(i),
          value: sponsors.commercialIntentHistogram.find((c) => c.intent === i)?.videos ?? 0,
        }));
        const maxPct = Math.max(1, ...sponsors.perChannel.map((c) => c.sponsoredPct));

        return (
          <>
            <div className="k-hero">
              <h1>Wer zahlt?</h1>
              <p>
                Die Geldspur der Szene — Sponsoren, Werbeblöcke und Rabattcodes, aus {fmtNum(sponsors.analyzedVideos)}{" "}
                KI-analysierten Videos extrahiert. Wo sitzt die Werbung, wer wirbt am meisten, und welche Codes
                laufen gerade? Eigene Shop-Plugs der Creator zählen separat als Eigenwerbung.
              </p>
            </div>

            <div className="k-tiles">
              <div className="k-tile">
                <div className="v">{Math.round(sponsors.totals.sponsoredPct)}%</div>
                <div className="l">Videos mit Sponsor</div>
              </div>
              <div className="k-tile">
                <div className="v">{fmtNum(sponsors.totals.distinctSponsors)}</div>
                <div className="l">verschiedene Sponsoren</div>
              </div>
              <div className="k-tile">
                <div className="v">{fmtNum(sponsors.totals.adReads)}</div>
                <div className="l">Werbeblöcke</div>
              </div>
              <div className="k-tile">
                <div className="v">{fmtShort(Math.round(adMinutes))}</div>
                <div className="l">Minuten Werbung</div>
              </div>
              <div className="k-tile">
                <div className="v">{fmtNum(sponsors.totals.discountCodes)}</div>
                <div className="l">Rabattcodes</div>
              </div>
            </div>

            <section className="k-card">
              <div className="k-card-h"><span>Werbung in Zahlen</span></div>
              <StatGrid>
                <BigStat
                  value={`${Math.round(sponsors.totals.sponsoredPct)}%`}
                  label="der Videos sind gesponsert"
                  context={`${fmtNum(sponsors.totals.videosWithSponsor)} von ${fmtNum(sponsors.analyzedVideos)} analysierten Videos enthalten mindestens eine bezahlte Platzierung.`}
                  tone="accent"
                />
                <BigStat
                  value={`${sponsors.totals.avgCommercialIntent.toFixed(1)} / 5`}
                  label="Verkaufsdruck (Ø)"
                  context="0 = redaktionell, 5 = Dauerwerbesendung. Der Schnitt über alle analysierten Videos."
                />
                <BigStat
                  value={fmtShort(Math.round(adMinutes))}
                  label="Minuten Werbung am Stück"
                  context={`Summe aller ${fmtNum(sponsors.totals.adReads)} erkannten Werbeblöcke — externe Sponsoren, ohne Eigenwerbung.`}
                />
                <BigStat
                  value={fmtNum(sponsors.totals.discountCodes)}
                  label="Rabatt- & Gutscheincodes"
                  context="In Videos oder Beschreibungen verteilte Codes — die Wand unten zeigt sie."
                  tone="good"
                />
              </StatGrid>
            </section>

            {topSponsorBars.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Größte Sponsoren</span></div>
                <p className="k-card-note">
                  Wer kauft sich am häufigsten in die Smart-Home-Szene ein — gezählt nach Videos mit einem
                  Werbeblock dieser Marke.
                </p>
                <HBars data={topSponsorBars} />
              </section>
            )}

            {sponsors.codes.length > 0 && (
              <section className="k-card">
                <div className="k-card-h">
                  <span>Die Rabattcode-Wand</span>
                  <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(sponsors.totals.discountCodes)} Codes erfasst</span>
                </div>
                <p className="k-card-note">
                  Promo- und Gutscheincodes aus Videos und Beschreibungen. Ob sie noch gelten, steht auf einem
                  anderen Blatt.
                </p>
                <div className="k-codes">
                  {sponsors.codes.slice(0, 36).map((c, i) => (
                    <Link key={i} href={`/kiosk/v/${c.videoId}`} className="k-code">
                      <span className="k-code-code">{c.code}</span>
                      <span className="k-code-meta">
                        {c.brand ?? c.channelTitle ?? "—"}
                        {DISCOUNT_LABEL[c.type] ? ` · ${DISCOUNT_LABEL[c.type]}` : ""}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <div className="k-grid-2">
              {placementBars.length > 0 && (
                <section className="k-card">
                  <div className="k-card-h"><span>Wo sitzt die Werbung?</span></div>
                  <p className="k-card-note">
                    Position der Werbeblöcke im Video. Mid-Roll mitten im Video gilt als am wenigsten überspringbar.
                  </p>
                  <CompareBars data={placementBars} fmt={fmtNum} />
                </section>
              )}
              {selfPromoBars.length > 0 && (
                <section className="k-card">
                  <div className="k-card-h"><span>Eigenwerbung der Creator</span></div>
                  <p className="k-card-note">
                    Kein bezahlter Sponsor, sondern der Creator selbst: Mitgliedschaft, Merch, Patreon &amp; Co.
                  </p>
                  <CompareBars data={selfPromoBars} fmt={fmtNum} />
                </section>
              )}
            </div>

            {sponsors.perChannel.length > 0 && (
              <section className="k-card">
                <div className="k-card-h"><span>Wer nimmt am meisten Werbung?</span></div>
                <p className="k-card-note">
                  Anteil gesponserter Videos je Kanal (mind. 3 analysierte Videos). Antippen öffnet den Kanal.
                </p>
                <div className="k-bars">
                  {sponsors.perChannel.map((c) => (
                    <Link key={c.channelId} href={`/kiosk/c/${c.channelId}`} className="k-bar-row">
                      <span className="k-bar-label">{c.title ?? c.channelId}</span>
                      <span className="k-bar-track">
                        <span className="k-bar-fill" style={{ width: `${(c.sponsoredPct / maxPct) * 100}%` }} />
                      </span>
                      <span className="k-bar-val">
                        {Math.round(c.sponsoredPct)}% · {c.sponsored}/{c.analyzed}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="k-card">
              <div className="k-card-h"><span>Wie werblich sind die Videos?</span></div>
              <p className="k-card-note">
                Verteilung des Verkaufsdrucks (0 = rein redaktionell, 5 = Dauerwerbesendung) über alle
                analysierten Videos.
              </p>
              <BarsV data={ciBars} height={180} fmt={fmtNum} />
            </section>
          </>
        );
      })()}

      {tab === "spiel" && <VariantGuess rounds={guessRounds} />}
    </div>
  );
}
