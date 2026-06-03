import type { ReactNode } from "react";
import { fmtNum } from "@/lib/fmt";
import { DOW_LABELS } from "@/components/PublishHeatmap";
import type { PublishingDetail as PublishingDetailData } from "@/lib/api";

function slotLabel(slot: number): string {
  const hh = Math.floor(slot / 2);
  const mm = (slot % 2) * 30;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function hourLabel(h: number): string {
  const hh = Math.floor(h) % 24;
  const mm = Math.round((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Generic 1-D bar chart with y max/half gridlines and custom x ticks. */
function BarChart({
  values,
  ticks,
  height = 150,
  maxWidthPx = 760,
}: {
  values: number[];
  ticks: Array<{ at: number; label: string }>;
  height?: number;
  maxWidthPx?: number;
}) {
  if (values.length === 0 || values.every((v) => v === 0)) return <p className="empty">keine Daten</p>;
  const W = 560, H = height;
  const left = 34, right = 10, top = 12, bottom = 22;
  const plotW = W - left - right, plotH = H - top - bottom;
  const max = Math.max(1, ...values);
  const bw = plotW / values.length;
  const nodes: ReactNode[] = [];
  for (const frac of [0, 0.5, 1]) {
    const y = top + (1 - frac) * plotH;
    nodes.push(<line key={`yl-${frac}`} x1={left} y1={y} x2={W - right} y2={y} stroke="var(--line)" strokeWidth="0.5" />);
    nodes.push(<text key={`yt-${frac}`} x={left - 5} y={y + 3} fontSize="8" fill="var(--fg-dim)" textAnchor="end">{Math.round(max * frac)}</text>);
  }
  values.forEach((v, i) => {
    const h = (v / max) * plotH;
    nodes.push(<rect key={`b-${i}`} x={left + i * bw} y={top + (plotH - h)} width={Math.max(0.5, bw - 0.4)} height={h} fill="var(--accent)" />);
  });
  for (const t of ticks) {
    const x = left + (t.at + 0.5) * bw;
    nodes.push(<line key={`xt-${t.at}`} x1={x} y1={top + plotH} x2={x} y2={top + plotH + 3} stroke="var(--fg-dim)" strokeWidth="0.5" />);
    nodes.push(<text key={`xtl-${t.at}`} x={x} y={H - bottom + 13} fontSize="8" fill="var(--fg-dim)" textAnchor="middle">{t.label}</text>);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: maxWidthPx, height: "auto", display: "block" }}>
      {nodes}
    </svg>
  );
}

const MONTH_LABELS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTH_DOY = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335]; // day-of-year of each month start (non-leap)

/** 7 weekdays × 48 half-hour columns. */
function HalfHourHeatmap({ data }: { data: PublishingDetailData }) {
  const grid: number[][] = Array.from({ length: 7 }, () => new Array(48).fill(0));
  for (const c of data.halfHourHeatmap) {
    if (c.dow >= 1 && c.dow <= 7 && c.slot >= 0 && c.slot <= 47) grid[c.dow - 1]![c.slot] = c.count;
  }
  const max = Math.max(1, ...data.halfHourHeatmap.map((c) => c.count));
  const slotTotals = new Array(48).fill(0);
  const dowTotals = new Array(7).fill(0);
  for (let d = 0; d < 7; d++) for (let s = 0; s < 48; s++) { slotTotals[s] += grid[d]![s]!; dowTotals[d] += grid[d]![s]!; }
  const slotMax = Math.max(1, ...slotTotals);
  const dowMax = Math.max(1, ...dowTotals);

  const left = 34, top = 20, cellW = 10, cellH = 16;
  const nodes: ReactNode[] = [];
  for (let s = 0; s < 48; s += 4) {
    nodes.push(<text key={`h-${s}`} x={left + s * cellW + cellW / 2} y={top - 6} fontSize="8" fill="var(--fg-dim)" textAnchor="middle">{String(s / 2).padStart(2, "0")}</text>);
  }
  for (let d = 0; d < 7; d++) {
    const y = top + d * cellH;
    nodes.push(<text key={`d-${d}`} x={left - 6} y={y + cellH / 2 + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">{DOW_LABELS[d]}</text>);
    for (let s = 0; s < 48; s++) {
      const v = grid[d]![s]!;
      const intensity = v / max;
      nodes.push(
        <rect key={`g-${d}-${s}`} x={left + s * cellW} y={y} width={cellW - 0.5} height={cellH - 1}
          fill={`rgba(207, 184, 140, ${(intensity * 0.95 + (v > 0 ? 0.05 : 0)).toFixed(3)})`} />,
      );
    }
  }
  // bottom marginal (per ½-hour)
  const barTop = top + 7 * cellH + 6, barH = 16;
  for (let s = 0; s < 48; s++) {
    const bh = (slotTotals[s] / slotMax) * barH;
    nodes.push(<rect key={`sb-${s}`} x={left + s * cellW} y={barTop + (barH - bh)} width={cellW - 0.5} height={bh} fill="var(--accent)" />);
  }
  nodes.push(<text key="sb-l" x={left - 6} y={barTop + barH / 2 + 3} fontSize="8" fill="var(--fg-dim)" textAnchor="end">Σ</text>);
  // right marginal (per day)
  const rightX = left + 48 * cellW + 6, barW = 28;
  for (let d = 0; d < 7; d++) {
    const bw = (dowTotals[d] / dowMax) * barW;
    nodes.push(<rect key={`db-${d}`} x={rightX} y={top + d * cellH} width={bw} height={cellH - 1} fill="var(--accent)" />);
  }
  return (
    <svg viewBox="0 0 540 180" style={{ width: "100%", maxWidth: 900, height: "auto", display: "block" }}>
      {nodes}
    </svg>
  );
}

/** Average time-of-day per year, with a ±1σ spread band. */
function YearAvgChart({ data }: { data: PublishingDetailData }) {
  const pts = data.byYear.filter((p) => p.n > 0);
  if (pts.length === 0) return <p className="empty">keine Daten</p>;
  const left = 40, right = 12, top = 14, bottom = 24;
  const W = 560, H = 220;
  const plotW = W - left - right, plotH = H - top - bottom;
  const years = pts.map((p) => p.year);
  const minY = Math.min(...years), maxY = Math.max(...years);
  const xOf = (year: number) => left + (maxY === minY ? plotW / 2 : ((year - minY) / (maxY - minY)) * plotW);
  const yOf = (hour: number) => top + (1 - Math.min(24, Math.max(0, hour)) / 24) * plotH;

  const nodes: ReactNode[] = [];
  // y gridlines at 0,6,12,18,24
  for (const h of [0, 6, 12, 18, 24]) {
    const y = yOf(h);
    nodes.push(<line key={`gl-${h}`} x1={left} y1={y} x2={W - right} y2={y} stroke="var(--line)" strokeWidth="0.5" />);
    nodes.push(<text key={`gt-${h}`} x={left - 6} y={y + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">{String(h).padStart(2, "0")}:00</text>);
  }
  // spread band (avg ± std)
  const bandTop = pts.map((p) => `${xOf(p.year)},${yOf(p.avgHour + p.stdHours)}`);
  const bandBot = pts.map((p) => `${xOf(p.year)},${yOf(p.avgHour - p.stdHours)}`).reverse();
  if (pts.length >= 2) {
    nodes.push(<polygon key="band" points={[...bandTop, ...bandBot].join(" ")} fill="rgba(207, 184, 140, 0.15)" stroke="none" />);
  }
  // mean line
  if (pts.length >= 2) {
    nodes.push(<polyline key="line" points={pts.map((p) => `${xOf(p.year)},${yOf(p.avgHour)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="1.5" />);
  }
  // points + x labels
  for (const p of pts) {
    const x = xOf(p.year), y = yOf(p.avgHour);
    nodes.push(<circle key={`pt-${p.year}`} cx={x} cy={y} r={2.5} fill="var(--accent)" />);
    nodes.push(<text key={`xl-${p.year}`} x={x} y={H - bottom + 14} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">{p.year}</text>);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 760, height: "auto", display: "block" }}>
      {nodes}
    </svg>
  );
}

/** Videos published per month across full history. */
function CadenceChart({ data }: { data: PublishingDetailData }) {
  const m = data.monthly;
  if (m.length === 0) return <p className="empty">keine Daten</p>;
  const left = 34, right = 10, top = 12, bottom = 22;
  const W = 560, H = 170;
  const plotW = W - left - right, plotH = H - top - bottom;
  const max = Math.max(1, ...m.map((x) => x.count));
  const bw = plotW / m.length;
  const nodes: ReactNode[] = [];
  // y axis ticks
  for (const frac of [0, 0.5, 1]) {
    const y = top + (1 - frac) * plotH;
    nodes.push(<line key={`yl-${frac}`} x1={left} y1={y} x2={W - right} y2={y} stroke="var(--line)" strokeWidth="0.5" />);
    nodes.push(<text key={`yt-${frac}`} x={left - 5} y={y + 3} fontSize="8" fill="var(--fg-dim)" textAnchor="end">{Math.round(max * frac)}</text>);
  }
  m.forEach((x, i) => {
    const h = (x.count / max) * plotH;
    nodes.push(<rect key={`b-${i}`} x={left + i * bw} y={top + (plotH - h)} width={Math.max(0.8, bw - 0.5)} height={h} fill="var(--accent)" />);
    // year label at each January (or first bucket of a new year)
    const year = x.month.slice(0, 4);
    const prevYear = i > 0 ? m[i - 1]!.month.slice(0, 4) : null;
    if (x.month.endsWith("-01") || prevYear !== year) {
      nodes.push(<text key={`xl-${i}`} x={left + i * bw} y={H - bottom + 14} fontSize="8" fill="var(--fg-dim)" textAnchor="middle">{year}</text>);
    }
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 760, height: "auto", display: "block" }}>
      {nodes}
    </svg>
  );
}

export function PublishingDetail({ data }: { data: PublishingDetailData }) {
  if (!data || data.n === 0) return null;
  const gap = data.medianGapDays;
  const gapLabel =
    gap == null ? "—" : gap >= 1 ? `${gap.toFixed(1)} T` : `${Math.round(gap * 24)} h`;
  return (
    <>
      <div className="cols-4">
        <div className="stat-card">
          <div className="v">{slotLabel(data.peakSlotSlot)}</div>
          <div className="l">häufigster Slot ({DOW_LABELS[data.peakSlotDow - 1]})</div>
        </div>
        <div className="stat-card">
          <div className="v">{data.onHourPct.toFixed(0)}%</div>
          <div className="l">exakt auf :00 (geplant)</div>
        </div>
        <div className="stat-card">
          <div className="v">{data.onQuarterPct.toFixed(0)}%</div>
          <div className="l">auf :00/:15/:30/:45</div>
        </div>
        <div className="stat-card">
          <div className="v">{data.weekdayPct.toFixed(0)}/{data.weekendPct.toFixed(0)}%</div>
          <div className="l">Werktag / Wochenende</div>
        </div>
        <div className="stat-card">
          <div className="v">{gapLabel}</div>
          <div className="l">Median-Abstand zw. Uploads</div>
        </div>
      </div>

      <h3>Detail-Heatmap (½-Stunden-Auflösung)</h3>
      <HalfHourHeatmap data={data} />
      <div className="note">Wochentag × Halbstunde (Europe/Berlin). Untere Balken = Σ je Halbstunde, rechte = Σ je Tag.</div>

      <h3>Ø Veröffentlichungszeit über die Jahre</h3>
      <YearAvgChart data={data} />
      <div className="note">
        Zirkulärer Mittelwert der Uhrzeit je Jahr (0–24 h), Band = ±1σ Streuung.
        {data.byYear.length > 0 ? <> Aktuell: {hourLabel(data.byYear[data.byYear.length - 1]!.avgHour)} Uhr.</> : null}
      </div>

      <h3>Upload-Frequenz im Zeitverlauf</h3>
      <CadenceChart data={data} />
      <div className="note">Veröffentlichte Videos je Monat. Stichprobe gesamt: {fmtNum(data.n)} Videos.</div>

      <h3>Tageszeit im 5-Minuten-Takt</h3>
      <BarChart
        values={data.fiveMinOfDay}
        ticks={Array.from({ length: 13 }, (_, k) => ({ at: k * 24, label: String(k * 2).padStart(2, "0") }))}
      />
      <div className="note">Uploads je 5-Minuten-Fenster über den Tag (288 Klassen, Europe/Berlin). x-Achse = Stunde.</div>

      <h3>Minute innerhalb der Stunde</h3>
      <BarChart
        values={data.minuteOfHour}
        ticks={[0, 10, 15, 20, 30, 40, 45, 50].map((m) => ({ at: m, label: ":" + String(m).padStart(2, "0") }))}
        height={140}
      />
      <div className="note">Auf welche Minute der Stunde Uploads fallen — Ausschläge bei :00/:15/:30/:45 zeigen geplante Veröffentlichungen.</div>

      <h3>Tag im Monat</h3>
      <BarChart
        values={data.dayOfMonth}
        ticks={[1, 5, 10, 15, 20, 25, 31].map((d) => ({ at: d - 1, label: String(d) }))}
        height={140}
      />
      <div className="note">Verteilung über die Kalendertage 1–31.</div>

      <h3>Woche im Jahr</h3>
      <BarChart
        values={data.weekOfYear}
        ticks={MONTH_LABELS.map((l, i) => ({ at: Math.round((MONTH_DOY[i]! - 1) / 7), label: l }))}
        height={140}
      />
      <div className="note">ISO-Kalenderwochen 1–53 — zeigt Saisonalität übers Jahr.</div>

      <h3>Tag im Jahr</h3>
      <BarChart
        values={data.dayOfYear}
        ticks={MONTH_LABELS.map((l, i) => ({ at: MONTH_DOY[i]! - 1, label: l }))}
      />
      <div className="note">Tagesgenaue Verteilung übers Jahr (1–366).</div>
    </>
  );
}
