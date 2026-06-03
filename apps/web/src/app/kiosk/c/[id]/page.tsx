import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtDuration, fmtRelative } from "@/lib/fmt";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Sparkline } from "@/components/Sparkline";
import { PublishHeatmap } from "@/components/PublishHeatmap";
import { HBars, SentimentBar } from "@/components/KioskCharts";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export default async function KioskChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Let api.channel throw if the API is down (→ 500, which nginx serves stale-good
  // for instead of caching an empty page); only 404 when the channel truly isn't found.
  const [data, commentsAnalysis] = await Promise.all([
    api.channel(id),
    safe(api.channelCommentsAnalysis(id)),
  ]);

  if (!("channel" in data) || !data.channel) notFound();
  const { channel, videos, subscriberSeries, publishing } = data;

  const latestSubs = subscriberSeries[0]?.subscribers ?? null;
  // subscriberSeries is newest-first; reverse for a left-to-right trend.
  const subTrend = [...subscriberSeries]
    .reverse()
    .map((s) => Number(s.subscribers ?? 0))
    .filter((n) => n > 0);

  const c = commentsAnalysis?.status === "ok" ? commentsAnalysis.data : null;
  const recent = videos.slice(0, 8);
  const totalViews = videos.reduce((a, v) => a + Number(v.views ?? 0), 0);
  const abTests = videos.filter((v) => v.variant_count > 1).length;
  const topByViews = [...videos]
    .sort((a, b) => Number(b.views ?? 0) - Number(a.views ?? 0))
    .slice(0, 10)
    .map((v) => ({ id: v.id, label: v.title ?? v.id, value: Number(v.views ?? 0) }));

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
    <div className="k-page">
      <div className="k-hero">
        <h1>{channel.title ?? "(unbekannt)"}</h1>
        <p>{channel.handle ?? channel.id} · {fmtShort(latestSubs)} Abonnenten · {videos.length} erfasste Videos</p>
      </div>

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
              <div className="v">{c.positivePct.toFixed(0)}%</div>
              <div className="l">positiv</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtNum(c.topSuperfans.length)}</div>
              <div className="l">Superfans</div>
            </div>
          </>
        )}
      </div>

      {subTrend.length > 3 && (
        <section className="k-card">
          <div className="k-card-h"><span>Abonnenten-Verlauf</span></div>
          <Sparkline values={subTrend} height={70} />
          <p className="k-card-note">{subTrend.length} Messpunkte · aktuell {fmtShort(latestSubs)}</p>
        </section>
      )}

      {recent.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Neueste Videos</span></div>
          <div className="k-vid-grid">
            {recent.map((v) => (
              <Link key={v.id} className="k-vid" href={`/kiosk/v/${v.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" />
                <div className="k-vid-title">{v.title ?? v.id}</div>
                <div className="k-vid-meta">
                  {fmtShort(v.views)} Aufrufe · {fmtDuration(v.duration_s)}
                  {v.published_at ? ` · ${fmtRelative(v.published_at)}` : ""}
                  {v.variant_count > 1 ? ` · ${v.variant_count} Titel-Tests` : ""}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {topByViews.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Erfolgreichste Videos</span></div>
          <HBars data={topByViews} href={(vid) => `/kiosk/v/${vid}`} />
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
                {c.topEntities.slice(0, 24).map((e, i) => (
                  <span key={i} className="k-chip" style={{ fontSize: `${Math.min(28, 14 + e.total / 40)}px` }}>
                    {e.word}
                  </span>
                ))}
              </div>
              {c.topSuperfans.length > 0 && (
                <>
                  <div className="k-sub-h">Superfans</div>
                  <div className="k-fans">
                    {c.topSuperfans.slice(0, 8).map((f, i) => (
                      <div className="k-fan" key={i}>
                        <span className="k-fan-name">{f.author}</span>
                        <span className="k-fan-meta">{f.videos} Videos · {f.comments} Komm.</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          <section className="k-card">
            <div className="k-card-h"><span>Beliebteste Kommentare</span></div>
            <div className="k-comments k-comments-2col">
              {c.topLikedComments.length === 0 ? (
                <p className="k-empty">noch keine Daten</p>
              ) : (
                c.topLikedComments.slice(0, 8).map((cm, i) => (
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
    </div>
  );
}
