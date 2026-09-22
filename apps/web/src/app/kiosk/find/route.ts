import { proxyFiltered } from "@/lib/kioskProxy";
import { filterSearchResult } from "@/lib/kioskFilters";
import type { SearchResult } from "@/lib/api";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Proxy for the kiosk "find yourself" search: looks a visitor up by their YouTube
// display name across all logged comments (scope=users).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const res = await fetch(
    `${API}/search?q=${encodeURIComponent(q)}&scope=users&limit=300`,
    { cache: "no-store" },
  );
  // Hits on a channel hidden from the kiosk would name it in the result list.
  return proxyFiltered<SearchResult>(res, (d, h) => filterSearchResult(d, h.ids));
}
