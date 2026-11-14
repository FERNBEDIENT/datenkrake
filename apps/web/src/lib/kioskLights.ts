// Home-Assistant light semantics for the kiosk's two DMX lights.
//
// The lights hang on an Enttec Open DMX USB dongle at one of the kiosk boxes;
// that box's Electron shell (kiosk-electron/lights-bridge.js) follows the state
// kept here and turns it into DMX. Any kiosk changes it the way HA's frontend
// does: by calling light.turn_on / turn_off / toggle with HA's service data.
//
// Pure logic, no I/O: the server store (app/kiosk/data/lights/store.ts) and the
// tests use it. State objects follow HA's state model (entity_id, state,
// attributes, last_changed, last_updated) so the card can read them like the
// HA frontend reads hass.states.

export type ColorMode = "onoff" | "brightness" | "rgb" | "rgbw";
export type RGB = [number, number, number];
export type RGBW = [number, number, number, number];

// What the bridge says it can drive. Unknown lights fall back to DEFAULT_LIGHTS.
export type LightDef = {
  id: string; // object id: "kiosk_1" → entity light.kiosk_1
  name: string;
  supported_color_modes: ColorMode[];
};

export type LightAttributes = {
  friendly_name: string;
  supported_color_modes: ColorMode[];
  color_mode: ColorMode | null;
  brightness: number | null; // 1–255 while on, null while off (as in HA)
  rgb_color: RGB | null;
  rgbw_color: RGBW | null;
  hs_color: [number, number] | null;
};

export type LightState = {
  entity_id: string;
  state: "on" | "off" | "unavailable";
  attributes: LightAttributes;
  last_changed: string;
  last_updated: string;
  // Fade time in seconds for the bridge (HA's `transition` service field).
  transition: number;
};

export type LightService = "turn_on" | "turn_off" | "toggle";

// HA's light.turn_on / turn_off / toggle service data (the subset a light card uses).
export type ServiceCall = {
  entity_id: string;
  service: LightService;
  brightness?: number;
  brightness_pct?: number;
  brightness_step?: number;
  brightness_step_pct?: number;
  rgb_color?: RGB;
  rgbw_color?: RGBW;
  hs_color?: [number, number];
  transition?: number;
};

// Mutable per-light record. `brightness` and the colours are remembered while
// the light is off, so turn_on without data restores the last look like HA.
export type Light = {
  def: LightDef;
  on: boolean;
  brightness: number;
  rgb: RGB;
  rgbw: RGBW;
  colorMode: ColorMode;
  transition: number;
  lastChanged: number;
  lastUpdated: number;
};

export const DEFAULT_TRANSITION = 0.4;

// Kiosk 1 at DMX address 1 and kiosk 2 directly after it. The bridge reports
// its own config and overrides these; they exist so the card and the settings
// have names before the bridge first checks in.
export const DEFAULT_LIGHTS: LightDef[] = [
  { id: "kiosk_1", name: "Kiosk 1", supported_color_modes: ["rgb"] },
  { id: "kiosk_2", name: "Kiosk 2", supported_color_modes: ["rgb"] },
];

export const entityId = (id: string) => `light.${id}`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const byte = (v: unknown) => clamp(Math.round(Number(v) || 0), 0, 255);

function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function supportsColor(modes: ColorMode[]): boolean {
  return modes.includes("rgb") || modes.includes("rgbw");
}
export function supportsBrightness(modes: ColorMode[]): boolean {
  return modes.some((m) => m !== "onoff");
}

// The colour mode a light starts in: the richest one it supports.
function defaultMode(modes: ColorMode[]): ColorMode {
  for (const m of ["rgbw", "rgb", "brightness", "onoff"] as const) if (modes.includes(m)) return m;
  return "onoff";
}

export function newLight(def: LightDef, now = Date.now()): Light {
  return {
    def,
    on: false,
    brightness: 255,
    rgb: [255, 255, 255],
    rgbw: [0, 0, 0, 255],
    colorMode: defaultMode(def.supported_color_modes),
    transition: DEFAULT_TRANSITION,
    lastChanged: now,
    lastUpdated: now,
  };
}

