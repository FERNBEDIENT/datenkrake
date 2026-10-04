import type { ChannelContentResp } from "@/lib/api";
import { fmtPct, NBSP } from "@/lib/fmt";

type Heatmap = NonNullable<Extract<ChannelContentResp, { status: "ok" }>["heatmap"]>;
type SponsorReplay = NonNullable<Heatmap["sponsorReplay"]>;

// The channel's typical replay shape *around* a sponsor read, with every read time-
// stretched so its start and end always line up. The x-axis is warped: the shaded band
// is the read itself (any length), with proportional lead-in / tail on either side.
// Values are relative to each video's own average replay: 1.0 = as rewatched as the
// rest of the video, below 1.0 = viewers replay it less (typically they seek past it).
// Pure server component — no controls, so no client JS needed.
export function SponsorReplayCard({ data }: { data: SponsorReplay }) {
  const { curve, coverage, startFrac, endFrac, medianDurS, beforeAvg, insideAvg } = data;
  const bins = curve.length;

  const W = 1000;
  const H = 130;
  const pad = 2;
  // Headroom above the tallest point and above the Ø line, so the baseline sits inside.
  const top = Math.max(1.15, ...curve) * 1.05;

  const x = (i: number) => pad + (i / (bins - 1)) * (W - 2 * pad);
  const xf = (f: number) => pad + f * (W - 2 * pad);
  const y = (v: number) => pad + (1 - Math.max(0, v) / top) * (H - 2 * pad);

  // Only draw where enough events actually reach the offset; flat carried-forward tails
  // would otherwise read as real data. Anything below 15 % coverage is left blank.
  const lo = coverage.findIndex((c) => c >= 0.15);
  let hi = bins - 1;
  for (let i = bins - 1; i >= 0; i--) if (coverage[i]! >= 0.15) { hi = i; break; }
  const idx = lo < 0 ? [] : Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
  const line = idx.map((i, k) => `${k === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(curve[i]!).toFixed(1)}`).join(" ");
  const area = idx.length
    ? `${line} L${x(hi).toFixed(1)},${H - pad} L${x(lo).toFixed(1)},${H - pad} Z`
    : "";

  const startX = xf(startFrac);
  const endX = xf(endFrac);
  const avgY = y(1); // the "as much as the rest of the video" reference line

  // Headline: how the read band compares to the video's own average (1.0).
  const dipPct = Math.round((1 - insideAvg) * 100);
  const dipDir = dipPct > 0 ? "weniger" : "mehr";

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Typische Wiederholungs-Kurve rund um den Sponsor</span>
      </div>
      <p className="k-card-note">
        Dieselben Replay-Graphen, aber jede Sponsor-Lesung auf gleiche Länge gestreckt (Start und Ende immer
        deckungsgleich) und über {data.events} Lesungen in {data.videos} Videos gemittelt. Die Höhe ist relativ zum
        Video­schnitt (1,0 = so oft wiederholt wie der Rest des Videos); die schattierte Spalte ist die Lesung selbst.
      </p>
      <div className="k-vtl">
        <div className="k-area-yaxis" style={{ height: H }}>
          <span>viel</span>
          <span>·</span>
          <span>wenig</span>
        </div>
        <div className="k-tl-plot" style={{ height: H }}>
          <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H }}>
            {/* the sponsor read itself (fixed band, both endpoints warped to match) */}
            <rect x={startX} y={pad} width={Math.max(0, endX - startX)} height={H - 2 * pad}
              fill="var(--bad)" fillOpacity={0.12} />
            {/* Ø reference line (1.0 = video average) */}
            <line x1={pad} y1={avgY} x2={W - pad} y2={avgY} stroke="var(--muted)" strokeWidth={1}
              strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
            {area && <path d={area} fill="var(--accent)" fillOpacity={0.24} />}
            {line && <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
            {/* read start & end */}
            <line x1={startX} y1={pad} x2={startX} y2={H - pad} stroke="var(--bad)" strokeWidth={1}
              strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            <line x1={endX} y1={pad} x2={endX} y2={H - pad} stroke="var(--bad)" strokeWidth={1}
              strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            className="k-tl-tick"
            style={{ position: "absolute", top: -2, left: `${startFrac * 100}%`, transform: "translateX(-50%)", color: "var(--bad)", whiteSpace: "nowrap" }}
          >
            ▲ Start
          </span>
          <span
            className="k-tl-tick"
            style={{ position: "absolute", top: -2, left: `${endFrac * 100}%`, transform: "translateX(-50%)", color: "var(--bad)", whiteSpace: "nowrap" }}
          >
            Ende ▲
          </span>
        </div>
        <div className="k-tl-xaxis">
          <span className="k-tl-tick" style={{ left: "0%" }}>davor</span>
          <span className="k-tl-tick" style={{ left: `${((startFrac + endFrac) / 2) * 100}%`, transform: "translateX(-50%)" }}>
            Sponsor-Lesung
          </span>
          <span className="k-tl-tick" style={{ left: "100%", transform: "translateX(-100%)" }}>danach</span>
        </div>
      </div>
      <div className="k-tl-legend" style={{ marginTop: 10 }}>
        <span className="k-tl-leg-item"><i className="k-tl-leg-line" /> Wiederholungen (rel. zum Schnitt)</span>
        <span className="k-tl-leg-item">
          <i className="k-tl-leg-line" style={{ background: "var(--bad)", height: 8, opacity: 0.4 }} /> Sponsor-Lesung
        </span>
        <span className="k-card-note" style={{ margin: 0 }}>
          {dipPct !== 0
            ? `während der Lesung ${fmtPct(Math.abs(dipPct), { digits: 0 })} ${dipDir} Wiederholungen als im Schnitt`
            : "kaum Unterschied zum Videoschnitt"}
          {medianDurS != null && ` · typische Länge ≈ ${medianDurS}${NBSP}Sek.`}
          {" · "}Quelle: SponsorBlock
        </span>
      </div>
    </section>
  );
}
