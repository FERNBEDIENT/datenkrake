"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Activity } from "@/lib/api";
import { fmtRelative } from "@/lib/fmt";

// MDI paths (same icon set as the rest of the kiosk chrome).
const P = {
  bell:
    "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21H14Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  rename:
    "M18,17H10.5L12.5,15H18M6,17V14.5L14.88,5.62C15.07,5.43 15.39,5.43 15.58,5.62L17.37,7.41C17.56,7.6 17.56,7.92 17.37,8.11L8.47,17H6M3,21H21V19H3V21Z",
  image:
    "M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z",
  video:
    "M17,10.5V7A1,1 0 0,0 16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5Z",
};

const KIND: Record<Activity["kind"], { label: string; cls: string; icon: string }> = {
  video: { label: "Neues Video", cls: "video", icon: P.video },
  title: { label: "Titel geändert", cls: "title", icon: P.rename },
  thumbnail: { label: "Thumbnail geändert", cls: "thumb", icon: P.image },
};

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// Mirror the kiosk video page: turn a stored thumbnail path into a browser URL.
function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

function ActivityItem({ a }: { a: Activity }) {
  const k = KIND[a.kind];
  return (
    <Link href={`/kiosk/v/${a.video_id}`} className="k-note">
      <span className={`k-note-ico ${k.cls}`}>
        <Glyph d={k.icon} />
      </span>
      <span className="k-note-body">
        <span className="k-note-kind">{k.label}</span>
        {a.kind === "thumbnail" ? (
          <span className="k-note-thumb">
            <img src={thumbHref(a.detail)} alt="" loading="lazy" />
          </span>
        ) : (
          <span className="k-note-detail">{a.kind === "title" ? `„${a.detail}"` : a.detail}</span>
        )}
        <span className="k-note-meta">
          {a.channel_title ?? a.channel_id} · {fmtRelative(a.first_seen_at)}
        </span>
      </span>
    </Link>
  );
}

export function NotificationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [items, setItems] = useState<Activity[] | null>(null);
  const [error, setError] = useState(false);

  // Fetch (or refresh) the activity feed each time the drawer is opened, so a wall
  // display always shows what's happened since it was last looked at.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(false);
    fetch("/kiosk/data/changes?limit=60", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { activity: Activity[] }) => {
        if (!cancelled) setItems(d.activity ?? []);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Close on Escape, like HA's dialogs.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`k-scrim ${open ? "open" : ""}`} onClick={onClose}>
      <aside
        className={`k-drawer ${open ? "open" : ""}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Benachrichtigungen"
        aria-hidden={!open}
      >
        <header className="k-drawer-h">
          <span className="k-drawer-ico"><Glyph d={P.bell} /></span>
          <span className="k-drawer-title">Benachrichtigungen</span>
          {items && items.length > 0 && <span className="k-drawer-count">{items.length}</span>}
          <button type="button" className="k-icon-btn" aria-label="Schließen" onClick={onClose}>
            <Glyph d={P.close} />
          </button>
        </header>
        <p className="k-drawer-sub">Neue Videos und nachträglich geänderte Titel & Thumbnails</p>
        <div className="k-drawer-body">
          {error ? (
            <p className="k-drawer-empty">Aktivität konnte nicht geladen werden.</p>
          ) : items === null ? (
            <p className="k-drawer-empty">Lädt …</p>
          ) : items.length === 0 ? (
            <p className="k-drawer-empty">Noch keine Aktivität erfasst.</p>
          ) : (
            <div className="k-notes">
              {items.map((a, i) => (
                <ActivityItem key={`${a.kind}-${a.video_id}-${a.first_seen_at}-${i}`} a={a} />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export function AccountDialog({
  open,
  onClose,
  channelCount,
}: {
  open: boolean;
  onClose: () => void;
  channelCount: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const rows: Array<[string, string]> = [
    ["Beobachtet", "Öffentliche YouTube-Kanäle der deutschen Smart-Home-Szene"],
    ["Kanäle", `${channelCount} live verfolgt`],
    ["Erfasst", "Titel · Thumbnails · Aufrufe · Kommentare · Transkripte"],
    ["Takt", "Heiße Videos alle 5 Minuten, der Rest seltener"],
    ["Verfahren", "Anonyme InnerTube-Abfragen, keine Anmeldung"],
    ["Stack", "Node · TypeScript · PostgreSQL"],
    ["Anzeige", "Öffentliche Kiosk-Ansicht ohne Login"],
  ];

  return (
    <div className={`k-scrim center ${open ? "open" : ""}`} onClick={onClose}>
      <div
        className={`k-dialog ${open ? "open" : ""}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Über dieses Projekt"
        aria-hidden={!open}
      >
        <header className="k-dialog-h">
          <span className="k-dialog-avatar">D</span>
          <span className="k-dialog-hh">
            <span className="k-dialog-title">datenkrake</span>
            <span className="k-dialog-sub">Über dieses Projekt</span>
          </span>
          <button type="button" className="k-icon-btn" aria-label="Schließen" onClick={onClose}>
            <Glyph d={P.close} />
          </button>
        </header>
        <p className="k-dialog-lead">
          Ein Data-Mining-Projekt, das öffentlich sichtbare YouTube-Daten der Smart-Home-Szene
          sammelt und auswertet — Reichweite, Titel- und Thumbnail-Tests, Kommentare und die
          Sprache der Videos.
        </p>
        <dl className="k-dialog-dl">
          {rows.map(([k, v]) => (
            <div className="k-dialog-row" key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="k-dialog-foot">
          Es werden ausschließlich öffentlich abrufbare Daten erfasst. Keine personenbezogene
          Anmeldung, keine privaten Inhalte.
        </p>
      </div>
    </div>
  );
}
