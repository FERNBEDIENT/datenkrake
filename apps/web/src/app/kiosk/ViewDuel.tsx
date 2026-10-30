"use client";

// "Höher oder Tiefer", the classic higher-lower chain: the left video's view count
// is revealed, the player guesses whether the right one has MORE or FEWER views.
// A correct guess slides the right video to the left and extends the streak; one
// miss ends the run. The server deals a fresh random pool on every tab visit; the
// deck keeps its server order on first render (so hydration agrees) and is only
// reshuffled by "Nochmal" (a user event, client-only). While chaining we skip
// near-ties (<15% apart) so no guess is a coin flip, and skip same-channel
// challengers so two videos from one creator never sit side by side.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DuelVideo } from "@/lib/api";
import { thumbHref } from "@/lib/thumbs";
import { useCountdown } from "./useCountdown";
import { useQuizTimer } from "./quizTimer";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { useTapGuard } from "./quizTapGuard";

const TURN_SECONDS = 10;

const fmtViews = new Intl.NumberFormat("de-DE");
const MIN_RATIO = 1.15;

// Shuffle, then float videos this player hasn't seen in this game to the front, so a
// chain works through fresh material before any repeat. The seen-set is DB-backed
// (via the gate), so it follows the badge across kiosk devices.
function dealDeck(videos: DuelVideo[], seen: Set<string>): DuelVideo[] {
  const s = shuffled(videos);
  return [...s.filter((v) => !seen.has(v.videoId)), ...s.filter((v) => seen.has(v.videoId))];
}

// Relative age of an upload. `now` is null during SSR and the first client
// render (we can't read the clock deterministically without a hydration
// mismatch), so we fall back to the publish year until the client sets it.
function formatAge(iso: string, now: number | null): string {
  if (now === null) return `aus ${new Date(iso).getFullYear()}`;
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
  if (days < 1) return "heute";
  if (days < 14) return `vor ${days} ${days === 1 ? "Tag" : "Tagen"}`;
  if (days < 60) return `vor ${Math.round(days / 7)} Wochen`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `vor ${months} Monaten`;
  const years = Math.floor(days / 365.25);
  const rem = Math.round((days - years * 365.25) / 30.44);
  return rem >= 1 ? `vor ${years} J. ${rem} Mon.` : `vor ${years} Jahren`;
}

// Odometer-style count-up: the number rushes toward its target and eases off at
// the end (expo-out), so the digits land instead of crawling. Animates only when
// `animate` flips true (a fresh reveal); otherwise it shows the final value.
function CountUp({ value, animate }: { value: number; animate: boolean }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (!animate) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const dur = 1200;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic: even ticks, soft landing
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setDisplay(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, animate]);
  return <>{fmtViews.format(display)}</>;
}

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// First deck index at/after `from` that makes a fair challenger against `ref`:
// a different channel (comparing two of the same creator's videos is no fun and
// often a giveaway) and views that differ by ≥MIN_RATIO (so it's never a coin flip).
function nextIdx(deck: DuelVideo[], from: number, ref: DuelVideo): number {
  for (let i = from; i < deck.length; i++) {
    const cand = deck[i]!;
    if (cand.channelId === ref.channelId) continue;
    if (Math.max(cand.views, ref.views) / Math.min(cand.views, ref.views) >= MIN_RATIO) return i;
  }
  return -1;
}

function initPair(deck: DuelVideo[]): { left: number; right: number } {
  return { left: 0, right: deck.length > 1 ? nextIdx(deck, 1, deck[0]!) : -1 };
}

