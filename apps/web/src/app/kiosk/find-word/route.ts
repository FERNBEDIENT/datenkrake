import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Proxy for the kiosk "find a word" view: looks a keyword up across comments and
// transcripts so we can show real example mentions next to its spot on the map.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const res = await fetch(
    `${API}/search?q=${encodeURIComponent(q)}&scope=all&limit=60`,
    { cache: "no-store" },
  );
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
