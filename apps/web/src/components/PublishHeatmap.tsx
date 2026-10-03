import type { ReactNode } from "react";
import { fmtNum } from "@/lib/fmt";

export type HeatCell = { dow: number; hour: number; count: number };

const DOW_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/**
 * Weekday × hour publishing heatmap (Europe/Berlin), with marginal-sum bars.
 * Shared by the global stats page and the per-channel page.
 */
export function PublishHeatmap({
  cells,
  n,
  peakDow,
  peakHour,
  accent = "var(--accent)",
}: {
  cells: HeatCell[];
  n: number;
  peakDow: number;
  peakHour: number;
  accent?: string;
}) {
  const heatMax = Math.max(1, ...cells.map((c) => c.count));
  const heatGrid: number[][] = Array.from({ length: 7 }, () => new Array(24).fill(0));
  for (const c of cells) {
    if (c.dow >= 1 && c.dow <= 7 && c.hour >= 0 && c.hour <= 23) {
      heatGrid[c.dow - 1]![c.hour] = c.count;
    }
  }
  const dowTotals = heatGrid.map((row) => row.reduce((a, b) => a + b, 0));
  const hourTotals: number[] = new Array(24).fill(0);
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) hourTotals[h]! += heatGrid[d]![h]!;
  const dowMaxTotal = Math.max(1, ...dowTotals);
  const hourMaxTotal = Math.max(1, ...hourTotals);

  return (
    <>
      <svg className="pub-heat" viewBox="0 0 460 200" style={{ width: "100%", maxWidth: 720, height: "auto", display: "block" }}>
        {(() => {
          const cellW = 15;
          const cellH = 18;
          const left = 32;
          const top = 22;
          const nodes: ReactNode[] = [];
          for (let h = 0; h < 24; h++) {
            const x = left + h * cellW;
            if (h % 3 === 0) {
              nodes.push(<text key={`h-${h}`} x={x + cellW / 2} y={top - 6} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">{String(h).padStart(2, "0")}</text>);
            }
          }
          for (let d = 0; d < 7; d++) {
            const y = top + d * cellH;
            nodes.push(<text key={`d-${d}`} x={left - 6} y={y + cellH / 2 + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">{DOW_LABELS[d]}</text>);
            for (let h = 0; h < 24; h++) {
              const v = heatGrid[d]![h]!;
              const intensity = v / heatMax;
              const x = left + h * cellW;
              nodes.push(
                <rect key={`g-${d}-${h}`} x={x} y={y} width={cellW - 1} height={cellH - 1}
                  fill={accent}
                  fillOpacity={(intensity * 0.95 + (v > 0 ? 0.05 : 0)).toFixed(3)}
                  stroke="var(--line)" />,
              );
            }
          }
          const barTop = top + 7 * cellH + 6;
          const barH = 18;
          for (let h = 0; h < 24; h++) {
            const x = left + h * cellW;
            const bh = (hourTotals[h]! / hourMaxTotal) * barH;
            nodes.push(<rect key={`hb-${h}`} x={x} y={barTop + (barH - bh)} width={cellW - 1} height={bh} fill={accent} />);
          }
          nodes.push(<text key="hb-l" x={left - 6} y={barTop + barH / 2 + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">Σ Std.</text>);
          const rightX = left + 24 * cellW + 6;
          const barW = 26;
          for (let d = 0; d < 7; d++) {
            const y = top + d * cellH;
            const bw = (dowTotals[d]! / dowMaxTotal) * barW;
            nodes.push(<rect key={`db-${d}`} x={rightX} y={y} width={bw} height={cellH - 1} fill={accent} />);
          }
          nodes.push(<text key="db-l" x={rightX} y={top - 6} fontSize="9" fill="var(--fg-dim)">Σ Tag</text>);
          return nodes;
        })()}
      </svg>
      <div className="note">
        Wochentag × Stunde (Europe/Berlin). Stichprobe: {fmtNum(n)} Videos. Seitliche Balken = Randsummen.
        {n > 0 ? <> Peak: {DOW_LABELS[peakDow - 1]} {String(peakHour).padStart(2, "0")}:00.</> : null}
      </div>
    </>
  );
}

export { DOW_LABELS };
