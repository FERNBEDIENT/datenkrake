"use client";

// "Video-Börse" (Aktien-Modus): a video's launch curve is drawn like a stock
// chart and frozen at a decision age (6/12/24/48 h). The dashed line is the
// "Markterwartung" — where a typical video at that age lands by the 14-day
// horizon. The player goes long (KAUFEN: it'll beat that, a Dauerbrenner) or
// short (VERKAUFEN: it'll fall short, a Strohfeuer). The reveal zooms the y-axis
// out, draws the rest of the curve, and pays the depot out by how far the real
// outcome beat or missed the expectation — so a confident, correct call compounds.
//
// All state is client-side. The kiosk edge-caches this page, so we deal not-yet-
// seen rounds first (quizRecency) and work through the pool before any repeat,
// mirroring PriceGuess/ViewDuel.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { StockRound } from "@/lib/api";
import { thumbHref } from "@/lib/thumbs";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGamePlayer, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { fmtShort, fmtRate, fmtPct, NBSP } from "@/lib/fmt";
const ROUND_LEN = 8; // trades per play-through
const ROUND_SECONDS = 14; // reading a chart needs a touch longer than a tap
const START_CAPITAL = 1000; // opening depot, in €
const PNL_CAP = 0.6; // one trade can't swing the depot more than ±60%

// Chart viewBox. A wide-ish aspect so it fills the card and reads like a trading
// chart; the plot sits inside a left gutter (y-axis view counts) and above a thin
// strip (x-axis time labels).
const VW = 1000;
const VH = 470;
const PX0 = 96; // left edge of plot; the gutter to its left holds y-axis labels
const PX1 = 986;
const PY0 = 14; // top of plot
const PY1 = 418; // baseline (x-axis)

// x-axis ticks (hours since publish), placed on the sqrt time scale.
const X_TICKS_H = [6, 24, 72, 168, 336];
const xTickLabel = (h: number) =>
  h < 24 ? `${h}${NBSP}Std.` : `${Math.round(h / 24)}${NBSP}${h < 36 ? "Tag" : "Tage"}`;

// A "nice" round step (1/2/5 × 10ⁿ) near `rough`, for y-axis gridlines.
function niceStep(rough: number): number {
  if (!(rough > 0)) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const m = n >= 5 ? 5 : n >= 2 ? 2 : 1;
  return m * pow;
}

