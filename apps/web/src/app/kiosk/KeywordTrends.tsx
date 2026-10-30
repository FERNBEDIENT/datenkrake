"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { KeywordTrendsResult, KeywordTrendSeries, TrendSource } from "@/lib/api";
import { fmtNum, fmtPct } from "@/lib/fmt";
import { useChartScrub, useDismissOutside } from "@/components/ChartTap";

// "Google Trends" für die Szene: Anteil der Videos pro Monat, in denen ein Begriff
// auftaucht — gesprochen im Transkript, im Titel, in der Beschreibung oder in den
// Kommentaren darunter. Aufbau nach dem Google-Trends-Muster (Begriffs-Kacheln,
// Filterzeile, Verlaufschart mit Durchschnitts-Spalte, Scrub-Crosshair), aber im
// flachen HA-Look des Kiosks. Die Daten kommen vom /kiosk/data/keyword-trends
// Proxy; jeder Begriff ist serverseitig einzeln gecacht.

// Muted dashboard palette, same family as the network graphs (graph.ts).
const COLORS = ["#cfb88c", "#7fa6b5", "#b07a86", "#8aa67f", "#c0905a", "#9488ab"];

// Flat translucent tint for the term tiles — HA's `color + "1F"` (≈0.12), no gradients.
function tint(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const MAX_KEYWORDS = 5;

const PRESETS = [
  "Matter",
  "Zigbee",
  "Thread",
  "Z-Wave",
  "KNX",
  "Alexa",
  "HomeKit",
  "Home Assistant",
  "Homematic",
  "Shelly",
  "KI",
  "Wärmepumpe",
  "Photovoltaik",
  "Saugroboter",
];

const RANGES: Array<{ key: string; label: string; months: number | null }> = [
  { key: "3j", label: "3 Jahre", months: 36 },
  { key: "6j", label: "6 Jahre", months: 72 },
  { key: "alle", label: "Alles", months: null },
];

const SOURCES: Array<{ key: TrendSource; label: string }> = [
  { key: "any", label: "Alle Quellen" },
  { key: "transcript", label: "Gesprochen" },
  { key: "title", label: "Titel" },
  { key: "description", label: "Beschreibung" },
  { key: "comments", label: "Kommentare" },
];

const MONTHS_DE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

function fmtMonth(m: string): string {
  const [y, mo] = m.split("-");
  return `${MONTHS_DE[Number(mo) - 1] ?? mo} ${y!.slice(2)}`;
}

/** Denominator for a baseline cell, per source. Every video has a title. */
function baseVideos(
  r: { videos: number; videosTranscript: number; videosDescription: number; videosComments: number },
  source: TrendSource,
): number {
  switch (source) {
    case "transcript": return r.videosTranscript;
    case "description": return r.videosDescription;
    case "comments": return r.videosComments;
    default: return r.videos;
  }
}

/** Centered 3-month moving average; null gaps (no baseline) stay null. */
function smooth(values: Array<number | null>): Array<number | null> {
  return values.map((v, i) => {
    if (v == null) return null;
    let sum = 0;
    let n = 0;
    for (let j = i - 1; j <= i + 1; j++) {
      const x = values[j];
      if (x != null) {
        sum += x;
        n += 1;
      }
    }
    return n > 0 ? sum / n : null;
  });
}

type ChartLine = {
  keyword: string;
  color: string;
  values: Array<number | null>; // smoothed share %, what the line draws
  rawVideos: number[]; // raw matching videos per month, for the tooltip
  avg: number | null; // mean raw share over months with data
};

// Links elsewhere in the kiosk open a term here (trendsHref in overviewTabs.ts);
// the page passes it in as `initial`.
export function KeywordTrends({ initial }: { initial?: string[] }) {
  const [keywords, setKeywords] = useState<string[]>(initial?.length ? initial : ["Matter", "Zigbee", "Alexa"]);
  const [input, setInput] = useState("");
  const [range, setRange] = useState("6j");
  const [source, setSource] = useState<TrendSource>("any");
  const [channel, setChannel] = useState<string>("all"); // "all" | channelId
  const [data, setData] = useState<KeywordTrendsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reqId = useRef(0);
  useEffect(() => {
    if (keywords.length === 0) return; // keep last data; chart shows the empty hint
    const id = ++reqId.current;
    setLoading(true);
    setError(false);
    fetch(`/kiosk/data/keyword-trends?q=${encodeURIComponent(keywords.join(","))}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<KeywordTrendsResult>;
      })
      .then((d) => {
        if (id !== reqId.current) return;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (id !== reqId.current) return;
        setError(true);
        setLoading(false);
      });
  }, [keywords]);

  function addKeyword(raw: string) {
    const kw = raw.trim().replace(/\s+/g, " ");
    if (kw.length < 2 || kw.length > 40) return;
    setKeywords((prev) => {
      if (prev.some((k) => k.toLowerCase() === kw.toLowerCase())) return prev;
      if (prev.length >= MAX_KEYWORDS) return prev;
      return [...prev, kw];
    });
    setInput("");
  }

  function removeKeyword(kw: string) {
    setKeywords((prev) => prev.filter((k) => k !== kw));
  }

  const channelTitle = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of data?.channels ?? []) map.set(c.id, c.title ?? c.id);
    return (id: string) => map.get(id) ?? id;
  }, [data]);

  // Series matching by lowercased keyword: the API normalizes to lowercase.
  const seriesFor = (kw: string): KeywordTrendSeries | undefined =>
    data?.series.find((s) => s.keyword === kw.toLowerCase());

  // ---- chart data: per keyword the monthly share (videos with hit / baseline) ----
  const chart = useMemo(() => {
    if (!data || data.months.length < 2 || keywords.length === 0) return null;
    const rangeMonths = RANGES.find((r) => r.key === range)?.months ?? null;
    const months = rangeMonths != null ? data.months.slice(-rangeMonths) : data.months;
    if (months.length < 2) return null;
    const monthIdx = new Map(months.map((m, i) => [m, i]));

    // Per-source baseline for each visible month, honoring the channel filter.
    const base = new Array<number>(months.length).fill(0);
    for (const r of data.baselineRows) {
      const i = monthIdx.get(r.month);
      if (i == null) continue;
      if (channel !== "all" && r.channelId !== channel) continue;
      base[i] += baseVideos(r, source);
    }

    const lines: ChartLine[] = keywords.map((kw, ki) => {
      const s = seriesFor(kw);
      const rawVideos = new Array<number>(months.length).fill(0);
      for (const r of s?.rows ?? []) {
        if (r.source !== source) continue;
        const i = monthIdx.get(r.month);
        if (i == null) continue;
        if (channel !== "all" && r.channelId !== channel) continue;
        rawVideos[i] += r.videos;
      }
      const share = months.map((_, i) => (base[i]! > 0 ? (rawVideos[i]! / base[i]!) * 100 : null));
      const present = share.filter((v): v is number => v != null);
      const avg = present.length > 0 ? present.reduce((a, b) => a + b, 0) / present.length : null;
      return { keyword: kw, color: COLORS[ki % COLORS.length]!, values: smooth(share), rawVideos, avg };
    });

    let max = 0;
    for (const l of lines) for (const v of l.values) if (v != null && v > max) max = v;
    return { months, base, lines, max: Math.max(max, 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, keywords, range, source, channel]);

  const rangeLabel = RANGES.find((r) => r.key === range)?.label ?? "";
  const sourceLabel = SOURCES.find((s) => s.key === source)?.label ?? "";
  const channelLabel = channel === "all" ? "Alle Kanäle" : channelTitle(channel);

  return (
    <div className="k-page">
      <div className="k-hero">
        <h1>Begriffs-Trends</h1>
        <p>
          Wann redet die Szene worüber? Gezeigt wird der Anteil der Videos pro Monat, in denen ein Begriff
          auftaucht: gesprochen im Video, im Titel, in der Beschreibung oder in den Kommentaren darunter.
          Wie Google Trends, nur für Smart Home.
        </p>
      </div>

      {/* ---- term tiles + add tile, Google-Trends-style ---- */}
      <section className="k-card">
        <div className="k-card-h">
          <span>Begriffe vergleichen</span>
          {keywords.length > 0 && (
            <button type="button" className="k-trend-clear" onClick={() => setKeywords([])}>
              Alle löschen
            </button>
          )}
        </div>
        <div className="k-trend-terms">
          {keywords.map((kw, i) => {
            const color = COLORS[i % COLORS.length]!;
            const s = seriesFor(kw);
            return (
              <div key={kw} className="k-trend-term">
                <span className="k-trend-badge" style={{ background: tint(color, 0.2) }}>
                  <span className="k-trend-badge-dot" style={{ background: color }} />
                </span>
                <span className="k-trend-term-body">
                  <span className="k-trend-term-name">{kw}</span>
                  <span className="k-trend-term-sub">
                    {loading ? "wird gesucht …" : s ? `${fmtNum(s.totals.any.videos)} Videos` : "Suchbegriff"}
                  </span>
                </span>
                <button
                  type="button"
                  className="k-trend-term-x"
                  onClick={() => removeKeyword(kw)}
                  aria-label={`${kw} entfernen`}
                >
                  ×
                </button>
              </div>
            );
          })}
          {keywords.length < MAX_KEYWORDS && (
            <form
              className="k-trend-add"
              onSubmit={(e) => {
                e.preventDefault();
                addKeyword(input);
              }}
            >
              <span className="k-trend-add-plus">+</span>
              <input
                type="search"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Begriff hinzufügen"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="Begriff hinzufügen"
              />
              {input.trim().length >= 2 && <button type="submit">OK</button>}
            </form>
          )}
        </div>
        <div className="k-chips" style={{ marginTop: 14 }}>
          {PRESETS.filter((p) => !keywords.some((k) => k.toLowerCase() === p.toLowerCase()))
            .slice(0, 14)
            .map((p) => (
              <button key={p} type="button" className="k-chip k-trend-preset" onClick={() => addKeyword(p)}>
                + {p}
              </button>
            ))}
        </div>
      </section>

      {/* ---- chart card with filters, average column, crosshair ---- */}
      <section className="k-card">
        <div className="k-card-h">
          <span>Interesse im zeitlichen Verlauf</span>
          <span className="k-card-note" style={{ margin: 0 }}>
            {channelLabel} · {sourceLabel} · {rangeLabel}
          </span>
        </div>

        <div className="k-trend-filterrow">
          <span className="k-trend-filterlabel">Zeitraum</span>
          <div className="k-seg" role="group" aria-label="Zeitraum">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`k-seg-btn${range === r.key ? " on" : ""}`}
                aria-pressed={range === r.key}
                onClick={() => setRange(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="k-trend-filterrow">
          <span className="k-trend-filterlabel">Quelle</span>
          <div className="k-seg" role="group" aria-label="Quelle">
            {SOURCES.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`k-seg-btn${source === s.key ? " on" : ""}`}
                aria-pressed={source === s.key}
                onClick={() => setSource(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="k-trend-filterrow">
          <span className="k-trend-filterlabel">Kanal</span>
          <div className="k-trend-select">
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              aria-label="Kanal"
            >
              <option value="all">Alle Kanäle</option>
              {(data?.channels ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title ?? c.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        {keywords.length === 0 ? (
          <p className="k-empty big">Füge oben einen Begriff hinzu oder tippe einen Vorschlag an.</p>
        ) : loading ? (
          <p className="k-empty">
            Suche Begriffe in Transkripten, Titeln, Beschreibungen und Kommentaren … neue Wörter brauchen
            einen Moment.
          </p>
        ) : error ? (
          <p className="k-empty">Die Trends lassen sich gerade nicht laden. Bitte gleich noch einmal versuchen.</p>
        ) : !chart ? (
          <p className="k-empty">Zu wenige Daten für diesen Filter.</p>
        ) : (
          <div className="k-trend-layout">
            <TrendChart months={chart.months} base={chart.base} lines={chart.lines} max={chart.max} />
            <div className="k-trend-avg">
              <div className="k-trend-avg-h">Durchschnittliches Interesse</div>
              <div className="k-trend-avg-bars">
                {chart.lines.map((l) => {
                  const maxAvg = Math.max(1e-9, ...chart.lines.map((x) => x.avg ?? 0));
                  return (
                    <div className="k-trend-avg-col" key={l.keyword} title={l.keyword}>
                      <span className="k-trend-avg-val">{l.avg != null ? fmtPct(l.avg) : "–"}</span>
                      <span className="k-trend-avg-track">
                        <span
                          className="k-trend-avg-bar"
                          style={{ height: `${((l.avg ?? 0) / maxAvg) * 100}%`, background: l.color }}
                        />
                      </span>
                      <span className="k-trend-avg-name">{l.keyword}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        <p className="k-card-note" style={{ marginTop: 10 }}>
          Anteil der Videos, in denen der Begriff vorkommt (ganzes Wort, Groß-/Kleinschreibung egal),
          geglättet über 3 Monate; antippen zeigt die Monatswerte. Je Quelle zählen nur Videos, für die die
          Quelle vorliegt; Kommentare zählen zu dem Video, unter dem sie stehen.
        </p>
      </section>

      {!loading && !error && data && keywords.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Steckbrief je Begriff</span></div>
          <p className="k-card-note">Über alle Kanäle, Quellen und den gesamten Zeitraum, unabhängig vom Filter oben.</p>
          <div className="k-trend-facts">
            {keywords.map((kw, i) => {
              const s = seriesFor(kw);
              const color = COLORS[i % COLORS.length]!;
              if (!s || s.totals.any.videos === 0) {
                return (
                  <div className="k-trend-fact" key={kw}>
                    <span className="k-trend-dot" style={{ background: color }} />
                    <span className="k-trend-kw">{kw}</span>
                    <span className="k-trend-meta">taucht nirgendwo auf.</span>
                  </div>
                );
              }
              // Top channels by number of videos with any hit.
              const perChannel = new Map<string, number>();
              for (const r of s.rows) {
                if (r.source !== "any") continue;
                perChannel.set(r.channelId, (perChannel.get(r.channelId) ?? 0) + r.videos);
              }
              const top = [...perChannel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
              const topVideo = s.topVideos[0];
              const t = s.totals;
              return (
                <div className="k-trend-fact" key={kw}>
                  <span className="k-trend-dot" style={{ background: color }} />
                  <span className="k-trend-kw">{kw}</span>
                  <span className="k-trend-meta">
                    bei {fmtNum(t.any.videos)} Videos · gesprochen in {fmtNum(t.transcript.videos)},
                    im Titel von {fmtNum(t.title.videos)}, in {fmtNum(t.description.videos)} Beschreibungen
                    · {fmtNum(t.comments.mentions)} Kommentare
                    {s.debut && (
                      <>
                        {" · zuerst "}{fmtMonth(s.debut.month)} bei{" "}
                        <Link href={`/kiosk/c/${s.debut.channelId}`} className="k-trend-vid">{channelTitle(s.debut.channelId)}</Link>
                      </>
                    )}
                    {" · am häufigsten bei "}
                    {top.map(([cid, n], j) => (
                      <span key={cid}>
                        {j > 0 && ", "}
                        <Link href={`/kiosk/c/${cid}`} className="k-trend-vid">{channelTitle(cid)}</Link> ({fmtNum(n)})
                      </span>
                    ))}
                    {topVideo && topVideo.title && (
                      <>
                        {" · Rekordvideo: "}
                        <Link href={`/kiosk/v/${topVideo.videoId}`} className="k-trend-vid">
                          {topVideo.title}
                        </Link>{" "}
                        ({fmtNum(topVideo.mentions)}×)
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

// ---- chart -----------------------------------------------------------------
// Multi-line SVG in the AreaChart/ViewTimeline mold (KioskCharts.tsx): y labels
// as an HTML column, x labels as positioned spans, flat 1.8px lines, no fills or
// gradients. Pointer scrub (mouse or touch drag) snaps a dashed crosshair to the
// nearest month and shows every term's raw value for it. On touch a tap sets the
// crosshair and it stays until a tap outside the chart (ChartTap.tsx).

function TrendChart({
  months,
  base,
  lines,
  max,
}: {
  months: string[];
  base: number[];
  lines: ChartLine[];
  max: number;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);

  const W = 1000;
  const H = 300;
  const pad = 4;
  const x = (i: number) => pad + (i / (months.length - 1)) * (W - 2 * pad);
  const y = (v: number) => pad + (1 - v / max) * (H - 2 * pad);

  const paths = lines.map((l) => {
    let d = "";
    let pen = false;
    for (let i = 0; i < l.values.length; i++) {
      const v = l.values[i];
      if (v == null) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      pen = true;
    }
    return { ...l, d };
  });

  // X ticks: years at January for long ranges, Jan+Jul for short ones.
  const ticks: Array<{ i: number; label: string }> = [];
  for (let i = 0; i < months.length; i++) {
    const [yy, mm] = months[i]!.split("-");
    if (mm === "01") ticks.push({ i, label: yy! });
    else if (months.length <= 42 && mm === "07") ticks.push({ i, label: `Jul ${yy!.slice(2)}` });
  }

  const rows = [max, max / 2, 0];

  // Scrub: snap to the nearest month by horizontal pointer position.
  const onScrub = (e: { clientX: number }) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const f = (e.clientX - rect.left) / rect.width;
    const i = Math.round(f * (months.length - 1));
    setCursor(Math.max(0, Math.min(months.length - 1, i)));
  };
  const scrub = useChartScrub(onScrub, () => setCursor(null));
  useDismissOutside(plotRef, cursor !== null, () => setCursor(null));

  // Tooltip anchor: above the highest line value at the cursor month; tip slides
  // to stay inside the plot near the edges.
  const cur = cursor != null && base[cursor]! > 0 ? cursor : null;
  let tip: { left: number; top: number; tx: string } | null = null;
  if (cur != null) {
    let top = H;
    for (const l of lines) {
      const v = l.values[cur];
      if (v != null) top = Math.min(top, y(v));
    }
    const f = cur / (months.length - 1);
    tip = {
      left: (x(cur) / W) * 100,
      top: (top / H) * 100,
      tx: f < 0.18 ? "0" : f > 0.82 ? "-100%" : "-50%",
    };
  }

  return (
    <div className="k-vtl">
      <div className="k-area-yaxis">
        {rows.map((v, i) => (
          <span key={i}>{fmtPct(v)}</span>
        ))}
      </div>
      <div
        className="k-tl-plot"
        ref={plotRef}
        {...scrub}
      >
        <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H }}>
          {rows.map((_, i) => {
            const gy = pad + (i / (rows.length - 1)) * (H - 2 * pad);
            return (
              <line key={i} x1={0} y1={gy} x2={W} y2={gy} stroke="var(--divider-color)" strokeWidth={1}
                vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
            );
          })}
          {ticks.map((t) => (
            <line key={t.i} x1={x(t.i)} y1={0} x2={x(t.i)} y2={H} stroke="var(--divider-color)" strokeWidth={1}
              vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" opacity={0.6} />
          ))}
          {cur != null && (
            <line x1={x(cur)} y1={pad} x2={x(cur)} y2={H - pad} stroke="var(--secondary-text-color)"
              strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          )}
          {paths.map((p) => (
            <path key={p.keyword} d={p.d} fill="none" stroke={p.color} strokeWidth={1.8}
              vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          ))}
          {cur != null &&
            lines.map((l) => {
              const v = l.values[cur];
              if (v == null) return null;
              return (
                <circle key={l.keyword} cx={x(cur)} cy={y(v)} r={3.5} fill={l.color}
                  stroke="var(--card-background-color)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
              );
            })}
        </svg>

        {cur != null && tip && (
          <div
            className="k-tl-tip k-trend-tip"
            style={{ left: `${tip.left}%`, top: `${tip.top}%`, transform: `translate(${tip.tx}, calc(-100% - 14px))` }}
          >
            <div className="k-trend-tip-month">
              {fmtMonth(months[cur]!)} · {fmtNum(base[cur]!)} Videos
            </div>
            {lines.map((l) => (
              <div className="k-trend-tip-row" key={l.keyword}>
                <span className="k-trend-dot" style={{ background: l.color }} />
                <span className="k-trend-tip-kw">{l.keyword}</span>
                <span className="k-trend-tip-val">
                  {base[cur]! > 0 ? fmtPct((l.rawVideos[cur]! / base[cur]!) * 100) : "–"}
                  <span className="k-trend-tip-n"> · {fmtNum(l.rawVideos[cur]!)}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="k-tl-xaxis">
        {ticks.map((t) => (
          <span key={t.i} className="k-tl-tick" style={{ left: `${(t.i / (months.length - 1)) * 100}%` }}>
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}
