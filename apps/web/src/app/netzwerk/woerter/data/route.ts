import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:3011";

export const dynamic = "force-dynamic";

// The keyword map is up to ~20k nodes — too heavy for the page's SSR payload, so the
// client component fetches it here (this proxies the internal API, which nginx
// doesn't expose to the browser directly).
export async function GET() {
  const res = await fetch(`${API}/network/keywords`, { cache: "no-store" });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
