import { proxyFiltered } from "@/lib/kioskProxy";
import { filterActivity } from "@/lib/kioskFilters";
import type { Activity } from "@/lib/api";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// The kiosk's notification drawer ("Benachrichtigungen") fetches the latest activity
// client-side when opened, so it can refresh without a full page reload. The feed is
// new videos plus post-upload title/thumbnail changes (baseline excluded server-side).
// nginx doesn't expose the internal API to the browser, so we proxy it here like the
// other kiosk data routes.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = url.searchParams.get("limit") ?? "60";
  const res = await fetch(`${API}/recent-activity?limit=${encodeURIComponent(limit)}`, {
    cache: "no-store",
  });
  // Channels hidden from the kiosk must not surface in the drawer either.
  return proxyFiltered<{ activity: Activity[] }>(res, (d, h) => ({
    ...d,
    activity: filterActivity(d.activity, h.ids),
  }));
}
