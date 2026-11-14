"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { ChannelRow } from "@/lib/api";
import { fmtShort } from "@/lib/fmt";
import { Glyph, SI, SettingsRow, type SetItem } from "./KioskPanels";
import {
  DEFAULT_PREFS,
  PIN_LENGTH,
  SCALE_STEPS,
  checkPin,
  readPrefs,
  readScale,
  resetDisplay,
  setPref,
  setScale,
  subscribeDisplay,
  type DisplayPref,
  type DisplayPrefs,
} from "./kioskDisplay";
import { useQuizTimer } from "./quizTimer";
import { OVERVIEW_TABS } from "./overviewTabs";
import { QUIZ_TABS } from "./quizTabs";
import { useDeviceLight, setDeviceLight } from "./kioskLight";
import { useLights } from "./LightsCard";

// ---------------------------------------------------------------------------
// Full Home-Assistant settings sub-pages. Each nav row on the settings screen
// opens one of these. They mirror the real HA config panels (hass-subpage with
// a back arrow + title, ha-cards, ha-config-navigation-list rows, integration
// cards, the About version card, the developer-tools states table …) and are
// filled with the kiosk's actual data — the tracked YouTube channels, the
// project's real stack — plus the same made-up add-ons used elsewhere.
// References: src/panels/config/info/ha-config-info.ts,
// core/ha-config-system-navigation.ts, ha-panel-config.ts (configSections).
// ---------------------------------------------------------------------------

type Tab = { key: string; label: string; d: string };

type Ctx = {
  channels: ChannelRow[];
  onOpen: (section: string) => void;
  // tab state for tabbed sections lives in KioskShell so the top app bar can
  // host the tabs (like HA's hass-tabs-subpage); the content reads it here.
  tab: string;
  setTab: (t: string) => void;
};

// Tabs for the tabbed (full-width) sections. Kept as a function — not module
// consts — so the SI references aren't evaluated at import time (KioskPanels
// imports this file back, so a top-level SI access hits the TDZ during init).
export function sectionTabs(section: string): Tab[] {
  switch (section) {
    case "devices":
      return [
        { key: "integrations", label: "Integrationen", d: SI.puzzle },
        { key: "devices", label: "Geräte", d: SI.devices },
        { key: "entities", label: "Entitäten", d: SI.shape },
        { key: "helpers", label: "Helfer", d: SI.cog },
      ];
    case "automations":
      return [
        { key: "automations", label: "Automationen", d: SI.robot },
        { key: "scenes", label: "Szenen", d: SI.palette },
        { key: "scripts", label: "Skripte", d: SI.scriptText },
        { key: "blueprints", label: "Blueprints", d: SI.paletteSwatch },
      ];
    case "areas":
      return [
        { key: "areas", label: "Bereiche", d: SI.sofa },
        { key: "labels", label: "Labels", d: SI.label },
        { key: "zones", label: "Zonen", d: SI.map },
      ];
    case "people":
      return [
        { key: "persons", label: "Personen", d: SI.account },
        { key: "users", label: "Benutzer", d: SI.badgeAccount },
      ];
    case "developer":
      return [
        { key: "states", label: "Zustände", d: SI.shape },
        { key: "actions", label: "Aktionen", d: SI.robot },
        { key: "template", label: "Vorlage", d: SI.scriptText },
        { key: "events", label: "Ereignisse", d: SI.alert },
        { key: "statistics", label: "Statistiken", d: SI.chip },
      ];
    default:
      return [];
  }
}

export function sectionDefaultTab(section: string): string {
  return sectionTabs(section)[0]?.key ?? "";
}

// A section's page title, for the back button that leads to it.
export function sectionTitle(section: string): string {
  return SECTIONS[section]?.title ?? "Einstellungen";
}

// A titled ha-card holding a vertical list of navigation rows.
function NavCard({ items, onOpen }: { items: SetItem[]; onOpen: (s: string) => void }) {
  return (
    <section className="k-set-card">
      {items.map((it) => (
        <SettingsRow key={it.title} item={it} onClick={it.section ? () => onOpen(it.section!) : undefined} />
      ))}
    </section>
  );
}

// HA integration card (ha-integration-card + ha-integration-header): a header
// row with the brand icon (40×40), the name, and a chevron, then a divider and a
// card-actions row with the accent-coloured count and the custom/cloud badges.
type Integration = {
  d: string;
  color: string;
  title: string;
  count: string;
  custom?: boolean;
  cloud?: boolean;
};
function IntegrationCard({ item }: { item: Integration }) {
  return (
    <div className="k-int-card">
      <div className="k-int-head">
        <span className="k-int-logo" style={{ background: item.color }}>
          <Glyph d={item.d} />
        </span>
        <span className="k-int-name">{item.title}</span>
        <span className="k-int-next"><Glyph d={SI.chevron} /></span>
      </div>
      <div className="k-int-actions">
        <span className="k-int-count">{item.count}</span>
        <span className="k-int-badges">
          {item.custom && <span className="k-int-badge custom" title="Benutzerdefinierte Integration"><Glyph d={SI.cube} /></span>}
          {item.cloud && <span className="k-int-badge cloud" title="Hängt von der Cloud ab"><Glyph d={SI.web} /></span>}
        </span>
      </div>
    </div>
  );
}

// "Entdeckt" (discovered) card: centred logo + name + flow name, then Ignorieren
// / Hinzufügen actions — mirrors ha-config-flow-card.
function DiscoveredCard({ item }: { item: { d: string; color: string; title: string; flow: string } }) {
  return (
    <div className="k-int-card k-int-disc">
      <div className="k-int-disc-body">
        <span className="k-int-logo" style={{ background: item.color }}><Glyph d={item.d} /></span>
        <span className="k-int-disc-name">{item.title}</span>
        <span className="k-int-disc-flow">{item.flow}</span>
      </div>
      <div className="k-int-disc-actions">
        <button type="button" className="k-ha-btn plain">Ignorieren</button>
        <button type="button" className="k-ha-btn filled">Hinzufügen</button>
      </div>
    </div>
  );
}


// Small "ha-card" section header used above grids/lists.
function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="k-sub-section-h">{children}</h2>;
}

// Full-width tabbed-page body (HA hass-tabs-subpage content): an optional sticky
// search row + a padded content area, plus the floating "+" create button.
function WidePage({
  search,
  placeholder = "Suchen",
  fab,
  children,
}: {
  search?: boolean;
  placeholder?: string;
  fab?: string;
  children: ReactNode;
}) {
  return (
    <div className="k-int-page">
      {search && (
        <div className="k-int-search">
          <span className="k-int-search-field">
            <Glyph d={SI.magnify} />
            <input type="text" placeholder={placeholder} aria-label="Suchen" />
          </span>
          <button type="button" className="k-icon-btn" aria-label="Filtern"><Glyph d={SI.filterVariant} /></button>
        </div>
      )}
      <div className="k-int-content">{children}</div>
      {fab && (
        <button type="button" className="k-fab" aria-label={fab}>
          <Glyph d={SI.plus} />
          <span>{fab}</span>
        </button>
      )}
    </div>
  );
}

