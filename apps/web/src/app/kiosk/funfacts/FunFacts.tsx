"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtNum, fmtDec, fmtPct } from "@/lib/fmt";

// One random fun fact at a time, always with a chart the kiosk draws itself
// from the fact's data. The facts come from the verified fun-facts run
// (analysis/funfacts-2026-10-18/, kiosk edition); the numbers were recomputed
// without the channels the kiosk hides, the time series per quarter.

export type FunFactChart = {
  kind: "bars" | "line";
  ylabel: string;
  fmt: "num" | "pct" | "dec1" | "dec2";
  scale: number;
  sort: boolean;
  limit: number;
  labels: string[];
  series: { label: string; values: (number | null)[] }[];
  colors?: string[];
};

export type FunFact = {
  id: string;
  theme: string;
  themeDe: string;
  title: string;
  de: string;
  holds: "ok" | "warn" | "bad";
  score: number | null;
  verdict: string | null;
  chart: FunFactChart;
  // the context line under the chart and the snapshot it was computed from (talk facts)
  note?: string;
  stand?: string;
};

// The facts from the talk (vortrag.json) carry this theme; they also have a topic in themeDe.
const TALK_THEME = "V-talk";
const TALK_TOPIC = "Aus dem Vortrag";

const SERIES_COLORS = ["var(--primary-color)", "var(--secondary-text-color)", "#e0a033"];

function fmtValue(v: number, fmt: FunFactChart["fmt"]): string {
  if (fmt === "pct") return fmtPct(v, { digits: Math.abs(v) < 10 ? 1 : 0 });
  if (fmt === "dec1") return fmtDec(v, 1);
  if (fmt === "dec2") return fmtDec(v, 2);
  return fmtNum(v);
}

