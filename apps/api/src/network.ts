import { createDb, analysisNetwork, eq, sql } from "@datenkrake/db";
import type { GraphPayload } from "@datenkrake/analysis";

type NetworkNode = {
  id: string;
  title: string | null;
  handle: string | null;
  subscribers: number | null;
  commenters: number;
  comments: number;
  videos: number;
  community: number;
  x: number;
  y: number;
};
type NetworkEdge = { source: string; target: string; weight: number; jaccard: number };
type NetworkGraph = {
  scope: "channels";
  generatedAt: string;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  palette: string[];
  layout: { width: number; height: number };
};

type Hub = { id: string; title: string | null; x: number; y: number; community: number };
export type CommenterGraph = {
  scope: "commenters";
  generatedAt: string;
  minChannels: number;
  layout: { width: number; height: number };
  palette: string[];
  hubs: Hub[];
  count: number;
  ids: string[];
  names: string[];
  xs: number[];
  ys: number[];
  cl: number[];
  ch: number[];
  n: number[];
};

export async function getNetwork(db: ReturnType<typeof createDb>): Promise<NetworkGraph | null> {
  const row = (await db.select().from(analysisNetwork).where(eq(analysisNetwork.scope, "channels")).limit(1))[0];
  if (!row) return null;
  return row.data as NetworkGraph;
}

export async function getCommenterNetwork(db: ReturnType<typeof createDb>): Promise<CommenterGraph | null> {
  const row = (await db.select().from(analysisNetwork).where(eq(analysisNetwork.scope, "commenters")).limit(1))[0];
  if (!row) return null;
  return row.data as CommenterGraph;
}

type Cohort = { id: number; label: string; keywords: string[]; size: number };
export type KeywordGraph = {
  scope: "keywords";
  generatedAt: string;
  minDocs: number;
  layout: { width: number; height: number };
  palette: string[];
  cohorts: Cohort[];
  count: number;
  terms: string[];
  xs: number[];
  ys: number[];
  cl: number[];
  size: number[];
  n: number[];
  es: number[];
  et: number[];
  ew: number[];
};

export async function getKeywordNetwork(db: ReturnType<typeof createDb>): Promise<KeywordGraph | null> {
  const row = (await db.select().from(analysisNetwork).where(eq(analysisNetwork.scope, "keywords")).limit(1))[0];
  if (!row) return null;
  return row.data as KeywordGraph;
}

// Generic "small map" graphs (brands / transcript terms / thumbnails).
export const GRAPH_SCOPES = ["brands", "transcript_terms", "thumbnails"] as const;
export type GraphScope = (typeof GRAPH_SCOPES)[number];

export async function getGraph(db: ReturnType<typeof createDb>, scope: string): Promise<GraphPayload | null> {
  const row = (await db.select().from(analysisNetwork).where(eq(analysisNetwork.scope, scope)).limit(1))[0];
  if (!row) return null;
  return row.data as GraphPayload;
}

function metaKeys(g: GraphPayload): string[] {
  const keys = new Set<string>();
  for (const n of g.nodes) if (n.meta) for (const k of Object.keys(n.meta)) keys.add(k);
  return [...keys];
}