// A full-width data-table-style list row: leading icon tile, name + secondary,
// and a trailing meta/affordance. Mirrors HA's list rows.
function WideRow({ d, color, title, sub, meta }: { d: string; color: string; title: string; sub?: string; meta?: ReactNode }) {
  return (
    <div className="k-wrow">
      <span className="k-wrow-ico" style={{ background: color }}><Glyph d={d} /></span>
      <span className="k-wrow-text">
        <span className="k-wrow-title">{title}</span>
        {sub && <span className="k-wrow-sub">{sub}</span>}
      </span>
      {meta != null && <span className="k-wrow-meta">{meta}</span>}
    </div>
  );
}

// HA ha-data-table: a header row of column titles over rows of cells. Columns
// line up via a shared grid template. Reproduces the automation/scene/script/
// person/user tables (plain state icon, main name column, toggle, overflow ⋮).
type DTCol = { key: string; title?: string; kind?: "icon" | "main" | "text" | "toggle" | "actions"; grow?: number };
type DTRow = { id: string } & Record<string, string | boolean>;

function colWidth(c: DTCol): string {
  switch (c.kind) {
    case "icon": return "56px";
    case "toggle": return "90px";
    case "actions": return "56px";
    case "main": return `minmax(0, ${c.grow ?? 2}fr)`;
    default: return "minmax(0, 1fr)";
  }
}

function DataTable({ cols, rows }: { cols: DTCol[]; rows: DTRow[] }) {
  const template = cols.map(colWidth).join(" ");
  return (
    <section className="k-dt" style={{ "--dt-cols": template } as CSSProperties}>
      <div className="k-dt-head">
        {cols.map((c) => (
          <span key={c.key} className="k-dt-h">
            {c.kind === "icon" || c.kind === "actions" ? "" : c.title}
          </span>
        ))}
      </div>
      {rows.map((r) => (
        <div className="k-dt-row" key={r.id}>
          {cols.map((c) => {
            if (c.kind === "icon")
              return <span key={c.key} className="k-dt-icon"><Glyph d={String(r[c.key])} /></span>;
            if (c.kind === "toggle")
              return <span key={c.key} className="k-dt-toggle"><span className={`k-switch ${r[c.key] ? "on" : ""}`} /></span>;
            if (c.kind === "actions")
              return <span key={c.key} className="k-dt-actions"><Glyph d={SI.dotsVertical} /></span>;
            return (
              <span key={c.key} className={c.kind === "main" ? "k-dt-main" : "k-dt-text"}>
                {String(r[c.key] ?? "")}
              </span>
            );
          })}
        </div>
      ))}
    </section>
  );
}

// =====================  individual sections  ===============================