const fmtViews = new Intl.NumberFormat("de-DE");
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Relative upload age. `now` is null during SSR and the first client render (we
// can't read the clock without a hydration mismatch), so fall back to the publish
// year until the client sets it. Mirrors ViewDuel.formatAge.
function formatAge(iso: string | null, now: number | null): string {
  if (!iso) return "";
  if (now === null) return `aus ${new Date(iso).getFullYear()}`;
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
  if (days < 1) return "heute";
  if (days < 14) return `vor ${days} ${days === 1 ? "Tag" : "Tagen"}`;
  if (days < 60) return `vor ${Math.round(days / 7)} Wochen`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `vor ${months} Monaten`;
  const years = Math.floor(days / 365.25);
  const rem = Math.round((days - years * 365.25) / 30.44);
  return rem >= 1 ? `vor ${years} J. ${rem} Mon.` : `vor ${years} Jahren`;
}

// An odometer that tweens from its previous value to the new one (up or down),
// so the depot visibly gains or bleeds after each trade. easeOutCubic landing.
function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [disp, setDisp] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    const from = fromRef.current;
    if (from === value) {
      setDisp(value);
      return;
    }
    let raf = 0;
    const dur = 900;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setDisp(lerp(from, value, easeOutCubic(p)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setDisp(value);
        fromRef.current = value;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(disp)}</>;
}

// rAF tween from 0→1 that restarts whenever `runKey` changes; `run` gates it so a
// phase only animates once it's entered. Drives both the line-draw progress and
// the y-axis zoom-out. The progress is reset synchronously when the key/run
// changes (the "adjust state during render" pattern) so the very first frame of a
// new phase is 0 — otherwise a stale value of 1 flashes the fully-revealed state
// for one frame before the effect runs.
function useProgress(runKey: string, run: boolean, durationMs: number): number {
  const [p, setP] = useState(run ? 0 : 1);
  const stateRef = useRef({ runKey, run });
  if (stateRef.current.runKey !== runKey || stateRef.current.run !== run) {
    stateRef.current = { runKey, run };
    setP(run ? 0 : 1);
  }
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const x = Math.min(1, (t - start) / durationMs);
      setP(x);
      if (x < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [runKey, run, durationMs]);
  return p;
}

type Pick = "buy" | "sell" | null;

// One settled trade, for the depot equity sparkline.
type Equity = number;

export function StockGame({ rounds }: { rounds: StockRound[] }) {
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.id), [rounds]);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // Working set of already-seen round ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [phase, setPhase] = useState<"deciding" | "revealed">("deciding");
  const [pick, setPick] = useState<Pick>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [bankroll, setBankroll] = useState(START_CAPITAL);
  const [equity, setEquity] = useState<Equity[]>([START_CAPITAL]);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false); // first order arms the clock
  const [celebrate, setCelebrate] = useState(false); // confetti on a winning trade
  const firedRef = useRef(false); // confetti fires once per round, at the colour reveal
  const [now, setNow] = useState<number | null>(null); // wall clock, read after mount
  // The depot persists across play-throughs (and devices): it's loaded from the DB at
  // run start and saved after every trade, instead of resetting to START_CAPITAL.
  // Trading is held until the saved depot has loaded so the first trade can't compound
  // off the placeholder opening capital. `openingRef` is this run's starting depot,
  // used for the run's return %.
  const [balanceLoaded, setBalanceLoaded] = useState(false);
  const openingRef = useRef(START_CAPITAL);

  // Each chart appears only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();
  const playerCode = useGamePlayer();
  // Only a badge keeps a depot. Guests share one account, so a carried depot would
  // open at a stranger's balance; every guest run starts at START_CAPITAL.
  const depotCode = playerCode && playerCode !== "guest" ? playerCode : null;

  // Load the persistent depot for this player at run start (defaults to the starting
  // capital for a first-time player), and only then allow trading.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let bal = START_CAPITAL;
      if (depotCode) {
        try {
          const res = await fetch(
            `/kiosk/data/play/balance?game=boerse&code=${encodeURIComponent(depotCode)}`,
            { cache: "no-store" },
          );
          if (res.ok) {
            const d = (await res.json()) as { balance: number | null };
            if (typeof d.balance === "number") bal = d.balance;
          }
        } catch {
          /* offline — fall back to the starting capital */
        }
      }
      if (cancelled) return;
      openingRef.current = bal;
      setBankroll(bal);
      setEquity([bal]);
      setBalanceLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [depotCode]);

  // After mount, deal charts this player hasn't seen in this game first.
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    setOrder(orderUnseenFirst(keys, seenRef.current));
    setStart(0);
    setPos(0);
    setNow(Date.now());
  }, [keys, seenInit]);

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  const { enabled: timerEnabled } = useQuizTimer();
  const timerActive = timerEnabled && started && !!round && phase === "deciding" && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    settle(null);
  });
  const urgent = timerActive && remaining <= 4;

  // ---- chart geometry (recomputed per round) ----
  const geo = useMemo(() => {
    if (!round) return null;
    const horizonH = round.t[round.t.length - 1] || round.horizonDays * 24;
    const expectedTarget = round.decisionViews * round.expectedRemaining;
    // y-axis is scaled to the expectation (plus headroom) while deciding, so the
    // future stays hidden; the reveal zooms out to fit the real horizon.
    const decideMax = expectedTarget * 1.18;
    const revealMax = Math.max(round.horizonViews, expectedTarget) * 1.08;
    // sqrt time axis: spreads the busy launch across the width, compresses the
    // long tail — the shape that makes Strohfeuer vs. Dauerbrenner legible.
    const X = (ageH: number) => PX0 + Math.sqrt(ageH / horizonH) * (PX1 - PX0);
    const ax = round.t.map(X);
    return { horizonH, expectedTarget, decideMax, revealMax, ax, X };
  }, [round]);

  // Entrance: draw the history left→right when a new round mounts.
  const histProg = useProgress(`h-${start}-${pos}`, phase === "deciding", 520);
  // Reveal: draw the future and zoom the y-axis out together.
  const revProg = useProgress(`r-${start}-${pos}-${phase}`, phase === "revealed", 920);

  // A new round (deciding) clears the celebration so the next win can re-fire.
  useEffect(() => {
    if (phase === "deciding") {
      firedRef.current = false;
      setCelebrate(false);
    }
  }, [phase, start, pos]);

  // Fire confetti once, at the halfway point of the reveal (when the verdict
  // colour resolves), and only for a winning trade.
  useEffect(() => {
    if (phase !== "revealed" || firedRef.current || pick === null || !round || revProg < 0.5) return;
    const m = (round.horizonViews / round.decisionViews - round.expectedRemaining) / round.expectedRemaining;
    const p = Math.max(-PNL_CAP, Math.min(PNL_CAP, pick === "buy" ? m : -m));
    if (p > 0.0005) {
      firedRef.current = true;
      setCelebrate(true);
    }
  }, [phase, pick, revProg, round]);

  // Report the closing depot to the gate once the bilanz screen appears.
  const reportComplete = useGameComplete();
  const showResults = useShowResults();
  const reportedRef = useRef(false);
  useEffect(() => {
    if (done && !reportedRef.current) {
      reportedRef.current = true;
      // Return for this run is measured against the depot it opened with (carried
      // over), not the fixed starting capital.
      const opening = openingRef.current || START_CAPITAL;
      const retPct = Math.round(((bankroll - opening) / opening) * 100);
      reportComplete({
        score: Math.round(bankroll),
        max: null,
        label: `${eur.format(Math.round(bankroll))} · ${fmtPct(retPct, { signed: true, digits: 0 })}`,
      });
    }
  }, [done, bankroll, reportComplete]);

  if (!round || !geo) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Video-Börse</span></div>
        <p className="k-empty">
          Noch nicht genug Videos mit lückenloser Startkurve erfasst. Sobald der Sammler ein paar
          Uploads von Geburt an über zwei Wochen verfolgt hat, eröffnet die Börse.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;
  const realMultiple = round.horizonViews / round.decisionViews;
  const move = (realMultiple - round.expectedRemaining) / round.expectedRemaining;
  const pnlPct = pick === null ? 0 : Math.max(-PNL_CAP, Math.min(PNL_CAP, pick === "buy" ? move : -move));
  const won = pick !== null && pnlPct > 0.0005;
  const beat = realMultiple >= round.expectedRemaining; // would KAUFEN have been right?

  function markPlayed() {
    if (round) {
      seenRef.current.add(round.id);
      markSeen([round.id]);
    }
  }

  function settle(choice: Pick) {
    if (phase === "revealed") return;
    if (choice !== null) setStarted(true);
    setPick(choice);
    const m = (round!.horizonViews / round!.decisionViews - round!.expectedRemaining) / round!.expectedRemaining;
    const p = choice === null ? 0 : Math.max(-PNL_CAP, Math.min(PNL_CAP, choice === "buy" ? m : -m));
    const next = Math.max(1, bankroll * (1 + p));
    setBankroll(next);
    setEquity((e) => [...e, next]);
    setAnswered((n) => n + 1);
    setPhase("revealed");
    markPlayed();
    // Persist the depot so it carries to the next play-through and across devices.
    if (depotCode) {
      void fetch("/kiosk/data/play/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: depotCode, game: "boerse", balance: Math.round(next) }),
      }).catch(() => {});
    }
  }

  function nextRound() {
    setPhase("deciding");
    setPick(null);
    setTimedOut(false);
    setPos((p) => p + 1);
  }

  function restart() {
    const nextStart = start + roundLen;
    if (nextStart + roundLen <= order.length) {
      setStart(nextStart);
    } else {
      setOrder(orderUnseenFirst(keys, seenRef.current));
      setStart(0);
    }
    setPos(0);
    setPhase("deciding");
    setPick(null);
    setTimedOut(false);
    setBankroll(START_CAPITAL);
    setEquity([START_CAPITAL]);
    setAnswered(0);
    setDone(false);
  }

  // ---- final screen after the last trade of a play-through ----
  if (done) {
    const opening = openingRef.current || START_CAPITAL;
    const ret = (bankroll - opening) / opening;
    const retPct = Math.round(ret * 100);
    const verdict =
      ret >= 1 ? "Tycoon! Du hast das Depot mehr als verdoppelt."
      : ret >= 0.4 ? "Starkes Händchen für Dauerbrenner."
      : ret >= 0.1 ? "Im Plus, solides Gespür."
      : ret > -0.1 ? "Plus/minus null. Der Markt bleibt tückisch."
      : ret > -0.4 ? "Im Minus. Die Strohfeuer haben dich erwischt."
      : "Depot geschrumpft. Virals sind eben unberechenbar.";
    return (
      <section className="k-card k-quiz-card k-quiz-final">
        <div className="k-card-h"><span>Handelsschluss</span></div>
        <div className="k-quiz-final-body">
          <div className="k-quiz-final-score">
            {eur.format(Math.round(bankroll))}
          </div>
          <div className={`k-quiz-final-pct ${ret >= 0 ? "k-stock-up" : "k-stock-down"}`}>
            {fmtPct(retPct, { signed: true, digits: 0 })} · aus {eur.format(Math.round(opening))} in {answered} Trades
          </div>
          <EquityCurve equity={equity} base={opening} />
          <p className="k-quiz-final-msg">{verdict}</p>
          {showResults ? (
            <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={showResults}>
              Ergebnis &amp; Bestenliste →
            </button>
          ) : (
            <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={restart}>
              Neue Handelsrunde →
            </button>
          )}
          {!showResults && (
            <p className="k-card-note k-quiz-final-note">
              Die nächste Runde zeigt frische Kurven. Lade die Ansicht neu für eine ganz neue Auswahl.
            </p>
          )}
        </div>
      </section>
    );
  }

  // A single eased progress drives BOTH the future line-draw and the y-axis
  // zoom, so they finish together instead of one racing ahead of the other.
  const histE = easeOutCubic(histProg);
  const revE = phase === "revealed" ? easeInOutCubic(revProg) : 0;

  // ---- live y-axis: zoom from the expectation scale out to the real horizon ----
  const yMax = lerp(geo.decideMax, geo.revealMax, revE);
  const Y = (views: number) => PY1 - (views / yMax) * (PY1 - PY0);

  // (x, y) screen points along the curve over indices [i0, i1], drawn only up to
  // `frac` of the index span (with a final interpolated point for a smooth grow).
  const segPoints = (i0: number, i1: number, frac: number): Array<[number, number]> => {
    const fIdx = i0 + (i1 - i0) * frac;
    const lastWhole = Math.min(i1, Math.floor(fIdx));
    const pts: Array<[number, number]> = [];
    for (let i = i0; i <= lastWhole; i++) pts.push([geo.ax[i]!, Y(round.v[i]!)]);
    if (lastWhole < i1 && frac < 1) {
      const r = fIdx - lastWhole;
      pts.push([
        lerp(geo.ax[lastWhole]!, geo.ax[lastWhole + 1]!, r),
        Y(lerp(round.v[lastWhole]!, round.v[lastWhole + 1]!, r)),
      ]);
    }
    return pts;
  };
  const toLine = (pts: Array<[number, number]>): string =>
    pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const toArea = (pts: Array<[number, number]>): string => {
    if (pts.length === 0) return "";
    const first = pts[0]!;
    const last = pts[pts.length - 1]!;
    const body = pts.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    return `M ${first[0].toFixed(1)} ${PY1} ${body} L ${last[0].toFixed(1)} ${PY1} Z`;
  };

  const di = round.decisionIdx;
  const lastIdx = round.t.length - 1;
  const histPts = segPoints(0, di, histE);
  const futPts = phase === "revealed" ? segPoints(di, lastIdx, revE) : [];
  const histLine = toLine(histPts);
  const futLine = futPts.length ? toLine(futPts) : "";
  const yExp = Y(geo.expectedTarget);
  const xDec = geo.ax[di]!;
  const yDec = Y(round.decisionViews);
  // Hold the verdict back: the future line extends in the neutral (history) colour
  // for the first half of the reveal, then resolves to green/red — so the outcome
  // lands as a beat, not a spoiler the instant you tap.
  const colorRevealed = revProg >= 0.5;
  const outcomeClass = !colorRevealed ? "pending" : beat ? "up" : "down";
  const revealedDot = phase === "revealed" && revProg > 0.92;
  // Hold the depot at its pre-trade value until the verdict resolves, so the
  // ticker doesn't give the result away before the chart does.
  const shownBankroll = phase === "revealed" && !colorRevealed ? bankroll / (1 + pnlPct) : bankroll;

  // Axis ticks. The y step is derived from the (pre-reveal) deciding scale so it
  // never flickers or leaks the horizon — the reveal's zoom just brings more of
  // the same gridlines into view as yMax grows.
  const yStep = niceStep(geo.decideMax / 3);
  const yTicks: number[] = [];
  // stop short of the top: a tick up there would print over the "Aufrufe" caption
  for (let val = yStep; val < yMax * 0.93 && yTicks.length < 8; val += yStep) yTicks.push(val);
  const xTicks = X_TICKS_H.filter((h) => h <= geo.horizonH);

  return (
    <section className={`k-card k-quiz-card k-stock${urgent ? " k-quiz-urgent" : ""}`}>
      <div className="k-card-h">
        <span>Video-Börse · Runde {pos + 1} / {windowRounds.length}</span>
        <span className="k-quiz-score">
          {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
          <span className="k-stock-depot">
            Depot <b><CountUp value={shownBankroll} format={(n) => eur.format(Math.round(n))} /></b>
          </span>
        </span>
      </div>

      <div className="k-stock-id">
        {round.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="k-stock-thumb"
            src={thumbHref(round.thumbnail)}
            alt=""
            loading="lazy"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
              if (img.src !== fallback) img.src = fallback;
            }}
          />
        ) : null}
        <div className="k-stock-id-meta">
          <div className="k-stock-id-title">{round.videoTitle ?? "Unbekanntes Video"}</div>
          <div className="k-stock-id-chan">
            {round.channelTitle ?? round.channelId}
            {round.publishedAt && (
              <span className="k-stock-id-age" suppressHydrationWarning>
                {" · "}{formatAge(round.publishedAt, now)}
              </span>
            )}
          </div>
        </div>
        <div className="k-stock-quote">
          <span className="k-stock-quote-num">{fmtViews.format(round.decisionViews)}</span>
          <span className="k-stock-quote-lbl">Aufrufe nach {round.decisionAgeH}&nbsp;Std.</span>
        </div>
      </div>

      <div className="k-stock-chart">
        <svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label="Aufruf-Kurve">
          {/* y-axis: gridlines + view-count labels */}
          {yTicks.map((val) => (
            <g key={`y${val}`}>
              <line className="k-stock-grid" x1={PX0} y1={Y(val).toFixed(1)} x2={PX1} y2={Y(val).toFixed(1)} />
              <text className="k-stock-axis-lbl" x={PX0 - 12} y={(Y(val) + 6).toFixed(1)} textAnchor="end">
                {fmtShort(val)}
              </text>
            </g>
          ))}

          {/* x-axis: gridlines + time labels */}
          {xTicks.map((h) => (
            <g key={`x${h}`}>
              <line className="k-stock-grid" x1={geo.X(h).toFixed(1)} y1={PY0} x2={geo.X(h).toFixed(1)} y2={PY1} />
              <text
                className="k-stock-axis-lbl"
                x={geo.X(h).toFixed(1)}
                y={PY1 + 30}
                textAnchor={geo.X(h) > PX1 - 40 ? "end" : "middle"}
              >
                {xTickLabel(h)}
              </text>
            </g>
          ))}

          {/* axes + origin */}
          <line className="k-stock-axis" x1={PX0} y1={PY0} x2={PX0} y2={PY1} />
          <line className="k-stock-axis" x1={PX0} y1={PY1} x2={PX1} y2={PY1} />
          <text className="k-stock-axis-lbl" x={PX0} y={PY1 + 30} textAnchor="middle">0</text>
          <text className="k-stock-axis-cap" x={PX0 - 12} y={PY0 + 4} textAnchor="end">Aufrufe</text>

          {/* market expectation — the line the bet is against (× multiple + absolute) */}
          <line className="k-stock-exp" x1={PX0} y1={yExp.toFixed(1)} x2={PX1} y2={yExp.toFixed(1)} />
          <text className="k-stock-exp-lbl" x={PX1 - 6} y={yExp - 10} textAnchor="end">
            Erwartung {fmtRate(round.expectedRemaining)}× · {fmtShort(geo.expectedTarget)}
          </text>

          {/* history (always) + future (on reveal), each with a faint area fill */}
          <path className="k-stock-area hist" d={toArea(histPts)} />
          {futLine && <path className={`k-stock-area fut ${outcomeClass}`} d={toArea(futPts)} />}
          <path className="k-stock-line hist" d={histLine} vectorEffect="non-scaling-stroke" />
          {futLine && (
            <path className={`k-stock-line fut ${outcomeClass}`} d={futLine} vectorEffect="non-scaling-stroke" />
          )}

          {/* decision marker: where you place the order */}
          <line className="k-stock-dec" x1={xDec.toFixed(1)} y1={PY0} x2={xDec.toFixed(1)} y2={PY1} />
          <circle
            className={`k-stock-dot dec${phase === "deciding" ? " pulse" : ""}`}
            cx={xDec.toFixed(1)}
            cy={yDec.toFixed(1)}
            r={9}
          />

          {/* result marker on reveal */}
          {revealedDot && (
            <>
              <circle
                className={`k-stock-dot res ${outcomeClass}`}
                cx={geo.ax[lastIdx]!.toFixed(1)}
                cy={Y(round.horizonViews).toFixed(1)}
                r={9}
              />
              <text
                className={`k-stock-res-lbl ${outcomeClass}`}
                x={geo.ax[lastIdx]! - 8}
                y={Y(round.horizonViews) - 14}
                textAnchor="end"
              >
                {fmtShort(round.horizonViews)}
              </text>
            </>
          )}

          {/* entry marker label on the time axis */}
          <text className="k-stock-axis-cap" x={xDec.toFixed(1)} y={PY1 + 46} textAnchor="middle">
            Einstieg ({round.decisionAgeH}&nbsp;Std.)
          </text>
        </svg>
      </div>

      {/* Constant-height control deck: reserving the space keeps the chart box the
          same size when the phase flips, so nothing above it jumps or rescales. */}
      <div className="k-stock-deck">
        {phase === "deciding" ? (
          <>
            <p className="k-stock-prompt">
              Nach {round.decisionAgeH}&nbsp;Std. hat das Video {fmtViews.format(round.decisionViews)} Aufrufe. Die
              Börse erwartet daraus das <b>{fmtRate(round.expectedRemaining)}</b>-fache bis Tag{" "}
              {round.horizonDays} (gestrichelt). Schlägt es die Erwartung?
            </p>
            {/* held until the history has drawn: "Nächster Trade" sat in this spot, so a
                double tap would otherwise place the next order blind */}
            <div className="k-stock-actions">
              <button
                type="button"
                className="k-quiz-btn k-stock-sell"
                onClick={() => settle("sell")}
                disabled={!balanceLoaded || histProg < 1}
              >
                <span className="k-stock-btn-main">▼ Verkaufen</span>
                <span className="k-stock-btn-sub">Strohfeuer, die Luft ist raus</span>
              </button>
              <button
                type="button"
                className="k-quiz-btn k-stock-buy"
                onClick={() => settle("buy")}
                disabled={!balanceLoaded || histProg < 1}
              >
                <span className="k-stock-btn-main">▲ Kaufen</span>
                <span className="k-stock-btn-sub">Dauerbrenner, läuft weiter</span>
              </button>
            </div>
          </>
        ) : (
          <div className="k-quiz-foot">
            {/* verdict + numbers stay neutral until the chart's colour resolves */}
            <div className={`k-quiz-verdict ${!colorRevealed ? "" : won ? "good" : timedOut ? "" : "bad"}`}>
              {!colorRevealed ? (
                <>Wird ausgewertet …</>
              ) : (
                <>
                  {timedOut ? (
                    <>Order verpasst, kein Trade. </>
                  ) : won ? (
                    <>{pick === "buy" ? "Dauerbrenner!" : "Strohfeuer abgestoßen!"} Guter Trade. </>
                  ) : (
                    <>{pick === "buy" ? "Strohfeuer, zu teuer gekauft." : "Dauerbrenner verpasst."} </>
                  )}
                  <span className="k-quiz-chan">
                    {fmtRate(realMultiple)}× statt erwartet {fmtRate(round.expectedRemaining)}× ·{" "}
                    {fmtViews.format(round.horizonViews)} Aufrufe nach {round.horizonDays} Tagen
                  </span>
                </>
              )}
            </div>
            <div className="k-stock-pnl">
              {colorRevealed && (
                <>
                  <span className={`k-stock-pnl-pct ${won ? "k-stock-up" : timedOut ? "" : "k-stock-down"}`}>
                    {fmtPct(pnlPct * 100, { signed: true, digits: 1 })}
                  </span>
                  <span className="k-stock-pnl-eur">
                    {pnlPct >= 0 ? "+" : "−"}{eur.format(Math.abs(Math.round(bankroll - bankroll / (1 + pnlPct))))}
                  </span>
                </>
              )}
            </div>
            <div className="k-quiz-actions">
              {/* not in a gated run: leaving the page mid-run drops the run and its score */}
              {!showResults && <Link href={`/kiosk/v/${round.videoId}`} className="k-card-cta">Zum Video →</Link>}
              {/* held until the reveal has played, for the same double-tap reason */}
              {isLast ? (
                <button type="button" className="k-quiz-btn" onClick={() => setDone(true)} disabled={revProg < 1}>
                  Bilanz ansehen →
                </button>
              ) : (
                <button type="button" className="k-quiz-btn" onClick={nextRound} disabled={revProg < 1}>
                  Nächster Trade →
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {celebrate && <Confetti key={`c-${start}-${pos}`} />}
    </section>
  );
}

// A short confetti burst, mounted (keyed per round) when a trade pays off. Pure
// CSS-animated pieces over the card; pointer-events:none so the buttons stay live.
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => {
        const colors = ["var(--success-color)", "var(--primary-color)", "var(--accent-color)", "#e1e1e1"];
        return {
          id: i,
          left: Math.random() * 100,
          delay: Math.random() * 0.25,
          dur: 1.5 + Math.random() * 0.9,
          drift: Math.round((Math.random() * 2 - 1) * 90),
          rot: Math.round(Math.random() * 720 - 360),
          fall: 360 + Math.round(Math.random() * 320),
          w: 6 + Math.round(Math.random() * 6),
          h: 9 + Math.round(Math.random() * 9),
          bg: colors[i % colors.length]!,
        };
      }),
    [],
  );
  return (
    <div className="k-confetti" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="k-confetti-pc"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.h,
              background: p.bg,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--drift": `${p.drift}px`,
              "--rot": `${p.rot}deg`,
              "--fall": `${p.fall}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

// Depot equity over the play-through — a small line that turns green above the
// opening capital, red below. Pure presentation, drawn on the final screen.
function EquityCurve({ equity, base: baseline }: { equity: number[]; base: number }) {
  if (equity.length < 2) return null;
  const W = 360;
  const H = 90;
  const lo = Math.min(...equity, baseline);
  const hi = Math.max(...equity, baseline);
  const span = hi - lo || 1;
  const x = (i: number) => (i / (equity.length - 1)) * W;
  const y = (val: number) => H - ((val - lo) / span) * H;
  const d = equity.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const base = y(baseline);
  const up = equity[equity.length - 1]! >= baseline;
  return (
    <svg className="k-stock-equity" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <line className="k-stock-equity-base" x1={0} y1={base.toFixed(1)} x2={W} y2={base.toFixed(1)} />
      <path className={`k-stock-equity-line ${up ? "up" : "down"}`} d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
