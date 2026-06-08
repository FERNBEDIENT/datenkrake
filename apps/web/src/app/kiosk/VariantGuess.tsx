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

export function VariantGuess({ rounds }: { rounds: GuessRound[] }) {
  // A play-through is an order over the given rounds; "Nochmal" makes a new order.
  const [order, setOrder] = useState<number[]>(() => rounds.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<number | null>(null); // variant id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);

  const round = rounds[order[pos]!];

  // The winner(s): every variant tied for the most observations counts as correct.
  const maxObs = useMemo(
    () => (round ? Math.max(...round.variants.map((v) => v.observationN)) : 0),
    [round],
  );
  const total = round ? round.variants.reduce((a, v) => a + v.observationN, 0) || 1 : 1;

  if (!round) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Rate-Spiel</span></div>
        <p className="k-empty">
          Noch keine A/B-Tests mit klarem Gewinner erfasst — sobald Kanäle Titel oder
          Thumbnails gegeneinander testen, gibt es hier etwas zu raten.
        </p>
      </section>
    );
  }

  const revealed = picked != null;
  const isLast = pos >= order.length - 1;

  function choose(v: GuessVariant) {
    if (revealed) return;
    setPicked(v.id);
    setAnswered((n) => n + 1);
    if (v.observationN === maxObs) setScore((s) => s + 1);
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

  const pickedCorrect = revealed && round.variants.find((v) => v.id === picked)?.observationN === maxObs;

  return (
    <>
      <div className="k-hero">
        <h1>Welche Variante hat gewonnen?</h1>
        <p>
          Diese Videos haben ihren Titel und ihr Thumbnail gegeneinander getestet. YouTube spielt
          die Varianten unterschiedlich oft aus — tippe das Bündel an, von dem du glaubst, dass es am
          häufigsten gezeigt wurde. Aufgedeckt wird, wie oft unser Sammler jede Variante in Rotation
          erwischt hat.
        </p>
      </div>

      <section className="k-card">
        <div className="k-card-h">
          <span>Runde {pos + 1} / {order.length}</span>
          <span className="k-quiz-score">
            {score} / {answered} richtig
          </span>
        </div>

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

        {revealed && (
          <div className="k-quiz-foot">
            <div className={`k-quiz-verdict ${pickedCorrect ? "good" : "bad"}`}>
              {pickedCorrect ? "Richtig geraten." : "Daneben — YouTube sah es anders."}
              {round.channelTitle ? <span className="k-quiz-chan"> · {round.channelTitle}</span> : null}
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
            Durchgespielt: {score} von {answered} Runden richtig. Tippe „Nochmal spielen" für eine neue Reihenfolge,
            oder lade die Ansicht neu für frische Videos.
          </p>
        )}
      </section>
    </>
  );
}
