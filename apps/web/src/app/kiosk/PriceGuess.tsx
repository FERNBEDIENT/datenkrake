"use client";

// "Preis-Alarm": each round names a real smart-home product (from the LLM's
// products[] extraction, filtered to the ones with an explicitly stated price) and
// the player drags a slider to guess its euro price. Closeness — measured on a log
// scale, so being off by a factor matters more than by a few euros — earns points.
// State lives entirely client-side. The kiosk edge-caches this page, so we deal
// not-yet-seen rounds first (quizRecency) and work through the pool before any
// product repeats, mirroring SponsorQuiz.

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { PriceQuizRound } from "@/lib/api";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { fmtPct, fmtNum } from "@/lib/fmt";
const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 20; // per-round time limit (a slider needs more than a tap)

// Log-scale slider: smart-home gear spans €4 (a Zigbee sensor) to a few thousand
// (a robot mower), so a linear slider would be unusable. The track maps a 0..STEPS
// integer onto that range geometrically.
const LO = 4;
const HI = 5000;
const STEPS = 1000;
const MID = Math.round(STEPS / 2); // ≈ €140, a neutral opening anchor

function thumbHref(storagePath: string | null): string {
  if (!storagePath) return "";
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

const CATEGORY_LABELS: Record<string, string> = {
  sensor: "Sensor",
  hub: "Hub / Bridge",
  light: "Licht",
  lock: "Schloss",
  vacuum: "Saugroboter",
  "voice-assistant": "Sprachassistent",
  charger: "Ladegerät",
  software: "Software",
  wearable: "Wearable",
  camera: "Kamera",
  energy: "Energie",
  network: "Netzwerk",
  robot: "Roboter",
  vehicle: "Fahrzeug",
  audio: "Audio",
  "display-tv": "Display / TV",
  other: "Gerät",
};

const eur0 = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2 });
function fmtEur(v: number): string {
  return Number.isInteger(v) ? eur0.format(v) : eur2.format(v);
}

const euroFromSlider = (sv: number) => LO * Math.pow(HI / LO, sv / STEPS);
// Fraction 0..1 of where a price sits on the log track (for reveal markers).
const frac = (e: number) => Math.min(1, Math.max(0, Math.log(e / LO) / Math.log(HI / LO)));

// Snap the raw slider value to a "shop-shelf" price so the guess reads cleanly and
// the player isn't scored on phantom precision: round coarser as the price grows.
function roundNice(e: number): number {
  if (e < 50) return Math.round(e);
  if (e < 200) return Math.round(e / 5) * 5;
  if (e < 1000) return Math.round(e / 10) * 10;
  return Math.round(e / 50) * 50;
}

type Band = { points: number; label: string; tone: "good" | "bad" };
// Score on the ratio between guess and truth (symmetric in over/under-shooting).
function scoreBand(guess: number, actual: number): Band {
  const ratio = Math.max(guess, actual) / Math.min(guess, actual);
  if (ratio <= 1.1) return { points: 100, label: "Volltreffer!", tone: "good" };
  if (ratio <= 1.25) return { points: 75, label: "Sehr nah dran", tone: "good" };
  if (ratio <= 1.5) return { points: 50, label: "Nah dran", tone: "good" };
  if (ratio <= 2) return { points: 25, label: "Daneben", tone: "bad" };
  if (ratio <= 3) return { points: 10, label: "Weit daneben", tone: "bad" };
  return { points: 0, label: "Komplett daneben", tone: "bad" };
}

