// Small, dependency-free graph helpers: Louvain community detection and a
// deterministic force-directed layout. Used for the channel / commenter network
// maps so the dashboard's clustering matches what Gephi's modularity would find.

export type WeightedEdge = { source: string; target: string; weight: number };

// Muted, dashboard-friendly palette (community 0 = the accent gold). Colours wrap
// if there are more communities than entries. Shipped in the network payload so the
// web renders the exact same colours the worker assigned.
export const COMMUNITY_COLORS = [
  "#cfb88c", // gold (accent)
  "#7fa6b5", // slate blue
  "#b07a86", // dusty rose
  "#8aa67f", // sage
  "#c0905a", // amber
  "#9488ab", // muted violet
  "#b5a36a", // olive
  "#6fae9c", // teal
];

export function communityColor(c: number): string {
  return COMMUNITY_COLORS[((c % COMMUNITY_COLORS.length) + COMMUNITY_COLORS.length) % COMMUNITY_COLORS.length]!;
}

/**
 * Louvain modularity maximisation (one full pass of local moving + aggregation,
 * repeated until no node changes community). Returns a community id per node.
 * Deterministic: nodes are processed in input order. Good enough for the small
 * channel graph (~24 nodes); we don't need the multilevel refinement for that size.
 */
export function louvain(nodeIds: string[], edges: WeightedEdge[]): Map<string, number> {
  // adjacency with summed weights (undirected, self-loops allowed)
  const idx = new Map<string, number>();
  nodeIds.forEach((id, i) => idx.set(id, i));
  const n = nodeIds.length;
  const adj: Array<Map<number, number>> = Array.from({ length: n }, () => new Map());
  let m2 = 0; // sum of all edge weights * 2
  const k = new Array(n).fill(0); // weighted degree
  for (const e of edges) {
    const a = idx.get(e.source);
    const b = idx.get(e.target);
    if (a === undefined || b === undefined || e.weight <= 0) continue;
    adj[a]!.set(b, (adj[a]!.get(b) ?? 0) + e.weight);
    adj[b]!.set(a, (adj[b]!.get(a) ?? 0) + e.weight);
    k[a] += e.weight;
    k[b] += e.weight;
    m2 += 2 * e.weight;
  }
  if (m2 === 0) return new Map(nodeIds.map((id) => [id, 0]));

  const comm = new Array(n).fill(0).map((_, i) => i); // start: each node its own community
  const sigmaTot = k.slice(); // total degree of each community

  let improved = true;
  let guard = 0;
  while (improved && guard++ < 100) {
    improved = false;
    for (let i = 0; i < n; i++) {
      const ci = comm[i]!;
      // remove i from its community
      sigmaTot[ci]! -= k[i]!;
      // sum of weights from i to each neighbouring community
      const wToComm = new Map<number, number>();
      for (const [j, w] of adj[i]!) {
        if (j === i) continue;
        const cj = comm[j]!;
        wToComm.set(cj, (wToComm.get(cj) ?? 0) + w);
      }
      // pick the community maximising modularity gain
      let bestComm = ci;
      let bestGain = 0;
      for (const [c, wic] of wToComm) {
        const gain = wic - (sigmaTot[c]! * k[i]!) / m2;
        if (gain > bestGain) {
          bestGain = gain;
          bestComm = c;
        }
      }
      // staying put must also be considered as the baseline (gain 0)
      const stayGain = (wToComm.get(ci) ?? 0) - (sigmaTot[ci]! * k[i]!) / m2;
      if (stayGain >= bestGain) bestComm = ci;

      sigmaTot[bestComm]! += k[i]!;
      if (bestComm !== ci) {
        comm[i] = bestComm;
        improved = true;
      }
    }
  }

  // Relabel communities to dense 0..C-1, ordered by size (largest = 0).
  const sizes = new Map<number, number>();
  for (const c of comm) sizes.set(c, (sizes.get(c) ?? 0) + 1);
  const order = [...sizes.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const relabel = new Map<number, number>();
  order.forEach((c, i) => relabel.set(c, i));

  const out = new Map<string, number>();
  nodeIds.forEach((id, i) => out.set(id, relabel.get(comm[i]!)!));
  return out;
}

/**
 * Multi-level Louvain (local moving + graph aggregation, repeated). The single-level
 * `louvain` above is fine for the ~24-node channel graph, but on a few-thousand-node
 * keyword graph it leaves hundreds of tiny communities — aggregation merges them into
 * a handful of real topics. Returns a community id per node, relabelled 0..C-1 by size.
 * `resolution` > 1 yields more, smaller communities (splits a giant blob into sub-topics).
 */
export function louvainMultilevel(
  nodeIds: string[],
  edges: WeightedEdge[],
  resolution = 1,
): Map<string, number> {
  const n0 = nodeIds.length;
  if (n0 === 0) return new Map();
  const index = new Map<string, number>();
  nodeIds.forEach((id, i) => index.set(id, i));

  // Level-0 adjacency as neighbour maps (symmetric, self-loops allowed).
  let adj: Array<Map<number, number>> = Array.from({ length: n0 }, () => new Map());
  let twoM = 0;
  for (const e of edges) {
    const a = index.get(e.source);
    const b = index.get(e.target);
    if (a === undefined || b === undefined || e.weight <= 0) continue;
    if (a === b) {
      adj[a]!.set(a, (adj[a]!.get(a) ?? 0) + e.weight);
      twoM += e.weight;
    } else {
      adj[a]!.set(b, (adj[a]!.get(b) ?? 0) + e.weight);
      adj[b]!.set(a, (adj[b]!.get(a) ?? 0) + e.weight);
      twoM += 2 * e.weight;
    }
  }
  if (twoM === 0) return new Map(nodeIds.map((id) => [id, 0]));

  // node -> community mapping accumulated across levels (in original-node space)
  let labelOf = new Array(n0).fill(0).map((_, i) => i);

  for (let level = 0; level < 20; level++) {
    const n = adj.length;
    const k = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (const w of adj[i]!.values()) k[i] += w;
    const comm = new Array(n).fill(0).map((_, i) => i);
    const sigmaTot = k.slice();

    let improved = true;
    let moves = 0;
    let guard = 0;
    while (improved && guard++ < 100) {
      improved = false;
      for (let i = 0; i < n; i++) {
        const ci = comm[i]!;
        sigmaTot[ci]! -= k[i]!;
        const wToComm = new Map<number, number>();
        for (const [j, w] of adj[i]!) {
          if (j === i) continue;
          const cj = comm[j]!;
          wToComm.set(cj, (wToComm.get(cj) ?? 0) + w);
        }
        let bestComm = ci;
        let bestGain = (wToComm.get(ci) ?? 0) - (resolution * sigmaTot[ci]! * k[i]!) / twoM;
        for (const [c, wic] of wToComm) {
          const gain = wic - (resolution * sigmaTot[c]! * k[i]!) / twoM;
          if (gain > bestGain) {
            bestGain = gain;
            bestComm = c;
          }
        }
        sigmaTot[bestComm]! += k[i]!;
        if (bestComm !== ci) {
          comm[i] = bestComm;
          improved = true;
          moves++;
        }
      }
    }

    // Dense-relabel this level's communities.
    const dense = new Map<number, number>();
    for (let i = 0; i < n; i++) if (!dense.has(comm[i]!)) dense.set(comm[i]!, dense.size);
    for (let i = 0; i < n; i++) comm[i] = dense.get(comm[i]!)!;
    const numComm = dense.size;

    // Push this level's assignment down to original nodes.
    for (let i = 0; i < n0; i++) labelOf[i] = comm[labelOf[i]!]!;

    // Converged (no merges, or everything is one community)?
    if (moves === 0 || numComm === n) break;

    // Aggregate: build the community graph for the next level.
    const nextAdj: Array<Map<number, number>> = Array.from({ length: numComm }, () => new Map());
    for (let i = 0; i < n; i++) {
      const ci = comm[i]!;
      for (const [j, w] of adj[i]!) {
        const cj = comm[j]!;
        nextAdj[ci]!.set(cj, (nextAdj[ci]!.get(cj) ?? 0) + w);
      }
    }
    adj = nextAdj;
    if (numComm <= 1) break;
  }

  // Relabel final communities by size, largest = 0.
  const sizes = new Map<number, number>();
  for (const c of labelOf) sizes.set(c, (sizes.get(c) ?? 0) + 1);
  const order = [...sizes.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const relabel = new Map<number, number>();
  order.forEach((c, i) => relabel.set(c, i));
  const out = new Map<string, number>();
  nodeIds.forEach((id, i) => out.set(id, relabel.get(labelOf[i]!)!));
  return out;
}

// Generic graph payload shared by the "small map" features (brand / term / thumbnail
// networks). Nodes carry a precomputed layout position + community so the browser
// only renders. Kept deliberately compact-ish; thumbnail graphs are a few thousand
// nodes so this still serialises fine.
export type GraphNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  community: number;
  size: number;
  meta?: Record<string, string | number | null>;
};
export type GraphEdge = { source: string; target: string; weight: number };
export type GraphPayload = {
  scope: string;
  title: string;
  generatedAt: string;
  layout: { width: number; height: number };
  palette: string[];
  communities: Array<{ id: number; label: string; size: number }>;
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export type Vec2 = { x: number; y: number };

// Mulberry32 — tiny deterministic PRNG so layouts are stable across runs.
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic force-directed layout (Fruchterman-Reingold style) for a small
 * graph. O(n²) per iteration — fine for tens of nodes. Communities of the same id
 * get a mild extra attraction so clusters group visually. Returns positions in a
 * `[0,width] × [0,height]` box.
 */
export function forceLayout(
  nodeIds: string[],
  edges: WeightedEdge[],
  community: Map<string, number>,
  opts: { width: number; height: number; iterations?: number; seed?: number } = { width: 1000, height: 1000 },
): Map<string, Vec2> {
  const { width, height } = opts;
  const iterations = opts.iterations ?? 400;
  const rand = rng(opts.seed ?? 1);
  const n = nodeIds.length;
  const pos = new Map<string, Vec2>();
  nodeIds.forEach((id) => pos.set(id, { x: rand() * width, y: rand() * height }));
  if (n <= 1) return pos;

  const maxW = Math.max(1, ...edges.map((e) => e.weight));
  const cx = width / 2;
  const cy = height / 2;
  const area = width * height;
  const kRepel = Math.sqrt(area / n);

  let temp = width / 8;
  const cool = temp / (iterations + 1);

  for (let it = 0; it < iterations; it++) {
    const disp = new Map<string, Vec2>(nodeIds.map((id) => [id, { x: 0, y: 0 }]));
    // repulsion
    for (let i = 0; i < n; i++) {
      const a = pos.get(nodeIds[i]!)!;
      const da = disp.get(nodeIds[i]!)!;
      for (let j = i + 1; j < n; j++) {
        const b = pos.get(nodeIds[j]!)!;
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let dist = Math.hypot(dx, dy) || 0.01;
        const sameComm = community.get(nodeIds[i]!) === community.get(nodeIds[j]!);
        const rep = ((kRepel * kRepel) / dist) * (sameComm ? 0.5 : 1);
        const ux = dx / dist;
        const uy = dy / dist;
        da.x += ux * rep;
        da.y += uy * rep;
        const db = disp.get(nodeIds[j]!)!;
        db.x -= ux * rep;
        db.y -= uy * rep;
      }
    }
    // attraction along edges
    for (const e of edges) {
      const a = pos.get(e.source);
      const b = pos.get(e.target);
      if (!a || !b) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const attr = ((dist * dist) / kRepel) * (0.3 + (e.weight / maxW) * 1.2);
      const ux = dx / dist;
      const uy = dy / dist;
      const da = disp.get(e.source)!;
      const db = disp.get(e.target)!;
      da.x -= ux * attr;
      da.y -= uy * attr;
      db.x += ux * attr;
      db.y += uy * attr;
    }
    // integrate, limited by temperature, plus gentle gravity to centre
    for (const id of nodeIds) {
      const d = disp.get(id)!;
      const p = pos.get(id)!;
      const len = Math.hypot(d.x, d.y) || 0.01;
      p.x += (d.x / len) * Math.min(len, temp);
      p.y += (d.y / len) * Math.min(len, temp);
      p.x += (cx - p.x) * 0.01;
      p.y += (cy - p.y) * 0.01;
      p.x = Math.max(0, Math.min(width, p.x));
      p.y = Math.max(0, Math.min(height, p.y));
    }
    temp = Math.max(0.5, temp - cool);
  }
  return pos;
}

// ---- Barnes-Hut force layout (for the large keyword co-occurrence graph) ----

interface QuadCell {
  x0: number; y0: number; x1: number; y1: number;
  mass: number; cmx: number; cmy: number; // centre of mass
  body: number; // index of the single contained body, or -1
  children: QuadCell[] | null;
}

function newCell(x0: number, y0: number, x1: number, y1: number): QuadCell {
  return { x0, y0, x1, y1, mass: 0, cmx: 0, cmy: 0, body: -1, children: null };
}

function childIndex(cell: QuadCell, x: number, y: number): number {
  const mx = (cell.x0 + cell.x1) / 2;
  const my = (cell.y0 + cell.y1) / 2;
  return (x >= mx ? 1 : 0) + (y >= my ? 2 : 0); // 0=NW 1=NE 2=SW 3=SE
}

function subdivide(cell: QuadCell): QuadCell[] {
  const mx = (cell.x0 + cell.x1) / 2;
  const my = (cell.y0 + cell.y1) / 2;
  return [
    newCell(cell.x0, cell.y0, mx, my),
    newCell(mx, cell.y0, cell.x1, my),
    newCell(cell.x0, my, mx, cell.y1),
    newCell(mx, my, cell.x1, cell.y1),
  ];
}

function qtInsert(cell: QuadCell, i: number, x: Float64Array, y: Float64Array): void {
  // Stop subdividing once the cell is tiny (coincident points) — just fold the mass in.
  const tiny = cell.x1 - cell.x0 < 1e-3;
  if (cell.body === -1 && cell.children === null) {
    cell.body = i;
    cell.mass = 1;
    cell.cmx = x[i]!;
    cell.cmy = y[i]!;
    return;
  }
  if (cell.children === null && !tiny) {
    cell.children = subdivide(cell);
    const old = cell.body;
    cell.body = -1;
    if (old >= 0) {
      const c = cell.children[childIndex(cell, x[old]!, y[old]!)]!;
      qtInsert(c, old, x, y);
    }
  }
  // accumulate centre of mass (unit mass per body)
  cell.cmx = (cell.cmx * cell.mass + x[i]!) / (cell.mass + 1);
  cell.cmy = (cell.cmy * cell.mass + y[i]!) / (cell.mass + 1);
  cell.mass += 1;
  if (cell.children) qtInsert(cell.children[childIndex(cell, x[i]!, y[i]!)]!, i, x, y);
}

function qtRepel(
  cell: QuadCell,
  i: number,
  x: Float64Array,
  y: Float64Array,
  k2: number,
  theta: number,
  disp: Float64Array,
): void {
  if (cell.mass === 0) return;
  if (cell.body === i && cell.children === null) return;
  let dx = x[i]! - cell.cmx;
  let dy = y[i]! - cell.cmy;
  let d2 = dx * dx + dy * dy;
  if (d2 < 0.01) d2 = 0.01;
  const s = cell.x1 - cell.x0;
  // Far enough, or a leaf → treat the whole cell as one body at its centre of mass.
  if (cell.children === null || (s * s) / d2 < theta * theta) {
    const d = Math.sqrt(d2);
    const f = (k2 * cell.mass) / d2; // FR repulsion, summed over the cell's bodies
    disp[i * 2]! += (dx / d) * f;
    disp[i * 2 + 1]! += (dy / d) * f;
    return;
  }
  for (const c of cell.children) qtRepel(c, i, x, y, k2, theta, disp);
}

/**
 * Barnes-Hut Fruchterman-Reingold layout for large graphs (a few thousand nodes).
 * O(n log n) per iteration via a quadtree, where forceLayout's O(n²) would be too
 * slow. Clustering comes from the edge structure (denser intra-topic links pull a
 * community together), plus cooling and mild gravity. Deterministic given a seed.
 */
export function forceLayoutBH(
  nodeIds: string[],
  edges: WeightedEdge[],
  community: Map<string, number>,
  opts: {
    width: number;
    height: number;
    iterations?: number;
    seed?: number;
    repulsion?: number; // multiplier on k² (higher = more spread)
    kAnchor?: number; // spring back to community macro position (higher = tighter cores)
    gravity?: number; // pull toward centre
    separation?: number; // multiplier: push community centroids apart (higher = distinct lobes)
    interEdge?: number; // 0..1 attraction weight for edges BETWEEN communities (lower = groups separate)
    cohesion?: number; // pull nodes to their community's *current* centroid (keeps groups tight while they move)
    initPos?: Map<string, Vec2>; // seed positions (also the anchor target); skips the macro layout
  } = { width: 2000, height: 2000 },
): Map<string, Vec2> {
  const { width, height } = opts;
  const iterations = opts.iterations ?? 320;
  const rand = rng(opts.seed ?? 1);
  const n = nodeIds.length;
  const out = new Map<string, Vec2>();
  if (n === 0) return out;

  const idx = new Map<string, number>();
  nodeIds.forEach((id, i) => idx.set(id, i));
  const x = new Float64Array(n);
  const y = new Float64Array(n);

  // compact edge arrays
  const es: number[] = [];
  const et: number[] = [];
  const ew: number[] = [];
  let maxW = 1;
  for (const e of edges) {
    const a = idx.get(e.source);
    const b = idx.get(e.target);
    if (a === undefined || b === undefined || a === b || e.weight <= 0) continue;
    es.push(a);
    et.push(b);
    ew.push(e.weight);
    if (e.weight > maxW) maxW = e.weight;
  }

  // Dense community ids 0..C-1.
  const denseComm = new Map<number, number>();
  const commOf = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const c = community.get(nodeIds[i]!) ?? 0;
    if (!denseComm.has(c)) denseComm.set(c, denseComm.size);
    commOf[i] = denseComm.get(c)!;
  }
  const C = denseComm.size;
  const commSize = new Float64Array(C);
  for (let i = 0; i < n; i++) commSize[commOf[i]!]! += 1;

  // ---- Macro layout: lay the *community graph* out organically (communities with many
  // edges between them sit near each other), then seed each node near its community's
  // macro position and anchor it there weakly. This gives the organic Spiegel structure
  // rather than communities forced onto a regular ring/grid, and keeps related topics
  // adjacent instead of one undifferentiated blob.
  const macroX = new Float64Array(n);
  const macroY = new Float64Array(n);
  if (opts.initPos) {
    // Seeded from a precomputed layout (e.g. grouped blobs): use it as both the start
    // and the (weak) anchor target, then let the force pass relax it organically.
    for (let i = 0; i < n; i++) {
      const p = opts.initPos.get(nodeIds[i]!) ?? { x: width / 2, y: height / 2 };
      x[i] = p.x; y[i] = p.y; macroX[i] = p.x; macroY[i] = p.y;
    }
  } else if (C > 1) {
    const superW = new Map<number, number>(); // (a<b) a*C+b -> summed inter-community weight
    for (let e = 0; e < es.length; e++) {
      const ca = commOf[es[e]!]!;
      const cb = commOf[et[e]!]!;
      if (ca === cb) continue;
      const key = ca < cb ? ca * C + cb : cb * C + ca;
      superW.set(key, (superW.get(key) ?? 0) + ew[e]!);
    }
    const superIds = Array.from({ length: C }, (_, c) => String(c));
    const superEdges: WeightedEdge[] = [];
    // sqrt-dampen inter-community weight so the macro layout doesn't clump every
    // community into the centre via the heavily-connected general vocabulary.
    for (const [key, w] of superW) {
      superEdges.push({ source: String(Math.floor(key / C)), target: String(key % C), weight: Math.sqrt(w) });
    }
    const superComm = new Map(superIds.map((id) => [id, Number(id)]));
    const macro = forceLayout(superIds, superEdges, superComm, {
      width,
      height,
      iterations: 400,
      seed: (opts.seed ?? 1) + 99,
    });
    for (let i = 0; i < n; i++) {
      const p = macro.get(String(commOf[i]!)) ?? { x: width / 2, y: height / 2 };
      const r = Math.min(width, height) * 0.04 + Math.sqrt(commSize[commOf[i]!]!) * 6;
      macroX[i] = p.x;
      macroY[i] = p.y;
      x[i] = p.x + (rand() - 0.5) * r;
      y[i] = p.y + (rand() - 0.5) * r;
    }
  } else {
    for (let i = 0; i < n; i++) {
      macroX[i] = width / 2;
      macroY[i] = height / 2;
      x[i] = rand() * width;
      y[i] = rand() * height;
    }
  }

  const area = width * height;
  const k = Math.sqrt(area / n) * 0.55; // ideal edge length (smaller = tighter clusters)
  const k2 = k * k * (opts.repulsion ?? 0.8); // repulsion strength
  const theta = 1.1;
  const cx = width / 2;
  const cy = height / 2;
  const gravity = opts.gravity ?? 0.002;
  // Spring back to the community's macro position: holds the organic macro structure
  // together (no collapse, no rigid grid) and keeps each cluster tight while node
  // repulsion + edges shape its interior.
  const kAnchor = opts.kAnchor ?? 0.18;
  // Optional centroid↔centroid repulsion (1/d): actively pushes community lobes apart so
  // the map reads as many distinct category groups rather than one central mass.
  const kSep = (opts.separation ?? 0) * k2;
  const interEdge = opts.interEdge ?? 1;
  const kCohesion = opts.cohesion ?? 0;
  const cenX = new Float64Array(C);
  const cenY = new Float64Array(C);
  const cnt = new Float64Array(C);
  const sepX = new Float64Array(C);
  const sepY = new Float64Array(C);
  let temp = width * 0.06;
  const cool = temp / (iterations + 1);
  const disp = new Float64Array(n * 2);

  for (let it = 0; it < iterations; it++) {
    disp.fill(0);

    // build the quadtree for this iteration
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      if (x[i]! < minX) minX = x[i]!;
      if (x[i]! > maxX) maxX = x[i]!;
      if (y[i]! < minY) minY = y[i]!;
      if (y[i]! > maxY) maxY = y[i]!;
    }
    const span = Math.max(maxX - minX, maxY - minY, 1) + 1;
    const root = newCell(minX, minY, minX + span, minY + span);
    for (let i = 0; i < n; i++) qtInsert(root, i, x, y);

    // repulsion (Barnes-Hut)
    for (let i = 0; i < n; i++) qtRepel(root, i, x, y, k2, theta, disp);

    // attraction along edges (stronger edges = shorter ideal length)
    for (let e = 0; e < es.length; e++) {
      const a = es[e]!;
      const b = et[e]!;
      const dx = x[a]! - x[b]!;
      const dy = y[a]! - y[b]!;
      const d = Math.hypot(dx, dy) || 0.01;
      const inter = commOf[a] !== commOf[b] ? interEdge : 1;
      const w = (0.4 + (ew[e]! / maxW) * 1.6) * inter;
      const attr = ((d * d) / k) * w;
      const ux = (dx / d) * attr;
      const uy = (dy / d) * attr;
      disp[a * 2]! -= ux;
      disp[a * 2 + 1]! -= uy;
      disp[b * 2]! += ux;
      disp[b * 2 + 1]! += uy;
    }

    // anchor each node weakly to its community's macro position (preserves the organic
    // macro layout — keeps related topics adjacent, unrelated apart — without collapsing
    // to one blob or snapping to a grid)
    for (let i = 0; i < n; i++) {
      disp[i * 2]! += (macroX[i]! - x[i]!) * kAnchor;
      disp[i * 2 + 1]! += (macroY[i]! - y[i]!) * kAnchor;
    }

    // group forces: push community centroids apart (separation) + pull nodes to their
    // community's current centroid (cohesion). Together these form distinct, tight lobes
    // that can drift apart — unlike the fixed macro anchor which pins them in place.
    if ((kSep > 0 || kCohesion > 0) && C > 1) {
      cenX.fill(0); cenY.fill(0); cnt.fill(0);
      for (let i = 0; i < n; i++) { const c = commOf[i]!; cenX[c]! += x[i]!; cenY[c]! += y[i]!; cnt[c]! += 1; }
      for (let c = 0; c < C; c++) if (cnt[c]! > 0) { cenX[c]! /= cnt[c]!; cenY[c]! /= cnt[c]!; }
      sepX.fill(0); sepY.fill(0);
      if (kSep > 0) {
        for (let a = 0; a < C; a++) {
          for (let b = 0; b < C; b++) {
            if (a === b) continue;
            let dx = cenX[a]! - cenX[b]!;
            let dy = cenY[a]! - cenY[b]!;
            let d2 = dx * dx + dy * dy;
            if (d2 < 1) d2 = 1;
            const d = Math.sqrt(d2);
            const f = (kSep * cnt[b]!) / d; // 1/d: keeps pushing even when far
            sepX[a]! += (dx / d) * f;
            sepY[a]! += (dy / d) * f;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const c = commOf[i]!;
        disp[i * 2]! += sepX[c]! + (cenX[c]! - x[i]!) * kCohesion;
        disp[i * 2 + 1]! += sepY[c]! + (cenY[c]! - y[i]!) * kCohesion;
      }
    }

    // integrate with temperature limit + mild gravity to centre
    for (let i = 0; i < n; i++) {
      const ddx = disp[i * 2]! + (cx - x[i]!) * gravity;
      const ddy = disp[i * 2 + 1]! + (cy - y[i]!) * gravity;
      const len = Math.hypot(ddx, ddy) || 0.01;
      x[i] = x[i]! + (ddx / len) * Math.min(len, temp);
      y[i] = y[i]! + (ddy / len) * Math.min(len, temp);
    }
    temp = Math.max(width * 0.002, temp - cool);
  }

  // Rescale to fill the box, but fit the *bulk* (2–98th percentile) rather than the raw
  // extent — otherwise a few weakly-attached outlier clusters ("spokes") blow up the
  // bounding box and compress everything else into the middle. Outliers clamp to the edge.
  const pct = (arr: Float64Array, p: number): number => {
    const s = Float64Array.from(arr).sort();
    return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]!;
  };
  const minX = pct(x, 0.02), maxX = pct(x, 0.98);
  const minY = pct(y, 0.02), maxY = pct(y, 0.98);
  const pad = 0.06;
  const sx = (maxX - minX) > 1 ? (width * (1 - 2 * pad)) / (maxX - minX) : 1;
  const sy = (maxY - minY) > 1 ? (height * (1 - 2 * pad)) / (maxY - minY) : 1;
  const s = Math.min(sx, sy);
  for (let i = 0; i < n; i++) {
    const nx = width * pad + (x[i]! - minX) * s;
    const ny = height * pad + (y[i]! - minY) * s;
    out.set(nodeIds[i]!, { x: Math.max(0, Math.min(width, nx)), y: Math.max(0, Math.min(height, ny)) });
  }
  return out;
}

// Phyllotaxis (sunflower) fill of a square — used to place very large communities
// where an O(n²) force pass would be too slow; the exact arrangement inside a tight
// visual cluster doesn't matter much.
function phyllotaxis(count: number, box: number): Vec2[] {
  const out: Vec2[] = [];
  const c = (box / 2) / Math.sqrt(Math.max(1, count));
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const r = c * Math.sqrt(i + 0.5);
    const a = i * golden;
    out.push({ x: box / 2 + r * Math.cos(a), y: box / 2 + r * Math.sin(a) });
  }
  return out;
}

