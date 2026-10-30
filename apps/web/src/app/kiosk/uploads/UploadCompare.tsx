"use client";

import { useMemo, useState } from "react";
import type { UploadRhythm, UploadRhythmChannel, UploadRhythmPeriodKey } from "@/lib/api";
import { CompareBars, ActivityGrid } from "@/components/KioskStats";
import { TapReadout } from "@/components/ChartTap";
import { chanColor, fmtClock, DOW_SHORT, DOW_FULL } from "./rhythm";
import { fmtRate, fmtPct, NBSP } from "@/lib/fmt";

const ACCENT2 = "var(--accent-color)";

// Year selector for the comparison card. Every metric below is recomputed by the API
// on just this window, so switching is an instant client-side swap of the bundle.
const PERIOD_OPTIONS: { key: UploadRhythmPeriodKey; label: string }[] = [
  { key: "3m", label: "Letzte 3 Monate" },
  { key: "1y", label: "Letztes Jahr" },
  { key: "3y", label: "Letzte 3 Jahre" },
  { key: "all", label: "Gesamt" },
];

// 24-hour polar "rose" of upload times — reads like a clock face. Each hour is a
// wedge whose radius is how many uploads fell in that hour; the orange needle marks
// the circular-mean upload time. A tightly-peaked dial = a scheduled channel; an
// even ring = uploads scattered across the day.
function ClockDial({
  heatmap,
  typicalHour,
  color,
  size = 168,
}: {
  heatmap: number[];
  typicalHour: number;
  color: string;
  size?: number;
}) {
  const hours = new Array<number>(24).fill(0);
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) hours[h]! += heatmap[d * 24 + h]!;
  const max = Math.max(1, ...hours);
  const cx = size / 2;
  const cy = size / 2;
  const rMax = size / 2 - 20;
  const rMin = size * 0.15;
  // fraction of the day (0..1) → SVG point at radius r, with 0h at the top, clockwise.
  const ang = (frac: number) => (frac * 360 - 90) * (Math.PI / 180);
  const xy = (frac: number, r: number): [number, number] => [
    cx + r * Math.cos(ang(frac)),
    cy + r * Math.sin(ang(frac)),
  ];
  const slices = hours.map((v, h) => {
    const r = rMin + (v / max) * (rMax - rMin);
    const [ox0, oy0] = xy(h / 24, r);
    const [ox1, oy1] = xy((h + 1) / 24, r);
    const [ix0, iy0] = xy(h / 24, rMin);
    const [ix1, iy1] = xy((h + 1) / 24, rMin);
    return `M${ix0.toFixed(1)},${iy0.toFixed(1)} L${ox0.toFixed(1)},${oy0.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${ox1.toFixed(1)},${oy1.toFixed(1)} L${ix1.toFixed(1)},${iy1.toFixed(1)} A${rMin},${rMin} 0 0 0 ${ix0.toFixed(1)},${iy0.toFixed(1)} Z`;
  });
  const [needleX, needleY] = xy(typicalHour / 24, rMax);
  return (
    <svg className="k-dial-svg" viewBox={`0 0 ${size} ${size}`} style={{ width: "100%", maxWidth: size, height: "auto" }}>
      <circle cx={cx} cy={cy} r={rMax} fill="none" stroke="var(--line)" strokeWidth={1} />
      <circle cx={cx} cy={cy} r={rMin} fill="none" stroke="var(--line)" strokeWidth={1} />
      {slices.map((d, h) => (
        <path key={h} d={d} fill={color} fillOpacity={0.85} stroke="var(--card-background-color)" strokeWidth={0.5} />
      ))}
      {/* rounded like the wedges: raw cos/sin differ in the last digit between Node and the browser (hydration mismatch) */}
      <line x1={cx} y1={cy} x2={needleX.toFixed(1)} y2={needleY.toFixed(1)} stroke={ACCENT2} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={2.5} fill={ACCENT2} />
      {[0, 6, 12, 18].map((h) => {
        const [lx, ly] = xy(h / 24, rMax + 10);
        return (
          <text key={h} x={lx.toFixed(1)} y={ly.toFixed(1)} fontSize="9" fill="var(--fg-dim)" textAnchor="middle" dominantBaseline="middle">
            {h}
          </text>
        );
      })}
    </svg>
  );
}

