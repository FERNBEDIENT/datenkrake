import { NextResponse } from "next/server";
import { parseLightDefs } from "@/lib/kioskLights";
import { heartbeat, snapshot } from "../store";

export const dynamic = "force-dynamic";

// Heartbeat from the DMX bridge in the kiosk shell (kiosk-electron/lights-bridge.js),
// every 5 s: which lights it drives and whether the USB dongle is sending.
//   { lights: [{ id, name, supported_color_modes }], connected: true, port: "/dev/ttyUSB0", error: null }
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const defs = body.lights === undefined ? null : parseLightDefs(body.lights);
  if (body.lights !== undefined && !defs) return NextResponse.json({ error: "bad lights" }, { status: 400 });
  heartbeat(defs, {
    connected: body.connected === true,
    port: typeof body.port === "string" ? body.port.slice(0, 120) : null,
    error: typeof body.error === "string" ? body.error.slice(0, 300) : null,
  });
  return NextResponse.json(snapshot(), { headers: { "Cache-Control": "no-store" } });
}
