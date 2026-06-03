import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:3011";

export const dynamic = "force-dynamic";

// The cross-channel commenter map is ~20k nodes — too heavy for the SSR payload,
// so the kiosk's "find yourself" view fetches it from here (proxying the internal
// API, which nginx doesn't expose to the browser directly).
export async function GET() {
  const res = await fetch(`${API}/network/commenters`, { cache: "no-store" });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