// The bridge re-announced this light (new name or channel layout): keep the
// state, adopt the definition and drop a colour mode the light can't do anymore.
export function redefine(l: Light, def: LightDef) {
  l.def = def;
  if (!def.supported_color_modes.includes(l.colorMode)) l.colorMode = defaultMode(def.supported_color_modes);
}

// HA keeps rgb_color at full brightness and the level in `brightness`; scale a
// colour up so its brightest channel is 255. Black becomes white.
function normalize<T extends number[]>(c: T): T {
  const max = Math.max(...c);
  if (max <= 0) return c.map(() => 255) as T;
  return c.map((v) => Math.round((v * 255) / max)) as T;
}

export function hsToRgb(h: number, s: number): RGB {
  // HSV with V = 1, h in degrees, s in percent (HA's hs_color).
  const hh = (((h % 360) + 360) % 360) / 60;
  const ss = clamp(s, 0, 100) / 100;
  const c = ss;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const [r, g, b] =
    hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  const m = 1 - c;
  return [byte((r + m) * 255), byte((g + m) * 255), byte((b + m) * 255)];
}

export function rgbToHs([r, g, b]: RGB): [number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = (h * 60 + 360) % 360;
  const s = max === 0 ? 0 : (d / max) * 100;
  return [Math.round(h * 10) / 10, Math.round(s * 10) / 10];
}

// RGBW → the RGB a viewer sees, for the icon colour and the hs attribute
// (white LEDs counted as white light).
export function rgbwToRgb([r, g, b, w]: RGBW): RGB {
  return normalize([Math.min(255, r + w), Math.min(255, g + w), Math.min(255, b + w)] as RGB);
}

export type ServiceError = { error: string };

// Apply one HA service call. Returns an error for bad input; otherwise mutates
// `l`, bumping last_changed only when on/off flips (HA's rule) and
// last_updated whenever anything changed.
export function applyService(l: Light, call: ServiceCall, now = Date.now()): ServiceError | null {
  const modes = l.def.supported_color_modes;
  const before = JSON.stringify([l.on, l.brightness, l.rgb, l.rgbw, l.colorMode]);
  const wasOn = l.on;
  l.transition = isNum(call.transition) ? clamp(call.transition, 0, 300) : DEFAULT_TRANSITION;

  let service = call.service;
  if (service === "toggle") service = l.on ? "turn_off" : "turn_on";

  if (service === "turn_off") {
    l.on = false;
  } else if (service === "turn_on") {
    // brightness: absolute (0–255 or %), or a step relative to the current level.
    let target: number | null = null;
    if (isNum(call.brightness)) target = call.brightness;
    else if (isNum(call.brightness_pct)) target = (call.brightness_pct * 255) / 100;
    else if (isNum(call.brightness_step) || isNum(call.brightness_step_pct)) {
      const step = isNum(call.brightness_step) ? call.brightness_step : (call.brightness_step_pct! * 255) / 100;
      target = (l.on ? l.brightness : 0) + step;
    }

    // Colour: rgbw beats rgb beats hs. A colour the light can't show is ignored,
    // as HA does after converting what it can.
    if (call.rgbw_color && modes.includes("rgbw")) {
      l.rgbw = normalize(call.rgbw_color.map(byte) as RGBW);
      l.colorMode = "rgbw";
    } else if (call.rgb_color || call.hs_color) {
      const rgb = call.rgb_color
        ? (call.rgb_color.map(byte) as RGB)
        : hsToRgb(Number(call.hs_color![0]), Number(call.hs_color![1]));
      if (modes.includes("rgb")) {
        l.rgb = normalize(rgb);
        l.colorMode = "rgb";
      } else if (modes.includes("rgbw")) {
        // rgbw-only light asked for an rgb colour: pull the common white out.
        const w = Math.min(...rgb);
        l.rgbw = normalize([rgb[0] - w, rgb[1] - w, rgb[2] - w, w] as RGBW);
        l.colorMode = "rgbw";
      }
    }

    if (target !== null && supportsBrightness(modes)) {
      const b = Math.round(target);
      if (b <= 0) {
        // HA: turn_on with brightness 0 turns the light off.
        l.on = false;
      } else {
        l.brightness = clamp(b, 1, 255);
        l.on = true;
      }
    } else {
      l.on = true;
    }
  } else {
    return { error: `unknown service ${String(call.service)}` };
  }

  if (l.on !== wasOn) l.lastChanged = now;
  if (JSON.stringify([l.on, l.brightness, l.rgb, l.rgbw, l.colorMode]) !== before || l.on !== wasOn) {
    l.lastUpdated = now;
  }
  return null;
}

