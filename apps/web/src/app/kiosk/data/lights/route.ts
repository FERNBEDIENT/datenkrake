import { NextResponse } from "next/server";
import { parseServiceCall } from "@/lib/kioskLights";
import { callService, snapshot } from "./store";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

// Current state of every kiosk light (HA's GET /api/states, light domain only).
export function GET() {
  return NextResponse.json(snapshot(), { headers: NO_STORE });
}

// Call a light service, like HA's POST /api/services/light/<service>:
//   { entity_id: "light.kiosk_1", service: "turn_on", brightness_pct: 60, rgb_color: [255, 120, 0] }
// Answers with the new state of all lights.
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400, headers: NO_STORE });
  }
  const call = parseServiceCall(body);
  if ("error" in call) return NextResponse.json(call, { status: 400, headers: NO_STORE });
  const err = callService(call);
  if (err) return NextResponse.json({ error: err.error }, { status: err.status, headers: NO_STORE });
  return NextResponse.json(snapshot(), { headers: NO_STORE });
}
