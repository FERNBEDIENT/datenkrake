import Link from "next/link";
import { fmtShort } from "@/lib/fmt";
import { channelColor } from "@/components/PublishingPerChannel";
import type { ChannelGrowthOk, GrowthChannel } from "@/lib/api";

// "Wer wächst?" — channel growth from the channel_stats time series. Subscriber
// counts are YouTube-rounded (coarse), so they lead the headline leaderboard but
// the indexed view-growth race is the smooth, honest signal. Pure server SVG to
// match the rest of the kiosk.

const LINE = "var(--line)";
const DIM = "var(--fg-dim)";

// Signed percent for growth rates (small fractions, e.g. 0.012 → "+1,2 %").
function fmtPct(f: number | null): string {
  if (f == null || !isFinite(f)) return "–";
  const v = f * 100;
  const s = v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
  return `${v > 0 ? "+" : ""}${s} %`;
}

function fmtDelta(n: number | null): string {
  if (n == null) return "–";
  return `${n > 0 ? "+" : ""}${fmtShort(n)}`;
}

// Indexed multi-line "race": every line starts at 100 (its own first observation)
// and diverges over days-since-tracking. Auto-scaled y so small divergences read.
function RaceChart({
  dayOffsets,
  lines,
  n,
}: {
  dayOffsets: number[];
  lines: { id: string; title: string | null; values: (number | null)[] }[];
  n: number;
}) {
  const W = 1000;
  const H = 280;
  const padL = 4;
  const padR = 4;
  const padT = 10;
  const padB = 6;
  const all = lines.flatMap((l) => l.values.filter((v): v is number => v != null));
  if (all.length < 2) return <p className="k-empty">zu wenige Datenpunkte</p>;
  let yMin = Math.min(100, ...all);
  let yMax = Math.max(100, ...all);
  // Pad the band a touch so lines don't graze the edges.
  const padY = (yMax - yMin) * 0.08 || 1;
  yMin -= padY;
  yMax += padY;
  const xMax = dayOffsets[dayOffsets.length - 1] || 1;
  const x = (d: number) => padL + (d / xMax) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB);

  // Gridlines aligned with the three y-axis labels; the 100 baseline is drawn
  // separately (dashed) below.
  const gridY = [yMax, (yMax + yMin) / 2, yMin];
  const xTickIdx = [0, Math.floor(dayOffsets.length / 2), dayOffsets.length - 1];

  return (
    <div className="k-area k-race" style={{ height: H }}>
      <div className="k-area-yaxis">
        {[yMax, (yMax + yMin) / 2, yMin].map((v, i) => (
          <span key={i}>{Math.round(v)}</span>
        ))}
      </div>
      {/* The day labels are drawn into the stretched viewBox, where their size
          follows the chart. On the portrait touchscreen CSS hides them and shows
          this row instead: plain text at a set size, over the bottom edge. */}
      <div className="k-race-ticks" aria-hidden="true">
        {xTickIdx.map((i) => (
          <span key={i}>{`Tag ${Math.round(dayOffsets[i]!)}`}</span>
        ))}
      </div>
      <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H }}>
        {gridY.map((v, i) => (
          <line
            key={i}
            x1={0}
            y1={y(v)}
            x2={W}
            y2={y(v)}
            stroke={LINE}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            shapeRendering="crispEdges"
          />
        ))}
        {/* index = 100 reference (no growth since tracking began) */}
        {100 >= yMin && 100 <= yMax && (
          <line
            x1={0}
            y1={y(100)}
            x2={W}
            y2={y(100)}
            stroke={DIM}
            strokeWidth={1}
            strokeDasharray="5 5"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {lines.map((l, li) => {
          // Break the path at gaps (null) so a shorter-tracked line just stops.
          let d = "";
          let pen = false;
          l.values.forEach((v, i) => {
            if (v == null) {
              pen = false;
              return;
            }
            d += `${pen ? "L" : "M"}${x(dayOffsets[i]!).toFixed(1)},${y(v).toFixed(1)} `;
            pen = true;
          });
          return (
            <path
              key={l.id}
              d={d.trim()}
              fill="none"
              stroke={channelColor(li, n)}
              strokeWidth={1.75}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {/* sparse day-axis labels */}
        {xTickIdx.map((i) => (
          <text
            key={i}
            x={x(dayOffsets[i]!)}
            y={H - 1}
            fontSize={11}
            fill={DIM}
            textAnchor={i === 0 ? "start" : i === dayOffsets.length - 1 ? "end" : "middle"}
          >
            {`Tag ${Math.round(dayOffsets[i]!)}`}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Leaderboard({
  rows,
  href,
}: {
  rows: { id: string; label: string; value: number; valueLabel: string }[];
  href: (id: string) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <div className="k-bars k-bars-wideval">
      {rows.map((r) => (
        <Link key={r.id} href={href(r.id)} className="k-bar-row">
          <span className="k-bar-label">{r.label}</span>
          <span className="k-bar-track">
            <span
              className="k-bar-fill"
              style={{
                width: `${(Math.abs(r.value) / max) * 100}%`,
                background: r.value < 0 ? "var(--bad)" : undefined,
              }}
            />
          </span>
          <span className="k-bar-val">{r.valueLabel}</span>
        </Link>
      ))}
    </div>
  );
}

export function ChannelGrowth({ data }: { data: ChannelGrowthOk }) {
  const href = (id: string) => `/kiosk/c/${id}`;
  const name = (c: GrowthChannel) => c.title ?? c.id;

  // Fastest sub growth (already sorted by subsPctPer30d desc), only channels that
  // actually moved a rounded step — otherwise it's all rounding noise at 0.
  const subRows = data.channels
    .filter((c) => c.subsPctPer30d != null && (c.subsDelta ?? 0) !== 0)
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      label: name(c),
      value: c.subsPctPer30d!,
      valueLabel: `${fmtPct(c.subsPctPer30d)} · ${fmtDelta(c.subsDelta)}`,
    }));

  const viewRows = [...data.channels]
    .filter((c) => c.viewsPerDay != null && c.viewsPerDay > 0)
    .sort((a, b) => (b.viewsPerDay ?? 0) - (a.viewsPerDay ?? 0))
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      label: name(c),
      value: c.viewsPerDay!,
      valueLabel: `${fmtShort(Math.round(c.viewsPerDay!))}/Tag`,
    }));

  const raceLines = data.race.lines.map((l) => ({ id: l.id, title: l.title, values: l.views }));
  const days = Math.round(data.maxSpanDays);

  return (
    <>
      <section className="k-card">
        <div className="k-card-h"><span>Wer wächst am schnellsten?</span></div>
        <p className="k-card-note">
          Abonnenten-Zuwachs seit Beobachtungsbeginn, hochgerechnet auf 30 Tage. YouTube rundet
          Abonnentenzahlen grob — kleine Kanäle springen daher in Stufen. Hinter jedem Balken:
          Rate · absolute Veränderung über {days} Tage.
        </p>
        {subRows.length > 0 ? (
          <Leaderboard rows={subRows} href={href} />
        ) : (
          <p className="k-empty">Noch keine messbare Abo-Bewegung im erfassten Zeitraum.</p>
        )}
      </section>

      {raceLines.length > 1 && (
        <section className="k-card">
          <div className="k-card-h"><span>Das Aufrufe-Rennen</span></div>
          <p className="k-card-note">
            Gesamt-Aufrufe je Kanal, auf 100 zum eigenen Startpunkt indexiert — so starten alle Linien
            gleich und zeigen reines Wachstum. Wie schnell der ganze Katalog weiter Aufrufe sammelt.
          </p>
          <RaceChart dayOffsets={data.race.dayOffsets} lines={raceLines} n={raceLines.length} />
          <div className="k-sentlegend" style={{ marginTop: 12 }}>
            {raceLines.map((l, i) => (
              <span key={l.id}>
                <i style={{ background: channelColor(i, raceLines.length) }} /> {l.title ?? l.id}
              </span>
            ))}
          </div>
        </section>
      )}

      {viewRows.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Aufrufe pro Tag</span></div>
          <p className="k-card-note">
            Wie viele Aufrufe der gesamte Katalog eines Kanals aktuell pro Tag dazugewinnt — das Maß
            dafür, wie lebendig das Archiv noch ist, nicht nur die neuesten Videos.
          </p>
          <Leaderboard rows={viewRows} href={href} />
        </section>
      )}
    </>
  );
}

export function ChannelGrowthEmpty() {
  return (
    <section className="k-card">
      <div className="k-card-h"><span>Wer wächst?</span></div>
      <p className="k-empty">
        Wachstumsdaten noch nicht verfügbar — es braucht mehrere Tage an Messpunkten, um Abonnenten-
        und Aufrufverläufe abzuleiten.
      </p>
    </section>
  );
}
