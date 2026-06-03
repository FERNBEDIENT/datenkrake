"use client";

import { useEffect, useRef, useState } from "react";
import type { CommenterGraph } from "@/lib/api";

type View = { scale: number; tx: number; ty: number };

export function CommenterMap({ data }: { data: CommenterGraph }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, tx: 0, ty: 0 });
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);

  const palette = data.palette;
  const L = data.layout.width || 1000;

  // Bucket node indices by community so we can draw each colour in one pass.
  const buckets = useRef<Map<number, number[]>>(new Map());
  if (buckets.current.size === 0) {
    for (let i = 0; i < data.count; i++) {
      const c = data.cl[i]!;
      let b = buckets.current.get(c);
      if (!b) buckets.current.set(c, (b = []));
      b.push(i);
    }
  }

  const maxN = useRef(1);
  if (maxN.current === 1) maxN.current = Math.max(1, ...data.n);

  function draw() {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = wrap.clientWidth;
    const ch = 640;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.height = ch + "px";
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    const v = viewRef.current;
    const sx = (wx: number) => wx * v.scale + v.tx;
    const sy = (wy: number) => wy * v.scale + v.ty;

    // commenter dots, grouped by community colour
    for (const [c, idxs] of buckets.current) {
      ctx.fillStyle = palette[c % palette.length] ?? "#cfb88c";
      ctx.globalAlpha = 0.7;
      for (const i of idxs) {
        const r = 1 + 2.4 * Math.sqrt(data.n[i]! / maxN.current);
        ctx.beginPath();
        ctx.arc(sx(data.xs[i]!), sy(data.ys[i]!), r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // channel hubs on top, labelled
    for (const h of data.hubs) {
      const x = sx(h.x);
      const y = sy(h.y);
      ctx.fillStyle = palette[h.community % palette.length] ?? "#cfb88c";
      ctx.strokeStyle = "#0e0e0e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f0f0f0";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText(h.title ?? h.id, x + 7, y + 4);
    }
  }

  // Initial fit + redraw on resize.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const cw = wrap.clientWidth;
      const ch = 640;
      const scale = (Math.min(cw, ch) / L) * 0.92;
      viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (ch - L * scale) / 2 };
      draw();
    };
    fit();
    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Pan + zoom.
  const drag = useRef<{ x: number; y: number } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
    setTip(null);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (drag.current) {
      const v = viewRef.current;
      v.tx += e.clientX - drag.current.x;
      v.ty += e.clientY - drag.current.y;
      drag.current = { x: e.clientX, y: e.clientY };
      draw();
      return;
    }
    // hover hit-test in world space
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const v = viewRef.current;
    const wx = (mx - v.tx) / v.scale;
    const wy = (my - v.ty) / v.scale;
    const tol = 5 / v.scale;
    // hubs first
    for (const h of data.hubs) {
      if (Math.abs(h.x - wx) < tol + 2 && Math.abs(h.y - wy) < tol + 2) {
        setTip({ x: mx, y: my, lines: [h.title ?? h.id, `Kanal · Cluster ${h.community + 1}`] });
        return;
      }
    }
    let best = -1;
    let bestD = tol * tol;
    for (let i = 0; i < data.count; i++) {
      const dx = data.xs[i]! - wx;
      const dy = data.ys[i]! - wy;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) {
      setTip({
        x: mx,
        y: my,
        lines: [
          data.names[best] || "(anonym)",
          `${data.ch[best]} Kanäle · ${data.n[best]} Kommentare · Cluster ${data.cl[best]! + 1}`,
        ],
      });
    } else {
      setTip(null);
    }
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onWheel(e: React.WheelEvent) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const v = viewRef.current;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const ns = Math.max(0.05, Math.min(20, v.scale * factor));
    // keep the point under the cursor fixed
    v.tx = mx - ((mx - v.tx) / v.scale) * ns;
    v.ty = my - ((my - v.ty) / v.scale) * ns;
    v.scale = ns;
    draw();
  }

  function resetView() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const cw = wrap.clientWidth;
    const ch = 640;
    const scale = (Math.min(cw, ch) / L) * 0.92;
    viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (ch - L * scale) / 2 };
    draw();
  }

  return (
    <div>
      <div className="net-controls">
        <span className="dim">Ziehen zum Verschieben · Mausrad zum Zoomen · über einen Punkt fahren für Details</span>
        <button className="dl" onClick={resetView} type="button">
          Ansicht zurücksetzen
        </button>
      </div>
      <div className="net-canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          onWheel={onWheel}
        />
        {tip ? (
          <div className="net-tip" style={{ left: tip.x + 12, top: tip.y + 12 }}>
            {tip.lines.map((l, i) => (
              <div key={i} className={i === 0 ? "" : "dim"}>
                {l}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
