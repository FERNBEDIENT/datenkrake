"use client";

// Sponsor guessing game: Each round shows a video thumbnail and four sponsor brands.
// The player taps the sponsor that was mentioned in that video.
// The answer is the first sponsor that appears in the video's ad segments.
// State lives entirely client-side; rounds are dealt fresh on every tab visit,
// and "Nochmal" reshuffles without repeats until the pool is exhausted.

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import type { SponsorQuizRound } from "@/lib/api";
import { useCountdown } from "./useCountdown";

function thumbHref(storagePath: string | null): string {
  if (!storagePath) return "";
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
const ROUND_SECONDS = 10; // per-round time limit

export function SponsorQuiz({ rounds }: { rounds: SponsorQuizRound[] }) {
  const roundLen = Math.min(ROUND_LEN, rounds.length || ROUND_LEN);
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [start, setStart] = useState(0); // window offset into `order`
  const [pos, setPos] = useState(0); // position within the window
  const [picked, setPicked] = useState<string | null>(null); // sponsor name chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [done, setDone] = useState(false); // showing the end-of-play-through final screen
  const [timedOut, setTimedOut] = useState(false);

  // Shuffle only on client side after mount to avoid hydration mismatch
  useEffect(() => {
    setOrder(shuffled(rounds.map((_, i) => i)));
  }, [rounds]);

  const windowRounds = order.slice(start, start + roundLen);
  const round = rounds[windowRounds[pos]!];

  // The winner: the correct sponsor (marked as isCorrect).
  const winner = useMemo(() => {
    if (!round) return null;
    return round.sponsors.find((s) => s.isCorrect);
  }, [round]);

  const revealed = picked != null || timedOut;
  const timerActive = !!round && !revealed && !done;
  const remaining = useCountdown(ROUND_SECONDS, `${start}-${pos}`, timerActive, () => {
    setTimedOut(true);
    setAnswered((n) => n + 1);
  });
  const urgent = timerActive && remaining <= 3;

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Wer sponsert das Video?</span></div>
        <p className="k-empty">
          Noch nicht genug analysierte Videos mit Sponsor-Daten — der LLM-Backfill füllt den Vorrat nach und nach auf.
        </p>
      </section>
    );
  }

  const isLast = pos >= windowRounds.length - 1;

  function choose(sponsorName: string) {
    if (revealed) return;
    setPicked(sponsorName);
    setAnswered((n) => n + 1);
    if (sponsorName === winner?.name) setScore((s) => s + 1);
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
      pct === 100 ? "Perfekt — jeden Sponsor erkannt."
      : pct >= 75 ? "Sehr gut — du siehst die Anzeigen genau."
      : pct >= 50 ? "Mehr als die Hälfte sitzt."
      : pct >= 25 ? "Die Sponsoren verstecken sich gut."
      : "Knifflig — der Fokus lag woanders.";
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

  const pickedCorrect = revealed && picked === winner?.name;

  return (
    <>
      <section className={`k-card k-quiz-card${urgent ? " k-quiz-urgent" : ""}`}>
        <div className="k-card-h">
          <span>Wer sponsert das Video? · Runde {pos + 1} / {windowRounds.length}</span>
          <span className="k-quiz-score">
            {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}s</span>}{" "}
            {score} / {windowRounds.length} richtig
          </span>
        </div>
        <p className="k-card-note k-quiz-intro">
          Dieses Video enthält Sponsor-Reads oder -Anzeigen. Tippe auf den Namen des Sponsors, der in diesem Video vorkommt.
        </p>

        {round.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbHref(round.thumbnail)}
            alt={round.videoTitle ?? "Video thumbnail"}
            loading="lazy"
            style={{
              display: "block",
              width: "100%",
              maxWidth: 480,
              margin: "0 auto 16px",
              aspectRatio: "16 / 9",
              objectFit: "cover",
              borderRadius: 8,
            }}
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const fallback = `https://i.ytimg.com/vi/${round.videoId}/hqdefault.jpg`;
              if (img.src !== fallback) img.src = fallback;
            }}
          />
        ) : null}

        <div className="k-quiz-grid k-quiz-sponsor-grid" data-n={4}>
          {round.sponsors.map((sponsor) => {
            const isPick = sponsor.name === picked;
            const isWinner = sponsor.isCorrect;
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
                key={sponsor.name}
                className={cls}
                onClick={() => choose(sponsor.name)}
                disabled={revealed}
              >
                <div className="k-quiz-opt-title">{sponsor.name}</div>
                {revealed && isWinner ? (
                  <div className="k-quiz-opt-meta">Richtig!</div>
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
                  ? "Zeit abgelaufen — das war " + winner?.name + "."
                  : "Daneben — der Sponsor war " + winner?.name + "."}
              {round.videoTitle && <span className="k-quiz-chan"> · {round.videoTitle}</span>}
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
