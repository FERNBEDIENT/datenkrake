import type { VideoRow, PublishingDetail, UploadRhythmChannel } from "@/lib/api";
import { fmtNum, fmtRate, NBSP } from "@/lib/fmt";
import { DOW_FULL, fmtClock } from "./uploads/rhythm";
import { TapReadout } from "@/components/ChartTap";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Monday 00:00 (UTC) of the week containing `t`. UTC keeps the bucketing
// deterministic regardless of the server's timezone; week-boundary drift is
// irrelevant for a lifetime histogram.
function startOfWeekUTC(t: number): number {
  const d = new Date(t);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = Monday
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - dow);
  return d.getTime();
}

type WeekBucket = { start: number; count: number };

// Uploads grouped into consecutive ISO weeks from the first to the last upload,
// with empty weeks kept as zeros so a hiatus reads as a real gap.
function weeklyBuckets(videos: VideoRow[]): WeekBucket[] {
  const ts = videos
    .map((v) => (v.published_at ? Date.parse(v.published_at) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);
  if (ts.length < 2) return [];
  const first = startOfWeekUTC(ts[0]!);
  const last = startOfWeekUTC(ts[ts.length - 1]!);
  const nWeeks = Math.round((last - first) / WEEK_MS) + 1;
  const buckets: WeekBucket[] = Array.from({ length: nWeeks }, (_, i) => ({
    start: first + i * WEEK_MS,
    count: 0,
  }));
  for (const t of ts) {
    const idx = Math.round((startOfWeekUTC(t) - first) / WEEK_MS);
    if (idx >= 0 && idx < buckets.length) buckets[idx]!.count++;
  }
  return buckets;
}

type Bar = { value: number; title: string; tick?: string | null };

// Plain SVG histogram that scales to any number of bars (the flex `.k-barsv`
// breaks once there are hundreds of columns because its fixed per-column gap
// overflows the row). Bars fill the width evenly via a stretched viewBox; the
// crisp axis labels are positioned over the plot as HTML so they aren't skewed.
// What a bar stands for is its <title> (mouse) and the tap readout (touch).
function SvgBars({ bars, height = 200 }: { bars: Bar[]; height?: number }) {
  if (bars.length === 0) return <p className="k-empty">keine Daten</p>;
  const W = 1000;
  const n = bars.length;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const slot = W / n;
  const barW = Math.max(0.6, slot * (n > 120 ? 0.9 : 0.72));
  const inset = (slot - barW) / 2;
  const rows = [max, max / 2, 0];
  // A tick closer than this to the one before it is marked `tight`: at the label
  // size of the portrait touchscreen the two would overprint, so CSS drops it there.
  const minGap = n * 0.065;
  let lastTick = -Infinity;
  const tight = bars.map((b, i) => {
    if (!b.tick) return false;
    if (i - lastTick < minGap) return true;
    lastTick = i;
    return false;
  });
  return (
    <TapReadout labels={bars.map((b) => b.title)} hint="Säule antippen oder darüber wischen zeigt die Woche bzw. den Monat">
    <div className="k-area k-svgbars" style={{ height }}>
      <div className="k-area-yaxis">
        {rows.map((v, i) => (
          <span key={i}>{fmtNum(Math.round(v))}</span>
        ))}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <svg
          className="k-chart"
          data-tap-plot
          viewBox={`0 0 ${W} ${height}`}
          preserveAspectRatio="none"
          style={{ width: "100%", height, display: "block" }}
        >
          {rows.map((_, i) => {
            const gy = (i / (rows.length - 1)) * height;
            return (
              <line
                key={i}
                x1={0}
                y1={gy}
                x2={W}
                y2={gy}
                stroke="var(--line)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                shapeRendering="crispEdges"
              />
            );
          })}
          {bars.map((b, i) => {
            const h = (b.value / max) * height;
            return (
              <rect key={i} x={i * slot + inset} y={height - h} width={barW} height={h} fill="var(--accent)">
                <title>{b.title}</title>
              </rect>
            );
          })}
        </svg>
        <div className="k-axis-ticks">
          {bars.map((b, i) =>
            b.tick ? (
              <span key={i} className={`k-axis-tick${tight[i] ? " tight" : ""}`} style={{ left: `${((i + 0.5) / n) * 100}%` }}>
                {b.tick}
              </span>
            ) : null,
          )}
        </div>
      </div>
    </div>
    </TapReadout>
  );
}

export function ChannelRhythm({
  videos,
  detail,
  rhythm,
}: {
  videos: VideoRow[];
  detail: PublishingDetail;
  rhythm: UploadRhythmChannel | null;
}) {
  const buckets = weeklyBuckets(videos);
  const dated = videos.filter((v) => v.published_at).length;

  if (buckets.length === 0) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Upload-Rhythmus</span></div>
        <p className="k-empty">Zu wenige datierte Uploads für eine Rhythmus-Analyse.</p>
      </section>
    );
  }

  const activeWeeks = buckets.filter((b) => b.count > 0).length;
  const peakWeek = buckets.reduce((a, b) => (b.count > a.count ? b : a), buckets[0]!);
  // Lifetime average (uploads ÷ weeks spanned). Prefer the precomputed rhythm
  // figure when available — it shares the methodology with the cross-channel page.
  const uploadsPerWeek = rhythm?.uploadsPerWeek ?? dated / buckets.length;
  const medianGapDays = rhythm?.medianGapDays ?? detail.medianGapDays;

  // Weekly bars across the whole lifetime; year tick on the first week of each year.
  let prevYear = 0;
  const weeklyBars: Bar[] = buckets.map((b) => {
    const d = new Date(b.start);
    const year = d.getUTCFullYear();
    const tick = year !== prevYear ? String(year) : null;
    prevYear = year;
    const label = d.toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });
    return { value: b.count, tick, title: `Woche ab ${label}: ${b.count} Upload${b.count === 1 ? "" : "s"}` };
  });

  // Monthly bars (same history, smoothed); year tick on each January.
  let prevMonthYear = "";
  const monthlyBars: Bar[] = detail.monthly.map((m) => {
    const year = m.month.slice(0, 4);
    const tick = year !== prevMonthYear ? year : null;
    prevMonthYear = year;
    return { value: m.count, tick, title: `${m.month}: ${fmtNum(m.count)} Uploads` };
  });

  const yearMax = Math.max(1, ...detail.byYear.map((b) => b.n));

  return (
    <>
      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtRate(uploadsPerWeek)}</div>
          <div className="l">Uploads/Woche (Ø)</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(dated)}</div>
          <div className="l">datierte Uploads</div>
        </div>
        <div className="k-tile">
          <div className="v">{medianGapDays != null ? `${fmtRate(medianGapDays)}${NBSP}Tage` : "–"}</div>
          <div className="l">Median-Abstand</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(activeWeeks)}</div>
          <div className="l">aktive Wochen</div>
        </div>
        {rhythm && (
          <>
            <div className="k-tile">
              <div className="v">{rhythm.regularityScore}</div>
              <div className="l">Regelmäßigkeit /100</div>
            </div>
            <div className="k-tile">
              <div className="v">{rhythm.scheduleScore}</div>
              <div className="l">feste Sendezeit /100</div>
            </div>
            <div className="k-tile">
              <div className="v">{fmtClock(rhythm.typicalHour)}</div>
              <div className="l">typische Uhrzeit</div>
            </div>
            <div className="k-tile">
              <div className="v">{DOW_FULL[rhythm.topDow - 1]}</div>
              <div className="l">häufigster Wochentag</div>
            </div>
          </>
        )}
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Uploads pro Woche über die gesamte Laufzeit</span></div>
        <p className="k-card-note">
          Jede Säule ist eine Kalenderwoche von der ersten bis zur letzten erfassten Veröffentlichung — Lücken
          (Pausen) bleiben als leere Wochen sichtbar.
        </p>
        <SvgBars bars={weeklyBars} />
        <p className="k-card-note" style={{ marginTop: 12, marginBottom: 0 }}>
          {fmtNum(buckets.length)} Wochen erfasst · Ø {fmtRate(uploadsPerWeek)} Uploads/Woche · stärkste Woche{" "}
          {new Date(peakWeek.start).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" })}{" "}
          mit {fmtNum(peakWeek.count)} Uploads
        </p>
      </section>

      {monthlyBars.length > 1 && (
        <section className="k-card">
          <div className="k-card-h"><span>Uploads pro Monat</span></div>
          <p className="k-card-note">Dieselbe Historie monatlich zusammengefasst — der geglättete Trend.</p>
          <SvgBars bars={monthlyBars} height={180} />
        </section>
      )}

      {detail.byYear.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Pro Jahr</span></div>
          <div className="k-bars k-bars-wideval">
            {detail.byYear.map((y) => (
              <div className="k-bar-row" key={y.year}>
                <span className="k-bar-label">{y.year}</span>
                <span className="k-bar-track">
                  <span className="k-bar-fill" style={{ width: `${(y.n / yearMax) * 100}%` }} />
                </span>
                <span className="k-bar-val">{fmtNum(y.n)} · Ø {fmtClock(y.avgHour)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
