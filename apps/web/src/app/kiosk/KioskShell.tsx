"use client";

import type { ReactNode } from "react";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ChannelRow } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { thumbHref } from "@/lib/thumbs";
import { OverviewTabBar } from "./OverviewTabBar";
import { ChannelTabBar } from "./ChannelTabBar";
import { VideoTabBar } from "./VideoTabBar";
import { QuizTabBar } from "./QuizTabBar";
import { QuizTimerProvider } from "./quizTimer";
import { PlayGateProvider } from "./playGate";
import { NotificationDrawer, AccountDialog, SettingsBody, SETTINGS_PENDING } from "./KioskPanels";
import { SettingsToolbar, sectionDefaultTab, sectionTabs, sectionTitle } from "./KioskSettingsSections";
import { applyDisplay } from "./kioskDisplay";
import { KioskKeyboard } from "./KioskKeyboard";
import { UrlWatch, useBackTarget, useTapFeedback } from "./kioskNav";
import { useIdleReset } from "./kioskIdle";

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
  pencil:
    "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z",
  gamepad:
    "M7.97,16L5,19C4.67,19.3 4.23,19.5 3.75,19.5A1.75,1.75 0 0,1 2,17.75V17.5L3,10.12C3.21,7.81 5.14,6 7.5,6H16.5C18.86,6 20.79,7.81 21,10.12L22,17.5V17.75A1.75,1.75 0 0,1 20.25,19.5C19.77,19.5 19.33,19.3 19,19L16.03,16H7.97M7,8V10H5V11H7V13H8V11H10V10H8V8H7M16.5,8A0.75,0.75 0 0,0 15.75,8.75A0.75,0.75 0 0,0 16.5,9.5A0.75,0.75 0 0,0 17.25,8.75A0.75,0.75 0 0,0 16.5,8M14.75,9.75A0.75,0.75 0 0,0 14,10.5A0.75,0.75 0 0,0 14.75,11.25A0.75,0.75 0 0,0 15.5,10.5A0.75,0.75 0 0,0 14.75,9.75M18.25,9.75A0.75,0.75 0 0,0 17.5,10.5A0.75,0.75 0 0,0 18.25,11.25A0.75,0.75 0 0,0 19,10.5A0.75,0.75 0 0,0 18.25,9.75M16.5,11.5A0.75,0.75 0 0,0 15.75,12.25A0.75,0.75 0 0,0 16.5,13A0.75,0.75 0 0,0 17.25,12.25A0.75,0.75 0 0,0 16.5,11.5Z",
  // mdiBullhorn
  bullhorn:
    "M12,8H4A2,2 0 0,0 2,10V14A2,2 0 0,0 4,16H5V20A1,1 0 0,0 6,21H8A1,1 0 0,0 9,20V16H12L17,20V4L12,8M21.5,12C21.5,13.71 20.54,15.26 19,16V8C20.53,8.75 21.5,10.3 21.5,12Z",
  // mdiLightbulb — the fun-facts page
  lightbulb:
    "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z",
  // mdiFormatListChecks — the data-driven recipe / checklist
  recipe:
    "M3,5H9V11H3V5M5,7V9H7V7H5M11,7H21V9H11V7M11,15H21V17H11V15M5,20L1.5,16.5L2.91,15.09L5,17.17L9.59,12.58L11,14L5,20Z",
  arrowLeft: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
};

function Icon({ name }: { name: keyof typeof ICONS | string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.dashboard} />
    </svg>
  );
}

