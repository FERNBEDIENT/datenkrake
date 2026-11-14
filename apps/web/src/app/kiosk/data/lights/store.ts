// In-memory state of the kiosk lights, shared by the three routes below this
// folder. Next bundles every route.ts separately, so module-level variables
// would exist once per route: the store lives on globalThis instead.
//
// Nothing is persisted. After a web restart both lights come back off, like a
// HA light without restore_state; the bridge then sends that off state to DMX.

import {
  DEFAULT_LIGHTS,
  applyService,
  entityId,
  newLight,
  redefine,
  toState,
  type Light,
  type LightDef,
  type LightState,
  type ServiceCall,
} from "@/lib/kioskLights";

// The bridge checks in every 5 s; after this long without it the lights go
// "unavailable" like an HA entity whose integration lost its device.
const BRIDGE_TIMEOUT_MS = 15_000;

export type BridgeStatus = {
  seen: number; // ms epoch of the last heartbeat, 0 = never
  connected: boolean; // serial port open and frames going out
  port: string | null;
  error: string | null;
};

export type Snapshot = {
  lights: LightState[];
  bridge: { online: boolean; connected: boolean; port: string | null; error: string | null; seen: string | null };
};

type Store = {
  lights: Map<string, Light>; // by entity_id
  bridge: BridgeStatus;
  listeners: Set<(s: Snapshot) => void>;
  timer: ReturnType<typeof setTimeout> | null;
};

const g = globalThis as typeof globalThis & { __kioskLights?: Store };

function store(): Store {
  if (!g.__kioskLights) {
    const lights = new Map<string, Light>();
    for (const d of DEFAULT_LIGHTS) lights.set(entityId(d.id), newLight(d));
    g.__kioskLights = {
      lights,
      bridge: { seen: 0, connected: false, port: null, error: null },
      listeners: new Set(),
      timer: null,
    };
  }
  return g.__kioskLights;
}

function available(s: Store, now = Date.now()): boolean {
  return s.bridge.connected && now - s.bridge.seen < BRIDGE_TIMEOUT_MS;
}

export function snapshot(): Snapshot {
  const s = store();
  const ok = available(s);
  return {
    lights: [...s.lights.values()].map((l) => toState(l, ok)),
    bridge: {
      online: Date.now() - s.bridge.seen < BRIDGE_TIMEOUT_MS,
      connected: s.bridge.connected,
      port: s.bridge.port,
      error: s.bridge.error,
      seen: s.bridge.seen ? new Date(s.bridge.seen).toISOString() : null,
    },
  };
}

function emit() {
  const s = store();
  const snap = snapshot();
  for (const fn of s.listeners) {
    try {
      fn(snap);
    } catch {
      // a closed stream; its own cleanup removes it
    }
  }
}

// Flip everyone to "unavailable" once the bridge's heartbeat goes stale.
function armTimeout() {
  const s = store();
  if (s.timer) clearTimeout(s.timer);
  s.timer = setTimeout(() => {
    s.timer = null;
    emit();
  }, BRIDGE_TIMEOUT_MS + 100);
}

export function subscribe(fn: (s: Snapshot) => void): () => void {
  const s = store();
  s.listeners.add(fn);
  return () => s.listeners.delete(fn);
}

export function callService(call: ServiceCall): { error: string; status: number } | null {
  const s = store();
  const l = s.lights.get(call.entity_id);
  if (!l) return { error: `Entität nicht gefunden: ${call.entity_id}`, status: 404 };
  if (!available(s)) return { error: `${call.entity_id} ist nicht verfügbar`, status: 409 };
  const err = applyService(l, call);
  if (err) return { ...err, status: 400 };
  emit();
  return null;
}

export function heartbeat(
  defs: LightDef[] | null,
  status: { connected: boolean; port: string | null; error: string | null },
) {
  const s = store();
  const was = available(s);
  let changed = false;
  if (defs) {
    for (const d of defs) {
      const id = entityId(d.id);
      const l = s.lights.get(id);
      if (!l) {
        s.lights.set(id, newLight(d));
        changed = true;
      } else if (JSON.stringify(l.def) !== JSON.stringify(d)) {
        redefine(l, d);
        changed = true;
      }
    }
  }
  const prev = s.bridge;
  s.bridge = { seen: Date.now(), ...status };
  if (prev.connected !== status.connected || prev.port !== status.port || prev.error !== status.error) changed = true;
  armTimeout();
  if (changed || was !== available(s)) emit();
}
