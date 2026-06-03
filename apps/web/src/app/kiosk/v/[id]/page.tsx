import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDuration, fmtRelative, fmtTs } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AreaChart, SentimentBar } from "@/components/KioskCharts";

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
  const [data, commentsAnalysis] = await Promise.all([
    api.video(id),
    safe(api.videoCommentsAnalysis(id)),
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

  const ca = commentsAnalysis?.status === "ok" ? commentsAnalysis.data : null;
  const variantTotal = variants.reduce((a, v) => a + v.observationN, 0) || 1;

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

      {viewSeries.length > 2 ? (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe über Zeit</span></div>
          <AreaChart values={viewSeries} height={200} />
          <p className="k-card-note">
            {viewSeries.length} Messpunkte · {fmtNum(firstViews)} → {fmtNum(lastViews)} Aufrufe
            {gained > 0 ? ` · +${fmtNum(gained)} im Messzeitraum` : ""}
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
