import { fmtNum, fmtShort, fmtDec, fmtPct } from "@/lib/fmt";
import { TapReadout } from "./ChartTap";

// Extra kiosk charts — the "mind-blowing" panels: relations (correlations,
// scatter + fit), statistical laws (Zipf, Benford, Pareto/power-law) and
// derived headline numbers. Pure server components, big touch targets, no
// hover-only information — every legend and value is printed on the page so a
// wall display reads at a glance. Styling mirrors KioskCharts.tsx: thin
// non-scaling strokes, flat translucent fills, HA palette via CSS vars.

const ACCENT = "var(--accent)";
const ACCENT2 = "var(--accent-color)"; // HA orange, second series
const LINE = "var(--line)";
const DIM = "var(--fg-dim)";
const GOOD = "var(--good)";
const BAD = "var(--bad)";

/** A single headline figure with a value, label and one line of context. */
export function BigStat({
  value,
  label,
  context,
  tone,
}: {
  value: string;
  label: string;
  context?: string;
  tone?: "good" | "bad" | "accent";
}) {
  // the highlight is HA's orange accent, not the primary blue: blue marks what a
  // tap opens on the touchscreen, and a figure doesn't open anything
  const color =
    tone === "good" ? GOOD : tone === "bad" ? BAD : tone === "accent" ? ACCENT2 : undefined;
  return (
    <div className="k-bigstat">
      <div className="k-bigstat-v" style={color ? { color } : undefined}>{value}</div>
      <div className="k-bigstat-l">{label}</div>
      {context ? <div className="k-bigstat-c">{context}</div> : null}
    </div>
  );
}

/** Grid wrapper for BigStat callouts. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="k-bigstats">{children}</div>;
}

/**
 * Diverging horizontal bars for signed correlations (Spearman ρ ∈ [-1, 1]).
 * Bars grow left (negative, red) or right (positive, green) from a centre axis —
 * the clearest way to show "what moves together" on a glance display.
 */
