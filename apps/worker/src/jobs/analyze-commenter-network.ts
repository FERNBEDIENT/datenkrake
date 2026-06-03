import { createDb, analysisNetwork, eq, sql } from "@datenkrake/db";
import { createLogger, sanitizeForJsonb } from "@datenkrake/shared";
import { COMMUNITY_COLORS } from "@datenkrake/analysis";
import { analyzeNetwork, type NetworkGraph } from "./analyze-network.js";

const log = createLogger("analyze-commenter-network");

// Only commenters active on at least this many distinct channels are placed on the
// map — single-channel commenters carry no cross-channel signal and would just be a
// halo around their one channel. The Gephi export uses the same floor.
const MIN_CHANNELS = 2;

/** Channel hub drawn for context on the commenter map. */
type Hub = { id: string; title: string | null; x: number; y: number; community: number };

/** Lean, canvas-friendly payload: parallel arrays instead of objects to keep the
 * ~20k-node JSON small enough to ship to the browser. */
export type CommenterGraph = {
  scope: "commenters";
  generatedAt: string;
  minChannels: number;
  layout: { width: number; height: number };
  palette: string[];
  hubs: Hub[];
  count: number;
  // parallel arrays, one entry per commenter node
  ids: string[];
  names: string[];
  xs: number[];
  ys: number[];
  cl: number[]; // community
  ch: number[]; // distinct channels commented on
  n: number[]; // total comments
};

// Deterministic per-id jitter so commenters sharing a channel-set don't stack on one
// pixel. Hash the id into an angle + radius.
function jitter(id: string): { dx: number; dy: number } {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const a = ((h >>> 0) % 3600) / 3600 * Math.PI * 2;
  const r = 6 + ((h >>> 8) % 1000) / 1000 * 34;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r };
}

export async function analyzeCommenterNetwork(db: ReturnType<typeof createDb>): Promise<CommenterGraph> {
  // We need channel hub positions + communities. Reuse the cached channels graph;
  // compute it first if it isn't there yet.
  const chRow = (await db.select().from(analysisNetwork).where(eq(analysisNetwork.scope, "channels")).limit(1))[0];
  const channels: NetworkGraph = (chRow?.data as NetworkGraph | undefined) ?? (await analyzeNetwork(db));

  const hubs: Hub[] = channels.nodes.map((c) => ({ id: c.id, title: c.title, x: c.x, y: c.y, community: c.community }));
  const hubById = new Map(hubs.map((h) => [h.id, h]));

  // (commenter, channel) comment counts for cross-channel commenters only.
  const rows = await db.execute<{ author: string; name: string | null; channel: string; n: number }>(sql`
    WITH per AS (
      SELECT c.author_channel_id AS author, v.channel_id AS channel,
             count(*)::int AS n, max(c.author_name) AS name
      FROM comments c
      JOIN videos v ON v.id = c.video_id
      WHERE c.author_channel_id IS NOT NULL
      GROUP BY 1, 2
    ),
    multi AS (
      SELECT author FROM per GROUP BY author HAVING count(*) >= ${MIN_CHANNELS}
    )
    SELECT per.author, per.name, per.channel, per.n
    FROM per JOIN multi USING (author)
  `);

  // Group rows by commenter.
  type Acc = { name: string | null; total: number; channels: Array<{ ch: string; n: number }> };
  const byAuthor = new Map<string, Acc>();
  for (const r of rows) {
    const n = Number(r.n);
    let a = byAuthor.get(r.author);
    if (!a) {
      a = { name: r.name, total: 0, channels: [] };
      byAuthor.set(r.author, a);
    }
    if (r.name && !a.name) a.name = r.name;
    a.total += n;
    a.channels.push({ ch: r.channel, n });
  }

  const ids: string[] = [];
  const names: string[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  const cl: number[] = [];
  const ch: number[] = [];
  const nArr: number[] = [];

  for (const [author, a] of byAuthor) {
    // sqrt-weighted centroid of the channels this person comments on (softens the
    // pull of a single very-active channel so bridgers sit between their channels)
    let wsum = 0;
    let cx = 0;
    let cy = 0;
    const commWeight = new Map<number, number>();
    for (const { ch: chId, n } of a.channels) {
      const hub = hubById.get(chId);
      if (!hub) continue;
      const w = Math.sqrt(n);
      wsum += w;
      cx += hub.x * w;
      cy += hub.y * w;
      commWeight.set(hub.community, (commWeight.get(hub.community) ?? 0) + n);
    }
    if (wsum === 0) continue;
    const j = jitter(author);
    // dominant community = where this person comments most
    let community = 0;
    let best = -1;
    for (const [c, w] of commWeight) if (w > best) { best = w; community = c; }

    ids.push(author);
    names.push(a.name ?? "");
    xs.push(Math.round(cx / wsum + j.dx));
    ys.push(Math.round(cy / wsum + j.dy));
    cl.push(community);
    ch.push(a.channels.length);
    nArr.push(a.total);
  }

  const graph: CommenterGraph = {
    scope: "commenters",
    generatedAt: new Date().toISOString(),
    minChannels: MIN_CHANNELS,
    layout: channels.layout ?? { width: 1000, height: 1000 },
    palette: COMMUNITY_COLORS,
    hubs,
    count: ids.length,
    ids,
    names,
    xs,
    ys,
    cl,
    ch,
    n: nArr,
  };

  const data = sanitizeForJsonb(graph);
  await db
    .insert(analysisNetwork)
    .values({ scope: "commenters", data })
    .onConflictDoUpdate({
      target: analysisNetwork.scope,
      set: { data, generatedAt: new Date() },
    });

  const communityCount = new Set(cl).size;
  log.info(`commenter network: nodes=${ids.length} hubs=${hubs.length} communities=${communityCount} minCh=${MIN_CHANNELS}`);
  return graph;
}
