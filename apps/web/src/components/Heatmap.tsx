import type { HeatmapMarker } from "@/lib/api";

// mm:ss (or h:mm:ss past the hour) for a millisecond offset into the video.
function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/**
 * YouTube "most replayed" heatmap: the normalised replay-intensity graph from the
 * player scrubber, drawn in the kiosk's value-axis style (flat accent fill, no
 * gradient — matching ViewTimeline). The single most-rewatched moment is marked
 * and labelled by timestamp. Static server component; no interaction needed on the
 * wall display.
 */
export function Heatmap({
  markers,
  durationMs,
  videoId,
}: {
  markers: HeatmapMarker[];
  durationMs: number | null;
  videoId: string;
}) {
  if (markers.length < 2) return null;

  const W = 1000;
  const H = 150;
  const pad = 3;
  const total =
    durationMs && durationMs > 0
      ? durationMs
      : markers[markers.length - 1]!.startMs + markers[markers.length - 1]!.durationMs;

  const clamp = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
  // x at the centre of each bucket along the time axis; y by replay intensity
  // (scores are already normalised so the peak sits at the very top).
  const fx = (m: HeatmapMarker) => pad + clamp((m.startMs + m.durationMs / 2) / total) * (W - 2 * pad);
  const fy = (score: number) => pad + (1 - clamp(score)) * (H - 2 * pad);

  const line = markers.map((m, i) => `${i === 0 ? "M" : "L"}${fx(m).toFixed(1)},${fy(m.score).toFixed(1)}`).join(" ");
  const area = `${line} L${fx(markers[markers.length - 1]!).toFixed(1)},${H - pad} L${fx(markers[0]!).toFixed(1)},${H - pad} Z`;

  // The single most-rewatched bucket — the headline this whole card exists to show.
  const peak = markers.reduce((a, b) => (b.score > a.score ? b : a), markers[0]!);
  const peakMs = peak.startMs + peak.durationMs / 2;
  const peakX = (fx(peak) / W) * 100;
  const peakSec = Math.floor(peakMs / 1000);

  const TICKS = 5;
  const ticks = Array.from({ length: TICKS }, (_, i) => {
    const f = i / (TICKS - 1);
    return { f, label: mmss(f * total) };
  });

  return (
    <div className="k-vtl">
      <div className="k-area-yaxis" style={{ height: H }}>
        <span>viel</span>
        <span>·</span>
        <span>wenig</span>
      </div>
      <div className="k-tl-plot" style={{ height: H }}>
        <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H }}>
          {[0, 0.5, 1].map((g, i) => {
            const gy = pad + g * (H - 2 * pad);
            return (
              <line key={i} x1={0} y1={gy} x2={W} y2={gy} stroke="var(--line)" strokeWidth={1}
                vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
            );
          })}
          <path d={area} fill="var(--accent)" fillOpacity={0.24} />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          {/* Peak marker: dashed plumb line + dot at the most-rewatched moment. */}
          <line x1={fx(peak)} y1={pad} x2={fx(peak)} y2={H - pad} stroke="var(--warn)" strokeWidth={1}
            strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          <circle cx={fx(peak)} cy={fy(peak.score)} r={3.5} fill="var(--warn)"
            stroke="var(--card-background-color)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className="k-tl-tick"
          style={{ position: "absolute", top: -2, left: `${peakX}%`, transform: "translateX(-50%)", color: "var(--warn)", whiteSpace: "nowrap" }}
        >
          ▲ {mmss(peakMs)}
        </span>
      </div>
      <div className="k-tl-xaxis">
        {ticks.map((tk, i) => (
          <span key={i} className="k-tl-tick" style={{ left: `${tk.f * 100}%` }}>
            {tk.label}
          </span>
        ))}
      </div>
      <p className="k-card-note" style={{ gridColumn: "1 / -1", margin: "8px 0 0" }}>
        Die Zuschauer:innen spulen am häufigsten zu{" "}
        <a href={`https://youtu.be/${videoId}?t=${peakSec}`} target="_blank" rel="noreferrer" style={{ color: "var(--warn)" }}>
          {mmss(peakMs)}
        </a>{" "}
        zurück — der meistwiederholte Moment des Videos.
      </p>
    </div>
  );
}