// Grouped weekday bars: one cluster per weekday, one bar per channel. Each channel is
// normalised to its own share (% of its uploads) so shapes compare regardless of volume.
function GroupedDow({ selected }: { selected: UploadRhythmChannel[] }) {
  const shares = selected.map((c) => {
    const dow = new Array<number>(7).fill(0);
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) dow[d]! += c.heatmap[d * 24 + h]!;
    const tot = dow.reduce((a, b) => a + b, 0) || 1;
    return dow.map((v) => v / tot);
  });
  const max = Math.max(0.0001, ...shares.flat());
  const W = 560;
  const H = 200;
  const padL = 8;
  const padB = 18;
  const groupW = (W - padL) / 7;
  const barW = Math.min(18, (groupW - 8) / Math.max(1, selected.length));
  // touch: a tap on a weekday prints every channel's share for it
  const labels = DOW_FULL.map(
    (day, d) =>
      `${day}: ` + selected.map((c, ci) => `${c.title ?? c.id} ${fmtPct(shares[ci]![d]! * 100)}`).join(" · "),
  );
  return (
    <TapReadout labels={labels} x0={padL / W} hint="Wochentag antippen zeigt die Anteile">
    <svg className="k-dow-svg" data-tap-plot viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={padL} y1={(H - padB) * (1 - g)} x2={W} y2={(H - padB) * (1 - g)} stroke="var(--line)" strokeWidth={0.75} />
      ))}
      {DOW_SHORT.map((lbl, d) => {
        const gx = padL + d * groupW;
        const clusterW = barW * selected.length;
        const start = gx + (groupW - clusterW) / 2;
        return (
          <g key={d}>
            {selected.map((c, ci) => {
              const v = shares[ci]![d]!;
              const bh = (v / max) * (H - padB - 6);
              return (
                <rect
                  key={c.id}
                  x={start + ci * barW}
                  y={H - padB - bh}
                  width={barW - 1.5}
                  height={bh}
                  fill={chanColor(c.id)}
                >
                  <title>{`${c.title ?? c.id} · ${lbl}: ${fmtPct(v * 100)}`}</title>
                </rect>
              );
            })}
            <text x={gx + groupW / 2} y={H - 4} fontSize="11" fill="var(--fg-dim)" textAnchor="middle">{lbl}</text>
          </g>
        );
      })}
    </svg>
    </TapReadout>
  );
}

