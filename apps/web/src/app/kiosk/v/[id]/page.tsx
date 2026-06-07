import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDuration, fmtRelative, fmtTs } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SentimentBar } from "@/components/KioskCharts";
import { ViewTimeline, type TLMarker, type TLItem } from "@/components/ViewTimeline";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

export default async function KioskVideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [data, commentsAnalysis, llmAnalysis] = await Promise.all([
    api.video(id),
    safe(api.videoCommentsAnalysis(id)),
    safe(api.videoLlmAnalysis(id)),
  ]);
  if (!("video" in data) || !data.video) notFound();
  const { video, titles, thumbnails, variants, stats } = data;

  const canonical = titles.find((t) => t.isCanonical) ?? titles[0];
  const latest = stats[0];
  const thumbsById = new Map(thumbnails.map((t) => [t.id, t]));
  const titlesById = new Map(titles.map((t) => [t.id, t]));

  // Series are newest-first; reverse for chronological charts.
  const chrono = [...stats].reverse();
  const viewSeries = chrono.map((s) => Number(s.views ?? 0)).filter((n) => n > 0);
  const firstViews = viewSeries[0] ?? 0;
  const lastViews = viewSeries[viewSeries.length - 1] ?? 0;
  const gained = lastViews - firstViews;

  // Timeline points keep their timestamps so markers can be placed by time.
  const tlPoints = chrono
    .map((s) => ({ t: Date.parse(s.observedAt), v: Number(s.views ?? 0) }))
    .filter((p) => p.v > 0 && Number.isFinite(p.t));

  const ca = commentsAnalysis?.status === "ok" ? commentsAnalysis.data : null;
  const llm = llmAnalysis?.status === "ok" ? llmAnalysis.data : null;
  const llmModelLabel =
    llmAnalysis?.status === "ok"
      ? (llmAnalysis.model?.includes("haiku") ? "Haiku 4.5" : llmAnalysis.model?.includes("sonnet") ? "Sonnet 4.6" : llmAnalysis.model ?? "KI")
      : "KI";
  const monetization = llm
    ? [...llm.description.sponsors, ...llm.description.affiliateOrDiscountCodes]
    : [];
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
      meta: `${Math.round((v.observationN / variantTotal) * 100)}% Ausspielung · ${v.observationN}× · Slot ${v.customSlot ?? "—"}`,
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
            dateLabel: new Date(g.t).toLocaleDateString("de-DE", { day: "2-digit", month: "short", year: "numeric" }),
            thumbUrl: previews[0] ?? defaultThumb,
            thumbUrls: previews,
            count,
            kindLabel: parts.join(" · ") || "Erfasst",
            items,
          };
        });

  return (
    <div className="k-page">
      <div className="k-hero">
        <Link href={`/kiosk/c/${video.channelId}`} className="k-back">← Kanal</Link>
        <h1>{canonical?.title ?? video.id}</h1>
        <p>
          {fmtShort(latest?.views ?? null)} Aufrufe · {fmtDuration(video.durationS)} ·{" "}
          veröffentlicht {fmtTs(video.publishedAt)} ·{" "}
          <a href={`https://youtu.be/${video.id}`} target="_blank" rel="noreferrer">↗ auf YouTube</a>
        </p>
      </div>

      <div className="k-vid-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="k-vid-hero-img" src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" />
        <div className="k-tiles" style={{ flex: 1 }}>
          <div className="k-tile"><div className="v">{fmtShort(latest?.views ?? null)}</div><div className="l">Aufrufe</div></div>
          {latest?.likes != null && <div className="k-tile"><div className="v">{fmtShort(latest.likes)}</div><div className="l">Likes</div></div>}
          {latest?.comments != null && <div className="k-tile"><div className="v">{fmtShort(latest.comments)}</div><div className="l">Kommentare</div></div>}
          <div className="k-tile"><div className="v">{fmtDuration(video.durationS)}</div><div className="l">{video.isShort ? "Short" : "Dauer"}</div></div>
          <div className="k-tile"><div className="v">{variants.length}</div><div className="l">A/B-Varianten</div></div>
          <div className="k-tile"><div className="v">{thumbnails.length}</div><div className="l">Thumbnails</div></div>
          <div className="k-tile"><div className="v">{titles.length}</div><div className="l">Titel-Versionen</div></div>
          <div className="k-tile"><div className="v">{video.tier}</div><div className="l">Tier · {fmtRelative(video.lastPolledAt)}</div></div>
        </div>
      </div>

      {llm && (
        <section className="k-card">
          <div className="k-card-h">
            <span>KI-Analyse</span>
            <span className="k-card-note" style={{ margin: 0 }}>{llmModelLabel}</span>
          </div>
          {llm.summary && <p className="k-card-note" style={{ fontSize: 16, marginTop: 0 }}>{llm.summary}</p>}

          {llm.topics.length > 0 && (
            <div className="k-chips" style={{ marginBottom: 8 }}>
              {llm.topics.slice(0, 12).map((t, i) => <span key={i} className="k-chip">{t}</span>)}
            </div>
          )}

          {llm.keyTakeaways.length > 0 && (
            <>
              <div className="k-sub-h">Kernaussagen</div>
              <div className="k-titlelist">
                {llm.keyTakeaways.slice(0, 8).map((t, i) => (
                  <div className="k-titlerow" key={i}><span className="k-titlerow-t">{t}</span></div>
                ))}
              </div>
            </>
          )}

          {llm.products.length > 0 && (
            <>
              <div className="k-sub-h">Erwähnte Produkte &amp; Marken</div>
              <div className="k-titlelist">
                {llm.products.slice(0, 20).map((p, i) => (
                  <div className="k-titlerow" key={i}>
                    <span className="k-titlerow-t">{p.name}{p.context ? ` — ${p.context}` : ""}</span>
                    <span className="k-titlerow-m">
                      {[p.brand, p.category].filter(Boolean).join(" · ")}
                      {p.source === "comments" ? " · aus Kommentaren" : p.source === "both" ? " · Video + Kommentare" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {(llm.comments.commonQuestions.length > 0 || llm.comments.standoutComments.length > 0) && (
            <div className="k-grid-2">
              {llm.comments.commonQuestions.length > 0 && (
                <div>
                  <div className="k-sub-h">Häufige Fragen aus den Kommentaren</div>
                  <div className="k-titlelist">
                    {llm.comments.commonQuestions.slice(0, 8).map((q, i) => (
                      <div className="k-titlerow" key={i}><span className="k-titlerow-t">{q}</span></div>
                    ))}
                  </div>
                </div>
              )}
              {llm.comments.standoutComments.length > 0 && (
                <div>
                  <div className="k-sub-h">Bemerkenswerte Kommentare</div>
                  <div className="k-comments">
                    {llm.comments.standoutComments.slice(0, 5).map((s, i) => (
                      <div className="k-comment" key={i}><div className="k-comment-text">{s}</div></div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {llm.crossSource.contradictions.length > 0 && (
            <>
              <div className="k-sub-h">Widerspruch / Korrektur aus der Community</div>
              <div className="k-titlelist">
                {llm.crossSource.contradictions.slice(0, 6).map((t, i) => (
                  <div className="k-titlerow" key={i}><span className="k-titlerow-t">{t}</span></div>
                ))}
              </div>
            </>
          )}

          {(monetization.length > 0 || llm.description.callsToAction.length > 0) && (
            <>
              <div className="k-sub-h">Monetarisierung &amp; Aufrufe</div>
              <div className="k-chips">
                {monetization.slice(0, 12).map((m, i) => <span key={`m${i}`} className="k-chip">{m}</span>)}
                {llm.description.callsToAction.slice(0, 8).map((m, i) => <span key={`c${i}`} className="k-chip">{m}</span>)}
              </div>
            </>
          )}

          <p className="k-card-note" style={{ marginBottom: 0 }}>
            Automatisch erzeugt aus Transkript, Beschreibung und Kommentaren ({llmModelLabel}).
          </p>
        </section>
      )}

      {viewSeries.length > 2 ? (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe über Zeit</span></div>
          <ViewTimeline points={tlPoints} markers={tlMarkers} height={200} />
          <p className="k-card-note">
            {viewSeries.length} Messpunkte · {fmtNum(firstViews)} → {fmtNum(lastViews)} Aufrufe
            {gained > 0 ? ` · +${fmtNum(gained)} im Messzeitraum` : ""}
            {tlMarkers.length > 0 ? " · Marker = neue Titel/Thumbnails (tippen für Varianten)" : ""}
          </p>
        </section>
      ) : (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe über Zeit</span></div>
          <p className="k-empty">Noch zu wenige Messpunkte — dieses Video wird gerade erst verfolgt.</p>
        </section>
      )}

      {variants.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>A/B-Tests: Titel &amp; Thumbnails</span></div>
          <p className="k-card-note">
            YouTube spielt verschiedene Titel-/Thumbnail-Bündel aus. Der Balken zeigt, wie oft jede Variante
            beobachtet wurde — also wie stark YouTube sie bevorzugt.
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
                    {th ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbHref(th.storagePath)} alt="" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" />
                    )}
                    <div className="k-variant-title">{t?.title ?? "(unbekannt)"}</div>
                    <div className="k-bar-track"><span className="k-bar-fill" style={{ width: `${share}%` }} /></div>
                    <div className="k-variant-meta">
                      {share.toFixed(0)}% Ausspielung · {vv.observationN}× gesehen · Slot {vv.customSlot ?? "—"}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {titles.length > 1 && (
        <section className="k-card">
          <div className="k-card-h"><span>Titel-Verlauf</span></div>
          <div className="k-titlelist">
            {titles.map((t) => (
              <div className="k-titlerow" key={t.id}>
                <span className="k-titlerow-t">{t.isCanonical ? "★ " : ""}{t.title}</span>
                <span className="k-titlerow-m">{fmtRelative(t.firstSeenAt)} · {t.observationN}×</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {ca && (
        <div className="k-grid-2">
          <section className="k-card">
            <div className="k-card-h"><span>Kommentar-Stimmung</span></div>
            <div className="k-tiles" style={{ marginBottom: 14 }}>
              <div className="k-tile"><div className="v">{fmtShort(ca.commentCount)}</div><div className="l">Kommentare</div></div>
              <div className="k-tile"><div className="v">{fmtShort(ca.uniqueAuthors)}</div><div className="l">Personen</div></div>
              <div className="k-tile"><div className="v">{ca.questionRate.toFixed(0)}%</div><div className="l">Fragen</div></div>
              <div className="k-tile"><div className="v">{fmtShort(ca.totalLikes)}</div><div className="l">Likes</div></div>
            </div>
            <SentimentBar
              positivePct={(ca.positiveCount / Math.max(1, ca.commentCount)) * 100}
              neutralPct={(ca.neutralCount / Math.max(1, ca.commentCount)) * 100}
              negativePct={(ca.negativeCount / Math.max(1, ca.commentCount)) * 100}
            />
            <div className="k-chips" style={{ marginTop: 16 }}>
              {ca.topEntities.slice(0, 16).map((e, i) => (
                <span key={i} className="k-chip">{e.word}</span>
              ))}
            </div>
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
    </div>
  );
}
