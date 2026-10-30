"use client";

// "Wessen Kanal?" — each round shows a single video thumbnail and four channels.
// The player taps the channel they think published the video; the answer is the
// video's own channel. It's a house-style recognition game: the framing, fonts
// and faces a creator reuses are the tell, not the title (which stays hidden until
// the reveal so it can't give the channel away). State lives entirely client-side.
// The kiosk edge-caches this page, so we can't rely on the server's per-visit draw
// being different — instead we remember which videos this device has played
// (localStorage, see quizRecency) and deal not-yet-seen rounds first, so reloads
// and "Nochmal" work through the whole pool before any video repeats.

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import type { ChannelQuizRound } from "@/lib/api";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { fmtPct } from "@/lib/fmt";

function thumbHref(storagePath: string | null): string {
  if (!storagePath) return "";
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 10; // per-round time limit

export function ChannelQuiz({
  rounds: normalRounds,
  hardRounds,
}: {
  rounds: ChannelQuizRound[];
  hardRounds: ChannelQuizRound[];
}) {
  // Difficult mode swaps the round pool to thumbnails with no face or several
  // faces, so a single recognisable creator's face can't give the channel away.
  const [difficult, setDifficult] = useState(false);
  const rounds = difficult ? hardRounds : normalRounds;
  const hardAvailable = hardRounds.length > 0;

  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const keys = useMemo(() => rounds.map((r) => r.videoId), [rounds]);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  // Working set of already-seen video ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const [pos, setPos] = useState(0); // position within the window
  const [picked, setPicked] = useState<string | null>(null); // channel id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false); // showing the end-of-play-through final screen
  const [timedOut, setTimedOut] = useState(false);
  // The clock only starts once the player has tapped a channel: a freshly loaded
  // (and edge-cached) kiosk shouldn't tick down on an empty room. Stays true for the
  // rest of the session, so every round after the first is timed.
  const [started, setStarted] = useState(false);

  // Each video appears only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  // After mount, deal videos this player hasn't seen in this game first. Difficulty
  // toggles change `keys`, which re-deals.
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    setOrder(orderUnseenFirst(keys, seenRef.current));
    setStart(0);
    setPos(0);
  }, [keys, seenInit]);

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  // The winner: the channel that actually published the video.
  const winner = useMemo(() => {
    if (!round) return null;
    return round.channels.find((c) => c.isCorrect);
  }, [round]);

  const { enabled: timerEnabled } = useQuizTimer();
  const revealed = picked != null || timedOut;
  const timerActive = timerEnabled && started && !!round && !revealed && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    setAnswered((n) => n + 1);
    markPlayed();
  });
  const urgent = timerActive && remaining <= 3;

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

  // Once a round is answered the mode is fixed: a switch would wipe the run's score.
  const modeLocked = answered > 0;

  // Flip difficulty: changing `rounds` re-runs the deal effect (resets order/pos),
  // but the score and reveal state are ours to clear so the new mode starts clean.
  function setMode(next: boolean) {
    if (next === difficult || modeLocked) return;
    if (next && !hardAvailable) return;
    setDifficult(next);
    setPicked(null);
    setTimedOut(false);
    setScore(0);
    setAnswered(0);
    setDone(false);
    setStarted(false);
  }

  // The touchscreen shows no title tooltips, so why Schwer is off is spelled out.
  const modeToggle = (
    <div className="k-quiz-mode-row">
      <div className="k-quiz-mode" role="group" aria-label="Schwierigkeit">
        <button
          type="button"
          className={`k-quiz-mode-btn${!difficult ? " active" : ""}`}
          onClick={() => setMode(false)}
          aria-pressed={!difficult}
          disabled={modeLocked}
        >
          Normal
        </button>
        <button
          type="button"
          className={`k-quiz-mode-btn${difficult ? " active" : ""}`}
          onClick={() => setMode(true)}
          aria-pressed={difficult}
          disabled={!hardAvailable || modeLocked}
        >
          Schwer
        </button>
      </div>
      {!hardAvailable && (
        <span className="k-quiz-mode-note">Für Schwer sind noch zu wenige Thumbnails analysiert.</span>
      )}
    </div>
  );

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Wessen Kanal?</span></div>
        {modeToggle}
        <p className="k-empty">
          {difficult
            ? "Im schweren Modus sind noch nicht genug Thumbnails ohne oder mit mehreren Gesichtern analysiert."
            : "Noch nicht genug Videos mit Thumbnails erfasst. Sobald der Sammler Bilder eingesammelt hat, gibt es hier etwas zu raten."}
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

  function choose(channelId: string) {
    if (revealed) return;
    setStarted(true); // first pick arms the clock for every round after this one
    setPicked(channelId);
    setAnswered((n) => n + 1);
    if (channelId === winner?.id) setScore((s) => s + 1);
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
      pct === 100 ? "Perfekt, jeden Kanal am Stil erkannt."
      : pct >= 75 ? "Sehr gut, du kennst die Handschriften."
      : pct >= 50 ? "Mehr als die Hälfte sitzt."
      : pct >= 25 ? "Die Kanäle ähneln sich mehr, als man denkt."
      : "Knifflig, die Stile gehen ineinander über.";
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
    <>
      <section className={`k-card k-quiz-card${urgent ? " k-quiz-urgent" : ""}`}>
        <div className="k-card-h">
          <span>Wessen Kanal? · Runde {pos + 1} / {windowRounds.length}</span>
          <span className="k-quiz-score">
            {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>}{" "}
            {score} / {windowRounds.length} richtig
          </span>
        </div>
        <p className="k-card-note k-quiz-intro">
          Nur am Thumbnail erkennbar: Welcher Kanal hat dieses Video veröffentlicht? Tippe auf den Namen.
          {difficult ? " Schwerer Modus: kein einzelnes Gesicht als Hinweis." : ""}
        </p>
        {modeToggle}

        {round.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="k-quiz-hero"
            src={thumbHref(round.thumbnail)}
            alt="Video thumbnail"
            loading="lazy"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
              if (img.src !== fallback) img.src = fallback;
            }}
          />
        ) : null}

        <div className="k-quiz-grid k-quiz-sponsor-grid" data-n={round.channels.length}>
          {round.channels.map((channel) => {
            const isPick = channel.id === picked;
            const isWinner = channel.isCorrect;
            const cls = [
              "k-quiz-opt",
              "k-quiz-sponsor-opt",
              revealed ? "revealed" : "",
              revealed && isWinner ? "winner" : "",
              revealed && isPick && !isWinner ? "wrong" : "",
              isPick ? "picked" : "",
            ].join(" ");
            return (
              <button
                type="button"
                key={channel.id}
                className={cls}
                onClick={() => choose(channel.id)}
                disabled={revealed}
              >
                <div className="k-quiz-opt-title">{channel.title}</div>
                {/* "Richtig!" only for a hit; after a miss the line below says "Daneben" */}
                {revealed && isWinner ? (
                  <div className="k-quiz-opt-meta">{isPick ? "Richtig!" : "Richtige Antwort"}</div>
                ) : null}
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
                  ? "Zeit abgelaufen. Das war " + winner?.title + "."
                  : "Daneben. Der Kanal war " + winner?.title + "."}
              {/* .k-quiz-chan is a line of its own, so no leading separator */}
              {round.videoTitle && <span className="k-quiz-chan">{round.videoTitle}</span>}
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