export function CorrelationBars({
  data,
}: {
  data: { label: string; rho: number; n: number }[];
}) {
  if (data.length === 0) return <p className="k-empty">keine Daten</p>;
  return (
    <div className="k-corr">
      {data.map((d, i) => {
        const pct = Math.min(50, Math.abs(d.rho) * 50);
        const pos = d.rho >= 0;
        return (
          <div className="k-corr-row" key={i}>
            <span className="k-corr-label">{d.label}</span>
            <span className="k-corr-track">
              <span className="k-corr-axis" />
              <span
                className="k-corr-fill"
                style={{
                  width: `${pct}%`,
                  left: pos ? "50%" : `${50 - pct}%`,
                  background: pos ? GOOD : BAD,
                }}
              />
            </span>
            <span className="k-corr-val" style={{ color: pos ? GOOD : BAD }}>
              {pos ? "+" : "−"}
              {fmtDec(Math.abs(d.rho), 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Scatter plot with optional log axes and a regression line. Used for the
 * views↔likes scaling relation. Points are drawn small and translucent so the
 * cloud's shape reads even with hundreds of dots.
 */
export function Scatter({
  points,
  fit,
  xLabel,
  yLabel,
  log = true,
  height = 300,
}: {
  points: { x: number; y: number }[];
  fit?: { slope: number; intercept: number; r2: number };
  xLabel: string;
  yLabel: string;
  log?: boolean;
  height?: number;
}) {
  const pts = points.filter((p) => (log ? p.x > 0 && p.y > 0 : isFinite(p.x) && isFinite(p.y)));
  if (pts.length < 3) return <p className="k-empty">zu wenige Datenpunkte</p>;
  const tx = (v: number) => (log ? Math.log10(v) : v);
  const xs = pts.map((p) => tx(p.x));
  const ys = pts.map((p) => tx(p.y));
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const ymin = Math.min(...ys), ymax = Math.max(...ys);
  const xspan = xmax - xmin || 1;
  const yspan = ymax - ymin || 1;
  const W = 320, H = 320, pad = 10;
  const px = (lx: number) => pad + ((lx - xmin) / xspan) * (W - 2 * pad);
  const py = (ly: number) => H - pad - ((ly - ymin) / yspan) * (H - 2 * pad);
  // Regression line spans the x-range; fit is in log space when log=true.
  const fitLine =
    fit && fit.r2 > 0
      ? (() => {
          const x0 = xmin, x1 = xmax;
          const y0 = fit.slope * x0 + fit.intercept;
          const y1 = fit.slope * x1 + fit.intercept;
          return `M${px(x0).toFixed(1)},${py(y0).toFixed(1)} L${px(x1).toFixed(1)},${py(y1).toFixed(1)}`;
        })()
      : null;
  const grid = [0.25, 0.5, 0.75];
  return (
    <div className="k-scatter">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 480, height: "auto" }} preserveAspectRatio="xMidYMid meet">
        {grid.map((g) => (
          <line key={`gx${g}`} x1={pad + g * (W - 2 * pad)} y1={pad} x2={pad + g * (W - 2 * pad)} y2={H - pad} stroke={LINE} strokeWidth={0.75} />
        ))}
        {grid.map((g) => (
          <line key={`gy${g}`} x1={pad} y1={pad + g * (H - 2 * pad)} x2={W - pad} y2={pad + g * (H - 2 * pad)} stroke={LINE} strokeWidth={0.75} />
        ))}
        <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} fill="none" stroke={LINE} />
        {pts.map((p, i) => (
          <circle key={i} cx={px(tx(p.x)).toFixed(1)} cy={py(tx(p.y)).toFixed(1)} r={2.2} fill={ACCENT} fillOpacity={0.35} />
        ))}
        {fitLine ? <path d={fitLine} stroke={ACCENT2} strokeWidth={2} fill="none" /> : null}
      </svg>
      <div className="k-scatter-axes">
        <span className="k-scatter-y">↑ {yLabel}</span>
        <span className="k-scatter-x">{xLabel} →</span>
        {log ? <span className="k-scatter-log">log·log-Skala</span> : null}
        {fit && fit.r2 > 0 ? (
          <span className="k-scatter-fit">
            Steigung {fmtDec(fit.slope, 2)} · R²&nbsp;{fmtDec(fit.r2, 2)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Benford's law: leading-digit distribution of view counts (observed bars)
 * against the expected log-law curve (markers). When real-world counts hug the
 * curve it's a small "the numbers are natural" reveal.
 */
export function BenfordChart({
  digits,
  chiSquare,
  height = 200,
}: {
  digits: { digit: number; observedShare: number; expectedShare: number }[];
  chiSquare: number;
  height?: number;
}) {
  if (digits.length === 0) return <p className="k-empty">keine Daten</p>;
  const W = 360, H = 200, pad = 16;
  const max = Math.max(...digits.map((d) => Math.max(d.observedShare, d.expectedShare))) || 1;
  const bw = (W - 2 * pad) / digits.length;
  const py = (v: number) => H - pad - (v / max) * (H - 2 * pad);
  const expLine = digits
    .map((d, i) => `${i === 0 ? "M" : "L"}${(pad + i * bw + bw / 2).toFixed(1)},${py(d.expectedShare).toFixed(1)}`)
    .join(" ");
  return (
    <div className="k-benford" style={{ height: "auto" }}>
      <svg className="k-benford-svg" viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 520, height: "auto" }}>
        {digits.map((d, i) => {
          const x = pad + i * bw + bw * 0.18;
          const w = bw * 0.64;
          const y = py(d.observedShare);
          return (
            <g key={d.digit}>
              <rect x={x} y={y} width={w} height={H - pad - y} fill={ACCENT} fillOpacity={0.55} />
              <text x={pad + i * bw + bw / 2} y={H - 4} fontSize="11" fill={DIM} textAnchor="middle">{d.digit}</text>
            </g>
          );
        })}
        <path d={expLine} stroke={ACCENT2} strokeWidth={2} fill="none" />
        {digits.map((d, i) => (
          <circle key={`e${d.digit}`} cx={pad + i * bw + bw / 2} cy={py(d.expectedShare)} r={2.5} fill={ACCENT2} />
        ))}
      </svg>
      <div className="k-chart-legend">
        <span><i style={{ background: ACCENT, opacity: 0.55 }} /> beobachtet (führende Ziffer)</span>
        <span><i style={{ background: ACCENT2 }} /> Benford-Erwartung</span>
      </div>
    </div>
  );
}

/**
 * Zipf's law: word frequency vs rank on log-log axes. A near-straight line is
 * the classic signature of natural language. Shows the fitted exponent.
 */
export function ZipfChart({
  topN,
  exponent,
  r2,
  height = 240,
}: {
  topN: { rank: number; freq: number; word: string }[];
  exponent: number;
  r2: number;
  height?: number;
}) {
  const pts = topN.filter((p) => p.rank > 0 && p.freq > 0);
  if (pts.length < 3) return <p className="k-empty">keine Daten</p>;
  const xs = pts.map((p) => Math.log10(p.rank));
  const ys = pts.map((p) => Math.log10(p.freq));
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const ymin = Math.min(...ys), ymax = Math.max(...ys);
  const xspan = xmax - xmin || 1, yspan = ymax - ymin || 1;
  const W = 360, H = 240, pad = 12;
  const px = (lx: number) => pad + ((lx - xmin) / xspan) * (W - 2 * pad);
  const py = (ly: number) => H - pad - ((ly - ymin) / yspan) * (H - 2 * pad);
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${px(xs[i]!).toFixed(1)},${py(ys[i]!).toFixed(1)}`).join(" ");
  // A handful of word labels along the curve.
  const labelIdx = [0, Math.floor(pts.length * 0.25), Math.floor(pts.length * 0.6), pts.length - 1];
  return (
    <div className="k-zipf">
      <svg className="k-zipf-svg" viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 520, height: "auto" }}>
        <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} fill="none" stroke={LINE} />
        <path d={path} stroke={ACCENT} strokeWidth={1.5} fill="none" vectorEffect="non-scaling-stroke" />
        {pts.map((p, i) => (
          <circle key={i} cx={px(xs[i]!)} cy={py(ys[i]!)} r={2} fill={ACCENT} />
        ))}
        {labelIdx.map((idx) => {
          const p = pts[idx];
          if (!p) return null;
          return (
            <text key={idx} x={Math.min(W - 4, px(xs[idx]!) + 4)} y={Math.max(12, py(ys[idx]!) - 4)} fontSize="11" fill={DIM} textAnchor={idx === pts.length - 1 ? "end" : "start"}>
              {p.word}
            </text>
          );
        })}
      </svg>
      <div className="k-chart-legend">
        <span>Häufigkeit ↓ über Rang → (log·log)</span>
        <span>Exponent ≈ {fmtDec(exponent, 2)} · R²&nbsp;{fmtDec(r2, 2)}</span>
      </div>
    </div>
  );
}

/**
 * Pareto / power-law concentration: "the top X% of videos collect Y% of all
 * views." Renders each slice as a labelled mini-meter.
 */
export function ParetoBars({
  slices,
  unit = "Videos",
  metric = "Aufrufe",
}: {
  slices: { topPct: number; shareOfTotal: number; count: number }[];
  unit?: string;
  metric?: string;
}) {
  if (slices.length === 0) return <p className="k-empty">keine Daten</p>;
  return (
    <div className="k-pareto">
      {slices.map((s, i) => (
        <div className="k-pareto-row" key={i}>
          <span className="k-pareto-head">
            Top&nbsp;{fmtPct(s.topPct, { digits: s.topPct < 1 ? 1 : 0 })} {unit}
          </span>
          <span className="k-pareto-track">
            <span className="k-pareto-fill" style={{ width: `${Math.min(100, s.shareOfTotal * 100)}%` }} />
          </span>
          <span className="k-pareto-val">{fmtPct(s.shareOfTotal * 100)} der {metric}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Distribution of commenters by how many distinct channels they comment on —
 * the cross-pollination of the smart-home community.
 */
export function CrossChannelBars({
  data,
  maxChannels = 8,
}: {
  data: { channelsFollowed: number; authors: number }[];
  maxChannels?: number;
}) {
  if (data.length === 0) return <p className="k-empty">keine Daten</p>;
  // Collapse the long tail into a final "N+" bucket.
  const buckets = new Map<number, number>();
  for (const d of data) {
    const k = Math.min(d.channelsFollowed, maxChannels);
    buckets.set(k, (buckets.get(k) ?? 0) + d.authors);
  }
  const rows = [...buckets.entries()].sort((a, b) => a[0] - b[0]);
  const max = Math.max(1, ...rows.map(([, v]) => v));
  const label = (k: number, v: number) =>
    `${k === maxChannels ? `${k}+` : k} ${k === 1 ? "Kanal" : "Kanäle"}: ${fmtNum(v)} Personen`;
  return (
    <TapReadout labels={rows.map(([k, v]) => label(k, v))} hint="Balken antippen zeigt den Wert">
      <div className="k-barsv" data-tap-plot style={{ height: 180 }}>
        {rows.map(([k, v]) => (
          <div className="k-barsv-col" key={k} title={`${k} Kanäle: ${fmtNum(v)} Personen`}>
            <span className="k-barsv-bar" style={{ height: `${(v / max) * 100}%` }} />
            <span className="k-barsv-x">{k === maxChannels ? `${k}+` : k}</span>
          </div>
        ))}
      </div>
    </TapReadout>
  );
}

/** Horizontal comparison bars (e.g. engagement tiers: mean likes per group). */
export function CompareBars({
  data,
  fmt = fmtShort,
  unit,
}: {
  data: { label: string; value: number; color?: string }[];
  fmt?: (n: number) => string;
  unit?: string;
}) {
  if (data.length === 0) return <p className="k-empty">keine Daten</p>;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="k-bars">
      {data.map((d, i) => (
        <div className="k-bar-row" key={i}>
          <span className="k-bar-label k-bar-label-sm">{d.label}</span>
          <span className="k-bar-track">
            <span className="k-bar-fill" style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? ACCENT }} />
          </span>
          <span className="k-bar-val">{fmt(d.value)}{unit ? ` ${unit}` : ""}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Day-of-week × hour activity grid, generic over any {dow,hour,count} cells.
 * `dowBase` is the value that means Monday: PublishHeatmap data is 1-indexed
 * (1=Mon), the comment timing grid is 0-indexed (0=Mon).
 */
export function ActivityGrid({
  cells,
  caption,
  dowBase = 0,
}: {
  cells: { dow: number; hour: number; count: number }[];
  caption?: string;
  dowBase?: number;
}) {
  const DOW = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const grid: number[][] = Array.from({ length: 7 }, () => new Array(24).fill(0));
  let max = 1;
  for (const c of cells) {
    const d = c.dow - dowBase;
    if (d >= 0 && d <= 6 && c.hour >= 0 && c.hour <= 23) {
      grid[d]![c.hour] = c.count;
      if (c.count > max) max = c.count;
    }
  }
  const cellW = 15, cellH = 18, left = 30, top = 20;
  return (
    <div className="k-actgrid">
      <svg viewBox="0 0 400 170" style={{ width: "100%", maxWidth: 640, height: "auto", display: "block" }}>
        {Array.from({ length: 24 }, (_, h) =>
          h % 3 === 0 ? (
            <text key={`h${h}`} x={left + h * cellW + cellW / 2} y={top - 6} fontSize="9" fill={DIM} textAnchor="middle">{String(h).padStart(2, "0")}</text>
          ) : null,
        )}
        {grid.map((row, d) => (
          <g key={d}>
            <text x={left - 6} y={top + d * cellH + cellH / 2 + 3} fontSize="9" fill={DIM} textAnchor="end">{DOW[d]}</text>
            {row.map((v, h) => (
              <rect key={h} x={left + h * cellW} y={top + d * cellH} width={cellW - 1} height={cellH - 1}
                fill={ACCENT} fillOpacity={(v / max) * 0.95 + (v > 0 ? 0.05 : 0)} stroke={LINE} strokeWidth={0.5} />
            ))}
          </g>
        ))}
      </svg>
      {caption ? <p className="k-card-note" style={{ margin: "10px 0 0" }}>{caption}</p> : null}
    </div>
  );
}
