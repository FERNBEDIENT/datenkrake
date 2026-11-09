"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Activity, ChannelRow } from "@/lib/api";
import { fmtAgo } from "@/lib/fmt";
import { SettingsSection } from "./KioskSettingsSections";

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

export function Glyph({ d, viewBox }: { d: string; viewBox?: string }) {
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
          {a.channel_title ?? a.channel_id} · {fmtAgo(a.first_seen_at)}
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
          sammelt und auswertet: Reichweite, Titel- und Thumbnail-Tests, Kommentare und die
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
export const SI = {
  // chevron in the trailing slot + the community-tip lightbulb
  chevron: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  // dialog close (X) + "learn more" open-in-new, verbatim from @mdi/js
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  openInNew:
    "M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z",
  // mdiLightbulbOutline — HA's ha-tip uses the outline bulb, not the filled one
  lightbulb:
    "M12,2A7,7 0 0,1 19,9C19,11.38 17.81,13.47 16,14.74V17A1,1 0 0,1 15,18H9A1,1 0 0,1 8,17V14.74C6.19,13.47 5,11.38 5,9A7,7 0 0,1 12,2M9,21V20H15V21A1,1 0 0,1 14,22H10A1,1 0 0,1 9,21M12,4A5,5 0 0,0 7,9C7,11.05 8.23,12.81 10,13.58V16H14V13.58C15.77,12.81 17,11.05 17,9A5,5 0 0,0 12,4Z",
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
  train:
    "M12,2C8,2 4,2.5 4,6V15.5A3.5,3.5 0 0,0 7.5,19L6,20.5V21H8.23L10.23,19H14L16,21H18V20.5L16.5,19A3.5,3.5 0 0,0 20,15.5V6C20,2.5 16.42,2 12,2M7.5,17A1.5,1.5 0 0,1 6,15.5A1.5,1.5 0 0,1 7.5,14A1.5,1.5 0 0,1 9,15.5A1.5,1.5 0 0,1 7.5,17M11,10H6V6H11V10M13,10V6H18V10H13M16.5,17A1.5,1.5 0 0,1 15,15.5A1.5,1.5 0 0,1 16.5,14A1.5,1.5 0 0,1 18,15.5A1.5,1.5 0 0,1 16.5,17Z",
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
  rodent:
    "M21.33 17.39C22.73 18.66 21.8 21 19.92 21H11.06C8.25 21 6 18.75 6 15.94V15.89C3.7 15.42 2 13.41 2 11C2 8.25 4.22 6 7 6H9.5C9.8 6 10 5.77 10 5.5S9.8 5 9.5 5H7V3H9.5C10.88 3 12 4.13 12 5.5C12 6.89 10.88 8 9.5 8H7C5.34 8 4 9.33 4 11C4 12.37 4.92 13.5 6.14 13.87C6.7 11.67 8.67 10 11.06 10C11.86 10 12.66 10.22 13.36 10.55C11.95 11.34 11 12.8 11 14.5C11 15.75 11.5 16.87 12.33 17.67L13.03 16.97C12.38 16.36 12 15.47 12 14.5C12 11.91 14.34 11 15.5 11C17.58 11 19.45 12.89 18.94 15.23L21.33 17.39M18 19C18.56 19 19 18.56 19 18S18.56 17 18 17 17 17.44 17 18 17.44 19 18 19Z",
  zwave:
    "M16.3,10.58C13.14,10.58 10.6,13.13 10.6,16.28C10.6,19.43 13.15,22 16.3,22C19.45,22 22,19.43 22,16.28C22,13.13 19.45,10.58 16.3,10.58M18,19.08H13.19L15.81,15H13.31L14.4,13.23H19.18L16.63,17.28H19.18L18,19.08M16.3,3.93V2C8.41,2 2,8.42 2,16.31H3.92C3.94,9.46 9.5,3.93 16.3,3.93M16.3,7.74V5.82C10.5,5.82 5.81,10.53 5.81,16.31H7.73C7.75,11.58 11.59,7.74 16.3,7.74",
  // mdiSnowflake — mobile-AC / "Porta Split" repair
  snowflake:
    "M20.79,13.95L18.46,14.57L16.46,13.44V10.56L18.46,9.43L20.79,10.05L21.31,8.12L19.54,7.65L20,5.88L18.07,5.36L17.45,7.69L15.45,8.82L13,7.38V5.12L14.71,3.41L13.29,2L12,3.29L10.71,2L9.29,3.41L11,5.12V7.38L8.5,8.82L6.5,7.69L5.88,5.36L3.95,5.88L4.41,7.65L2.64,8.12L3.16,10.05L5.5,9.43L7.5,10.56V13.45L5.5,14.58L3.16,13.96L2.64,15.89L4.41,16.36L3.95,18.12L5.88,18.64L6.5,16.31L8.5,15.18L11,16.62V18.88L9.29,20.59L10.71,22L12,20.71L13.29,22L14.71,20.59L13,18.88V16.62L15.45,15.18L17.45,16.31L18.07,18.64L20,18.12L19.54,16.35L21.31,15.88L20.79,13.95Z",
  // ---- additional icons used by the full settings sub-pages ----
  arrowLeft: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  power:
    "M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13",
  shape:
    "M11,13.5V21.5H3V13.5H11M9,15.5H5V19.5H9V15.5M12,2L17.5,11H6.5L12,2M12,5.86L10.08,9H13.92L12,5.86M17.5,13C20,13 22,15 22,17.5C22,20 20,22 17.5,22C15,22 13,20 13,17.5C13,15 15,13 17.5,13M17.5,15A2.5,2.5 0 0,0 15,17.5A2.5,2.5 0 0,0 17.5,20A2.5,2.5 0 0,0 20,17.5A2.5,2.5 0 0,0 17.5,15Z",
  palette:
    "M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z",
  scriptText:
    "M14,10H19.5L14,4.5V10M5,3H15L21,9V19A2,2 0 0,1 19,21H5C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3M9,7V9H14V7H9M7,11V13H17V11H7M7,15V17H14V15H7Z",
  paletteSwatch:
    "M2.53,19.65L3.87,20.21V11.18L1.44,17.04C1.03,18.06 1.5,19.23 2.53,19.65M22.03,15.95L17.07,4C16.76,3.23 16.03,2.77 15.26,2.75C15,2.75 14.73,2.79 14.47,2.9L7.1,5.95C6.35,6.26 5.89,7 5.87,7.75C5.86,8 5.91,8.29 6,8.55L11,20.5C11.29,21.28 12.03,21.74 12.81,21.75C13.07,21.75 13.33,21.7 13.58,21.6L20.94,18.55C21.96,18.13 22.45,16.96 22.03,15.95M7.88,8.75A1,1 0 0,1 6.88,7.75A1,1 0 0,1 7.88,6.75C8.43,6.75 8.88,7.2 8.88,7.75C8.88,8.3 8.43,8.75 7.88,8.75M5.88,19.75A2,2 0 0,0 7.88,21.75H9.33L5.88,13.41V19.75Z",
  badgeAccount:
    "M9,3A1,1 0 0,0 8,4V5H5C3.89,5 3,5.89 3,7V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V7C21,5.89 20.1,5 19,5H16V4A1,1 0 0,0 15,3H9M9,5H15V7H9V5M12,10A2.5,2.5 0 0,1 14.5,12.5A2.5,2.5 0 0,1 12,15A2.5,2.5 0 0,1 9.5,12.5A2.5,2.5 0 0,1 12,10M7,18.42C7,16.42 9.97,15.5 12,15.5C14,15.5 17,16.42 17,18.42V19H7V18.42Z",
  map: "M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z",
  label:
    "M5.5,7A1.5,1.5 0 0,1 4,5.5A1.5,1.5 0 0,1 5.5,4A1.5,1.5 0 0,1 7,5.5A1.5,1.5 0 0,1 5.5,7M21.41,11.58L12.41,2.58C12.05,2.22 11.55,2 11,2H4C2.89,2 2,2.89 2,4V11C2,11.55 2.22,12.05 2.59,12.41L11.58,21.41C11.95,21.77 12.45,22 13,22C13.55,22 14.05,21.77 14.41,21.41L21.41,14.41C21.78,14.05 22,13.55 22,13C22,12.44 21.77,11.94 21.41,11.58Z",
  layers:
    "M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z",
  database:
    "M12,3C7.58,3 4,4.79 4,7C4,9.21 7.58,11 12,11C16.42,11 20,9.21 20,7C20,4.79 16.42,3 12,3M4,9V12C4,14.21 7.58,16 12,16C16.42,16 20,14.21 20,12V9C20,11.21 16.42,13 12,13C7.58,13 4,11.21 4,9M4,14V17C4,19.21 7.58,21 12,21C16.42,21 20,19.21 20,17V14C20,16.21 16.42,18 12,18C7.58,18 4,16.21 4,14Z",
  youtube:
    "M10,15L15.19,12L10,9V15M21.56,7.17C21.69,7.64 21.78,8.27 21.84,9.07C21.91,9.87 21.94,10.56 21.94,11.16L22,12C22,14.19 21.84,15.8 21.56,16.83C21.31,17.73 20.73,18.31 19.83,18.56C19.36,18.69 18.5,18.78 17.18,18.84C15.88,18.91 14.69,18.94 13.59,18.94L12,19C7.81,19 5.2,18.84 4.17,18.56C3.27,18.31 2.69,17.73 2.44,16.83C2.31,16.36 2.22,15.73 2.16,14.93C2.09,14.13 2.06,13.44 2.06,12.84L2,12C2,9.81 2.16,8.2 2.44,7.17C2.69,6.27 3.27,5.69 4.17,5.44C4.64,5.31 5.5,5.22 6.82,5.16C8.12,5.09 9.31,5.06 10.41,5.06L12,5C16.19,5 18.8,5.16 19.83,5.44C20.73,5.69 21.31,6.27 21.56,7.17Z",
  network:
    "M17,3A2,2 0 0,1 19,5V15A2,2 0 0,1 17,17H13V19H14A1,1 0 0,1 15,20H22V22H15A1,1 0 0,1 14,23H10A1,1 0 0,1 9,22H2V20H9A1,1 0 0,1 10,19H11V17H7A2,2 0 0,1 5,15V5A2,2 0 0,1 7,3H17Z",
  harddisk:
    "M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M12,4A6,6 0 0,0 6,10A6,6 0 0,0 12,16A6,6 0 0,0 18,10A6,6 0 0,0 12,4M12,6A4,4 0 0,1 16,10A4,4 0 0,1 12,14A4,4 0 0,1 8,10A4,4 0 0,1 12,6M12,8A2,2 0 0,0 10,10A2,2 0 0,0 12,12A2,2 0 0,0 14,10A2,2 0 0,0 12,8M11,18V20H13V18H11Z",
  fileDocument:
    "M13,9H18.5L13,3.5V9M6,2H14L20,8V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V4C4,2.89 4.89,2 6,2M15,18V16H6V18H15M18,14V12H6V14H18Z",
  chip:
    "M6,4H18V8H22V10H18V14H22V16H18V20H6V16H2V14H6V10H2V8H6V4M8,6V18H16V6H8M10,8H14V12H10V8Z",
  magnify:
    "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
  filterVariant: "M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z",
  cube:
    "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L6.04,7.5L12,10.85L17.96,7.5L12,4.15M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z",
  web: "M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
  dotsVertical:
    "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  minus: "M19,13H5V11H19V13Z",
  monitor:
    "M21,16H3V4H21M21,2H3C1.89,2 1,2.89 1,4V16A2,2 0 0,0 3,18H10V20H8V22H16V20H14V18H21A2,2 0 0,0 23,16V4C23,2.89 22.1,2 21,2Z",
  check: "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",
  // Anzeige PIN gate
  lock:
    "M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z",
  backspace:
    "M19,15.59L17.59,17L14,13.41L10.41,17L9,15.59L12.59,12L9,8.41L10.41,7L14,10.59L17.59,7L19,8.41L15.41,12L19,15.59M22,3A2,2 0 0,1 24,5V19A2,2 0 0,1 22,21H7C6.31,21 5.77,20.64 5.41,20.11L0,12L5.41,3.88C5.77,3.35 6.31,3 7,3H22M22,5H7L2.28,12L7,19H22V5Z",
} as const;

export type SetItem = {
  d: string;
  color: string;
  viewBox?: string;
  title: string;
  sub: string;
  // when set, clicking the row opens the matching full settings sub-page
  section?: string;
  // when set, the row is a link to that kiosk page (the Dashboards list)
  href?: string;
};

// A repair row that also carries everything the repair-issue dialog needs.
// Mirrors homeassistant/.../config/repairs/dialog-repairs-issue.ts: the dialog
// shows the issue title, a "<severity> · Gemeldet von <integration>" subtitle
// (dialog-repairs-issue-subtitle.ts), a markdown-ish description, and an
// "Ignorieren" / "Mehr erfahren" footer.
type RepairItem = SetItem & {
  severity: "warning" | "error";
  reportedBy: string;
  description: string;
  learnMore?: boolean;
};

// An update row + everything the more-info update dialog needs. Mirrors
// homeassistant/.../more-info/controls/more-info-update.ts: installed/latest
// version rows, a "Versionshinweise lesen" link, a release summary, and the
// "Überspringen" / "Aktualisieren" actions.
type UpdateItem = SetItem & {
  installed: string;
  latest: string;
  summary: string;
};

// Repairs — fake, but in the kiosk's voice. Meta jokes about being a verkleidete
// data-mining machine on a touch-TV at a convention.
const REPAIRS: RepairItem[] = [
  {
    d: SI.account, color: "#5C6BC0", severity: "warning", reportedBy: "Anwesenheits-Sensor",
    title: "Besucher tippt seit 4 Minuten auf einen Touchscreen ohne Funktion",
    sub: "Vor 4 Minuten von Anwesenheits-Sensor",
    description:
      "Dieser Bildschirm ist eine reine Anzeige. Es gibt nichts zu tippen, zu wischen oder zu drücken – die Kiosk-Ansicht aktualisiert sich von selbst.\n\nEmpfohlene Maßnahme: Hände in die Hosentaschen und einfach zusehen. Die Daten kommen auch ohne dich.",
  },
  {
    d: SI.nfc, color: "#E48629", severity: "warning", reportedBy: "Touch-Hygiene-Wächter",
    title: "47 Fingerabdrücke auf dem Display – Reinigung empfohlen",
    sub: "Vor 1 Stunde von Touch-Hygiene-Wächter",
    description:
      "Der Touch-Hygiene-Wächter hat **47** eindeutige Fingerabdrücke erkannt, davon 9 mit Currywurst-Rückständen.\n\nEmpfohlene Maßnahme: Mit einem Mikrofasertuch über das Display wischen. Bitte nicht mit dem Ärmel.",
  },
  {
    d: SI.train, color: "#8E0000", severity: "error", reportedBy: "DB Schienenersatzverkehr",
    title: "Influx DB: Daten mit unbestimmter Verspätung wegen Stellwerkschaden",
    sub: "Vor 14 Min. von DB Schienenersatzverkehrsinfrastruktur-Manager",
    description:
      "Die Zeitreihen-Datenbank meldet eine Verspätung von *voraussichtlich 20 Minuten*. Grund ist ein Stellwerkschaden zwischen zwei Tabellen.\n\nEin Schienenersatzverkehr wurde eingerichtet. Reisende mit Anschluss-Queries werden gebeten, am nächsten Index zu warten.",
    learnMore: true,
  },
  {
    d: SI.rodent, color: "#4A3525", severity: "error", reportedBy: "Node-RAT",
    title: "Tote Riesen-Ratte blockiert den Gulli",
    sub: "Vor 20 Minuten von Node-RAT",
    description:
      "Im Abflussrohr des Event-Loops wurde eine tote Riesen-Ratte gefunden. Eingehende Events stauen sich.\n\nEmpfohlene Maßnahme: Den Worker neu starten und die Ratte würdevoll in der Biotonne bestatten.",
  },
  {
    d: SI.snowflake, color: "#29B6F6", severity: "warning", reportedBy: "Klima-Sensor",
    title: "Mobiles Klimagerät bei 34 °C als „Moses Porta Split“ erkannt",
    sub: "Vor 3 Minuten von Klima-Sensor",
    description:
      "Bei **34 °C** Hallenhitze meldet sich die mobile Split-Klimaanlage nicht mehr als *Midea Porta Split*, sondern als **Moses Porta Split**.\n\nDas Gerät hat den heißen Luftstrom geteilt, sodass die Besucher trockenen Fußes hindurchziehen können. Eine Wolkensäule aus Kondenswasser weist den Weg.\n\nEmpfohlene Maßnahme: Schilfgürtel vom Auslass entfernen, Abluftschlauch ins gelobte Land verlegen und auf 11 Plagen Restgarantie hoffen.",
  },
  {
    d: SI.hammer, color: "#F39C12", severity: "warning", reportedBy: "Reparatur-Reparatur",
    title: "Diese Reparatur lässt sich nicht reparieren",
    sub: "Vor 1 Tag von Reparatur-Reparatur",
    description:
      "Beim Versuch, diese Reparatur zu reparieren, ist eine neue Reparatur entstanden, deren Reparatur wiederum repariert werden müsste.\n\nEmpfohlene Maßnahme: Akzeptieren. Manche Dinge sind einfach so.",
  },
];

// Updates — names that sound exactly like real HA add-ons / integrations but
// are nonsense; user-curated set.
const UPDATES: UpdateItem[] = [
  {
    d: SI.bluetooth, color: "#16A085", title: "Zigbee2Drama",
    sub: "Zigbee2Drama 1.8.0", installed: "1.7.4", latest: "1.8.0",
    summary:
      "Was ist neu in **1.8.0**:\n\n- Geräte koppeln sich jetzt zuverlässig ab, sobald Gäste im Raum sind\n- Neue Mesh-Funktion: Tratscht Status-Updates an Nachbar-Geräte weiter\n- Behebt einen Fehler, bei dem die Lampe *zu* zuverlässig funktionierte",
  },
  {
    d: SI.cloudLock, color: "#E74C3C", title: "Nabu Casa Nostra",
    sub: "Nabu Casa Nostra 4.2.0 – Macht Angebote, die dein Smarthome nicht ablehnen kann",
    installed: "4.1.0", latest: "4.2.0",
    summary:
      "Macht deinem Smarthome ein Angebot, das es nicht ablehnen kann.\n\n- Familienzusammenhalt zwischen allen Entitäten\n- Schutzgeld jetzt per Lastschrift\n- *Niemand* spricht mehr mit dem Hub des Vertrauens",
  },
  {
    d: SI.devices, color: "#2196F3", title: "Samba Share",
    sub: "Samba 12.3.0 – teilt nichts, tanzt nur", installed: "12.2.1", latest: "12.3.0",
    summary:
      "**12.3.0** teilt weiterhin keine Dateien, tanzt dafür aber besser.\n\n- Neue Choreografie beim Mounten\n- Hüftschwung-Performance um 12\u202f% verbessert",
  },
  {
    d: SI.info, color: "#F5A623", title: "DuckDNS",
    sub: "DuckDNS 1.16.0 – macht NAT, NAT, NAT…", installed: "1.15.0", latest: "1.16.0",
    summary:
      "Macht NAT, NAT, NAT.\n\n- Watschelt jetzt auch über IPv6\n- Federn werden bei jedem Renewal automatisch geputzt",
  },
  {
    d: SI.zwave, color: "#1B69B6", title: "Z-Wave JS",
    sub: "Z-Wave JS 3.4.0 – winkt zurück (Z-Wink)", installed: "3.3.0", latest: "3.4.0",
    summary:
      "**3.4.0** winkt jetzt zurück.\n\n- Neuer Z-Wink-Modus für besonders höfliche Geräte\n- Reichweite des Winkens um zwei Räume erhöht",
  },
  {
    d: SI.cloudLock, color: "#009639", title: "Ngnix geht mehr",
    sub: "Ngnix 2.11.0 – Der Proxy wirft die Hände in die Luft und macht Feierabend",
    installed: "2.10.1", latest: "2.11.0",
    summary:
      "Der Proxy wirft die Hände in die Luft, leitet nichts mehr weiter und macht Feierabend.\n\n- Erweiterte Feierabend-Erkennung\n- 502 Bad Gateway jetzt mit freundlichem Gruß",
  },
  {
    d: SI.dashboard, color: "#607D8B", title: "Demo-Modus für die Messe",
    sub: "Demo-Modus 1.0.0 – läuft seit 9\u00a0Std. ohne Pause", installed: "0.9.0", latest: "1.0.0",
    summary:
      "**1.0.0** – läuft seit 9 Stunden ohne Pause und ohne Mittag.\n\n- Keine neuen Funktionen, nur Durchhaltevermögen\n- Bildschirmschoner aus Prinzip deaktiviert",
  },
  {
    d: SI.cloudLock, color: "#8E24AA", title: "Backup auf Vertrauensbasis",
    sub: "Trust-Based Backup 2.2.0 – sichert nichts, glaubt an dich", installed: "2.1.0", latest: "2.2.0",
    summary:
      "Sichert weiterhin nichts, glaubt aber fest an dich.\n\n- Optimistische Wiederherstellung: tut so, als wäre alles da\n- Neues Mantra beim Start: *„Wird schon gutgehen.“*",
  },
  {
    d: SI.image, color: "#7B1FA2", title: "Thumbnail-Gesichts-TÜV",
    sub: "Gesichts-TÜV 1.5.0 – prüft Augenbrauenhöhe und Schock-Faktor", installed: "1.4.2", latest: "1.5.0",
    summary:
      "**1.5.0** prüft jetzt noch genauer.\n\n- Augenbrauenhöhe wird auf den Millimeter vermessen\n- Schock-Faktor-Skala von 1 (😐) bis 11 (🤯)\n- Rote Pfeile zählen jetzt automatisch",
  },
];

// Navigation rows — EXACT copy of HA's configSections (labels/descriptions from
// the German UI, icons + brand colours from ha-panel-config.ts). Grouped into
// cards exactly as ha-config-dashboard renders them.
const NAV_GROUPS: SetItem[][] = [
  [
    { d: SI.cloudLock, color: "#3B808E", section: "cloud", title: "Home Assistant Cloud", sub: "Steuerung deines Zuhauses von unterwegs und Integration mit Alexa und Google Assistant" },
    { d: SI.devices, color: "#0D47A1", section: "devices", title: "Geräte & Dienste", sub: "Integrationen, Geräte, Entitäten und Helfer" },
    { d: SI.robot, color: "#518C43", section: "automations", title: "Automationen & Szenen", sub: "Automationen, Szenen, Skripte und Blueprints" },
    { d: SI.sofa, color: "#E48629", section: "areas", title: "Bereiche, Labels & Zonen", sub: "Orte in und an deinem Haus verwalten" },
    { d: SI.puzzle, color: "#F1C447", section: "apps", title: "Apps", sub: "Zusätzliche Anwendungen neben Home Assistant ausführen" },
    { d: SI.dashboard, color: "#B1345C", section: "dashboards", title: "Dashboards", sub: "Die Interaktion mit deinem Zuhause organisieren" },
    { d: SI.microphone, color: "#3263C3", section: "voice", title: "Sprachassistenten", sub: "Deine Sprachassistenten verwalten" },
  ],
  [
    { d: SI.matter, color: "#2458B3", viewBox: "0 1 24 24", section: "matter", title: "Matter", sub: "Herstellerübergreifender Smarthome-Standard" },
    { d: SI.bluetooth, color: "#0082FC", section: "bluetooth", title: "Bluetooth", sub: "Lokale Gerätekonnektivität" },
    { d: SI.nfc, color: "#616161", section: "tags", title: "Tags", sub: "NFC-Tags und QR-Codes einrichten" },
  ],
  [
    { d: SI.account, color: "#5A87FA", section: "people", title: "Personen", sub: "Den Zugriff auf dein Zuhause verwalten" },
    { d: SI.cog, color: "#301ABE", section: "system", title: "System", sub: "Backups erstellen, Protokolle prüfen oder dein System neu starten" },
    { d: SI.hammer, color: "#7A5AA6", section: "developer", title: "Entwicklerwerkzeuge", sub: "Erweiterte Werkzeuge zur Prüfung und Fehlersuche in deinem System" },
    { d: SI.info, color: "#4A5963", section: "about", title: "Über", sub: "Versionsinformationen, Credits und mehr" },
  ],
];

// Badge HA would show on the settings sidebar item. Pinned to 36 to mirror the
// channel header count rather than the actual repairs + updates total.
export const SETTINGS_PENDING = 36;

export function SettingsRow({ item, onClick }: { item: SetItem; onClick?: () => void }) {
  const body = (
    <>
      <span className="k-set-ico" style={{ background: item.color }}>
        <Glyph d={item.d} viewBox={item.viewBox} />
      </span>
      <span className="k-set-text">
        <span className="k-set-title">{item.title}</span>
        <span className="k-set-sub">{item.sub}</span>
      </span>
      {/* the chevron only where a tap leads somewhere */}
      {(onClick || item.href) && <span className="k-set-chev"><Glyph d={SI.chevron} /></span>}
    </>
  );
  if (item.href) {
    return (
      <Link className="k-set-row" href={item.href}>
        {body}
      </Link>
    );
  }
  return (
    <div
      className="k-set-row"
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {body}
    </div>
  );
}

// Minimal stand-in for HA's <ha-markdown>: the fake descriptions only use **bold**,
// *italic*, "- " bullet lists and blank-line paragraphs, so render just those.
function inlineMd(text: string, keyBase: string) {
  // split on **bold** and *italic* while keeping the delimiters
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={`${keyBase}-${i}`}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*")) return <em key={`${keyBase}-${i}`}>{p.slice(1, -1)}</em>;
    return <span key={`${keyBase}-${i}`}>{p}</span>;
  });
}

