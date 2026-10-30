"use client";

// "Verbindungen" — a NYT-Connections-style puzzle. The board is square and its size
// depends on the difficulty: Leicht = 3 groups of 3 (3×3), Mittel = 4 groups of 4
// (4×4), Schwer = 5 groups of 5 (5×5). The player taps N words they think form a group
// and submits. A correct set locks in as a labelled row; a wrong one costs one of four
// tries, with an "Eins daneben" hint when all-but-one were right. Solve every group
// before the tries run out.
//
// Categories come from a curated pool (apps/api/src/connections-groups.ts) split into
// three difficulty ranks; the API bundles puzzles for all ranks and this component
// filters by the chosen level. Each rank's groups carry their own word count (3/4/5),
// so the per-puzzle group size is read off the puzzle rather than assumed. State is entirely client-side. The kiosk edge-caches
// this page, so rather than trust the server's per-visit draw to differ we remember
// which puzzles this device has played per difficulty (localStorage, see quizRecency)
// and deal not-yet-seen puzzles first, so reloads and "Nochmal" work through the whole
// batch before any puzzle repeats.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ConnGroup, ConnPuzzle, ConnRank } from "@/lib/api";
import { useGameComplete, useGameSeen, useShowResults } from "./gameComplete";
import { orderUnseenFirst } from "./quizRecency";
import { useTapGuard } from "./quizTapGuard";
import { fmtNum } from "@/lib/fmt";

const MAX_MISTAKES = 4;
// A double tap on one tile would select it and deselect it again at once.
const SAME_TILE_MS = 350;

const DIFFS: { rank: ConnRank; label: string }[] = [
  { rank: 1, label: "Leicht" },
  { rank: 2, label: "Mittel" },
  { rank: 3, label: "Schwer" },
  { rank: 4, label: "Nur Zahlen" },
];
const DEFAULT_RANK: ConnRank = 2;

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const norm = (s: string) => s.trim().toLowerCase();

type Board = {
  solved: ConnGroup[]; // groups already cracked, in solve order
  tiles: string[]; // remaining (unsolved) words, in display order
  selected: string[]; // currently tapped words (≤4)
  mistakes: number;
  misses: string[]; // setKey of every wrong set, so a repeat doesn't cost a try
  msg: string | null; // transient feedback under the grid
  status: "playing" | "won" | "lost";
};

const EMPTY_BOARD: Board = {
  solved: [],
  tiles: [],
  selected: [],
  mistakes: 0,
  misses: [],
  msg: null,
  status: "playing",
};

// Order-independent identity of a selection.
const setKey = (words: string[]) => words.map(norm).sort().join("|");
const REPEAT_MSG = "Schon probiert.";

// Boards run from 3×3 to 5×5, so the counts in the messages are spelled out like
// the rest of the copy; anything else falls back to digits.
const COUNT_WORDS: Record<number, string> = { 3: "drei", 4: "vier", 5: "fünf" };
const countWord = (n: number) => COUNT_WORDS[n] ?? fmtNum(n);

// Fresh board for a puzzle. `reshuffle` is false only for the SSR/first-render board,
// so the server and client markup agree before the post-mount deal kicks in.
function freshBoard(puzzle: ConnPuzzle, reshuffle: boolean): Board {
  return { ...EMPTY_BOARD, tiles: reshuffle ? shuffle(puzzle.tiles) : puzzle.tiles };
}

