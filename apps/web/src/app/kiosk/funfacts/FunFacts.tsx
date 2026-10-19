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
};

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

function Line({ chart }: { chart: FunFactChart }) {
  const W = 1000;
  const H = 400;
  const padL = 70;
  const padR = 24;
  const padT = 14;
  const padB = 44;
  const n = chart.labels.length;
  const all = chart.series.flatMap((s) => s.values.filter((v): v is number => v != null).map((v) => v * chart.scale));
  if (n < 2 || all.length === 0) return <p className="k-empty">zu wenige Datenpunkte</p>;
  const tp = chart.labels.map(timePos);
  const timed = tp.every((p) => p != null);
  const xs = timed ? (tp as number[]) : chart.labels.map((_, i) => i);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  // baseline at zero, unless the data sits far above it (subscriber counts):
  // then the axis starts just under the lowest value so the movement is visible
  const minData = Math.min(...all);
  const max = Math.max(...all);
  const min = minData < 0 ? minData : minData > 0.5 * max ? minData - (max - minData) * 0.08 : 0;
  const span = max - min || 1;
  const x = (i: number) => padL + ((xs[i]! - x0) / (x1 - x0 || 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - min) / span) * (H - padT - padB);
  // gridlines on round numbers: a step of 1, 2, 2.5 or 5 times a power of ten
  const raw = span / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + 1e-9; t += step) ticks.push(+t.toFixed(6));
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
  const dots = n <= 60;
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
        {chart.series.map((s, si) => {
          const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v * chart.scale)] as const));
          let d = "";
          let pen = false;
          for (const p of pts) {
            if (p == null) {
              pen = false;
              continue;
            }
            d += (pen ? " L" : " M") + `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
            pen = true;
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
      {chart.series.length > 1 && (
        <div className="k-ff-legend">
          {chart.series.map((s, si) => (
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
  const pool = useMemo(() => {
    const hidden = hiddenTitles.map((t) => t.toLowerCase()).filter((t) => t.length > 2);
    return facts.filter((f) => {
      const text = `${f.de} ${f.chart.labels.join(" ")}`.toLowerCase();
      return !hidden.some((h) => text.includes(h));
    });
  }, [facts, hiddenTitles]);

  const [current, setCurrent] = useState<FunFact | null>(null);
  // a shuffled deck, so nothing repeats until every fact was shown once
  const deck = useRef<FunFact[]>([]);

  const next = useCallback(() => {
    if (pool.length === 0) {
      setCurrent(null);
      return;
    }
    if (deck.current.length === 0) deck.current = shuffle(pool);
    let pick = deck.current.pop()!;
    if (current && pick.id === current.id && deck.current.length > 0) {
      const other = deck.current.pop()!;
      deck.current.unshift(pick);
      pick = other;
    }
    setCurrent(pick);
  }, [pool, current]);

  // First fact: a deep link (?id=A001) wins, else a random one.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("id");
    const hit = wanted ? pool.find((f) => f.id === wanted.toUpperCase()) : undefined;
    if (hit) setCurrent(hit);
    else next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const f = current;

  return (
    <div className="k-page k-ff-page">
      <div className="k-hero">
        <h1>Fun Facts</h1>
        <p>
          {fmtNum(pool.length)} geprüfte Fakten aus den Daten der Kanäle, die der Kiosk zeigt: Zahlen, die jemand
          nachgerechnet hat, mit dem Satz dazu. Ein Tipp auf den Knopf holt den nächsten.
        </p>
      </div>

      <div className="k-ff-controls">
        <button type="button" className="k-ff-next" onClick={next}>
          Nächster Fakt
        </button>
      </div>

      {!f ? (
        <p className="k-empty">Gerade kein Fakt verfügbar.</p>
      ) : (
        <article className="k-card k-ff-card" key={f.id}>
          <div className="k-card-h">
            <span>{f.themeDe}</span>
            <span className="k-card-note">{f.id}</span>
          </div>
          <p className="k-ff-sentence">{f.de}</p>
          {f.chart.kind === "bars" ? <Bars chart={f.chart} de={f.de} /> : <Line chart={f.chart} />}
        </article>
      )}
    </div>
  );
}
