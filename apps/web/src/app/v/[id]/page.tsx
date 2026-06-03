import { api } from "@/lib/api";
import { fmtDuration, fmtRelative, fmtTs, fmtNum } from "@/lib/fmt";
import { notFound } from "next/navigation";
import { PhraseList } from "@/components/PhraseList";
import { Sparkline } from "@/components/Sparkline";
import { Section, PageNav } from "@/components/Section";
import { TitleHistoryTable, ViewHistoryTable } from "./VideoTables";

export const dynamic = "force-dynamic";

function thumbHref(storagePath: string): string {
  const idx = storagePath.replace(/\\/g, "/").lastIndexOf("/thumbs/");
  if (idx < 0) {
    const parts = storagePath.replace(/\\/g, "/").split("/");
    const file = parts.slice(-2).join("/");
    return `/thumbs/${file}`;
  }
  return storagePath.replace(/\\/g, "/").slice(idx);
}

export default async function VideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, transcript, analysis, commentsResp, commentsAnalysis] = await Promise.all([
    api.video(id),
    api.transcript(id),
    api.videoAnalysis(id),
    api.videoComments(id),
    api.videoCommentsAnalysis(id),
  ]);
  if (!("video" in data) || !data.video) notFound();
  const { video, titles, thumbnails, variants, stats } = data;

  const canonical = titles.find((t) => t.isCanonical);
  const latest = stats[0];
  const thumbsById = new Map(thumbnails.map((t) => [t.id, t]));
  const titlesById = new Map(titles.map((t) => [t.id, t]));

  const longestWordTs = new Map<string, number>();
  if (transcript.status === "ok" && analysis.status === "ok" && analysis.data.longestWords?.length) {
    const targets = new Map<string, string>();
    for (const w of analysis.data.longestWords as Array<{ word: string; len: number }>) {
      targets.set(w.word.toLowerCase(), w.word);
    }
    for (const seg of transcript.segments) {
      if (targets.size === 0) break;
      const t = (seg.text ?? "").toLowerCase();
      for (const [lower, original] of [...targets]) {
        if (t.includes(lower)) {
          longestWordTs.set(original, Math.max(0, Math.floor(seg.start ?? 0)));
          targets.delete(lower);
        }
      }
    }
  }

  const analysisOk = analysis.status === "ok";
  const commentsAnalysisOk = commentsAnalysis.status === "ok";
  const a = analysisOk ? analysis.data : null;
  const ca = commentsAnalysisOk ? commentsAnalysis.data : null;

  const nav = [
    { id: "uebersicht", label: "Übersicht" },
    { id: "varianten", label: `Varianten (${variants.length})` },
    ...(analysisOk ? [{ id: "sprache", label: "Sprach-Analyse" }] : []),
    ...(commentsAnalysisOk ? [{ id: "community", label: "Kommentar-Analyse" }] : []),
    ...(commentsResp.status === "ok" ? [{ id: "kommentare", label: `Kommentare (${commentsResp.totalFetched})` }] : []),
    ...(transcript.status === "ok" ? [{ id: "transkript", label: "Transkript" }] : []),
    { id: "verlauf", label: "Aufruf-Verlauf" },
  ];

  return (
    <>
      <div className="page-head">
        <h1>{canonical?.title ?? video.id}</h1>
        <span className="sub">
          <a href={`/c/${video.channelId}`}>{video.channelId}</a>
          {" · "}{fmtNum(latest?.views ?? null)} Aufrufe
          {" · "}{fmtDuration(video.durationS)}
          {" · "}<a href={`https://youtu.be/${video.id}`} target="_blank">↗ YouTube</a>
        </span>
      </div>
      <PageNav items={nav} />

      <Section id="uebersicht" title="Übersicht" open>
        <div className="kv">
          <div className="k">Video-ID</div>
          <div className="v">{video.id} <a href={`https://youtu.be/${video.id}`} target="_blank">↗</a></div>
          <div className="k">Kanal</div>
          <div className="v"><a href={`/c/${video.channelId}`}>{video.channelId}</a></div>
          <div className="k">veröffentlicht</div>
          <div className="v">{fmtTs(video.publishedAt)}</div>
          <div className="k">Dauer</div>
          <div className="v">{fmtDuration(video.durationS)}</div>
          <div className="k">Tier</div>
          <div className="v">{video.tier}</div>
          <div className="k">Aufrufe (aktuell)</div>
          <div className="v">{fmtNum(latest?.views ?? null)}</div>
          <div className="k">zuletzt abgefragt</div>
          <div className="v">{fmtRelative(video.lastPolledAt)}</div>
        </div>
      </Section>

      <Section id="varianten" title="A/B-Varianten, Titel & Thumbnails" count={`${variants.length} Var · ${titles.length} Titel · ${thumbnails.length} Thumbs`}>
        <Section title="Aktive Varianten-Bündel" count={variants.length} open={variants.length > 0}>
          {variants.length === 0 ? <p className="empty">Noch keine A/B-Varianten beobachtet.</p> : (
            <div className="variants">
              {variants.map((vv) => {
                const t = titlesById.get(vv.titleId);
                const th = thumbsById.get(vv.thumbnailId);
                return (
                  <div className="variant" key={vv.id}>
                    {th && (
                      <a href={thumbHref(th.storagePath)} target="_blank">
                        <img src={thumbHref(th.storagePath)} alt="" />
                      </a>
                    )}
                    <div className="meta">
                      <span className="slot">Slot {vv.customSlot ?? "default"}</span>
                      <span className="stats">{vv.observationN}× gesehen · zuerst {fmtRelative(vv.firstSeenAt)}</span>
                      <div className="title">{t?.title ?? "(unbekannt)"}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Titel-Verlauf" count={titles.length}>
          {titles.length === 0 ? <p className="empty">Noch keine Titel erfasst.</p> : (
            <TitleHistoryTable rows={titles} />
          )}
        </Section>

        <Section title="Thumbnail-Verlauf" count={thumbnails.length}>
          {thumbnails.length === 0 ? <p className="empty">Noch keine Thumbnails erfasst.</p> : (
            <div className="thumb-strip">
              {thumbnails.map((t) => (
                <a key={t.id} href={thumbHref(t.storagePath)} target="_blank" title={`Slot ${t.customSlot ?? "default"} · ${fmtRelative(t.firstSeenAt)}`}>
                  <img src={thumbHref(t.storagePath)} alt="" />
                </a>
              ))}
            </div>
          )}
        </Section>
      </Section>

      {!analysisOk ? (
        <Section title="Sprach-Analyse" hint={
          analysis.status === "not_ready"
            ? transcript.status === "ok"
              ? "Transkript erfasst, Analyse läuft — gleich neu laden."
              : transcript.status === "unavailable"
                ? "Kein Transkript für dieses Video verfügbar."
                : "Transkript noch nicht abgerufen — in einer Minute neu laden."
            : "Analyse nicht verfügbar."
        }>
          <span />
        </Section>
      ) : (
        <Section id="sprache" title="Sprach-Analyse" count={`${fmtNum(a!.tokenCount)} Tokens`} open>
          {(() => {
            const sentLabel = a!.sentiment.score > 0 ? "positiv" : a!.sentiment.score < 0 ? "negativ" : "neutral";
            const sld = a!.sentenceLengthDistribution;
            const sldMax = Math.max(sld.short, sld.medium, sld.long, sld.veryLong, 1);
            return (
              <>
                <div className="cols-4">
                  <div className="stat-card"><div className="v">{fmtNum(a!.tokenCount)}</div><div className="l">Tokens</div></div>
                  <div className="stat-card"><div className="v">{fmtNum(a!.uniqueTokens)}</div><div className="l">Wortschatz</div></div>
                  <div className="stat-card"><div className="v">{a!.wordsPerMinute ? a!.wordsPerMinute.toFixed(0) : "-"}</div><div className="l">Wörter / Min</div></div>
                  <div className="stat-card"><div className="v">{a!.mtld.toFixed(0)}</div><div className="l">MTLD</div></div>
                  <div className="stat-card"><div className="v">{(a!.lexicalDensity * 100).toFixed(0)}%</div><div className="l">lex. Dichte</div></div>
                  <div className="stat-card"><div className="v">{a!.shannonEntropy.toFixed(2)}</div><div className="l">Entropie (Bits)</div></div>
                  <div className="stat-card"><div className="v">{a!.fleschGerman != null ? a!.fleschGerman.toFixed(0) : "-"}</div><div className="l">Flesch (DE)</div></div>
                  <div className="stat-card"><div className="v">{a!.avgSentenceLengthWords.toFixed(1)}</div><div className="l">ø Satz (Wörter)</div></div>
                  <div className="stat-card"><div className="v">{a!.fillerRate.toFixed(1)}</div><div className="l">Füllwörter/1k</div></div>
                  <div className="stat-card"><div className="v">{a!.sentiment.score} <span style={{ color: "var(--fg-dim)", fontSize: 11 }}>({sentLabel})</span></div><div className="l">Stimmung</div></div>
                  <div className="stat-card"><div className="v">{a!.questionMarks}</div><div className="l">Fragen ({a!.questionDensityPer100Sent.toFixed(0)}/100 Sätze)</div></div>
                  <div className="stat-card"><div className="v">{a!.ctas.total}</div><div className="l">CTAs ({a!.sponsorMentionCount} Sponsor)</div></div>
                </div>

                <Section title="Verläufe: Sprechtempo & Stimmung über Zeit" open>
                  <div className="cols-2">
                    <div>
                      <h3>Sprechtempo (Tokens/Min)</h3>
                      {a!.tokensPerMinute.length > 0 ? (
                        <>
                          <Sparkline values={a!.tokensPerMinute} height={40} />
                          <div className="note">
                            Mittel {a!.paceStats.meanWpm.toFixed(0)} · Abw {a!.paceStats.stdWpm.toFixed(0)} · min {a!.paceStats.minWpm} · max {a!.paceStats.maxWpm}
                          </div>
                        </>
                      ) : <p className="empty">keine Daten</p>}
                    </div>
                    <div>
                      <h3>Stimmung pro Minute</h3>
                      {a!.sentimentPerMinute.length > 0 ? (
                        <Sparkline values={a!.sentimentPerMinute.map((x) => Math.max(0, x + 50))} height={40} />
                      ) : <p className="empty">keine Daten</p>}
                    </div>
                  </div>
                </Section>

                <Section title="Register, CTAs & Satzlängen">
                  <div className="cols-3">
                    <div>
                      <h3>Pronomen</h3>
                      <div className="phrase-list">
                        <div className="row"><span className="ph">ich</span><span className="n">{a!.pronouns.ich}</span></div>
                        <div className="row"><span className="ph">du</span><span className="n">{a!.pronouns.du}</span></div>
                        <div className="row"><span className="ph">wir</span><span className="n">{a!.pronouns.wir}</span></div>
                        <div className="row"><span className="ph">ihr</span><span className="n">{a!.pronouns.ihrPlural}</span></div>
                        <div className="row"><span className="ph">Sie</span><span className="n">{a!.pronouns.siePolite}</span></div>
                      </div>
                      <div className="note">
                        du/Sie-Verhältnis: {a!.pronouns.duToSieRatio == null ? "∞ (nur du)" : a!.pronouns.duToSieRatio.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <h3>erkannte CTAs</h3>
                      <div className="phrase-list">
                        <div className="row"><span className="ph">abonnieren</span><span className="n">{a!.ctas.subscribe}</span></div>
                        <div className="row"><span className="ph">liken</span><span className="n">{a!.ctas.like}</span></div>
                        <div className="row"><span className="ph">kommentieren</span><span className="n">{a!.ctas.comment}</span></div>
                        <div className="row"><span className="ph">Glocke</span><span className="n">{a!.ctas.bell}</span></div>
                        <div className="row"><span className="ph">teilen</span><span className="n">{a!.ctas.share}</span></div>
                        <div className="row"><span className="ph">Link</span><span className="n">{a!.ctas.link}</span></div>
                      </div>
                    </div>
                    <div>
                      <h3>Satzlängen-Verteilung</h3>
                      <div className="histogram" style={{ marginTop: 6 }}>
                        {([
                          ["kurz (≤5)", sld.short],
                          ["mittel (6–12)", sld.medium],
                          ["lang (13–20)", sld.long],
                          ["sehr lang (>20)", sld.veryLong],
                        ] as [string, number][]).map(([label, v]) => (
                          <div key={label} style={{ textAlign: "center" }}>
                            <div className="col" style={{ height: `${(v / sldMax) * 50}px`, width: 28 }} />
                            <div style={{ fontSize: 10, color: "var(--fg-dim)", marginTop: 2 }}>{label}</div>
                            <div style={{ fontSize: 10, fontFamily: "ui-monospace, monospace" }}>{v}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Section>

                <Section title="Wörter: Unigramme / Bigramme / Trigramme">
                  <div className="cols-3">
                    <div><h3>Top-Wörter</h3><PhraseList items={a!.topUnigrams.slice(0, 18)} /></div>
                    <div><h3>Top-Bigramme</h3><PhraseList items={a!.topBigrams.slice(0, 18)} /></div>
                    <div><h3>Top-Trigramme</h3><PhraseList items={a!.topTrigrams.slice(0, 18)} /></div>
                  </div>
                </Section>

                <Section title="Floskeln, Wortpaare & Entitäten">
                  <div className="cols-3">
                    <div>
                      <h3>Floskeln (5-Gramme)</h3>
                      <PhraseList items={a!.catchphrases} />
                    </div>
                    <div>
                      <h3>häufigste Wortpaare</h3>
                      <div className="phrase-list">
                        {a!.coOccurrencePairs.length === 0 ? <p className="empty">keine</p> :
                          a!.coOccurrencePairs.map((p, i) => (
                            <div className="row" key={i}>
                              <span className="pair">{p.a} <span className="sep">↔</span> {p.b}</span>
                              <span className="n">{p.n}</span>
                            </div>
                          ))
                        }
                      </div>
                    </div>
                    <div>
                      <h3>Entitäten (Großgeschriebene)</h3>
                      <PhraseList items={a!.topCapitalized.map((t) => ({ phrase: t.word, n: t.n })).slice(0, 18)} />
                      <div className="note">{a!.capitalizedUnique} eindeutig · {a!.capitalizedTotal} gesamt</div>
                    </div>
                  </div>
                </Section>

                <Section title="Füllwörter, Komposita, Hapax & Pausen">
                  <div className="cols-3">
                    <div>
                      <h3>Füllwörter / Disfluenzen</h3>
                      <PhraseList items={a!.topFillers} />
                      <div className="kv" style={{ marginTop: 8 }}>
                        <div className="k">Füllwörter gesamt</div><div className="v">{a!.fillerCount}</div>
                        <div className="k">gesprochene Zahlen</div><div className="v">{a!.numbersSpoken}</div>
                        <div className="k">gesprochene Preise</div><div className="v">{a!.pricesSpoken}</div>
                        <div className="k">gesprochene Prozente</div><div className="v">{a!.percentSpoken}</div>
                      </div>
                    </div>
                    <div>
                      <h3>Komposita / Lehnwörter / Hapax</h3>
                      <div className="kv">
                        <div className="k">lange Komposita (≥12 Zchn)</div><div className="v">{a!.longCompoundCount}</div>
                        <div className="k">Englisch / Lehnwörter</div><div className="v">{a!.loanwordsCount} ({(a!.loanwordsRatio * 100).toFixed(1)}%)</div>
                        <div className="k">Hapax (Einzelnennungen)</div><div className="v">{a!.hapaxCount} ({(a!.hapaxRatio * 100).toFixed(1)}%)</div>
                      </div>
                      {a!.longestWords.length > 0 && (
                        <>
                          <h3>längste Wörter</h3>
                          <div className="phrase-list">
                            {a!.longestWords.slice(0, 8).map((w, i) => {
                              const ts = longestWordTs.get(w.word);
                              return (
                                <div className="row" key={i}>
                                  <span className="ph">{w.word}</span>
                                  <span className="n">
                                    {ts != null ? (
                                      <a href={`https://youtu.be/${video.id}?t=${ts}s`} target="_blank" rel="noreferrer">{fmtDuration(ts)} ↗</a>
                                    ) : (w.len)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                    <div>
                      <h3>Pausen + Abschnitte</h3>
                      <div className="kv">
                        <div className="k">Pausen (≥1.5s)</div><div className="v">{a!.pauseStats.count}</div>
                        <div className="k">Median-Pause</div><div className="v">{a!.pauseStats.medianGapS.toFixed(1)}s</div>
                        <div className="k">längste Pause</div><div className="v">{a!.pauseStats.maxGapS.toFixed(1)}s</div>
                      </div>
                      {a!.pauseStats.longestGaps.length > 0 && (
                        <>
                          <h3>wahrscheinliche Abschnittsgrenzen</h3>
                          <div className="phrase-list">
                            {a!.pauseStats.longestGaps.map((g, i) => (
                              <div className="row" key={i}>
                                <span className="ph">{fmtDuration(Math.floor(g.atSecond))}</span>
                                <span className="n">{g.gapS.toFixed(1)}s Pause</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </Section>

                {a!.sponsorMentionCount > 0 && (
                  <Section title="Sponsor- / Promo-Treffer" count={a!.sponsorMentionCount}>
                    <div className="phrase-list">
                      {a!.sponsorSamples.map((s, i) => (
                        <div className="row" key={i} style={{ display: "block" }}>
                          <span className="meta" style={{ color: "var(--fg-mute)", marginRight: 8 }}>
                            {fmtDuration(Math.floor(s.start))}
                          </span>
                          <span>{s.text}</span>
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                <Section title="Anfang / Ende (Opener & Closer)">
                  <div className="kv">
                    <div className="k">erste 30 Wörter</div>
                    <div className="v" style={{ whiteSpace: "normal" }}>{a!.opener}</div>
                    <div className="k">letzte 30 Wörter</div>
                    <div className="v" style={{ whiteSpace: "normal" }}>{a!.closer}</div>
                  </div>
                </Section>
              </>
            );
          })()}
        </Section>
      )}

      {!commentsAnalysisOk ? (
        <Section title="Kommentar-Analyse" hint="Kommentar-Analyse noch nicht bereit — in einer Minute neu laden.">
          <span />
        </Section>
      ) : (
        <Section
          id="community"
          title="Kommentar-Analyse"
          count={`${fmtNum(ca!.commentCount)} Kommentare (${fmtNum(ca!.topLevelCount)} + ${fmtNum(ca!.fetchedReplies)} Antw.) · ${fmtNum(ca!.uniqueAuthors)} Personen`}
        >
          <div className="cols-4">
            <div className="stat-card"><div className="v">{fmtNum(ca!.commentCount)}</div><div className="l">analysiert</div></div>
            <div className="stat-card"><div className="v">{fmtNum(ca!.fetchedReplies)}</div><div className="l">Antworten ({ca!.creatorReplies ?? 0} vom Creator)</div></div>
            <div className="stat-card"><div className="v">{fmtNum(ca!.uniqueAuthors)}</div><div className="l">eindeutige Personen</div></div>
            <div className="stat-card"><div className="v">{fmtNum(ca!.totalLikes)}</div><div className="l">Likes gesamt ({ca!.medianLikes.toFixed(0)} Median)</div></div>
            <div className="stat-card"><div className="v">{ca!.heartedCount}</div><div className="l">vom Creator geherzt</div></div>
            <div className="stat-card"><div className="v">{ca!.questionRate.toFixed(0)}%</div><div className="l">sind Fragen</div></div>
            <div className="stat-card"><div className="v">{ca!.avgLength.toFixed(0)}W</div><div className="l">ø Länge (Median {ca!.medianLength.toFixed(0)}W)</div></div>
            <div className="stat-card"><div className="v">{ca!.positiveCount}/{ca!.negativeCount}</div><div className="l">positiv / negativ</div></div>
            <div className="stat-card"><div className="v">{ca!.paretoTopDecilePctOfLikes.toFixed(0)}%</div><div className="l">Likes der Top-10%</div></div>
          </div>

          <Section title="Was das Publikum interessiert (Absichts-Signale)" open>
            <div className="phrase-list" style={{ maxWidth: 720 }}>
              {([
                ["Content-Wünsche", ca!.intents.contentRequest, ca!.intentRates.contentRequest],
                ["How-to-Fragen", ca!.intents.howToQuestion, ca!.intentRates.howToQuestion],
                ["Produkt-/Modellfragen", ca!.intents.productInquiry, ca!.intentRates.productInquiry],
                ["Kaufabsicht / Bezugsquelle", ca!.intents.purchaseIntent, ca!.intentRates.purchaseIntent],
                ["Vergleich / Alternative", ca!.intents.comparison, ca!.intentRates.comparison],
                ["Lob", ca!.intents.praise, ca!.intentRates.praise],
                ["Dank", ca!.intents.gratitude, ca!.intentRates.gratitude],
                ["Enttäuschung", ca!.intents.disappointment, ca!.intentRates.disappointment],
                ["Korrektur / Faktencheck", ca!.intents.correction, ca!.intentRates.correction],
                ["Fan-Zugehörigkeit", ca!.intents.affiliation, ca!.intentRates.affiliation],
              ] as [string, number, number][]).map(([label, total, rate]) => {
                const pct = Math.min(100, rate) / 100 * 100;
                return (
                  <div className="row" key={label}>
                    <span className="ph">{label}</span>
                    <span className="n">{total} <span style={{ color: "var(--fg-mute)" }}>({rate.toFixed(1)}%)</span></span>
                    <div className="bar" style={{ width: 60 }}>
                      <div className="fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <Section title="Wörter in Kommentaren">
            <div className="cols-3">
              <div><h3>Top-Wörter</h3><PhraseList items={ca!.topUnigrams.slice(0, 18)} /></div>
              <div><h3>Top-Bigramme</h3><PhraseList items={ca!.topBigrams.slice(0, 18)} /></div>
              <div><h3>Top-Trigramme</h3><PhraseList items={ca!.topTrigrams.slice(0, 18)} /></div>
            </div>
          </Section>

          <Section title="Entitäten, Emojis & Erwähnungen">
            <div className="cols-3">
              <div>
                <h3>Entitäten</h3>
                <PhraseList items={ca!.topEntities.map((e) => ({ phrase: e.word, n: e.n })).slice(0, 18)} />
              </div>
              <div>
                <h3>Emojis</h3>
                <div className="phrase-list">
                  {ca!.topEmojis.length === 0 ? <p className="empty">keine</p> :
                    ca!.topEmojis.map((e, i) => (
                      <div className="row" key={i}>
                        <span className="ph" style={{ fontSize: 16 }}>{e.emoji}</span>
                        <span className="n">{e.n}</span>
                      </div>
                    ))
                  }
                </div>
              </div>
              <div>
                <h3>@Erwähnungen + URLs</h3>
                <PhraseList items={ca!.topMentions.map((m) => ({ phrase: "@" + m.handle, n: m.n })).slice(0, 12)} />
                <div className="note">{ca!.urlCount} URLs insgesamt</div>
              </div>
            </div>
          </Section>

          <Section title="Top-Fragen & aktivste Kommentierende">
            <div className="cols-2">
              <div>
                <h3>Top-Fragen (nach Likes)</h3>
                {ca!.topQuestions.length === 0 ? <p className="empty">keine Fragen in den Kommentaren.</p> : (
                  <div>
                    {ca!.topQuestions.map((q) => (
                      <div className="comment-row" key={q.id}>
                        <div className="meta">{q.likes} ♥</div>
                        <div className="author">{q.author ?? "(anonym)"}</div>
                        <div className="body">{q.text}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h3>aktivste Kommentierende</h3>
                {ca!.topAuthorsByCount.length === 0 ? <p className="empty">Alle Kommentierenden haben genau einmal kommentiert.</p> :
                  <PhraseList items={ca!.topAuthorsByCount.map((au) => ({ phrase: au.author, n: au.count }))} />
                }
              </div>
            </div>
          </Section>
        </Section>
      )}

      {commentsResp.status === "ok" && (
        <Section
          id="kommentare"
          title="Top-Kommentare"
          count={`${commentsResp.totalFetched} · aktualisiert ${fmtRelative(commentsResp.lastFetchedAt)}`}
        >
          {commentsResp.comments.length === 0 ? <p className="empty">Keine Kommentare erfasst.</p> : (
            <div>
              {(() => {
                let rank = 0;
                return commentsResp.comments.map((c) => {
                  const isReply = c.replyLevel > 0;
                  if (!isReply) rank++;
                  return (
                    <div
                      className="comment-row"
                      key={c.id}
                      style={isReply ? { marginLeft: 28, borderLeft: "2px solid var(--line)", paddingLeft: 10 } : undefined}
                    >
                      <div className="meta">
                        {isReply ? "↳" : `#${rank}`}<br />{c.publishedTimeText ?? ""}
                      </div>
                      <div className="author">
                        {c.authorName ?? "(anonym)"}
                        {c.authorIsCreator ? <span className="badge">Creator</span> : null}
                        {c.authorIsVerified ? <span className="badge">✓</span> : null}
                        {c.isHearted ? <span className="badge">♥ Creator</span> : null}
                        {isReply ? <span className="badge">Antwort</span> : null}
                      </div>
                      <div>
                        <div className="body">{c.text}</div>
                        <div className="meta" style={{ marginTop: 2 }}>
                          {fmtNum(c.likeCount)} Likes
                          {isReply ? "" : ` · ${fmtNum(c.replyCount)} Antworten`} · {c.observationN}× gesehen seit {fmtRelative(c.firstSeenAt)}
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </Section>
      )}
      {commentsResp.status === "not_fetched" && (
        <Section title="Top-Kommentare" hint="Noch nicht abgerufen — in einer Minute neu laden."><span /></Section>
      )}
      {commentsResp.status === "disabled" && (
        <Section title="Top-Kommentare" hint="Kommentare sind für dieses Video deaktiviert."><span /></Section>
      )}

      {transcript.status === "ok" ? (
        <Section
          id="transkript"
          title="Transkript"
          count={`${transcript.segments.length} Segmente · ${transcript.lang}${transcript.isGenerated ? " (auto)" : ""}`}
        >
          <div className="kv" style={{ marginBottom: 6 }}>
            <div className="k">Sprache</div>
            <div className="v">
              {transcript.lang} {transcript.isGenerated ? "(auto)" : "(manuell)"}
              {transcript.isTranslated ? " (übersetzt)" : ""}
            </div>
            <div className="k">Segmente</div>
            <div className="v">{transcript.segments.length}</div>
            <div className="k">abgerufen</div>
            <div className="v">{fmtRelative(transcript.fetchedAt)}</div>
          </div>
          <div className="transcript">
            {transcript.segments.map((s, i) => (
              <div key={i}>
                <span className="ts">{fmtDuration(Math.floor(s.start))}</span>
                {s.text}
              </div>
            ))}
          </div>
        </Section>
      ) : (
        <Section title="Transkript" hint={transcript.status === "unavailable" ? "Kein Transkript verfügbar." : "Noch nicht abgerufen — in einer Minute neu laden."}>
          <span />
        </Section>
      )}

      <Section id="verlauf" title="Aufruf-Verlauf" count={stats.length}>
        {stats.length === 0 ? <p className="empty">Noch keine Aufruf-Snapshots.</p> : (
          <ViewHistoryTable rows={stats} />
        )}
      </Section>
    </>
  );
}
