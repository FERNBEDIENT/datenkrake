import type { ReactNode } from "react";
import { fmtNum } from "@/lib/fmt";
import type { PublishingPerChannel as PublishingPerChannelData } from "@/lib/api";

const MONTH_LABELS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTH_DOY = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];

export function channelColor(i: number, n: number): string {
  // evenly-spaced hues → distinct colours for each channel on the dark bg
  const hue = Math.round((i * 360) / Math.max(1, n));
  return `hsl(${hue} 55% 62%)`;
}

type Series = { label: string; color: string; values: number[] };

/** Overlaid line chart: each series normalised to its own share so channel
 *  *shapes* compare regardless of upload volume. */
function MultiLineChart({
  series,
  ticks,
  height = 150,
}: {
  series: Series[];
  ticks: Array<{ at: number; label: string }>;
  height?: number;
}) {
  const active = series.filter((s) => s.values.some((v) => v > 0));
  if (active.length === 0) return <p className="empty">keine Daten</p>;
  const size = active[0]!.values.length;
  const W = 560, H = height;
  const left = 34, right = 10, top = 12, bottom = 22;
  const plotW = W - left - right, plotH = H - top - bottom;

  // normalise each series to share (sum = 1)
  const norm = active.map((s) => {
    const sum = s.values.reduce((a, b) => a + b, 0) || 1;
    return s.values.map((v) => v / sum);
  });
  const globalMax = Math.max(1e-9, ...norm.flat());
  const xOf = (i: number) => left + (size <= 1 ? plotW / 2 : (i / (size - 1)) * plotW);
  const yOf = (v: number) => top + (1 - v / globalMax) * plotH;

  const nodes: ReactNode[] = [];
  for (const frac of [0, 0.5, 1]) {
    const y = top + (1 - frac) * plotH;
    nodes.push(<line key={`gl-${frac}`} x1={left} y1={y} x2={W - right} y2={y} stroke="var(--line)" strokeWidth="0.5" />);
  }
  for (const t of ticks) {
    const x = xOf(t.at);
    nodes.push(<text key={`xt-${t.at}`} x={x} y={H - bottom + 13} fontSize="8" fill="var(--fg-dim)" textAnchor="middle">{t.label}</text>);
  }
  active.forEach((s, si) => {
    const pts = norm[si]!.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    nodes.push(<polyline key={`l-${si}`} points={pts} fill="none" stroke={s.color} strokeWidth="1" strokeOpacity="0.8" />);
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 900, height: "auto", display: "block" }}>
      {nodes}
    </svg>
  );
}

export function PublishingPerChannel({ data }: { data: PublishingPerChannelData }) {
  const chans = data.channels;
  if (!chans || chans.length === 0) return null;
  const colors = chans.map((_, i) => channelColor(i, chans.length));
  const mk = (matrix: number[][]): Series[] =>
    chans.map((c, i) => ({ label: c.title ?? c.id, color: colors[i]!, values: matrix[i] ?? [] }));

  const hourTicks = Array.from({ length: 13 }, (_, k) => ({ at: k * 24, label: String(k * 2).padStart(2, "0") }));
  const minTicks = [0, 15, 30, 45, 59].map((m) => ({ at: m, label: ":" + String(m).padStart(2, "0") }));
  const domTicks = [1, 10, 20, 31].map((d) => ({ at: d - 1, label: String(d) }));
  const weekTicks = MONTH_LABELS.map((l, i) => ({ at: Math.round((MONTH_DOY[i]! - 1) / 7), label: l }));
  const doyTicks = MONTH_LABELS.map((l, i) => ({ at: MONTH_DOY[i]! - 1, label: l }));

  return (
    <>
      <div className="note">
        Jede Linie = ein Kanal, auf den eigenen Anteil normiert (Form vergleichbar, unabhängig von der Upload-Menge).
      </div>
      <div className="legend">
        {chans.map((c, i) => (
          <span className="legend-item" key={c.id}>
            <span className="swatch" style={{ background: colors[i] }} />
            <a href={`/c/${c.id}`}>{c.title ?? c.id}</a>
            <span className="dim"> ({fmtNum(c.n)})</span>
          </span>
        ))}
      </div>

      <h3>Tageszeit im 5-Minuten-Takt — pro Kanal</h3>
      <MultiLineChart series={mk(data.fiveMinOfDay)} ticks={hourTicks} />

      <h3>Minute innerhalb der Stunde — pro Kanal</h3>
      <MultiLineChart series={mk(data.minuteOfHour)} ticks={minTicks} height={140} />

      <h3>Tag im Monat — pro Kanal</h3>
      <MultiLineChart series={mk(data.dayOfMonth)} ticks={domTicks} height={140} />

      <h3>Woche im Jahr — pro Kanal</h3>
      <MultiLineChart series={mk(data.weekOfYear)} ticks={weekTicks} height={140} />

      <h3>Tag im Jahr — pro Kanal</h3>
      <MultiLineChart series={mk(data.dayOfYear)} ticks={doyTicks} />
    </>
  );
}
