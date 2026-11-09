"use client";

// "Top-Kommentar" guessing game: each round shows a video thumbnail and four real
// top-level comments from that video. The player taps the one they think collected
// the most likes; the reveal shows every comment's like count (and a ❤️ when the
// creator hearted it) and highlights the winner. State lives entirely client-side.
// The kiosk edge-caches this page, so we can't rely on the server's per-visit draw
// being different — instead we remember which videos this device has played
// (localStorage, see quizRecency) and deal not-yet-seen rounds first, so reloads
// and "Nochmal" work through the whole pool before any video repeats. Mirrors the
// SponsorQuiz round engine.

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { CommentQuizRound } from "@/lib/api";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { useTapGuard } from "./quizTapGuard";
import { fmtPct } from "@/lib/fmt";

const fmtLikes = new Intl.NumberFormat("de-DE");

function thumbHref(storagePath: string | null): string {
  if (!storagePath) return "";
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 15; // per-round time limit (reading four comments takes longer)

export function CommentQuiz({ rounds }: { rounds: CommentQuizRound[] }) {
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.videoId), [rounds]);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // Working set of already-seen video ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [picked, setPicked] = useState<string | null>(null); // comment id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false); // showing the end-of-play-through final screen
  const [timedOut, setTimedOut] = useState(false);
  // The clock only starts once the player has tapped a comment: a freshly loaded
  // (and edge-cached) kiosk shouldn't tick down on an empty room. Stays true for
  // the rest of the session, so every round after the first is timed.
  const [started, setStarted] = useState(false);

  // Each video appears only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. New plays go via markSeen.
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

  const winner = useMemo(() => {
    if (!round) return null;
    return round.options.find((o) => o.isCorrect) ?? null;
  }, [round]);

  const { enabled: timerEnabled } = useQuizTimer();
  const revealed = picked != null || timedOut;
  const timerActive = timerEnabled && started && !!round && !revealed && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    setAnswered((n) => n + 1);
    markPlayed();
  });
  const urgent = timerActive && remaining <= 4;
  // Comment lengths vary, so the next round's cards can sit under "Nächste Runde".
  const tapLive = useTapGuard(`${start}-${pos}`);

  // Report the play-through's tally to the gate once the final screen appears.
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
        <div className="k-card-h"><span>Welcher Kommentar hat die meisten Likes?</span></div>
        <p className="k-empty">
          Noch nicht genug Videos mit gesammelten Kommentaren. Sobald der Sammler genug Likes
          erfasst hat, gibt es hier etwas zu raten.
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

  function choose(commentId: string) {
    if (revealed || !tapLive()) return;
    setStarted(true); // first pick arms the clock for every round after this one
    setPicked(commentId);
    setAnswered((n) => n + 1);
    if (commentId === winner?.id) setScore((s) => s + 1);
    markPlayed();
  }

  function next() {
    setPicked(null);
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
      pct === 100 ? "Perfekt, du liest den Raum."
      : pct >= 75 ? "Sehr gut, du spürst, was ankommt."
      : pct >= 50 ? "Mehr als die Hälfte sitzt."
      : pct >= 25 ? "Die Menge tickt anders als gedacht."
      : "Knifflig. Likes sind unberechenbar.";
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

  const pickedCorrect = revealed && picked === winner?.id;

  return (
    <section className={`k-card k-quiz-card${urgent ? " k-quiz-urgent" : ""}`}>
      <div className="k-card-h">
        <span>Top-Kommentar · Runde {pos + 1} / {windowRounds.length}</span>
        <span className="k-quiz-score">
          {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
          {score} / {windowRounds.length} richtig
        </span>
      </div>
      <p className="k-card-note k-quiz-intro">
        Diese vier Kommentare stehen unter demselben Video. Tippe auf den, der die meisten Likes
        gesammelt hat.
      </p>

      {round.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="k-quiz-hero sm"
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
      {round.videoTitle ? <p className="k-comquiz-vtitle">{round.videoTitle}</p> : null}

      <div className="k-quiz-grid k-comquiz-grid" data-n={round.options.length}>
        {round.options.map((opt) => {
          const isPick = opt.id === picked;
          const isWinner = opt.isCorrect;
          const cls = [
            "k-quiz-opt",
            "k-comquiz-opt",
            revealed ? "revealed" : "",
            revealed && isWinner ? "winner" : "",
            revealed && isPick && !isWinner ? "wrong" : "",
            isPick ? "picked" : "",
          ].join(" ");
          return (
            <button
              type="button"
              key={opt.id}
              className={cls}
              onClick={() => choose(opt.id)}
              disabled={revealed}
            >
              <div className="k-comquiz-author">
                {opt.author ?? "–"}
                {opt.isCreator && <span className="k-comquiz-badge">Creator</span>}
              </div>
              <div className="k-comquiz-text">{opt.text}</div>
              <div className={`k-comquiz-likes ${revealed ? "shown" : ""}`}>
                {revealed ? (
                  <>
                    <span className="k-comquiz-likes-num">♥ {fmtLikes.format(opt.likes)}</span>
                    {opt.isHearted && <span className="k-comquiz-hearted">❤️ vom Creator</span>}
                    {isWinner && <span className="k-comquiz-tag">Top-Kommentar</span>}
                  </>
                ) : (
                  <span className="k-comquiz-likes-num hidden">♥ ?</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${pickedCorrect ? "good" : "bad"}`}>
            {pickedCorrect
              ? "Richtig erkannt."
              : timedOut
                ? "Zeit abgelaufen. "
                : "Daneben. "}
            {!pickedCorrect && winner && (
              <>Der Top-Kommentar hatte {fmtLikes.format(winner.likes)} Likes.</>
            )}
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
