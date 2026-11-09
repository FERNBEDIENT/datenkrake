import { api } from "@/lib/api";
import { hiddenChannelIds } from "@/lib/kioskChannels";
import { filterTranscriptStats } from "@/lib/kioskFilters";
import { fmtNum, fmtShort, fmtRate, fmtPct } from "@/lib/fmt";
import { BigStat, StatGrid, CorrelationBars } from "@/components/KioskStats";
import { HBars } from "@/components/KioskCharts";

// "Sprache" tab: how the channels actually talk, mined from stored transcripts —
// speaking tempo, share of runtime spent talking, filler-word density, vocabulary
// richness, and how each relates to a video's views. Self-fetching server component,
// rendered only when its tab is active (mirrors the netzwerk ThumbnailStats panel).
export async function TranscriptPanel({ channelId }: { channelId?: string } = {}) {
  let stats;
  try {
    // Self-fetching panel, so it does its own kiosk-hiding: the per-channel
    // speaking signatures below name every channel they list.
    stats = filterTranscriptStats(await api.transcriptStats(channelId), await hiddenChannelIds());
  } catch {
    return null;
  }
  if (!stats) return null;

  if (stats.counts.analyzed === 0) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Wie die Szene spricht</span></div>
        <p className="k-empty">
          Noch keine auswertbaren Transkripte. Sobald genug Videos mit Untertiteln erfasst sind,
          erscheint hier das Sprechtempo der Kanäle.
        </p>
      </section>
    );
  }

  const corr = [...stats.correlations]
    .filter((c) => c.n >= 8)
    .sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman))
    .map((c) => ({ label: c.label, rho: c.spearman, n: c.n }));

  const lift = stats.speedLift;
  const liftPct =
    lift && lift.slowMedianViews > 0
      ? (lift.fastMedianViews / lift.slowMedianViews - 1) * 100
      : null;

  // API already returns channels sorted by wpm desc.
  const fastest = stats.channels
    .filter((c) => c.channel)
    .slice(0, 12)
    .map((c) => ({ id: c.channelId, label: c.channel!, value: c.wpm }));

  const talkers = [...stats.channels]
    .filter((c) => c.channel)
    .sort((a, b) => b.fillerPer100 - a.fillerPer100)
    .slice(0, 12)
    .map((c) => ({ id: c.channelId, label: c.channel!, value: c.fillerPer100 }));

  return (
    <>
      {!channelId && (
        <div className="k-hero">
          <h1>Wie die Szene spricht</h1>
          <p>
            Aus den gespeicherten Transkripten: Wie schnell geredet wird, wie viel der Laufzeit
            überhaupt Sprache ist, wie viele Füllwörter fallen und ob das mit den Aufrufen zusammenhängt.
            Tempo gemessen über die gesprochene Spanne (Wörter je Minute).
          </p>
        </div>
      )}

      <section className="k-card">
        <div className="k-card-h"><span>Gesprochenes in Zahlen</span></div>
        <StatGrid>
          <BigStat
            value={fmtShort(stats.counts.totalWords)}
            label="gesprochene Wörter erfasst"
            context={`aus ${fmtNum(stats.counts.analyzed)} ausgewerteten Transkripten.`}
          />
          {stats.overall && (
            <BigStat
              value={fmtNum(stats.overall.medianWpm)}
              label="Wörter pro Minute (Median)"
              context="Tempo des typischen Videos. Radio-Moderation liegt bei ~150."
              tone="accent"
            />
          )}
          {stats.overall && (
            <BigStat
              value={fmtNum(stats.overall.medianWordsPerVideo)}
              label="Wörter im Median-Video"
              context="So viel wird in einem typischen Video tatsächlich gesagt."
            />
          )}
          {stats.overall && (
            <BigStat
              value={fmtRate(stats.overall.medianFillerPer100)}
              label="Füllwörter je 100 Wörter"
              context="„äh“, „halt“, „quasi“ & Co. im Median-Video."
            />
          )}
          {liftPct !== null && (
            <BigStat
              value={fmtPct(liftPct, { signed: true })}
              label="schneller reden → Aufrufe"
              tone={liftPct >= 0 ? "good" : "bad"}
              context={`Median-Aufrufe der schneller redenden Hälfte (ab ${fmtNum(lift!.thresholdWpm)} W/Min.) gegenüber der langsameren.`}
            />
          )}
        </StatGrid>
      </section>

      {corr.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Was mit mehr Aufrufen einhergeht</span></div>
          <p className="k-card-note">
            Grün: Videos mit mehr davon haben eher mehr Aufrufe, rot: eher weniger. Unter 0,1 ist das
            kaum ein Zusammenhang, ab 0,3 ein deutlicher. Ein Zusammenhang ist noch keine Ursache.
          </p>
          <CorrelationBars data={corr} />
        </section>
      )}

      {!channelId && fastest.length > 0 && (
        <div className="k-grid-2">
          <section className="k-card">
            <div className="k-card-h"><span>Schnellste Redner</span></div>
            <p className="k-card-note">Durchschnittliches Sprechtempo (Wörter pro Minute) je Kanal.</p>
            <HBars data={fastest} href={(cid) => `/kiosk/c/${cid}`} />
          </section>
          {talkers.some((t) => t.value > 0) && (
            <section className="k-card">
              <div className="k-card-h"><span>Meiste Füllwörter</span></div>
              <p className="k-card-note">Füllwörter wie „äh“, „halt“ und „quasi“ je 100 gesprochene Wörter.</p>
              <HBars data={talkers} href={(cid) => `/kiosk/c/${cid}`} />
            </section>
          )}
        </div>
      )}

      {!channelId && (
        <section className="k-card">
          <div className="k-card-h"><span>Sprech-Signatur pro Kanal</span></div>
          {/* seven columns: scrolls sideways inside the card when the pane is narrow */}
          <div className="k-rt-wrap">
          <table className="k-sig">
            <thead>
              <tr>
                <th>Kanal</th>
                <th className="n">W/Min.</th>
                <th className="n">Ø Wörter/Video</th>
                <th className="n">Sprechanteil</th>
                <th className="n">Füllw./100</th>
                <th className="n">Wortschatz</th>
                <th className="n">n</th>
              </tr>
            </thead>
            <tbody>
              {stats.channels.map((c) => (
                <tr key={c.channel ?? "?"}>
                  <td>{c.channel ?? "?"}</td>
                  <td className="n">{fmtNum(c.wpm)}</td>
                  <td className="n">{fmtNum(c.wordsPerVideo)}</td>
                  <td className="n">{c.talkDensity !== null ? fmtPct(c.talkDensity * 100) : "–"}</td>
                  <td className="n">{fmtRate(c.fillerPer100)}</td>
                  <td className="n">{fmtRate(c.richness)}</td>
                  <td className="n dim">{fmtNum(c.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="k-card-note" style={{ margin: "12px 0 0" }}>
            Sprechanteil = Redezeit geteilt durch Videolänge. Wortschatz = Guiraud-Index
            (Vielfalt der Inhaltswörter, längenrobust). n = ausgewertete Videos.
          </p>
        </section>
      )}
    </>
  );
}
