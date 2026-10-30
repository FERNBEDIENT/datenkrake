"use client";

// "Hype-Friedhof" — Gibt's das schon? Each round names a real smart-home product
// (from the LLM's products[] extraction) and the player taps where in its
// lifecycle the video placed it: Gerücht → Konzept → Angekündigt → Im Handel →
// Eingestellt. Because the five stages form an ordered line, scoring is by
// distance — being one stage off still pays, like Preis-Alarm's near-miss bands.
//
// The reveal is the show: the five stages light up, a token glides along the
// lifeline from the player's pick to the truth (so "how far off" reads at a
// glance), the awarded points count up, and a Volltreffer rains confetti — the
// same beats as the Video-Börse. State lives entirely client-side; the kiosk
// edge-caches this page, so we deal not-yet-seen rounds first (quizRecency) and
// work through the pool before any product repeats.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { StatusKey, StatusQuizRound } from "@/lib/api";
import { thumbHref } from "@/lib/thumbs";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { useTapGuard } from "./quizTapGuard";
import { fmtPct, fmtNum } from "@/lib/fmt";
const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 16; // a five-way call with a product to read needs a beat

// The lifecycle, ordered birth → grave. Index distance between pick and truth is
// what's scored, so the order here defines the game. Mirrors STATUS_ORDER in the API.
const STAGES: { key: StatusKey; label: string; sub: string }[] = [
  { key: "rumor", label: "Gerücht", sub: "nur Leaks" },
  { key: "concept", label: "Konzept", sub: "Studie · Prototyp" },
  { key: "announced", label: "Angekündigt", sub: "noch nicht da" },
  { key: "available", label: "Im Handel", sub: "kann man kaufen" },
  { key: "discontinued", label: "Eingestellt", sub: "gibt's nicht mehr" },
];
const idxOf = (k: StatusKey) => STAGES.findIndex((s) => s.key === k);
// Horizontal centre of stage i as a track fraction (0..1): the tiles are equal
// flex columns, so stage i sits at (i + 0.5) / 5.
const centerOf = (i: number) => ((i + 0.5) / STAGES.length) * 100;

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

const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Band = { points: number; label: string; tone: "good" | "bad" };
// Distance 0 = exact, 1 = one stage off, etc. A near miss still pays because the
// stages are a spectrum, not four independent options.
function scoreBand(dist: number): Band {
  if (dist === 0) return { points: 100, label: "Volltreffer!", tone: "good" };
  if (dist === 1) return { points: 40, label: "Knapp daneben", tone: "good" };
  if (dist === 2) return { points: 15, label: "Daneben", tone: "bad" };
  return { points: 0, label: "Weit daneben", tone: "bad" };
}

// Relative upload age. `now` is null during SSR and the first client render (can't
// read the clock without a hydration mismatch), so fall back to the publish year.
function formatAge(iso: string | null, now: number | null): string {
  if (!iso) return "";
  if (now === null) return `aus ${new Date(iso).getFullYear()}`;
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
  if (days < 1) return "heute";
  if (days < 14) return `vor ${days} ${days === 1 ? "Tag" : "Tagen"}`;
  if (days < 60) return `vor ${Math.round(days / 7)} Wochen`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `vor ${months} Monaten`;
  return `vor ${Math.floor(days / 365.25)} Jahren`;
}

// rAF tween 0→1 that restarts when `runKey` changes; `run` gates it so the reveal
// only animates once entered. Reset synchronously on key/run change (adjust-state-
// during-render) so the first frame of a new round is 0, never a stale 1. Same
// hook the Video-Börse uses to drive its curve-draw.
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

