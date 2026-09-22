import { proxyFiltered } from "@/lib/kioskProxy";
import { filterKeywordTrends } from "@/lib/kioskFilters";
import type { KeywordTrendsResult } from "@/lib/api";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

export const dynamic = "force-dynamic";

// Proxy for the kiosk keyword-trends view ("Google Trends" over transcripts):
// the API isn't browser-reachable, so the client component fetches this handler.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const res = await fetch(`${API}/keyword-trends?q=${encodeURIComponent(q)}`, {
    cache: "no-store",
  });
  // The view has a per-channel dropdown and names the channel a word debuted on.
  return proxyFiltered<KeywordTrendsResult>(res, (d, h) =>
    d.status === "ok" ? filterKeywordTrends(d, h.ids) : d,
  );
}
