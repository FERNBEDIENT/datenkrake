import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Record one finished play-through under the scanned code; the API returns the
// player's standing for that game. Proxies the browser POST to the internal API.
export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(`${API}/kiosk/scores`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
  });
  const out = await res.text();
  return new NextResponse(out, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