function AboutSection({ channels }: Ctx) {
  const tracked = channels.reduce((n, c) => n + Number(c.tracked_videos ?? 0), 0);
  const versions: Array<[string, string]> = [
    ["Installationstyp", "Container (datenkrake)"],
    ["Core", "2026.6.1"],
    ["Supervisor", "2026.05.3"],
    ["Operating System", "15.1"],
    ["Frontend", "20260619.0"],
  ];
  const pages: Array<{ d: string; color: string; label: string }> = [
    { d: SI.update, color: "#4A5963", label: "Änderungsprotokoll" },
    { d: SI.info, color: "#3B808E", label: "Danksagungen" },
    { d: SI.image, color: "#C65326", label: "Fanartikel" },
    { d: SI.homeAssistant, color: "#0D47A1", label: "Eine Funktion vorschlagen" },
    { d: SI.alert, color: "#F1C447", label: "Einen Fehler melden" },
    { d: SI.account, color: "#B1345C", label: "Hilfe" },
    { d: SI.fileDocument, color: "#518C43", label: "Lizenz" },
  ];
  return (
    <>
      <section className="k-set-card k-about-head">
        <span className="k-about-logo"><Glyph d={SI.homeAssistant} /></span>
        <p className="k-about-name">Home Assistant</p>
        <ul className="k-about-versions">
          {versions.map(([k, v]) => (
            <li key={k}>
              <span className="k-about-vlabel">{k}</span>
              <span className="k-about-v">{v}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="k-set-card k-about-ohf">
        <div>Ein stolzer Teil der Open Home Foundation</div>
        <div className="k-about-ohf-mark">openhomefoundation.org</div>
      </section>

      <section className="k-set-card">
        {pages.map((p) => (
          <div className="k-set-row" key={p.label} role="button" tabIndex={0}>
            <span className="k-set-ico" style={{ background: p.color }}><Glyph d={p.d} /></span>
            <span className="k-set-text"><span className="k-set-title">{p.label}</span></span>
            <span className="k-set-chev"><Glyph d={SI.openInNew} /></span>
          </div>
        ))}
      </section>

      <p className="k-set-tip">
        <span className="k-set-tip-text">
          datenkrake verfolgt {channels.length} Kanäle und {fmtShort(tracked)} Videos. Gebaut mit
          Node · TypeScript · PostgreSQL.
        </span>
      </p>
    </>
  );
}

// HA's full-screen boot/loading splash (index.html.template #ha-launch-screen):
// the blue logo, a spinner and "Loading data", with the OHF badge at the bottom.
function RestartScreen() {
  return (
    <div className="k-boot">
      <svg className="k-boot-logo" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
        <path fill="#18BCF2" d="M240 224.762a15 15 0 0 1-15 15H15a15 15 0 0 1-15-15v-90c0-8.25 4.77-19.769 10.61-25.609l98.78-98.7805c5.83-5.83 15.38-5.83 21.21 0l98.79 98.7895c5.83 5.83 10.61 17.36 10.61 25.61v90-.01Z" />
        <path fill="#F2F4F9" d="m107.27 239.762-40.63-40.63c-2.09.72-4.32 1.13-6.64 1.13-11.3 0-20.5-9.2-20.5-20.5s9.2-20.5 20.5-20.5 20.5 9.2 20.5 20.5c0 2.33-.41 4.56-1.13 6.65l31.63 31.63v-115.88c-6.8-3.3395-11.5-10.3195-11.5-18.3895 0-11.3 9.2-20.5 20.5-20.5s20.5 9.2 20.5 20.5c0 8.07-4.7 15.05-11.5 18.3895v81.27l31.46-31.46c-.62-1.96-.96-4.04-.96-6.2 0-11.3 9.2-20.5 20.5-20.5s20.5 9.2 20.5 20.5-9.2 20.5-20.5 20.5c-2.5 0-4.88-.47-7.09-1.29L129 208.892v30.88z" />
      </svg>
      <div className="k-boot-spinner" />
      <div className="k-boot-text">Loading data</div>
      <div className="k-boot-ohf">
        <span className="k-boot-ohf-1">Home Assistant is a project by the</span>
        <span className="k-boot-ohf-2">Open Home Foundation</span>
      </div>
    </div>
  );
}

function useKioskScale(): number {
  return useSyncExternalStore(subscribeDisplay, readScale, () => 1);
}

function useDisplayPrefs(): DisplayPrefs {
  return useSyncExternalStore(subscribeDisplay, readPrefs, () => DEFAULT_PREFS);
}

const pct = (s: number) => Math.round(s * 100);

function SystemSection({ onOpen }: Ctx) {
  const [restarting, setRestarting] = useState(false);
  useEffect(() => {
    if (!restarting) return;
    const t = setTimeout(() => setRestarting(false), 10000);
    return () => clearTimeout(t);
  }, [restarting]);
  const scale = useKioskScale();

  const rows: SetItem[] = [
    // the one real setting in here
    { d: SI.monitor, color: "#546E7A", title: "Anzeige", sub: `Skalierung ${pct(scale)}\u202f%, Uhr, Seitenleiste, Tastatur – nur auf diesem Gerät, mit PIN`, section: "sys-display" },
    { d: SI.update, color: "#4A5963", title: "Updates", sub: "31 ausstehende Updates", section: "sys-updates" },
    { d: SI.console, color: "#4A5963", title: "Protokolle", sub: "Die Protokolle des Systems anzeigen", section: "sys-logs" },
    { d: SI.cloudLock, color: "#0288D1", title: "Backups", sub: "Letztes Backup: noch nie (Trust-Based Backup glaubt an dich)", section: "sys-backups" },
    { d: SI.network, color: "#3263C3", title: "Netzwerk", sub: "Externer Zugriff: aktiviert", section: "sys-network" },
    { d: SI.harddisk, color: "#4CAF50", title: "Speicher", sub: "78\u202f% belegt · 41\u00a0GB frei", section: "sys-storage" },
    { d: SI.chip, color: "#E48629", title: "Hardware", sub: "Generic x86-64 · 8 GB RAM (OOM-gefährdet)", section: "sys-hardware" },
    { d: SI.cog, color: "#301ABE", title: "Analysen", sub: "Nutzungsdaten an niemanden senden", section: "sys-analytics" },
  ];
  return (
    <>
      <NavCard items={rows} onOpen={onOpen} />
      <section className="k-set-card k-sys-restart">
        <button type="button" className="k-ha-btn plain" onClick={() => setRestarting(true)}>
          <Glyph d={SI.power} />
          Home Assistant neu starten
        </button>
      </section>
      {restarting && <RestartScreen />}
    </>
  );
}

// ---- System sub-pages (the rows above) -----------------------------------

// Real, working page: per-device display settings (kioskDisplay.ts). −/+ walk
// Chrome's zoom ladder; the presets are one tap each, since every tap rescales
// the page and moves the buttons under the finger.
const SCALE_PRESETS = [0.75, 1, 1.25, 1.5, 2];

// The show/hide switches, grouped into cards like HA's settings pages.
const DISPLAY_GROUPS: Array<{
  title: string;
  rows: Array<{ key: DisplayPref; title: string; sub: string; needs?: DisplayPref }>;
}> = [
  {
    title: "Kopfzeile",
    rows: [
      { key: "clock", title: "Uhrzeit", sub: "Oben rechts in der Kopfzeile" },
      { key: "seconds", title: "Sekunden", sub: "Die Uhrzeit mit Sekunden", needs: "clock" },
      { key: "date", title: "Datum", sub: "Wochentag und Datum vor der Uhrzeit" },
    ],
  },
  {
    title: "Seitenleiste",
    rows: [
      { key: "channels", title: "Kanalliste", sub: "Alle Kanäle unter Übersicht, Rezept und Quiz" },
      { key: "subscribers", title: "Abonnentenzahlen", sub: "Hinter jedem Kanal in der Liste", needs: "channels" },
      { key: "badge", title: "Zähler an Einstellungen", sub: "Die Zahl offener Reparaturen und Updates" },
    ],
  },
  {
    title: "Bedienung",
    rows: [
      { key: "keyboard", title: "Bildschirmtastatur", sub: "QWERTZ-Tastatur am unteren Rand, sobald ein Textfeld angetippt wird" },
      { key: "reduceMotion", title: "Animationen reduzieren", sub: "Übergänge und Animationen aus, entlastet schwache Hardware" },
      { key: "hideCursor", title: "Mauszeiger ausblenden", sub: "Für reine Touch-Bedienung" },
    ],
  },
];

// A settings row that is itself the switch (ha-settings-row + ha-switch).
function ToggleRow({ title, sub, on, disabled, onChange }: { title: string; sub: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="k-set-row k-toggle-row"
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span className="k-set-text">
        <span className="k-set-title">{title}</span>
        <span className="k-set-sub">{sub}</span>
      </span>
      <span className={`k-switch ${on ? "on" : ""}`} />
    </button>
  );
}

// The page opens on a PIN pad (checkPin in kioskDisplay.ts). Unlocked it stays
// unlocked while you're on it; leaving the page, tapping Sperren or two idle
// minutes lock it again.
const PIN_IDLE_MS = 120_000;
const PIN_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

function SysDisplay() {
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    if (!unlocked) return;
    let t = window.setTimeout(() => setUnlocked(false), PIN_IDLE_MS);
    const bump = () => {
      clearTimeout(t);
      t = window.setTimeout(() => setUnlocked(false), PIN_IDLE_MS);
    };
    window.addEventListener("pointerdown", bump);
    window.addEventListener("keydown", bump);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
    };
  }, [unlocked]);
  return unlocked ? (
    <DisplaySettings onLock={() => setUnlocked(false)} />
  ) : (
    <PinPad onUnlock={() => setUnlocked(true)} />
  );
}

// Phone-style keypad: the TV has no keyboard. Digits/Backspace on a real
// keyboard work too. Checks as soon as the last digit is in.
function PinPad({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);

  function input(key: string) {
    if (key === "back") {
      setPin(pin.slice(0, -1));
      return;
    }
    const next = pin + key;
    if (next.length < PIN_LENGTH) {
      setPin(next);
      setWrong(false);
    } else if (checkPin(next)) {
      onUnlock();
    } else {
      setPin("");
      setWrong(true);
    }
  }

  // no deps: re-registers each render so the handler always sees the current pin
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) input(e.key);
      else if (e.key === "Backspace") input("back");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="k-set-card k-pin">
      <span className="k-set-ico" style={{ background: "#546E7A" }}><Glyph d={SI.lock} /></span>
      <p className="k-pin-title">Anzeige gesperrt</p>
      <p className={`k-pin-msg ${wrong ? "wrong" : ""}`} role="status">
        {wrong ? "Falscher PIN, bitte noch einmal" : "PIN eingeben, um die Anzeige-Einstellungen zu ändern"}
      </p>
      <div className="k-pin-dots" aria-label={`${pin.length} von ${PIN_LENGTH} Ziffern`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={`k-pin-dot ${i < pin.length ? "on" : ""}`} />
        ))}
      </div>
      <div className="k-pin-pad">
        {PIN_KEYS.map((d) => (
          <button key={d} type="button" className="k-pin-key" onClick={() => input(d)}>{d}</button>
        ))}
        <span />
        <button type="button" className="k-pin-key" onClick={() => input("0")}>0</button>
        <button type="button" className="k-pin-key plain" aria-label="Löschen" disabled={!pin} onClick={() => input("back")}>
          <Glyph d={SI.backspace} />
        </button>
      </div>
    </section>
  );
}

