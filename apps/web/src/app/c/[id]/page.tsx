import { api } from "@/lib/api";
import { fmtShort, fmtDuration, fmtRelative, fmtNum } from "@/lib/fmt";
import { notFound } from "next/navigation";
import { PhraseList } from "@/components/PhraseList";
import { Fingerprint } from "@/components/Fingerprint";
import { Sparkline } from "@/components/Sparkline";
import { Section, PageNav } from "@/components/Section";
import { PublishHeatmap, DOW_LABELS } from "@/components/PublishHeatmap";
import { PublishingDetail } from "@/components/PublishingDetail";
import { ChannelVideosTable } from "./ChannelVideosTable";
import { ThumbnailMap } from "@/app/netzwerk/thumbnails/ThumbnailMap";
import { ThumbnailStats } from "@/app/netzwerk/thumbnails/ThumbnailStats";
import { EmbeddedGraph } from "@/app/netzwerk/EmbeddedGraph";

export const dynamic = "force-dynamic";

export default async function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, analysis, commentsAnalysis, thumbGraph, brandGraph, termGraph] = await Promise.all([
    api.channel(id),
    api.channelAnalysis(id),
    api.channelCommentsAnalysis(id),
    api.graph(`thumbnails:${id}`),
    api.graph(`brands:${id}`),
    api.graph(`transcript_terms:${id}`),
  ]);
  const thumbOk = thumbGraph.status === "ok" && thumbGraph.nodes.length > 0;
  if (!("channel" in data) || !data.channel) notFound();
  const { channel, videos, subscriberSeries, publishing, publishingDetail } = data;

  const latestSubs = subscriberSeries[0]?.subscribers ?? null;
  const analysisOk = analysis.status === "ok";
  const commentsOk = commentsAnalysis.status === "ok";
  const a = analysisOk ? analysis.data : null;
  const c = commentsOk ? commentsAnalysis.data : null;

  const nav = [
    { id: "uebersicht", label: "Übersicht" },
    ...(publishing && publishing.n > 0 ? [{ id: "publishing", label: "Publishing" }] : []),
    ...(analysisOk ? [
      { id: "sprache", label: "Sprache" },
      { id: "stil", label: "Stil & Register" },
      { id: "marke", label: "Marke & Phrasen" },
    ] : []),
    ...(commentsOk ? [
      { id: "community", label: "Community" },
    ] : []),
    ...(thumbOk ? [{ id: "thumbnails", label: "Thumbnails" }] : []),
    { id: "marken", label: "Marken" },
    { id: "themen", label: "Themen" },
    { id: "videos", label: `Videos (${videos.length})` },
  ];

  return (
    <>
      <div className="page-head">
        <h1>{channel.title ?? "(unbekannt)"}</h1>
        <span className="sub">
          {channel.handle ?? channel.id}
          {" · "}
          {fmtShort(latestSubs)} Abos
          {" · "}
          {videos.length} erfasste Videos
        </span>
      </div>
      <PageNav items={nav} />

      <Section id="uebersicht" title="Übersicht" open>
        <div className="kv">
          <div className="k">ID</div>
          <div className="v">{channel.id}</div>
          <div className="k">Handle</div>
          <div className="v">{channel.handle ?? "-"}</div>
          <div className="k">Abonnenten</div>
          <div className="v">{fmtShort(latestSubs)}</div>
          <div className="k">erfasste Videos</div>
          <div className="v">{videos.length}</div>
        </div>
      </Section>

      {publishing && publishing.n > 0 && (
        <Section
          id="publishing"
          title="Veröffentlichungs-Heatmap"
          count={`Peak: ${DOW_LABELS[publishing.peakDow - 1]} ${String(publishing.peakHour).padStart(2, "0")}:00`}
          open
        >
          <PublishHeatmap
            cells={publishing.heatmap}
            n={publishing.n}
            peakDow={publishing.peakDow}
            peakHour={publishing.peakHour}
          />
          {publishingDetail && publishingDetail.n > 0 && <PublishingDetail data={publishingDetail} />}
        </Section>
      )}

      {!analysisOk ? (
        <Section title="Sprach-Analyse" hint="Aggregat-Analyse noch nicht erstellt (braucht ein paar Transkripte) — in einer Minute neu laden.">
          <span />
        </Section>
      ) : (
        <>
          <Section
            id="sprache"
            title="Sprach-Analyse"
            count={`${a!.videoCount} Videos · ${(a!.totalDurationSeconds / 3600).toFixed(1)}h`}
            open
          >
            <div className="cols-4">
              <div className="stat-card">
                <div className="v">{fmtNum(a!.videoCount)}</div>
                <div className="l">analysierte Videos</div>
              </div>
              <div className="stat-card">
                <div className="v">{fmtNum(a!.totalTokens)}</div>
                <div className="l">Token gesamt</div>
              </div>
              <div className="stat-card">
                <div className="v">{fmtNum(a!.vocabularySize)}</div>
                <div className="l">eindeutige Wörter</div>
              </div>
              <div className="stat-card">
                <div className="v">{(a!.totalDurationSeconds / 3600).toFixed(1)}h</div>
                <div className="l">gesprochene Zeit</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.avgWordsPerMinute ? a!.avgWordsPerMinute.toFixed(0) : "-"}</div>
                <div className="l">ø Wörter / Min</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.avgFillerRate ? a!.avgFillerRate.toFixed(1) : "-"}</div>
                <div className="l">ø Füllwortrate</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.avgMtld ? a!.avgMtld.toFixed(0) : "-"}</div>
                <div className="l">ø MTLD</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.avgLexicalDensity ? (a!.avgLexicalDensity * 100).toFixed(0) + "%" : "-"}</div>
                <div className="l">ø lex. Dichte</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.ctaPerVideo.toFixed(1)}</div>
                <div className="l">CTAs / Video</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.sponsorVideoCount}</div>
                <div className="l">Sponsor-Videos</div>
              </div>
              <div className="stat-card">
                <div className="v">{a!.questionMarksPerVideo.toFixed(1)}</div>
                <div className="l">Fragen / Video</div>
              </div>
              <div className="stat-card">
                <div className="v">{(a!.englishMixRatio * 100).toFixed(1)}%</div>
                <div className="l">Englisch-Anteil</div>
              </div>
            </div>

            <h3>Wortschatz-Wachstum (Veröffentlichungsreihenfolge)</h3>
            {(() => {
              const growthValues = a!.vocabularyGrowth.map((g) => g.cumulativeUnique);
              if (growthValues.length === 0) return <p className="empty">keine Daten</p>;
              return (
                <>
                  <Sparkline values={growthValues} height={50} />
                  <div className="note">
                    kumulative eindeutige Inhaltswörter · final: {fmtNum(growthValues[growthValues.length - 1] ?? 0)}
                    {" · "}neue / weggefallene Wörter (5 neueste vs 5 älteste): +{a!.recentVsOldNewTokens.recentOnly} / −{a!.recentVsOldNewTokens.oldOnly}
                  </div>
                </>
              );
            })()}
          </Section>

          <Section id="stil" title="Stil-Fingerabdruck & Register" count={a!.registerLabel}>
            <div className="cols-2">
              <div>
                <h3>Fingerabdruck</h3>
                <Fingerprint
                  data={[
                    { label: "Tempo", value: a!.styleFingerprint.pace, display: a!.avgWordsPerMinute ? `${a!.avgWordsPerMinute.toFixed(0)} wpm` : "-" },
                    { label: "Wortschatz-Vielfalt", value: a!.styleFingerprint.diversity, display: a!.avgMtld ? a!.avgMtld.toFixed(0) : "-" },
                    { label: "Füllwortrate", value: a!.styleFingerprint.fillers, display: a!.avgFillerRate ? a!.avgFillerRate.toFixed(0) + "/1k" : "-" },
                    { label: "Förmlichkeit (Sie)", value: a!.styleFingerprint.formality, display: (a!.styleFingerprint.formality * 100).toFixed(0) + "%" },
                    { label: "Stimmungs-Tendenz", value: Math.max(0, a!.styleFingerprint.sentimentTilt + 1) / 2, display: a!.avgSentimentScore ? a!.avgSentimentScore.toFixed(1) : "-" },
                    { label: "Fragestil", value: a!.styleFingerprint.questionDensity, display: a!.questionMarksPerVideo.toFixed(1) + "/Vid" },
                    { label: "Englisch-Anteil", value: a!.styleFingerprint.englishMix, display: (a!.englishMixRatio * 100).toFixed(1) + "%" },
                  ]}
                />
                <div className="note">
                  Register: <span className="label">{a!.registerLabel}</span>
                  {" · "}Wortschatz-Konstanz: {(a!.vocabConsistency * 100).toFixed(0)}%
                  {" · "}Titel↔Transkript-Überlappung: {(a!.titleTranscriptOverlap * 100).toFixed(0)}%
                </div>
              </div>
              <div>
                <h3>Pronomen-Profil (du vs Sie)</h3>
                <div className="phrase-list">
                  <div className="row"><span className="ph">du (informell)</span><span className="n">{a!.pronounProfile.du}</span></div>
                  <div className="row"><span className="ph">Sie (förmlich)</span><span className="n">{a!.pronounProfile.siePolite}</span></div>
                  <div className="row"><span className="ph">ich (1. Sg)</span><span className="n">{a!.pronounProfile.ich}</span></div>
                  <div className="row"><span className="ph">wir (1. Pl)</span><span className="n">{a!.pronounProfile.wir}</span></div>
                  <div className="row"><span className="ph">ihr (2. Pl)</span><span className="n">{a!.pronounProfile.ihrPlural}</span></div>
                </div>

                <h3>CTA-Profil</h3>
                <div className="phrase-list">
                  <div className="row"><span className="ph">abonnieren</span><span className="n">{a!.ctaProfile.subscribe}</span></div>
                  <div className="row"><span className="ph">liken</span><span className="n">{a!.ctaProfile.like}</span></div>
                  <div className="row"><span className="ph">kommentieren</span><span className="n">{a!.ctaProfile.comment}</span></div>
                  <div className="row"><span className="ph">Glocke</span><span className="n">{a!.ctaProfile.bell}</span></div>
                  <div className="row"><span className="ph">teilen</span><span className="n">{a!.ctaProfile.share}</span></div>
                  <div className="row"><span className="ph">Link in Beschreibung</span><span className="n">{a!.ctaProfile.link}</span></div>
                </div>
              </div>
            </div>
          </Section>

          <Section id="marke" title="Marke, Wortschatz & Floskeln">
            <Section title="Top-Entitäten (Großgeschriebene, kanalweit)" count={a!.topCapitalizedEntities.length}>
              <PhraseList
                items={a!.topCapitalizedEntities.map((e) => ({ phrase: e.word, n: e.videos, total: e.total }))}
              />
              <div className="note">Spalten: in wie vielen Videos · Erwähnungen gesamt</div>
            </Section>

            <Section title="Marken-Wortschatz" count={a!.brandTokens.length}>
              <PhraseList
                items={a!.brandTokens.map((b) => ({ token: b.token, n: b.videos, total: b.total }))}
                field="token"
              />
            </Section>

            <Section title="Marken-Phrasen" count={a!.brandPhrases.length}>
              <PhraseList items={a!.brandPhrases.map((b) => ({ phrase: b.phrase, n: b.videos, total: b.total }))} />
            </Section>

            <Section title="Füllwort-Profil" count={a!.fillerProfile.length}>
              <PhraseList items={a!.fillerProfile.map((f) => ({ phrase: f.filler, n: f.total }))} />
            </Section>

            <Section title="Häufige Wortpaare (kanalweit)" count={a!.topChannelCoOccurrence.length}>
              <div className="phrase-list">
                {a!.topChannelCoOccurrence.map((p, i) => (
                  <div className="row" key={i}>
                    <span className="pair">
                      {p.a} <span className="sep">↔</span> {p.b}
                    </span>
                    <span className="n">{p.n}</span>
                  </div>
                ))}
              </div>
            </Section>

            {a!.sponsorVideos.length > 0 && (
              <Section title="Vermutete Sponsor-/Promo-Videos" count={a!.sponsorVideoCount}>
                <table>
                  <thead>
                    <tr>
                      <th>Video</th>
                      <th className="n">Sponsor-Erwähnungen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a!.sponsorVideos.map((v) => (
                      <tr key={v.videoId}>
                        <td><a href={`/v/${v.videoId}`}>{v.title ?? v.videoId}</a></td>
                        <td className="n">{v.mentionCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Section>
            )}

            <Section title="Hapax-Spitzenreiter (meiste Einzelnennungen)" count={a!.hapaxLeaders.length}>
              {a!.hapaxLeaders.length === 0 ? <p className="empty">keine</p> : (
                <table>
                  <thead>
                    <tr>
                      <th>Video</th>
                      <th className="n">Hapax-Anzahl</th>
                      <th className="n">Hapax-Anteil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a!.hapaxLeaders.map((h) => (
                      <tr key={h.videoId}>
                        <td><a href={`/v/${h.videoId}`}>{h.title ?? h.videoId}</a></td>
                        <td className="n">{h.hapaxCount}</td>
                        <td className="n dim">{(h.hapaxRatio * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Section>

            <Section title="Markanteste Phrasen pro Video (tf-idf)" count={a!.distinctivePerVideo.length}>
              {a!.distinctivePerVideo.length === 0 ? <p className="empty">keine</p> : (
                <table>
                  <thead>
                    <tr>
                      <th>Video</th>
                      <th>markanteste Phrasen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a!.distinctivePerVideo.map((d) => (
                      <tr key={d.videoId}>
                        <td><a href={`/v/${d.videoId}`}>{d.title ?? d.videoId}</a></td>
                        <td className="dim">
                          {d.topPhrases.map((p) => `${p.phrase} (${p.score.toFixed(1)})`).join(" · ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Section>
          </Section>
        </>
      )}

      {!commentsOk ? (
        <Section title="Community-Analyse" hint="Community-Analyse noch nicht bereit — in einer Minute neu laden.">
          <span />
        </Section>
      ) : (
        <Section
          id="community"
          title="Community-Analyse"
          count={`${fmtNum(c!.totalComments)} Kommentare · ${fmtNum(c!.uniqueCommenters)} Personen`}
        >
          <div className="cols-4">
            <div className="stat-card">
              <div className="v">{fmtNum(c!.totalComments)}</div>
              <div className="l">Kommentare gesamt</div>
            </div>
            <div className="stat-card">
              <div className="v">{fmtNum(c!.fetchedReplies)}</div>
              <div className="l">Antworten ({c!.creatorReplies ?? 0} vom Creator)</div>
            </div>
            <div className="stat-card">
              <div className="v">{fmtNum(c!.uniqueCommenters)}</div>
              <div className="l">eindeutige Personen</div>
            </div>
            <div className="stat-card">
              <div className="v">{c!.avgCommentsPerVideo.toFixed(0)}</div>
              <div className="l">ø / Video</div>
            </div>
            <div className="stat-card">
              <div className="v">{c!.heartedCount}</div>
              <div className="l">Creator-Herzen</div>
            </div>
            <div className="stat-card">
              <div className="v">{c!.questionRate.toFixed(0)}%</div>
              <div className="l">sind Fragen</div>
            </div>
            <div className="stat-card">
              <div className="v">{c!.positivePct.toFixed(0)}/{c!.negativePct.toFixed(0)}%</div>
              <div className="l">positiv / negativ</div>
            </div>
            <div className="stat-card">
              <div className="v">{c!.topSuperfans.length}</div>
              <div className="l">Superfans (≥2 Videos)</div>
            </div>
            <div className="stat-card">
              <div className="v">{fmtNum(c!.totalLikes)}</div>
              <div className="l">Likes gesamt</div>
            </div>
          </div>

          <Section title="Publikums-Absichten (pro 100 Kommentare)" open>
            <div className="phrase-list" style={{ maxWidth: 720 }}>
              {([
                ["Content-Wünsche", c!.intentsTotal.contentRequest, c!.intentsRatePer100.contentRequest],
                ["How-to-Fragen", c!.intentsTotal.howToQuestion, c!.intentsRatePer100.howToQuestion],
                ["Produkt-/Modellfragen", c!.intentsTotal.productInquiry, c!.intentsRatePer100.productInquiry],
                ["Kaufabsicht / Bezugsquelle", c!.intentsTotal.purchaseIntent, c!.intentsRatePer100.purchaseIntent],
                ["Vergleiche", c!.intentsTotal.comparison, c!.intentsRatePer100.comparison],
                ["Lob", c!.intentsTotal.praise, c!.intentsRatePer100.praise],
                ["Dank", c!.intentsTotal.gratitude, c!.intentsRatePer100.gratitude],
                ["Enttäuschung", c!.intentsTotal.disappointment, c!.intentsRatePer100.disappointment],
                ["Korrektur / Faktencheck", c!.intentsTotal.correction, c!.intentsRatePer100.correction],
                ["Fan-Zugehörigkeit", c!.intentsTotal.affiliation, c!.intentsRatePer100.affiliation],
              ] as [string, number, number][]).map(([label, total, rate]) => {
                const pct = Math.min(100, rate);
                return (
                  <div className="row" key={label}>
                    <span className="ph">{label}</span>
                    <span className="n">
                      {fmtNum(total)} <span style={{ color: "var(--fg-mute)" }}>({rate.toFixed(1)}/100)</span>
                    </span>
                    <div className="bar" style={{ width: 60 }}>
                      <div className="fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="Sprache der Community: Entitäten, Phrasen, Emojis, @Erwähnungen">
            <div className="cols-2">
              <div>
                <h3>Top-Entitäten (worüber das Publikum spricht)</h3>
                <PhraseList
                  items={c!.topEntities.slice(0, 20).map((e) => ({ phrase: e.word, n: e.videos, total: e.total }))}
                />
                <div className="note">in wie vielen Videos · Erwähnungen gesamt</div>
              </div>
              <div>
                <h3>Top-Phrasen</h3>
                <PhraseList
                  items={c!.topBrandPhrases.slice(0, 20).map((b) => ({ phrase: b.phrase, n: b.videos, total: b.total }))}
                />
              </div>
            </div>
            <div className="cols-2" style={{ marginTop: 12 }}>
              <div>
                <h3>Top-Emojis</h3>
                <div className="phrase-list">
                  {c!.topEmojis.length === 0 ? <p className="empty">keine</p> :
                    c!.topEmojis.slice(0, 15).map((e, i) => (
                      <div className="row" key={i}>
                        <span className="ph" style={{ fontSize: 16 }}>{e.emoji}</span>
                        <span className="n">{e.n}</span>
                      </div>
                    ))
                  }
                </div>
              </div>
              <div>
                <h3>Top-@Erwähnungen</h3>
                {c!.topMentions.length === 0 ? <p className="empty">keine</p> :
                  <PhraseList items={c!.topMentions.map((m) => ({ phrase: "@" + m.handle, n: m.n })).slice(0, 15)} />
                }
              </div>
            </div>
          </Section>

          <Section title="Superfans (≥2 Videos kommentiert)" count={c!.topSuperfans.length}>
            {c!.topSuperfans.length === 0 ? <p className="empty">keine</p> : (
              <table>
                <thead>
                  <tr>
                    <th>Kommentierende</th>
                    <th className="n">Videos</th>
                    <th className="n">Kommentare</th>
                    <th className="n">Likes</th>
                  </tr>
                </thead>
                <tbody>
                  {c!.topSuperfans.map((f) => (
                    <tr key={f.author + (f.channelId ?? "")}>
                      <td>{f.author}</td>
                      <td className="n">{f.videos}</td>
                      <td className="n">{f.comments}</td>
                      <td className="n dim">{fmtNum(f.totalLikes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section title="Videos mit den meisten Fragen / Lob / Kritik">
            <div className="cols-3">
              <div>
                <h3>Meiste Fragen</h3>
                {c!.videosByQuestions.length === 0 ? <p className="empty">keine</p> : (
                  <table>
                    <thead><tr><th>Video</th><th className="n">?</th></tr></thead>
                    <tbody>
                      {c!.videosByQuestions.slice(0, 10).map((v) => (
                        <tr key={v.videoId}>
                          <td><a href={`/v/${v.videoId}`}>{v.title ?? v.videoId}</a></td>
                          <td className="n">{v.questionCount} <span className="dim">({v.questionRate.toFixed(0)}%)</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div>
                <h3>Meistes Lob</h3>
                {c!.videosByPraise.length === 0 ? <p className="empty">keine</p> : (
                  <table>
                    <thead><tr><th>Video</th><th className="n">★</th></tr></thead>
                    <tbody>
                      {c!.videosByPraise.slice(0, 10).map((v) => (
                        <tr key={v.videoId}>
                          <td><a href={`/v/${v.videoId}`}>{v.title ?? v.videoId}</a></td>
                          <td className="n">{v.praiseCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div>
                <h3>Meiste Kritik</h3>
                {c!.videosByCritique.length === 0 ? <p className="empty">keine</p> : (
                  <table>
                    <thead><tr><th>Video</th><th className="n">!</th></tr></thead>
                    <tbody>
                      {c!.videosByCritique.slice(0, 10).map((v) => (
                        <tr key={v.videoId}>
                          <td><a href={`/v/${v.videoId}`}>{v.title ?? v.videoId}</a></td>
                          <td className="n">{v.critiqueCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </Section>

          {c!.videosByPurchase.length > 0 && (
            <Section title="Videos mit stärkster Kaufabsicht" count={c!.videosByPurchase.length}>
              <table>
                <thead>
                  <tr>
                    <th>Video</th>
                    <th className="n">Kaufsignale</th>
                  </tr>
                </thead>
                <tbody>
                  {c!.videosByPurchase.slice(0, 10).map((v) => (
                    <tr key={v.videoId}>
                      <td><a href={`/v/${v.videoId}`}>{v.title ?? v.videoId}</a></td>
                      <td className="n">{v.purchaseSignals}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          )}

          <Section title="Beliebteste Kommentare im Kanal" count={c!.topLikedComments.length}>
            {c!.topLikedComments.length === 0 ? <p className="empty">keine</p> : (
              <div>
                {c!.topLikedComments.slice(0, 10).map((cm, i) => (
                  <div className="comment-row" key={i}>
                    <div className="meta">
                      {fmtNum(cm.likes)} ♥
                      {cm.isHearted ? <div style={{ color: "var(--accent)" }}>Creator ♥</div> : null}
                    </div>
                    <div className="author">
                      {cm.author ?? "(anonym)"}
                      <div className="meta">
                        <a href={`/v/${cm.videoId}`}>{cm.videoTitle ?? cm.videoId}</a>
                      </div>
                    </div>
                    <div className="body">{cm.text}</div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </Section>
      )}

      {thumbGraph.status === "ok" && thumbGraph.nodes.length > 0 ? (
        <Section id="thumbnails" title="Thumbnail-Karte & Bildmerkmale" count={thumbGraph.nodes.length} open>
          <ThumbnailMap data={thumbGraph} />
          <ThumbnailStats channelId={id} />
        </Section>
      ) : (
        <Section id="thumbnails" title="Thumbnail-Karte & Bildmerkmale" hint="Thumbnails dieses Kanals werden noch analysiert — in ein paar Minuten neu laden.">
          <span />
        </Section>
      )}

      <EmbeddedGraph id="marken" title="Marken & Produkte (in diesem Kanal)" data={brandGraph} weightLabel="gemeinsame Videos" />
      <EmbeddedGraph id="themen" title="Themen-Map (in diesem Kanal)" data={termGraph} weightLabel="gemeinsame Videos" />

      <Section id="videos" title="Videos" count={videos.length}>
        {videos.length === 0 ? <p className="empty">Noch keine Videos entdeckt.</p> : (
          <ChannelVideosTable rows={videos} />
        )}
      </Section>
    </>
  );
}
