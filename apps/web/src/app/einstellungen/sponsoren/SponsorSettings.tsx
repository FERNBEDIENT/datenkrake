"use client";

// Sponsor whitelist editor. The operator ticks the brands the kiosk sponsor quiz
// may use; "Speichern" POSTs the selected names to the API (via the local route
// handler, since the API isn't browser-reachable). State is the set of enabled
// names; we track the last-saved set so the page can show unsaved changes and
// disable the button when nothing changed.

import { useMemo, useState } from "react";
import type { SponsorConfigItem } from "@/lib/api";

const MIN_ACTIVE = 4; // a round needs four options, so warn below this

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

export function SponsorSettings({ initial }: { initial: SponsorConfigItem[] }) {
  const initialEnabled = useMemo(
    () => new Set(initial.filter((s) => s.enabled).map((s) => s.name)),
    [initial],
  );
  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(initialEnabled));
  const [saved, setSaved] = useState<Set<string>>(() => new Set(initialEnabled));
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");

  const dirty = !sameSet(enabled, saved);
  const activeCount = enabled.size;

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? initial.filter((s) => s.name.toLowerCase().includes(q)) : initial;
  }, [initial, filter]);

  function toggle(name: string) {
    setStatus("idle");
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  // Bulk actions operate on the currently filtered view, so they compose with search.
  function setMany(on: boolean) {
    setStatus("idle");
    setEnabled((prev) => {
      const next = new Set(prev);
      for (const s of shown) {
        if (on) next.add(s.name);
        else next.delete(s.name);
      }
      return next;
    });
  }

  async function save() {
    setStatus("saving");
    try {
      const res = await fetch("/einstellungen/sponsoren/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: [...enabled] }),
      });
      if (!res.ok) throw new Error(`save failed: ${res.status}`);
      setSaved(new Set(enabled));
      setStatus("ok");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="sp-cfg">
      <div className="sp-cfg-bar">
        <input
          type="search"
          placeholder="Marke suchen…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="sp-cfg-search"
        />
        <button type="button" onClick={() => setMany(true)}>Alle an</button>
        <button type="button" onClick={() => setMany(false)}>Alle aus</button>
        <span className="sp-cfg-count">
          {activeCount} aktiv
          {activeCount < MIN_ACTIVE && (
            <span className="sp-cfg-warn"> · mind. {MIN_ACTIVE} für volle Runden</span>
          )}
        </span>
        <div className="sp-cfg-save">
          {status === "ok" && !dirty && <span className="sp-cfg-ok">Gespeichert.</span>}
          {status === "error" && <span className="sp-cfg-err">Fehler beim Speichern.</span>}
          <button type="button" className="primary" onClick={save} disabled={!dirty || status === "saving"}>
            {status === "saving" ? "Speichert…" : "Speichern"}
          </button>
        </div>
      </div>

      <div className="sp-cfg-grid">
        {shown.map((s) => {
          const on = enabled.has(s.name);
          return (
            <label key={s.name} className={`sp-cfg-item${on ? " on" : ""}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(s.name)} />
              <span className="sp-cfg-name">{s.name}</span>
              <span className="sp-cfg-n" title="analysierte Videos mit dieser Marke">
                {s.videoCount > 0 ? `${s.videoCount} Videos` : "—"}
              </span>
            </label>
          );
        })}
        {shown.length === 0 && <p className="empty">Keine Marke passt zu „{filter}".</p>}
      </div>
    </div>
  );
}