function DisplaySettings({ onLock }: { onLock: () => void }) {
  const scale = useKioskScale();
  const prefs = useDisplayPrefs();
  const quizTimer = useQuizTimer();
  const smaller = [...SCALE_STEPS].reverse().find((s) => s < scale);
  const larger = SCALE_STEPS.find((s) => s > scale);
  return (
    <>
      <section className="k-set-card k-kv-card">
        <div className="k-kv-h">
          <span className="k-set-ico" style={{ background: "#546E7A" }}><Glyph d={SI.monitor} /></span>
          <span className="k-set-text">
            <span className="k-set-title">Skalierung</span>
            <span className="k-set-sub">Macht die ganze Kiosk-Ansicht auf diesem Gerät größer oder kleiner</span>
          </span>
        </div>
        <div className="k-scale">
          <button
            type="button"
            className="k-scale-step"
            aria-label="Kleiner"
            disabled={smaller === undefined}
            onClick={() => smaller !== undefined && setScale(smaller)}
          >
            <Glyph d={SI.minus} />
          </button>
          <span className="k-scale-val">{pct(scale)}&#8239;%</span>
          <button
            type="button"
            className="k-scale-step"
            aria-label="Größer"
            disabled={larger === undefined}
            onClick={() => larger !== undefined && setScale(larger)}
          >
            <Glyph d={SI.plus} />
          </button>
        </div>
        <div className="k-scale-presets" role="group" aria-label="Voreinstellungen">
          {SCALE_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className={`k-scale-preset ${scale === p ? "on" : ""}`}
              aria-pressed={scale === p}
              onClick={() => setScale(p)}
            >
              {pct(p)}&#8239;%
            </button>
          ))}
        </div>
        <div className="k-kv-actions">
          <button type="button" className="k-ha-btn plain" disabled={scale === 1} onClick={() => setScale(1)}>
            Zurücksetzen
          </button>
        </div>
      </section>
      {DISPLAY_GROUPS.map((g) => (
        <div key={g.title} className="k-set-group">
          <CardTitle>{g.title}</CardTitle>
          <section className="k-set-card">
            {g.rows.map((r) => (
              <ToggleRow
                key={r.key}
                title={r.title}
                sub={r.sub}
                on={prefs[r.key]}
                disabled={r.needs !== undefined && !prefs[r.needs]}
                onChange={(v) => setPref(r.key, v)}
              />
            ))}
          </section>
        </div>
      ))}
      <LightSetting />
      <div className="k-set-group">
        <CardTitle>Quiz</CardTitle>
        <section className="k-set-card">
          <ToggleRow
            title="Rundenzeit"
            sub="Jede Quizrunde läuft gegen die Uhr"
            on={quizTimer.enabled}
            onChange={quizTimer.setEnabled}
          />
        </section>
      </div>
      <section className="k-set-card k-sys-restart k-display-actions">
        <button type="button" className="k-ha-btn plain" onClick={resetDisplay}>
          Alle Anzeige-Einstellungen zurücksetzen
        </button>
        <button type="button" className="k-ha-btn plain" onClick={onLock}>
          <Glyph d={SI.lock} />
          Sperren
        </button>
      </section>
      <p className="k-set-tip">
        <span className="k-set-tip-text">
          Gilt nur für diesen Bildschirm und bleibt nach einem Neustart erhalten. Sperrt sich
          nach zwei Minuten ohne Eingabe wieder.
        </span>
      </p>
    </>
  );
}

// Which DMX light this screen controls (kioskLight.ts). One switch per light,
// working like radio buttons; none on = no "Lichter" card on this screen.
// Below them, how the DMX bridge on the dongle's kiosk box is doing.
function LightSetting() {
  const mine = useDeviceLight();
  const data = useLights();
  const lights = data?.lights ?? [];
  const b = data?.bridge;
  const bridgeSub = !data
    ? "Verbinde …"
    : !b?.online
      ? b?.seen
        ? `Offline seit ${new Date(b.seen).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`
        : "Noch nie verbunden: Kiosk-Shell mit dmx.enabled starten"
      : b.connected
        ? `Sendet über ${b.port ?? "?"}`
        : `Online, aber kein DMX: ${b.error ?? "Dongle nicht gefunden"}`;
  return (
    <div className="k-set-group">
      <CardTitle>Licht</CardTitle>
      <section className="k-set-card">
        {lights.map((l) => (
          <ToggleRow
            key={l.entity_id}
            title={l.attributes.friendly_name}
            sub={`${l.entity_id} · zeigt die Karte „Lichter“ auf der Übersicht mit diesem Licht`}
            on={mine === l.entity_id}
            onChange={(v) => setDeviceLight(v ? l.entity_id : null)}
          />
        ))}
        {mine && !lights.some((l) => l.entity_id === mine) && data && (
          <ToggleRow title={mine} sub="Unbekanntes Licht" on onChange={() => setDeviceLight(null)} />
        )}
        <div className="k-set-row k-toggle-row" aria-live="polite">
          <span className="k-set-text">
            <span className="k-set-title">DMX-Brücke</span>
            <span className="k-set-sub">{bridgeSub}</span>
          </span>
        </div>
      </section>
    </div>
  );
}

function SysUpdates() {
  const updates = [
    { d: SI.bluetooth, color: "#16A085", name: "Zigbee2Drama", from: "1.7.4", to: "1.8.0" },
    { d: SI.cloudLock, color: "#E74C3C", name: "Nabu Casa Nostra", from: "4.1.0", to: "4.2.0" },
    { d: SI.zwave, color: "#1B69B6", name: "Z-Wave JS", from: "3.3.0", to: "3.4.0" },
    { d: SI.info, color: "#F5A623", name: "DuckDNS", from: "1.15.0", to: "1.16.0" },
    { d: SI.image, color: "#7B1FA2", name: "Thumbnail-Gesichts-TÜV", from: "1.4.2", to: "1.5.0" },
  ];
  return (
    <section className="k-set-card">
      {updates.map((u) => (
        <WideRow key={u.name} d={u.d} color={u.color} title={u.name} sub={`${u.from} → ${u.to}`} meta={<button type="button" className="k-ha-btn filled k-sm">Aktualisieren</button>} />
      ))}
    </section>
  );
}

function SysLogs() {
  const lines: Array<{ lvl: "INFO" | "WARN" | "ERROR"; t: string; msg: string }> = [
    { lvl: "INFO", t: "22:00:01", msg: "Home Assistant gestartet, Setup in 8.42s" },
    { lvl: "INFO", t: "22:00:05", msg: "InnerTube: 46 Kanäle abgefragt" },
    { lvl: "WARN", t: "22:01:12", msg: "worker: Speicherauslastung 91 % (mem_limit 4g)" },
    { lvl: "ERROR", t: "22:01:14", msg: "influxdb: Verbindung verspätet (Stellwerkschaden)" },
    { lvl: "INFO", t: "22:02:00", msg: "Reparatur erstellt: tote Riesen-Ratte blockiert den Gulli" },
    { lvl: "WARN", t: "22:03:48", msg: "Touchscreen seit 4 Minuten ohne Funktion getippt" },
    { lvl: "INFO", t: "22:05:00", msg: "5-Minuten-Poll abgeschlossen" },
  ];
  return (
    <section className="k-set-card k-logs">
      {lines.map((l, i) => (
        <div className="k-log" key={i}>
          <span className="k-log-t">{l.t}</span>
          <span className={`k-log-lvl ${l.lvl.toLowerCase()}`}>{l.lvl}</span>
          <span className="k-log-msg">{l.msg}</span>
        </div>
      ))}
    </section>
  );
}

