import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Resolve a scanned datamatrix code to a known player name (null = new badge). The
// internal API isn't browser-reachable, so the kiosk proxies through here like the
// other kiosk data routes.
export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(`${API}/kiosk/players/resolve`, {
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
