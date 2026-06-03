"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GraphPayload, GraphNode } from "@/lib/api";

type View = { scale: number; tx: number; ty: number };

const ARRANGE: Array<{ key: string; label: string }> = [
  { key: "similarity", label: "Ähnlichkeit (PCA)" },
  { key: "views", label: "Aufrufe" },
  { key: "comments", label: "Kommentare" },
  { key: "brightness", label: "Helligkeit" },
  { key: "colorfulness", label: "Farbigkeit" },
  { key: "faces", label: "Gesichter" },
  { key: "text", label: "Text-Menge" },
  { key: "channel", label: "Kanal-Cluster" },
  { key: "style", label: "Stil-Cluster" },
  { key: "hue", label: "Farbe (Farbton)" },
];
const SHAPE: Array<{ key: string; label: string }> = [
  { key: "spiral", label: "Spirale" },
  { key: "swarm", label: "Schwarm" },
  { key: "grid", label: "Raster" },
];
const METRIC_KEYS = ["views", "comments", "brightness", "colorfulness", "faces", "text"];
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const COLOR: Array<{ key: string; label: string }> = [
  { key: "prominent", label: "Dominante Farbe" },
  { key: "channel", label: "Kanal" },
  { key: "views", label: "Aufrufe" },
  { key: "comments", label: "Kommentare" },
  { key: "faces", label: "Gesichter" },
  { key: "text", label: "Text-Menge" },
];

const metricOf = (n: GraphNode, key: string): number => {
  const m = n.meta ?? {};
  switch (key) {
    case "views": return Number(m.views ?? 0);
    case "comments": return Number(m.comments ?? 0);
    case "brightness": return Number(m.brightness ?? 0);
    case "colorfulness": return Number(m.colorfulness ?? 0);
    case "faces": return Number(m.faces ?? 0);
    case "text": return Number(m.textWords ?? 0);
    default: return 0;
  }
};

function hexRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [128, 128, 128];
  const v = parseInt(m[1]!, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function rgbHex(r: number, g: number, b: number): string {
  const h = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}
function hueOf(hex: string): number {
  const [r, g, b] = hexRgb(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d === 0) return 0;
  let h: number;
  if (mx === r) h = ((g - b) / d) % 6;
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}
function hslHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
function heat(t: number): string {
  const lo = [38, 50, 58], hi = [232, 176, 74];
  return rgbHex(lo[0]! + (hi[0]! - lo[0]!) * t, lo[1]! + (hi[1]! - lo[1]!) * t, lo[2]! + (hi[2]! - lo[2]!) * t);
}

export function ThumbnailMap({ data }: { data: GraphPayload }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<View>({ scale: 1, tx: 0, ty: 0 });
  const [tip, setTip] = useState<{ x: number; y: number; label: string; sub: string; thumb: string | null } | null>(null);
  const [arrange, setArrange] = useState("similarity");
  const [shape, setShape] = useState("spiral");
  const [colorMode, setColorMode] = useState("prominent");
  const [highlight, setHighlight] = useState(""); // channelId or ""

  const nodes = data.nodes;
  const L = data.layout.width || 2000;

  // distinct channels → index + colour
  const channelInfo = useMemo(() => {
    const order: string[] = [];
    const idx = new Map<string, number>();
    for (const n of nodes) {
      const id = String(n.meta?.channelId ?? n.meta?.channel ?? "?");
      if (!idx.has(id)) {
        idx.set(id, order.length);
        order.push(id);
      }
    }
    const colors = order.map((_, i) => hslHex((i / Math.max(1, order.length)) * 360, 0.55, 0.6));
    const names = new Map<string, string>();
    for (const n of nodes) names.set(String(n.meta?.channelId ?? n.meta?.channel ?? "?"), String(n.meta?.channel ?? "?"));
    return { idx, colors, order, names };
  }, [nodes]);

  // positions per arrange mode (world coords in 0..L)
  const pos = useMemo(() => {
    const n = nodes.length;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    const clamp = (x: number) => Math.max(12, Math.min(L - 12, x));

    // pack a set of node indices into a circle (phyllotaxis) centred at (cx,cy)
    const packBlob = (idxs: number[], cx: number, cy: number, radius: number) => {
      const c = radius / Math.sqrt(Math.max(1, idxs.length));
      idxs.forEach((nodeIdx, k) => {
        const r = c * Math.sqrt(k + 0.5);
        const a = k * GOLDEN;
        xs[nodeIdx] = clamp(cx + r * Math.cos(a));
        ys[nodeIdx] = clamp(cy + r * Math.sin(a));
      });
    };
    // lay separated group-blobs out on a meta-grid, sized by member count
    const layoutGroups = (groups: number[][]) => {
      const G = groups.length;
      const cols = Math.ceil(Math.sqrt(G));
      const rows = Math.ceil(G / cols);
      const cw = L / cols;
      const chh = L / rows;
      groups.forEach((idxs, gi) => {
        const gx = (gi % cols + 0.5) * cw;
        const gy = (Math.floor(gi / cols) + 0.5) * chh;
        const cap = Math.min(cw, chh) * 0.46;
        packBlob(idxs, gx, gy, Math.min(cap, 18 + Math.sqrt(idxs.length) * 7));
      });
    };

    if (arrange === "similarity") {
      for (let i = 0; i < n; i++) { xs[i] = nodes[i]!.x; ys[i] = nodes[i]!.y; }
    } else if (arrange === "hue") {
      for (let i = 0; i < n; i++) {
        const h = hueOf(String(nodes[i]!.meta?.color ?? "#808080"));
        const br = Number(nodes[i]!.meta?.brightness ?? 0.5);
        xs[i] = clamp(30 + (h / 360) * (L - 60) + ((i % 9) - 4) * 3);
        ys[i] = clamp(30 + (1 - br) * (L - 60) + ((i % 7) - 3) * 3);
      }
    } else if (arrange === "channel" || arrange === "style") {
      const groupMap = new Map<string, number[]>();
      for (let i = 0; i < n; i++) {
        const key = arrange === "channel" ? String(nodes[i]!.meta?.channelId ?? "?") : String(nodes[i]!.community);
        (groupMap.get(key) ?? groupMap.set(key, []).get(key)!).push(i);
      }
      layoutGroups([...groupMap.values()].sort((a, b) => b.length - a.length));
    } else {
      // scalar metric → shape
      const order = [...nodes.keys()].sort((a, b) => metricOf(nodes[b]!, arrange) - metricOf(nodes[a]!, arrange));
      if (shape === "grid") {
        const cols = Math.ceil(Math.sqrt(n));
        const cell = L / cols;
        order.forEach((nodeIdx, rank) => {
          xs[nodeIdx] = (rank % cols) * cell + cell / 2;
          ys[nodeIdx] = Math.floor(rank / cols) * cell + cell / 2;
        });
      } else if (shape === "spiral") {
        // highest value at the centre, spiralling out
        const c = (L / 2 - 16) / Math.sqrt(n);
        order.forEach((nodeIdx, rank) => {
          const r = c * Math.sqrt(rank);
          const a = rank * GOLDEN;
          xs[nodeIdx] = clamp(L / 2 + r * Math.cos(a));
          ys[nodeIdx] = clamp(L / 2 + r * Math.sin(a));
        });
      } else {
        // beeswarm: x = value (log for big-range), stacked vertically per column
        const useLog = arrange === "views" || arrange === "comments";
        const tv = (i: number) => { const v = metricOf(nodes[i]!, arrange); return useLog ? Math.log10(1 + v) : v; };
        let mn = Infinity, mx = -Infinity;
        for (let i = 0; i < n; i++) { const t = tv(i); if (t < mn) mn = t; if (t > mx) mx = t; }
        const cols = 200;
        const colW = (L - 40) / cols;
        const binCount = new Int32Array(cols);
        const step = 6;
        for (let i = 0; i < n; i++) {
          const f = (tv(i) - mn) / ((mx - mn) || 1);
          const b = Math.min(cols - 1, Math.max(0, Math.floor(f * (cols - 1))));
          const k = binCount[b]!++;
          const dir = k % 2 ? -1 : 1;
          xs[i] = 20 + b * colW + colW / 2;
          ys[i] = clamp(L / 2 + dir * Math.ceil(k / 2) * step);
        }
      }
    }
    return { xs, ys };
  }, [arrange, shape, nodes, L, channelInfo]);

  // colour + batched buckets per colour mode
  const colorData = useMemo(() => {
    const colors = new Array<string>(nodes.length);
    if (colorMode === "prominent") {
      for (let i = 0; i < nodes.length; i++) colors[i] = String(nodes[i]!.meta?.color ?? "#cfb88c");
    } else if (colorMode === "channel") {
      for (let i = 0; i < nodes.length; i++) {
        const ci = channelInfo.idx.get(String(nodes[i]!.meta?.channelId ?? "?")) ?? 0;
        colors[i] = channelInfo.colors[ci] ?? "#cfb88c";
      }
    } else {
      // heat by percentile rank of the metric
      const vals = nodes.map((n, i) => [metricOf(n, colorMode), i] as const).sort((a, b) => a[0] - b[0]);
      const n = vals.length;
      vals.forEach(([, i], rank) => (colors[i] = heat(n > 1 ? rank / (n - 1) : 0.5)));
    }
    const buckets = new Map<string, number[]>();
    for (let i = 0; i < colors.length; i++) {
      const c = colors[i]!;
      (buckets.get(c) ?? buckets.set(c, []).get(c)!).push(i);
    }
    return { colors, buckets };
  }, [colorMode, nodes, channelInfo]);

  const sizeKey = ["views", "comments"].includes(arrange) ? arrange : "views";
  const maxSize = useMemo(() => Math.max(1, ...nodes.map((n) => metricOf(n, sizeKey))), [nodes, sizeKey]);

  function draw() {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = wrap.clientWidth;
    const ch = 660;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.height = ch + "px";
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const v = viewRef.current;
    const { xs, ys } = pos;
    const rOf = (i: number) => 1.4 + 3 * Math.sqrt(metricOf(nodes[i]!, sizeKey) / maxSize);
    const isHi = (i: number) => !highlight || String(nodes[i]!.meta?.channelId ?? "") === highlight;

    if (highlight) {
      // dim everything else, then draw the highlighted channel on top in colour
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#6a6a6a";
      for (let i = 0; i < nodes.length; i++) {
        if (isHi(i)) continue;
        ctx.beginPath();
        ctx.arc(xs[i]! * v.scale + v.tx, ys[i]! * v.scale + v.ty, rOf(i), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.95;
      for (const [col, idxs] of colorData.buckets) {
        ctx.fillStyle = col;
        for (const i of idxs) {
          if (!isHi(i)) continue;
          ctx.beginPath();
          ctx.arc(xs[i]! * v.scale + v.tx, ys[i]! * v.scale + v.ty, rOf(i) + 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    ctx.globalAlpha = 0.82;
    for (const [col, idxs] of colorData.buckets) {
      ctx.fillStyle = col;
      for (const i of idxs) {
        const r = rOf(i);
        ctx.beginPath();
        ctx.arc(xs[i]! * v.scale + v.tx, ys[i]! * v.scale + v.ty, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // refit on data / first mount
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const cw = wrap.clientWidth;
      const scale = (Math.min(cw, 660) / L) * 0.96;
      viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (660 - L * scale) / 2 };
      draw();
    };
    fit();
    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // keep a ref to the latest draw() so native listeners always use current state
  const drawRef = useRef<() => void>(() => {});
  drawRef.current = draw;

  // redraw whenever the layout, colours or highlight change
  useEffect(() => { draw(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pos, colorData, maxSize, highlight]);

  // Native, non-passive wheel listener so zooming doesn't scroll the page (React's
  // synthetic onWheel is passive and can't preventDefault).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const v = viewRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const ns = Math.max(0.05, Math.min(40, v.scale * factor));
      v.tx = mx - ((mx - v.tx) / v.scale) * ns;
      v.ty = my - ((my - v.ty) / v.scale) * ns;
      v.scale = ns;
      drawRef.current();
    };
    canvas.addEventListener("wheel", onWheelNative, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheelNative);
  }, []);

  const drag = useRef<{ x: number; y: number } | null>(null);
  function onDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
    setTip(null);
  }
  function onMove(e: React.PointerEvent) {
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
    const tol = 6 / v.scale;
    let best = -1;
    let bestD = tol * tol;
    const { xs, ys } = pos;
    for (let i = 0; i < nodes.length; i++) {
      const dx = xs[i]! - wx;
      const dy = ys[i]! - wy;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best >= 0) {
      const n = nodes[best]!;
      const m = n.meta ?? {};
      setTip({
        x: mx, y: my, label: n.label,
        sub: `${m.channel ?? ""} · ${Number(m.views ?? 0).toLocaleString("de-DE")} Aufrufe · ${Number(m.comments ?? 0).toLocaleString("de-DE")} Komm.${m.faces ? " · 👤" + m.faces : ""}`,
        thumb: (m.thumb as string | undefined) ?? null,
      });
    } else setTip(null);
  }
  function onUp() { drag.current = null; }
  function reset() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const cw = wrap.clientWidth;
    const scale = (Math.min(cw, 660) / L) * 0.96;
    viewRef.current = { scale, tx: (cw - L * scale) / 2, ty: (660 - L * scale) / 2 };
    draw();
  }

  return (
    <div>
      <div className="net-controls">
        <label>Anordnen:{" "}
          <select value={arrange} onChange={(e) => setArrange(e.target.value)}>
            {ARRANGE.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </label>
        {METRIC_KEYS.includes(arrange) ? (
          <label>Form:{" "}
            <select value={shape} onChange={(e) => setShape(e.target.value)}>
              {SHAPE.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
          </label>
        ) : null}
        <label>Färben:{" "}
          <select value={colorMode} onChange={(e) => setColorMode(e.target.value)}>
            {COLOR.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </label>
        <label>Kanal hervorheben:{" "}
          <select value={highlight} onChange={(e) => setHighlight(e.target.value)}>
            <option value="">— alle —</option>
            {channelInfo.order
              .map((id) => ({ id, name: channelInfo.names.get(id) ?? id }))
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <button className="dl" onClick={reset} type="button">Ansicht zurücksetzen</button>
      </div>

      {colorMode === "channel" ? (
        <div className="legend">
          {channelInfo.order.map((id, i) => (
            <span key={id} className="legend-item">
              <span className="dot" style={{ background: channelInfo.colors[i] }} />
              <span className="dim">{channelInfo.names.get(id)}</span>
            </span>
          ))}
        </div>
      ) : ["views", "comments", "faces", "text"].includes(colorMode) ? (
        <div className="net-controls">
          <span className="dim">wenig</span>
          <span style={{ flex: "0 0 180px", height: 10, background: "linear-gradient(90deg,#26323a,#e8b04a)" }} />
          <span className="dim">viel</span>
        </div>
      ) : null}

      <div className="net-canvas-wrap" ref={wrapRef}>
        <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} />
        {tip ? (
          <div className="net-tip" style={{ left: Math.min(tip.x + 12, 600), top: tip.y + 12 }}>
            <div>{tip.label}</div>
            <div className="dim">{tip.sub}</div>
            {tip.thumb ? <img src={tip.thumb} alt="" style={{ width: 160, height: "auto", marginTop: 4, display: "block" }} /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