export function graphGexf(g: GraphPayload): string {
  const mk = metaKeys(g).filter((k) => k !== "thumb"); // thumb is a UI-only URL
  const nodesXml = g.nodes
    .map((n) => {
      const metaAttrs = mk
        .map((k) => `<attvalue for="${xmlEscape(k)}" value="${xmlEscape(String(n.meta?.[k] ?? ""))}"/>`)
        .join("");
      return (
        `      <node id="${xmlEscape(n.id)}" label="${xmlEscape(n.label)}">\n` +
        `        <attvalues><attvalue for="community" value="${n.community}"/><attvalue for="size" value="${n.size}"/>${metaAttrs}</attvalues>\n` +
        `        <viz:position x="${n.x}" y="${n.y}" z="0"/>\n` +
        `      </node>`
      );
    })
    .join("\n");
  const edgesXml = g.edges
    .map((e, i) => `      <edge id="${i}" source="${xmlEscape(e.source)}" target="${xmlEscape(e.target)}" weight="${e.weight}"/>`)
    .join("\n");
  const attrDecls =
    `      <attribute id="community" title="community" type="long"/>\n` +
    `      <attribute id="size" title="size" type="double"/>\n` +
    mk.map((k) => `      <attribute id="${xmlEscape(k)}" title="${xmlEscape(k)}" type="string"/>`).join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gexf xmlns="http://gexf.net/1.3" xmlns:viz="http://gexf.net/1.3/viz" version="1.3">\n` +
    `  <meta lastmodifieddate="${g.generatedAt.slice(0, 10)}"><creator>datenkrake</creator><description>${xmlEscape(g.title)}</description></meta>\n` +
    `  <graph defaultedgetype="undirected" mode="static">\n` +
    `    <attributes class="node">\n${attrDecls}\n    </attributes>\n` +
    `    <nodes>\n${nodesXml}\n    </nodes>\n` +
    `    <edges>\n${edgesXml}\n    </edges>\n` +
    `  </graph>\n` +
    `</gexf>\n`
  );
}

export function graphNodesCsv(g: GraphPayload): string {
  const mk = metaKeys(g).filter((k) => k !== "thumb");
  const head = ["Id", "Label", "community", "size", "x", "y", ...mk].join(",");
  const rows = g.nodes.map((n) =>
    [n.id, n.label, n.community, n.size, n.x, n.y, ...mk.map((k) => n.meta?.[k] ?? "")].map(csvCell).join(","),
  );
  return [head, ...rows].join("\n") + "\n";
}

export function graphEdgesCsv(g: GraphPayload): string {
  const head = "Source,Target,Type,Weight";
  const rows = g.edges.map((e) => [e.source, e.target, "Undirected", e.weight].map(csvCell).join(","));
  return [head, ...rows].join("\n") + "\n";
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function csvCell(v: string | number | null): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Gephi reads GEXF natively (File → Open). Nodes carry channel attributes,
 * edges carry both the raw shared-commenter weight and the Jaccard overlap. */
export function toGexf(g: NetworkGraph): string {
  const label = (n: NetworkNode) => n.title ?? n.handle ?? n.id;
  const nodesXml = g.nodes
    .map(
      (n) =>
        `      <node id="${xmlEscape(n.id)}" label="${xmlEscape(label(n))}">\n` +
        `        <attvalues>\n` +
        `          <attvalue for="handle" value="${xmlEscape(n.handle ?? "")}"/>\n` +
        `          <attvalue for="subscribers" value="${n.subscribers ?? 0}"/>\n` +
        `          <attvalue for="commenters" value="${n.commenters}"/>\n` +
        `          <attvalue for="comments" value="${n.comments}"/>\n` +
        `          <attvalue for="videos" value="${n.videos}"/>\n` +
        `          <attvalue for="community" value="${n.community}"/>\n` +
        `        </attvalues>\n` +
        `        <viz:position x="${n.x}" y="${n.y}" z="0"/>\n` +
        `      </node>`,
    )
    .join("\n");
  const edgesXml = g.edges
    .map(
      (e, i) =>
        `      <edge id="${i}" source="${xmlEscape(e.source)}" target="${xmlEscape(e.target)}" weight="${e.weight}">\n` +
        `        <attvalues>\n` +
        `          <attvalue for="jaccard" value="${e.jaccard}"/>\n` +
        `        </attvalues>\n` +
        `      </edge>`,
    )
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gexf xmlns="http://gexf.net/1.3" xmlns:viz="http://gexf.net/1.3/viz" version="1.3">\n` +
    `  <meta lastmodifieddate="${g.generatedAt.slice(0, 10)}">\n` +
    `    <creator>datenkrake</creator>\n` +
    `    <description>Channel co-commenter network (shared audience)</description>\n` +
    `  </meta>\n` +
    `  <graph defaultedgetype="undirected" mode="static">\n` +
    `    <attributes class="node">\n` +
    `      <attribute id="handle" title="handle" type="string"/>\n` +
    `      <attribute id="subscribers" title="subscribers" type="long"/>\n` +
    `      <attribute id="commenters" title="commenters" type="long"/>\n` +
    `      <attribute id="comments" title="comments" type="long"/>\n` +
    `      <attribute id="videos" title="videos" type="long"/>\n` +
    `      <attribute id="community" title="community" type="long"/>\n` +
    `    </attributes>\n` +
    `    <attributes class="edge">\n` +
    `      <attribute id="jaccard" title="jaccard" type="float"/>\n` +
    `    </attributes>\n` +
    `    <nodes>\n${nodesXml}\n    </nodes>\n` +
    `    <edges>\n${edgesXml}\n    </edges>\n` +
    `  </graph>\n` +
    `</gexf>\n`
  );
}

