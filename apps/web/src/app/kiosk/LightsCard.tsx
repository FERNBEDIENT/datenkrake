"use client";

// "Lichter": Home Assistant's light UI for the kiosk's DMX lights. A tile card
// (hui-tile-card with the light-brightness feature) and, on a tap, the
// more-info dialog (ha-more-info-light: state header, big brightness slider,
// power and colour buttons, favourite colours, colour wheel, attributes).
// State comes live from /kiosk/data/lights/stream, actions go to
// /kiosk/data/lights as HA service calls; kiosk-electron/lights-bridge.js turns
// that state into DMX. Each screen shows only the light set for it in
// Einstellungen → System → Anzeige → Licht (kioskLight.ts).
//
// Like HA, nothing is optimistic: the UI shows what the server says, and a
// slider only calls the service when it's let go.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { createPortal } from "react-dom";
import { fmtAgo } from "@/lib/fmt";
import {
  brightnessPct,
  hsToRgb,
  supportsBrightness,
  supportsColor,
  type LightState,
  type LightService,
  type RGB,
} from "@/lib/kioskLights";
import { useDeviceLight } from "./kioskLight";

// ------------------------------------------------------------------ data ----

type Snapshot = {
  lights: LightState[];
  bridge: { online: boolean; connected: boolean; port: string | null; error: string | null; seen: string | null };
};

const URL_STATE = "/kiosk/data/lights";
const URL_STREAM = "/kiosk/data/lights/stream";

// One EventSource for the whole page, opened while anything is subscribed.
let snap: Snapshot | null = null;
let es: EventSource | null = null;
const subs = new Set<() => void>();

function publish(s: Snapshot) {
  snap = s;
  for (const fn of subs) fn();
}

function subscribeLights(cb: () => void) {
  subs.add(cb);
  if (!es) {
    es = new EventSource(URL_STREAM);
    es.onmessage = (e) => {
      try {
        publish(JSON.parse(e.data) as Snapshot);
      } catch {
        // half a message; the next one replaces it
      }
    };
    // EventSource reconnects by itself (retry: 2000 from the server).
  }
  return () => {
    subs.delete(cb);
    if (subs.size === 0 && es) {
      es.close();
      es = null;
    }
  };
}

export function useLights(): Snapshot | null {
  return useSyncExternalStore(subscribeLights, () => snap, () => null);
}

export async function callLightService(
  entity_id: string,
  service: LightService,
  data: Record<string, unknown> = {},
): Promise<string | null> {
  try {
    const res = await fetch(URL_STATE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity_id, service, ...data }),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as (Snapshot & { error?: string }) | null;
    if (!res.ok) return body?.error ?? `HTTP ${res.status}`;
    if (body?.lights) publish(body);
    return null;
  } catch {
    return "Keine Verbindung zum Server";
  }
}

// ---------------------------------------------------------------- icons ----

const MDI = {
  lightbulb:
    "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z",
  lightbulbOff:
    "M12,2C9.76,2 7.78,3.05 6.5,4.68L16.31,14.5C17.94,13.21 19,11.24 19,9A7,7 0 0,0 12,2M3.28,4L2,5.27L5.04,8.3C5,8.53 5,8.76 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H14.73L18.73,22L20,20.72L3.28,4M9,20V21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9Z",
  power:
    "M16.56,5.44L15.11,6.89C16.84,7.94 18,9.83 18,12A6,6 0 0,1 12,18A6,6 0 0,1 6,12C6,9.83 7.16,7.94 8.88,6.88L7.44,5.44C5.36,6.88 4,9.28 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12C20,9.28 18.64,6.88 16.56,5.44M13,3H11V13H13",
  palette:
    "M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  arrowLeft: "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
  chevronDown: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
  alert: "M13,14H11V10H13M13,18H11V16H13M1,21H23L12,2L1,21Z",
};

