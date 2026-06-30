import type { HeatmapMarker, AdSegment } from "@/lib/api";

// mm:ss (or h:mm:ss past the hour) for a millisecond offset into the video.
function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

// Ad/sponsor category → short German label for the band over the curve.
const AD_LABEL: Record<string, string> = {
  sponsor: "Werbung",
  selfpromo: "Eigenwerbung",
  interaction: "Abo/Like",
};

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
  adSegments = [],
}: {
  markers: HeatmapMarker[];
  durationMs: number | null;
  videoId: string;
  adSegments?: AdSegment[];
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
  // Vertical headroom so the peak (and its marker dot) aren't flush against the
  // top edge, and so the smoothed curve has room to breathe without being clipped.
  const yInset = 12;
  const yTop = pad + yInset;
  const yBot = H - pad - yInset;
  // x at the centre of each bucket along the time axis; y by replay intensity
  // (scores are already normalised so the peak sits near the top).
  const fx = (m: HeatmapMarker) => pad + clamp((m.startMs + m.durationMs / 2) / total) * (W - 2 * pad);
  const fy = (score: number) => yTop + (1 - clamp(score)) * (yBot - yTop);
  // A cubic Bézier stays inside the convex hull of its 4 control points, so keeping
  // every control point within the plot band guarantees the curve never overshoots
  // past the viewBox (which would clip the peaks/troughs flat).
  const clampY = (y: number) => (y < pad ? pad : y > H - pad ? H - pad : y);

  // Smooth the curve the way YouTube draws it: a Catmull-Rom spline through the
  // bucket centres, emitted as cubic béziers. Far nicer than straight segments
  // across 100 points, and the control points are derived from neighbours so the
  // line never overshoots into nonsense.
  const pts = markers.map((m) => ({ x: fx(m), y: fy(m.score) }));
  const smooth = (p: { x: number; y: number }[]): string => {
    if (p.length < 2) return "";
    let d = `M${p[0]!.x.toFixed(1)},${p[0]!.y.toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] ?? p[i]!;
      const p1 = p[i]!;
      const p2 = p[i + 1]!;
      const p3 = p[i + 2] ?? p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = clampY(p1.y + (p2.y - p0.y) / 6);
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = clampY(p2.y - (p3.y - p1.y) / 6);
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  };
  const line = smooth(pts);
  const area = `${line} L${pts[pts.length - 1]!.x.toFixed(1)},${H - pad} L${pts[0]!.x.toFixed(1)},${H - pad} Z`;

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

  // Ad/sponsor overlay: SponsorBlock ranges become shaded bands (with an HTML label,
  // since the viewBox is stretched and SVG text would distort); transcript point
  // markers become short ticks along the bottom axis. Positioned on the same time axis.
  const xAt = (ms: number) => pad + clamp(ms / total) * (W - 2 * pad);
  const adBands = adSegments
    .filter((s) => s.endMs != null && Number.isFinite(s.startMs))
    .map((s) => {
      const x0 = xAt(s.startMs);
      const x1 = xAt(s.endMs as number);
      return { x0, w: Math.max(2, x1 - x0), midPct: ((x0 + Math.max(2, x1 - x0) / 2) / W) * 100, label: AD_LABEL[s.category] ?? "Werbung" };
    });
  const adTicks = adSegments
    .filter((s) => s.endMs == null && Number.isFinite(s.startMs))
    .map((s) => xAt(s.startMs));
  const hasAds = adBands.length > 0 || adTicks.length > 0;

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
          {/* Ad/sponsor bands (behind the curve): where the ads sit on the timeline. */}
          {adBands.map((b, i) => (
            <g key={`ab${i}`}>
              <rect x={b.x0} y={pad} width={b.w} height={H - 2 * pad} fill="var(--bad)" fillOpacity={0.16} />
              <line x1={b.x0} y1={pad} x2={b.x0} y2={H - pad} stroke="var(--bad)" strokeWidth={1}
                strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
              <line x1={b.x0 + b.w} y1={pad} x2={b.x0 + b.w} y2={H - pad} stroke="var(--bad)" strokeWidth={1}
                strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          <path d={area} fill="var(--accent)" fillOpacity={0.24} />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          {/* Transcript-detected sponsor mentions: short ticks along the bottom axis. */}
          {adTicks.map((x, i) => (
            <line key={`at${i}`} x1={x} y1={H - pad} x2={x} y2={H - pad - 12} stroke="var(--bad)" strokeWidth={1.5}
              strokeOpacity={0.8} vectorEffect="non-scaling-stroke" />
          ))}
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
        {/* Band labels as HTML (the stretched viewBox would distort SVG text). */}
        {adBands.map((b, i) => (
          <span
            key={`abl${i}`}
            className="k-tl-tick"
            style={{ position: "absolute", bottom: -2, left: `${b.midPct}%`, transform: "translateX(-50%)", color: "var(--bad)", whiteSpace: "nowrap" }}
          >
            {b.label}
          </span>
        ))}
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
        {hasAds && (
          <>
            {" "}
            <span style={{ color: "var(--bad)" }}>Rot hinterlegt</span> zeigt, wo Werbung bzw. Sponsor-Segmente liegen
            {adBands.length > 0 && adTicks.length > 0
              ? " (Flächen aus SponsorBlock, Striche aus dem Transkript)"
              : adBands.length > 0
                ? " (aus SponsorBlock)"
                : " (im Transkript erkannt)"}
            .
          </>
        )}
      </p>
    </div>
  );
}
