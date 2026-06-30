import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Per-game leaderboard (best run per player); pass ?code= to also get the scanning
// player's standing and recent history. Proxies through to the internal API.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const qs = new URLSearchParams();
  const game = url.searchParams.get("game");
  const code = url.searchParams.get("code");
  const limit = url.searchParams.get("limit");
  if (game) qs.set("game", game);
  if (code) qs.set("code", code);
  if (limit) qs.set("limit", limit);
  const res = await fetch(`${API}/kiosk/leaderboard?${qs.toString()}`, { cache: "no-store" });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