export function toState(l: Light, available: boolean): LightState {
  const modes = l.def.supported_color_modes;
  const on = available && l.on;
  const color = on && supportsColor(modes);
  const rgb = l.colorMode === "rgbw" ? rgbwToRgb(l.rgbw) : l.rgb;
  return {
    entity_id: entityId(l.def.id),
    state: !available ? "unavailable" : l.on ? "on" : "off",
    attributes: {
      friendly_name: l.def.name,
      supported_color_modes: modes,
      color_mode: on ? l.colorMode : null,
      brightness: on && supportsBrightness(modes) ? l.brightness : null,
      rgb_color: color ? rgb : null,
      rgbw_color: color && l.colorMode === "rgbw" ? l.rgbw : null,
      hs_color: color ? rgbToHs(rgb) : null,
    },
    last_changed: new Date(l.lastChanged).toISOString(),
    last_updated: new Date(l.lastUpdated).toISOString(),
    transition: l.transition,
  };
}

// Validate an untrusted POST body into a ServiceCall.
export function parseServiceCall(body: unknown): ServiceCall | ServiceError {
  if (!body || typeof body !== "object") return { error: "body must be an object" };
  const b = body as Record<string, unknown>;
  if (typeof b.entity_id !== "string" || !b.entity_id.startsWith("light.")) return { error: "entity_id must be light.*" };
  if (b.service !== "turn_on" && b.service !== "turn_off" && b.service !== "toggle") {
    return { error: "service must be turn_on, turn_off or toggle" };
  }
  const call: ServiceCall = { entity_id: b.entity_id, service: b.service };
  for (const k of ["brightness", "brightness_pct", "brightness_step", "brightness_step_pct", "transition"] as const) {
    if (b[k] !== undefined) {
      if (!isNum(b[k])) return { error: `${k} must be a number` };
      call[k] = b[k] as number;
    }
  }
  const tuple = (k: string, n: number) => {
    const v = b[k];
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.length !== n || !v.every(isNum)) return null;
    return v as number[];
  };
  const rgb = tuple("rgb_color", 3);
  const rgbw = tuple("rgbw_color", 4);
  const hs = tuple("hs_color", 2);
  if (rgb === null || rgbw === null || hs === null) return { error: "bad colour" };
  if (rgb) call.rgb_color = rgb as RGB;
  if (rgbw) call.rgbw_color = rgbw as RGBW;
  if (hs) call.hs_color = hs as [number, number];
  return call;
}

// Bridge announcement: sanitize the light list it sends.
export function parseLightDefs(v: unknown): LightDef[] | null {
  if (!Array.isArray(v) || v.length > 32) return null;
  const out: LightDef[] = [];
  for (const d of v) {
    if (!d || typeof d !== "object") return null;
    const { id, name, supported_color_modes } = d as Record<string, unknown>;
    if (typeof id !== "string" || !/^[a-z0-9_]{1,40}$/.test(id)) return null;
    const modes = Array.isArray(supported_color_modes)
      ? (supported_color_modes.filter((m) => ["onoff", "brightness", "rgb", "rgbw"].includes(m as string)) as ColorMode[])
      : [];
    out.push({
      id,
      name: typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : id,
      supported_color_modes: modes.length ? modes : ["brightness"],
    });
  }
  return out;
}

// Brightness as HA's UI shows it: 1–255 → 1–100 %.
export function brightnessPct(b: number | null | undefined): number {
  return b ? Math.max(1, Math.round((b * 100) / 255)) : 0;
}
