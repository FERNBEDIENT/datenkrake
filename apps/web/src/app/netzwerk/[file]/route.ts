import { NextResponse } from "next/server";

const API = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:3011";

// Browser-facing download endpoints. nginx only exposes the Next.js app (and
// /thumbs), so the API's export routes aren't publicly reachable — we proxy them
// here, keeping everything behind the existing SSO.
const MAP: Record<string, { path: string; type: string }> = {
  "channel-network.gexf": { path: "/network/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "channel-nodes.csv": { path: "/network/nodes.csv", type: "text/csv; charset=utf-8" },
  "channel-edges.csv": { path: "/network/edges.csv", type: "text/csv; charset=utf-8" },
  "commenter-network.gexf": { path: "/network/commenters/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "commenter-nodes.csv": { path: "/network/commenters/nodes.csv", type: "text/csv; charset=utf-8" },
  "commenter-edges.csv": { path: "/network/commenters/edges.csv", type: "text/csv; charset=utf-8" },
  "keyword-map.gexf": { path: "/network/keywords/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "keyword-nodes.csv": { path: "/network/keywords/nodes.csv", type: "text/csv; charset=utf-8" },
  "keyword-edges.csv": { path: "/network/keywords/edges.csv", type: "text/csv; charset=utf-8" },
  "brands.gexf": { path: "/graph/brands/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "brands-nodes.csv": { path: "/graph/brands/nodes.csv", type: "text/csv; charset=utf-8" },
  "brands-edges.csv": { path: "/graph/brands/edges.csv", type: "text/csv; charset=utf-8" },
  "terms.gexf": { path: "/graph/transcript_terms/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "terms-nodes.csv": { path: "/graph/transcript_terms/nodes.csv", type: "text/csv; charset=utf-8" },
  "terms-edges.csv": { path: "/graph/transcript_terms/edges.csv", type: "text/csv; charset=utf-8" },
  "thumbnails.gexf": { path: "/graph/thumbnails/export.gexf", type: "application/gexf+xml; charset=utf-8" },
  "thumbnails-nodes.csv": { path: "/graph/thumbnails/nodes.csv", type: "text/csv; charset=utf-8" },
  "thumbnails-edges.csv": { path: "/graph/thumbnails/edges.csv", type: "text/csv; charset=utf-8" },
};

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const entry = MAP[file];
  if (!entry) return NextResponse.json({ error: "unknown file" }, { status: 404 });

  const res = await fetch(`${API}${entry.path}`, { cache: "no-store" });
  if (!res.ok) return NextResponse.json({ error: "not ready" }, { status: res.status });

  const body = await res.text();
  return new NextResponse(body, {
    headers: {
      "Content-Type": entry.type,
      "Content-Disposition": `attachment; filename="datenkrake-${file}"`,
    },
  });
}