// The channel the sentence is about gets the accent colour among the bars.
function mentioned(de: string, label: string): boolean {
  const l = label.split(" · ")[0]!.trim();
  if (l.length < 3) return false;
  return de.toLowerCase().includes(l.toLowerCase());
}

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function Bars({ chart, de }: { chart: FunFactChart; de: string }) {
  const nS = chart.series.length;
  let rows = chart.labels.map((label, i) => ({
    label,
    color: chart.colors?.[i],
    values: chart.series.map((s) => (s.values[i] == null ? null : s.values[i]! * chart.scale)),
  }));
  rows = rows.filter((r) => r.values.some((v) => v != null));
  if (chart.sort) rows.sort((a, b) => (b.values[0] ?? 0) - (a.values[0] ?? 0));
  if (chart.limit && rows.length > chart.limit) {
    const keep = rows.slice(0, chart.limit);
    for (const r of rows.slice(chart.limit)) if (mentioned(de, r.label)) keep.push(r);
    rows = keep;
  }
  const max = Math.max(1e-9, ...rows.flatMap((r) => r.values.map((v) => Math.abs(v ?? 0))));
  const anyNeg = rows.some((r) => r.values.some((v) => (v ?? 0) < 0));
  return (
    <div className={`k-ff-bars${nS > 1 ? " grouped" : ""}`} role="img" aria-label={chart.ylabel}>
      <div className="k-ff-ylabel">{chart.ylabel}</div>
      {rows.map((r) => {
        const hit = mentioned(de, r.label);
        return (
          <div key={r.label} className={`k-ff-bar-row${hit ? " hit" : ""}`}>
            <span className="k-ff-bar-label">{r.label}</span>
            <span className="k-ff-bar-cell">
              {r.values.map((v, si) => {
                const w = (Math.abs(v ?? 0) / max) * 100;
                const neg = (v ?? 0) < 0;
                const fill = r.color ? { background: r.color } : nS > 1 && !hit ? { background: SERIES_COLORS[si] } : undefined;
                return (
                  <span key={si} className={`k-ff-bar-track${anyNeg ? " signed" : ""}`}>
                    <span
                      className={`k-ff-bar-fill${neg ? " neg" : ""}`}
                      style={{ ...(anyNeg ? { width: `${w / 2}%`, [neg ? "right" : "left"]: "50%" } : { width: `${w}%` }), ...fill }}
                    />
                  </span>
                );
              })}
            </span>
            <span className="k-ff-bar-val">{r.values.map((v) => (v == null ? "–" : fmtValue(v, chart.fmt))).join(" / ")}</span>
          </div>
        );
      })}
      {nS > 1 && (
        <div className="k-ff-legend">
          {chart.series.map((s, si) => (
            <span key={si}>
              <i style={{ background: SERIES_COLORS[si] }} /> {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// Time positions for the x axis: labels like 2015, 2015-Q3, 2015-H2, 2015-07-01,
// 2026-07-24 become fractional years so gaps keep their width; anything else is
// evenly spaced.
function timePos(label: string): number | null {
  let m = /^(\d{4})$/.exec(label);
  if (m) return +m[1]!;
  m = /^(\d{4})-Q([1-4])$/.exec(label);
  if (m) return +m[1]! + (+m[2]! - 0.5) / 4;
  m = /^(\d{4})-H([12])$/.exec(label);
  if (m) return +m[1]! + (+m[2]! - 0.5) / 2;
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(label);
  if (m) return +m[1]! + (+m[2]! - 1) / 12 + (+m[3]! - 1) / 365;
  return null;
}

// Centered rolling mean over `win` points; nulls stay null and are skipped in the window.
function rollingMean(values: (number | null)[], win: number): (number | null)[] {
  const h = Math.floor(win / 2);
  return values.map((v, i) => {
    if (v == null) return null;
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - h); j <= Math.min(values.length - 1, i + h); j++) {
      const u = values[j];
      if (u != null) {
        sum += u;
        n++;
      }
    }
    return n ? sum / n : null;
  });
}

// Monotone cubic (Fritsch-Carlson) through the points: smooth, but never
// overshoots a value, so a plateau stays a plateau.
function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return n ? `M${pts[0]![0]},${pts[0]![1]}` : "";
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1]![0] - pts[i]![0]);
    dy.push(pts[i + 1]![1] - pts[i]![1]);
    m.push(dx[i]! === 0 ? 0 : dy[i]! / dx[i]!);
  }
  const t: number[] = [m[0]!];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1]! * m[i]! <= 0) t.push(0);
    else {
      const w1 = 2 * dx[i]! + dx[i - 1]!;
      const w2 = dx[i]! + 2 * dx[i - 1]!;
      t.push((w1 + w2) / (w1 / m[i - 1]! + w2 / m[i]!));
    }
  }
  t.push(m[n - 2]!);
  let d = `M${pts[0]![0].toFixed(1)},${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const h = dx[i]! / 3;
    d += ` C${(x0 + h).toFixed(1)},${(y0 + t[i]! * h).toFixed(1)} ${(x1 - h).toFixed(1)},${(y1 - t[i + 1]! * h).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

function Line({ chart }: { chart: FunFactChart }) {
  const W = 1000;
  const H = 400;
  const padL = 70;
  const padR = 24;
  const padT = 14;
  const padB = 44;
  const n = chart.labels.length;
  // daily series (more than 40 points) get a 7-point rolling mean, so the line
  // shows the trend and not the poll-by-poll noise; the dots mark raw points only
  const dense = n > 40;
  // a running total (views, subscribers) is left alone; only series that go up
  // and down from point to point are smoothed
  const noisy = (vs: (number | null)[]) => {
    let flips = 0;
    let prev = 0;
    let steps = 0;
    for (let i = 1; i < vs.length; i++) {
      const a = vs[i - 1];
      const b = vs[i];
      if (a == null || b == null || a === b) continue;
      const dir = b > a ? 1 : -1;
      if (prev && dir !== prev) flips++;
      prev = dir;
      steps++;
    }
    return steps > 0 && flips / steps > 0.2;
  };
  const series = chart.series.map((s) => ({ ...s, values: dense && noisy(s.values) ? rollingMean(s.values, 7) : s.values }));
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null).map((v) => v * chart.scale));
  if (n < 2 || all.length === 0) return <p className="k-empty">zu wenige Datenpunkte</p>;
  const tp = chart.labels.map(timePos);
  const timed = tp.every((p) => p != null);
  const xs = timed ? (tp as number[]) : chart.labels.map((_, i) => i);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  // baseline at zero, unless the data sits far above it (subscriber counts):
  // then the axis starts just under the lowest value so the movement is visible
  const minData = Math.min(...all);
  const maxData = Math.max(...all);
  const min0 = minData < 0 ? minData : minData > 0.5 * maxData ? minData - (maxData - minData) * 0.08 : 0;
  // gridlines on round numbers (1, 2, 2.5 or 5 times a power of ten), and the
  // axis itself ends on the round number just above the data
  const raw = (maxData - min0 || 1) / 5;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const min = min0 === 0 ? 0 : Math.floor(min0 / step) * step;
  const max = Math.ceil((maxData - 1e-9) / step) * step;
  const span = max - min || 1;
  const ticks: number[] = [];
  for (let t = min; t <= max + 1e-9; t += step) ticks.push(+t.toFixed(6));
  const x = (i: number) => padL + ((xs[i]! - x0) / (x1 - x0 || 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - min) / span) * (H - padT - padB);
  // x labels: for a time axis one per year (every k-th year when crowded), else at most 8
  let xl: { label: string; px: number }[];
  if (timed) {
    const years: number[] = [];
    for (let yv = Math.ceil(x0); yv <= Math.floor(x1); yv++) years.push(yv);
    const every = Math.max(1, Math.ceil(years.length / 9));
    xl = years.filter((yv, i) => i % every === 0).map((yv) => ({ label: String(yv), px: padL + ((yv - x0) / (x1 - x0 || 1)) * (W - padL - padR) }));
    if (x1 - x0 < 1.2) {
      // within one year: month labels
      const months = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
      xl = [];
      for (let m = Math.ceil(x0 * 12); m <= Math.floor(x1 * 12); m++) {
        const yv = m / 12;
        xl.push({ label: months[((m % 12) + 12) % 12]!, px: padL + ((yv - x0) / (x1 - x0 || 1)) * (W - padL - padR) });
      }
    }
  } else {
    const step = Math.max(1, Math.ceil(n / 8));
    xl = chart.labels.map((l, i) => ({ label: l, px: x(i), i })).filter((t) => t.i % step === 0 || t.i === n - 1);
  }
  const dots = !dense;
  return (
    <div className="k-ff-line" role="img" aria-label={chart.ylabel}>
      <div className="k-ff-ylabel">{chart.ylabel}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--divider-color)" strokeWidth={1} />
            <text x={padL - 8} y={y(t) + 5} textAnchor="end" fontSize={15} fill="var(--secondary-text-color)">
              {fmtValue(t, chart.fmt)}
            </text>
          </g>
        ))}
        {xl.map((t, i) => (
          <g key={i}>
            {timed && <line x1={t.px} x2={t.px} y1={padT} y2={H - padB} stroke="var(--divider-color)" strokeWidth={1} strokeDasharray="2 4" />}
            <text x={t.px} y={H - padB + 24} textAnchor="middle" fontSize={15} fill="var(--secondary-text-color)">
              {t.label}
            </text>
          </g>
        ))}
        {series.map((s, si) => {
          const pts = s.values.map((v, i) => (v == null ? null : ([x(i), y(v * chart.scale)] as [number, number])));
          // one smooth run per stretch without gaps
          let d = "";
          let run: [number, number][] = [];
          for (const p of [...pts, null]) {
            if (p == null) {
              if (run.length) d += " " + monotonePath(run);
              run = [];
            } else run.push(p);
          }
          const col = SERIES_COLORS[si % SERIES_COLORS.length];
          return (
            <g key={si}>
              <path d={d} fill="none" stroke={col} strokeWidth={si === 0 ? 3 : 2} strokeLinejoin="round" />
              {dots && pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={si === 0 ? 4.5 : 3.5} fill={col} />)}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="k-ff-legend">
          {series.map((s, si) => (
            <span key={si}>
              <i style={{ background: SERIES_COLORS[si % SERIES_COLORS.length] }} /> {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function FunFacts({ facts, hiddenTitles }: { facts: FunFact[]; hiddenTitles: string[] }) {
  // Drop facts that name a channel the kiosk hides today (the build already
  // removed the hidden set of its day).
  const all = useMemo(() => {
    const hidden = hiddenTitles.map((t) => t.toLowerCase()).filter((t) => t.length > 2);
    return facts.filter((f) => {
      const text = `${f.de} ${f.chart.labels.join(" ")}`.toLowerCase();
      return !hidden.some((h) => text.includes(h));
    });
  }, [facts, hiddenTitles]);

  // Topics for the chips: the talk's facts first, then the themes by size.
  const topics = useMemo(() => {
    const n = new Map<string, number>();
    for (const f of all) n.set(f.themeDe, (n.get(f.themeDe) ?? 0) + 1);
    const talk = all.filter((f) => f.theme === TALK_THEME).length;
    return [
      ...(talk ? [{ key: TALK_TOPIC, n: talk }] : []),
      ...[...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de")).map(([key, v]) => ({ key, n: v })),
    ];
  }, [all]);
  const inTopic = useCallback(
    (topic: string | null) =>
      topic == null ? all : all.filter((f) => (topic === TALK_TOPIC ? f.theme === TALK_THEME : f.themeDe === topic)),
    [all],
  );

  const [topic, setTopic] = useState<string | null>(null);
  const pool = useMemo(() => inTopic(topic), [inTopic, topic]);
  // What was shown, in order, so "Zurück" can step back; pos points into it.
  const [hist, setHist] = useState<FunFact[]>([]);
  const [pos, setPos] = useState(-1);
  // a shuffled deck, so nothing repeats until every fact of the topic was shown once
  const deck = useRef<FunFact[]>([]);

  const draw = useCallback((from: FunFact[], avoid: FunFact | null): FunFact | null => {
    if (from.length === 0) return null;
    if (deck.current.length === 0) deck.current = shuffle(from);
    let pick = deck.current.pop()!;
    if (avoid && pick.id === avoid.id && deck.current.length > 0) {
      const other = deck.current.pop()!;
      deck.current.unshift(pick);
      pick = other;
    }
    return pick;
  }, []);

  const current = pos >= 0 ? (hist[pos] ?? null) : null;

  const next = () => {
    if (pos < hist.length - 1) {
      setPos(pos + 1);
      return;
    }
    const pick = draw(pool, current);
    if (!pick) return;
    setHist((h) => [...h.slice(0, pos + 1), pick]);
    setPos(pos + 1);
  };

  const back = () => setPos((p) => Math.max(0, p - 1));

  const chooseTopic = (t: string | null) => {
    setTopic(t);
    deck.current = [];
    const pick = draw(inTopic(t), current);
    setHist(pick ? [pick] : []);
    setPos(pick ? 0 : -1);
  };

  // First fact: a deep link (?id=V09) wins, else a random one.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("id");
    const hit = wanted ? all.find((f) => f.id === wanted.toUpperCase()) : undefined;
    const pick = hit ?? draw(all, null);
    if (pick) {
      setHist([pick]);
      setPos(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // how many different facts of this topic were shown so far
  const seen = new Set(hist.filter((h) => pool.includes(h)).map((h) => h.id)).size;
  const f = current;

  return (
    <div className="k-page k-ff-page">
      <div className="k-hero">
        <h1>Fun Facts</h1>
        <p>{fmtNum(all.length)} Fakten über die Kanäle im Kiosk, jeder mit dem Diagramm, aus dem er stammt.</p>
      </div>

      <div className="k-ff-topics" role="group" aria-label="Thema">
        <button type="button" className={`k-ff-topic${topic == null ? " on" : ""}`} onClick={() => chooseTopic(null)}>
          Alle <span className="k-ff-topic-n">{fmtNum(all.length)}</span>
        </button>
        {topics.map((t) => (
          <button
            type="button"
            key={t.key}
            className={`k-ff-topic${topic === t.key ? " on" : ""}`}
            onClick={() => chooseTopic(t.key)}
          >
            {t.key} <span className="k-ff-topic-n">{fmtNum(t.n)}</span>
          </button>
        ))}
      </div>

      <div className="k-ff-controls">
        {/* not "Zurück": that is the shell's button back to the previous page */}
        <button type="button" className="k-ff-back" onClick={back} disabled={pos <= 0}>
          Voriger Fakt
        </button>
        <button type="button" className="k-ff-next" onClick={next}>
          Nächster Fakt
        </button>
        {pool.length > 0 && (
          <span className="k-ff-count">
            {fmtNum(Math.min(seen, pool.length))} von {fmtNum(pool.length)}
          </span>
        )}
      </div>

      {!f ? (
        <p className="k-empty">Gerade kein Fakt verfügbar.</p>
      ) : (
        <article className="k-card k-ff-card" key={f.id}>
          <div className="k-card-h">
            <span>{f.themeDe}</span>
            <span className="k-card-note">{f.theme === TALK_THEME ? `${TALK_TOPIC} · ${f.id}` : f.id}</span>
          </div>
          <p className="k-ff-sentence">{f.de}</p>
          {f.chart.kind === "bars" ? <Bars chart={f.chart} de={f.de} /> : <Line chart={f.chart} />}
          {(f.note || f.stand) && (
            <p className="k-card-note k-ff-note">
              {[f.note, f.stand ? `Stand ${f.stand}.` : null].filter(Boolean).join(" ")}
            </p>
          )}
        </article>
      )}
    </div>
  );
}
