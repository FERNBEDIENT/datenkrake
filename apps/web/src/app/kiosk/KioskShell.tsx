"use client";

import type { ReactNode } from "react";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ChannelRow } from "@/lib/api";
import { fmtShort } from "@/lib/fmt";
import { OverviewTabBar } from "./OverviewTabBar";
import { ChannelTabBar } from "./ChannelTabBar";
import { NotificationDrawer, AccountDialog } from "./KioskPanels";

// Stable per-channel accent colour so the dot in the sidebar gives each channel a
// recognisable swatch.
function dot(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return `hsl(${h}, 45%, 60%)`;
}

// Material Design Icons (the same icon set Home Assistant uses), inlined as paths.
const ICONS: Record<string, string> = {
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  menuOpen:
    "M21,15.61L19.59,17L14.58,12L19.59,7L21,8.39L17.44,12L21,15.61M3,6H16V8H3V6M3,13V11H13V13H3M3,18V16H16V18H3V18Z",
  cog:
    "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z",
  bell:
    "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21H14Z",
  dashboard:
    "M13,3V9H21V3M13,21H21V11H13M3,21H11V15H3M3,13H11V3H3V13Z",
  accountSearch:
    "M15.5,12C18,12 20,14 20,16.5C20,17.38 19.75,18.21 19.31,18.9L22.39,22L21,23.39L17.88,20.32C17.19,20.75 16.37,21 15.5,21C13,21 11,19 11,16.5C11,14 13,12 15.5,12M15.5,14A2.5,2.5 0 0,0 13,16.5A2.5,2.5 0 0,0 15.5,19A2.5,2.5 0 0,0 18,16.5A2.5,2.5 0 0,0 15.5,14M10,4A4,4 0 0,1 14,8C14,8.91 13.69,9.75 13.18,10.43C12.32,10.75 11.55,11.26 10.93,11.91L10,12A4,4 0 0,1 6,8A4,4 0 0,1 10,4M10.05,14L10,14L9.34,14C8.4,14.05 7.5,14.21 6.71,14.46C4.97,15 3.78,15.93 3.78,17C3.78,18.16 5.05,19.07 7,19.62C7.71,18.94 8.5,18.35 9.04,17.78L10.05,14Z",
  magnify:
    "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
  calendarClock:
    "M15,13H16.5V15.82L18.94,17.23L18.19,18.53L15,16.69V13M19,8H5V19H9.67C9.24,18.09 9,17.07 9,16A7,7 0 0,1 16,9C17.07,9 18.09,9.24 19,9.67V8M19,5H5V6H19V5M16,11.15A4.85,4.85 0 0,0 11.15,16C11.15,18.68 13.32,20.85 16,20.85A4.85,4.85 0 0,0 20.85,16C20.85,13.32 18.68,11.15 16,11.15M5,21C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3H6V1H8V3H16V1H18V3H19A2,2 0 0,1 21,5V11.1C22.24,12.36 23,14.09 23,16A7,7 0 0,1 16,23C14.09,23 12.36,22.24 11.1,21H5Z",
  youtube:
    "M10,15L15.19,12L10,9V15M21.56,7.17C21.69,7.64 21.78,8.27 21.84,9.07C21.91,9.87 21.94,10.56 21.94,11.16L22,12C22,14.19 21.84,15.8 21.56,16.83C21.31,17.73 20.73,18.31 19.83,18.56C19.36,18.69 18.5,18.78 17.18,18.84C15.88,18.91 14.69,18.94 13.59,18.94L12,19C7.81,19 5.2,18.84 4.17,18.56C3.27,18.31 2.69,17.73 2.44,16.83C2.31,16.36 2.22,15.73 2.16,14.93C2.09,14.13 2.06,13.44 2.06,12.84L2,12C2,9.81 2.16,8.2 2.44,7.17C2.69,6.27 3.27,5.69 4.17,5.44C4.64,5.31 5.5,5.22 6.82,5.16C8.12,5.09 9.31,5.06 10.41,5.06L12,5C16.19,5 18.8,5.16 19.83,5.44C20.73,5.69 21.31,6.27 21.56,7.17Z",
};

function Icon({ name }: { name: keyof typeof ICONS | string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.dashboard} />
    </svg>
  );
}

// ---- exotic time formats, all derived from one instant ----
// Hovering the clock swaps the local time for a random one of these, just for fun.

// New Earth Time: the UTC day expressed as 360° of arc (1° = 4 minutes).
function netTime(d: Date): string {
  const secs = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
  const totalDeg = (secs / 86400) * 360;
  const deg = Math.floor(totalDeg);
  const minF = (totalDeg - deg) * 60;
  const min = Math.floor(minF);
  const sec = Math.floor((minF - min) * 60);
  return `${deg}°${String(min).padStart(2, "0")}′${String(sec).padStart(2, "0")}″`;
}

// AT Protocol TID: 53 bits of microseconds since epoch + 10-bit clock id, base32-sortable.
const TID_B32 = "234567abcdefghijklmnopqrstuvwxyz";
function atProtoTid(d: Date): string {
  let v = ((BigInt(d.getTime()) * 1000n) << 10n) | BigInt(Math.floor(Math.random() * 1024));
  let s = "";
  for (let i = 0; i < 13; i++) {
    s = TID_B32[Number(v & 31n)] + s;
    v >>= 5n;
  }
  return s;
}

