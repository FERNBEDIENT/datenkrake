"use client";

// Locks a single game behind a badge scan. Until the player scans (or taps the
// guest button), the game isn't rendered at all — just a lock screen. A scan arms
// exactly one play-through. When the game reports its result (via useGameComplete →
// GameCompleteProvider) the score is saved in the background while the game keeps
// the screen — so the player still sees the final reveal / recap the game renders.
// A "Ergebnis & Bestenliste" step (opened from the game's end screen or the saved
// bar) then shows the run's standing and the leaderboard. Rescanning — possible as
// soon as the result is saved — starts a fresh run, so every round is gated and
// stored.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { GameCompleteProvider, type GameResult } from "./gameComplete";
import { usePlayGate, type Leaderboard, type Player, type SubmitResult } from "./playGate";
import { useTapGuard } from "./quizTapGuard";
import { IDLE_MS, WARN_S } from "./kioskIdle";
import { MORE_GAMES, MORE_TAB_KEY, QUIZ_TABS, quizTabHref } from "./quizTabs";
import { fmtPct, fmtNum } from "@/lib/fmt";

const ICON_LOCK =
  "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z";
const ICON_SCAN =
  "M4,6H6V18H4V6M7,6H8V18H7V6M9,6H12V18H9V6M13,6H14V18H13V6M16,6H18V18H16V6M19,6H20V18H19V6M2,4H8V6H4V8H2V4M22,4V8H20V6H16V4H22M2,20V16H4V18H8V20H2M22,20H16V18H20V16H22V20Z";