/** Gephi's "Import spreadsheet" wants a nodes table with an `Id`/`Label` header. */
export function toNodesCsv(g: NetworkGraph): string {
  const head = "Id,Label,handle,subscribers,commenters,comments,videos,community";
  const rows = g.nodes.map((n) =>
    [n.id, n.title ?? n.handle ?? n.id, n.handle, n.subscribers, n.commenters, n.comments, n.videos, n.community]
      .map(csvCell)
      .join(","),
  );
  return [head, ...rows].join("\n") + "\n";
}

/** Edge list with Source,Target,Weight (+Type,jaccard). Gephi imports this directly. */
export function toEdgesCsv(g: NetworkGraph): string {
  const head = "Source,Target,Type,Weight,jaccard";
  const rows = g.edges.map((e) => [e.source, e.target, "Undirected", e.weight, e.jaccard].map(csvCell).join(","));
  return [head, ...rows].join("\n") + "\n";
}

// ---- commenter network (bipartite commenter↔channel) exports for Gephi ----

/** Bipartite (commenter, channel, comments) edges for the cross-channel commenters
 * in the cached map. Recomputed from the DB on demand — too large to keep in the
 * canvas payload. Uses the same MIN_CHANNELS floor as the worker job. */
async function commenterEdges(
  db: ReturnType<typeof createDb>,
  minChannels: number,
): Promise<Array<{ author: string; channel: string; n: number }>> {
  const rows = await db.execute<{ author: string; channel: string; n: number }>(sql`
    WITH per AS (
      SELECT c.author_channel_id AS author, v.channel_id AS channel, count(*)::int AS n
      FROM comments c JOIN videos v ON v.id = c.video_id
      WHERE c.author_channel_id IS NOT NULL
      GROUP BY 1, 2
    ),
    multi AS (SELECT author FROM per GROUP BY author HAVING count(*) >= ${minChannels})
    SELECT per.author, per.channel, per.n FROM per JOIN multi USING (author)
  `);
  return rows.map((r) => ({ author: r.author, channel: r.channel, n: Number(r.n) }));
}

export async function commenterNodesCsv(g: CommenterGraph): Promise<string> {
  const head = "Id,Label,type,community,channels,comments,x,y";
  const hubRows = g.hubs.map((h) =>
    [h.id, h.title ?? h.id, "channel", h.community, "", "", h.x, h.y].map(csvCell).join(","),
  );
  const nodeRows = g.ids.map((id, i) =>
    [id, g.names[i] || id, "commenter", g.cl[i]!, g.ch[i]!, g.n[i]!, g.xs[i]!, g.ys[i]!].map(csvCell).join(","),
  );
  return [head, ...hubRows, ...nodeRows].join("\n") + "\n";
}

export async function commenterEdgesCsv(db: ReturnType<typeof createDb>, g: CommenterGraph): Promise<string> {
  const edges = await commenterEdges(db, g.minChannels);
  const head = "Source,Target,Type,Weight";
  const rows = edges.map((e) => [e.author, e.channel, "Undirected", e.n].map(csvCell).join(","));
  return [head, ...rows].join("\n") + "\n";
}

