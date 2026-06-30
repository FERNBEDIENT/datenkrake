import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// GET: a player's persistent balance for a game (the Video-Börse depot, so money
// carries across runs and devices). POST: save the balance after a trade. Both proxy
// the internal API, which isn't browser-reachable.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const qs = new URLSearchParams();
  const game = url.searchParams.get("game");
  const code = url.searchParams.get("code");
  if (game) qs.set("game", game);
  if (code) qs.set("code", code);
  const res = await fetch(`${API}/kiosk/balance?${qs.toString()}`, { cache: "no-store" });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(`${API}/kiosk/balance`, {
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