export function UploadCompare({ periods }: { periods: UploadRhythm["periods"] }) {
  const [period, setPeriod] = useState<UploadRhythmPeriodKey>("all");
  // Default to the three best-tracked channels over all time (sorted by n desc).
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(periods.all.slice(0, 3).map((c) => c.id)),
  );
  const [open, setOpen] = useState(false);

  // Channels that actually have uploads in the chosen window, in that window's order.
  const channels = periods[period];

  const selected = useMemo(
    () => channels.filter((c) => selectedIds.has(c.id)),
    [channels, selectedIds],
  );

  function toggle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const metricCards: {
    title: string;
    note: string;
    value: (c: UploadRhythmChannel) => number;
    fmt: (n: number) => string;
  }[] = [
    { title: "Uploads pro Woche", note: "Frequenz über die getrackte Zeitspanne.", value: (c) => c.uploadsPerWeek, fmt: (n) => fmtRate(n) },
    { title: "Median-Abstand", note: "Typische Tage zwischen zwei Uploads.", value: (c) => c.medianGapDays ?? 0, fmt: (n) => `${fmtRate(n)}${NBSP}Tage` },
    { title: "Regelmäßigkeit", note: "Wie gleichmäßig die Abstände sind (0–100).", value: (c) => c.regularityScore, fmt: (n) => `${Math.round(n)}` },
    { title: "Feste Sendezeit", note: "Wie eng die Uhrzeit gebündelt ist (0–100).", value: (c) => c.scheduleScore, fmt: (n) => `${Math.round(n)}` },
    { title: "Auf die Viertelstunde", note: "Anteil exakt auf :00/:15/:30/:45.", value: (c) => c.onQuarterPct, fmt: (n) => fmtPct(n) },
    { title: "Werktags", note: "Anteil der Uploads von Mo–Fr.", value: (c) => c.weekdayPct, fmt: (n) => fmtPct(n) },
  ];

  return (
    <>
      <section className="k-card">
        <div className="k-card-h">
          <span>Kanäle vergleichen</span>
          <div className="k-seg" role="group" aria-label="Zeitraum">
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`k-seg-btn${period === p.key ? " on" : ""}`}
                aria-pressed={period === p.key}
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <p className="k-card-note">
          Wähle Kanäle aus, um Takt, Uhrzeit und Wochentag direkt nebeneinander zu sehen.
          Alle Werte und Grafiken unten beziehen sich auf den gewählten Zeitraum.
        </p>

        <div className="k-chan-select">
          <button type="button" className="k-chan-select-btn" onClick={() => setOpen((o) => !o)}>
            <span>{selectedIds.size} Kanäle ausgewählt</span>
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 20, height: 20, fill: "currentColor" }}>
              <path d={open ? "M7,15L12,10L17,15H7Z" : "M7,10L12,15L17,10H7Z"} />
            </svg>
          </button>
          {open && (
            <>
              <div className="k-chan-select-backdrop" onClick={() => setOpen(false)} />
              <div className="k-chan-select-panel">
                <div className="k-chan-select-actions">
                  <button type="button" onClick={() => setSelectedIds(new Set(channels.map((c) => c.id)))}>Alle</button>
                  <button type="button" onClick={() => setSelectedIds(new Set())}>Keine</button>
                </div>
                {channels.map((c) => (
                  <label key={c.id} className="k-chan-select-row">
                    <input type="checkbox" checked={selectedIds.has(c.id)} onChange={() => toggle(c.id)} />
                    <span className="k-winner-dot" style={{ background: chanColor(c.id) }} />
                    <span className="k-chan-select-name">{c.title ?? c.id}</span>
                    <span className="k-chan-select-n">{c.n}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>

        {selected.length > 0 && (
          <div className="k-chan-legend">
            {selected.map((c) => (
              <span key={c.id} className="k-chan-legend-item">
                <span className="k-winner-dot" style={{ background: chanColor(c.id) }} />
                {c.title ?? c.id}
                <span className="k-chan-legend-time">{fmtClock(c.typicalHour)}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {selected.length === 0 ? (
        <section className="k-card"><p className="k-empty">Keine Kanäle ausgewählt.</p></section>
      ) : (
        <>
          <div className="k-grid-2">
            {metricCards.map((m) => (
              <section className="k-card" key={m.title}>
                <div className="k-card-h"><span>{m.title}</span></div>
                <p className="k-card-note" style={{ marginBottom: 12 }}>{m.note}</p>
                <CompareBars
                  data={selected.map((c) => ({ label: c.title ?? c.id, value: m.value(c), color: chanColor(c.id) }))}
                  fmt={m.fmt}
                />
              </section>
            ))}
          </div>

          <section className="k-card">
            <div className="k-card-h"><span>Wann am Tag? (24-Stunden-Uhr)</span></div>
            <p className="k-card-note">
              Jeder Keil ist eine Stunde, seine Länge die Zahl der Uploads. Der orangene Zeiger markiert
              die typische Uhrzeit. Ein scharfer Ausschlag = getaktet, ein gleichmäßiger Ring = über den
              Tag verteilt.
            </p>
            <div className="k-dial-grid">
              {selected.map((c) => (
                <div className="k-dial" key={c.id}>
                  <ClockDial heatmap={c.heatmap} typicalHour={c.typicalHour} color={chanColor(c.id)} />
                  <div className="k-dial-cap">
                    <span className="k-winner-dot" style={{ background: chanColor(c.id) }} />
                    {c.title ?? c.id}
                  </div>
                  <div className="k-dial-sub">{fmtClock(c.typicalHour)} · ±{fmtRate(c.hourSpreadHours)}&nbsp;Std.</div>
                </div>
              ))}
            </div>
          </section>

          <section className="k-card">
            <div className="k-card-h"><span>Welcher Wochentag?</span></div>
            <p className="k-card-note">Anteil der Uploads je Wochentag, pro Kanal auf 100&#8239;% normiert.</p>
            <GroupedDow selected={selected} />
          </section>

          <section className="k-card">
            <div className="k-card-h"><span>Wochentag × Stunde</span></div>
            <p className="k-card-note">Das ganze Muster je Kanal. Je dunkler, desto mehr Uploads zu dieser Zeit.</p>
            <div className="k-dial-grid">
              {selected.map((c) => {
                const cells = c.heatmap.map((count, i) => ({ dow: Math.floor(i / 24), hour: i % 24, count }));
                return (
                  <div className="k-heat-cell" key={c.id}>
                    <div className="k-dial-cap">
                      <span className="k-winner-dot" style={{ background: chanColor(c.id) }} />
                      {c.title ?? c.id}
                    </div>
                    <ActivityGrid cells={cells} dowBase={0} />
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </>
  );
}
