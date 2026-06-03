"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeywordGraph } from "@/lib/api";

type View = { scale: number; tx: number; ty: number };

export function KeywordMap({ data }: { data: KeywordGraph }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, tx: 0, ty: 0 });
  const hoverRef = useRef<number>(-1);
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);

  const palette = data.palette;
  const L = data.layout.width || 2000;
  const color = (c: number) => palette[((c % palette.length) + palette.length) % palette.length] ?? "#cfb88c";

  const cohortLabel = useMemo(() => {
    const m = new Map<number, string>();
    for (const co of data.cohorts) m.set(co.id, co.label);
    return m;
  }, [data]);

  const maxSize = useMemo(() => Math.max(1, ...data.size), [data]);
  const maxW = useMemo(() => Math.max(1, ...data.ew), [data]);
  const rOf = (i: number) => 2 + 8 * Math.sqrt(data.size[i]! / maxSize);

  // node indices sorted by importance (size) — labels are placed biggest-first
  const order = useMemo(
    () => [...Array(data.count).keys()].sort((a, b) => data.size[b]! - data.size[a]!),
    [data],
  );
  const occRef = useRef<Uint8Array>(new Uint8Array(0)); // reused label-collision grid

  // adjacency (for hover neighbour highlight)
  const adj = useMemo(() => {
    const a: number[][] = Array.from({ length: data.count }, () => []);
    for (let e = 0; e < data.es.length; e++) {
      a[data.es[e]!]!.push(data.et[e]!);
      a[data.et[e]!]!.push(data.es[e]!);
    }
    return a;
  }, [data]);

  function draw() {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = wrap.clientWidth;
    const ch = 680;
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

    const hov = hoverRef.current;
    const nbr = hov >= 0 ? new Set<number>([hov, ...adj[hov]!]) : null;

    // edges — translucent, coloured by source community (the "hairball")
    for (let e = 0; e < data.es.length; e++) {
      const a = data.es[e]!;
      const b = data.et[e]!;
      const w = data.ew[e]!;
      const on = !nbr || (nbr.has(a) && nbr.has(b));
      const t = Math.sqrt(w / maxW);
      ctx.strokeStyle = color(data.cl[a]!);
      ctx.globalAlpha = (0.14 + 0.55 * t) * (on ? 1 : 0.04);
      ctx.lineWidth = 0.5 + 2.4 * t;
      ctx.beginPath();
      ctx.moveTo(sx(data.xs[a]!), sy(data.ys[a]!));
      ctx.lineTo(sx(data.xs[b]!), sy(data.ys[b]!));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // nodes
    for (let i = 0; i < data.count; i++) {
      const dim = nbr ? !nbr.has(i) : false;
      ctx.fillStyle = color(data.cl[i]!);
      ctx.globalAlpha = dim ? 0.12 : 0.92;
      ctx.beginPath();
      ctx.arc(sx(data.xs[i]!), sy(data.ys[i]!), rOf(i), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Progressive, non-overlapping labels: walk nodes biggest-first and only draw a label
    // if its box is free on a screen-space occupancy grid. When zoomed out, nodes are
    // cramped so only the top labels fit; zooming in spreads nodes apart, so more labels
    // appear "one after another" without ever overlapping. (Hover: only the neighbourhood.)
    ctx.textBaseline = "middle";
    const cell = 12;
    const gcols = Math.ceil(cw / cell) + 1;
    const grows = Math.ceil(ch / cell) + 1;
    if (occRef.current.length !== gcols * grows) occRef.current = new Uint8Array(gcols * grows);
    const occ = occRef.current;
    occ.fill(0);
    const place = (x0: number, y0: number, w: number, h: number): boolean => {
      const c0 = Math.max(0, (x0 / cell) | 0), c1 = Math.min(gcols - 1, ((x0 + w) / cell) | 0);
      const r0 = Math.max(0, (y0 / cell) | 0), r1 = Math.min(grows - 1, ((y0 + h) / cell) | 0);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (occ[r * gcols + c]) return false;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) occ[r * gcols + c] = 1;
      return true;
    };
    for (const i of order) {
      if (nbr && !nbr.has(i)) continue;
      const X = sx(data.xs[i]!);
      const Y = sy(data.ys[i]!);
      if (X < -20 || X > cw + 20 || Y < -20 || Y > ch + 20) continue;
      const fs = 10 + 13 * Math.sqrt(data.size[i]! / maxSize);
      ctx.font = `${fs}px system-ui, sans-serif`;
      const tx = X + rOf(i) + 3;
      const w = ctx.measureText(data.terms[i]!).width;
      if (!place(tx, Y - fs / 2, w, fs)) continue;
      ctx.fillStyle = nbr ? "#ffffff" : "#e9e4d8";
      ctx.fillText(data.terms[i]!, tx, Y);
    }
  }

  function fitInto(view: View) {
    viewRef.current = view;
    draw();
  }
  function fit() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const cw = wrap.clientWidth;
    const ch = 680;
    const scale = (Math.min(cw, ch) / L) * 0.95;
    fitInto({ scale, tx: (cw - L * scale) / 2, ty: (ch - L * scale) / 2 });
  }

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(() => draw());
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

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
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const v = viewRef.current;
    const wx = (mx - v.tx) / v.scale;
    const wy = (my - v.ty) / v.scale;
    const tol = 8 / v.scale;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < data.count; i++) {
      const dx = data.xs[i]! - wx;
      const dy = data.ys[i]! - wy;
      const d = dx * dx + dy * dy;
      const rr = rOf(i) / v.scale + tol;
      if (d < bestD && d < rr * rr) {
        bestD = d;
        best = i;
      }
    }
    if (best !== hoverRef.current) {
      hoverRef.current = best;
      draw();
    }
    if (best >= 0) {
      setTip({
        x: mx,
        y: my,
        lines: [
          data.terms[best]!,
          `Verbundenheit ${data.size[best]} · ${data.n[best]!.toLocaleString("de-DE")} Dokumente`,
          cohortLabel.get(data.cl[best]!) ?? `Kohorte ${data.cl[best]! + 1}`,
        ],
      });
    } else {
      setTip(null);
    }
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onPointerLeave() {
    drag.current = null;
    if (hoverRef.current !== -1) {
      hoverRef.current = -1;
      draw();
    }
    setTip(null);
  }
  function zoomAt(mx: number, my: number, factor: number) {
    const v = viewRef.current;
    const ns = Math.max(0.05, Math.min(40, v.scale * factor));
    v.tx = mx - ((mx - v.tx) / v.scale) * ns;
    v.ty = my - ((my - v.ty) / v.scale) * ns;
    v.scale = ns;
    draw();
  }
  // Wheel zoom via a non-passive native listener so preventDefault() actually stops the
  // page/dashboard from scrolling while zooming (React's onWheel is passive).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    };
    canvas.addEventListener("wheel", onWheelNative, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheelNative);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="net-controls">
        <span className="dim">
          Ziehen zum Verschieben · Mausrad zum Zoomen · über ein Wort fahren hebt seine Verbindungen hervor
        </span>
        <button className="dl" onClick={fit} type="button">
          Ansicht zurücksetzen
        </button>
      </div>
      <div className="net-canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerLeave}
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