// ULID: 48-bit ms timestamp (10 chars) + 80 bits randomness (16 chars), Crockford base32.
const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function ulid(d: Date): string {
  let n = BigInt(d.getTime());
  let t = "";
  for (let i = 0; i < 10; i++) {
    t = CROCK[Number(n & 31n)] + t;
    n >>= 5n;
  }
  let r = "";
  for (let i = 0; i < 16; i++) r += CROCK[Math.floor(Math.random() * 32)];
  return t + r;
}

// Coordinated Mars Time: fractional Mars Sol Date × 24h (Allison & McEwen).
function marsTime(d: Date): string {
  const jdTT = d.getTime() / 86_400_000 + 2440587.5 + 69.184 / 86400;
  const msd = (jdTT - 2451549.5) / 1.0274912517 + 44796.0 - 0.0009626;
  const h = (msd - Math.floor(msd)) * 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  const ss = Math.floor(((h - hh) * 60 - mm) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

// Hexadecimal day clock: the local day as .0000–.FFFF.
function hexTime(d: Date): string {
  const secs = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  const v = Math.floor((secs / 86400) * 65536);
  return "." + v.toString(16).toUpperCase().padStart(4, "0");
}

const TIME_FORMATS: { label: string; fn: (d: Date) => string }[] = [
  { label: "Unix", fn: (d) => `${Math.floor(d.getTime() / 1000)} s` },
  { label: "New Earth Time", fn: netTime },
  { label: "AT Proto TID", fn: atProtoTid },
  { label: "ULID", fn: ulid },
  { label: "MTC", fn: marsTime },
  { label: "Hex", fn: hexTime },
];

function Clock() {
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  // Which exotic format is shown on hover, plus its freshly-recomputed value.
  const [altLabel, setAltLabel] = useState<string | null>(null);
  const [altValue, setAltValue] = useState<string>("");
  // Ref so the refresh loop always reads the current selection without re-subscribing.
  const altLabelRef = useRef<string | null>(null);
  const altTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Wall clock: the date and HH:MM:SS only carry second granularity, so a 1 Hz
  // tick is all they need.
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setDate(
        d.toLocaleDateString("de-DE", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );
      setTime(
        d.toLocaleTimeString("de-DE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    tick();
    const t = setInterval(tick, 1_000);
    return () => clearInterval(t);
  }, []);

  // Clear any running refresh loop on unmount.
  useEffect(() => () => {
    if (altTimerRef.current != null) clearInterval(altTimerRef.current);
  }, []);

  // Pick a fresh random format each time the cursor enters. The exotic formats
  // carry sub-second precision (TID microseconds, ULID milliseconds, …), so refresh
  // them every 200 ms — those digits then move several times a second instead of
  // jumping once a second like the wall clock.
  const reveal = () => {
    const f = TIME_FORMATS[Math.floor(Math.random() * TIME_FORMATS.length)];
    altLabelRef.current = f.label;
    setAltLabel(f.label);
    const update = () => {
      const sel = altLabelRef.current;
      if (!sel) return;
      const fmt = TIME_FORMATS.find((x) => x.label === sel);
      if (fmt) setAltValue(fmt.fn(new Date()));
    };
    update();
    if (altTimerRef.current != null) clearInterval(altTimerRef.current);
    altTimerRef.current = setInterval(update, 200);
  };
  const hide = () => {
    altLabelRef.current = null;
    setAltLabel(null);
    if (altTimerRef.current != null) {
      clearInterval(altTimerRef.current);
      altTimerRef.current = null;
    }
  };

  return (
    <span
      className="k-clock"
      title="Zufälliges Zeitformat"
      onMouseEnter={reveal}
      onMouseLeave={hide}
    >
      <span className="k-clock-date">{date}</span>
      <span className="k-clock-sep">|</span>
      {altLabel ? (
        <span className="k-clock-time">
          <span className="k-clock-fmt">{altLabel}</span> {altValue}
        </span>
      ) : (
        <span className="k-clock-time">{time} Uhr</span>
      )}
    </span>
  );
}

export function KioskShell({
  channels,
  children,
  fontClass,
}: {
  channels: ChannelRow[];
  children: ReactNode;
  fontClass?: string;
}) {
  const path = usePathname();

  // Which footer overlay is open: the notification drawer or the account dialog.
  const [panel, setPanel] = useState<"none" | "notes" | "account">("none");
  const closePanel = () => setPanel("none");

  // The badge next to Einstellungen counts clicks, starting from the number of channels.
  const [settingsCount, setSettingsCount] = useState(channels.length);
  useEffect(() => {
    setSettingsCount(channels.length);
  }, [channels.length]);

  // Sidebar collapse, mirroring HA's docked/expanded toggle. Persisted so a wall
  // display keeps its state across reloads.
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("kioskSidebarCollapsed") === "1");
  }, []);
  function toggleSidebar() {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem("kioskSidebarCollapsed", next ? "1" : "0");
      return next;
    });
  }

  const isHome = path === "/kiosk";
  const isMe = path === "/kiosk/me";
  const isWords = path === "/kiosk/woerter";
  const isUploads = path === "/kiosk/uploads";
  const activeChannel = path.startsWith("/kiosk/c/")
    ? decodeURIComponent(path.slice("/kiosk/c/".length))
    : null;

  // Toolbar title mirrors the HA top app bar, which shows the current view name.
  const activeChan = activeChannel ? channels.find((c) => c.id === activeChannel) : null;
  let title = "datenkrake";
  if (isHome) title = "Übersicht";
  else if (isMe) title = "Finde dich selbst";
  else if (isWords) title = "Finde ein Wort";
  else if (isUploads) title = "Upload-Rhythmus";
  else if (activeChan) title = activeChan.title ?? activeChan.handle ?? activeChan.id;
  else if (path.startsWith("/kiosk/v/")) title = "Video";

  return (
    <div className={`kiosk ${fontClass ?? ""} ${collapsed ? "collapsed" : ""}`}>
      <aside className="k-side">
        <div className="k-menu">
          <button type="button" className="k-menu-btn" aria-label="Menü ein-/ausklappen" onClick={toggleSidebar}>
            <Icon name={collapsed ? "menu" : "menuOpen"} />
          </button>
          <Link href="/kiosk" className="k-menu-title">datenkrake</Link>
        </div>

        <nav className="k-nav">
          <Link href="/kiosk" className={`k-nav-item ${isHome ? "active" : ""}`}>
            <span className="k-ico"><Icon name="dashboard" /></span>
            <span className="k-item-text">Übersicht</span>
          </Link>
          <Link href="/kiosk/uploads" className={`k-nav-item ${isUploads ? "active" : ""}`}>
            <span className="k-ico"><Icon name="calendarClock" /></span>
            <span className="k-item-text">Upload-Rhythmus</span>
          </Link>
          <Link href="/kiosk/me" className={`k-nav-item ${isMe ? "active" : ""}`}>
            <span className="k-ico"><Icon name="accountSearch" /></span>
            <span className="k-item-text">Finde dich selbst</span>
          </Link>
          <Link href="/kiosk/woerter" className={`k-nav-item ${isWords ? "active" : ""}`}>
            <span className="k-ico"><Icon name="magnify" /></span>
            <span className="k-item-text">Finde ein Wort</span>
          </Link>
        </nav>

        <div className="k-side-divider" />
        <div className="k-side-label">Kanäle ({channels.length})</div>
        <div className="k-chan-list">
          {channels.map((c) => (
            <Link
              key={c.id}
              href={`/kiosk/c/${c.id}`}
              className={`k-chan ${activeChannel === c.id ? "active" : ""}`}
            >
              <span className="k-chan-ico">
                <span className="k-chan-dot" style={{ background: dot(c.id) }} />
              </span>
              <span className="k-item-text">{c.title ?? c.handle ?? c.id}</span>
              <span className="k-chan-subs">{fmtShort(c.subscribers)}</span>
            </Link>
          ))}
        </div>

        <div className="k-side-footer">
          <div className="k-side-divider" />
          <button
            type="button"
            className="k-foot-item"
            title="Einstellungen"
            onClick={() => setSettingsCount((n) => n + 1)}
          >
            <span className="k-ico">
              <Icon name="cog" />
              <span className="k-foot-badge-mini">{settingsCount}</span>
            </span>
            <span className="k-item-text">Einstellungen</span>
            <span className="k-foot-badge">{settingsCount}</span>
          </button>
          <button
            type="button"
            className={`k-foot-item ${panel === "notes" ? "active" : ""}`}
            title="Benachrichtigungen"
            onClick={() => setPanel((p) => (p === "notes" ? "none" : "notes"))}
          >
            <span className="k-ico"><Icon name="bell" /></span>
            <span className="k-item-text">Benachrichtigungen</span>
          </button>
          <button
            type="button"
            className={`k-foot-item k-foot-user ${panel === "account" ? "active" : ""}`}
            title="datenkrake"
            onClick={() => setPanel((p) => (p === "account" ? "none" : "account"))}
          >
            <span className="k-avatar">D</span>
            <span className="k-item-text">datenkrake</span>
          </button>
        </div>
      </aside>

      <div className="k-main">
        <header className="k-toolbar">
          {isHome ? (
            <Suspense fallback={<span className="k-toolbar-title">Übersicht</span>}>
              <OverviewTabBar />
            </Suspense>
          ) : activeChannel ? (
            <Suspense fallback={<span className="k-toolbar-title">{title}</span>}>
              <ChannelTabBar />
            </Suspense>
          ) : (
            <span className="k-toolbar-title">{title}</span>
          )}
          <Clock />
        </header>
        <div className="k-content">{children}</div>
      </div>

      <NotificationDrawer open={panel === "notes"} onClose={closePanel} />
      <AccountDialog open={panel === "account"} onClose={closePanel} channelCount={channels.length} />
    </div>
  );
}
