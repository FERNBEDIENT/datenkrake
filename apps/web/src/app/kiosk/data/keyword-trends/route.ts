import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Proxy for the kiosk keyword-trends view ("Google Trends" over transcripts):
// the API isn't browser-reachable, so the client component fetches this handler.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const res = await fetch(`${API}/keyword-trends?q=${encodeURIComponent(q)}`, {
    cache: "no-store",
  });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
