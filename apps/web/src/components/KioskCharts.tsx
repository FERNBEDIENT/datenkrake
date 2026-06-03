import { fmtNum, fmtShort } from "@/lib/fmt";

// Plain SVG charts for the kiosk. Pure server components (no interactivity needed
// on a wall display), styled with the shared CSS variables.

const ACCENT = "var(--accent)";
const LINE = "var(--line)";
const DIM = "var(--fg-dim)";

/** Filled area + line chart for a single series (e.g. views over time). */
export function AreaChart({
  values,
  height = 160,
  baselineZero = false,
}: {
  values: number[];
  height?: number;
  baselineZero?: boolean;
}) {
  if (values.length < 2) return <p className="k-empty">zu wenige Datenpunkte</p>;
  const W = 1000;
  const H = height;
  const pad = 6;
  const max = Math.max(...values);
  const min = baselineZero ? 0 : Math.min(...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - (v - min) / span) * (H - 2 * pad);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`;
  return (
    <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }}>
      <path d={area} fill={ACCENT} fillOpacity={0.14} />
      <path d={line} fill="none" stroke={ACCENT} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Vertical bar chart with sparse x-axis labels. */
export function BarsV({
  data,
  height = 180,
  fmt = fmtShort,
}: {
  data: { label: string; value: number }[];
  height?: number;
  fmt?: (n: number) => string;
}) {
  if (data.length === 0) return <p className="k-empty">keine Daten</p>;
  const max = Math.max(1, ...data.map((d) => d.value));
  const everyN = Math.ceil(data.length / 12);
  return (
    <div className="k-barsv" style={{ height }}>
      {data.map((d, i) => (
        <div className="k-barsv-col" key={i} title={`${d.label}: ${fmt(d.value)}`}>
          <span className="k-barsv-bar" style={{ height: `${(d.value / max) * 100}%` }} />
          <span className="k-barsv-x">{i % everyN === 0 ? d.label : ""}</span>
        </div>
      ))}
    </div>
  );
}

/** Lorenz curve (inequality): equality diagonal + cumulative-share curve. */
export function LorenzCurve({
  points,
  gini,
  height = 220,
  caption,
}: {
  points: { p: number; q: number }[];
  gini: number;
  height?: number;
  caption?: string;
}) {
  if (points.length < 2) return <p className="k-empty">keine Daten</p>;
  const S = 220;
  const pad = 8;
  const sx = (p: number) => pad + p * (S - 2 * pad);
  const sy = (q: number) => S - pad - q * (S - 2 * pad);
  const curve = points.map((pt, i) => `${i === 0 ? "M" : "L"}${sx(pt.p).toFixed(1)},${sy(pt.q).toFixed(1)}`).join(" ");
  const fill = `${curve} L${sx(1)},${sy(0)} Z`;
  return (
    <div className="k-lorenz">
      <svg viewBox={`0 0 ${S} ${S}`} style={{ width: height, height, maxWidth: "100%" }}>
        <rect x={pad} y={pad} width={S - 2 * pad} height={S - 2 * pad} fill="none" stroke={LINE} />
        <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke={DIM} strokeDasharray="4 4" />
        <path d={fill} fill={ACCENT} fillOpacity={0.12} />
        <path d={curve} fill="none" stroke={ACCENT} strokeWidth={2.5} />
      </svg>
      <div className="k-lorenz-meta">
        <div className="v">{gini.toFixed(2)}</div>
        <div className="l">Gini-Koeffizient</div>
        {caption ? <p className="k-card-note" style={{ margin: "8px 0 0" }}>{caption}</p> : null}
      </div>
    </div>
  );
}

/** Stacked horizontal bar for a positive / neutral / negative split. */
export function SentimentBar({
  positivePct,
  neutralPct,
  negativePct,
}: {
  positivePct: number;
  neutralPct: number;
  negativePct: number;
}) {
  return (
    <div>
      <div className="k-sentbar">
        <span style={{ width: `${positivePct}%`, background: "var(--accent)" }} />
        <span style={{ width: `${neutralPct}%`, background: "var(--fg-mute)" }} />
        <span style={{ width: `${negativePct}%`, background: "var(--bad)" }} />
      </div>
      <div className="k-sentlegend">
        <span><i style={{ background: "var(--accent)" }} /> positiv {positivePct.toFixed(0)}%</span>
        <span><i style={{ background: "var(--fg-mute)" }} /> neutral {neutralPct.toFixed(0)}%</span>
        <span><i style={{ background: "var(--bad)" }} /> negativ {negativePct.toFixed(0)}%</span>
      </div>
    </div>
  );
}

/** Horizontal labelled bars (top-N lists). */
export function HBars({
  data,
  href,
}: {
  data: { id?: string; label: string; value: number }[];
  href?: (id: string) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="k-bars">
      {data.map((d, i) => {
        const inner = (
          <>
            <span className="k-bar-label">{d.label}</span>
            <span className="k-bar-track">
              <span className="k-bar-fill" style={{ width: `${(d.value / max) * 100}%` }} />
            </span>
            <span className="k-bar-val">{fmtNum(d.value)}</span>
          </>
        );
        return href && d.id ? (
          <a key={i} href={href(d.id)} className="k-bar-row">{inner}</a>
        ) : (
          <div key={i} className="k-bar-row">{inner}</div>
        );
      })}
    </div>
  );
}
