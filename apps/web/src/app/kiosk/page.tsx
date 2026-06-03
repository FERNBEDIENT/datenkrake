import { api } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { PublishHeatmap } from "@/components/PublishHeatmap";
import { NetworkGraph } from "@/app/netzwerk/NetworkGraph";
import { BarsV, LorenzCurve, SentimentBar, HBars } from "@/components/KioskCharts";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export default async function KioskHome() {
  // The channel list is essential. Let it throw if the API is unavailable so the
  // page returns 500 (which nginx never caches — it serves the last good page via
  // proxy_cache_use_stale instead of caching an empty render). The rest are
  // enhancements and may degrade gracefully.
  const [chanResp, net, comments, stats] = await Promise.all([
    api.channels(),
    safe(api.network()),
    safe(api.commentStats()),
    safe(api.stats()),
  ]);

  const channels = chanResp?.channels ?? [];
  if (channels.length === 0) throw new Error("kiosk: no channel data");
  const totalSubs = channels.reduce((a, c) => a + Number(c.subscribers ?? 0), 0);
  const topChannels = [...channels]
    .sort((a, b) => Number(b.subscribers ?? 0) - Number(a.subscribers ?? 0))
    .slice(0, 10);
  const maxSub = Math.max(1, ...topChannels.map((c) => Number(c.subscribers ?? 0)));

  const netOk = net?.status === "ok" ? net : null;
  const topLiked = comments?.topLikedComments?.slice(0, 6) ?? [];
  const topEmojis = comments?.topEmojis?.slice(0, 12) ?? [];

  const durationBins =
    stats?.durations.histogram.map((b) => ({
      label: `${Math.round(b.binStart / 60)}m`,
      value: b.count,
    })) ?? [];
  const monthly =
    comments?.timing.monthly.slice(-18).map((m) => ({ label: m.month.slice(2), value: m.count })) ?? [];
  const topWords = comments?.topWords?.slice(0, 30) ?? [];
  const byComments =
    comments?.perChannel
      ?.slice()
      .sort((a, b) => b.comments - a.comments)
      .slice(0, 10)
      .map((p) => ({ id: p.channelId, label: p.title ?? p.channelId, value: p.comments })) ?? [];

  return (
    <div className="k-page">
      <div className="k-hero">
        <h1>Smart-Home auf YouTube</h1>
        <p>
          {channels.length} Kanäle live verfolgt — Videos, Titel- und Thumbnail-Tests, Kommentare und Communitys.
          Tippe links einen Kanal an, oder finde dich selbst in der Kommentar-Karte.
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
          <div className="v">{fmtShort(stats?.totals.videos ?? null)}</div>
          <div className="l">erfasste Videos</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtShort(stats?.totals.totalViews ?? null)}</div>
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

      <div className="k-grid-2">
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

        <section className="k-card">
          <div className="k-card-h"><span>Beliebteste Kommentare</span></div>
          <div className="k-comments">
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
            <div className="k-emojis">
              {topEmojis.map((e, i) => (
                <span key={i} className="k-emoji" title={String(e.total)}>{e.emoji}</span>
              ))}
            </div>
          )}
        </section>
      </div>

      {(stats || comments) && (
        <div className="k-grid-2">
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
          {comments && (
            <section className="k-card">
              <div className="k-card-h"><span>Stimmung der Community</span></div>
              <SentimentBar
                positivePct={comments.corpusSentiment.positivePct}
                neutralPct={comments.corpusSentiment.neutralPct}
                negativePct={comments.corpusSentiment.negativePct}
              />
              {topWords.length > 0 && (
                <>
                  <div className="k-sub-h">
                    Häufigste Wörter
                    <Link href="/kiosk/woerter" className="k-card-cta">Wörter-Karte →</Link>
                  </div>
                  <div className="k-chips">
                    {topWords.map((w, i) => (
                      <span key={i} className="k-chip" style={{ fontSize: `${Math.min(30, 14 + w.total / 400)}px` }}>
                        {w.word}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}

      {(durationBins.length > 0 || monthly.length > 0) && (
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
          {monthly.length > 0 && (
            <section className="k-card">
              <div className="k-card-h"><span>Kommentar-Aktivität (Monat)</span></div>
              <BarsV data={monthly} height={180} fmt={fmtNum} />
            </section>
          )}
        </div>
      )}

      {byComments.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Aktivste Communitys</span></div>
          <HBars data={byComments} href={(cid) => `/kiosk/c/${cid}`} />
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
    </div>
  );
}
