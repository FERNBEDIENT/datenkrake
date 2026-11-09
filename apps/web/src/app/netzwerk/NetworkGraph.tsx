"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { fmtPct } from "@/lib/fmt";
import type { NetworkNode, NetworkEdge } from "@/lib/api";

const W = 860;
const H = 580;
const CX = W / 2;
const CY = H / 2;
const PAD = 40;

type P = { x: number; y: number; vx: number; vy: number };

const label = (n: NetworkNode) => n.title ?? n.handle ?? n.id;

export function NetworkGraph({
  nodes,
  edges,
  palette,
  nodeHrefBase,
  touch = false,
}: {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  palette: string[];
  // where a tapped channel leads, as a path the id is appended to (the kiosk
  // passes "/kiosk/c/"); without it a tap only highlights the connections
  nodeHrefBase?: string;
  // the kiosk touchscreen: the edge filter is a row of buttons, because a slider
  // jumps to wherever a scrolling finger first lands on it
  touch?: boolean;
}) {
  const colorOf = (community: number) => palette[community % palette.length] ?? "#cfb88c";
  const maxWeight = useMemo(() => Math.max(1, ...edges.map((e) => e.weight)), [edges]);
  const maxCommenters = useMemo(() => Math.max(1, ...nodes.map((n) => n.commenters)), [nodes]);

  // Edge filter: with a near-complete graph, hide the weakest links to declutter.
  // Default keeps roughly the strongest third.
  const sortedWeights = useMemo(() => [...edges].map((e) => e.weight).sort((a, b) => b - a), [edges]);
  // weight threshold that keeps the strongest share of the edges
  const keepShare = (f: number) =>
    f >= 1 ? 1 : (sortedWeights[Math.min(sortedWeights.length - 1, Math.floor(sortedWeights.length * f))] ?? 1);
  const [minWeight, setMinWeight] = useState(() => keepShare(1 / 3));
  const shownEdges = useMemo(() => edges.filter((e) => e.weight >= minWeight), [edges, minWeight]);

  const [hover, setHover] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Positions live in a ref (mutated by the sim); a tick counter triggers re-render.
  const posRef = useRef<Map<string, P>>(new Map());
  const [, setTick] = useState(0);
  const alphaRef = useRef(1);
  // A press on a node drags it once it has moved a few pixels; released before
  // that, it was a tap, which selects the node (there's no hover on a touchscreen).
  const dragRef = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  // (Re)seed positions from the server-computed layout (scaled into the viewBox),
  // then let the live sim settle/let the user drag from there.
  useEffect(() => {
    const m = new Map<string, P>();
    nodes.forEach((n, i) => {
      const sx = PAD + (n.x / 1000) * (W - 2 * PAD);
      const sy = PAD + (n.y / 1000) * (H - 2 * PAD);
      const fallbackA = (i / nodes.length) * Math.PI * 2;
      const x = Number.isFinite(sx) ? sx : CX + 180 * Math.cos(fallbackA);
      const y = Number.isFinite(sy) ? sy : CY + 180 * Math.sin(fallbackA);
      m.set(n.id, { x, y, vx: 0, vy: 0 });
    });
    posRef.current = m;
    alphaRef.current = 0.6;
  }, [nodes]);

  // Restart the simulation whenever the edges used for layout change.
  useEffect(() => {
    alphaRef.current = Math.max(alphaRef.current, 0.8);
  }, [shownEdges]);

  // Force simulation loop. Attraction is weighted by edge strength (relative to the
  // max) so channels that share a lot of audience pull together; repulsion + gravity
  // keep it spread and centered. Velocities/positions are clamped so it can't explode.
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const pos = posRef.current;
      const alpha = alphaRef.current;
      if (alpha > 0.02 || dragRef.current) {
        for (const p of pos.values()) {
          p.vx *= 0.82;
          p.vy *= 0.82;
        }
        // Repulsion (all pairs).
        const arr = nodes;
        for (let i = 0; i < arr.length; i++) {
          const a = pos.get(arr[i]!.id)!;
          for (let j = i + 1; j < arr.length; j++) {
            const b = pos.get(arr[j]!.id)!;
            let dx = a.x - b.x;
            let dy = a.y - b.y;
            let d2 = dx * dx + dy * dy;
            if (d2 < 1) d2 = 1;
            const f = (9000 / d2) * alpha;
            const d = Math.sqrt(d2);
            const ux = dx / d;
            const uy = dy / d;
            a.vx += ux * f;
            a.vy += uy * f;
            b.vx -= ux * f;
            b.vy -= uy * f;
          }
        }
        // Attraction along shown edges.
        for (const e of shownEdges) {
          const a = pos.get(e.source);
          const b = pos.get(e.target);
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const strength = 0.25 + (e.weight / maxWeight) * 0.9;
          const f = (d - 90) * 0.02 * strength * alpha;
          const ux = dx / d;
          const uy = dy / d;
          a.vx += ux * f;
          a.vy += uy * f;
          b.vx -= ux * f;
          b.vy -= uy * f;
        }
        // Gravity to centre + integrate + clamp.
        for (const p of pos.values()) {
          p.vx += (CX - p.x) * 0.01 * alpha;
          p.vy += (CY - p.y) * 0.01 * alpha;
          p.vx = Math.max(-30, Math.min(30, p.vx));
          p.vy = Math.max(-30, Math.min(30, p.vy));
          p.x = Math.max(PAD, Math.min(W - PAD, p.x + p.vx));
          p.y = Math.max(PAD, Math.min(H - PAD, p.y + p.vy));
        }
        const drag = dragRef.current;
        if (drag) {
          // Pinned node holds still; keep the sim warm while dragging.
          alphaRef.current = Math.max(alpha, 0.3);
        } else {
          alphaRef.current = alpha * 0.985;
        }
        setTick((t) => t + 1);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [nodes, shownEdges, maxWeight]);

  function toLocal(clientX: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H };
  }

  function onPointerDown(id: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { id, x: e.clientX, y: e.clientY, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
      drag.moved = true;
      alphaRef.current = Math.max(alphaRef.current, 0.4);
    }
    const p = posRef.current.get(drag.id);
    if (!p) return;
    const { x, y } = toLocal(e.clientX, e.clientY);
    p.x = Math.max(PAD, Math.min(W - PAD, x));
    p.y = Math.max(PAD, Math.min(H - PAD, y));
    p.vx = 0;
    p.vy = 0;
  }
  function onPointerUp() {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && !drag.moved) setHover((h) => (h === drag.id ? null : drag.id));
  }

  const pos = posRef.current;
  const neighbors = useMemo(() => {
    if (!hover) return null;
    const s = new Set<string>([hover]);
    for (const e of shownEdges) {
      if (e.source === hover) s.add(e.target);
      if (e.target === hover) s.add(e.source);
    }
    return s;
  }, [hover, shownEdges]);

  return (
    <div>
      {touch ? (
        <div className="net-controls">
          <span>Stärkste Verbindungen</span>
          <div className="k-seg" role="group" aria-label="Stärkste Verbindungen">
            {[0.1, 1 / 3, 0.5, 1].map((f) => {
              const w = keepShare(f);
              return (
                <button
                  key={f}
                  type="button"
                  className={`k-seg-btn${minWeight === w ? " on" : ""}`}
                  aria-pressed={minWeight === w}
                  onClick={() => setMinWeight(w)}
                >
                  {f >= 1 ? "Alle" : fmtPct(f * 100)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="net-controls">
          <label>
            min. gemeinsame Kommentatoren: <strong>{minWeight}</strong>
          </label>
          <input
            type="range"
            min={1}
            max={maxWeight}
            value={minWeight}
            onChange={(ev) => setMinWeight(Number(ev.target.value))}
          />
          <span className="dim">
            {shownEdges.length} / {edges.length} Kanten
          </span>
        </div>
      )}
      {/* Above the graph (below it, the link fell off the screen when the graph sat
          low), and always there, so the graph doesn't move when a tap fills it. */}
      {nodeHrefBase && (() => {
        const n = hover ? nodes.find((x) => x.id === hover) : null;
        return (
          <div className="k-tap-read">
            {n ? (
              <Link className="k-tap-read-link" href={`${nodeHrefBase}${n.id}`}>
                <span>{label(n)}</span>
                <span className="k-tap-read-go" aria-hidden="true">→</span>
              </Link>
            ) : (
              <span className="k-tap-hint">Ein Kanal antippen zeigt seine Verbindungen.</span>
            )}
          </div>
        );
      })()}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="net-svg"
        role="img"
        aria-label="Kanal-Netzwerk"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
        onClick={(e) => e.target === svgRef.current && setHover(null)}
      >
        {shownEdges.map((e, i) => {
          const a = pos.get(e.source);
          const b = pos.get(e.target);
          if (!a || !b) return null;
          const active = !neighbors || (neighbors.has(e.source) && neighbors.has(e.target));
          const op = (0.06 + 0.5 * (e.weight / maxWeight)) * (active ? 1 : 0.15);
          const w = 0.4 + 3 * (e.weight / maxWeight);
          return (
            <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#cfb88c" strokeOpacity={op} strokeWidth={w} />
          );
        })}
        {nodes.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          const r = 4 + 11 * Math.sqrt(n.commenters / maxCommenters);
          const dim = neighbors ? !neighbors.has(n.id) : false;
          return (
            <g
              key={n.id}
              style={{ cursor: "grab", opacity: dim ? 0.25 : 1 }}
              onPointerDown={(e) => onPointerDown(n.id, e)}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
            >
              {/* invisible, finger-sized hit area around small nodes */}
              <circle cx={p.x} cy={p.y} r={Math.max(r, 19)} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={r} fill={colorOf(n.community)} fillOpacity={0.9} stroke="#0e0e0e" strokeWidth={1} />
              <text x={p.x + r + 3} y={p.y + 3.5} fontSize={11} fill="#d8d8d8">
                {label(n)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