function SysBackups() {
  return (
    <>
      <section className="k-set-card k-empty">
        <span className="k-empty-ico" style={{ background: "#0288D1" }}><Glyph d={SI.cloudLock} /></span>
        <p className="k-empty-title">Noch keine Sicherung</p>
        <p className="k-empty-sub">Trust-Based Backup 2.2.0 sichert nichts, glaubt aber fest an dich.</p>
        <button type="button" className="k-ha-btn filled">Jetzt sichern</button>
      </section>
      <KvCard
        icon={SI.cloudLock}
        color="#0288D1"
        title="Automatische Sicherungen"
        rows={[
          ["Zeitplan", "Täglich, 04:45 Uhr"],
          ["Aufbewahrung", "3 Sicherungen"],
          ["Speicherorte", "keine konfiguriert"],
          ["Letzte Sicherung", "noch nie"],
        ]}
      />
    </>
  );
}

function SysNetwork() {
  return (
    <KvCard
      icon={SI.network}
      color="#3263C3"
      title="Netzwerk"
      rows={[
        ["Externer Zugriff", "Aktiviert"],
        ["Interne URL", "http://datenkrake.local:8123"],
        ["Externe URL", "https://kiosk.datenkrake.gastspiel.rath.li"],
        ["Adapter", "eth0 · 195.90.220.171"],
        ["IPv6", "Deaktiviert"],
      ]}
    />
  );
}