/**
 * Layout for large graphs: lay each community out on its own (force for small ones,
 * phyllotaxis fill for big ones) into a square block sized by √(node count), then
 * shelf-pack the blocks into the target box. Avoids a global O(n²) pass. Communities
 * are placed largest-first so the map reads left-to-right by cluster size.
 */
export function clusteredLayout(
  nodeIds: string[],
  edges: WeightedEdge[],
  community: Map<string, number>,
  opts: { width: number; height: number; seed?: number } = { width: 2000, height: 2000 },
): Map<string, Vec2> {
  const { width, height } = opts;
  const byComm = new Map<number, string[]>();
  for (const id of nodeIds) {
    const c = community.get(id) ?? 0;
    if (!byComm.has(c)) byComm.set(c, []);
    byComm.get(c)!.push(id);
  }
  const edgesByComm = new Map<number, WeightedEdge[]>();
  for (const e of edges) {
    const cs = community.get(e.source);
    const ct = community.get(e.target);
    if (cs !== undefined && cs === ct) {
      if (!edgesByComm.has(cs)) edgesByComm.set(cs, []);
      edgesByComm.get(cs)!.push(e);
    }
  }

  const comms = [...byComm.entries()].sort((a, b) => b[1].length - a[1].length);
  const gap = Math.max(width, height) * 0.02;

  // block size per community
  const blocks = comms.map(([c, ids]) => {
    const size = Math.max(40, Math.sqrt(ids.length) * 55);
    return { c, ids, size };
  });

  // shelf-pack blocks into rows; row width target ≈ canvas width
  const rowTarget = Math.max(...blocks.map((b) => b.size), Math.sqrt(blocks.reduce((s, b) => s + b.size * b.size, 0)) * 1.3);
  type Placed = { c: number; ids: string[]; size: number; ox: number; oy: number };
  const placed: Placed[] = [];
  let cx = 0;
  let cy = 0;
  let rowH = 0;
  for (const b of blocks) {
    if (cx > 0 && cx + b.size > rowTarget) {
      cx = 0;
      cy += rowH + gap;
      rowH = 0;
    }
    placed.push({ ...b, ox: cx, oy: cy });
    cx += b.size + gap;
    rowH = Math.max(rowH, b.size);
  }
  const totalW = Math.max(rowTarget, 1);
  const totalH = cy + rowH;

  // lay out each community within its block, then translate into the packed grid
  const raw = new Map<string, Vec2>();
  for (const p of placed) {
    if (p.ids.length === 1) {
      raw.set(p.ids[0]!, { x: p.ox + p.size / 2, y: p.oy + p.size / 2 });
      continue;
    }
    if (p.ids.length <= 250) {
      const sub = forceLayout(p.ids, edgesByComm.get(p.c) ?? [], community, {
        width: p.size,
        height: p.size,
        iterations: 250,
        seed: (opts.seed ?? 1) + p.c,
      });
      for (const id of p.ids) {
        const v = sub.get(id)!;
        raw.set(id, { x: p.ox + v.x, y: p.oy + v.y });
      }
    } else {
      const pts = phyllotaxis(p.ids.length, p.size);
      p.ids.forEach((id, i) => raw.set(id, { x: p.ox + pts[i]!.x, y: p.oy + pts[i]!.y }));
    }
  }

  // scale the packed grid to fit the target box
  const sx = width / totalW;
  const sy = height / Math.max(totalH, 1);
  const s = Math.min(sx, sy) * 0.96;
  const offX = (width - totalW * s) / 2;
  const offY = (height - totalH * s) / 2;
  const out = new Map<string, Vec2>();
  for (const [id, v] of raw) out.set(id, { x: offX + v.x * s, y: offY + v.y * s });
  return out;
}
