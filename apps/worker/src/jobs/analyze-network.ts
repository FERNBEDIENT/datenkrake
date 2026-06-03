import { createDb, analysisNetwork, sql } from "@datenkrake/db";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import { louvain, forceLayout, COMMUNITY_COLORS } from "@datenkrake/analysis";

const log = createLogger("analyze-network");

// Layout coordinate space the worker renders into; the web scales this to the canvas.
const LAYOUT_W = 1000;
const LAYOUT_H = 1000;

export type NetworkNode = {
  id: string;
  title: string | null;
  handle: string | null;
  subscribers: number | null;
  /** distinct people who left at least one comment on this channel */
  commenters: number;
  /** total comments we've captured on this channel */
  comments: number;
  /** videos tracked for this channel */
  videos: number;
  /** community index (Louvain on the Jaccard-weighted graph) */
  community: number;
  /** precomputed layout position in LAYOUT_W × LAYOUT_H space */
  x: number;
  y: number;
};

export type NetworkEdge = {
  source: string;
  target: string;
  /** number of commenters who appear on BOTH channels */
  weight: number;
  /** Jaccard overlap: shared / (|A| + |B| - shared), 0..1 — controls for channel size */
  jaccard: number;
};

export type NetworkGraph = {
  scope: "channels";
  generatedAt: string;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  palette: string[];
  layout: { width: number; height: number };
};

/**
 * Build the channel↔channel "shared audience" graph: two channels are linked when
 * the same person comments on both. Edge weight = number of shared commenters; we
 * also store the size-normalized Jaccard overlap so a few huge channels don't
 * dominate every edge. The result is cached in `analysis_network` (scope='channels')
 * so the API can serve it / export GEXF for Gephi without re-running the self-join.
 */
export async function analyzeNetwork(db: ReturnType<typeof createDb>): Promise<NetworkGraph> {
  // Nodes: every channel that has at least one tracked video, with its commenter
  // set size, total comments, video count and latest subscriber number.
  const nodeRows = await db.execute<{
    id: string;
    title: string | null;
    handle: string | null;
    subscribers: number | null;
    commenters: number;
    comments: number;
    videos: number;
  }>(sql`
    WITH cc AS (
      SELECT DISTINCT c.author_channel_id AS author, v.channel_id AS channel
      FROM comments c
      JOIN videos v ON v.id = c.video_id
      WHERE c.author_channel_id IS NOT NULL
    )
    SELECT
      ch.id, ch.title, ch.handle,
      cs.subscribers,
      COALESCE((SELECT count(*) FROM cc WHERE cc.channel = ch.id), 0)::int AS commenters,
      COALESCE((SELECT count(*) FROM comments c JOIN videos v ON v.id = c.video_id WHERE v.channel_id = ch.id), 0)::int AS comments,
      COALESCE((SELECT count(*) FROM videos v WHERE v.channel_id = ch.id), 0)::int AS videos
    FROM channels ch
    LEFT JOIN LATERAL (
      SELECT subscribers FROM channel_stats
      WHERE channel_id = ch.id
      ORDER BY observed_at DESC LIMIT 1
    ) cs ON true
  `);

  // Edges: shared distinct commenters between each unordered channel pair.
  const edgeRows = await db.execute<{ source: string; target: string; weight: number }>(sql`
    WITH cc AS (
      SELECT DISTINCT c.author_channel_id AS author, v.channel_id AS channel
      FROM comments c
      JOIN videos v ON v.id = c.video_id
      WHERE c.author_channel_id IS NOT NULL
    )
    SELECT a.channel AS source, b.channel AS target, COUNT(*)::int AS weight
    FROM cc a
    JOIN cc b ON a.author = b.author AND a.channel < b.channel
    GROUP BY a.channel, b.channel
  `);

  const sizeById = new Map<string, number>();
  for (const r of nodeRows) sizeById.set(r.id, Number(r.commenters));

  const edges: NetworkEdge[] = edgeRows.map((r) => {
    const weight = Number(r.weight);
    const sizeA = sizeById.get(r.source) ?? 0;
    const sizeB = sizeById.get(r.target) ?? 0;
    const union = sizeA + sizeB - weight;
    const jaccard = union > 0 ? weight / union : 0;
    return { source: r.source, target: r.target, weight, jaccard: Math.round(jaccard * 1e6) / 1e6 };
  });

  // Community detection + a stable layout, both on the Jaccard-weighted graph so a
  // couple of huge channels don't pull everything into one blob/community.
  const ids = nodeRows.map((r) => r.id);
  const jaccardEdges = edges.map((e) => ({ source: e.source, target: e.target, weight: e.jaccard }));
  const community = louvain(ids, jaccardEdges);
  const positions = forceLayout(ids, jaccardEdges, community, {
    width: LAYOUT_W,
    height: LAYOUT_H,
    iterations: 500,
    seed: 7,
  });

  const nodes: NetworkNode[] = nodeRows.map((r) => {
    const p = positions.get(r.id)!;
    return {
      id: r.id,
      title: r.title,
      handle: r.handle,
      subscribers: r.subscribers === null ? null : Number(r.subscribers),
      commenters: Number(r.commenters),
      comments: Number(r.comments),
      videos: Number(r.videos),
      community: community.get(r.id) ?? 0,
      x: Math.round(p.x),
      y: Math.round(p.y),
    };
  });

  // Strongest links first; handy for the adjacency table and CSV export.
  edges.sort((x, y) => y.weight - x.weight);
  nodes.sort((x, y) => y.commenters - x.commenters);

  const graph: NetworkGraph = {
    scope: "channels",
    generatedAt: new Date().toISOString(),
    nodes,
    edges,
    palette: COMMUNITY_COLORS,
    layout: { width: LAYOUT_W, height: LAYOUT_H },
  };

  const data = sanitizeForJsonb(graph);
  await db
    .insert(analysisNetwork)
    .values({ scope: "channels", data })
    .onConflictDoUpdate({
      target: analysisNetwork.scope,
      set: { data, generatedAt: new Date() },
    });

  const communityCount = new Set(nodes.map((n) => n.community)).size;
  log.info(`channels network: nodes=${nodes.length} edges=${edges.length} communities=${communityCount}`);
  return graph;
}
