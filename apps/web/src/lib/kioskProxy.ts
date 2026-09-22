import { NextResponse } from "next/server";
import { hiddenForRouteHandler } from "@/lib/kioskChannels";

// The kiosk's client-side fetches go through Next route handlers because nginx
// doesn't expose the internal API to the browser. Several of those payloads name
// channels, so they need the same hiding the server-rendered pages get.
//
// This keeps the plumbing in one place: pass the upstream response through
// untouched on an error or when nothing is hidden (the normal case, and the one
// where a 1 MB map payload must not be parsed and re-serialised for nothing),
// and otherwise hand the parsed body to `strip`.
export async function proxyFiltered<T>(
  upstream: Response,
  strip: (data: T, hidden: { ids: Set<string>; titles: Set<string> }) => T,
): Promise<NextResponse> {
  const body = await upstream.text();
  const asIs = () =>
    new NextResponse(body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });

  if (!upstream.ok) return asIs();
  const hidden = await hiddenForRouteHandler();
  if (hidden.ids.size === 0) return asIs();

  try {
    return NextResponse.json(strip(JSON.parse(body) as T, hidden));
  } catch {
    // A payload we can't parse is still better served than dropped; the pages
    // that render it degrade on their own.
    return asIs();
  }
}