function Glyph({ path }: { path: string }) {
  return (
    <svg className="k-gate-glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

const ALL_GAMES = [...QUIZ_TABS.filter((t) => t.key !== MORE_TAB_KEY), ...MORE_GAMES];

// Every game as a tile, under the lock and result screens. Only shown on the
// portrait touchscreen (globals.css): there the top app bar's tabs sit above head
// height, so switching games has to be possible from the middle of the screen.
function GamePicker({ current, tapLive }: { current: string; tapLive: () => boolean }) {
  return (
    <nav className="k-card k-game-picker" aria-label="Spiel wechseln">
      <div className="k-game-picker-h">Anderes Spiel</div>
      <div className="k-game-picker-grid">
        {ALL_GAMES.map((g) => {
          const body = (
            <>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={g.icon} />
              </svg>
              <span>{g.label}</span>
            </>
          );
          return g.key === current ? (
            <span key={g.key} className="k-game-pick active" aria-current="page">{body}</span>
          ) : (
            <Link
              key={g.key}
              href={quizTabHref(g.key)}
              className="k-game-pick"
              onClick={(e) => {
                if (!tapLive()) e.preventDefault();
              }}
            >
              {body}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// The saved-state of the current run's score: in flight, failed (after a retry),
// or the API's answer with the fresh standing.
type SubmitState = "saving" | "failed" | SubmitResult;

// A run walked away from would keep the scanner muted for the next visitor. It is
// dropped after this long without a touch: the shell's idle time plus its "Noch
// da?" warning (kioskIdle.ts), so the visitor is asked first, and a tap on the
// warning counts as a touch here too.
const RUN_IDLE_MS = IDLE_MS + WARN_S * 1000;

// playGate's shared guest account. Its standing, plays, best and history belong to
// every guest so far, so a guest's result screen leaves them out, and its best (all
// guests' best) stays off the Bestenliste.
const GUEST_CODE = "guest";

// The API ranks the guest account like a player. Leaving it off the board shifts a
// badge's place by one when the guest sat above it; the guest's position is known
// whenever it is in the fetched top list (20), which is where an all-guests best
// ends up.
function withoutGuest(rank: number, entries: number, board: Leaderboard) {
  const g = board.top.findIndex((e) => e.code === GUEST_CODE);
  if (g < 0) return { rank, entries };
  return { rank: g < rank - 1 ? rank - 1 : rank, entries: entries - 1 };
}

export function GameGate({
  game,
  label,
  empty = false,
  children,
}: {
  game: string;
  label: string;
  // The game has no rounds (nothing collected yet, or the API failed). The gate
  // then stays on its lock card with a note and the picker, and never starts a run:
  // a run would only show the game's empty card with the scanner muted.
  empty?: boolean;
  children: ReactNode;
}) {
  const { player, armedToken, setBusy, playAsGuest, submitScore, fetchLeaderboard } = usePlayGate();

  const [phase, setPhase] = useState<"locked" | "loading" | "playing" | "done">("locked");
  const [runKey, setRunKey] = useState(0);
  const [runPlayer, setRunPlayer] = useState<Player | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  // True once the current run reported its result: the game keeps the screen (its
  // reveal / final screen stays readable) while the score saves in the background,
  // and the scanner is re-armed so the next scan starts a fresh run.
  const [reported, setReported] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>("saving");
  const [board, setBoard] = useState<Leaderboard | null>(null);
  // This player's already-seen item ids for this game, as an array passed down to the
  // game so it deals only fresh rounds. Backed by the DB (fetched per run), so the
  // history follows the badge across kiosk devices.
  const [seen, setSeen] = useState<string[]>([]);

  const reportedRef = useRef(false);
  // Captured across runs so a mark issued late (POST still in flight) is already
  // reflected when the next run deals, even before the DB round-trips.
  const seenSetRef = useRef<Set<string>>(new Set());
  // Capture the arm counter at mount so a scan meant for another game (or a stale
  // arm from before this tab opened) doesn't auto-start this one — only later scans do.
  const consumedRef = useRef(armedToken);

  // Start a run: pull this player's seen-history from the DB (so each video shows
  // only once per game, across all devices), then mount the game with it.
  const startRun = useCallback(async () => {
    const p = player;
    setRunPlayer(p);
    setResult(null);
    setReported(false);
    setSubmitState("saving");
    setBoard(null);
    reportedRef.current = false;
    setPhase("loading");
    let ids: string[] = [];
    if (p) {
      try {
        const res = await fetch(
          `/kiosk/data/play/seen?game=${encodeURIComponent(game)}&code=${encodeURIComponent(p.code)}`,
          { cache: "no-store" },
        );
        if (res.ok) ids = ((await res.json()) as { ids?: string[] }).ids ?? [];
      } catch {
        /* offline — deal without history rather than block the game */
      }
    }
    for (const id of ids) seenSetRef.current.add(id);
    setSeen([...seenSetRef.current]);
    setRunKey((k) => k + 1);
    setPhase("playing");
  }, [player, game]);

  // A fresh scan starts a run from the lock or result screen — and also straight
  // out of a finished game (reported), so "scan again to play again" always works
  // without hunting for a button first.
  useEffect(() => {
    if (empty) return;
    const idle = phase === "locked" || phase === "done" || (phase === "playing" && reported);
    if (armedToken !== consumedRef.current && idle && player) {
      consumedRef.current = armedToken;
      void startRun();
    }
  }, [empty, armedToken, phase, reported, player, startRun]);

  // Pause the global scanner while a game is loading or mid-run, so a passer-by's
  // scan can't interrupt. Once the run has reported, scanning is live again — the
  // next badge starts the next round.
  useEffect(() => {
    setBusy(phase === "loading" || (phase === "playing" && !reported));
    return () => setBusy(false);
  }, [phase, reported, setBusy]);

  // Persist newly-played items to the DB (and locally, so a fast rescan still sees
  // them). Called by the game as each round is played.
  const markSeen = useCallback(
    (ids: string[]) => {
      const fresh = ids.filter((id) => id && !seenSetRef.current.has(id));
      for (const id of ids) seenSetRef.current.add(id);
      const p = runPlayer ?? player;
      if (!p || fresh.length === 0) return;
      void fetch("/kiosk/data/play/seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: p.code, game, ids: fresh }),
      }).catch(() => {});
    },
    [game, runPlayer, player],
  );

  const handleComplete = useCallback(
    (r: GameResult) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      setResult(r);
      setReported(true);
      setSubmitState("saving");
      const code = runPlayer?.code;
      void (async () => {
        // Save under the run's own player, not whoever scanned since; retry once so
        // a network blip doesn't swallow a finished round.
        let s = await submitScore(game, r, code);
        if (!s) {
          await new Promise((res) => setTimeout(res, 2000));
          s = await submitScore(game, r, code);
        }
        setSubmitState(s ?? "failed");
        const b = await fetchLeaderboard(game, code);
        setBoard(b);
      })();
    },
    [game, runPlayer, submitScore, fetchLeaderboard],
  );

  const showResults = useCallback(() => {
    setPhase("done");
  }, []);

  // Drop the running game without a score: back to the lock screen, which also
  // lets the busy effect above re-arm the scanner.
  const endRun = useCallback(() => {
    setResult(null);
    setPhase("locked");
  }, []);

  // Idle timeout for an unfinished run, restarted by every touch anywhere.
  useEffect(() => {
    if (phase !== "playing" || reported) return;
    let t = window.setTimeout(endRun, RUN_IDLE_MS);
    const bump = () => {
      clearTimeout(t);
      t = window.setTimeout(endRun, RUN_IDLE_MS);
    };
    // capture: a game may stop the event before it bubbles up
    window.addEventListener("pointerdown", bump, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", bump, true);
    };
  }, [phase, reported, endRun]);

  // The second tap of a double tap on "Ergebnis & Bestenliste" or "Runde beenden"
  // lands on the next screen's picker tile or guest button; drop taps there for a
  // moment.
  const tapLive = useTapGuard(phase, 500);
  const startGuest = useCallback(() => {
    if (tapLive()) playAsGuest();
  }, [tapLive, playAsGuest]);

  if (phase === "playing") {
    return (
      <GameCompleteProvider
        value={{
          report: handleComplete,
          showResults,
          playerCode: runPlayer?.code ?? null,
          seen,
          markSeen,
        }}
      >
        <div key={runKey} className="k-game-run">{children}</div>
        {/* the saved bar takes this button's place once the run has reported */}
        {!reported && (
          <button type="button" className="k-gate-guest k-gate-end" onClick={endRun}>
            Runde beenden
          </button>
        )}
        {reported && (
          <div className="k-gate-savedbar">
            <span className="k-gate-savedbar-txt">
              {submitState === "saving"
                ? "Ergebnis wird gespeichert…"
                : submitState === "failed"
                  ? "Ergebnis konnte nicht gespeichert werden."
                  : runPlayer?.code === GUEST_CODE || !board
                    ? `Gespeichert als ${runPlayer?.name ?? "–"}`
                    : `Gespeichert als ${runPlayer?.name ?? "–"} · ${placeLabel(submitState, board)}`}
            </span>
            <button type="button" className="k-gate-savedbar-btn" onClick={showResults}>
              Ergebnis &amp; Bestenliste →
            </button>
          </div>
        )}
      </GameCompleteProvider>
    );
  }

  const done = phase === "done";
  const loading = phase === "loading";

  return (
    <>
    <section className="k-card k-gate">
      <div className="k-card-h">
        <span>{label}</span>
        {player && <span className="k-gate-who">{player.name}</span>}
      </div>

      {done ? (
        <DoneBody
          result={result}
          submitState={submitState}
          board={board}
          runPlayer={runPlayer}
          onGuest={startGuest}
        />
      ) : loading ? (
        <div className="k-gate-lock">
          <Glyph path={ICON_SCAN} />
          <div className="k-gate-title">Wird geladen…</div>
          <div className="k-gate-wait">
            <span className="k-gate-dot" />
            Deine Runde wird vorbereitet
          </div>
        </div>
      ) : empty ? (
        <div className="k-gate-lock">
          <Glyph path={ICON_LOCK} />
          <div className="k-gate-title">Gerade keine Runden</div>
          <p className="k-gate-sub">Für dieses Spiel liegen im Moment keine Daten vor.</p>
        </div>
      ) : (
        <div className="k-gate-lock">
          <Glyph path={ICON_SCAN} />
          <div className="k-gate-title">Badge scannen oder als Gast spielen</div>
          <p className="k-gate-sub">Mit Badge kommt dein Ergebnis unter deinem Namen in die Bestenliste.</p>
          <div className="k-gate-wait">
            <span className="k-gate-dot" />
            Warte auf Scan…
          </div>
          <button type="button" className="k-quiz-btn k-gate-start" onClick={startGuest}>
            Als Gast spielen
          </button>
        </div>
      )}
    </section>
    {!loading && <GamePicker current={game} tapLive={tapLive} />}
    </>
  );
}

function placeLabel(s: SubmitResult, board: Leaderboard): string {
  const { rank, entries } = withoutGuest(s.rank, s.entries, board);
  return `Platz ${fmtNum(rank)} von ${fmtNum(entries)}`;
}

function fmtScore(r: GameResult): string {
  if (r.label) return r.label;
  return r.max != null ? `${fmtNum(r.score)} / ${fmtNum(r.max)}` : fmtNum(r.score);
}

const fmtTime = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });

function DoneBody({
  result,
  submitState,
  board,
  runPlayer,
  onGuest,
}: {
  result: GameResult | null;
  submitState: SubmitState;
  board: Leaderboard | null;
  runPlayer: Player | null;
  onGuest: () => void;
}) {
  const pct =
    result && result.max != null && result.max > 0
      ? Math.round((result.score / result.max) * 100)
      : null;

  // A guest run shows its own score only: the guest account's rank, plays, best and
  // history mix in every guest before.
  const isGuest = runPlayer?.code === GUEST_CODE;
  const me = isGuest ? null : (board?.me ?? null);

  // Top 10, with the run's player appended when their best sits below the cut, so
  // everyone finds themselves on the board.
  const top = (board?.top ?? []).filter((e) => e.code !== GUEST_CODE).slice(0, 10);
  const meBelowTop =
    me && me.rank > 0 && runPlayer && !top.some((e) => e.code === runPlayer.code) ? me : null;
  const belowRank = meBelowTop && board ? withoutGuest(meBelowTop.rank, 0, board).rank : 0;

  const history = me?.history ?? [];

  return (
    <div className="k-gate-done">
      <div className="k-gate-result">
        <div className="k-gate-result-score">{result ? fmtScore(result) : "–"}</div>
        {pct != null && <div className="k-gate-pct">{fmtPct(pct, { digits: 0 })} erreicht</div>}
        {runPlayer && (
          <div className="k-gate-saved">Gespeichert als {runPlayer.name}</div>
        )}
        {submitState === "saving" ? (
          <div className="k-gate-rank k-gate-rank-pending">Ergebnis wird gespeichert…</div>
        ) : submitState === "failed" ? (
          <div className="k-gate-rank k-gate-rank-pending">
            Konnte nicht gespeichert werden. Die Runde zählt leider nicht.
          </div>
        ) : isGuest || !board ? null : (
          <div className="k-gate-rank">{placeLabel(submitState, board)}</div>
        )}
        {board && me && me.plays > 1 && (
          <div className="k-gate-saved">
            {fmtNum(me.plays)} Runden gespielt · Bestwert {bestLabel(board)}
          </div>
        )}
      </div>

      {top.length > 0 && (
        <div className="k-gate-board">
          <div className="k-gate-board-h">Bestenliste</div>
          <ol className="k-gate-board-list">
            {top.map((e, i) => (
              <li
                key={e.code}
                className={`k-gate-board-row${!isGuest && runPlayer && e.code === runPlayer.code ? " me" : ""}`}
              >
                <span className="k-gate-board-pos">{i + 1}</span>
                <span className="k-gate-board-name">{e.name ?? "–"}</span>
                <span className="k-gate-board-score">{e.label || e.score}</span>
              </li>
            ))}
            {meBelowTop && (
              <li className="k-gate-board-row me">
                <span className="k-gate-board-pos">{belowRank}</span>
                <span className="k-gate-board-name">{meBelowTop.name ?? "–"}</span>
                <span className="k-gate-board-score">{meBelowTop.best}</span>
              </li>
            )}
          </ol>
        </div>
      )}

      {history.length > 1 && (
        <div className="k-gate-board k-gate-hist">
          <div className="k-gate-board-h">Deine letzten Runden</div>
          <ol className="k-gate-board-list">
            {history.slice(0, 5).map((h, i) => (
              <li key={`${h.playedAt}-${i}`} className="k-gate-board-row">
                <span className="k-gate-board-pos">{fmtTime.format(new Date(h.playedAt))}</span>
                <span className="k-gate-board-name">{h.label || h.score}</span>
                <span className="k-gate-board-score" />
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="k-gate-wait k-gate-again">
        <span className="k-gate-dot" />
        Erneut scannen, um nochmal zu spielen
      </div>
      <button type="button" className="k-gate-guest" onClick={onGuest}>
        {isGuest ? "Nochmal als Gast spielen" : "Als Gast ohne Badge spielen"}
      </button>
    </div>
  );
}

// The board's best-run label for the player, falling back to the bare best score
// when no run in the fetched history matches it (older runs beyond the window).
function bestLabel(board: Leaderboard): string | number {
  const me = board.me;
  if (!me) return "";
  const hit = me.history.find((h) => h.score === me.best && h.label);
  return hit ? hit.label : me.best;
}