// Odometer count-up for the reveal — the price rushes to its value and eases off
// (easeOutCubic), so the number lands. Mirrors the CountUp feel in ViewDuel.
function CountUp({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf = 0;
    const dur = 1000;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setDisplay(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{fmtEur(Number.isInteger(value) ? Math.round(display) : Math.round(display * 100) / 100)}</>;
}

export function PriceGuess({ rounds }: { rounds: PriceQuizRound[] }) {
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.id), [rounds]);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // Working set of already-seen product ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [sv, setSv] = useState(MID); // slider value
  const [locked, setLocked] = useState(false); // round answered (revealed)
  const [timedOut, setTimedOut] = useState(false);
  const [points, setPoints] = useState(0); // total points this play-through
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false);
  // The clock only starts once the player first touches the slider: a freshly
  // loaded (edge-cached) kiosk shouldn't tick down on an empty room.
  const [started, setStarted] = useState(false);

  // Each product appears only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  // After mount, deal products this player hasn't seen in this game first.
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    setOrder(orderUnseenFirst(keys, seenRef.current));
    setStart(0);
    setPos(0);
  }, [keys, seenInit]);

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  const { enabled: timerEnabled } = useQuizTimer();
  const timerActive = timerEnabled && started && !!round && !locked && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    lockIn(true);
  });
  const urgent = timerActive && remaining <= 4;

  // Report the points tally to the gate once the final screen appears.
  const reportComplete = useGameComplete();
  const showResults = useShowResults();
  const reportedRef = useRef(false);
  useEffect(() => {
    if (done && !reportedRef.current) {
      reportedRef.current = true;
      reportComplete({ score: points, max: answered * 100, label: `${points} / ${answered * 100} Punkte` });
    }
  }, [done, points, answered, reportComplete]);

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Preis-Alarm</span></div>
        <p className="k-empty">
          Noch nicht genug analysierte Videos mit konkreten Preis-Angaben. Sobald der LLM-Backfill
          Produkte mit Preisen erfasst hat, gibt es hier etwas zu schätzen.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;
  const guess = roundNice(euroFromSlider(sv));
  const band = locked ? scoreBand(guess, round.priceEur) : null;
  const offPct = Math.round(((guess - round.priceEur) / round.priceEur) * 100);

  function markPlayed() {
    if (round) {
      seenRef.current.add(round.id);
      markSeen([round.id]);
    }
  }

  function lockIn(fromTimeout = false) {
    if (locked) return;
    if (!fromTimeout) setStarted(true); // first guess arms the clock for the rest
    const b = scoreBand(roundNice(euroFromSlider(sv)), round!.priceEur);
    setLocked(true);
    setPoints((p) => p + b.points);
    setAnswered((n) => n + 1);
    markPlayed();
  }

  function next() {
    setLocked(false);
    setTimedOut(false);
    setSv(MID);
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
    setLocked(false);
    setTimedOut(false);
    setSv(MID);
    setPoints(0);
    setAnswered(0);
    setDone(false);
  }

  // ---- final screen after the last round of a play-through ----
  if (done) {
    const max = answered * 100;
    const pct = max ? Math.round((points / max) * 100) : 0;
    const verdict =
      pct >= 85 ? "Preis-Profi! Du kennst den Markt."
      : pct >= 65 ? "Starkes Gespür für Preise."
      : pct >= 45 ? "Solide geschätzt."
      : pct >= 25 ? "Die Preise sind tückisch."
      : "Smart-Home-Preise sind eben unberechenbar.";
    return (
      <section className="k-card k-quiz-card k-quiz-final">
        <div className="k-card-h"><span>Durchgespielt</span></div>
        <div className="k-quiz-final-body">
          <div className="k-quiz-final-score">
            {fmtNum(points)}<span className="k-quiz-final-of"> / {fmtNum(max)} Punkte</span>
          </div>
          <div className="k-quiz-final-pct">{fmtPct(pct, { digits: 0 })} Treffsicherheit</div>
          <p className="k-quiz-final-msg">{verdict}</p>
          {showResults ? (
            <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={showResults}>
              Ergebnis &amp; Bestenliste →
            </button>
          ) : (
            <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={restart}>
              Nochmal spielen →
            </button>
          )}
          {!showResults && (
            <p className="k-card-note k-quiz-final-note">
              Die nächste Runde zeigt frische Produkte. Lade die Ansicht neu für eine ganz neue Auswahl.
            </p>
          )}
        </div>
      </section>
    );
  }

  const category = CATEGORY_LABELS[round.category] ?? CATEGORY_LABELS.other;

  return (
    <section className={`k-card k-quiz-card${urgent ? " k-quiz-urgent" : ""}`}>
      <div className="k-card-h">
        <span>Was kostet das? · Runde {pos + 1} / {windowRounds.length}</span>
        <span className="k-quiz-score">
          {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
          {fmtNum(points)} Punkte
        </span>
      </div>
      <p className="k-card-note k-quiz-intro">
        Schätze den Preis dieses Produkts. Schieb den Regler und tippe auf „Preis festlegen". Je
        näher am tatsächlich genannten Preis, desto mehr Punkte.
      </p>

      <div className="k-price-product">
        {round.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="k-price-thumb"
            src={thumbHref(round.thumbnail)}
            alt={round.videoTitle ?? "Video thumbnail"}
            loading="lazy"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
              if (img.src !== fallback) img.src = fallback;
            }}
          />
        ) : null}
        <div className="k-price-meta">
          <div className="k-price-name">{round.name}</div>
          <div className="k-price-brand">{round.brand}</div>
          <div className="k-price-cat">{category}</div>
        </div>
      </div>

      {!locked ? (
        <div className="k-price-guess">
          <div className="k-price-value">{fmtEur(guess)}</div>
          <input
            className="k-price-slider"
            type="range"
            min={0}
            max={STEPS}
            step={1}
            value={sv}
            onChange={(e) => setSv(Number(e.target.value))}
            aria-label="Preis schätzen"
          />
          <div className="k-price-scale-ends">
            <span>{fmtEur(LO)}</span>
            <span>{fmtEur(HI)}</span>
          </div>
          <div className="k-quiz-actions k-price-actions">
            <button type="button" className="k-quiz-btn k-price-lock" onClick={() => lockIn(false)}>
              Preis festlegen →
            </button>
          </div>
        </div>
      ) : (
        <div className="k-price-reveal">
          {/* Log-scale track with both markers, so the gap between guess and truth
              is visible at a glance — the satisfying "how far off was I" moment. */}
          <div className="k-price-bar">
            <div className="k-price-track" />
            <div
              className="k-price-marker guess"
              style={{ left: `${frac(guess) * 100}%` }}
            >
              <span className="k-price-marker-lbl">Dein Tipp</span>
            </div>
            <div
              className="k-price-marker actual"
              style={{ left: `${frac(round.priceEur) * 100}%` }}
            >
              <span className="k-price-marker-lbl">Echt</span>
            </div>
          </div>
          <div className="k-price-actual">
            <span className="k-price-actual-num"><CountUp value={round.priceEur} /></span>
            <span className="k-price-actual-lbl">tatsächlich genannt</span>
          </div>
        </div>
      )}

      {locked && band && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${band.tone}`}>
            {/* a time-out still scores the slider where it stood */}
            {timedOut ? "Zeit abgelaufen" : band.label} · {fmtNum(band.points)} Punkte
            {/* .k-quiz-chan is a line of its own, so no leading separator */}
            <span className="k-quiz-chan">
              Dein Tipp {fmtEur(guess)}
              {offPct === 0 ? "" : offPct > 0 ? ` (${fmtPct(offPct, { digits: 0 })} zu hoch)` : ` (${fmtPct(-offPct, { digits: 0 })} zu niedrig)`}
            </span>
          </div>
          <div className="k-quiz-actions">
            {/* not in a gated run: leaving the page mid-run drops the run and its score */}
            {!showResults && <Link href={`/kiosk/v/${round.videoId}`} className="k-card-cta">Zum Video →</Link>}
            {isLast ? (
              <button type="button" className="k-quiz-btn" onClick={() => setDone(true)}>Ergebnis ansehen →</button>
            ) : (
              <button type="button" className="k-quiz-btn" onClick={next}>Nächste Runde →</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
