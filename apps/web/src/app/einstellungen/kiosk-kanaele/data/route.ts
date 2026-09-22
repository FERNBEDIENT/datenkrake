import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// The API isn't reachable from the browser (nginx only routes the web app and
// /thumbs), so the settings page saves its channel selection through here.
export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(`${API}/kiosk-channel-config`, {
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

// Fresh read of the current selection (the page also loads this server-side; this
// lets the client re-sync after a save without a full navigation).
export async function GET() {
  const res = await fetch(`${API}/kiosk-channel-config`, { cache: "no-store" });
  const out = await res.text();
  return new NextResponse(out, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
