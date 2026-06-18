"use client";

// Title/thumbnail guessing game. Each round shows the competing title+thumbnail
// bundles a video actually ran as an A/B test; the player taps the one they think
// YouTube served most. The answer is observationN — how often our anonymous poller
// caught each variant in rotation, the same number the per-video page charts as
// "Ausspielung". State lives entirely client-side; the rounds are drawn fresh by
// the server on every tab visit, and "Nochmal" reshuffles the batch we already have.

import { useMemo, useState } from "react";
import Link from "next/link";
import type { GuessRound, GuessVariant } from "@/lib/api";
import { useCountdown } from "./useCountdown";

// storage_path → browser URL under /thumbs/ (nginx serves that prefix). Mirrors the
// thumbHref helper on the video page: paths are stored Windows- or POSIX-style.
function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const ROUND_LEN = 8; // rounds per play-through
const ROUND_SECONDS = 20; // per-round time limit

export function VariantGuess({ rounds }: { rounds: GuessRound[] }) {
  // Each play-through is an 8-round window over a shuffled order of the pool. "Nochmal"
  // slides to the next window of fresh videos (no repeats) and only reshuffles once the
  // pool is exhausted, so back-to-back games don't show the same videos.
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const [order, setOrder] = useState<number[]>(() => shuffled(rounds.map((_, i) => i)));
  const [start, setStart] = useState(0); // window offset into `order`
  const [pos, setPos] = useState(0); // position within the window
  const [picked, setPicked] = useState<number | null>(null); // variant id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false); // showing the end-of-play-through final screen
  const [timedOut, setTimedOut] = useState(false); // this round ran out of time

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  // The winner(s): every variant tied for the most observations counts as correct.
  const maxObs = useMemo(
    () => (round ? Math.max(...round.variants.map((v) => v.observationN)) : 0),
    [round],
  );
  const total = round ? round.variants.reduce((a, v) => a + v.observationN, 0) || 1 : 1;

  const revealed = picked != null || timedOut;
  // Each round runs on a 20s clock; running out reveals the answer as a miss.
  const timerActive = !!round && !revealed && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    setAnswered((n) => n + 1);
  });
  const urgent = timerActive && remaining <= 3;

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Welche Variante hat gewonnen?</span></div>
        <p className="k-empty">
          Noch keine A/B-Tests mit klarem Gewinner erfasst — sobald Kanäle Titel oder
          Thumbnails gegeneinander testen, gibt es hier etwas zu raten.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;

  function choose(v: GuessVariant) {
    if (revealed) return;
    setPicked(v.id);
    setAnswered((n) => n + 1);
    if (v.observationN === maxObs) setScore((s) => s + 1);
  }

  function next() {
    setPicked(null);
    setTimedOut(false);
    setPos((p) => p + 1);
  }

  function restart() {
    // Slide to the next fresh window; only reshuffle once a full window no longer fits.
    const nextStart = start + roundLen;
    if (nextStart + roundLen <= order.length) {
      setStart(nextStart);
    } else {
      setOrder(shuffled(rounds.map((_, i) => i)));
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
      pct === 100 ? "Perfekt — jede Variante erkannt."
      : pct >= 75 ? "Starkes Gespür fürs Publikum."
      : pct >= 50 ? "Mehr als die Hälfte sitzt."
      : pct >= 25 ? "Das Publikum hat dich öfter überrascht."
      : "Knifflig — das Publikum tickt anders, als man denkt.";
    return (
      <section className="k-card k-quiz-card k-quiz-final">
        <div className="k-card-h"><span>Durchgespielt</span></div>
        <div className="k-quiz-final-body">
          <div className="k-quiz-final-score">
            {score}<span className="k-quiz-final-of"> / {answered}</span>
          </div>
          <div className="k-quiz-final-pct">{pct}% richtig geraten</div>
          <p className="k-quiz-final-msg">{verdict}</p>
          <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={restart}>
            Nochmal spielen →
          </button>
          <p className="k-card-note k-quiz-final-note">
            Die nächste Runde zeigt frische Videos. Lade die Ansicht neu für eine ganz neue Auswahl.
          </p>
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
            {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}s</span>}{" "}
            {score} / {windowRounds.length} richtig
          </span>
        </div>
        <p className="k-card-note k-quiz-intro">
          Diese Videos haben Titel und Thumbnail gegeneinander getestet — entschieden hat das Publikum mit
          Klicks und Watchtime. Tippe das Bündel an, das sich durchgesetzt hat.
        </p>

        <div className="k-quiz-grid" data-n={round.variants.length}>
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
                      {share.toFixed(0)}% Ausspielung · {v.observationN}× gesehen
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
                  ? "Zeit abgelaufen — das Publikum hat entschieden."
                  : "Daneben — das Publikum sah es anders."}
            </div>
            <div className="k-quiz-actions">
              <Link href={`/kiosk/v/${round.videoId}`} className="k-card-cta">Zum Video →</Link>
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