// Odometer for the awarded points — rushes up and eases off (easeOutCubic).
function CountUp({ value }: { value: number }) {
  const [disp, setDisp] = useState(0);
  useEffect(() => {
    let raf = 0;
    const dur = 700;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setDisp(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setDisp(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{fmtNum(Math.round(disp))}</>;
}

export function StatusQuiz({ rounds }: { rounds: StatusQuizRound[] }) {
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.id), [rounds]);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // Working set of already-seen product ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [pick, setPick] = useState<StatusKey | null>(null);
  const [locked, setLocked] = useState(false); // round answered (revealed)
  const [timedOut, setTimedOut] = useState(false);
  const [points, setPoints] = useState(0); // total points this play-through
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false); // first pick arms the clock
  const [now, setNow] = useState<number | null>(null); // wall clock, read after mount

  // Each product appears only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  // After mount, deal products this player hasn't seen in this game first.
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
  const timerActive = timerEnabled && started && !!round && !locked && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    lockIn(null);
  });
  const urgent = timerActive && remaining <= 4;
  // the second tap of a double tap on the guest button or "Nächste Runde" lands here
  const tapLive = useTapGuard(`${start}-${pos}`);

  // Token glide along the lifeline on reveal (pick → truth).
  const revProg = useProgress(`rev-${start}-${pos}-${locked}`, locked, 760);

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
        <div className="k-card-h"><span>Hype-Friedhof</span></div>
        <p className="k-empty">
          Noch nicht genug analysierte Videos mit Produkt-Status. Sobald der LLM-Backfill Produkte
          mit Lebenszyklus-Angaben (Gerücht, Konzept, Im Handel …) erfasst hat, öffnet der Friedhof.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;
  const truthIdx = idxOf(round.status);
  const pickIdx = pick ? idxOf(pick) : -1;
  const dist = pick ? Math.abs(pickIdx - truthIdx) : 99;
  const band = locked ? scoreBand(pick ? dist : 99) : null;
  const truthStage = STAGES[truthIdx]!;

  function markPlayed() {
    if (round) {
      seenRef.current.add(round.id);
      markSeen([round.id]);
    }
  }

  function lockIn(choice: StatusKey | null) {
    if (locked) return;
    if (choice !== null) setStarted(true); // first real pick arms the clock
    setPick(choice);
    const b = scoreBand(choice ? Math.abs(idxOf(choice) - truthIdx) : 99);
    setLocked(true);
    setPoints((p) => p + b.points);
    setAnswered((n) => n + 1);
    markPlayed();
  }

  function next() {
    setLocked(false);
    setTimedOut(false);
    setPick(null);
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
    setPick(null);
    setPoints(0);
    setAnswered(0);
    setDone(false);
  }

  // ---- final screen after the last round of a play-through ----
  if (done) {
    const max = answered * 100;
    const pct = max ? Math.round((points / max) * 100) : 0;
    const verdict =
      pct >= 85 ? "Friedhofswärter! Du kennst jeden Hype und jede Leiche."
      : pct >= 65 ? "Gutes Gespür für echte Produkte und Vaporware."
      : pct >= 45 ? "Solide, die meisten Stadien erkannt."
      : pct >= 25 ? "Hype und Realität verschwimmen."
      : "Der Friedhof hat dich überrascht.";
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

  // Token position + the traversed gap, eased. At distance 0 the token simply
  // rests on the truth and pulses (no gap to draw).
  const e = easeInOutCubic(revProg);
  const startC = centerOf(pickIdx >= 0 ? pickIdx : truthIdx);
  const endC = centerOf(truthIdx);
  const tokenC = lerp(startC, endC, e);
  const gapLo = Math.min(startC, tokenC);
  const gapHi = Math.max(startC, tokenC);
  const hasGap = locked && pick !== null && dist > 0;

  return (
    <section className={`k-card k-quiz-card k-grave${urgent ? " k-quiz-urgent" : ""}`}>
      <div className="k-card-h">
        <span>Hype-Friedhof · Runde {pos + 1} / {windowRounds.length}</span>
        <span className="k-quiz-score">
          {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
          {fmtNum(points)} Punkte
        </span>
      </div>
      <p className="k-card-note k-quiz-intro">
        Gibt's das schon? Ordne das Produkt seinem Stadium zu, von bloßem Gerücht bis längst
        eingestellt. Je näher am Stand im Video, desto mehr Punkte.
      </p>

      <div className="k-price-product">
        {round.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="k-price-thumb"
            src={thumbHref(round.thumbnail)}
            alt=""
            loading="lazy"
            onError={(ev) => {
              const img = ev.currentTarget as HTMLImageElement;
              const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
              if (img.src !== fallback) img.src = fallback;
            }}
          />
        ) : null}
        <div className="k-price-meta">
          <div className="k-price-name">{round.name}</div>
          <div className="k-price-brand">{round.brand}</div>
          <div className="k-grave-tags">
            <span className="k-price-cat">{category}</span>
            {round.publishedAt && (
              <span className="k-grave-age" suppressHydrationWarning>
                {round.channelTitle ? `${round.channelTitle} · ` : ""}{formatAge(round.publishedAt, now)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* the lifeline: five stages on one track. Keyed per round so the entrance
          (baseline draw + staggered tile rise) replays for each new product but
          NOT when the same round flips to revealed. */}
      <div className="k-grave-line" key={`${start}-${pos}`}>
        <div className="k-grave-baseline" />
        {hasGap && (
          <div
            className="k-grave-gap"
            style={{ left: `${gapLo}%`, width: `${gapHi - gapLo}%` }}
          />
        )}
        {locked && (
          <div className={`k-grave-token${dist === 0 ? " hit" : ""}`} style={{ left: `${tokenC}%` }} />
        )}
        {STAGES.map((s, i) => {
          const isTruth = locked && i === truthIdx;
          const isPick = locked && i === pickIdx;
          const cls =
            "k-grave-stage" +
            (isTruth ? " truth" : "") +
            (isPick && !isTruth ? " wrong" : "") +
            (locked && !isTruth && !isPick ? " dim" : "");
          return (
            <button
              key={s.key}
              type="button"
              className={cls}
              style={{ animationDelay: `${i * 55}ms` }}
              onClick={() => tapLive() && lockIn(s.key)}
              disabled={locked}
            >
              <span className="k-grave-dot" />
              <span className="k-grave-label">{s.label}</span>
              <span className="k-grave-sub">{s.sub}</span>
              {isTruth && <span className="k-grave-badge truth">Echt</span>}
              {isPick && !isTruth && <span className="k-grave-badge pick">Dein Tipp</span>}
            </button>
          );
        })}
      </div>

      {locked && band && (
        <>
          <div className="k-grave-evidence">
            <span className="k-grave-evidence-lbl">
              Tatsächlich: <b>{truthStage.label}</b>
            </span>
            {round.context ? (
              <p className="k-grave-evidence-text">„{round.context}"</p>
            ) : (
              <p className="k-grave-evidence-text k-grave-evidence-empty">
                Vom Video so eingeordnet, ohne weitere Begründung in der Analyse.
              </p>
            )}
          </div>
          <div className="k-quiz-foot">
            <div className={`k-quiz-verdict ${band.tone}`}>
              {timedOut ? "Zeit abgelaufen · " : `${band.label} · `}
              <span className="k-grave-pts">+<CountUp value={band.points} /> Punkte</span>
              <span className="k-quiz-chan">
                {pick === null
                  ? `Es war: ${truthStage.label}`
                  : dist === 0
                    ? "genau richtig eingeordnet"
                    : `${dist} ${dist === 1 ? "Stadium" : "Stadien"} daneben`}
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
        </>
      )}

      {/* own key prefix: a sibling sharing the lifeline's key leaves stale lifelines behind */}
      {locked && pick !== null && dist === 0 && <Confetti key={`c-${start}-${pos}`} />}
    </section>
  );
}

// A short confetti burst on a Volltreffer — CSS-animated pieces over the card;
// pointer-events:none so the buttons stay live. Mirrors the Video-Börse burst.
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
