"use client";

import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import type { KeywordGraph } from "@/lib/api";
import { localPoint } from "../kioskDisplay";

type View = { scale: number; tx: number; ty: number };

// Canvas height when the stylesheet gives none (.k-map-wrap canvas reads --map-h;
// the upright touchscreen makes the map taller, see "FIND PAGES" in the kiosk CSS).
const CH_DEFAULT = 600;

export function KioskKeywordMap({
  data,
  highlight,
}: {
  data: KeywordGraph;
  highlight: number[];
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, tx: 0, ty: 0 });
  const pulseRef = useRef(0);
  const rafRef = useRef(0);

  const palette = data.palette;
  const L = data.layout.width || 2000;
  const color = (c: number) => palette[((c % palette.length) + palette.length) % palette.length] ?? "#cfb88c";

  const maxSize = useMemo(() => Math.max(1, ...data.size), [data]);
  const maxW = useMemo(() => Math.max(1, ...data.ew), [data]);
  const rOf = (i: number) => 2 + 8 * Math.sqrt(data.size[i]! / maxSize);

  const order = useMemo(
    () => [...Array(data.count).keys()].sort((a, b) => data.size[b]! - data.size[a]!),
    [data],
  );
  const occRef = useRef<Uint8Array>(new Uint8Array(0));

  // adjacency, for highlighting a word's connected neighbours (search + tap)
  const adj = useMemo(() => {
    const a: number[][] = Array.from({ length: data.count }, () => []);
    for (let e = 0; e < data.es.length; e++) {
      a[data.es[e]!]!.push(data.et[e]!);
      a[data.et[e]!]!.push(data.es[e]!);
    }
    return a;
  }, [data]);

  const hiSet = useRef<Set<number>>(new Set());
  hiSet.current = new Set(highlight);
  const clickRef = useRef<number>(-1); // tapped node (-1 = none)

  // The canvas is as tall as the CSS makes it; drawing follows that height.
  const ch = () => canvasRef.current?.clientHeight || CH_DEFAULT;

  // primary = the searched/tapped words; focus = primary + their neighbours.
  function focusSets() {
    const primary = new Set<number>(hiSet.current);
    if (clickRef.current >= 0) primary.add(clickRef.current);
    if (primary.size === 0) return { primary, focus: null as Set<number> | null };
    const focus = new Set<number>(primary);
    for (const p of primary) for (const j of adj[p] ?? []) focus.add(j);
    return { primary, focus };
  }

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
    const { primary, focus } = focusSets();
    const active = focus !== null;

    // edges — when something is focused, only its subgraph stays bright; the rest fades.
    for (let e = 0; e < data.es.length; e++) {
      const a = data.es[e]!;
      const b = data.et[e]!;
      const t = Math.sqrt(data.ew[e]! / maxW);
      const on = !active || (focus!.has(a) && focus!.has(b));
      ctx.strokeStyle = color(data.cl[a]!);
      ctx.globalAlpha = (0.14 + 0.55 * t) * (on ? 1 : 0.04);
      ctx.lineWidth = 0.5 + 2.4 * t;
      ctx.beginPath();
      ctx.moveTo(sx(data.xs[a]!), sy(data.ys[a]!));
      ctx.lineTo(sx(data.xs[b]!), sy(data.ys[b]!));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // nodes — dim everything outside the focus set
    for (let i = 0; i < data.count; i++) {
      if (active && primary.has(i)) continue; // primaries drawn on top below
      ctx.fillStyle = color(data.cl[i]!);
      ctx.globalAlpha = !active ? 0.9 : focus!.has(i) ? 0.92 : 0.1;
      ctx.beginPath();
      ctx.arc(sx(data.xs[i]!), sy(data.ys[i]!), rOf(i), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // labels: progressive non-overlapping when idle; when focused, label the focus set.
    ctx.textBaseline = "middle";
    const cell = 12;
    const gcols = Math.ceil(cw / cell) + 1;
    const grows = Math.ceil(CH / cell) + 1;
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
    const labelList = active ? [...focus!].sort((a, b) => data.size[b]! - data.size[a]!) : order;
    for (const i of labelList) {
      if (active && primary.has(i)) continue; // primary labels drawn with the pulse below
      const X = sx(data.xs[i]!);
      const Y = sy(data.ys[i]!);
      if (X < -20 || X > cw + 20 || Y < -20 || Y > CH + 20) continue;
      const fs = (big ? 14 : 10) + 13 * Math.sqrt(data.size[i]! / maxSize);
      ctx.font = `${fs}px system-ui, sans-serif`;
      const tx = X + rOf(i) + 3;
      const w = ctx.measureText(data.terms[i]!).width;
      if (!place(tx, Y - fs / 2, w, fs)) continue;
      ctx.fillStyle = active ? "#ffffff" : "#e9e4d8";
      ctx.fillText(data.terms[i]!, tx, Y);
    }

    // primary (searched/tapped) word(s): pulsing ring + label on top
    if (active) {
      const pulse = 6 + 4 * Math.sin(pulseRef.current / 18);
      ctx.textBaseline = "middle";
      for (const i of primary) {
        const x = sx(data.xs[i]!);
        const y = sy(data.ys[i]!);
        ctx.beginPath();
        ctx.arc(x, y, 9 + pulse, 0, Math.PI * 2);
        ctx.strokeStyle = "#cfb88c";
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(5, rOf(i)), 0, Math.PI * 2);
        ctx.fillStyle = color(data.cl[i]!);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${big ? 20 : 16}px system-ui, sans-serif`;
        ctx.fillText(data.terms[i]!, x + 12, y);
      }
    }
  }

  function fit() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const cw = wrap.clientWidth;
    const CH = ch();
    const scale = (Math.min(cw, CH) / L) * 0.95;
    viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (CH - L * scale) / 2 };
    draw();
  }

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
    const spanX = Math.max(200, maxX - minX);
    const spanY = Math.max(200, maxY - minY);
    const scale = Math.max(0.1, Math.min(8, Math.min(cw / spanX, CH / spanY) * 0.5));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    viewRef.current = { scale, tx: cw / 2 - cx * scale, ty: CH / 2 - cy * scale };
    draw();
  }

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(() => draw());
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Pulse animation runs whenever something is focused (search match or tapped word).
  function startLoop() {
    if (rafRef.current) return;
    const loop = () => { pulseRef.current += 1; draw(); rafRef.current = requestAnimationFrame(loop); };
    rafRef.current = requestAnimationFrame(loop);
  }
  function stopLoop() {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0; }
  }
  function syncLoop() {
    if (focusSets().primary.size > 0) startLoop();
    else { stopLoop(); draw(); }
  }

  useEffect(() => {
    clickRef.current = -1; // a new search overrides any tapped focus
    focusHighlight();
    syncLoop();
    return () => stopLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight]);

  // Pointer position in the canvas' own CSS pixels — differs from screen pixels
  // under the kiosk's UI scale (kioskDisplay.ts).
  function local(e: { clientX: number; clientY: number }) {
    return localPoint(canvasRef.current!, e.clientX, e.clientY);
  }

  // Tap a node to highlight it + its connections; tap empty space to clear.
  function hitTest(mx: number, my: number): number {
    if (!canvasRef.current) return -1;
    const v = viewRef.current;
    const wx = (mx - v.tx) / v.scale;
    const wy = (my - v.ty) / v.scale;
    // a fingertip is less exact than a mouse pointer
    const tol = (ch() > 700 ? 22 : 10) / v.scale;
    let best = -1, bestD = Infinity;
    for (let i = 0; i < data.count; i++) {
      const dx = data.xs[i]! - wx;
      const dy = data.ys[i]! - wy;
      const d = dx * dx + dy * dy;
      const rr = rOf(i) / v.scale + tol;
      if (d < bestD && d < rr * rr) { bestD = d; best = i; }
    }
    return best;
  }

  // --- pan / pinch / tap ---
  const drag = useRef<{ x: number; y: number } | null>(null);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDist = useRef(0);
  const tap = useRef<{ x: number; y: number } | null>(null); // candidate tap (cleared once it moves/pinches)

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      drag.current = p;
      tap.current = p;
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      drag.current = null;
      tap.current = null; // a pinch is not a tap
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
      if (tap.current && Math.hypot(p.x - tap.current.x, p.y - tap.current.y) > 8) tap.current = null;
      draw();
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = 0;
    if (pointers.current.size === 0) {
      // a tap that didn't pan/pinch → toggle focus on the tapped word (or clear)
      if (tap.current) {
        const hit = hitTest(tap.current.x, tap.current.y);
        clickRef.current = hit >= 0 && hit !== clickRef.current ? hit : -1;
        syncLoop();
      }
      drag.current = null;
      tap.current = null;
    }
  }

  function zoomAt(mx: number, my: number, factor: number) {
    const v = viewRef.current;
    const ns = Math.max(0.05, Math.min(40, v.scale * factor));
    v.tx = mx - ((mx - v.tx) / v.scale) * ns;
    v.ty = my - ((my - v.ty) / v.scale) * ns;
    v.scale = ns;
    draw();
  }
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
          <button type="button" className="accent" onClick={focusHighlight}>Zum Wort springen</button>
        )}
        <span className="k-map-hint">ziehen zum Verschieben · zwei Finger zum Zoomen · auf ein Wort tippen zeigt seine Verbindungen</span>
      </div>
      <div className="k-map-wrap" ref={wrapRef} style={{ "--map-h": `${CH_DEFAULT}px` } as CSSProperties}>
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
