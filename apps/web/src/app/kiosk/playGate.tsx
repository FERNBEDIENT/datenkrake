"use client";

// Badge gating for the kiosk games. A USB datamatrix scanner is wired as a keyboard
// wedge: it "types" the badge code as a fast burst of keystrokes ending in Enter.
// This provider listens globally for that burst, resolves the code to a player (or
// prompts once for a name on a new badge), and "arms" a single play-through. The
// GameGate around each game stays locked until armed; players without a badge use
// the visible guest button instead. After a run the score is recorded under the
// badge; to play again the player rescans — every round needs a fresh scan, which
// is what lets scores be stored and shown afterwards.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { GameResult } from "./gameComplete";
import { scannerChar } from "./scanKeys";

export type Player = { code: string; name: string };

export type SubmitResult = { ok: true; rank: number; entries: number };

export type LeaderboardEntry = {
  code: string;
  name: string | null;
  score: number;
  max: number | null;
  label: string;
  playedAt: string;
};
export type PlayerHistoryEntry = {
  game: string;
  score: number;
  max: number | null;
  label: string;
  playedAt: string;
};
export type Leaderboard = {
  game: string;
  top: LeaderboardEntry[];
  me: {
    code: string;
    name: string | null;
    rank: number;
    best: number;
    plays: number;
    history: PlayerHistoryEntry[];
  } | null;
};

type PlayCtx = {
  player: Player | null;
  // Increments on each valid scan that should start a run. A GameGate captures the
  // value at mount and only reacts to later increments, so a scan meant for one game
  // can't leak the player into the next tab.
  armedToken: number;
  // The gate marks itself busy while a game is on screen, so a stray mid-game scan
  // (e.g. a passer-by) doesn't pop the name dialog or restart the run.
  setBusy: (busy: boolean) => void;
  // Arm a run as the shared guest account (its own player row, code "guest"): scores
  // and seen-history count normally, just under "Gast". Started from the visible
  // guest button on the lock and result screens.
  playAsGuest: () => void;
  // `code` pins the score to the run's player; without it the current player is
  // used. Passing it explicitly makes a late submit (POST after the next scan
  // already switched players) land on the account that actually played the run.
  submitScore: (game: string, r: GameResult, code?: string) => Promise<SubmitResult | null>;
  fetchLeaderboard: (game: string, code?: string) => Promise<Leaderboard | null>;
};

// The shared guest account. A real player row so its scores and seen-history behave
// exactly like a badge holder's — it's just not tied to a scanned badge.
const GUEST: Player = { code: "guest", name: "Gast" };

const Ctx = createContext<PlayCtx | null>(null);

export function usePlayGate(): PlayCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlayGate must be used inside <PlayGateProvider>");
  return v;
}

// Wedge tuning: scanner keystrokes arrive within a few ms of each other; anything
// slower than this gap starts a fresh buffer, so the odd stray key can't accrete
// into a phantom code. Real codes are at least a couple of characters.
const BURST_GAP_MS = 120;
const MIN_CODE_LEN = 2;
// A name dialog nobody types into closes itself, so it doesn't greet the next visitor.
const NAME_IDLE_MS = 60_000;

function isEditable(el: EventTarget | null): boolean {
  const node = el as HTMLElement | null;
  if (!node) return false;
  const tag = node.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || node.isContentEditable;
}

