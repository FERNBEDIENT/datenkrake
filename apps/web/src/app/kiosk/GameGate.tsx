"use client";

// Locks a single game behind a badge scan. Until the player scans, the game isn't
// rendered at all — just a lock screen. A scan arms exactly one play-through; when
// the game reports its result (via useGameComplete → GameCompleteProvider) the score
// is recorded and a result + leaderboard screen takes over. Rescanning starts a
// fresh run, so every round is gated and stored.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { GameCompleteProvider, type GameResult } from "./gameComplete";
import { usePlayGate, type Leaderboard, type Player, type SubmitResult } from "./playGate";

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

export function GameGate({
  game,
  label,
  children,
}: {
  game: string;
  label: string;
  children: ReactNode;
}) {
  const { player, armedToken, setBusy, playAsGuest, submitScore, fetchLeaderboard } = usePlayGate();

  const [phase, setPhase] = useState<"locked" | "loading" | "playing" | "done">("locked");
  const [runKey, setRunKey] = useState(0);
  const [runPlayer, setRunPlayer] = useState<Player | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [submitRes, setSubmitRes] = useState<SubmitResult | null>(null);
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
    setSubmitRes(null);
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

  useEffect(() => {
    if (armedToken !== consumedRef.current && phase !== "playing" && phase !== "loading" && player) {
      consumedRef.current = armedToken;
      void startRun();
    }
  }, [armedToken, phase, player, startRun]);

  // Pause the global scanner while a game is loading or on screen so a passer-by's
  // scan can't interrupt the run.
  useEffect(() => {
    setBusy(phase === "playing" || phase === "loading");
    return () => setBusy(false);
  }, [phase, setBusy]);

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

  // Hidden gesture: right-click the lock three times (within ~1.5s between clicks) to
  // start a run as the shared guest account — scores count normally, just as "Gast".
  const guestClicksRef = useRef<{ n: number; t: number }>({ n: 0, t: 0 });
  const onLockContextMenu = useCallback(
    (e: ReactMouseEvent) => {
      e.preventDefault();
      const t = performance.now();
      const g = guestClicksRef.current;
      g.n = t - g.t > 1500 ? 1 : g.n + 1;
      g.t = t;
      if (g.n >= 3) {
        g.n = 0;
        playAsGuest();
      }
    },
    [playAsGuest],
  );

  const handleComplete = useCallback(
    (r: GameResult) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      setResult(r);
      setPhase("done");
      void (async () => {
        const s = await submitScore(game, r);
        setSubmitRes(s);
        const b = await fetchLeaderboard(game);
        setBoard(b);
      })();
    },
    [game, submitScore, fetchLeaderboard],
  );

  if (phase === "playing") {
    return (
      <GameCompleteProvider
        value={{ report: handleComplete, playerCode: runPlayer?.code ?? null, seen, markSeen }}
      >
        <div key={runKey}>{children}</div>
      </GameCompleteProvider>
    );
  }

  const done = phase === "done";
  const loading = phase === "loading";

  return (
    <section className="k-card k-gate">
      <div className="k-card-h">
        <span>{label}</span>
        {player && <span className="k-gate-who">{player.name}</span>}
      </div>

      {done ? (
        <DoneBody result={result} submitRes={submitRes} board={board} runPlayer={runPlayer} />
      ) : loading ? (
        <div className="k-gate-lock">
          <Glyph path={ICON_SCAN} />
          <div className="k-gate-title">Wird geladen…</div>
          <div className="k-gate-wait">
            <span className="k-gate-dot" />
            Deine Runde wird vorbereitet
          </div>
        </div>
      ) : (
        <div className="k-gate-lock" onContextMenu={onLockContextMenu}>
          <Glyph path={ICON_LOCK} />
          <div className="k-gate-title">Gesperrt</div>
          <p className="k-gate-sub">
            Scanne deinen Badge, um eine Runde zu spielen. Dein Ergebnis wird unter
            deinem Code gespeichert.
          </p>
          <div className="k-gate-wait">
            <span className="k-gate-dot" />
            Warte auf Scan…
          </div>
        </div>
      )}
    </section>
  );
}

function fmtScore(r: GameResult): string {
  if (r.label) return r.label;
  return r.max != null ? `${r.score} / ${r.max}` : `${r.score}`;
}

function DoneBody({
  result,
  submitRes,
  board,
  runPlayer,
}: {
  result: GameResult | null;
  submitRes: SubmitResult | null;
  board: Leaderboard | null;
  runPlayer: Player | null;
}) {
  return (
    <div className="k-gate-done">
      <div className="k-gate-result">
        <div className="k-gate-result-score">{result ? fmtScore(result) : "—"}</div>
        {runPlayer && (
          <div className="k-gate-saved">Gespeichert als {runPlayer.name}</div>
        )}
        {submitRes ? (
          <div className="k-gate-rank">
            Platz {submitRes.rank} von {submitRes.entries}
          </div>
        ) : (
          <div className="k-gate-rank k-gate-rank-pending">Ergebnis wird gespeichert…</div>
        )}
      </div>

      {board && board.top.length > 0 && (
        <div className="k-gate-board">
          <div className="k-gate-board-h">Bestenliste</div>
          <ol className="k-gate-board-list">
            {board.top.map((e, i) => (
              <li
                key={e.code}
                className={`k-gate-board-row${runPlayer && e.code === runPlayer.code ? " me" : ""}`}
              >
                <span className="k-gate-board-pos">{i + 1}</span>
                <span className="k-gate-board-name">{e.name ?? "—"}</span>
                <span className="k-gate-board-score">{e.label || e.score}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="k-gate-wait k-gate-again">
        <span className="k-gate-dot" />
        Erneut scannen, um nochmal zu spielen
      </div>
    </div>
  );
}
