"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtNum, fmtDec, fmtPct } from "@/lib/fmt";

// One random fun fact at a time. Each fact is shown the way it lands best: as
// a chart the kiosk draws from the fact's data when it has that, else as the
// finished chart image, else as the sentence alone. The facts come from the
// verified fun-facts run (analysis/funfacts-2026-10-18/, kiosk edition); the
// numbers were recomputed without the channels the kiosk hides.

export type FunFactChart = {
  kind: "bars" | "line";
  ylabel: string;
  fmt: "num" | "pct" | "dec1" | "dec2";
  scale: number;
  sort: boolean;
  limit: number;
  labels: string[];
  series: { label: string; values: (number | null)[] }[];
};

export type FunFact = {
  id: string;
  theme: string;
  themeDe: string;
  title: string;
  de: string;
  numberKiosk: string;
  numberAll: string;
  holds: "ok" | "warn" | "bad";
  note: string;
  score: number | null;
  verdict: string | null;
  img: string;
  imgPlain: string;
  chart: FunFactChart | null;
};

function fmtValue(v: number, fmt: FunFactChart["fmt"]): string {
  if (fmt === "pct") return fmtPct(v, { digits: Math.abs(v) < 10 ? 1 : 0 });
  if (fmt === "dec1") return fmtDec(v, 1);
  if (fmt === "dec2") return fmtDec(v, 2);
  return fmtNum(v);
}

// The channel the sentence is about gets the accent colour among the bars.
function mentioned(de: string, label: string): boolean {
  const l = label.trim();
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
  const values = chart.series[0]!.values;
  let rows = chart.labels
    .map((label, i) => ({ label, value: values[i] == null ? null : values[i]! * chart.scale }))
    .filter((r): r is { label: string; value: number } => r.value != null);
  if (chart.sort) rows.sort((a, b) => b.value - a.value);
  if (chart.limit && rows.length > chart.limit) {
    // keep the top rows and every row the sentence names
    const keep = rows.slice(0, chart.limit);
    for (const r of rows.slice(chart.limit)) if (mentioned(de, r.label)) keep.push(r);
    rows = keep;
  }
  const max = Math.max(1e-9, ...rows.map((r) => Math.abs(r.value)));
  const anyNeg = rows.some((r) => r.value < 0);
  return (
    <div className="k-ff-bars" role="img" aria-label={chart.ylabel}>
      <div className="k-ff-ylabel">{chart.ylabel}</div>
      {rows.map((r) => {
        const hit = mentioned(de, r.label);
        const w = (Math.abs(r.value) / max) * 100;
        return (
          <div key={r.label} className={`k-ff-bar-row${hit ? " hit" : ""}`}>
            <span className="k-ff-bar-label">{r.label}</span>
            <span className={`k-ff-bar-track${anyNeg ? " signed" : ""}`}>
              <span
                className={`k-ff-bar-fill${r.value < 0 ? " neg" : ""}`}
                style={anyNeg ? { width: `${w / 2}%`, [r.value < 0 ? "right" : "left"]: "50%" } : { width: `${w}%` }}
              />
            </span>
            <span className="k-ff-bar-val">{fmtValue(r.value, chart.fmt)}</span>
          </div>
        );
      })}
    </div>
  );
}

function Line({ chart }: { chart: FunFactChart }) {
  const W = 1000;
  const H = 420;
  const padL = 70;
  const padR = 20;
  const padT = 16;
  const padB = 48;
  const n = chart.labels.length;
  const all = chart.series.flatMap((s) => s.values.filter((v): v is number => v != null).map((v) => v * chart.scale));
  if (n < 2 || all.length === 0) return <p className="k-empty">zu wenige Datenpunkte</p>;
  const min = Math.min(0, ...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const x = (i: number) => padL + (i / (n - 1)) * (W - padL - padR);
  const y = (v: number) => padT + (1 - (v - min) / span) * (H - padT - padB);
  // axis ticks are read, not compared, so whole numbers unless the data is small
  const tick = (v: number) => (chart.fmt === "num" || max - min > 20 ? Math.round(v) : v);
  const ticks = [max, min + span / 2, min].map(tick);
  // x labels: at most 8, evenly spaced, shortened dates
  const step = Math.max(1, Math.ceil(n / 8));
  const xl = chart.labels
    .map((l, i) => ({ l: l.replace(/^(\d{4})-(\d{2})-01$/, "$2.$1").replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3.$2."), i }))
    .filter((t) => t.i % step === 0 || t.i === n - 1);
  const colors = ["var(--primary-color)", "var(--secondary-text-color)"];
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
        {xl.map((t) => (
          <text key={t.i} x={x(t.i)} y={H - padB + 24} textAnchor="middle" fontSize={15} fill="var(--secondary-text-color)">
            {t.l}
          </text>
        ))}
        {chart.series.map((s, si) => {
          const pts = s.values.map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v * chart.scale).toFixed(1)}`));
          let d = "";
          let pen = false;
          for (const p of pts) {
            if (p == null) {
              pen = false;
              continue;
            }
            d += (pen ? " L" : " M") + p;
            pen = true;
          }
          return (
            <path key={si} d={d} fill="none" stroke={colors[si % colors.length]} strokeWidth={si === 0 ? 3 : 2} strokeLinejoin="round" />
          );
        })}
      </svg>
      {chart.series.length > 1 && (
        <div className="k-ff-legend">
          {chart.series.map((s, si) => (
            <span key={si}>
              <i style={{ background: colors[si % colors.length] }} /> {s.label}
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
      const text = `${f.de} ${f.numberKiosk} ${(f.chart?.labels ?? []).join(" ")}`.toLowerCase();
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
  const form = f ? (f.chart ? "diagramm" : f.img ? "bild" : "text") : "text";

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
        <article className={`k-card k-ff-card form-${form}`} key={f.id}>
          <div className="k-card-h">
            <span>{f.themeDe}</span>
            <span className="k-card-note">{f.id}</span>
          </div>
          <p className={`k-ff-sentence${form === "text" ? " big" : ""}`}>{f.de}</p>
          {form === "diagramm" && f.chart && (f.chart.kind === "bars" ? <Bars chart={f.chart} de={f.de} /> : <Line chart={f.chart} />)}
          {form === "bild" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="k-ff-img" src={f.img} alt={f.title} />
          )}
        </article>
      )}
    </div>
  );
}
