import Link from "next/link";
import { fmtShort, fmtPct, fmtNum } from "@/lib/fmt";
import { channelColor } from "@/components/PublishingPerChannel";
import type { ChannelGrowthOk, GrowthChannel } from "@/lib/api";

// "Wer wächst?" — channel growth from the channel_stats time series. Subscriber
// counts are YouTube-rounded (coarse), so they lead the headline leaderboard but
// the indexed view-growth race is the smooth, honest signal. Pure server SVG to
// match the rest of the kiosk.

const LINE = "var(--line)";
const DIM = "var(--fg-dim)";

// Signed percent for growth rates (small fractions, e.g. 0.012 → "+1,2 %").
function fmtGrowth(f: number | null): string {
  return f == null ? "–" : fmtPct(f * 100, { signed: true });
}

// "ein Drittel", "ein Viertel", "die Hälfte" when a share is close to one, else a percentage.
function shareWords(s: number): string {
  if (Math.abs(s - 1 / 2) < 0.03) return "die Hälfte";
  if (Math.abs(s - 1 / 3) < 0.03) return "ein Drittel";
  if (Math.abs(s - 1 / 4) < 0.025) return "ein Viertel";
  return fmtPct(s * 100);
}

function fmtDelta(n: number | null): string {
  if (n == null) return "–";
  const s = fmtShort(n);
  return s === "0" ? "±0" : n > 0 ? `+${s}` : s;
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

  // Who got the new subscribers: the net change per channel since tracking began, and
  // its share of everything the scene gained. Big channels lead here; the relative list
  // below shows the small ones that grow fast for their size.
  const gained = data.channels.filter((c) => (c.subsDelta ?? 0) > 0);
  const gainTotal = gained.reduce((a, c) => a + c.subsDelta!, 0);
  const absRows = [...gained]
    .sort((a, b) => b.subsDelta! - a.subsDelta!)
    .slice(0, 12)
    .map((c) => ({
      id: c.id,
      label: name(c),
      value: c.subsDelta!,
      valueLabel: `${fmtDelta(c.subsDelta)} · ${fmtPct((c.subsDelta! / gainTotal) * 100)}`,
    }));
  const lead = absRows[0];
  const leadShare = lead && gainTotal > 0 ? shareWords(lead.value / gainTotal) : null;
  const headline = leadShare
    ? `${leadShare} aller neuen Abos ${leadShare.endsWith("%") ? "gingen" : "ging"} an ${lead!.label}`
    : "Wer wächst?";

  // Relative growth (already sorted by subsPctPer30d desc), only channels that
  // actually moved a rounded step; otherwise it is all rounding noise at 0.
  const subRows = data.channels
    .filter((c) => c.subsPctPer30d != null && (c.subsDelta ?? 0) !== 0)
    .slice(0, 8)
    .map((c) => ({
      id: c.id,
      label: name(c),
      value: c.subsPctPer30d!,
      valueLabel: `${fmtGrowth(c.subsPctPer30d)} je Monat`,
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
        <div className="k-card-h"><span>{headline.charAt(0).toUpperCase() + headline.slice(1)}</span></div>
        <p className="k-card-note">
          Neue Abos je Kanal in den letzten {fmtNum(days)} Tagen und ihr Anteil an allen{" "}
          {fmtShort(gainTotal)} neuen Abos der Szene. YouTube rundet große Abozahlen auf drei Stellen,
          große Kanäle springen deshalb in Tausenderschritten.
        </p>
        {absRows.length > 0 ? (
          <Leaderboard rows={absRows} href={href} />
        ) : (
          <p className="k-empty">Noch keine messbare Abo-Bewegung im erfassten Zeitraum.</p>
        )}
        {subRows.length > 0 && (
          <>
            <div className="k-sub-h" style={{ marginTop: 18 }}>Gemessen an der eigenen Größe</div>
            <p className="k-card-note">Zuwachs in Prozent, auf einen Monat umgerechnet. Hier liegen die kleinen Kanäle vorn.</p>
            <Leaderboard rows={subRows} href={href} />
          </>
        )}
      </section>

      {raceLines.length > 1 && (
        <section className="k-card">
          <div className="k-card-h"><span>Das Aufrufe-Rennen</span></div>
          <p className="k-card-note">
            Gesamt-Aufrufe je Kanal, der erste Messwert jedes Kanals ist 100. So starten alle Linien
            gleich, und man sieht, wessen Katalog am schnellsten weiter Aufrufe sammelt.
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
            So viele Aufrufe gewinnt der ganze Katalog eines Kanals zurzeit pro Tag dazu, alte Videos
            eingeschlossen.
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
        Noch zu wenige Messtage, um Abo- und Aufrufverläufe zu berechnen.
      </p>
    </section>
  );
}
