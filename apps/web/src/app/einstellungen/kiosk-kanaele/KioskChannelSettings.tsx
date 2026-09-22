"use client";

// Kiosk channel visibility editor. The operator ticks the channels the public
// kiosk may show; "Speichern" POSTs the selected ids to the API (via the local
// route handler, since the API isn't browser-reachable). Mirrors the sponsor
// whitelist editor: state is the set of visible ids, and we track the last-saved
// set so the page can show unsaved changes and disable the button when nothing
// changed. Keyed by channel id, not title — titles collide and get renamed.

import { useMemo, useState } from "react";
import type { KioskChannelConfigItem } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { thumbHref } from "@/lib/thumbs";

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function label(c: KioskChannelConfigItem): string {
  return c.title ?? c.handle ?? c.id;
}

export function KioskChannelSettings({ initial }: { initial: KioskChannelConfigItem[] }) {
  const initialVisible = useMemo(
    () => new Set(initial.filter((c) => c.visible).map((c) => c.id)),
    [initial],
  );
  const [visible, setVisible] = useState<Set<string>>(() => new Set(initialVisible));
  const [saved, setSaved] = useState<Set<string>>(() => new Set(initialVisible));
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");

  const dirty = !sameSet(visible, saved);
  const visibleCount = visible.size;

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return initial;
    return initial.filter(
      (c) =>
        label(c).toLowerCase().includes(q) ||
        (c.handle ?? "").toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q),
    );
  }, [initial, filter]);

  function toggle(id: string) {
    setStatus("idle");
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Bulk actions operate on the currently filtered view, so they compose with search.
  function setMany(on: boolean) {
    setStatus("idle");
    setVisible((prev) => {
      const next = new Set(prev);
      for (const c of shown) {
        if (on) next.add(c.id);
        else next.delete(c.id);
      }
      return next;
    });
  }

  async function save() {
    setStatus("saving");
    try {
      const res = await fetch("/einstellungen/kiosk-kanaele/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible: [...visible] }),
      });
      if (!res.ok) throw new Error(`save failed: ${res.status}`);
      setSaved(new Set(visible));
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
          placeholder="Kanal suchen…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="sp-cfg-search"
        />
        <button type="button" onClick={() => setMany(true)}>Alle an</button>
        <button type="button" onClick={() => setMany(false)}>Alle aus</button>
        <span className="sp-cfg-count">
          {visibleCount} im Kiosk sichtbar
          {visibleCount === 0 && (
            <span className="sp-cfg-warn"> · der Kiosk zeigt dann gar keine Kanäle</span>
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
        {shown.map((c) => {
          const on = visible.has(c.id);
          return (
            <label key={c.id} className={`sp-cfg-item${on ? " on" : ""}`}>
              <input type="checkbox" checked={on} onChange={() => toggle(c.id)} />
              {c.avatarPath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="sp-cfg-avatar" src={thumbHref(c.avatarPath)} alt="" />
              ) : (
                <span className="sp-cfg-avatar" />
              )}
              <span className="sp-cfg-name">{label(c)}</span>
              <span className="sp-cfg-n" title="Abonnenten · erfasste Videos">
                {c.subscribers != null ? `${fmtShort(c.subscribers)} Abos` : "—"}
                {" · "}
                {fmtNum(c.trackedVideos)} Videos
              </span>
            </label>
          );
        })}
        {shown.length === 0 && <p className="empty">Kein Kanal passt zu „{filter}".</p>}
      </div>
    </div>
  );
}