function SysStorage() {
  const parts = [
    { label: "System", val: 18, color: "#3263C3" },
    { label: "Datenbank (PostgreSQL)", val: 41, color: "#336791" },
    { label: "Thumbnails", val: 14, color: "#7B1FA2" },
    { label: "Protokolle", val: 5, color: "#E48629" },
    { label: "Frei", val: 22, color: "#3a3a3a" },
  ];
  return (
    <>
      <section className="k-set-card k-kv-card">
        <div className="k-kv-h">
          <span className="k-set-ico" style={{ background: "#4CAF50" }}><Glyph d={SI.harddisk} /></span>
          <span className="k-set-text">
            <span className="k-set-title">78&#8239;% belegt</span>
            <span className="k-set-sub">41 GB frei von 187 GB</span>
          </span>
        </div>
        <div className="k-bar">
          {parts.map((p) => <span key={p.label} className="k-bar-seg" style={{ width: `${p.val}%`, background: p.color }} />)}
        </div>
        <dl className="k-kv">
          {parts.map((p) => (
            <div className="k-kv-row" key={p.label}>
              <dt><span className="k-bar-dot" style={{ background: p.color }} /> {p.label}</dt>
              <dd>{p.val}&#8239;%</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

function SysHardware() {
  return (
    <KvCard
      icon={SI.chip}
      color="#E48629"
      title="Hardware"
      rows={[
        ["Board", "Generic x86-64"],
        ["Prozessor", "4 Kerne · 1,1 GHz"],
        ["Arbeitsspeicher", "8 GB (OOM-gefährdet)"],
        ["Datenträger", "187 GB SSD"],
        ["Betriebssystem", "Home Assistant OS 15.1"],
      ]}
    />
  );
}

function SysAnalytics() {
  const toggles: Array<[string, boolean]> = [
    ["Basisstatistiken", false],
    ["Nutzungsstatistiken", false],
    ["Statistische Daten", false],
    ["Diagnosedaten", false],
  ];
  return (
    <>
      <p className="k-set-tip"><span className="k-set-tip-text">datenkrake sendet Nutzungsdaten an niemanden. Es sammelt selbst genug.</span></p>
      <section className="k-set-card">
        {toggles.map(([label, on]) => (
          <WideRow key={label} d={SI.cog} color="#301ABE" title={label} sub="An niemanden senden" meta={<span className={`k-switch ${on ? "on" : ""}`} />} />
        ))}
      </section>
    </>
  );
}

// Small reusable key/value ha-card (System network/hardware, also Voice/Cloud).
function KvCard({ icon, color, title, rows }: { icon: string; color: string; title: string; rows: Array<[string, string]> }) {
  return (
    <section className="k-set-card k-kv-card">
      <div className="k-kv-h">
        <span className="k-set-ico" style={{ background: color }}><Glyph d={icon} /></span>
        <span className="k-set-title">{title}</span>
      </div>
      <dl className="k-kv">
        {rows.map(([k, v]) => (
          <div className="k-kv-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function DevicesSection({ channels, tab }: Ctx) {
  const ent = channels.length * 22;

  const discovered: Array<{ d: string; color: string; title: string; flow: string }> = [
    { d: SI.network, color: "#C8102E", title: "FRITZ!Box 7590", flow: "FRITZ!SmartHome" },
    { d: SI.dashboard, color: "#3263C3", title: "Touch-TV am Messestand", flow: "DLNA Digital Media Renderer" },
  ];
  const integrations: Integration[] = [
    { d: SI.youtube, color: "#FF0000", title: "InnerTube (YouTube)", count: `${channels.length} Dienste`, custom: true, cloud: true },
    { d: SI.database, color: "#336791", title: "PostgreSQL", count: "1 Dienst" },
    { d: SI.cloudLock, color: "#0288D1", title: "Backup", count: "1 Dienst" },
    { d: SI.bluetooth, color: "#0082FC", title: "Bluetooth", count: "1 Gerät" },
    { d: SI.bluetooth, color: "#16A085", title: "Zigbee2Drama", count: "8 Geräte", custom: true },
    { d: SI.cloudLock, color: "#E74C3C", title: "Nabu Casa Nostra", count: "1 Dienst", custom: true, cloud: true },
    { d: SI.info, color: "#F5A623", title: "DuckDNS", count: "1 Dienst", cloud: true },
    { d: SI.zwave, color: "#1B69B6", title: "Z-Wave JS", count: "5 Geräte" },
    { d: SI.dashboard, color: "#607D8B", title: "Demo-Modus für die Messe", count: "1 Dienst", custom: true },
    { d: SI.matter, color: "#2458B3", title: "Matter", count: "1 Dienst" },
  ];

  const rows: Record<string, SetItem[]> = {
    devices: [
      { d: SI.youtube, color: "#FF0000", title: "Lötkolben TV", sub: "InnerTube · YouTube-Kanal" },
      { d: SI.database, color: "#336791", title: "datenkrake-db", sub: "PostgreSQL · Dienst" },
      { d: SI.bluetooth, color: "#16A085", title: "Sensor Standluft", sub: "Zigbee2Drama · Sensor" },
    ],
    entities: [
      { d: SI.shape, color: "#2D338F", title: "sensor.datenkrake_kanaele", sub: `Status: ${channels.length}` },
      { d: SI.shape, color: "#2D338F", title: "sensor.datenkrake_videos", sub: `Status: ${ent}` },
      { d: SI.shape, color: "#2D338F", title: "binary_sensor.worker", sub: "Status: an" },
    ],
    helpers: [
      { d: SI.cog, color: "#4D2EA4", title: "Eingabe: Poll-Intervall", sub: "input_number · 5\u00a0Min." },
      { d: SI.cog, color: "#4D2EA4", title: "Schalter: Maps aktiviert", sub: "input_boolean · aus" },
    ],
  };

  return (
    <WidePage search placeholder={tab === "integrations" ? "Integrationen durchsuchen" : "Suchen"} fab="Integration hinzufügen">
      {tab === "integrations" ? (
        <>
          <h1 className="k-int-h1">Entdeckt</h1>
          <div className="k-int-grid">
            {discovered.map((d) => <DiscoveredCard key={d.title} item={d} />)}
          </div>
          <h1 className="k-int-h1">Konfiguriert</h1>
          <div className="k-int-grid">
            {integrations.map((i) => <IntegrationCard key={i.title} item={i} />)}
          </div>
        </>
      ) : (
        <section className="k-set-card">
          {rows[tab].map((r) => <SettingsRow key={r.title} item={r} />)}
        </section>
      )}
    </WidePage>
  );
}

function AutomationsSection({ tab }: Ctx) {
  const fabByTab: Record<string, string> = {
    automations: "Automation hinzufügen", scenes: "Szene hinzufügen", scripts: "Skript hinzufügen", blueprints: "Blueprint importieren",
  };

  let cols: DTCol[];
  let rows: DTRow[];
  if (tab === "automations") {
    cols = [
      { key: "icon", kind: "icon" },
      { key: "name", title: "Name", kind: "main", grow: 2 },
      { key: "area", title: "Bereich", kind: "text" },
      { key: "last", title: "Zuletzt ausgelöst", kind: "text" },
      { key: "on", title: "Status", kind: "toggle" },
      { key: "act", kind: "actions" },
    ];
    rows = [
      { id: "1", icon: SI.robot, name: "Bei neuem Video → Benachrichtigung pushen", area: "Serverschrank", last: "vor 8 Minuten", on: true },
      { id: "2", icon: SI.robot, name: "Wenn Thumbnail wechselt → Variante protokollieren", area: "Serverschrank", last: "vor 1 Stunde", on: true },
      { id: "3", icon: SI.robot, name: "Sponsor erkannt → in Sponsor-Tabelle eintragen", area: "Serverschrank", last: "vor 3 Minuten", on: true },
      { id: "4", icon: SI.robot, name: "Worker bei OOM neu starten", area: "Serverschrank", last: "vor 2 Tagen", on: false },
    ];
  } else if (tab === "scenes") {
    cols = [
      { key: "icon", kind: "icon" },
      { key: "name", title: "Name", kind: "main", grow: 2 },
      { key: "area", title: "Bereich", kind: "text" },
      { key: "act", kind: "actions" },
    ];
    rows = [
      { id: "1", icon: SI.palette, name: "Messe-Modus", area: "Messestand" },
      { id: "2", icon: SI.palette, name: "Feierabend", area: "Serverschrank" },
      { id: "3", icon: SI.palette, name: "Demo läuft", area: "Messestand" },
    ];
  } else if (tab === "scripts") {
    cols = [
      { key: "icon", kind: "icon" },
      { key: "name", title: "Name", kind: "main", grow: 2 },
      { key: "area", title: "Bereich", kind: "text" },
      { key: "last", title: "Zuletzt ausgelöst", kind: "text" },
      { key: "act", kind: "actions" },
    ];
    rows = [
      { id: "1", icon: SI.scriptText, name: "Backfill LLM-Analyse", area: "–", last: "vor 2 Tagen" },
      { id: "2", icon: SI.scriptText, name: "Thumbnails neu prüfen", area: "–", last: "vor 5 Stunden" },
      { id: "3", icon: SI.scriptText, name: "Ratte aus Gulli entfernen", area: "Gulli", last: "noch nie" },
    ];
  } else {
    cols = [
      { key: "icon", kind: "icon" },
      { key: "name", title: "Name", kind: "main", grow: 2 },
      { key: "type", title: "Typ", kind: "text" },
      { key: "source", title: "Quelle", kind: "text" },
      { key: "act", kind: "actions" },
    ];
    rows = [
      { id: "1", icon: SI.paletteSwatch, name: "Benachrichtigung bei Zustandswechsel", type: "Automation", source: "Home Assistant" },
      { id: "2", icon: SI.paletteSwatch, name: "Bewegungsaktiviertes Licht", type: "Automation", source: "community" },
      { id: "3", icon: SI.paletteSwatch, name: "Zigbee2Drama-Eskalation", type: "Skript", source: "lokal" },
    ];
  }

  return (
    <WidePage search fab={fabByTab[tab]}>
      <DataTable cols={cols} rows={rows} />
    </WidePage>
  );
}

function AreasSection({ tab }: Ctx) {
  const areas = [
    { d: SI.sofa, color: "#5C6BC0", title: "Messestand", sub: "1 Gerät · 4 Entitäten" },
    { d: SI.cog, color: "#5C6BC0", title: "Serverschrank", sub: "2 Geräte · 17 Entitäten" },
    { d: SI.train, color: "#8E0000", title: "Bahnhof (InfluxDB)", sub: "1 Gerät · SEV aktiv" },
    { d: SI.rodent, color: "#4A3525", title: "Gulli", sub: "1 Gerät · blockiert" },
  ];
  const labels: Array<{ title: string; color: string }> = [
    { title: "Hot", color: "#E74C3C" }, { title: "Sponsor", color: "#16A085" },
    { title: "Clickbait", color: "#F39C12" }, { title: "Politik", color: "#8E44AD" },
    { title: "Livestream", color: "#3498DB" }, { title: "Shorts", color: "#E67E22" },
  ];
  const zones = [
    { d: SI.map, color: "#5A87FA", title: "Zuhause", sub: "Radius 100 m · datenkrake-Box" },
    { d: SI.map, color: "#5A87FA", title: "Messegelände", sub: "Radius 250 m" },
  ];
  return (
    <WidePage fab={tab === "areas" ? "Bereich hinzufügen" : tab === "labels" ? "Label hinzufügen" : "Zone hinzufügen"}>
      {tab === "areas" ? (
        <div className="k-area-grid">
          {areas.map((a) => (
            <div className="k-area-card" key={a.title}>
              <span className="k-area-ico" style={{ background: a.color }}><Glyph d={a.d} /></span>
              <span className="k-area-name">{a.title}</span>
              <span className="k-area-sub">{a.sub}</span>
            </div>
          ))}
        </div>
      ) : tab === "labels" ? (
        <section className="k-set-card">
          {labels.map((l) => (
            <WideRow key={l.title} d={SI.label} color={l.color} title={l.title} sub="Label" />
          ))}
        </section>
      ) : (
        <section className="k-set-card">
          {zones.map((z) => <WideRow key={z.title} d={z.d} color={z.color} title={z.title} sub={z.sub} />)}
        </section>
      )}
    </WidePage>
  );
}

function AppsSection() {
  const apps: Integration[] = [
    { d: SI.bluetooth, color: "#16A085", title: "Zigbee2Drama", count: "1.8.0 · Gestartet", custom: true },
    { d: SI.database, color: "#336791", title: "PostgreSQL", count: "16.3 · Gestartet" },
    { d: SI.info, color: "#F5A623", title: "DuckDNS", count: "1.16.0 · Gestartet", cloud: true },
    { d: SI.cloudLock, color: "#009639", title: "Ngnix geht mehr", count: "2.11.0 · Gestoppt" },
    { d: SI.dashboard, color: "#607D8B", title: "Demo-Modus für die Messe", count: "1.0.0 · Gestartet", custom: true },
    { d: SI.cloudLock, color: "#8E24AA", title: "Backup auf Vertrauensbasis", count: "2.2.0 · Gestartet", custom: true },
  ];
  return (
    <>
      <h1 className="k-int-h1">Installierte Apps</h1>
      <div className="k-int-grid">
        {apps.map((a) => <IntegrationCard key={a.title} item={a} />)}
      </div>
    </>
  );
}

function DashboardsSection({ onOpen }: Ctx) {
  const rows: SetItem[] = [
    { d: SI.dashboard, color: "#B1345C", title: "Übersicht", sub: `Standard · /kiosk · ${OVERVIEW_TABS.length} Ansichten`, href: "/kiosk" },
    { d: SI.puzzle, color: "#B1345C", title: "Quiz", sub: `/kiosk/quiz · ${QUIZ_TABS.length} Ansichten`, href: "/kiosk/quiz" },
    { d: SI.console, color: "#B1345C", title: "Finde ein Wort", sub: "/kiosk/woerter · 1 Ansicht", href: "/kiosk/woerter" },
    { d: SI.account, color: "#B1345C", title: "Finde dich selbst", sub: "/kiosk/me · 1 Ansicht", href: "/kiosk/me" },
  ];
  return <NavCard items={rows} onOpen={onOpen} />;
}

function VoiceSection() {
  const rows: Array<[string, string]> = [
    ["Pipeline", "Assist (Standard)"],
    ["Sprache", "Deutsch (de-DE)"],
    ["Konversation", "Home Assistant"],
    ["Spracherkennung", "nicht konfiguriert"],
    ["Sprachausgabe", "nicht konfiguriert"],
    ["Aufwachwort", "nicht konfiguriert"],
  ];
  return (
    <section className="k-set-card k-kv-card">
      <div className="k-kv-h">
        <span className="k-set-ico" style={{ background: "#3263C3" }}><Glyph d={SI.microphone} /></span>
        <span className="k-set-title">Assist</span>
      </div>
      <dl className="k-kv">
        {rows.map(([k, v]) => (
          <div className="k-kv-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function MatterSection() {
  const devices: SetItem[] = [
    { d: SI.matter, color: "#2458B3", viewBox: "0 1 24 24", title: "Matter-Server", sub: "Läuft · 0 in Betrieb genommene Geräte" },
  ];
  return (
    <>
      <NavCard items={devices} onOpen={() => {}} />
      <section className="k-set-card k-sys-restart">
        <button type="button" className="k-ha-btn filled">Gerät hinzufügen</button>
      </section>
      <p className="k-set-tip"><span className="k-set-tip-text">Noch keine Matter-Geräte. Ein Touch-TV zählt nicht.</span></p>
    </>
  );
}

function BluetoothSection() {
  const rows: SetItem[] = [
    { d: SI.bluetooth, color: "#0082FC", title: "hci0", sub: "Aktiv · 3 Geräte in Reichweite" },
    { d: SI.bluetooth, color: "#9E9E9E", title: "Besucher-Smartphone", sub: "−72 dBm · nicht gekoppelt" },
    { d: SI.bluetooth, color: "#9E9E9E", title: "Unbekannter Kopfhörer", sub: "−88 dBm · nicht gekoppelt" },
    { d: SI.bluetooth, color: "#9E9E9E", title: "Standkollegen-Laptop", sub: "−61 dBm · nicht gekoppelt" },
  ];
  return <NavCard items={rows} onOpen={() => {}} />;
}

function TagsSection() {
  const rows: SetItem[] = [
    { d: SI.nfc, color: "#616161", title: "Tag „Standkasse“", sub: "Zuletzt gescannt: vor 2 Std." },
    { d: SI.nfc, color: "#616161", title: "Tag „Glücksrad“", sub: "Zuletzt gescannt: vor 11 Min." },
    { d: SI.nfc, color: "#616161", title: "QR „Zum Projekt“", sub: "Zuletzt gescannt: vor 3 Min." },
  ];
  return (
    <>
      <NavCard items={rows} onOpen={() => {}} />
      <section className="k-set-card k-sys-restart">
        <button type="button" className="k-ha-btn filled">Tag hinzufügen</button>
      </section>
    </>
  );
}

function PeopleSection({ tab }: Ctx) {
  const personCols: DTCol[] = [
    { key: "icon", kind: "icon" },
    { key: "name", title: "Name", kind: "main", grow: 2 },
    { key: "user", title: "Benutzer", kind: "text" },
    { key: "state", title: "Status", kind: "text" },
    { key: "act", kind: "actions" },
  ];
  const persons: DTRow[] = [
    { id: "1", icon: SI.account, name: "Zuhause", user: "Zuhause", state: "Zuhause" },
    { id: "2", icon: SI.account, name: "Standdienst", user: "–", state: "Abwesend" },
  ];
  const userCols: DTCol[] = [
    { key: "icon", kind: "icon" },
    { key: "name", title: "Anzeigename", kind: "main", grow: 2 },
    { key: "group", title: "Gruppe", kind: "text" },
    { key: "system", title: "System generiert", kind: "text" },
    { key: "act", kind: "actions" },
  ];
  const users: DTRow[] = [
    { id: "1", icon: SI.badgeAccount, name: "Zuhause", group: "Administratoren", system: "Nein" },
    { id: "2", icon: SI.badgeAccount, name: "Messebesucher", group: "Benutzer", system: "Nein" },
    { id: "3", icon: SI.robot, name: "datenkrake-worker", group: "Administratoren", system: "Ja" },
  ];
  return (
    <WidePage fab={tab === "persons" ? "Person hinzufügen" : "Benutzer hinzufügen"}>
      {tab === "persons" ? <DataTable cols={personCols} rows={persons} /> : <DataTable cols={userCols} rows={users} />}
    </WidePage>
  );
}

function CloudSection() {
  const features: Array<[string, string]> = [
    ["Fernzugriff", "Steuere dein Zuhause von unterwegs"],
    ["Alexa", "Sprich mit deinen Geräten"],
    ["Google Assistant", "Sprich mit deinen Geräten"],
    ["Webhooks", "Empfange Daten von Drittanbietern"],
    ["Text-to-Speech", "Lass dir Ansagen vorlesen"],
  ];
  return (
    <>
      <section className="k-set-card k-kv-card">
        <div className="k-kv-h">
          <span className="k-set-ico" style={{ background: "#3B808E" }}><Glyph d={SI.cloudLock} /></span>
          <span className="k-set-text">
            <span className="k-set-title">Nicht angemeldet</span>
            <span className="k-set-sub">Melde dich an, um auf Home Assistant Cloud zuzugreifen</span>
          </span>
        </div>
        <div className="k-kv-actions">
          <button type="button" className="k-ha-btn plain">Konto erstellen</button>
          <button type="button" className="k-ha-btn filled">Anmelden</button>
        </div>
      </section>
      <CardTitle>Im Abonnement enthalten</CardTitle>
      <section className="k-set-card">
        {features.map(([k, v]) => (
          <div className="k-set-row" key={k}>
            <span className="k-set-ico" style={{ background: "#3B808E" }}><Glyph d={SI.cloudLock} /></span>
            <span className="k-set-text"><span className="k-set-title">{k}</span><span className="k-set-sub">{v}</span></span>
          </div>
        ))}
      </section>
    </>
  );
}

function DeveloperSection({ channels, tab }: Ctx) {
  const tracked = channels.reduce((n, c) => n + Number(c.tracked_videos ?? 0), 0);
  const subs = channels.reduce((n, c) => n + Number(c.subscribers ?? 0), 0);
  const states: Array<[string, string, string]> = [
    ["sensor.datenkrake_kanaele", String(channels.length), "friendly_name: Verfolgte Kanäle"],
    ["sensor.datenkrake_videos", String(tracked), "unit_of_measurement: Videos"],
    ["sensor.datenkrake_abonnenten", fmtShort(subs), "state_class: measurement"],
    ["sensor.poll_intervall", "5", "unit_of_measurement: min"],
    ["binary_sensor.worker", "on", "device_class: running"],
    ["binary_sensor.influxdb", "off", "friendly_name: InfluxDB (SEV)"],
    ["update.zigbee2drama", "on", "installed_version: 1.7.4"],
    ["sensor.thumbnails_geprueft", "1284", "friendly_name: Gesichts-TÜV"],
  ];
  const label: Record<string, string> = {
    states: "Zustände", actions: "Aktionen", template: "Vorlage", events: "Ereignisse", statistics: "Statistiken",
  };
  return (
    <WidePage>
      {tab === "states" ? (
        <section className="k-set-card k-dev-table-wrap">
          <table className="k-dev-table">
            <thead>
              <tr><th>Entität</th><th>Status</th><th>Attribute</th></tr>
            </thead>
            <tbody>
              {states.map(([e, s, a]) => (
                <tr key={e}><td className="k-dev-eid">{e}</td><td className="k-dev-state">{s}</td><td className="k-dev-attr">{a}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <section className="k-set-card k-dev-empty">
          <p>„{label[tab]}“ ist auf einem Touch-TV ohne Tastatur nur so mittel benutzbar.</p>
        </section>
      )}
    </WidePage>
  );
}

// =====================  registry + page chrome  ===========================

// `wide` sections are full-width dashboards (like HA's hass-tabs-subpage) that
// render their own top bar; the rest use the centred 600px config-page column.
const SECTIONS: Record<string, { title: string; render: (ctx: Ctx) => ReactNode; wide?: boolean }> = {
  cloud: { title: "Home Assistant Cloud", render: () => <CloudSection /> },
  devices: { title: "Geräte & Dienste", wide: true, render: (c) => <DevicesSection {...c} /> },
  automations: { title: "Automationen & Szenen", wide: true, render: (c) => <AutomationsSection {...c} /> },
  areas: { title: "Bereiche, Labels & Zonen", wide: true, render: (c) => <AreasSection {...c} /> },
  apps: { title: "Apps", render: () => <AppsSection /> },
  dashboards: { title: "Dashboards", render: (c) => <DashboardsSection {...c} /> },
  voice: { title: "Sprachassistenten", render: () => <VoiceSection /> },
  matter: { title: "Matter", render: () => <MatterSection /> },
  bluetooth: { title: "Bluetooth", render: () => <BluetoothSection /> },
  tags: { title: "Tags", render: () => <TagsSection /> },
  people: { title: "Personen", wide: true, render: (c) => <PeopleSection {...c} /> },
  system: { title: "System", render: (c) => <SystemSection {...c} /> },
  developer: { title: "Entwicklerwerkzeuge", wide: true, render: (c) => <DeveloperSection {...c} /> },
  about: { title: "Über", render: (c) => <AboutSection {...c} /> },
  // System sub-pages
  "sys-display": { title: "Anzeige", render: () => <SysDisplay /> },
  "sys-updates": { title: "Updates", render: () => <SysUpdates /> },
  "sys-logs": { title: "Protokolle", render: () => <SysLogs /> },
  "sys-backups": { title: "Sicherungen", render: () => <SysBackups /> },
  "sys-network": { title: "Netzwerk", render: () => <SysNetwork /> },
  "sys-storage": { title: "Speicher", render: () => <SysStorage /> },
  "sys-hardware": { title: "Hardware", render: () => <SysHardware /> },
  "sys-analytics": { title: "Analysen", render: () => <SysAnalytics /> },
};

// Renders the back arrow + (tabs | title) inside the kiosk's real top app bar,
// mirroring HA's hass-subpage / hass-tabs-subpage which own the toolbar.
export function SettingsToolbar({
  section,
  onBack,
  tab,
  setTab,
}: {
  section: string;
  onBack: () => void;
  tab: string;
  setTab: (t: string) => void;
}) {
  const def = SECTIONS[section];
  const tabs = sectionTabs(section);
  return (
    <>
      <button type="button" className="k-toolbar-back" aria-label="Zurück" onClick={onBack}>
        <Glyph d={SI.arrowLeft} />
      </button>
      {tabs.length ? (
        <>
          <nav className="k-tabs center" aria-label={def?.title}>
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`k-tab ${tab === t.key ? "active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                <Glyph d={t.d} />
                <span className="k-tab-label">{t.label}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="k-toolbar-back" aria-label="Menü">
            <Glyph d={SI.dotsVertical} />
          </button>
        </>
      ) : (
        <span className="k-toolbar-title">{def?.title}</span>
      )}
    </>
  );
}

export function SettingsSection({
  section,
  channels,
  onOpen,
  tab,
  setTab,
}: {
  section: string;
  channels: ChannelRow[];
  onOpen: (section: string) => void;
  tab: string;
  setTab: (t: string) => void;
}) {
  const def = SECTIONS[section];
  if (!def) return null;
  // back arrow / tabs / title now live in the top app bar (SettingsToolbar),
  // so the body just renders the page content — exactly like HA's subpages.
  const ctx: Ctx = { channels, onOpen, tab, setTab };
  if (def.wide) {
    return <div className="k-sub-wide">{def.render(ctx)}</div>;
  }
  return <div className="k-set-page">{def.render(ctx)}</div>;
}