export function Connections({ puzzles }: { puzzles: ConnPuzzle[] }) {
  const [difficulty, setDifficulty] = useState<ConnRank>(DEFAULT_RANK);
  const pool = useMemo(() => puzzles.filter((p) => p.rank === difficulty), [puzzles, difficulty]);
  const keys = useMemo(() => pool.map((p) => p.id), [pool]);
  // Identity order on first render; the fresh-first deal happens after mount so the
  // client-only shuffle can't trip hydration.
  const [order, setOrder] = useState<number[]>(() => pool.map((_, i) => i));
  const [pos, setPos] = useState(0);
  // Working set of already-seen puzzle ids for this game (DB-backed via the gate).
  const seenRef = useRef<Set<string>>(new Set());
  const puzzle = pool[order[pos]!];
  const [board, setBoard] = useState<Board>(() => (puzzle ? freshBoard(puzzle, false) : EMPTY_BOARD));
  // Square board: N groups of N words. Read the size off the puzzle so the selection
  // size, the "one away" hint and the grid column count all follow the difficulty.
  const groupSize = puzzle ? puzzle.groups.length : 4;
  // A new board (mount, level, "Neue Wörter") can sit under the second tap of a
  // double tap on the guest button.
  const tilesLive = useTapGuard(puzzle?.id ?? "");
  const lastToggleRef = useRef({ word: "", at: 0 });

  // Each puzzle is shown only once per game for a given badge; the DB-backed seen-set
  // (via the gate) makes that span every kiosk device. Puzzle ids are unique across
  // difficulties, so one shared set is right. New plays go via markSeen.
  const { seen: seenInit, markSeen } = useGameSeen();

  // Deal a fresh-first order for a difficulty, reset to its first puzzle. Used both on
  // mount and when the player switches levels; marks the dealt puzzle seen.
  const dealDifficulty = useCallback(
    (rank: ConnRank) => {
      const next = puzzles.filter((p) => p.rank === rank);
      const k = next.map((p) => p.id);
      setDifficulty(rank);
      setPos(0);
      if (next.length === 0) {
        setOrder([]);
        setBoard(EMPTY_BOARD);
        return;
      }
      const o = orderUnseenFirst(k, seenRef.current);
      const firstId = k[o[0]!]!;
      seenRef.current.add(firstId);
      markSeen([firstId]);
      setOrder(o);
      setBoard(freshBoard(next[o[0]!]!, true));
    },
    [puzzles, markSeen],
  );

  // Seed the seen-set from the DB, then deal the default difficulty once after mount
  // (client-only, so SSR markup matches).
  useEffect(() => {
    seenRef.current = new Set(seenInit);
    if (puzzles.length) dealDifficulty(DEFAULT_RANK);
  }, [puzzles, dealDifficulty, seenInit]);

  function toggle(word: string) {
    if (!tilesLive()) return;
    const now = performance.now();
    const last = lastToggleRef.current;
    if (last.word === word && now - last.at < SAME_TILE_MS) return;
    lastToggleRef.current = { word, at: now };
    setBoard((b) => {
      if (b.status !== "playing") return b;
      if (b.selected.includes(word)) return { ...b, selected: b.selected.filter((w) => w !== word) };
      if (b.selected.length >= groupSize) return b; // full — deselect something first
      return { ...b, selected: [...b.selected, word], msg: null };
    });
  }

  function clearSel() {
    setBoard((b) => (b.status === "playing" ? { ...b, selected: [], msg: null } : b));
  }

  function mix() {
    setBoard((b) => (b.status === "playing" ? { ...b, tiles: shuffle(b.tiles), msg: null } : b));
  }

  function submit() {
    setBoard((b) => {
      if (b.status !== "playing" || b.selected.length !== groupSize || !puzzle) return b;
      // A missed set stays selected, so a double tap on Prüfen would submit it twice.
      const key = setKey(b.selected);
      if (b.misses.includes(key)) return { ...b, msg: REPEAT_MSG };
      const sel = new Set(b.selected.map(norm));
      const unsolved = puzzle.groups.filter((g) => !b.solved.some((s) => s.label === g.label));

      const hit = unsolved.find((g) => g.words.every((w) => sel.has(norm(w))));
      if (hit) {
        const solved = [...b.solved, hit];
        const tiles = b.tiles.filter((w) => !sel.has(norm(w)));
        // Auto-solve the last group: once three are cracked, the remaining four
        // tiles can only form the final group, so lock it in instead of making
        // the player tap and submit a foregone conclusion.
        const last = puzzle.groups.find((g) => !solved.some((s) => s.label === g.label));
        if (last && solved.length === puzzle.groups.length - 1) {
          return { ...b, solved: [...solved, last], tiles: [], selected: [], msg: null, status: "won" };
        }
        return {
          ...b,
          solved,
          tiles,
          selected: [],
          msg: `Treffer: ${hit.label}`,
          status: "playing",
        };
      }

      // Miss: count it, and hint when all-but-one shared a single group.
      const oneAway = unsolved.some((g) => g.words.filter((w) => sel.has(norm(w))).length === groupSize - 1);
      const mistakes = b.mistakes + 1;
      if (mistakes >= MAX_MISTAKES) {
        return { ...b, mistakes, selected: [], status: "lost", msg: null };
      }
      return {
        ...b,
        mistakes,
        misses: [...b.misses, key],
        msg: oneAway ? "Eins daneben." : `Diese ${countWord(groupSize)} gehören nicht zusammen.`,
      };
    });
  }

  function next() {
    if (order.length === 0) return;
    const np = (pos + 1) % order.length;
    const id = keys[order[np]!]!;
    seenRef.current.add(id);
    markSeen([id]);
    setPos(np);
    setBoard(freshBoard(pool[order[np]!]!, true));
  }

  const triesLeft = MAX_MISTAKES - board.mistakes;
  const done = board.status !== "playing";
  // The end button appears where Prüfen was; a double tap on Prüfen must not skip
  // the solution.
  const endLive = useTapGuard(done, 500);
  // A game is "fresh" until the player commits to it — nothing solved, no mistakes.
  // Only then may they swap the whole puzzle out for new words without penalty.
  const fresh = board.solved.length === 0 && board.mistakes === 0;
  // The selection is a set that already missed: Prüfen stays off and the line says so.
  const repeat = board.selected.length === groupSize && board.misses.includes(setKey(board.selected));
  const footMsg = board.msg ?? (repeat ? REPEAT_MSG : null);

  // Report the puzzle's outcome to the gate once it's won or lost, so the score
  // (groups cracked) is stored under the scanned badge.
  const reportComplete = useGameComplete();
  const showResults = useShowResults();
  const reportedRef = useRef(false);
  useEffect(() => {
    if (done && puzzle && !reportedRef.current) {
      reportedRef.current = true;
      const total = puzzle.groups.length;
      const solved = board.solved.length;
      const label =
        board.status === "won"
          ? `Gelöst · ${board.mistakes} ${board.mistakes === 1 ? "Fehler" : "Fehler"}`
          : `${solved} / ${total} Gruppen`;
      reportComplete({ score: solved, max: total, label });
    }
  }, [done, puzzle, board.solved.length, board.status, board.mistakes, reportComplete]);

  // The solution for the end screen: solved rows first, then the rest in their true
  // grouping (so a loss still reveals the answer).
  const solutionRows: ConnGroup[] =
    puzzle && done
      ? [...board.solved, ...puzzle.groups.filter((g) => !board.solved.some((s) => s.label === g.label))]
      : board.solved;

  // A level switch deals a new board, so it is offered only before the first guess
  // on this one, or after the end when the game isn't gated (a gated run has already
  // reported, so a second board would go unscored); mid-puzzle it reset the tries.
  const canSwitch = fresh || (done && !showResults);
  const difficultyBar = (
    <div className="k-conn-diff">
      {DIFFS.map((d) => (
        <button
          key={d.rank}
          type="button"
          className={`k-conn-diff-btn${d.rank === difficulty ? " active" : ""}`}
          onClick={() => dealDifficulty(d.rank)}
          disabled={!canSwitch}
        >
          {d.label}
        </button>
      ))}
    </div>
  );

  if (!puzzle) {
    return (
      <section className="k-card k-quiz-card">
        <div className="k-card-h"><span>Verbindungen</span></div>
        {difficultyBar}
        <p className="k-empty">Noch keine Rätsel auf dieser Stufe verfügbar.</p>
      </section>
    );
  }

  return (
    <section className="k-card k-quiz-card">
      <div className="k-card-h">
        <span>Verbindungen</span>
        <span className="k-quiz-score">
          Versuche:{" "}
          {Array.from({ length: MAX_MISTAKES }).map((_, i) => (
            <span key={i} className={`k-conn-life${i < triesLeft ? "" : " spent"}`}>●</span>
          ))}
        </span>
      </div>

      {difficultyBar}

      <p className="k-card-note">
        Sortiere die {groupSize * groupSize} Begriffe in {groupSize} Gruppen mit je {groupSize} passenden
        Wörtern. Tippe {groupSize} an und prüfe. Nach vier Fehlversuchen ist Schluss.
      </p>

      {/* Solved groups collapse to labelled rows above the remaining tiles. */}
      {solutionRows.map((g) => (
        <div
          key={g.label}
          className={`k-conn-solved${board.solved.some((s) => s.label === g.label) ? " hit" : " miss"}`}
        >
          <div className="k-conn-solved-label">{g.label}</div>
          <div className="k-conn-solved-words">{g.words.join("  ·  ")}</div>
        </div>
      ))}

      {!done && (
        <>
          <div
            className="k-conn-grid"
            data-n={groupSize}
            style={{ gridTemplateColumns: `repeat(${groupSize}, 1fr)` }}
          >
            {board.tiles.map((w) => {
              const on = board.selected.includes(w);
              return (
                <button
                  key={w}
                  type="button"
                  className={`k-conn-tile${on ? " on" : ""}`}
                  onClick={() => toggle(w)}
                >
                  {w}
                </button>
              );
            })}
          </div>

          <div className="k-quiz-foot">
            <div
              className={`k-quiz-verdict ${
                footMsg?.startsWith("Treffer") ? "good" : footMsg === REPEAT_MSG ? "" : "bad"
              }`}
            >
              {footMsg ?? " "}
            </div>
            <div className="k-quiz-actions">
              <button type="button" className="k-conn-ghost" onClick={mix}>Mischen</button>
              {fresh && order.length > 1 && (
                <button type="button" className="k-conn-ghost" onClick={next}>Neue Wörter</button>
              )}
              <button
                type="button"
                className="k-conn-ghost"
                onClick={clearSel}
                disabled={board.selected.length === 0}
              >
                Auswahl löschen
              </button>
              <button
                type="button"
                className="k-quiz-btn"
                onClick={submit}
                disabled={board.selected.length !== groupSize || repeat}
              >
                Prüfen
              </button>
            </div>
          </div>
        </>
      )}

      {done && (
        <div className="k-quiz-foot">
          <div className={`k-quiz-verdict ${board.status === "won" ? "good" : "bad"}`}>
            {board.status === "won"
              ? board.mistakes === 0
                ? "Ohne einen Fehler gelöst!"
                : `Gelöst mit ${board.mistakes} ${board.mistakes === 1 ? "Fehler" : "Fehlern"}.`
              : `Vorbei. So hätten die ${countWord(puzzle.groups.length)} Gruppen ausgesehen.`}
          </div>
          <div className="k-quiz-actions">
            {showResults ? (
              <button type="button" className="k-quiz-btn" onClick={() => endLive() && showResults()}>
                Ergebnis &amp; Bestenliste →
              </button>
            ) : (
              <button type="button" className="k-quiz-btn" onClick={() => endLive() && next()}>
                Nochmal spielen
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
