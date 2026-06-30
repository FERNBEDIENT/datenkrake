import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Register / rename a player (the display name typed once on a new badge's first
// scan). Proxies the browser POST to the internal API.
export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(`${API}/kiosk/players`, {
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
