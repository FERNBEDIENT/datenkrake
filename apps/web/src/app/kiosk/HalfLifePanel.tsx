"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { fmtNum, fmtShort, fmtRate, fmtPct, NBSP } from "@/lib/fmt";
import { channelColor } from "@/components/PublishingPerChannel";
import type { HalfLifeCurve, HalfLifeOk, HalfLifeVideo } from "@/lib/api";
import { useChartScrub, useDismissOutside } from "@/components/ChartTap";
import { zoomOf } from "./kioskDisplay";

// Highlight colours for the "all videos" graph: warm = burns out fast,
// green = evergreen / carried for weeks. Everything else stays a faint backdrop.
const STROHFEUER = "#d98a5b";
const DAUERBRENNER = "#6fae8e";
// Reference line: the average curve across all tracked videos.
const AVERAGE = "#e3e7ea";

// "Halbwertszeit" panel: per-channel view-decay fingerprints derived from the
// 5-minute view-counter snapshots. Pure server-rendered SVG like the rest of
// the kiosk charts.

// Half-life durations as a human-readable German string.
function fmtHl(h: number): string {
  if (h < 1) return `${Math.round(h * 60)}${NBSP}Min.`;
  if (h < 48) return `${fmtRate(h)}${NBSP}Std.`;
  return `${fmtRate(h / 24)}${NBSP}Tage`;
}

const pct = (f: number) => fmtPct(f * 100);

type XY = [number, number];
const toPoints = (pts: XY[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// Touch: which line did the finger mean? Ten to fifteen lines cross each other
// and none is wider than two pixels, so a tap picks the line nearest to it (in
// viewBox units), not the one that happens to lie on top. A tap further than
// `reach` from every line picks nothing, which is how a selection is dropped.
function nearestLine(lines: Array<{ id: string; pts: XY[] }>, x: number, y: number, reach: number): string | null {
  let best: string | null = null;
  let bd = reach * reach;
  for (const l of lines) {
    for (let i = 0; i < l.pts.length - 1; i++) {
      const [ax, ay] = l.pts[i]!;
      const [bx, by] = l.pts[i + 1]!;
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy;
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len));
      const d = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2;
      if (d < bd) {
        bd = d;
        best = l.id;
      }
    }
  }
  return best;
}

// Tap and sideways-drag handlers for a line chart's <svg>: the pointer position
// in viewBox units goes to nearestLine. Mouse is left to HoverLine.
function useLinePick(
  W: number,
  H: number,
  lines: Array<{ id: string; pts: XY[] }>,
  setHover: (id: string | null) => void,
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const handlers = useChartScrub(
    (p) => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r || !r.width || !r.height) return;
      setHover(nearestLine(lines, ((p.clientX - r.left) / r.width) * W, ((p.clientY - r.top) / r.height) * H, 34));
    },
    () => setHover(null),
    false,
  );
  return { svgRef, handlers };
}

// A single decay line that highlights itself on hover. A fat transparent twin
// underneath makes the thin visible line easy to grab with the mouse (touch goes
// through useLinePick). When some other line is active (`dimmed`) this one fades
// back so the active one stands out.
function HoverLine({
  points,
  color,
  width,
  baseOpacity,
  dash,
  active,
  dimmed,
  title,
  onHover,
}: {
  points: XY[];
  color: string;
  width: number;
  baseOpacity: number;
  dash?: string;
  active: boolean;
  dimmed: boolean;
  title: string;
  onHover: (on: boolean) => void;
}) {
  if (points.length === 0) return null;
  const d = toPoints(points);
  return (
    <g
      style={{ cursor: "pointer" }}
      // mouse only: a tap "enters" too and would never leave again
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover(false)}
      onPointerDown={(e) => e.pointerType === "mouse" && onHover(true)}
    >
      <polyline points={d} fill="none" stroke="transparent" strokeWidth={11} strokeLinejoin="round" />
      <polyline
        points={d}
        fill="none"
        stroke={color}
        strokeWidth={active ? width + 1.4 : width}
        strokeOpacity={active ? 1 : dimmed ? 0.12 : baseOpacity}
        strokeDasharray={dash}
        strokeLinejoin="round"
      />
      <title>{title}</title>
    </g>
  );
}