export async function commenterGexf(db: ReturnType<typeof createDb>, g: CommenterGraph): Promise<string> {
  const edges = await commenterEdges(db, g.minChannels);
  const hubNodes = g.hubs
    .map(
      (h) =>
        `      <node id="${xmlEscape(h.id)}" label="${xmlEscape(h.title ?? h.id)}">\n` +
        `        <attvalues><attvalue for="type" value="channel"/><attvalue for="community" value="${h.community}"/></attvalues>\n` +
        `        <viz:position x="${h.x}" y="${h.y}" z="0"/>\n` +
        `      </node>`,
    )
    .join("\n");
  const commNodes = g.ids
    .map(
      (id, i) =>
        `      <node id="${xmlEscape(id)}" label="${xmlEscape(g.names[i] || id)}">\n` +
        `        <attvalues><attvalue for="type" value="commenter"/><attvalue for="community" value="${g.cl[i]}"/><attvalue for="channels" value="${g.ch[i]}"/><attvalue for="comments" value="${g.n[i]}"/></attvalues>\n` +
        `        <viz:position x="${g.xs[i]}" y="${g.ys[i]}" z="0"/>\n` +
        `      </node>`,
    )
    .join("\n");
  const edgesXml = edges
    .map((e, i) => `      <edge id="${i}" source="${xmlEscape(e.author)}" target="${xmlEscape(e.channel)}" weight="${e.n}"/>`)
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gexf xmlns="http://gexf.net/1.3" xmlns:viz="http://gexf.net/1.3/viz" version="1.3">\n` +
    `  <meta lastmodifieddate="${g.generatedAt.slice(0, 10)}">\n` +
    `    <creator>datenkrake</creator>\n` +
    `    <description>Commenter↔channel bipartite network (cross-channel commenters, community-coloured)</description>\n` +
    `  </meta>\n` +
    `  <graph defaultedgetype="undirected" mode="static">\n` +
    `    <attributes class="node">\n` +
    `      <attribute id="type" title="type" type="string"/>\n` +
    `      <attribute id="community" title="community" type="long"/>\n` +
    `      <attribute id="channels" title="channels" type="long"/>\n` +
    `      <attribute id="comments" title="comments" type="long"/>\n` +
    `    </attributes>\n` +
    `    <nodes>\n${hubNodes}\n${commNodes}\n    </nodes>\n` +
    `    <edges>\n${edgesXml}\n    </edges>\n` +
    `  </graph>\n` +
    `</gexf>\n`
  );
}

// ---- keyword co-occurrence map exports (real nodes + edges, ready for Gephi) ----

export function keywordNodesCsv(g: KeywordGraph): string {
  const head = "Id,Label,type,cohort,connectivity,documents,x,y";
  const termRows = g.terms.map((t, i) =>
    [`kw:${i}`, t, "keyword", g.cl[i]!, g.size[i]!, g.n[i]!, g.xs[i]!, g.ys[i]!].map(csvCell).join(","),
  );
  return [head, ...termRows].join("\n") + "\n";
}

export function keywordEdgesCsv(g: KeywordGraph): string {
  const head = "Source,Target,Type,Weight";
  const rows = g.es.map((s, i) => [`kw:${s}`, `kw:${g.et[i]!}`, "Undirected", g.ew[i]!].map(csvCell).join(","));
  return [head, ...rows].join("\n") + "\n";
}

export function keywordGexf(g: KeywordGraph): string {
  const termNodes = g.terms
    .map(
      (t, i) =>
        `      <node id="kw:${i}" label="${xmlEscape(t)}">\n` +
        `        <attvalues><attvalue for="type" value="keyword"/><attvalue for="cohort" value="${g.cl[i]}"/><attvalue for="connectivity" value="${g.size[i]}"/><attvalue for="documents" value="${g.n[i]}"/></attvalues>\n` +
        `        <viz:position x="${g.xs[i]}" y="${g.ys[i]}" z="0"/>\n` +
        `      </node>`,
    )
    .join("\n");
  const edgesXml = g.es
    .map((s, i) => `      <edge id="${i}" source="kw:${s}" target="kw:${g.et[i]!}" weight="${g.ew[i]!}"/>`)
    .join("\n");

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gexf xmlns="http://gexf.net/1.3" xmlns:viz="http://gexf.net/1.3/viz" version="1.3">\n` +
    `  <meta lastmodifieddate="${g.generatedAt.slice(0, 10)}">\n` +
    `    <creator>datenkrake</creator>\n` +
    `    <description>Keyword co-occurrence map (words sharing documents are linked; Louvain communities, Barnes-Hut layout)</description>\n` +
    `  </meta>\n` +
    `  <graph defaultedgetype="undirected" mode="static">\n` +
    `    <attributes class="node">\n` +
    `      <attribute id="type" title="type" type="string"/>\n` +
    `      <attribute id="cohort" title="cohort" type="long"/>\n` +
    `      <attribute id="connectivity" title="connectivity" type="double"/>\n` +
    `      <attribute id="documents" title="documents" type="long"/>\n` +
    `    </attributes>\n` +
    `    <nodes>\n${termNodes}\n    </nodes>\n` +
    `    <edges>\n${edgesXml}\n    </edges>\n` +
    `  </graph>\n` +
    `</gexf>\n`
  );
}