function Svg({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// --------------------------------------------------------------- helpers ----

// HA's --state-light-active-color (amber) for lights without a colour.
const AMBER: RGB = [255, 193, 7];

function lightColor(s: LightState): RGB | null {
  if (s.state !== "on") return null;
  return s.attributes.rgb_color ?? AMBER;
}

function tileStyle(s: LightState): CSSProperties {
  const c = lightColor(s);
  const b = s.attributes.brightness;
  return {
    ...(c ? { "--tile-color": `${c[0]}, ${c[1]}, ${c[2]}` } : {}),
    // HA dims the icon with the brightness: filter: brightness((b + 245) / 5 %)
    ...(c && b != null ? { "--tile-icon-filter": `brightness(${(b + 245) / 5}%)` } : {}),
  } as CSSProperties;
}

function stateText(s: LightState): string {
  if (s.state === "unavailable") return "Nicht verfügbar";
  if (s.state === "off") return "Aus";
  return s.attributes.brightness != null ? `${brightnessPct(s.attributes.brightness)} %` : "An";
}

// Re-render every 30 s so "vor 2 Minuten" moves on.
function useNow(ms = 30_000) {
  const [, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

// Errors show as an HA toast at the bottom for a few seconds.
function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);
  const node =
    msg && typeof document !== "undefined"
      ? createPortal(<div className="k-light-toast" role="status">{msg}</div>, document.querySelector(".kiosk") ?? document.body)
      : null;
  return { show: setMsg, node };
}

// ---------------------------------------------------------------- slider ----
// ha-control-slider: a tap anywhere jumps there; dragging updates the shown
// value; letting go commits. Pointer maths uses screen rects on both sides, so
// the kiosk's CSS zoom cancels out.

function Slider({
  value,
  vertical,
  disabled,
  label,
  onMove,
  onCommit,
  className,
}: {
  value: number | null; // 0–100, null = off (empty)
  vertical?: boolean;
  disabled?: boolean;
  label: string;
  onMove?: (v: number | null) => void;
  onCommit: (v: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? value ?? 0;

  const at = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const f = vertical ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width;
    return Math.round(Math.min(1, Math.max(0, f)) * 99) + 1; // 1–100 like HA (min 1)
  };

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = at(e);
    setDrag(v);
    onMove?.(v);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    if (drag === null) return;
    const v = at(e);
    setDrag(v);
    onMove?.(v);
  };
  const up = () => {
    if (drag === null) return;
    const v = drag;
    setDrag(null);
    onMove?.(null);
    onCommit(v);
  };
  const key = (e: KeyboardEvent) => {
    if (disabled) return;
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    onCommit(Math.min(100, Math.max(1, (value ?? 0) + step)));
  };

  return (
    <div
      ref={ref}
      className={`k-ctl-slider ${vertical ? "vertical" : ""} ${disabled ? "disabled" : ""} ${drag !== null ? "dragging" : ""} ${className ?? ""}`}
      role="slider"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={100}
      aria-valuenow={value ?? 0}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      style={{ "--value": shown / 100 } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <div className="k-ctl-slider-bg" />
      <div className="k-ctl-slider-fill" />
    </div>
  );
}

// ------------------------------------------------------------ colour wheel ----
// ha-hs-color-picker: hue around the circle (0° = red at 3 o'clock, clockwise
// on screen), saturation from the white centre outwards.

function HsWheel({ hs, color, disabled, onCommit }: { hs: [number, number] | null; color: RGB | null; disabled?: boolean; onCommit: (hs: [number, number]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const cur = drag ?? hs ?? [0, 0];

  const at = (e: RPointerEvent): [number, number] => {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    const s = Math.min(1, Math.hypot(dx, dy) / (r.width / 2)) * 100;
    return [Math.round(h), Math.round(s)];
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(at(e));
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    if (drag) setDrag(at(e));
  };
  const up = () => {
    if (!drag) return;
    const v = drag;
    setDrag(null);
    onCommit(v);
  };

  const rad = (cur[0] * Math.PI) / 180;
  const x = 50 + Math.cos(rad) * (cur[1] / 2);
  const y = 50 + Math.sin(rad) * (cur[1] / 2);
  const c = drag ? hsToRgb(drag[0], drag[1]) : color ?? hsToRgb(cur[0], cur[1]);
  return (
    <div
      ref={ref}
      className={`k-hs-wheel ${disabled ? "disabled" : ""}`}
      role="slider"
      aria-label="Farbton und Sättigung"
      aria-valuetext={`${cur[0]}°, ${cur[1]} %`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {(hs || drag) && (
        <span className="k-hs-marker" style={{ left: `${x}%`, top: `${y}%`, background: `rgb(${c.join(",")})` }} />
      )}
    </div>
  );
}

// HA's default favourite colours for an RGB light (more-info "Favoriten").
const FAVORITES: Array<{ hs: [number, number]; label: string }> = [
  { hs: [0, 0], label: "Weiß" },
  { hs: [30, 55], label: "Warmweiß" },
  { hs: [0, 100], label: "Rot" },
  { hs: [28, 100], label: "Orange" },
  { hs: [54, 100], label: "Gelb" },
  { hs: [120, 100], label: "Grün" },
  { hs: [195, 100], label: "Cyan" },
  { hs: [240, 100], label: "Blau" },
  { hs: [290, 100], label: "Lila" },
];

// -------------------------------------------------------------- more-info ----

const MODE_DE: Record<string, string> = { onoff: "Ein/Aus", brightness: "Helligkeit", rgb: "RGB", rgbw: "RGBW" };

function MoreInfo({ s, onClose, onError }: { s: LightState; onClose: () => void; onError: (m: string) => void }) {
  useNow();
  const [view, setView] = useState<"main" | "color">("main");
  const [moving, setMoving] = useState<number | null>(null);
  const [attrs, setAttrs] = useState(false);
  const [open, setOpen] = useState(false);
  const a = s.attributes;
  const modes = a.supported_color_modes;
  const unavailable = s.state === "unavailable";
  const on = s.state === "on";
  const id = s.entity_id;

  useEffect(() => {
    const r = requestAnimationFrame(() => setOpen(true));
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      cancelAnimationFrame(r);
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);

  const call = useCallback(
    async (service: LightService, data?: Record<string, unknown>) => {
      const err = await callLightService(id, service, data);
      if (err) onError(`Aktion light.${service} fehlgeschlagen: ${err}`);
    },
    [id, onError],
  );

  const header = moving !== null ? `${moving} %` : stateText(s);
  const w = a.rgbw_color ? Math.round((a.rgbw_color[3] * 100) / 255) : null;

  return createPortal(
    <div className={`k-scrim center ${open ? "open" : ""}`} onClick={onClose}>
      <div
        className={`k-dialog k-mi ${open ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={a.friendly_name}
        style={tileStyle(s)}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="k-mi-h">
          {view === "main" ? (
            <button type="button" className="k-mi-icon-btn" aria-label="Schließen" onClick={onClose}>
              <Svg d={MDI.close} />
            </button>
          ) : (
            <button type="button" className="k-mi-icon-btn" aria-label="Zurück" onClick={() => setView("main")}>
              <Svg d={MDI.arrowLeft} />
            </button>
          )}
          <div className="k-mi-title">
            <span className="k-mi-bread">Licht</span>
            <span className="k-mi-name">{view === "main" ? a.friendly_name : "Farbe"}</span>
          </div>
        </header>

        {view === "main" ? (
          <>
            <div className="k-mi-state">
              <span className="k-mi-state-v">{header}</span>
              <span className="k-mi-state-t" title={new Date(s.last_changed).toLocaleString("de-DE")}>
                {fmtAgo(s.last_changed)}
              </span>
            </div>

            <div className="k-mi-control">
              {supportsBrightness(modes) ? (
                <Slider
                  vertical
                  className="big"
                  label="Helligkeit"
                  disabled={unavailable}
                  value={on ? brightnessPct(a.brightness) : null}
                  onMove={setMoving}
                  onCommit={(v) => call("turn_on", { brightness_pct: v })}
                />
              ) : (
                // on/off-only light: HA's big vertical toggle
                <button
                  type="button"
                  className={`k-big-toggle ${on ? "on" : ""}`}
                  role="switch"
                  aria-checked={on}
                  aria-label="Ein-/Ausschalten"
                  disabled={unavailable}
                  onClick={() => call("toggle")}
                >
                  <span className="k-big-toggle-on"><Svg d={MDI.lightbulb} /></span>
                  <span className="k-big-toggle-off"><Svg d={MDI.lightbulbOff} /></span>
                </button>
              )}
            </div>

            <div className="k-mi-buttons">
              {supportsBrightness(modes) && (
                <button
                  type="button"
                  className={`k-mi-btn ${on ? "on" : ""}`}
                  aria-label="Ein-/Ausschalten"
                  aria-pressed={on}
                  disabled={unavailable}
                  onClick={() => call("toggle")}
                >
                  <Svg d={MDI.power} />
                </button>
              )}
              {supportsColor(modes) && (
                <button
                  type="button"
                  className="k-mi-btn"
                  aria-label="Farbe"
                  disabled={unavailable}
                  onClick={() => setView("color")}
                >
                  <Svg d={MDI.palette} />
                </button>
              )}
            </div>

            {supportsColor(modes) && (
              <div className="k-mi-favs" role="group" aria-label="Favoriten">
                {FAVORITES.map((f) => {
                  const c = hsToRgb(f.hs[0], f.hs[1]);
                  return (
                    <button
                      key={f.label}
                      type="button"
                      className="k-mi-fav"
                      aria-label={f.label}
                      title={f.label}
                      disabled={unavailable}
                      style={{ background: `rgb(${c.join(",")})` }}
                      onClick={() => call("turn_on", { hs_color: f.hs })}
                    />
                  );
                })}
              </div>
            )}

            <div className={`k-mi-attrs ${attrs ? "open" : ""}`}>
              <button type="button" className="k-mi-attrs-h" aria-expanded={attrs} onClick={() => setAttrs((v) => !v)}>
                <span>Attribute</span>
                <Svg d={MDI.chevronDown} />
              </button>
              {attrs && (
                <dl className="k-mi-attrs-list">
                  <div><dt>Farbmodus</dt><dd>{a.color_mode ? MODE_DE[a.color_mode] : "–"}</dd></div>
                  <div><dt>Helligkeit</dt><dd>{a.brightness ?? "–"}</dd></div>
                  {supportsColor(modes) && <div><dt>RGB-Farbe</dt><dd>{a.rgb_color ? a.rgb_color.join(", ") : "–"}</dd></div>}
                  {a.rgbw_color && <div><dt>RGBW-Farbe</dt><dd>{a.rgbw_color.join(", ")}</dd></div>}
                  {supportsColor(modes) && <div><dt>HS-Farbe</dt><dd>{a.hs_color ? a.hs_color.join(", ") : "–"}</dd></div>}
                  <div><dt>Unterstützte Farbmodi</dt><dd>{modes.map((m) => MODE_DE[m]).join(", ")}</dd></div>
                  <div><dt>Entität</dt><dd>{id}</dd></div>
                  <div><dt>Zuletzt aktualisiert</dt><dd>{fmtAgo(s.last_updated)}</dd></div>
                </dl>
              )}
            </div>
          </>
        ) : (
          <div className="k-mi-color">
            <HsWheel
              hs={a.hs_color}
              color={a.rgb_color}
              disabled={unavailable}
              onCommit={(hs) =>
                a.rgbw_color
                  ? call("turn_on", { rgbw_color: [...hsToRgb(hs[0], hs[1]), a.rgbw_color[3]] })
                  : call("turn_on", { hs_color: hs })
              }
            />
            {modes.includes("rgbw") && (
              <div className="k-mi-white">
                <span className="k-mi-white-l">Weiß</span>
                <Slider
                  label="Weiß"
                  disabled={unavailable}
                  value={w}
                  onCommit={(v) => {
                    const rgbw = a.rgbw_color ?? [0, 0, 0, 255];
                    call("turn_on", { rgbw_color: [rgbw[0], rgbw[1], rgbw[2], Math.round((v * 255) / 100)] });
                  }}
                />
              </div>
            )}
            {supportsBrightness(modes) && (
              <div className="k-mi-white">
                <span className="k-mi-white-l">Helligkeit</span>
                <Slider
                  label="Helligkeit"
                  disabled={unavailable}
                  value={on ? brightnessPct(a.brightness) : null}
                  onCommit={(v) => call("turn_on", { brightness_pct: v })}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.querySelector(".kiosk") ?? document.body,
  );
}

// ------------------------------------------------------------------ tile ----

function LightTile({ s, onError }: { s: LightState; onError: (m: string) => void }) {
  const [info, setInfo] = useState(false);
  const [moving, setMoving] = useState<number | null>(null);
  const a = s.attributes;
  const on = s.state === "on";
  const unavailable = s.state === "unavailable";
  const close = useCallback(() => setInfo(false), []);

  const call = async (service: LightService, data?: Record<string, unknown>) => {
    const err = await callLightService(s.entity_id, service, data);
    if (err) onError(`Aktion light.${service} fehlgeschlagen: ${err}`);
  };

  return (
    <div className={`k-light-tile ${on ? "on" : ""} ${unavailable ? "unavailable" : ""}`} style={tileStyle(s)}>
      <div
        className="k-lt-main"
        role="button"
        tabIndex={0}
        aria-label={`${a.friendly_name}: Details`}
        onClick={() => setInfo(true)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setInfo(true)}
      >
        <button
          type="button"
          className="k-lt-icon"
          aria-label={`${a.friendly_name} ein-/ausschalten`}
          disabled={unavailable}
          onClick={(e) => {
            e.stopPropagation();
            call("toggle");
          }}
        >
          <Svg d={on ? MDI.lightbulb : MDI.lightbulbOff} />
          {unavailable && <span className="k-lt-badge"><Svg d={MDI.alert} /></span>}
        </button>
        <span className="k-lt-info">
          <span className="k-lt-name">{a.friendly_name}</span>
          <span className="k-lt-state">{moving !== null ? `${moving} %` : stateText(s)}</span>
        </span>
      </div>
      {supportsBrightness(a.supported_color_modes) && (
        <div className="k-lt-feature">
          <Slider
            label={`${a.friendly_name} Helligkeit`}
            disabled={unavailable}
            value={on ? brightnessPct(a.brightness) : null}
            onMove={setMoving}
            onCommit={(v) => call("turn_on", { brightness_pct: v })}
          />
        </div>
      )}
      {info && <MoreInfo s={s} onClose={close} onError={onError} />}
    </div>
  );
}

// ------------------------------------------------------------------ card ----

export function LightsCard() {
  const mine = useDeviceLight();
  const data = useLights();
  const toast = useToast();
  if (!mine) return null; // no light set for this screen
  const s = data?.lights.find((l) => l.entity_id === mine);
  return (
    <section className="k-card k-lights">
      <div className="k-card-h"><span>Lichter</span></div>
      {!data ? (
        <div className="k-light-tile loading" aria-busy="true" />
      ) : s ? (
        <div className="k-light-grid">
          <LightTile s={s} onError={toast.show} />
        </div>
      ) : (
        // hui-warning: the configured entity doesn't exist
        <div className="k-light-warning">Entität nicht verfügbar: {mine}</div>
      )}
      {toast.node}
    </section>
  );
}