const AVG_ID = "__avg__";

/** One graph for every tracked video: its share of the 28-day views (y) over age
 *  (x, log scale) through the first two weeks. Every video is a faint line; the
 *  Strohfeuer (fastest half-life) and Dauerbrenner (slowest) bundles are lifted
 *  out in colour. Where a line crosses the dashed 50% mark sits its half-life —
 *  so the orange lines cross near the left edge, the green ones far to the right. */
function AllVideosChart({
  curves,
  checkpointsH,
  average,
}: {
  curves: HalfLifeCurve[];
  checkpointsH: number[];
  average: (number | null)[];
}) {
  const W = 760;
  const H = 360;
  const left = 40;
  const right = 14;
  const top = 12;
  const bottom = 28;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const [scale, setScale] = useState<"lin" | "log">("lin");
  const [topN, setTopN] = useState<number>(5);

  const lastH = checkpointsH[checkpointsH.length - 1] ?? 336;
  const xMaxLog = Math.log10(Math.max(2, lastH));
  const xOf =
    scale === "log"
      ? (h: number) => left + (Math.log10(Math.max(1, h)) / xMaxLog) * plotW
      : (h: number) => left + (Math.min(Math.max(0, h), lastH) / lastH) * plotW;
  const yOf = (f: number) => top + (1 - Math.min(1, f)) * plotH;

  const xTicks: Array<{ h: number; label: string }> =
    scale === "log"
      ? [
          { h: 1, label: "1\u00a0Std." },
          { h: 3, label: "3" },
          { h: 6, label: "6" },
          { h: 12, label: "12" },
          { h: 24, label: "1\u00a0Tag" },
          { h: 48, label: "2" },
          { h: 96, label: "4" },
          { h: 168, label: "7" },
          { h: 240, label: "10" },
          { h: 336, label: "14\u00a0Tage" },
        ]
      : [
          { h: 0, label: "0" },
          { h: 24, label: "1\u00a0Tag" },
          { h: 48, label: "2" },
          { h: 96, label: "4" },
          { h: 168, label: "7" },
          { h: 240, label: "10" },
          { h: 336, label: "14\u00a0Tage" },
        ];

  const pointsOf = (c: HalfLifeCurve): XY[] =>
    c.curve
      .map((v, k) => ({ h: checkpointsH[k], v }))
      .filter((p): p is { h: number; v: number } => p.h != null && p.v != null)
      .map((p) => [xOf(p.h), yOf(p.v)]);

  // The N most extreme of each tagged bundle: fastest (smallest half-life) and
  // slowest (largest), driven by the Top-1/3/5 buttons.
  const fast = curves
    .filter((c) => c.kind === "fast")
    .sort((a, b) => a.halfLifeH - b.halfLifeH)
    .slice(0, topN);
  const slow = curves
    .filter((c) => c.kind === "slow")
    .sort((a, b) => b.halfLifeH - a.halfLifeH)
    .slice(0, topN);

  const avgPts: XY[] = average
    .map((v, k) => ({ h: checkpointsH[k], v }))
    .filter((p): p is { h: number; v: number } => p.h != null && p.v != null)
    .map((p) => [xOf(p.h), yOf(p.v)]);

  const [hover, setHover] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const { svgRef, handlers } = useLinePick(
    W,
    H,
    [...slow, ...fast].map((c) => ({ id: c.videoId, pts: pointsOf(c) })).concat({ id: AVG_ID, pts: avgPts }),
    setHover,
  );
  useDismissOutside(chartRef, hover !== null, () => setHover(null));
  // pointer position in the kiosk's (possibly scaled) CSS pixels + that scale
  const [pos, setPos] = useState<{ x: number; y: number; zoom: number } | null>(null);
  const hovered = hover && hover !== AVG_ID ? curves.find((c) => c.videoId === hover) ?? null : null;
  const line = (c: HalfLifeCurve, color: string) => (
    <HoverLine
      key={c.videoId}
      points={pointsOf(c)}
      color={color}
      width={1.8}
      baseOpacity={0.9}
      active={hover === c.videoId}
      dimmed={hover != null && hover !== c.videoId}
      title={`${c.title ?? c.videoId} · ${c.channelTitle ?? "–"} · Halbwertszeit ${fmtHl(c.halfLifeH)}`}
      onHover={(on) => setHover(on ? c.videoId : null)}
    />
  );

  return (
    <>
      <div className="k-sortbar k-hl-sortbar">
        <span className="k-sortbar-label">Achse</span>
        <button type="button" className={`k-sortbtn ${scale === "lin" ? "active" : ""}`} onClick={() => setScale("lin")}>
          linear
        </button>
        <button type="button" className={`k-sortbtn ${scale === "log" ? "active" : ""}`} onClick={() => setScale("log")}>
          logarithmisch
        </button>
        <span className="k-sortbar-label" style={{ marginLeft: 12 }}>
          je Gruppe
        </span>
        {[1, 3, 5].map((n) => (
          <button key={n} type="button" className={`k-sortbtn ${topN === n ? "active" : ""}`} onClick={() => setTopN(n)}>
            Top {n}
          </button>
        ))}
      </div>
      <div className="k-hl-chart" ref={chartRef}>
      <svg
        ref={svgRef}
        className="k-hl-svg"
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", maxWidth: 980, height: "auto", display: "block" }}
        {...handlers}
        onPointerMove={(e) => {
          handlers.onPointerMove(e);
          // the thumbnail beside the cursor is for the mouse; a finger would cover it
          if (e.pointerType !== "mouse") return;
          const zoom = zoomOf(e.currentTarget);
          setPos({ x: e.clientX / zoom, y: e.clientY / zoom, zoom });
        }}
        onPointerLeave={() => setPos(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={left}
              y1={yOf(f)}
              x2={W - right}
              y2={yOf(f)}
              stroke={f === 0.5 ? "var(--accent)" : "var(--line)"}
              strokeWidth={f === 0.5 ? 1 : 0.5}
              strokeDasharray={f === 0.5 ? "5 4" : undefined}
              strokeOpacity={f === 0.5 ? 0.8 : 1}
            />
            <text x={left - 6} y={yOf(f) + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">
              {fmtPct(f * 100, { digits: 0 })}
            </text>
          </g>
        ))}
        <text x={W - right} y={yOf(0.5) - 5} fontSize="9" fill="var(--accent)" textAnchor="end">
          50&#8239;% — Halbwertszeit
        </text>
        {xTicks.map((t) => (
          <g key={t.h}>
            <line x1={xOf(t.h)} y1={top} x2={xOf(t.h)} y2={H - bottom} stroke="var(--line)" strokeWidth={0.5} />
            <text x={xOf(t.h)} y={H - bottom + 14} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">
              {t.label}
            </text>
          </g>
        ))}
        {/* Dauerbrenner — drawn under the Strohfeuer so the steep lines stay readable */}
        {slow.map((c) => line(c, DAUERBRENNER))}
        {fast.map((c) => line(c, STROHFEUER))}
        {/* average across all videos — drawn on top as the reference line */}
        <HoverLine
          points={avgPts}
          color={AVERAGE}
          width={2.6}
          baseOpacity={0.95}
          dash="6 4"
          active={hover === AVG_ID}
          dimmed={hover != null && hover !== AVG_ID}
          title="Durchschnitt aller Videos"
          onHover={(on) => setHover(on ? AVG_ID : null)}
        />
      </svg>
      <HoverInfo>
        {hovered ? (
          <Link href={`/kiosk/v/${hovered.videoId}`} className="k-hl-hover">
            {/* touch: the thumbnail sits in the readout (CSS shows it there) instead of beside the cursor */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="k-hl-thumb" src={`https://i.ytimg.com/vi/${hovered.videoId}/mqdefault.jpg`} alt="" />
            <span className="k-hl-hover-t">
              <span style={{ color: hovered.kind === "fast" ? STROHFEUER : DAUERBRENNER }}>●</span>{" "}
              {hovered.title ?? hovered.videoId}
              <span style={{ color: "var(--fg-dim)" }}>
                {" "}· {hovered.channelTitle ?? "–"} · Halbwertszeit {fmtHl(hovered.halfLifeH)} ·{" "}
                {fmtShort(hovered.refViews)} Aufrufe
              </span>
            </span>
          </Link>
        ) : hover === AVG_ID ? (
          <span>
            <span style={{ color: AVERAGE }}>●</span> Durchschnitt aller Videos
          </span>
        ) : null}
      </HoverInfo>
      </div>
      {hovered && pos ? <FloatingThumb videoId={hovered.videoId} x={pos.x} y={pos.y} zoom={pos.zoom} /> : null}
    </>
  );
}

// Fixed-height readout under a chart so hovering a line shows its details without
// shifting the layout. Shows a hint while nothing is hovered.
function HoverInfo({ children }: { children: ReactNode }) {
  return (
    <div className="k-hl-hoverbar">
      {children ?? <span className="k-hl-hint" style={{ color: "var(--fg-dim)" }}>Linie überfahren oder antippen für Details</span>}
    </div>
  );
}

// Video thumbnail that floats next to the cursor while a line is hovered. Built
// straight from the video id (YouTube's mqdefault is a clean 16:9 frame); flips
// to the other side of the cursor near the viewport edges so it stays on screen.
// x/y are in the kiosk's scaled CSS pixels, which is what position: fixed uses
// inside the zoomed .kiosk; the viewport is divided down to match.
function FloatingThumb({ videoId, x, y, zoom }: { videoId: string; x: number; y: number; zoom: number }) {
  const w = 240;
  const h = 135;
  const pad = 18;
  const vw = (typeof window === "undefined" ? 1920 : window.innerWidth) / zoom;
  const vh = (typeof window === "undefined" ? 1080 : window.innerHeight) / zoom;
  const left = x + pad + w > vw ? x - pad - w : x + pad;
  const top = y + pad + h > vh ? y - pad - h : y + pad;
  return (
    <div
      style={{
        position: "fixed",
        left,
        top,
        width: w,
        pointerEvents: "none",
        zIndex: 60,
        border: "1px solid var(--line)",
        borderRadius: 4,
        overflow: "hidden",
        background: "var(--bg-alt)",
        boxShadow: "0 6px 20px rgba(0,0,0,0.55)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
        alt=""
        width={w}
        height={h}
        style={{ display: "block", width: "100%", height: "auto" }}
      />
    </div>
  );
}

function AllVideosLegend() {
  const items: Array<{ color: string; label: string }> = [
    { color: STROHFEUER, label: "Strohfeuer — am schnellsten verglüht" },
    { color: DAUERBRENNER, label: "Dauerbrenner — am längsten getragen" },
    { color: AVERAGE, label: "Durchschnitt aller Videos" },
  ];
  return (
    <div className="k-hl-legend">
      {items.map((s, i) => (
        <span key={i} className="k-hl-leg">
          <span className="k-hl-leg-line" style={{ background: s.color }} />
          <span>{s.label}</span>
        </span>
      ))}
    </div>
  );
}

type Series = { id: string; label: string; color: string; halfLifeH: number };

/** Normalised decay curves, one line per channel: share of the 28-day views (y)
 *  over video age (x, log scale so the launch hours stay readable). */
function DecayChart({
  channels,
  checkpointsH,
  average,
  legend,
  averageHl,
}: {
  channels: HalfLifeOk["channels"];
  checkpointsH: number[];
  average: (number | null)[];
  legend: Series[];
  averageHl: number;
}) {
  const W = 760;
  const H = 340;
  const left = 40;
  const right = 14;
  const top = 12;
  const bottom = 28;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const xMaxLog = Math.log10(Math.max(2, checkpointsH[checkpointsH.length - 1] ?? 672));
  const xOf = (h: number) => left + (Math.log10(Math.max(1, h)) / xMaxLog) * plotW;
  const yOf = (f: number) => top + (1 - Math.min(1, f)) * plotH;

  const xTicks: Array<{ h: number; label: string }> = [
    { h: 1, label: "1\u00a0Std." },
    { h: 3, label: "3" },
    { h: 6, label: "6" },
    { h: 12, label: "12" },
    { h: 24, label: "1\u00a0Tag" },
    { h: 48, label: "2" },
    { h: 96, label: "4" },
    { h: 168, label: "7" },
    { h: 336, label: "14" },
    { h: 672, label: "28\u00a0Tage" },
  ];

  const ptsOf = (curve: (number | null)[]): XY[] =>
    checkpointsH
      .map((h, k) => ({ h, v: curve[k] }))
      .filter((p): p is { h: number; v: number } => p.v != null)
      .map((p) => [xOf(p.h), yOf(p.v)]);

  const [hover, setHover] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const { svgRef, handlers } = useLinePick(
    W,
    H,
    channels.map((c) => ({ id: c.channelId, pts: ptsOf(c.curve) })).concat({ id: AVG_ID, pts: ptsOf(average) }),
    setHover,
  );
  useDismissOutside(chartRef, hover !== null, () => setHover(null));
  const hovered = hover && hover !== AVG_ID ? channels.find((c) => c.channelId === hover) ?? null : null;
  const hoveredColor = hovered ? channelColor(channels.indexOf(hovered), channels.length) : AVERAGE;

  return (
    <div className="k-hl-chart" ref={chartRef}>
      <svg
        ref={svgRef}
        className="k-hl-svg"
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", maxWidth: 980, height: "auto", display: "block" }}
        {...handlers}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line
              x1={left}
              y1={yOf(f)}
              x2={W - right}
              y2={yOf(f)}
              stroke={f === 0.5 ? "var(--accent)" : "var(--line)"}
              strokeWidth={f === 0.5 ? 1 : 0.5}
              strokeDasharray={f === 0.5 ? "5 4" : undefined}
              strokeOpacity={f === 0.5 ? 0.8 : 1}
            />
            <text x={left - 6} y={yOf(f) + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">
              {fmtPct(f * 100, { digits: 0 })}
            </text>
          </g>
        ))}
        <text x={W - right} y={yOf(0.5) - 5} fontSize="9" fill="var(--accent)" textAnchor="end">
          50&#8239;% — Halbwertszeit
        </text>
        {xTicks.map((t) => (
          <g key={t.h}>
            <line x1={xOf(t.h)} y1={top} x2={xOf(t.h)} y2={H - bottom} stroke="var(--line)" strokeWidth={0.5} />
            <text x={xOf(t.h)} y={H - bottom + 14} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">
              {t.label}
            </text>
          </g>
        ))}
        {channels.map((c, i) => (
          <HoverLine
            key={c.channelId}
            points={ptsOf(c.curve)}
            color={channelColor(i, channels.length)}
            width={1.5}
            baseOpacity={0.85}
            active={hover === c.channelId}
            dimmed={hover != null && hover !== c.channelId}
            title={`${c.title ?? c.channelId} · Halbwertszeit ${fmtHl(c.medianHalfLifeH)} · ${fmtNum(c.n)} Videos`}
            onHover={(on) => setHover(on ? c.channelId : null)}
          />
        ))}
        <HoverLine
          points={ptsOf(average)}
          color={AVERAGE}
          width={2.6}
          baseOpacity={0.95}
          dash="6 4"
          active={hover === AVG_ID}
          dimmed={hover != null && hover !== AVG_ID}
          title="Durchschnitt aller Videos"
          onHover={(on) => setHover(on ? AVG_ID : null)}
        />
      </svg>
      <HoverInfo>
        {hovered ? (
          <Link href={`/kiosk/c/${hovered.channelId}`} className="k-hl-hover">
            <span className="k-hl-hover-t">
              <span style={{ color: hoveredColor }}>●</span> {hovered.title ?? hovered.channelId}
              <span style={{ color: "var(--fg-dim)" }}>
                {" "}· Halbwertszeit {fmtHl(hovered.medianHalfLifeH)} · {fmtNum(hovered.n)} Videos
              </span>
            </span>
          </Link>
        ) : hover === AVG_ID ? (
          <span>
            <span style={{ color: AVERAGE }}>●</span> Durchschnitt aller Videos
          </span>
        ) : null}
      </HoverInfo>
      <ChartLegend series={legend} average={averageHl} active={hover} onPick={setHover} />
    </div>
  );
}

// The legend doubles as the line picker: fifteen thin lines are hard to tell
// apart and harder to hit, a name is neither. Tapping an entry highlights its
// line and fills the readout; tapping it again lets go.
function ChartLegend({
  series,
  average,
  active,
  onPick,
}: {
  series: Series[];
  average: number;
  active: string | null;
  onPick: (id: string | null) => void;
}) {
  const item = (id: string, color: string, label: string, hl: number) => (
    <button
      key={id}
      type="button"
      className={`k-hl-leg k-hl-leg-btn${active === id ? " active" : ""}`}
      aria-pressed={active === id}
      onClick={() => onPick(active === id ? null : id)}
    >
      <span className="k-hl-leg-line" style={{ background: color }} />
      <span>{label}</span>
      <span style={{ color: "var(--fg-dim)" }}>{fmtHl(hl)}</span>
    </button>
  );
  return (
    <div className="k-hl-legend">
      {item(AVG_ID, AVERAGE, "Durchschnitt aller Videos", average)}
      {series.map((s) => item(s.id, s.color, s.label, s.halfLifeH))}
    </div>
  );
}

function VideoList({ videos }: { videos: HalfLifeVideo[] }) {
  if (videos.length === 0) return <p className="k-empty">noch keine Daten</p>;
  return (
    <div className="k-titlelist">
      {videos.map((v) => (
        <Link className="k-titlerow" key={v.videoId} href={`/kiosk/v/${v.videoId}`}>
          <span className="k-titlerow-t">{v.title ?? v.videoId}</span>
          <span className="k-titlerow-m">
            {v.channelTitle ?? "–"} · {fmtHl(v.halfLifeH)} · {fmtShort(v.refViews)} Aufrufe
          </span>
        </Link>
      ))}
    </div>
  );
}

export function HalfLifePanel({ data }: { data: HalfLifeOk }) {
  const channels = data.channels;
  const maxHl = Math.max(1, ...channels.map((c) => c.medianHalfLifeH));
  const fastestChannel = channels[0] ?? null;
  const legend: Series[] = channels.map((c, i) => ({
    id: c.channelId,
    label: c.title ?? c.channelId,
    color: channelColor(i, channels.length),
    halfLifeH: c.medianHalfLifeH,
  }));

  return (
    <>
      <div className="k-hero">
        <h1>Die Halbwertszeit eines Videos</h1>
        <p>
          Wie schnell verglüht ein Video? Aus den 5-Minuten-Messungen der Aufrufzähler lässt sich für jedes
          von Geburt an verfolgte Video die komplette Startkurve rekonstruieren. Die Halbwertszeit ist der
          Moment, in dem die Hälfte aller Aufrufe der ersten {data.params.refDays} Tage erreicht ist — jeder
          Kanal hat dabei seine eigene, erstaunlich stabile Signatur.
        </p>
      </div>

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtHl(data.overall.medianHalfLifeH)}</div>
          <div className="l">Halbwertszeit (Median)</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(data.n)}</div>
          <div className="l">Videos ab Geburt verfolgt</div>
        </div>
        <div className="k-tile">
          <div className="v">{pct(data.overall.medianDay1Share)}</div>
          <div className="l">der Aufrufe am ersten Tag</div>
        </div>
        <div className="k-tile">
          <div className="v">{pct(data.overall.medianWeek1Share)}</div>
          <div className="l">nach einer Woche</div>
        </div>
        {fastestChannel && (
          <div className="k-tile">
            <div className="v">{fmtHl(fastestChannel.medianHalfLifeH)}</div>
            <div className="l">schnellster Kanal: {fastestChannel.title ?? fastestChannel.channelId}</div>
          </div>
        )}
      </div>

      {data.curves.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Strohfeuer und Dauerbrenner in den ersten zwei Wochen</span></div>
          <p className="k-card-note">
            Jede Linie ist ein einzelnes Video: Anteil seiner {data.params.refDays}-Tage-Aufrufe (y) über das
            Alter (x), normalisiert — so liegen winzige und riesige Videos in derselben Kurve. Wo eine Linie die
            gestrichelte 50-%-Marke kreuzt, ist ihre Halbwertszeit erreicht. Gezeigt sind nur die Extreme: orange
            die steilsten <strong>Strohfeuer</strong> (kreuzen schon nach Stunden), grün die flachsten{" "}
            <strong>Dauerbrenner</strong>, die nach zwei Wochen noch klettern. Die weiße gestrichelte Linie ist
            der Durchschnitt aller Videos. Achse und Anzahl je Gruppe lassen sich oben umschalten.
          </p>
          <AllVideosChart
            curves={data.curves}
            checkpointsH={data.curveCheckpointsH}
            average={data.overallCurve.slice(0, data.curveCheckpointsH.length)}
          />
          <AllVideosLegend />
        </section>
      )}

      {channels.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Der Fingerabdruck jedes Kanals</span></div>
          <p className="k-card-note">
            Jede Linie ist die typische (Median-)Kurve eines Kanals: Anteil der {data.params.refDays}-Tage-Aufrufe
            über das Videoalter, Zeitachse logarithmisch. Wo eine Linie die gestrichelte 50-%-Marke kreuzt, liegt
            die Halbwertszeit. Steile Kurven = Strohfeuer, flache = Dauerbrenner, die noch Wochen später gefunden
            werden. Die weiße gestrichelte Linie ist der Durchschnitt aller Videos.
          </p>
          <DecayChart
            channels={channels}
            checkpointsH={data.checkpointsH}
            average={data.overallCurve}
            legend={legend}
            averageHl={data.overall.medianHalfLifeH}
          />
        </section>
      )}

      {channels.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Median-Halbwertszeit je Kanal</span></div>
          <div className="k-bars k-bars-wideval">
            {channels.map((c) => (
              <Link key={c.channelId} href={`/kiosk/c/${c.channelId}`} className="k-bar-row">
                <span className="k-bar-label">{c.title ?? c.channelId}</span>
                <span className="k-bar-track">
                  <span className="k-bar-fill" style={{ width: `${(c.medianHalfLifeH / maxHl) * 100}%` }} />
                </span>
                <span className="k-bar-val">{fmtHl(c.medianHalfLifeH)} · {fmtNum(c.n)} Videos</span>
              </Link>
            ))}
          </div>
          <p className="k-card-note" style={{ marginTop: 12, marginBottom: 0 }}>
            Kurze Balken = die Aufrufe kommen sofort, das Video lebt vom Abo-Feed. Lange Balken = die Suche
            und der Algorithmus tragen das Video noch wochenlang.
          </p>
        </section>
      )}

      <div className="k-grid-2">
        <section className="k-card">
          <div className="k-card-h"><span>Strohfeuer — am schnellsten verglüht</span></div>
          <p className="k-card-note">Videos, die die Hälfte ihrer Aufrufe am schnellsten eingesammelt haben.</p>
          <VideoList videos={data.fastest} />
        </section>
        <section className="k-card">
          <div className="k-card-h"><span>Dauerbrenner — am längsten getragen</span></div>
          <p className="k-card-note">Videos, deren Aufrufe am gleichmäßigsten über Wochen eintrudelten.</p>
          <VideoList videos={data.slowest} />
        </section>
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Methodik</span></div>
        <p className="k-card-note" style={{ marginBottom: 0 }}>
          Berücksichtigt sind {fmtNum(data.n)} reguläre Videos (keine Shorts, keine Livestreams), deren erste
          Messung höchstens {data.params.maxFirstSnapshotHours} Stunden nach Veröffentlichung lag und die
          mindestens {data.params.minTrackDays} Tage verfolgt wurden. Referenz sind die Aufrufe nach{" "}
          {data.params.refDays} Tagen (bzw. der letzten Messung davor); Kanäle brauchen mindestens{" "}
          {data.params.minChannelVideos} solcher Videos für eine eigene Kurve. Zählerkorrekturen nach unten
          werden geglättet.
        </p>
      </section>
    </>
  );
}

export function HalfLifeEmpty() {
  return (
    <section className="k-card">
      <div className="k-card-h"><span>Halbwertszeit</span></div>
      <p className="k-empty">
        Noch nicht genug Daten — es braucht Videos, die von der Veröffentlichung an mindestens zwei Wochen
        lang eng getaktet gemessen wurden. Die Ansicht füllt sich, je länger der Tracker läuft.
      </p>
    </section>
  );
}
