import { proxyFiltered } from "@/lib/kioskProxy";
import { filterCommenterGraph } from "@/lib/kioskFilters";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// The cross-channel commenter map is ~20k nodes — too heavy for the SSR payload,
// so the kiosk's "find yourself" view fetches it from here (proxying the internal
// API, which nginx doesn't expose to the browser directly).
export async function GET() {
  const res = await fetch(`${API}/network/commenters`, { cache: "no-store" });
  // Only the labelled channel hubs name a channel; the commenter dots are
  // anonymous aggregates and stay as they are.
  return proxyFiltered(res, (d, h) => filterCommenterGraph(d, h.ids));
}
