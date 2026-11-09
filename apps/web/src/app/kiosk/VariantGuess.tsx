"use client";

// Title/thumbnail guessing game. Each round shows the competing title+thumbnail
// bundles a video actually ran as an A/B test; the player taps the one they think
// YouTube served most. The answer is observationN — how often our anonymous poller
// caught each variant in rotation, the same number the per-video page charts as
// "Ausspielung". State lives entirely client-side. The kiosk edge-caches this page,
// so rather than trust the server's per-visit draw to differ, we remember which
// videos this device has played (localStorage, see quizRecency) and deal not-yet-
// seen rounds first, so reloads and "Nochmal" cycle the whole pool before repeating.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { GuessRound, GuessVariant } from "@/lib/api";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { useTapGuard } from "./quizTapGuard";
import { fmtNum, fmtPct } from "@/lib/fmt";

// storage_path → browser URL under /thumbs/ (nginx serves that prefix). Mirrors the
// thumbHref helper on the video page: paths are stored Windows- or POSIX-style.
function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 20; // per-round time limit

export function VariantGuess({ rounds }: { rounds: GuessRound[] }) {
  // Each play-through is an 8-round window over an order of the pool. "Nochmal"
  // slides to the next window of fresh videos (no repeats) and only re-deals once the
  // window no longer fits. The deal floats videos not played in earlier visits to the
  // front (see quizRecency), so back-to-back games and edge-cached reloads work
  // through the whole pool before any video recurs.
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.videoId), [rounds]);
  // Identity order on first render; the real fresh-first deal happens after mount so
  // the client-only shuffle can't trip hydration.
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // The player's working set of already-seen video ids for this game (seeded from
  // the DB via the gate, so it spans every kiosk device).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [picked, setPicked] = useState<number | null>(null); // variant id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false); // showing the end-of-play-through final screen
  const [timedOut, setTimedOut] = useState(false); // this round ran out of time
  // The clock only starts once the player has tapped a variant: a freshly loaded
  // (and edge-cached) kiosk shouldn't tick down on an empty room. Stays true for the
  // rest of the session, so every round after the first is timed.
  const [started, setStarted] = useState(false);

  // Each video appears only once per game for a given badge; the same video can
  // still appear in other games. The seen-set comes from the DB via the gate, so it
  // follows the player across kiosk devices; new plays are persisted via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  // After mount, deal videos this player hasn't seen in this game first.
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    setOrder(orderUnseenFirst(keys, seenRef.current));
    setStart(0);
    setPos(0);
  }, [keys, seenInit]);

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  // The winner(s): every variant tied for the most observations counts as correct.
  const maxObs = useMemo(
    () => (round ? Math.max(...round.variants.map((v) => v.observationN)) : 0),
    [round],
  );
  const total = round ? round.variants.reduce((a, v) => a + v.observationN, 0) || 1 : 1;

  const { enabled: timerEnabled } = useQuizTimer();
  const revealed = picked != null || timedOut;
  // Each round runs on a 20s clock; running out reveals the answer as a miss. The
  // toolbar switch can turn the clock off entirely.
  const timerActive = timerEnabled && started && !!round && !revealed && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    setAnswered((n) => n + 1);
    markPlayed();
  });
  const urgent = timerActive && remaining <= 3;
  // A 3-variant round puts a card where the 2-variant round had "Nächste Runde".
  const tapLive = useTapGuard(`${start}-${pos}`);

  // Report the play-through's result to the surrounding gate exactly once, when the
  // final screen appears, so the score is recorded under the scanned badge.
  const reportComplete = useGameComplete();
  const showResults = useShowResults();
  const reportedRef = useRef(false);
  useEffect(() => {
    if (done && !reportedRef.current) {
      reportedRef.current = true;
      reportComplete({ score, max: answered, label: `${score} / ${answered} richtig` });
    }
  }, [done, score, answered, reportComplete]);

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Welche Variante hat gewonnen?</span></div>
        <p className="k-empty">
          Noch keine A/B-Tests mit klarem Gewinner erfasst. Sobald Kanäle Titel oder
          Thumbnails gegeneinander testen, gibt es hier etwas zu raten.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;

  // Mark the current round's video as played so later deals deprioritise it.
  function markPlayed() {
    if (round) {
      seenRef.current.add(round.videoId);
      markSeen([round.videoId]);
    }
  }

  function choose(v: GuessVariant) {
    if (revealed || !tapLive()) return;
    setStarted(true); // first pick arms the clock for every round after this one
    setPicked(v.id);
    setAnswered((n) => n + 1);
    if (v.observationN === maxObs) setScore((s) => s + 1);
    markPlayed();
  }

  function next() {
    setPicked(null);
    setTimedOut(false);
    setPos((p) => p + 1);
  }

  function restart() {
    // Slide to the next fresh window; once a full window no longer fits, re-deal —
    // the deal floats videos this device hasn't played yet to the front.
    const nextStart = start + roundLen;
    if (nextStart + roundLen <= order.length) {
      setStart(nextStart);
    } else {
      setOrder(orderUnseenFirst(keys, seenRef.current));
      setStart(0);
    }
    setPos(0);
    setPicked(null);
    setTimedOut(false);
    setScore(0);
    setAnswered(0);
    setDone(false);
  }

  // ---- final screen after the last round of a play-through ----
  if (done) {
    const pct = answered ? Math.round((score / answered) * 100) : 0;
    const verdict =
      pct === 100 ? "Perfekt, jede Variante erkannt."
      : pct >= 75 ? "Starkes Gespür fürs Publikum."
      : pct >= 50 ? "Mehr als die Hälfte sitzt."
      : pct >= 25 ? "Das Publikum hat dich öfter überrascht."
      : "Knifflig. Das Publikum tickt anders, als man denkt.";
    return (
      <section className="k-card k-quiz-card k-quiz-final">
        <div className="k-card-h"><span>Durchgespielt</span></div>
        <div className="k-quiz-final-body">
          <div className="k-quiz-final-score">
            {score}<span className="k-quiz-final-of"> / {answered}</span>
          </div>
          <div className="k-quiz-final-pct">{fmtPct(pct, { digits: 0 })} richtig geraten</div>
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
              Die nächste Runde zeigt frische Videos. Lade die Ansicht neu für eine ganz neue Auswahl.
            </p>
          )}
        </div>
      </section>
    );
  }

  const pickedCorrect = revealed && round.variants.find((v) => v.id === picked)?.observationN === maxObs;

  return (
    <>
      <section className={`k-card k-quiz-card${urgent ? " k-quiz-urgent" : ""}`}>
        <div className="k-card-h">
          <span>Welche Variante hat gewonnen? · Runde {pos + 1} / {windowRounds.length}</span>
          <span className="k-quiz-score">
            {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
            {score} / {windowRounds.length} richtig
          </span>
        </div>
        <p className="k-card-note k-quiz-intro">
          Diese Videos haben Titel und Thumbnail gegeneinander getestet. Entschieden hat das Publikum mit
          Klicks und Watchtime. Tippe das Bündel an, das sich durchgesetzt hat.
        </p>

        {/* --rows lets the portrait layout size the thumbnails so every row fits */}
        <div
          className="k-quiz-grid k-var-grid"
          data-n={round.variants.length}
          style={{ "--rows": Math.ceil(round.variants.length / 2) } as React.CSSProperties}
        >
          {round.variants.map((v) => {
            const share = (v.observationN / total) * 100;
            const isWinner = v.observationN === maxObs;
            const isPick = v.id === picked;
            const cls = [
              "k-quiz-opt",
              revealed ? "revealed" : "",
              revealed && isWinner ? "winner" : "",
              revealed && isPick && !isWinner ? "wrong" : "",
              isPick ? "picked" : "",
            ].join(" ");
            return (
              <button
                type="button"
                key={v.id}
                className={cls}
                onClick={() => choose(v)}
                disabled={revealed}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbHref(v.thumb)}
                  alt=""
                  onError={(e) => {
                    const img = e.currentTarget as HTMLImageElement;
                    const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
                    if (img.src !== fallback) img.src = fallback;
                  }}
                />
                <div className="k-quiz-opt-title">{v.title}</div>
                {revealed ? (
                  <div className="k-quiz-result">
                    <div className="k-bar-track"><span className="k-bar-fill" style={{ width: `${share}%` }} /></div>
                    <div className="k-quiz-opt-meta">
                      {fmtPct(share)} Ausspielung · {fmtNum(v.observationN)}× gesehen
                      {isWinner ? " · Sieger" : ""}
                    </div>
                  </div>
                ) : (
                  <div className="k-quiz-opt-hint">{v.customSlot != null ? `Slot ${v.customSlot}` : "Variante"}</div>
                )}
              </button>
            );
          })}
        </div>

        {round.channelTitle ? (
          <div className="k-quiz-chan">
            {round.channelAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="k-quiz-chan-avatar" src={thumbHref(round.channelAvatar)} alt="" loading="lazy" />
            ) : null}
            <span>{round.channelTitle}</span>
          </div>
        ) : null}

        {revealed && (
          <div className="k-quiz-foot">
            <div className={`k-quiz-verdict ${pickedCorrect ? "good" : "bad"}`}>
              {pickedCorrect
                ? "Richtig geraten."
                : timedOut
                  ? "Zeit abgelaufen. Das Publikum hat entschieden."
                  : "Daneben. Das Publikum sah es anders."}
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
    </>
  );
}