function Clock() {
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  const [sec, setSec] = useState<string>("");

  // Wall clock: the date and HH:MM:SS only carry second granularity, so a 1 Hz
  // tick is all they need. Seconds sit in their own span so the Anzeige
  // settings can hide them (kioskDisplay.ts).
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
        }),
      );
      setSec(String(d.getSeconds()).padStart(2, "0"));
    };
    tick();
    const t = setInterval(tick, 1_000);
    return () => clearInterval(t);
  }, []);

  return (
    <span className="k-clock">
      <span className="k-clock-date">{date}</span>
      <span className="k-clock-sep">|</span>
      <span className="k-clock-time">
        {time}
        {sec && <span className="k-clock-sec">:{sec}</span>}&nbsp;Uhr
      </span>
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
  // path + query, reported by UrlWatch (tab switches only change the query);
  // null until the first report so the trail doesn't start with a half URL
  const [url, setUrl] = useState<string | null>(null);
  const navigating = useTapFeedback(url);
  const { target: back, restart } = useBackTarget(url, channels);

  // Which footer overlay is open: the notification drawer, the account dialog,
  // or the (fake) Home-Assistant settings screen.
  const [panel, setPanel] = useState<"none" | "notes" | "account" | "settings">("none");
  const closePanel = () => setPanel("none");

  // Settings sub-page navigation as a stack so e.g. System → Speicher → back
  // returns to System. Lifted here so the top app bar can show the back arrow +
  // section tabs like HA's subpages. Empty stack = the settings dashboard.
  const [settingsStack, setSettingsStack] = useState<string[]>([]);
  const [sectionTab, setSectionTab] = useState<string>("");
  const settingsSection = settingsStack.length ? settingsStack[settingsStack.length - 1] : null;
  const pushSection = (key: string | null) =>
    key === null ? setSettingsStack([]) : setSettingsStack((s) => [...s, key]);
  const goBack = () => setSettingsStack((s) => s.slice(0, -1));
  // Whenever the visible section changes (push or pop), reset its active tab.
  useEffect(() => {
    setSectionTab(settingsSection ? sectionDefaultTab(settingsSection) : "");
  }, [settingsSection]);
  // That effect only runs after the new section's first render, which would
  // otherwise get the previous section's tab ("" from the dashboard) and crash
  // tabbed pages like Geräte & Dienste — so validate it during render too.
  const tabs = settingsSection ? sectionTabs(settingsSection) : [];
  const activeTab = tabs.some((t) => t.key === sectionTab) ? sectionTab : (tabs[0]?.key ?? "");
  // Leaving settings returns to the dashboard view.
  useEffect(() => {
    if (panel !== "settings") setSettingsStack([]);
  }, [panel]);

  // The settings share the page's scroll pane: they open at the top, and closing
  // them puts the page back where it was (unless a sidebar tap left for another).
  const contentRef = useRef<HTMLDivElement>(null);
  const pageScroll = useRef<{ url: string | null; top: number } | null>(null);
  const settingsOpen = panel === "settings";
  // A link inside the settings (the Dashboards list) closes them, also when it
  // points at the page already open under them.
  useEffect(() => {
    const c = contentRef.current;
    if (!settingsOpen || !c) return;
    const onClick = (e: MouseEvent) => {
      // real page links only: the fake tip links ("Foren", "Blog", …) point at "#"
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a && !a.getAttribute("href")!.startsWith("#")) setPanel("none");
    };
    c.addEventListener("click", onClick);
    return () => c.removeEventListener("click", onClick);
  }, [settingsOpen]);

  // read before the page is hidden: afterwards the pane has clamped its scroll
  const toggleSettings = () => {
    if (!settingsOpen) pageScroll.current = { url, top: contentRef.current?.scrollTop ?? 0 };
    setPanel((p) => (p === "settings" ? "none" : "settings"));
  };
  useLayoutEffect(() => {
    const c = contentRef.current;
    if (!c) return;
    if (settingsOpen) {
      c.scrollTo({ top: 0, behavior: "instant" });
    } else if (pageScroll.current) {
      if (pageScroll.current.url === url) c.scrollTo({ top: pageScroll.current.top, behavior: "instant" });
      pageScroll.current = null;
    }
    // only on opening and closing; url is read, not watched
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsOpen]);

  // The badge next to Einstellungen mirrors HA: the number of pending repairs +
  // updates waiting on the settings screen.
  const settingsCount = SETTINGS_PENDING;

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

  // Narrow viewport handling, mirroring HA's home-assistant-main: below 870px the
  // sidebar stops being a docked rail and becomes a modal drawer that slides over
  // the content. HA uses the same matchMedia breakpoint.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 870px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Drawer open state only applies in narrow mode. Like HA, navigating to a new
  // view closes the drawer — and any open footer panel (e.g. the settings view).
  const [drawerOpen, setDrawerOpen] = useState(false);
  useEffect(() => {
    setDrawerOpen(false);
    setPanel("none");
  }, [path]);

  // Return to the start when the screen has been left alone: the next visitor
  // finds the Übersicht at the top, not the last one's page, search or settings.
  const idle = useIdleReset(
    () => {
      const c = document.querySelector(".kiosk .k-content");
      const a = document.activeElement;
      return (
        url !== "/kiosk" ||
        panel !== "none" ||
        drawerOpen ||
        collapsed ||
        (c?.scrollTop ?? 0) > 0 ||
        (a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement)
      );
    },
    () => {
      setPanel("none");
      setSettingsStack([]);
      setDrawerOpen(false);
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (collapsed) {
        setCollapsed(false);
        localStorage.setItem("kioskSidebarCollapsed", "0");
      }
      if (url !== "/kiosk") restart("/kiosk");
      else document.querySelector(".kiosk .k-content")?.scrollTo({ top: 0, behavior: "instant" });
    },
  );

  // Escape backs out one level: from a settings sub-page to the dashboard, then
  // out of settings entirely — like stepping back through HA's panels.
  useEffect(() => {
    if (panel !== "settings") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (settingsSection) goBack();
      else setPanel("none");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, settingsSection]);

  // The kiosk is a fixed full-screen overlay, but the admin chrome from the root
  // layout still lives in the document behind it. On a phone that chrome's wide
  // nav row overflows and gives the whole document a horizontal scrollbar, which
  // also breaks the fixed overlay's sizing. Lock document scroll while the kiosk
  // is mounted so only the kiosk's own panes scroll — same as HA's app shell.
  useEffect(() => {
    const html = document.documentElement;
    const { body } = document;
    const prev = { html: html.style.overflow, body: body.style.overflow };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
    };
  }, []);

  // Per-device display settings (scale, hidden clock parts, …). The layout's
  // inline script applies them on a full page load; this covers arriving here by
  // client-side navigation, where that script doesn't run.
  useLayoutEffect(() => {
    applyDisplay();
  }, []);

  // The docked-rail collapse is a desktop-only affordance; in drawer mode the
  // sidebar always shows fully expanded (HA's alwaysExpand when narrow).
  const showCollapsed = collapsed && !narrow;

  const inSettings = panel === "settings";
  const isHome = path === "/kiosk";
  const isMe = path === "/kiosk/me";
  const isFunfacts = path === "/kiosk/funfacts";
  const isWords = path === "/kiosk/woerter";
  const isRezept = path === "/kiosk/rezept";
  const isQuiz = path === "/kiosk/quiz";
  // the id segment only, so the fans pages below a channel keep it highlighted
  const activeChannel = path.startsWith("/kiosk/c/")
    ? decodeURIComponent(path.split("/")[3] ?? "")
    : null;
  const isVideo = path.startsWith("/kiosk/v/");

  // Toolbar title mirrors the HA top app bar, which shows the current view name.
  const activeChan = activeChannel ? channels.find((c) => c.id === activeChannel) : null;
  let title = "datenkrake";
  if (isHome) title = "Übersicht";
  else if (isMe) title = "Finde dich selbst";
  else if (isWords) title = "Finde ein Wort";
  else if (isFunfacts) title = "Fun Facts";
  else if (isRezept) title = "Das Rezept";
  else if (isQuiz) title = "Quiz";
  else if (activeChan) title = activeChan.title ?? activeChan.handle ?? activeChan.id;
  else if (path.startsWith("/kiosk/v/")) title = "Video";
  // the page under the settings overlay, which the settings back button returns to
  const pageTitle = title;
  if (inSettings) title = "Einstellungen";

  return (
    <QuizTimerProvider>
    <div
      className={`kiosk ${fontClass ?? ""} ${showCollapsed ? "collapsed" : ""} ${
        narrow && drawerOpen ? "drawer-open" : ""
      } ${navigating ? "k-navigating" : ""}`}
    >
      <Suspense fallback={null}>
        <UrlWatch path={path} onChange={setUrl} />
      </Suspense>
      <aside className="k-side">
        <div className="k-menu">
          <button
            type="button"
            className="k-menu-btn"
            aria-label={narrow ? "Menü schließen" : "Menü ein-/ausklappen"}
            onClick={() => (narrow ? setDrawerOpen(false) : toggleSidebar())}
          >
            <Icon name={showCollapsed ? "menu" : "menuOpen"} />
          </button>
          <Link href="/kiosk" className="k-menu-title" onClick={closePanel}>datenkrake</Link>
        </div>

        <nav className="k-nav">
          <Link href="/kiosk" className={`k-nav-item ${isHome && !inSettings ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="dashboard" /></span>
            <span className="k-item-text">Übersicht</span>
          </Link>
          <Link href="/kiosk/rezept" className={`k-nav-item ${isRezept ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="recipe" /></span>
            <span className="k-item-text">Rezept</span>
          </Link>
          <Link href="/kiosk/quiz" className={`k-nav-item ${isQuiz ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="gamepad" /></span>
            <span className="k-item-text">Quiz</span>
          </Link>
          <Link href="/kiosk/me" className={`k-nav-item ${isMe ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="accountSearch" /></span>
            <span className="k-item-text">Finde dich selbst</span>
          </Link>
          <Link href="/kiosk/woerter" className={`k-nav-item ${isWords ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="magnify" /></span>
            <span className="k-item-text">Finde ein Wort</span>
          </Link>
          <Link href="/kiosk/funfacts" className={`k-nav-item ${isFunfacts ? "active" : ""}`} onClick={closePanel}>
            <span className="k-ico"><Icon name="lightbulb" /></span>
            <span className="k-item-text">Fun Facts</span>
          </Link>
        </nav>

        <div className="k-side-divider" />
        <div className="k-side-label">Kanäle ({channels.length})</div>
        <div className="k-chan-list">
          {[...channels]
            .sort((a, b) => Number(b.subscribers ?? 0) - Number(a.subscribers ?? 0))
            .map((c) => (
            <Link
              key={c.id}
              href={`/kiosk/c/${c.id}`}
              className={`k-chan ${activeChannel === c.id ? "active" : ""}`}
              onClick={closePanel}
            >
              <span className="k-chan-ico">
                {c.avatar_path ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="k-chan-avatar" src={thumbHref(c.avatar_path)} alt="" loading="lazy" />
                ) : (
                  <span className="k-chan-dot" style={{ background: dot(c.id) }} />
                )}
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
            className={`k-foot-item ${panel === "settings" ? "active" : ""}`}
            title="Einstellungen"
            onClick={toggleSettings}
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
            <span className="k-avatar">Z</span>
            <span className="k-item-text">Zuhause</span>
          </button>
        </div>
      </aside>

      <div className="k-main">
        <header className={`k-toolbar ${isQuiz ? "k-toolbar-quiz" : ""}`}>
          <button
            type="button"
            className="k-toolbar-menu"
            aria-label="Menü öffnen"
            onClick={() => setDrawerOpen(true)}
          >
            <Icon name="menu" />
          </button>
          {inSettings ? (
            settingsSection ? (
              <SettingsToolbar
                section={settingsSection}
                onBack={goBack}
                tab={activeTab}
                setTab={setSectionTab}
              />
            ) : (
              <>
                <button type="button" className="k-toolbar-back" aria-label="Einstellungen schließen" onClick={closePanel}>
                  <Icon name="arrowLeft" />
                </button>
                <span className="k-toolbar-title">Einstellungen</span>
              </>
            )
          ) : isHome ? (
            <Suspense fallback={<span className="k-toolbar-title">Übersicht</span>}>
              <OverviewTabBar />
            </Suspense>
          ) : activeChannel ? (
            <Suspense fallback={<span className="k-toolbar-title">{title}</span>}>
              <ChannelTabBar />
            </Suspense>
          ) : isVideo ? (
            <Suspense fallback={<span className="k-toolbar-title">{title}</span>}>
              <VideoTabBar />
            </Suspense>
          ) : isQuiz ? (
            <Suspense fallback={<span className="k-toolbar-title">{title}</span>}>
              <QuizTabBar />
            </Suspense>
          ) : (
            <span className="k-toolbar-title">{title}</span>
          )}
          {/* HA's subpage app bar has no clock — hide it inside settings sub-pages */}
          {!settingsSection && <Clock />}
        </header>
        <div className="k-content" ref={contentRef}>
          {inSettings && (
            <SettingsBody
              channels={channels}
              section={settingsSection}
              setSection={pushSection}
              tab={activeTab}
              setTab={setSectionTab}
            />
          )}
          {/* The page stays mounted under the settings, only hidden, so closing them
              brings back its search, game round and scroll position. `contents`
              keeps it a direct child of the pane for the layout. */}
          <div style={{ display: inSettings ? "none" : "contents" }}>
            {isQuiz ? (
              // The games are gated behind a badge scan; the provider listens for the
              // scanner and arms each play-through (see GameGate around every game).
              <PlayGateProvider>{children}</PlayGateProvider>
            ) : (
              children
            )}
          </div>
        </div>
        {/* Back to the page the visitor came from, low on the screen where every
            hand reaches; labelled with where it leads. */}
        {inSettings ? (
          <button type="button" className="k-back-fab" onClick={settingsSection ? goBack : closePanel}>
            <Icon name="arrowLeft" />
            <span>
              {settingsStack.length > 1
                ? sectionTitle(settingsStack[settingsStack.length - 2]!)
                : settingsSection
                  ? "Einstellungen"
                  : pageTitle}
            </span>
          </button>
        ) : (
          back && (
            <Link href={back.href} scroll={back.kind === "root"} data-nav={back.kind} className="k-back-fab">
              <Icon name="arrowLeft" />
              <span>{back.label}</span>
            </Link>
          )
        )}
      </div>

      {/* Scrim behind the modal sidebar drawer (narrow only); tap to dismiss. */}
      <button
        type="button"
        className="k-side-scrim"
        aria-label="Menü schließen"
        tabIndex={drawerOpen ? 0 : -1}
        onClick={() => setDrawerOpen(false)}
      />

      {idle.left !== null && (
        <div className="k-scrim center open" onClick={idle.stay}>
          <div className="k-dialog open k-idle" role="alertdialog" aria-labelledby="k-idle-title">
            <div className="k-dialog-title" id="k-idle-title">Noch da?</div>
            <p className="k-dialog-lead">Sonst geht es gleich zurück zur Übersicht.</p>
            <div className="k-idle-count">{fmtNum(idle.left)}</div>
            <button type="button" className="k-ha-btn filled">Weiter</button>
          </div>
        </div>
      )}

      <NotificationDrawer open={panel === "notes"} onClose={closePanel} />
      <AccountDialog open={panel === "account"} onClose={closePanel} channelCount={channels.length} />
      <KioskKeyboard />
    </div>
    </QuizTimerProvider>
  );
}
