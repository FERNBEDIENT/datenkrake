import Link from "next/link";
import type { ChannelContentResp, ChannelContentVideo } from "@/lib/api";
import { fmtShort, fmtNum, fmtRate } from "@/lib/fmt";
import { BarsV, HBars } from "@/components/KioskCharts";
import { ReplayCurveCard } from "@/components/ReplayCurveCard";
import { SponsorReplayCard } from "@/components/SponsorReplayCard";

// mm:ss (or h:mm:ss) for a millisecond offset into a video.
function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

const SHAPE_DE: Record<ChannelContentVideo["shape"], string> = {
  hook: "starker Einstieg",
  end: "starkes Ende",
  even: "gleichmäßig",
  mixed: "Anfang & Ende",
};

// A small normalised (0…1) replay curve as a flat area, in the kiosk accent style.
// No axes — it's a sparkline; `peakPos` (0…1) gets a warn-coloured plumb line.
function ReplayCurve({
  values,
  height = 56,
  peakPos,
}: {
  values: number[];
  height?: number;
  peakPos?: number;
}) {
  if (values.length < 2) return null;
  const W = 1000;
  const H = height;
  const pad = 2;
  const max = Math.max(...values) || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - v / max) * (H - 2 * pad);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`;
  const peakX = peakPos != null ? pad + Math.max(0, Math.min(1, peakPos)) * (W - 2 * pad) : null;
  return (
    <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height, width: "100%" }}>
      <path d={area} fill="var(--accent)" fillOpacity={0.24} />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      {peakX != null && (
        <line x1={peakX} y1={pad} x2={peakX} y2={H - pad} stroke="var(--warn)" strokeWidth={1}
          strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

// Channel "Inhalt": the most-replayed heatmaps aggregated across the channel, plus
// the credited-music rollup. Pure server component, kiosk-styled. The shorts toggle
// is a plain link (re-fetches with ?shorts), so no client JS is needed here.
export function ChannelContent({
  content,
  channelId,
  includeShorts = false,
}: {
  content: ChannelContentResp;
  channelId: string;
  includeShorts?: boolean;
}) {
  if (content.status !== "ok" || (!content.heatmap && !content.music)) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Inhalt</span></div>
        <p className="k-empty">
          Noch keine „Most replayed“-Graphen oder Musik-Daten für diesen Kanal erfasst. Sie werden bei den nächsten
          Abfragen der beliebtesten Videos ergänzt.
        </p>
      </section>
    );
  }

  const { heatmap, music, storyboards } = content;

  return (
    <>
      <div className="k-section-h" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span>Was beim Publikum hängenbleibt</span>
        {heatmap?.hasShorts && (
          <div className="k-seg" role="group" aria-label="Shorts einbeziehen">
            <Link
              href={`/kiosk/c/${channelId}?tab=inhalt`}
              scroll={false}
              className={`k-seg-btn${!includeShorts ? " on" : ""}`}
            >
              ohne Shorts
            </Link>
            <Link
              href={`/kiosk/c/${channelId}?tab=inhalt&shorts=1`}
              scroll={false}
              className={`k-seg-btn${includeShorts ? " on" : ""}`}
            >
              mit Shorts
            </Link>
          </div>
        )}
      </div>

      {heatmap && (
        <>
          <div className="k-tiles">
            <div className="k-tile">
              <div className="v">{fmtShort(heatmap.videos)}</div>
              <div className="l">Videos mit Replay-Graph</div>
            </div>
            {heatmap.avgHookScore != null && (
              <div className="k-tile">
                <div className="v">{fmtRate(heatmap.avgHookScore)}×</div>
                <div className="l">Einstiegs-Stärke (Ø)</div>
              </div>
            )}
            {heatmap.avgEndScore != null && (
              <div className="k-tile">
                <div className="v">{fmtRate(heatmap.avgEndScore)}×</div>
                <div className="l">End-Stärke (Ø)</div>
              </div>
            )}
            {storyboards > 0 && (
              <div className="k-tile">
                <div className="v">{fmtShort(storyboards)}</div>
                <div className="l">Videos mit Storyboard</div>
              </div>
            )}
          </div>

          <ReplayCurveCard avgCurve={heatmap.avgCurve} videos={heatmap.videos} adSegments={heatmap.adSegments} />

          {heatmap.sponsorReplay && <SponsorReplayCard data={heatmap.sponsorReplay} />}

          <div className="k-grid-2">
            <section className="k-card">
              <div className="k-card-h"><span>Wo der meistwiederholte Moment liegt</span></div>
              <p className="k-card-note">
                Position des Höhepunkts jedes Videos auf der Zeitachse, verteilt über {heatmap.videos} Videos.
              </p>
              <BarsV data={heatmap.peakDistribution} height={150} fmt={(n) => `${n}`} />
            </section>

            <section className="k-card">
              <div className="k-card-h"><span>Stärkste Einstiege</span></div>
              <p className="k-card-note">
                Videos, deren Anfang im Verhältnis am häufigsten erneut angesehen wird. Hier sitzt der „Hook“.
              </p>
              <div className="k-titlelist">
                {heatmap.topByHook.map((v) => (
                  <Link className="k-titlerow" key={v.videoId} href={`/kiosk/v/${v.videoId}?tab=inhalt`} style={{ alignItems: "center" }}>
                    <span className="k-titlerow-t" style={{ flex: "1 1 40%", minWidth: 0 }}>
                      {v.title ?? v.videoId}
                    </span>
                    <span style={{ flex: "0 0 120px", maxWidth: 120 }}>
                      <ReplayCurve values={v.spark} height={32} peakPos={v.peakPos} />
                    </span>
                    <span className="k-titlerow-m" style={{ flex: "0 0 auto", whiteSpace: "nowrap" }}>
                      {fmtRate(v.hookScore)}× · {mmss(v.peakMs)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      {music && (
        <>
          <div className="k-section-h">Musik im Kanal</div>
          <div className="k-grid-2">
            <section className="k-card">
              <div className="k-card-h">
                <span>Meistgenutzte Künstler:innen</span>
                <span className="k-card-note" style={{ margin: 0 }}>{music.creditedVideos} Videos mit Musik-Credits</span>
              </div>
              {music.topArtists.length === 0 ? (
                <p className="k-empty">keine Künstler:innen erkannt</p>
              ) : (
                <HBars data={music.topArtists.slice(0, 12).map((a) => ({ label: a.artist, value: a.videos }))} />
              )}
            </section>

            <section className="k-card">
              <div className="k-card-h"><span>Wiederkehrende Songs</span></div>
              {music.topTracks.length === 0 ? (
                <p className="k-empty">keine Songs erkannt</p>
              ) : (
                <div className="k-titlelist">
                  {music.topTracks.slice(0, 12).map((t, i) => (
                    <div className="k-titlerow" key={i}>
                      <span className="k-titlerow-t">{t.title}</span>
                      <span className="k-titlerow-m">
                        {[t.artist, `${fmtNum(t.videos)}×`].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
