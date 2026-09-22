import { NextResponse } from "next/server";
import { isChannelHidden } from "@/lib/kioskChannels";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";
// LLM generation can take ~60-90s; give the route room before the platform aborts it.
export const maxDuration = 120;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// The kiosk channel "Ideen" tab generates fresh video ideas on a button click.
// nginx doesn't expose the internal API to the browser, so we proxy the POST here.
// The API does the DB aggregation + OpenRouter call (~tens of seconds), so unlike a
// normal read this connection is held open a long time; the API can drop an idle
// keep-alive socket mid-flight (UND_ERR_SOCKET), so we retry a transient drop once
// and always hand the client a parseable JSON body — never an empty 500.
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (await isChannelHidden(id)) {
    return NextResponse.json({ status: "error", reason: "unbekannter Kanal" }, { status: 404 });
  }
  const url = `${API}/channels/${encodeURIComponent(id)}/video-ideas`;

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { method: "POST", cache: "no-store" });
      const body = await res.text();
      return new NextResponse(body, {
        status: res.status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    } catch (err) {
      lastErr = err;
      const code = (err as { cause?: { code?: string } })?.cause?.code;
      if ((code === "UND_ERR_SOCKET" || code === "ECONNRESET") && attempt === 0) {
        await sleep(60);
        continue;
      }
      break;
    }
  }

  const reason = lastErr instanceof Error ? lastErr.message : String(lastErr);
  return NextResponse.json(
    { status: "error", reason: `Anfrage an die API fehlgeschlagen: ${reason}` },
    { status: 502 },
  );
}