export function Markdown({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);
  return (
    <div className="k-ha-md">
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => <li key={li}>{inlineMd(l.slice(2), `${bi}-${li}`)}</li>)}
            </ul>
          );
        }
        return <p key={bi}>{inlineMd(block, String(bi))}</p>;
      })}
    </div>
  );
}

// Fake repair-issue dialog — mirrors dialog-repairs-issue.ts: title + severity
// subtitle, description body, "Ignorieren" / "Mehr erfahren" footer.
function RepairDialog({ item, onClose, onIgnore }: { item: RepairItem | null; onClose: () => void; onIgnore: () => void }) {
  const open = item !== null;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const sevLabel = item?.severity === "error" ? "Fehler" : "Warnung";

  return (
    <div className={`k-scrim center ${open ? "open" : ""}`} onClick={onClose}>
      <div className={`k-dialog k-ha-dialog ${open ? "open" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={item?.title} aria-hidden={!open}>
        {item && (
          <>
            <header className="k-ha-h">
              <button type="button" className="k-icon-btn" aria-label="Schließen" onClick={onClose}>
                <Glyph d={SI.close} />
              </button>
              <span className="k-ha-htext">
                <span className="k-ha-title">{item.title}</span>
                <span className="k-ha-sub">
                  <span className={`k-ha-sev ${item.severity}`}>{sevLabel}</span>
                  {" · "}Gemeldet von {item.reportedBy}
                </span>
              </span>
            </header>
            <div className="k-ha-content">
              <Markdown content={item.description} />
            </div>
            <footer className="k-ha-footer">
              <button type="button" className="k-ha-btn plain" onClick={onIgnore}>Ignorieren</button>
              {item.learnMore && (
                <button type="button" className="k-ha-btn filled" onClick={onClose}>
                  Mehr erfahren
                  <Glyph d={SI.openInNew} />
                </button>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

// Fake update more-info dialog — mirrors more-info-update.ts: version rows, a
// release-notes link, the release summary, and "Überspringen" / "Aktualisieren".
// Installing never finishes (the joke); the progress bar just keeps running.
function UpdateDialog({ item, onClose, onIgnore }: { item: UpdateItem | null; onClose: () => void; onIgnore: () => void }) {
  const open = item !== null;
  const [installing, setInstalling] = useState(false);
  useEffect(() => {
    if (!open) return;
    setInstalling(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`k-scrim center ${open ? "open" : ""}`} onClick={onClose}>
      <div className={`k-dialog k-ha-dialog ${open ? "open" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={item?.title} aria-hidden={!open}>
        {item && (
          <>
            <header className="k-ha-h">
              <button type="button" className="k-icon-btn" aria-label="Schließen" onClick={onClose}>
                <Glyph d={SI.close} />
              </button>
              <span className="k-ha-htext">
                <span className="k-ha-title">{item.title}</span>
                <span className="k-ha-sub">Update</span>
              </span>
            </header>
            <div className="k-ha-content">
              {installing && (
                <div className="k-ha-progress" role="progressbar" aria-label="Wird installiert">
                  <div className="k-ha-progress-bar" />
                </div>
              )}
              <h3 className="k-ha-uptitle">{item.title}</h3>
              <div className="k-ha-row">
                <span className="k-ha-key">Installierte Version</span>
                <span className="k-ha-val">{item.installed}</span>
              </div>
              <div className="k-ha-row">
                <span className="k-ha-key">Neueste Version</span>
                <span className="k-ha-val">{item.latest}</span>
              </div>
              <div className="k-ha-row">
                <a className="k-ha-link" href="#" onClick={(e) => e.preventDefault()}>Versionshinweise lesen</a>
              </div>
              <hr className="k-ha-hr" />
              <Markdown content={item.summary} />
            </div>
            <footer className="k-ha-footer">
              <button type="button" className="k-ha-btn plain" disabled={installing} onClick={onIgnore}>Überspringen</button>
              <button type="button" className="k-ha-btn filled" disabled={installing} onClick={() => setInstalling(true)}>
                {installing ? "Wird installiert …" : "Aktualisieren"}
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

// Rendered inside the kiosk's normal content area, so the sidebar and top app
// bar stay exactly as on every other view — only the body is the HA settings
// page. Mirrors ha-config-dashboard: alert cards (repairs, updates) on top,
// then the navigation cards, then the community tip.
export function SettingsBody({
  channels = [],
  section,
  setSection,
  tab,
  setTab,
}: {
  channels?: ChannelRow[];
  // sub-page navigation lives in KioskShell so the top app bar can host the
  // back arrow + section tabs (HA hass-subpage / hass-tabs-subpage behaviour).
  section: string | null;
  setSection: (s: string | null) => void;
  tab: string;
  setTab: (t: string) => void;
}) {
  const [repair, setRepair] = useState<RepairItem | null>(null);
  const [update, setUpdate] = useState<UpdateItem | null>(null);

  // Dismissed repairs/updates (keyed "r:<title>" / "u:<title>"). "Ignorieren" /
  // "Überspringen" hides the row, but — true to a self-healing kiosk that can't
  // actually be fixed — it quietly reappears after a random 1–3 minutes.
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  const ignore = useCallback((key: string) => {
    setDismissed((prev) => new Set(prev).add(key));
    const delay = 60_000 + Math.random() * 120_000; // 1–3 minutes
    const t = window.setTimeout(() => {
      setDismissed((prev) => {
        const n = new Set(prev);
        n.delete(key);
        return n;
      });
    }, delay);
    timers.current.push(t);
  }, []);

  const visibleRepairs = REPAIRS.filter((r) => !dismissed.has(`r:${r.title}`));
  const visibleUpdates = UPDATES.filter((u) => !dismissed.has(`u:${u.title}`));

  if (section) {
    return (
      <SettingsSection
        section={section}
        channels={channels}
        onOpen={setSection}
        tab={tab}
        setTab={setTab}
      />
    );
  }

  return (
    <div className="k-set-page">
      {/* repairs + updates alert cards, grouped like HA's .dashboard-alerts (16px
         gap inside, 24px to the nav cards below) */}
      <div className="k-set-alerts">
        {visibleRepairs.length > 0 && (
          <section className="k-set-card">
            <a className="k-set-card-h" href="#" onClick={(e) => e.preventDefault()}>
              <span>{visibleRepairs.length} {visibleRepairs.length === 1 ? "Reparatur" : "Reparaturen"}</span>
              <Glyph d={SI.chevron} />
            </a>
            {visibleRepairs.map((r) => <SettingsRow key={r.title} item={r} onClick={() => setRepair(r)} />)}
          </section>
        )}

        {visibleUpdates.length > 0 && (
          <section className="k-set-card">
            <a className="k-set-card-h" href="#" onClick={(e) => e.preventDefault()}>
              <span>{visibleUpdates.length === UPDATES.length ? 31 : visibleUpdates.length} Updates</span>
              <Glyph d={SI.chevron} />
            </a>
            {visibleUpdates.map((u) => <SettingsRow key={u.title} item={u} onClick={() => setUpdate(u)} />)}
          </section>
        )}
      </div>

      {NAV_GROUPS.map((group, i) => (
        <section className="k-set-card" key={i}>
          {group.map((it) => (
            <SettingsRow key={it.title} item={it} onClick={it.section ? () => setSection(it.section!) : undefined} />
          ))}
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

      <RepairDialog
        item={repair}
        onClose={() => setRepair(null)}
        onIgnore={() => {
          if (repair) ignore(`r:${repair.title}`);
          setRepair(null);
        }}
      />
      <UpdateDialog
        item={update}
        onClose={() => setUpdate(null)}
        onIgnore={() => {
          if (update) ignore(`u:${update.title}`);
          setUpdate(null);
        }}
      />
    </div>
  );
}
