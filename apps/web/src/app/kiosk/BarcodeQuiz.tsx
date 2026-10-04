"use client";

// Barcode guessing game. A setup screen first lets the player pick which channels
// the quiz should ask about (avatar + name toggles, none selected initially). Each round
// then shows one selected channel's thumbnail barcode (one stripe per video,
// oldest → newest, coloured by the dominant thumbnail colour) and four channel
// names; the player taps the channel they think it belongs to. Decoy answers are
// drawn from ALL playable channels, so a small selection stays guessable.
// All randomness flows through a seeded PRNG so the server render and client
// hydration agree — the seed only changes in click handlers (client-only).

import { useMemo, useState } from "react";
import Link from "next/link";
import type { BarcodeQuizChannel } from "@/lib/api";
import { thumbHref } from "@/lib/thumbs";
import { fmtNum } from "@/lib/fmt";

const OPTIONS_PER_ROUND = 4;
const MIN_COLORED = 24;

// mdiCheck
const ICON_CHECK = "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z";

// mulberry32: tiny deterministic PRNG, good enough for shuffling quiz rounds.
function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledBy<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function Barcode({ colors }: { colors: (string | null)[] }) {
  const W = 1000;
  const H = 90;
  const slot = W / colors.length;
  return (
    <svg
      className="k-chart"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: "100%", height: H, display: "block" }}
      aria-hidden="true"
    >
      {colors.map((c, i) => (
        <rect key={i} x={i * slot} y={0} width={slot + 0.5} height={H} fill={c ?? "var(--line)"} />
      ))}
    </svg>
  );
}

function Avatar({ path }: { path: string | null }) {
  if (!path) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="k-quiz-opt-avatar" src={thumbHref(path)} alt="" loading="lazy" />;
}

