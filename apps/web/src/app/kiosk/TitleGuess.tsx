"use client";

// "Welcher Titel gehört dazu?" — each round shows a thumbnail that carries no
// text overlay (OCR found zero words, so the image can't give the answer away)
// and four titles from the same channel. The decoys were picked server-side by
// keyword overlap with the real title, so they plausibly fit the topic; the
// player has to read the image, not eliminate off-topic options. Rounds and
// option order come pre-shuffled from the API; state lives entirely client-side
// and "Nochmal" reshuffles the batch we already have, like the Varianten-Duell.

import { useState } from "react";
import Link from "next/link";
import type { TitleQuizRound } from "@/lib/api";
import { thumbHref } from "@/lib/thumbs";

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function TitleGuess({ rounds }: { rounds: TitleQuizRound[] }) {
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<number | null>(null); // option index chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);

  const round = rounds[order[pos]!];

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Welcher Titel gehört dazu?</span></div>
        <p className="k-empty">
          Noch nicht genug analysierte Thumbnails ohne Text-Overlay — der Bildanalyse-Lauf
          füllt den Vorrat nach und nach auf.
        </p>
      </section>
    );
  }

  const revealed = picked != null;
  const isLast = pos >= order.length - 1;
  const pickedCorrect = revealed && round.options[picked!]?.real === true;

  function choose(idx: number) {
    if (revealed) return;
    setPicked(idx);
    setAnswered((n) => n + 1);
    if (round!.options[idx]?.real) setScore((s) => s + 1);
  }

  function next() {
    setPicked(null);
    setPos((p) => p + 1);
  }

  function restart() {
    setOrder(shuffled(rounds.map((_, i) => i)));
    setPos(0);
    setPicked(null);
    setScore(0);
    setAnswered(0);
  }

  const year = round.publishedAt ? new Date(round.publishedAt).getFullYear() : null;

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Welcher Titel gehört dazu? · Runde {pos + 1} / {order.length}</span>
        <span className="k-quiz-score">{score} / {answered} richtig</span>
      </div>
      <p className="k-card-note">
        Dieses Thumbnail enthält keinen Text — der Titel steht also nicht im Bild. Alle vier Titel
        stammen vom selben Kanal und passen grob zum Thema. Lies das Bild und tippe den Titel an,
        der wirklich zu diesem Video gehört.
      </p>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbHref(round.thumb)}
        alt=""
        style={{
          display: "block",
          width: "100%",
          maxWidth: 720,
          margin: "0 auto",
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

      <div className="k-quiz-grid" data-n={round.options.length} style={{ marginTop: 16 }}>
        {round.options.map((o, idx) => {
          const isPick = idx === picked;
          const cls = [
            "k-quiz-opt",
            revealed ? "revealed" : "",
            revealed && o.real ? "winner" : "",
            revealed && isPick && !o.real ? "wrong" : "",
            isPick ? "picked" : "",
          ].join(" ");
          return (
            <button type="button" key={idx} className={cls} onClick={() => choose(idx)} disabled={revealed}>
              <div className="k-quiz-opt-title" style={{ margin: 0 }}>{o.title}</div>
              {revealed ? (
                o.real && <div className="k-quiz-opt-meta">Der echte Titel</div>
              ) : (
                <div className="k-quiz-opt-hint">antippen</div>
              )}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${pickedCorrect ? "good" : "bad"}`}>
            {pickedCorrect ? "Richtig kombiniert." : "Daneben."}
            <span className="k-quiz-chan">
              {" "}· {round.channelTitle ?? "Unbekannter Kanal"}{year != null ? ` · ${year}` : ""}
            </span>
          </div>
          <div className="k-quiz-actions">
            <Link href={`/kiosk/v/${round.videoId}`} className="k-card-cta">Zum Video →</Link>
            {isLast ? (
              <button type="button" className="k-quiz-btn" onClick={restart}>Nochmal spielen</button>
            ) : (
              <button type="button" className="k-quiz-btn" onClick={next}>Nächste Runde →</button>
            )}
          </div>
        </div>
      )}

      {isLast && revealed && (
        <p className="k-card-note" style={{ margin: "14px 0 0" }}>
          Durchgespielt: {score} von {answered} Runden richtig. „Nochmal spielen" mischt die gleichen
          Runden neu, ein Neuladen der Ansicht zieht frische Thumbnails.
        </p>
      )}
    </section>
  );
}
