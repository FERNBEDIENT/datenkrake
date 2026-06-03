"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphNode, GraphEdge } from "@/lib/api";

const W = 900;
const H = 620;
const PAD = 50;

type P = { x: number; y: number; vx: number; vy: number };

/** Reusable interactive force graph for small/medium graphs (brand & term maps).
 * Seeds from the server-computed positions, then runs a light live sim so nodes can
 * be dragged. Colour = community, node size = `size`, labels always shown. */
export function GenericForceGraph({
  nodes,
  edges,
  palette,
  layout,
  weightLabel = "Gewicht",
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  palette: string[];
  layout: { width: number; height: number };
  weightLabel?: string;
}) {
  const colorOf = (c: number) => palette[c % palette.length] ?? "#cfb88c";
  const maxWeight = useMemo(() => Math.max(1, ...edges.map((e) => e.weight)), [edges]);
  const maxSize = useMemo(() => Math.max(1, ...nodes.map((n) => n.size)), [nodes]);

  const [minWeight, setMinWeight] = useState(1);
  const shownEdges = useMemo(() => edges.filter((e) => e.weight >= minWeight), [edges, minWeight]);

  const [hover, setHover] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const posRef = useRef<Map<string, P>>(new Map());
  const [, setTick] = useState(0);
  const alphaRef = useRef(0.5);
  const dragRef = useRef<{ id: string } | null>(null);

  useEffect(() => {
    const m = new Map<string, P>();
    const lw = layout.width || 1000;
    const lh = layout.height || 1000;
    nodes.forEach((n) => {
      const x = PAD + (n.x / lw) * (W - 2 * PAD);
      const y = PAD + (n.y / lh) * (H - 2 * PAD);
      m.set(n.id, { x, y, vx: 0, vy: 0 });
    });
    posRef.current = m;
    alphaRef.current = 0.5;
  }, [nodes, layout]);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const pos = posRef.current;
      const alpha = alphaRef.current;
      if (alpha > 0.02 || dragRef.current) {
        for (const p of pos.values()) {
          p.vx *= 0.84;
          p.vy *= 0.84;
        }
        for (let i = 0; i < nodes.length; i++) {
          const a = pos.get(nodes[i]!.id)!;
          for (let j = i + 1; j < nodes.length; j++) {
            const b = pos.get(nodes[j]!.id)!;
            let dx = a.x - b.x;
            let dy = a.y - b.y;
            let d2 = dx * dx + dy * dy;
            if (d2 < 1) d2 = 1;
            const f = (3500 / d2) * alpha;
            const d = Math.sqrt(d2);
            const ux = dx / d;
            const uy = dy / d;
            a.vx += ux * f;
            a.vy += uy * f;
            b.vx -= ux * f;
            b.vy -= uy * f;
          }
        }
        for (const e of shownEdges) {
          const a = pos.get(e.source);
          const b = pos.get(e.target);
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const strength = 0.2 + (e.weight / maxWeight) * 0.8;
          const f = (d - 70) * 0.015 * strength * alpha;
          const ux = dx / d;
          const uy = dy / d;
          a.vx += ux * f;
          a.vy += uy * f;
          b.vx -= ux * f;
          b.vy -= uy * f;
        }
        for (const p of pos.values()) {
          p.vx += (W / 2 - p.x) * 0.008 * alpha;
          p.vy += (H / 2 - p.y) * 0.008 * alpha;
          p.vx = Math.max(-25, Math.min(25, p.vx));
          p.vy = Math.max(-25, Math.min(25, p.vy));
          p.x = Math.max(PAD, Math.min(W - PAD, p.x + p.vx));
          p.y = Math.max(PAD, Math.min(H - PAD, p.y + p.vy));
        }
        alphaRef.current = dragRef.current ? Math.max(alpha, 0.3) : alpha * 0.985;
        setTick((t) => t + 1);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [nodes, shownEdges, maxWeight]);

  function toLocal(cx: number, cy: number) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H };
  }
  function onDown(id: string, e: React.PointerEvent) {
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = { id };
    alphaRef.current = Math.max(alphaRef.current, 0.4);
  }
  function onMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const p = posRef.current.get(drag.id);
    if (!p) return;
    const { x, y } = toLocal(e.clientX, e.clientY);
    p.x = Math.max(PAD, Math.min(W - PAD, x));
    p.y = Math.max(PAD, Math.min(H - PAD, y));
    p.vx = 0;
    p.vy = 0;
  }
  function onUp() {
    dragRef.current = null;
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
      <div className="net-controls">
        <label>
          min. {weightLabel}: <strong>{minWeight}</strong>
        </label>
        <input type="range" min={1} max={maxWeight} value={minWeight} onChange={(e) => setMinWeight(Number(e.target.value))} />
        <span className="dim">{shownEdges.length} / {edges.length} Kanten</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="net-svg"
        role="img"
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
      >
        {shownEdges.map((e, i) => {
          const a = pos.get(e.source);
          const b = pos.get(e.target);
          if (!a || !b) return null;
          const active = !neighbors || (neighbors.has(e.source) && neighbors.has(e.target));
          const op = (0.08 + 0.5 * (e.weight / maxWeight)) * (active ? 1 : 0.12);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#666" strokeOpacity={op} strokeWidth={0.4 + 2.5 * (e.weight / maxWeight)} />;
        })}
        {nodes.map((n) => {
          const p = pos.get(n.id);
          if (!p) return null;
          const r = 3 + 9 * Math.sqrt(n.size / maxSize);
          const dim = neighbors ? !neighbors.has(n.id) : false;
          return (
            <g
              key={n.id}
              style={{ cursor: "grab", opacity: dim ? 0.2 : 1 }}
              onPointerDown={(e) => onDown(n.id, e)}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
            >
              <circle cx={p.x} cy={p.y} r={r} fill={colorOf(n.community)} fillOpacity={0.9} stroke="#0e0e0e" strokeWidth={1} />
              <text x={p.x + r + 3} y={p.y + 3.5} fontSize={11} fill="#d8d8d8" style={{ pointerEvents: "none" }}>
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
