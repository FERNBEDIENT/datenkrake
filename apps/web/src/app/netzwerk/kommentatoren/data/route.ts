import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:3011";

export const dynamic = "force-dynamic";

// The commenter map is ~20k nodes — too heavy to embed in the page's SSR payload,
// so the client component fetches it from here (this proxies the internal API, which
// nginx doesn't expose directly).
export async function GET() {
  const res = await fetch(`${API}/network/commenters`, { cache: "no-store" });
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