function Card({
  video,
  showViews,
  animateViews,
  now,
  onPick,
  className,
  children,
}: {
  video: DuelVideo;
  showViews: boolean;
  animateViews: boolean;
  now: number | null;
  onPick?: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  // While a pick is open the whole card is the button ("this one has more
  // views"); once revealed it's a static result card.
  const pickable = !!onPick;
  return (
    <div
      className={`k-quiz-opt ${pickable ? "pickable" : "revealed"} ${className ?? ""}`}
      style={pickable ? { cursor: "pointer" } : { opacity: 1, cursor: "default" }}
      onClick={onPick}
      role={pickable ? "button" : undefined}
      tabIndex={pickable ? 0 : undefined}
      onKeyDown={
        pickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPick!();
              }
            }
          : undefined
      }
    >
      {video.thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbHref(video.thumb)}
          alt=""
          onError={(e) => {
            const img = e.currentTarget as HTMLImageElement;
            const fallback = `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;
            if (img.src !== fallback) img.src = fallback;
          }}
        />
      )}
      <div className="k-quiz-opt-title">{video.title}</div>
      {/* Age is shown for both videos at all times — it's the fair hint, not a spoiler. */}
      <div className="k-duel-age" suppressHydrationWarning>{formatAge(video.publishedAt, now)}</div>
      <div className={`k-duel-views ${showViews ? "" : "hidden"}`}>
        <span className="k-duel-views-num">
          {showViews ? <CountUp value={video.views} animate={animateViews} /> : "?"}
        </span>
        <span className="k-duel-views-lbl">Aufrufe</span>
      </div>
      <div className="k-quiz-opt-meta">{video.channelTitle ?? video.channelId}</div>
      {children}
    </div>
  );
}

export function ViewDuel({ videos }: { videos: DuelVideo[] }) {
  const [deck, setDeck] = useState<DuelVideo[]>(videos);
  const [pair, setPair] = useState(() => initPair(videos));
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [lost, setLost] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  // Broken streaks this session (cumulative across restarts) — every fifth one
  // also surfaces the recap screen, even for short runs.
  const [losses, setLosses] = useState(0);
  // The very first guess after a reload is untimed: the clock only starts once
  // the player has engaged, so a freshly loaded kiosk doesn't tick down on an
  // empty room. Stays true for the rest of the session.
  const [started, setStarted] = useState(false);
  // Read the clock only after mount so relative ages don't trip hydration.
  const [now, setNow] = useState<number | null>(null);
  // The player's working set of already-seen video ids for this game.
  const seenRef = useRef<Set<string>>(new Set());

  // Each video appears only once in this game for a given badge; the DB-backed
  // seen-set (via the gate) makes that span every kiosk device, and it can still show
  // up in other games. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  function record(...ids: string[]) {
    for (const id of ids) seenRef.current.add(id);
    markSeen(ids);
  }

  // Deal a fresh chain that avoids already-seen videos, and mark the opening pair
  // as played.
  function deal(): { deck: DuelVideo[]; pair: { left: number; right: number } } {
    const d = dealDeck(videos, seenRef.current);
    const p = initPair(d);
    const ids: string[] = [];
    if (d[p.left]) ids.push(d[p.left]!.videoId);
    if (p.right >= 0 && d[p.right]) ids.push(d[p.right]!.videoId);
    record(...ids);
    return { deck: d, pair: p };
  }

  // Deal the opening chain after mount (client-only, so SSR markup matches),
  // seeded with this player's seen history so every chain is fresh material.
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    const { deck: d, pair: p } = deal();
    setDeck(d);
    setPair(p);
    setNow(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videos]);

  const left = deck[pair.left];
  const right = pair.right >= 0 ? deck[pair.right] : undefined;

  // Each guess is on a 10s clock; running out counts as a miss and ends the run.
  // The timer pauses on reveal, doesn't run until the first guess, and the toolbar
  // switch can turn it off entirely.
  const { enabled: timerEnabled } = useQuizTimer();
  const timerActive = timerEnabled && started && !!left && !!right && !revealed && !lost;
  const remaining = useCountdown(TURN_SECONDS, `${pair.left}-${pair.right}`, timerActive, () => {
    setRevealed(true);
    setCorrect(false);
    setLost(true);
    setTimedOut(true);
    setLosses((n) => n + 1);
  });
  const urgent = timerActive && remaining <= 3;
  // Titles of different length resize the cards, so the next pair's buttons can sit
  // under "Weiter". `revealed` is in the key because a restart can deal the same pair.
  const tapLive = useTapGuard(`${pair.left}-${pair.right}-${revealed}`);

  // The run ends when a guess misses (or the deck is exhausted). Report the streak
  // reached to the gate once, so it's stored under the scanned badge.
  const reportComplete = useGameComplete();
  const showResults = useShowResults();
  const reportedRef = useRef(false);
  useEffect(() => {
    if ((lost || exhausted) && !reportedRef.current) {
      reportedRef.current = true;
      reportComplete({ score: streak, max: null, label: `${streak} Treffer in Folge` });
    }
  }, [lost, exhausted, streak, reportComplete]);

  if (!left || !right) {
    return (
      <section className="k-card">
        <div className="k-card-h"><span>Höher oder Tiefer</span></div>
        <p className="k-empty">
          Noch nicht genug Videos mit Aufruf-Zahlen erfasst. Sobald der Sammler Statistiken
          eingesammelt hat, gibt es hier etwas zu raten.
        </p>
      </section>
    );
  }

  function guess(dir: "higher" | "lower") {
    if (revealed || !tapLive()) return;
    setStarted(true); // first guess arms the clock for every turn after this one
    const ok = (right!.views > left!.views) === (dir === "higher");
    setRevealed(true);
    setCorrect(ok);
    if (ok) {
      const s = streak + 1;
      setStreak(s);
      setBest((b) => Math.max(b, s));
    } else {
      setLost(true);
      setLosses((n) => n + 1);
    }
  }

  // The guessed video becomes the new reference; the next challenger comes from
  // deeper in the deck.
  function advance() {
    const newRight = nextIdx(deck, pair.right + 1, deck[pair.right]!);
    if (newRight < 0) {
      setExhausted(true);
      return;
    }
    setPair({ left: pair.right, right: newRight });
    setRevealed(false);
    record(deck[newRight]!.videoId);
  }

  function restart() {
    const { deck: d, pair: p } = deal();
    setDeck(d);
    setPair(p);
    setRevealed(false);
    setCorrect(false);
    setStreak(0);
    setLost(false);
    setTimedOut(false);
    setExhausted(false);
  }

  // Take over the card with a recap when a long run (>5) finally breaks, or every
  // fifth broken streak regardless of length — instead of the inline "daneben"
  // line. A long run leads with the streak; a milestone leads with the record.
  const bigStreak = lost && streak > 5;
  const milestone = lost && losses > 0 && losses % 5 === 0;
  if (bigStreak || milestone) {
    const verdict = bigStreak
      ? streak >= 20 ? "Wahnsinn, das ist echtes Szene-Wissen."
        : streak >= 12 ? "Beeindruckend, du kennst die Zahlen."
        : streak >= 8 ? "Starke Serie!"
        : "Gut gespielt, über fünf am Stück."
      : best >= 6 ? "Dein bester Lauf kann sich sehen lassen. Schaffst du noch mehr?"
        : "Noch Luft nach oben. Der nächste Lauf wird länger.";
    return (
      <section className="k-card k-quiz-card k-quiz-final">
        <div className="k-card-h"><span>{bigStreak ? "Lauf beendet" : "Zwischenstand"}</span></div>
        <div className="k-quiz-final-body">
          <div className="k-quiz-final-score">
            {bigStreak ? (
              <>{streak}<span className="k-quiz-final-of"> Treffer in Folge</span></>
            ) : (
              <>{best}<span className="k-quiz-final-of"> bester Lauf</span></>
            )}
          </div>
          <div className="k-quiz-final-pct">
            {bigStreak
              ? streak >= best ? "Neuer Rekord!" : `Rekord: ${best}`
              : `nach ${losses} Läufen`}
          </div>
          <p className="k-quiz-final-msg">{verdict}</p>
          <p className="k-card-note k-quiz-final-note">
            {timedOut ? "Zeit abgelaufen: " : "Serie gerissen: "}„{right.title}“ hatte{" "}
            {fmtViews.format(right.views)} Aufrufe, „{left.title}“ {fmtViews.format(left.views)}.
          </p>
          <div className="k-quiz-actions" style={{ justifyContent: "center", marginTop: 4 }}>
            <Link href={`/kiosk/v/${right.videoId}`} className="k-card-cta">Zum Video →</Link>
            {showResults ? (
              <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={showResults}>
                Ergebnis &amp; Bestenliste →
              </button>
            ) : (
              <button type="button" className="k-quiz-btn k-quiz-final-btn" onClick={restart}>
                Nochmal spielen →
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`k-card k-duel${urgent ? " k-quiz-urgent" : ""}`}>
      <div className="k-card-h">
        <span>Höher oder Tiefer</span>
        <span className="k-quiz-score">
          {timerActive && <span className="k-quiz-timer">⏱ {Math.ceil(remaining)}&nbsp;Sek.</span>} Serie:{" "}
          {streak} · Rekord: {best}
        </span>
      </div>
      <p className="k-card-note">
        Links steht die Aufrufzahl fest. Hat das rechte Video mehr oder weniger Aufrufe? Bei jedem
        Treffer rückt es nach links und die Serie wächst; ein Fehler beendet den Lauf. Im Stapel:
        Videos aus der ganzen Szene, höchstens drei Jahre alt, alle über 5.000 Aufrufe.
      </p>

      <div className="k-quiz-grid" data-n={2}>
        {/* Tap a thumbnail to pick the video you think has more views — the left
            card claims "left is higher" (= right lower), the right "right higher".
            Each card ends in a slot that keeps its height through the reveal, so
            the cards don't shrink under the player's finger: hint and buttons
            before, the true answer after. */}
        <Card
          video={left}
          showViews
          animateViews={false}
          now={now}
          onPick={revealed ? undefined : () => guess("lower")}
        >
          <div className="k-duel-slot">
            {!revealed && <div className="k-duel-pick-hint">Tippen, wenn <b>mehr</b> Aufrufe</div>}
          </div>
        </Card>
        <Card
          video={right}
          showViews={revealed}
          animateViews={revealed}
          now={now}
          onPick={revealed ? undefined : () => guess("higher")}
          className={revealed ? (correct ? "winner" : "wrong") : ""}
        >
          <div className="k-duel-slot">
            {revealed ? (
              <div className="k-duel-truth">
                {right.views > left.views ? "▲ Mehr Aufrufe" : "▼ Weniger Aufrufe"}
              </div>
            ) : (
              <div className="k-quiz-actions k-duel-btns">
                <button
                  type="button"
                  className="k-quiz-btn k-duel-less"
                  onClick={(e) => {
                    e.stopPropagation();
                    guess("lower");
                  }}
                >
                  ▼ Weniger Aufrufe
                </button>
                <button
                  type="button"
                  className="k-quiz-btn k-duel-more"
                  onClick={(e) => {
                    e.stopPropagation();
                    guess("higher");
                  }}
                >
                  ▲ Mehr Aufrufe
                </button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {revealed && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${correct ? "good" : "bad"}`}>
            {exhausted
              ? `Stapel durchgespielt, Serie ${streak}.`
              : correct
                ? "Richtig, die Kette geht weiter."
                : timedOut
                  ? `Zeit abgelaufen, Serie gerissen bei ${streak}.`
                  : `Daneben, Serie gerissen bei ${streak}.`}
            <span className="k-quiz-chan">
              {" "}· {fmtViews.format(right.views)} vs. {fmtViews.format(left.views)} Aufrufe
            </span>
          </div>
          <div className="k-quiz-actions">
            <Link href={`/kiosk/v/${right.videoId}`} className="k-card-cta">Zum Video →</Link>
            {lost || exhausted ? (
              showResults ? (
                <button type="button" className="k-quiz-btn" onClick={showResults}>
                  Ergebnis &amp; Bestenliste →
                </button>
              ) : (
                <button type="button" className="k-quiz-btn" onClick={restart}>Nochmal spielen</button>
              )
            ) : (
              <button type="button" className="k-quiz-btn" onClick={advance}>Weiter →</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
