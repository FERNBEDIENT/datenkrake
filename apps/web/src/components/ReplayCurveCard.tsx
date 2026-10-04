"use client";

import { useState } from "react";
import type { ChannelContentResp } from "@/lib/api";
import { fmtPct } from "@/lib/fmt";

type Heatmap = NonNullable<Extract<ChannelContentResp, { status: "ok" }>["heatmap"]>;
type AdSegments = Heatmap["adSegments"];

// The channel's "Typische Wiederholungs-Kurve": the per-video replay curves, each
// normalised to its own peak and averaged. Client component so it can offer a
// linear/log y-scale switch and overlay where the ads/sponsor reads typically sit.
export function ReplayCurveCard({
  avgCurve,
  videos,
  adSegments,
}: {
  avgCurve: number[];
  videos: number;
  adSegments: AdSegments;
}) {
  const [scale, setScale] = useState<"lin" | "log">("lin");

  const W = 1000;
  const H = 120;
  const pad = 2;
  const max = Math.max(...avgCurve) || 1;

  // Both scales map a value to a 0…1 plot fraction. Log expands the low-replay valleys
  // and compresses the peaks — handy when one tall peak flattens everything else.
  const frac = (v: number) => {
    const n = Math.max(0, Math.min(1, v / max));
    return scale === "log" ? Math.log10(1 + 9 * n) : n;
  };
  const x = (i: number) => pad + (i / (avgCurve.length - 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - frac(v)) * (H - 2 * pad);
  const line = avgCurve.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(avgCurve.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`;

  // Ad overlay: shaded columns whose opacity tracks how many videos have an ad at that
  // position. Drawn behind the curve so the replay shape stays readable.
  const ad = adSegments;
  const adMax = ad ? Math.max(...ad.density) || 1 : 1;
  const adBins = ad?.density.length ?? 0;
  const peakX = ad ? pad + ad.peakPos * (W - 2 * pad) : 0;

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Typische Wiederholungs-Kurve</span>
        <div className="k-seg" role="group" aria-label="Skala">
          <button type="button" className={`k-seg-btn${scale === "lin" ? " on" : ""}`} onClick={() => setScale("lin")}>
            linear
          </button>
          <button type="button" className={`k-seg-btn${scale === "log" ? " on" : ""}`} onClick={() => setScale("log")}>
            log
          </button>
        </div>
      </div>
      <p className="k-card-note">
        Jedes Video auf seinen eigenen Höhepunkt normiert und über {videos} Videos gemittelt: wohin die Zuschauer:innen
        im Schnitt zurückspulen — links der Anfang, rechts das Ende des Videos.
        {ad && " Die schattierten Spalten zeigen, wo typischerweise Werbung bzw. Sponsor-Segmente liegen."}
      </p>
      <div className="k-vtl">
        <div className="k-area-yaxis" style={{ height: H }}>
          <span>viel</span>
          <span>·</span>
          <span>wenig</span>
        </div>
        <div className="k-tl-plot" style={{ height: H }}>
          <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H }}>
            {/* ad columns (behind the curve) */}
            {ad &&
              ad.density.map((d, i) => {
                const op = (d / adMax) * 0.3;
                if (op <= 0.002) return null;
                const x0 = pad + (i / adBins) * (W - 2 * pad);
                const w = (1 / adBins) * (W - 2 * pad);
                return <rect key={i} x={x0} y={pad} width={w + 0.5} height={H - 2 * pad} fill="var(--bad)" fillOpacity={op} />;
              })}
            <path d={area} fill="var(--accent)" fillOpacity={0.24} />
            <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            {ad && (
              <line x1={peakX} y1={pad} x2={peakX} y2={H - pad} stroke="var(--bad)" strokeWidth={1}
                strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            )}
          </svg>
          {ad && (
            <span
              className="k-tl-tick"
              style={{ position: "absolute", top: -2, left: `${ad.peakPos * 100}%`, transform: "translateX(-50%)", color: "var(--bad)", whiteSpace: "nowrap" }}
            >
              ▲ Werbung
            </span>
          )}
        </div>
        <div className="k-tl-xaxis">
          <span className="k-tl-tick" style={{ left: "0%" }}>Anfang</span>
          <span className="k-tl-tick" style={{ left: "50%" }}>Mitte</span>
          <span className="k-tl-tick" style={{ left: "100%" }}>Ende</span>
        </div>
      </div>
      {ad && (
        <div className="k-tl-legend" style={{ marginTop: 10 }}>
          <span className="k-tl-leg-item"><i className="k-tl-leg-line" /> Wiederholungen</span>
          <span className="k-tl-leg-item">
            <i className="k-tl-leg-line" style={{ background: "var(--bad)", height: 8, opacity: 0.6 }} /> Werbung / Sponsor
          </span>
          <span className="k-card-note" style={{ margin: 0 }}>
            am häufigsten bei {fmtPct(ad.peakPos * 100)} der Laufzeit ({fmtPct(ad.peakShare * 100)} der Videos)
            · Quellen: SponsorBlock ({ad.sponsorblockVideos}) + Transkript ({ad.transcriptVideos}), {ad.videos} Videos
          </span>
        </div>
      )}
    </section>
  );
}