export function PlayGateProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [armedToken, setArmedToken] = useState(0);
  // A scanned-but-unknown badge awaiting its one-time name entry.
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // `busy` lives in a ref so the keydown handler (bound once) always sees the latest
  // value without re-binding.
  const busyRef = useRef(false);
  const setBusy = useCallback((b: boolean) => {
    busyRef.current = b;
  }, []);

  const arm = useCallback((p: Player) => {
    setPlayer(p);
    setArmedToken((t) => t + 1);
  }, []);

  // Play as guest: make sure the shared guest row exists with a friendly name
  // (setPlayerName upserts, so this also fixes the name if a score created it first),
  // then arm a run. The name write is best-effort and doesn't block arming.
  const playAsGuest = useCallback(() => {
    void fetch("/kiosk/data/play/name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: GUEST.code, name: GUEST.name }),
    }).catch(() => {});
    arm(GUEST);
  }, [arm]);

  // Resolve a freshly scanned code: known badge → arm immediately; new badge → open
  // the name dialog (arming happens once the name is saved).
  const onScan = useCallback(
    async (code: string) => {
      try {
        const res = await fetch("/kiosk/data/play/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { code: string; name: string | null };
        if (data.name) {
          arm({ code: data.code, name: data.name });
        } else {
          setNameDraft("");
          setNameError(null);
          setPendingCode(data.code);
        }
      } catch {
        /* network blip — the player can just scan again */
      }
    },
    [arm],
  );

  // Global wedge listener. Groups fast keystroke bursts ending in Enter into a code.
  // Ignored while a text field is focused (so the name dialog can be typed into) or
  // while a game is mid-run.
  useEffect(() => {
    let buffer = "";
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      if (isEditable(e.target) || isEditable(document.activeElement)) return;
      if (busyRef.current) return;
      const now = performance.now();
      if (now - last > BURST_GAP_MS) buffer = "";
      last = now;
      if (e.key === "Enter") {
        const code = buffer.trim();
        buffer = "";
        if (code.length >= MIN_CODE_LEN) {
          e.preventDefault();
          void onScan(code);
        }
        return;
      }
      // Rebuilt from the physical key on a US layout, which is what the
      // scanner sends; e.key would be garbled by the box's German layout.
      const ch = scannerChar(e);
      if (ch !== null) buffer += ch;
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onScan]);

  // The name field has focus while the dialog is open, so the wedge listener above
  // skips its keys, and a badge scanned now (the next visitor, the dialog left
  // open) would be saved as the name. The field times its keystrokes the same way
  // and treats a fast burst ending in Enter as a scan. The on-screen keyboard
  // inserts text without keydowns and sends a lone Enter, so typing on it never
  // looks like a burst.
  const nameBurstRef = useRef({ buf: "", last: 0 });
  function onNameKey(e: React.KeyboardEvent<HTMLInputElement>) {
    const b = nameBurstRef.current;
    const now = performance.now();
    if (now - b.last > BURST_GAP_MS) b.buf = "";
    b.last = now;
    if (e.key === "Enter") {
      const code = b.buf.trim();
      b.buf = "";
      if (code.length >= MIN_CODE_LEN) {
        e.preventDefault();
        setPendingCode(null);
        void onScan(code);
      } else {
        void saveName();
      }
      return;
    }
    const ch = scannerChar(e);
    if (ch !== null) b.buf += ch;
  }

  useEffect(() => {
    if (pendingCode == null || saving) return;
    const t = window.setTimeout(() => setPendingCode(null), NAME_IDLE_MS);
    return () => clearTimeout(t);
  }, [pendingCode, nameDraft, saving]);

  async function saveName() {
    const name = nameDraft.trim();
    if (!pendingCode || name.length < 1) return;
    setSaving(true);
    setNameError(null);
    try {
      const res = await fetch("/kiosk/data/play/name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: pendingCode, name }),
      });
      if (!res.ok) {
        setNameError("Konnte nicht speichern. Nochmal versuchen.");
        return;
      }
      const data = (await res.json()) as { code: string; name: string };
      setPendingCode(null);
      arm({ code: data.code, name: data.name });
    } catch {
      setNameError("Keine Verbindung. Nochmal versuchen.");
    } finally {
      setSaving(false);
    }
  }

  const submitScore = useCallback(
    async (game: string, r: GameResult, code?: string): Promise<SubmitResult | null> => {
      const c = code ?? player?.code;
      if (!c) return null;
      try {
        const res = await fetch("/kiosk/data/play/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: c,
            game,
            score: r.score,
            max: r.max,
            label: r.label,
          }),
        });
        if (!res.ok) return null;
        return (await res.json()) as SubmitResult;
      } catch {
        return null;
      }
    },
    [player],
  );

  const fetchLeaderboard = useCallback(
    async (game: string, code?: string): Promise<Leaderboard | null> => {
      try {
        const qs = new URLSearchParams({ game });
        const c = code ?? player?.code;
        if (c) qs.set("code", c);
        const res = await fetch(`/kiosk/data/play/leaderboard?${qs.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return null;
        return (await res.json()) as Leaderboard;
      } catch {
        return null;
      }
    },
    [player],
  );

  return (
    <Ctx.Provider value={{ player, armedToken, setBusy, playAsGuest, submitScore, fetchLeaderboard }}>
      {children}
      {pendingCode != null && (
        <div className="k-scan-modal-scrim" role="dialog" aria-modal="true">
          <div className="k-scan-modal">
            <div className="k-scan-modal-h">Neuer Spieler</div>
            <p className="k-scan-modal-sub">
              Dieser Badge ist neu. Gib einen Namen für die Bestenliste ein.
            </p>
            <input
              className="k-scan-input"
              autoFocus
              value={nameDraft}
              maxLength={40}
              placeholder="Name"
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={onNameKey}
            />
            {nameError && <div className="k-scan-error">{nameError}</div>}
            <div className="k-scan-modal-actions">
              <button
                type="button"
                className="k-scan-cancel"
                onClick={() => setPendingCode(null)}
                disabled={saving}
              >
                Abbrechen
              </button>
              <button
                type="button"
                className="k-scan-save"
                onClick={() => void saveName()}
                disabled={saving || nameDraft.trim().length < 1}
              >
                {saving ? "Speichert…" : "Speichern"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
