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

function Glyph({ d, viewBox }: { d: string; viewBox?: string }) {
  return (
    <svg viewBox={viewBox ?? "0 0 24 24"} aria-hidden="true">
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

// ---------------------------------------------------------------------------
// Fake Home-Assistant settings page. The navigation rows below are an exact
// copy of HA's config dashboard (same German labels, descriptions, MDI icons
// and brand colours, in the same grouping) so it feels native — see
// homeassistant/frontend/src/panels/config/ha-panel-config.ts (configSections)
// and ha-config-dashboard.ts. The repairs and updates are made up for fun and
// nod to what the kiosk actually does (thumbnails, sponsors, clickbait …).
// ---------------------------------------------------------------------------

// MDI / brand icon paths used by the settings rows. Verbatim from @mdi/js,
// matching the icons HA assigns each config section.
const SI = {
  // chevron in the trailing slot + the community-tip lightbulb
  chevron: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  lightbulb:
    "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21M12,4A5,5 0 0,1 17,9C17,11.05 15.95,12.5 14.5,13.45L14,13.81V16H10V13.81L9.5,13.45C8.05,12.5 7,11.05 7,9A5,5 0 0,1 12,4Z",
  // repairs / updates
  update:
    "M21,10.12H14.22L16.96,7.3C14.23,4.6 9.81,4.5 7.08,7.2C4.35,9.91 4.35,14.28 7.08,17C9.81,19.7 14.23,19.7 16.96,17C18.32,15.65 19,14.08 19,12.1H21C21,14.08 20.12,16.65 18.36,18.39C14.85,21.87 9.15,21.87 5.64,18.39C2.14,14.92 2.11,9.28 5.62,5.81C9.13,2.34 14.76,2.34 18.27,5.81L21,3V10.12M12.5,8V12.25L16,14.33L15.28,15.54L11,13V8H12.5Z",
  homeAssistant:
    "M21.8,13H20V21H13V17.67L15.79,14.88L16.5,15C17.66,15 18.6,14.06 18.6,12.9C18.6,11.74 17.66,10.8 16.5,10.8A2.1,2.1 0 0,0 14.4,12.9L14.5,13.61L13,15.13V9.65C13.66,9.29 14.1,8.6 14.1,7.8A2.1,2.1 0 0,0 12,5.7A2.1,2.1 0 0,0 9.9,7.8C9.9,8.6 10.34,9.29 11,9.65V15.13L9.5,13.61L9.6,12.9A2.1,2.1 0 0,0 7.5,10.8A2.1,2.1 0 0,0 5.4,12.9A2.1,2.1 0 0,0 7.5,15L8.21,14.88L11,17.67V21H4V13H2.25C1.83,13 1.42,13 1.42,12.79C1.43,12.57 1.85,12.15 2.28,11.72L11,3C11.33,2.67 11.67,2.33 12,2.33C12.33,2.33 12.67,2.67 13,3L17,7V6H19V9L21.78,11.78C22.18,12.18 22.59,12.59 22.6,12.8C22.6,13 22.2,13 21.8,13M7.5,12A0.9,0.9 0 0,1 8.4,12.9A0.9,0.9 0 0,1 7.5,13.8A0.9,0.9 0 0,1 6.6,12.9A0.9,0.9 0 0,1 7.5,12M16.5,12C17,12 17.4,12.4 17.4,12.9C17.4,13.4 17,13.8 16.5,13.8A0.9,0.9 0 0,1 15.6,12.9A0.9,0.9 0 0,1 16.5,12M12,6.9C12.5,6.9 12.9,7.3 12.9,7.8C12.9,8.3 12.5,8.7 12,8.7C11.5,8.7 11.1,8.3 11.1,7.8C11.1,7.3 11.5,6.9 12,6.9Z",
  console:
    "M13,19V16H21V19H13M8.5,13L2.47,7H6.71L11.67,11.95C12.25,12.54 12.25,13.5 11.67,14.07L6.74,19H2.5L8.5,13Z",
  image:
    "M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z",
  cash:
    "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z",
  coffee:
    "M2,21V19H20V21H2M20,8V5H18V8H20M20,3A2,2 0 0,1 22,5V8A2,2 0 0,1 20,10H18V13A4,4 0 0,1 14,17H8A4,4 0 0,1 4,13V3H20Z",
  alert:
    "M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16",
  // config-section nav rows (exact HA assignments)
  cloudLock:
    "M14.2 14.5V14.74C13.5 15.34 13 16.24 13 17.2V20H6.5C5 20 3.69 19.5 2.61 18.43C1.54 17.38 1 16.09 1 14.58C1 13.28 1.39 12.12 2.17 11.1S4 9.43 5.25 9.15C5.67 7.62 6.5 6.38 7.75 5.43S10.42 4 12 4C13.95 4 15.6 4.68 16.96 6.04C18.08 7.16 18.73 8.5 18.93 10C16.36 10.04 14.2 12.08 14.2 14.5M23 17.3V20.8C23 21.4 22.4 22 21.7 22H16.2C15.6 22 15 21.4 15 20.7V17.2C15 16.6 15.6 16 16.2 16V14.5C16.2 13.1 17.6 12 19 12S21.8 13.1 21.8 14.5V16C22.4 16 23 16.6 23 17.3M20.5 14.5C20.5 13.7 19.8 13.2 19 13.2S17.5 13.7 17.5 14.5V16H20.5V14.5Z",
  devices:
    "M3 6H21V4H3C1.9 4 1 4.9 1 6V18C1 19.1 1.9 20 3 20H7V18H3V6M13 12H9V13.78C8.39 14.33 8 15.11 8 16C8 16.89 8.39 17.67 9 18.22V20H13V18.22C13.61 17.67 14 16.88 14 16S13.61 14.33 13 13.78V12M11 17.5C10.17 17.5 9.5 16.83 9.5 16S10.17 14.5 11 14.5 12.5 15.17 12.5 16 11.83 17.5 11 17.5M22 8H16C15.5 8 15 8.5 15 9V19C15 19.5 15.5 20 16 20H22C22.5 20 23 19.5 23 19V9C23 8.5 22.5 8 22 8M21 18H17V10H21V18Z",
  robot:
    "M12,2A2,2 0 0,1 14,4C14,4.74 13.6,5.39 13,5.73V7H14A7,7 0 0,1 21,14H22A1,1 0 0,1 23,15V18A1,1 0 0,1 22,19H21V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V19H2A1,1 0 0,1 1,18V15A1,1 0 0,1 2,14H3A7,7 0 0,1 10,7H11V5.73C10.4,5.39 10,4.74 10,4A2,2 0 0,1 12,2M7.5,13A2.5,2.5 0 0,0 5,15.5A2.5,2.5 0 0,0 7.5,18A2.5,2.5 0 0,0 10,15.5A2.5,2.5 0 0,0 7.5,13M16.5,13A2.5,2.5 0 0,0 14,15.5A2.5,2.5 0 0,0 16.5,18A2.5,2.5 0 0,0 19,15.5A2.5,2.5 0 0,0 16.5,13Z",
  sofa:
    "M12.5 7C12.5 5.89 13.39 5 14.5 5H18C19.1 5 20 5.9 20 7V9.16C18.84 9.57 18 10.67 18 11.97V14H12.5V7M6 11.96V14H11.5V7C11.5 5.89 10.61 5 9.5 5H6C4.9 5 4 5.9 4 7V9.15C5.16 9.56 6 10.67 6 11.96M20.66 10.03C19.68 10.19 19 11.12 19 12.12V15H5V12C5 10.9 4.11 10 3 10S1 10.9 1 12V17C1 18.1 1.9 19 3 19V21H5V19H19V21H21V19C22.1 19 23 18.1 23 17V12C23 10.79 21.91 9.82 20.66 10.03Z",
  puzzle:
    "M20.5,11H19V7C19,5.89 18.1,5 17,5H13V3.5A2.5,2.5 0 0,0 10.5,1A2.5,2.5 0 0,0 8,3.5V5H4A2,2 0 0,0 2,7V10.8H3.5C5,10.8 6.2,12 6.2,13.5C6.2,15 5,16.2 3.5,16.2H2V20A2,2 0 0,0 4,22H7.8V20.5C7.8,19 9,17.8 10.5,17.8C12,17.8 13.2,19 13.2,20.5V22H17A2,2 0 0,0 19,20V16H20.5A2.5,2.5 0 0,0 23,13.5A2.5,2.5 0 0,0 20.5,11Z",
  dashboard: "M13,3V9H21V3M13,21H21V11H13M3,21H11V15H3M3,13H11V3H3V13Z",
  microphone:
    "M12,2A3,3 0 0,1 15,5V11A3,3 0 0,1 12,14A3,3 0 0,1 9,11V5A3,3 0 0,1 12,2M19,11C19,14.53 16.39,17.44 13,17.93V21H11V17.93C7.61,17.44 5,14.53 5,11H7A5,5 0 0,0 12,16A5,5 0 0,0 17,11H19Z",
  matter:
    "M7.228375 6.41685c0.98855 0.80195 2.16365 1.3412 3.416275 1.56765V1.30093l1.3612 -0.7854275 1.360125 0.7854275V7.9845c1.252875 -0.226675 2.4283 -0.765875 3.41735 -1.56765l2.471225 1.4293c-4.019075 3.976275 -10.490025 3.976275 -14.5091 0l2.482925 -1.4293Zm3.00335 17.067575c1.43325 -5.47035 -1.8052 -11.074775 -7.2604 -12.564675v2.859675c1.189125 0.455 2.244125 1.202875 3.0672 2.174275L0.25 19.2955v1.5719l1.3611925 0.781175L7.39865 18.3068c0.430175 1.19825 0.550625 2.48575 0.35015 3.743l2.482925 1.434625ZM21.034 10.91975c-5.452225 1.4932 -8.6871 7.09635 -7.254025 12.564675l2.47655 -1.43035c-0.200025 -1.257275 -0.079575 -2.544675 0.35015 -3.743025l5.7832 3.337525L23.75 20.86315V19.2955L17.961475 15.9537c0.8233 -0.97115 1.878225 -1.718975 3.0672 -2.174275l0.005325 -2.859675Z",
  bluetooth:
    "M14.88,16.29L13,18.17V14.41M13,5.83L14.88,7.71L13,9.58M17.71,7.71L12,2H11V9.58L6.41,5L5,6.41L10.59,12L5,17.58L6.41,19L11,14.41V22H12L17.71,16.29L13.41,12L17.71,7.71Z",
  nfc:
    "M18,6H13A2,2 0 0,0 11,8V10.28C10.41,10.62 10,11.26 10,12A2,2 0 0,0 12,14C13.11,14 14,13.1 14,12C14,11.26 13.6,10.62 13,10.28V8H16V16H8V8H10V6H8L6,6V18H18M20,20H4V4H20M20,2H4A2,2 0 0,0 2,4V20A2,2 0 0,0 4,22H20C21.11,22 22,21.1 22,20V4C22,2.89 21.11,2 20,2Z",
  account:
    "M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z",
  cog: "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z",
  hammer:
    "M2 19.63L13.43 8.2L12.72 7.5L14.14 6.07L12 3.89C13.2 2.7 15.09 2.7 16.27 3.89L19.87 7.5L18.45 8.91H21.29L22 9.62L18.45 13.21L17.74 12.5V9.62L16.27 11.04L15.56 10.33L4.13 21.76L2 19.63Z",
  info: "M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z",
} as const;

type SetItem = {
  d: string;
  color: string;
  viewBox?: string;
  title: string;
  sub: string;
};

// Repairs — fake, but in the kiosk's voice. Meta jokes about being a verkleidete
// data-mining machine on a touch-TV at a convention.
const REPAIRS: SetItem[] = [
  { d: SI.account, color: "#5C6BC0", title: "Besucher tippt seit 4 Minuten auf einen Touchscreen ohne Funktion", sub: "Vor 4 Minuten von Anwesenheits-Sensor" },
  { d: SI.nfc, color: "#E48629", title: "47 Fingerabdrücke auf dem Display – Reinigung empfohlen", sub: "Vor 1 Stunde von Touch-Hygiene-Wächter" },
  { d: SI.alert, color: "#D32F2F", title: "Server hat heute Nacht wieder den Arbeitsspeicher gegessen (OOM)", sub: "Vor 6 Stunden von Hunger-Sensor" },
  { d: SI.hammer, color: "#F39C12", title: "Diese Reparatur lässt sich nicht reparieren", sub: "Vor 1 Tag von Reparatur-Reparatur" },
];

// Updates — names that sound exactly like real HA add-ons / integrations but
// are nonsense; user-curated set.
const UPDATES: SetItem[] = [
  { d: SI.bluetooth, color: "#16A085", title: "Zigbee2Drama", sub: "Zigbee2Drama 1.8.0" },
  { d: SI.cloudLock, color: "#67B279", title: "AdGuard Home", sub: "AdGuard Home 0.107.0 – blockiert die SponsorBlock-Blocker" },
  { d: SI.devices, color: "#2196F3", title: "Samba Share", sub: "Samba 12.3.0 – teilt nichts, tanzt nur" },
  { d: SI.info, color: "#F5A623", title: "DuckDNS", sub: "DuckDNS 1.16.0 – macht NAT, NAT, NAT… Ente" },
  { d: SI.bluetooth, color: "#1B69B6", title: "Z-Wave JS", sub: "Z-Wave JS 3.4.0 – winkt zurück (Z-Wink)" },
  { d: SI.dashboard, color: "#607D8B", title: "Demo-Modus für die Messe", sub: "Demo-Modus 1.0.0 – läuft seit 9 h ohne Pause" },
  { d: SI.cloudLock, color: "#8E24AA", title: "Backup auf Vertrauensbasis", sub: "Trust-Based Backup 2.2.0 – sichert nichts, glaubt an dich" },
  { d: SI.image, color: "#7B1FA2", title: "Thumbnail-Gesichts-TÜV", sub: "Gesichts-TÜV 1.5.0 – prüft Augenbrauenhöhe und Schock-Faktor" },
];

// Navigation rows — EXACT copy of HA's configSections (labels/descriptions from
// the German UI, icons + brand colours from ha-panel-config.ts). Grouped into
// cards exactly as ha-config-dashboard renders them.
const NAV_GROUPS: SetItem[][] = [
  [
    { d: SI.cloudLock, color: "#3B808E", title: "Home Assistant Cloud", sub: "Steuerung deines Zuhauses von unterwegs und Integration mit Alexa und Google Assistant" },
    { d: SI.devices, color: "#0D47A1", title: "Geräte & Dienste", sub: "Integrationen, Geräte, Entitäten und Helfer" },
    { d: SI.robot, color: "#518C43", title: "Automationen & Szenen", sub: "Automationen, Szenen, Skripte und Blueprints" },
    { d: SI.sofa, color: "#E48629", title: "Bereiche, Labels & Zonen", sub: "Orte in und an deinem Haus verwalten" },
    { d: SI.puzzle, color: "#F1C447", title: "Apps", sub: "Zusätzliche Anwendungen neben Home Assistant ausführen" },
    { d: SI.dashboard, color: "#B1345C", title: "Dashboards", sub: "Die Interaktion mit deinem Zuhause organisieren" },
    { d: SI.microphone, color: "#3263C3", title: "Sprachassistenten", sub: "Deine Sprachassistenten verwalten" },
  ],
  [
    { d: SI.matter, color: "#2458B3", viewBox: "0 1 24 24", title: "Matter", sub: "Herstellerübergreifender Smarthome-Standard" },
    { d: SI.bluetooth, color: "#0082FC", title: "Bluetooth", sub: "Lokale Gerätekonnektivität" },
    { d: SI.nfc, color: "#616161", title: "Tags", sub: "NFC-Tags und QR-Codes einrichten" },
  ],
  [
    { d: SI.account, color: "#5A87FA", title: "Personen", sub: "Den Zugriff auf dein Zuhause verwalten" },
    { d: SI.cog, color: "#301ABE", title: "System", sub: "Backups erstellen, Protokolle prüfen oder dein System neu starten" },
    { d: SI.hammer, color: "#7A5AA6", title: "Entwicklerwerkzeuge", sub: "Erweiterte Werkzeuge zur Prüfung und Fehlersuche in deinem System" },
    { d: SI.info, color: "#4A5963", title: "Über", sub: "Versionsinformationen, Credits und mehr" },
  ],
];

// Total badge HA would show on the settings sidebar item: repairs + updates.
export const SETTINGS_PENDING = REPAIRS.length + UPDATES.length;

function SettingsRow({ item }: { item: SetItem }) {
  return (
    <div className="k-set-row">
      <span className="k-set-ico" style={{ background: item.color }}>
        <Glyph d={item.d} viewBox={item.viewBox} />
      </span>
      <span className="k-set-text">
        <span className="k-set-title">{item.title}</span>
        <span className="k-set-sub">{item.sub}</span>
      </span>
      <span className="k-set-chev"><Glyph d={SI.chevron} /></span>
    </div>
  );
}

// Rendered inside the kiosk's normal content area, so the sidebar and top app
// bar stay exactly as on every other view — only the body is the HA settings
// page. Mirrors ha-config-dashboard: alert cards (repairs, updates) on top,
// then the navigation cards, then the community tip.
export function SettingsBody() {
  return (
    <div className="k-set-page">
      <section className="k-set-card">
        <a className="k-set-card-h" href="#" onClick={(e) => e.preventDefault()}>
          <span>{REPAIRS.length} {REPAIRS.length === 1 ? "Reparatur" : "Reparaturen"}</span>
          <Glyph d={SI.chevron} />
        </a>
        {REPAIRS.map((r) => <SettingsRow key={r.title} item={r} />)}
      </section>

      <section className="k-set-card">
        <a className="k-set-card-h" href="#" onClick={(e) => e.preventDefault()}>
          <span>{UPDATES.length} Updates</span>
          <Glyph d={SI.chevron} />
        </a>
        {UPDATES.map((u) => <SettingsRow key={u.title} item={u} />)}
      </section>

      {NAV_GROUPS.map((group, i) => (
        <section className="k-set-card" key={i}>
          {group.map((it) => <SettingsRow key={it.title} item={it} />)}
        </section>
      ))}

      <p className="k-set-tip">
        <span className="k-set-tip-ico"><Glyph d={SI.lightbulb} /></span>
        <span className="k-set-tip-prefix">Tipp!</span>
        <span className="k-set-tip-text">
          {" "}Werde Teil der Community in unseren{" "}
          <a href="#" onClick={(e) => e.preventDefault()}>Foren</a>, per{" "}
          <a href="#" onClick={(e) => e.preventDefault()}>Soziale Medien</a>,{" "}
          <a href="#" onClick={(e) => e.preventDefault()}>Chat</a>,{" "}
          <a href="#" onClick={(e) => e.preventDefault()}>Blog</a> oder{" "}
          <a href="#" onClick={(e) => e.preventDefault()}>Newsletter</a>.
        </span>
      </p>
    </div>
  );
}
