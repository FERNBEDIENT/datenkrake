"use client";

import { useEffect, useRef, useState } from "react";
import type { CommenterGraph } from "@/lib/api";
import { localPoint } from "../kioskDisplay";

type View = { scale: number; tx: number; ty: number };

// Canvas height when the stylesheet gives none (.k-map-wrap canvas sets it; the
// upright touchscreen makes the map taller, see "FIND PAGES" in the kiosk CSS).
const CH_DEFAULT = 560;

export function KioskCommenterMap({
  data,
  highlight,
}: {
  data: CommenterGraph;
  highlight: number[];
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, tx: 0, ty: 0 });
  const pulseRef = useRef(0);
  const rafRef = useRef(0);

  const palette = data.palette;
  const L = data.layout.width || 1000;

  // Bucket node indices by community so each colour draws in one pass.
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

  const hiSet = useRef<Set<number>>(new Set());
  hiSet.current = new Set(highlight);

  // The canvas is as tall as the CSS makes it; drawing follows that height.
  const ch = () => canvasRef.current?.clientHeight || CH_DEFAULT;

  function draw() {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = wrap.clientWidth;
    const CH = ch();
    // a tall map is the touchscreen: labels a size up, readable at arm's length
    const big = CH > 700;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(CH * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(CH * dpr);
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, CH);

    const v = viewRef.current;
    const sx = (wx: number) => wx * v.scale + v.tx;
    const sy = (wy: number) => wy * v.scale + v.ty;
    const hasHi = hiSet.current.size > 0;

    // commenter dots, dimmed when a highlight is active to make "you" pop.
    for (const [c, idxs] of buckets.current) {
      ctx.fillStyle = palette[c % palette.length] ?? "#cfb88c";
      ctx.globalAlpha = hasHi ? 0.18 : 0.7;
      for (const i of idxs) {
        if (hasHi && hiSet.current.has(i)) continue;
        const r = 1 + 2.4 * Math.sqrt(data.n[i]! / maxN.current);
        ctx.beginPath();
        ctx.arc(sx(data.xs[i]!), sy(data.ys[i]!), r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // channel hubs, labelled
    for (const h of data.hubs) {
      const x = sx(h.x);
      const y = sy(h.y);
      ctx.fillStyle = palette[h.community % palette.length] ?? "#cfb88c";
      ctx.globalAlpha = hasHi ? 0.5 : 1;
      ctx.strokeStyle = "#0e0e0e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f0f0f0";
      ctx.font = `${big ? 16 : 13}px system-ui, sans-serif`;
      ctx.fillText(h.title ?? h.id, x + 9, y + 4);
    }
    ctx.globalAlpha = 1;

    // highlighted "you" nodes on top, with a pulsing ring + name.
    if (hasHi) {
      const pulse = 6 + 4 * Math.sin(pulseRef.current / 18);
      for (const i of hiSet.current) {
        const x = sx(data.xs[i]!);
        const y = sy(data.ys[i]!);
        ctx.beginPath();
        ctx.arc(x, y, 8 + pulse, 0, Math.PI * 2);
        ctx.strokeStyle = "#cfb88c";
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#cfb88c";
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${big ? 20 : 15}px system-ui, sans-serif`;
        const name = data.names[i] || "(du)";
        ctx.fillText(name, x + 14, y + 5);
      }
    }
  }

  // Fit the whole map into the viewport.
  function fit() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const cw = wrap.clientWidth;
    const CH = ch();
    const scale = (Math.min(cw, CH) / L) * 0.92;
    viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (CH - L * scale) / 2 };
    draw();
  }

  // Zoom to fit the highlighted nodes (the "jump to me" behaviour).
  function focusHighlight() {
    const wrap = wrapRef.current;
    if (!wrap || hiSet.current.size === 0) return fit();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const i of hiSet.current) {
      minX = Math.min(minX, data.xs[i]!);
      minY = Math.min(minY, data.ys[i]!);
      maxX = Math.max(maxX, data.xs[i]!);
      maxY = Math.max(maxY, data.ys[i]!);
    }
    const cw = wrap.clientWidth;
    const CH = ch();
    const spanX = Math.max(120, maxX - minX);
    const spanY = Math.max(120, maxY - minY);
    const scale = Math.min(cw / spanX, CH / spanY) * 0.45;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    viewRef.current = {
      scale: Math.max(0.1, Math.min(6, scale)),
      tx: cw / 2 - cx * Math.max(0.1, Math.min(6, scale)),
      ty: CH / 2 - cy * Math.max(0.1, Math.min(6, scale)),
    };
    draw();
  }

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(() => draw());
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // When the highlight changes, jump to it and run the pulse animation.
  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    focusHighlight();
    if (highlight.length === 0) return;
    const loop = () => {
      pulseRef.current += 1;
      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight]);

  // --- pan / pinch / button zoom ---
  const drag = useRef<{ x: number; y: number } | null>(null);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDist = useRef(0);

  // Pointer position in the canvas' own CSS pixels — differs from screen pixels
  // under the kiosk's UI scale (kioskDisplay.ts).
  function local(e: { clientX: number; clientY: number }) {
    return localPoint(canvasRef.current!, e.clientX, e.clientY);
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) drag.current = p;
    else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      drag.current = null;
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (pinchDist.current > 0) zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, d / pinchDist.current);
      pinchDist.current = d;
      return;
    }
    if (drag.current) {
      const v = viewRef.current;
      v.tx += p.x - drag.current.x;
      v.ty += p.y - drag.current.y;
      drag.current = p;
      draw();
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = 0;
    if (pointers.current.size === 0) drag.current = null;
  }

  function zoomAt(mx: number, my: number, factor: number) {
    const v = viewRef.current;
    const ns = Math.max(0.05, Math.min(20, v.scale * factor));
    v.tx = mx - ((mx - v.tx) / v.scale) * ns;
    v.ty = my - ((my - v.ty) / v.scale) * ns;
    v.scale = ns;
    draw();
  }
  // Wheel zoom needs a non-passive native listener so preventDefault() actually
  // works — React's onWheel is passive, so the page would scroll while zooming.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const p = localPoint(canvas, e.clientX, e.clientY);
      zoomAt(p.x, p.y, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    };
    canvas.addEventListener("wheel", onWheelNative, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheelNative);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function btnZoom(factor: number) {
    const wrap = wrapRef.current;
    if (!wrap) return;
    zoomAt(wrap.clientWidth / 2, ch() / 2, factor);
  }

  return (
    <div className="k-map">
      <div className="k-map-controls">
        <button type="button" onClick={() => btnZoom(1.4)}>＋</button>
        <button type="button" onClick={() => btnZoom(1 / 1.4)}>－</button>
        <button type="button" onClick={fit}>Alles zeigen</button>
        {highlight.length > 0 && (
          <button type="button" className="accent" onClick={focusHighlight}>Zu mir springen</button>
        )}
        <span className="k-map-hint">ziehen zum Verschieben · zwei Finger zum Zoomen</span>
      </div>
      <div className="k-map-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
        />
      </div>
    </div>
  );
}