export function BarcodeQuiz({ channels }: { channels: BarcodeQuizChannel[] }) {
  const playable = useMemo(
    () => channels.filter((c) => c.title && c.colored >= MIN_COLORED && c.colors.length >= MIN_COLORED),
    [channels],
  );

  const [phase, setPhase] = useState<"setup" | "play">("setup");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [seed, setSeed] = useState(1);
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<string | null>(null); // channel id chosen this round
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);

  // One play-through = every SELECTED channel once, in seeded order.
  const order = useMemo(
    () => shuffledBy(playable.filter((c) => selected.has(c.id)), mulberry32(seed)),
    [playable, selected, seed],
  );
  const round = order[pos];

  // Decoys come from all playable channels (not just the selection), so the
  // options stay non-trivial even when only a few channels are picked; the
  // per-round sub-seed keeps the four options stable across re-renders.
  const options = useMemo(() => {
    if (!round) return [];
    const rnd = mulberry32(seed * 7919 + pos * 31 + 17);
    const decoys = shuffledBy(playable.filter((c) => c.id !== round.id), rnd).slice(0, OPTIONS_PER_ROUND - 1);
    return shuffledBy([round, ...decoys], rnd);
  }, [round, playable, seed, pos]);

  if (playable.length < OPTIONS_PER_ROUND) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Welcher Kanal ist das?</span></div>
        <p className="k-empty">
          Noch nicht genug analysierte Thumbnails für das Barcode-Quiz — der Bildanalyse-Lauf füllt die
          Farben nach und nach auf.
        </p>
      </section>
    );
  }

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function start() {
    if (selected.size === 0) return;
    setSeed(Math.floor(Math.random() * 2 ** 31) || 1);
    setPos(0);
    setPicked(null);
    setScore(0);
    setAnswered(0);
    setPhase("play");
  }

  if (phase === "setup") {
    const allOn = selected.size === playable.length;
    return (
      <section className="k-card">
        <div className="k-card-h">
          <span>Welcher Kanal ist das?</span>
          <span className="k-quiz-score">{selected.size} / {playable.length} ausgewählt</span>
        </div>
        <p className="k-card-note">
          Jeder Kanal hat eine Farbsignatur: sein Barcode zeigt alle Videos chronologisch, eingefärbt nach der
          dominanten Thumbnail-Farbe. Wähle, welche Kanäle abgefragt werden — die falschen Antwortmöglichkeiten
          kommen weiterhin aus allen Kanälen.
        </p>

        <div className="k-quiz-select-grid">
          {playable.map((c) => {
            const on = selected.has(c.id);
            return (
              <button
                type="button"
                key={c.id}
                className={`k-quiz-sel ${on ? "on" : ""}`}
                onClick={() => toggle(c.id)}
                aria-pressed={on}
              >
                <Avatar path={c.avatarPath} />
                <span className="k-quiz-sel-name">
                  {c.title}
                  <span className="k-quiz-sel-meta">{fmtNum(c.videos)} Videos</span>
                </span>
                <span className="k-quiz-sel-check" aria-hidden="true">
                  {on && (
                    <svg viewBox="0 0 24 24"><path fill="currentColor" d={ICON_CHECK} /></svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="k-quiz-foot">
          <button
            type="button"
            className="k-quiz-ghost"
            onClick={() => setSelected(allOn ? new Set() : new Set(playable.map((c) => c.id)))}
          >
            {allOn ? "Keine auswählen" : "Alle auswählen"}
          </button>
          <button type="button" className="k-quiz-btn" onClick={start} disabled={selected.size === 0}>
            Quiz starten · {selected.size} Kanal{selected.size === 1 ? "" : "e"}
          </button>
        </div>
      </section>
    );
  }

  const revealed = picked != null;
  const isLast = pos >= order.length - 1;
  const pickedCorrect = revealed && picked === round!.id;

  function choose(id: string) {
    if (revealed) return;
    setPicked(id);
    setAnswered((n) => n + 1);
    if (id === round!.id) setScore((s) => s + 1);
  }

  function next() {
    setPicked(null);
    setPos((p) => p + 1);
  }

  function restart() {
    setSeed(Math.floor(Math.random() * 2 ** 31) || 1);
    setPos(0);
    setPicked(null);
    setScore(0);
    setAnswered(0);
  }

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Welcher Kanal ist das? · Runde {pos + 1} / {order.length}</span>
        <span className="k-quiz-score">{score} / {answered} richtig</span>
      </div>
      <p className="k-card-note">
        Jeder Streifen ist ein Video — chronologisch von links nach rechts, eingefärbt nach der dominanten
        Farbe seines Thumbnails. Graue Streifen sind noch nicht analysiert. Erkennst du den Kanal an seiner
        Farbsignatur?
      </p>

      <Barcode colors={round!.colors} />

      <div className="k-quiz-grid" data-n={options.length} style={{ marginTop: 16 }}>
        {options.map((c) => {
          const isWinner = c.id === round!.id;
          const isPick = c.id === picked;
          const cls = [
            "k-quiz-opt",
            revealed ? "revealed" : "",
            revealed && isWinner ? "winner" : "",
            revealed && isPick && !isWinner ? "wrong" : "",
            isPick ? "picked" : "",
          ].join(" ");
          return (
            <button type="button" key={c.id} className={cls} onClick={() => choose(c.id)} disabled={revealed}>
              <div className="k-quiz-opt-chan">
                <Avatar path={c.avatarPath} />
                <div className="k-quiz-opt-title" style={{ margin: 0 }}>{c.title}</div>
              </div>
              {revealed && isWinner ? (
                <div className="k-quiz-opt-meta">
                  {fmtNum(c.videos)} Videos
                  {c.firstYear != null && c.lastYear != null
                    ? c.firstYear === c.lastYear
                      ? ` · ${c.firstYear}`
                      : ` · ${c.firstYear}–${c.lastYear}`
                    : ""}
                </div>
              ) : (
                <div className="k-quiz-opt-hint">{revealed ? "" : "antippen"}</div>
              )}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${pickedCorrect ? "good" : "bad"}`}>
            {pickedCorrect ? "Richtig erkannt." : "Daneben."}
            <span className="k-quiz-chan"> · Das war {round!.title}</span>
          </div>
          <div className="k-quiz-actions">
            <Link href={`/kiosk/c/${round!.id}?tab=rhythmus`} className="k-card-cta">Zum Barcode des Kanals →</Link>
            {isLast ? (
              <>
                <button type="button" className="k-quiz-ghost" onClick={() => setPhase("setup")}>
                  Kanäle ändern
                </button>
                <button type="button" className="k-quiz-btn" onClick={restart}>Nochmal spielen</button>
              </>
            ) : (
              <button type="button" className="k-quiz-btn" onClick={next}>Nächste Runde →</button>
            )}
          </div>
        </div>
      )}

      {isLast && revealed && (
        <p className="k-card-note" style={{ margin: "14px 0 0" }}>
          Durchgespielt: {score} von {answered} Kanälen erkannt. „Nochmal spielen" mischt die gleiche Auswahl
          neu, „Kanäle ändern" führt zurück zur Auswahl.
        </p>
      )}
    </section>
  );
}
