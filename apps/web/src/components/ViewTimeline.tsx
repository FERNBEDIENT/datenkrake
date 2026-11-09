"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { useChartScrub, useDismissOutside } from "./ChartTap";

// One row shown in the popover — a variant (A/B test) or a released video.
export type TLItem = {
  thumbUrl: string | null;
  title: string;
  meta?: string;
  href?: string;
};

export type TLMarker = {
  t: number; // ms timestamp of the event (first discovery / publish)
  dateLabel: string;
  thumbUrl: string | null; // small preview (front of the stack)
  thumbUrls: string[]; // distinct previews — stacked when more than one
  count: number; // how many items this marker bundles
  kindLabel: string;
  items: TLItem[]; // full detail rows revealed on hover/tap
};

export type TLPoint = { t: number; v: number; likes?: number | null; comments?: number | null };

/**
 * Views-over-time chart (Home Assistant value-axis styling) with A/B-test
 * markers: each title/thumbnail/variant is pinned to the curve at the moment it
 * was first discovered, showing a small thumbnail preview. Hover (desktop) or
 * tap (touch kiosk) a marker to reveal the full variants.
 *
 * Touch: a tap on the curve sets the crosshair and it stays until a tap
 * elsewhere; a sideways drag scrubs. The markers overlap where a channel
 * released often, so a pinned popover carries previous/next buttons that step
 * through all of them: every marker is reachable whatever lies on top of it.
 */
export function ViewTimeline({
  points,
  markers,
  height = 200,
  valueLabel = "Aufrufe",
  markerLabel = "neue Titel / Thumbnails",
}: {
  points: TLPoint[];
  markers: TLMarker[];
  height?: number;
  valueLabel?: string;
  markerLabel?: string;
}) {
  const [pinned, setPinned] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const active = pinned ?? hover;

  // Click outside the chart dismisses a pinned marker.
  useEffect(() => {
    if (pinned === null) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setPinned(null);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [pinned]);
  // A crosshair set by touch has no pointer-leave to end it: a tap outside does.
  useDismissOutside(rootRef, cursor !== null, () => setCursor(null));
  // (the scrub itself is defined below the early return; hooks may not be)
  const scrubFn = useRef<(e: { clientX: number }) => void>(() => {});
  const scrub = useChartScrub((p) => scrubFn.current(p), () => setCursor(null));

  if (points.length < 2) return <p className="k-empty">zu wenige Datenpunkte</p>;

  const W = 1000;
  const H = height;
  const pad = 3;
  const vs = points.map((p) => p.v);
  const max = Math.max(...vs);
  const min = Math.min(...vs);
  const span = max - min || 1;
  const t0 = points[0]!.t;
  const t1 = points[points.length - 1]!.t;
  const tSpan = t1 - t0 || 1;
  const clamp = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

  // x by actual time, not by sample index — so sparse vs. dense polling stretches
  // the curve proportionally and markers (also time-based, see mx) line up with it.
  const px = (i: number) => pad + clamp((points[i]!.t - t0) / tSpan) * (W - 2 * pad);
  const py = (v: number) => pad + (1 - (v - min) / span) * (H - 2 * pad);
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${px(points.length - 1).toFixed(1)},${H - pad} L${px(0).toFixed(1)},${H - pad} Z`;
  const rows = [max, (max + min) / 2, min];

  // Secondary series (likes / comments) — each scaled to its own min/max so it
  // stays visible alongside views despite a much smaller magnitude. x stays on
  // the shared time axis so all three curves line up.
  const series = (key: "likes" | "comments"): string | null => {
    const pts = points
      .map((p) => ({ t: p.t, v: p[key] }))
      .filter((p): p is { t: number; v: number } => p.v != null);
    if (pts.length < 2) return null;
    const vmax = Math.max(...pts.map((p) => p.v));
    const vmin = Math.min(...pts.map((p) => p.v));
    const vspan = vmax - vmin || 1;
    const sx = (t: number) => pad + clamp((t - t0) / tSpan) * (W - 2 * pad);
    const sy = (v: number) => pad + (1 - (v - vmin) / vspan) * (H - 2 * pad);
    return pts.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.t).toFixed(1)},${sy(p.v).toFixed(1)}`).join(" ");
  };
  const likesLine = series("likes");
  const commentsLine = series("comments");
  const likesColor = "#6db88a"; // green
  const commentsColor = "#d08a4f"; // amber

  // x position (0..1) of a marker along the time axis.
  const mx = (t: number) => clamp((t - t0) / tSpan);

  // Scrub: snap the hover crosshair to the nearest sample by horizontal distance.
  const onScrub = (e: { clientX: number }) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const cf = (e.clientX - rect.left) / rect.width;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(cf - px(i) / W);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    setCursor(best);
  };
  scrubFn.current = onScrub;
  const cp = cursor !== null ? points[cursor] : null;

  const fmtDay = (t: number) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  const fmtFull = (t: number) =>
    new Date(t).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  // Date axis ticks at even time fractions (proper time axis, not per-sample).
  const TICKS = 4;
  const ticks = Array.from({ length: TICKS }, (_, i) => {
    const f = i / (TICKS - 1);
    return { f, label: fmtDay(t0 + f * tSpan) };
  });

  return (
    <div className="k-vtl" ref={rootRef}>
      <div className="k-area-yaxis" style={{ height }}>
        {rows.map((v, i) => (
          <span key={i}>{fmtShort(v)}</span>
        ))}
      </div>
      <div
        className="k-tl-plot"
        ref={plotRef}
        style={{ height }}
        {...scrub}
      >
        <svg className="k-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }}>
          {rows.map((_, i) => {
            const gy = pad + (i / (rows.length - 1)) * (H - 2 * pad);
            return (
              <line key={i} x1={0} y1={gy} x2={W} y2={gy} stroke="var(--line)" strokeWidth={1}
                vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
            );
          })}
          {/* Flat translucent fill — Home Assistant uses `color + "3F"` (≈0.24), never a gradient. */}
          <path d={area} fill="var(--accent)" fillOpacity={0.24} />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          {likesLine && (
            <path d={likesLine} fill="none" stroke={likesColor} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          )}
          {commentsLine && (
            <path d={commentsLine} fill="none" stroke={commentsColor} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          )}
          {cp && (
            <g>
              <line x1={px(cursor!)} y1={pad} x2={px(cursor!)} y2={H - pad} stroke="var(--accent)"
                strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              <circle cx={px(cursor!)} cy={py(cp.v)} r={3.5} fill="var(--accent)"
                stroke="var(--card-background-color)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            </g>
          )}
        </svg>

        {markers.map((m, i) => {
          const x = mx(m.t) * 100;
          const isActive = active === i;
          const previews = (m.thumbUrls.length ? m.thumbUrls : m.thumbUrl ? [m.thumbUrl] : []).slice(0, 3);
          const multiple = m.count > 1 || previews.length > 1;
          return (
            <div
              key={i}
              className={`k-tl-marker ${isActive ? "active" : ""}`}
              style={{ left: `${x}%`, zIndex: isActive ? 5 : undefined }}
            >
              <button
                type="button"
                className={`k-tl-flag ${multiple ? "stacked" : ""}`}
                aria-label={`${m.dateLabel}: ${m.kindLabel}`}
                onClick={() => setPinned((p) => (p === i ? null : i))}
                // mouse only: a tap also "enters", and that hover would never end
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setHover((h) => (h === i ? null : h))}
                // a tap on a marker is not a tap on the curve
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
              >
                {previews.length === 0 ? (
                  <span className="k-tl-flag-dot" />
                ) : (
                  previews.map((u, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={idx}
                      className="k-tl-card"
                      src={u}
                      alt=""
                      loading="lazy"
                      style={{ zIndex: previews.length - idx, transform: `translate(${idx * 4}px, ${idx * 4}px)` }}
                    />
                  ))
                )}
                {multiple && <span className="k-tl-flag-badge">{m.count}×</span>}
              </button>
              <span className="k-tl-stem" />
            </div>
          );
        })}

        {cp && (
          <div
            className="k-tl-tip"
            style={{ left: `${(px(cursor!) / W) * 100}%`, top: `${(py(cp.v) / H) * 100}%` }}
          >
            <div className="k-tl-tip-v">{fmtNum(cp.v)} {valueLabel}</div>
            {cp.likes != null && <div className="k-tl-tip-s">{fmtNum(cp.likes)} Likes</div>}
            {cp.comments != null && <div className="k-tl-tip-s">{fmtNum(cp.comments)} Kommentare</div>}
            <div className="k-tl-tip-d">{fmtFull(cp.t)}</div>
          </div>
        )}

        {active !== null && markers[active] && (
          <MarkerPopover
            marker={markers[active]!}
            x={mx(markers[active]!.t)}
            pinned={pinned === active}
            onClose={() => setPinned(null)}
            index={active}
            total={markers.length}
            onStep={(d) => setPinned((p) => (p === null ? p : (p + d + markers.length) % markers.length))}
          />
        )}
      </div>

      <div className="k-tl-xaxis">
        {ticks.map((tk, i) => (
          <span key={i} className="k-tl-tick" style={{ left: `${tk.f * 100}%` }}>
            {tk.label}
          </span>
        ))}
      </div>

      <div className="k-tl-legend">
        <span className="k-tl-leg-item">
          <span className="k-tl-leg-line" /> {valueLabel}
        </span>
        {likesLine && (
          <span className="k-tl-leg-item">
            <span className="k-tl-leg-line" style={{ background: likesColor }} /> Likes
          </span>
        )}
        {commentsLine && (
          <span className="k-tl-leg-item">
            <span className="k-tl-leg-line" style={{ background: commentsColor }} /> Kommentare
          </span>
        )}
        {markers.length > 0 && (
          <span className="k-tl-leg-item">
            <span className="k-tl-leg-flag" /> {markerLabel}
          </span>
        )}
      </div>
    </div>
  );
}

function MarkerPopover({
  marker,
  x,
  pinned,
  onClose,
  index,
  total,
  onStep,
}: {
  marker: TLMarker;
  x: number;
  pinned: boolean;
  onClose: () => void;
  index: number;
  total: number;
  onStep: (d: 1 | -1) => void;
}) {
  // Anchor the popover so it never overflows the plot edges.
  const anchor: React.CSSProperties =
    x < 0.34
      ? { left: `${x * 100}%`, transform: "translateX(-12px)" }
      : x > 0.66
        ? { left: `${x * 100}%`, transform: "translateX(calc(-100% + 12px))" }
        : { left: `${x * 100}%`, transform: "translateX(-50%)" };

  return (
    <div className="k-tl-pop" style={anchor} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <div className="k-tl-pop-head">
        <div>
          <div className="k-tl-pop-date">{marker.dateLabel}</div>
          <div className="k-tl-pop-kind">{marker.kindLabel}</div>
        </div>
        {pinned && (
          <button type="button" className="k-tl-pop-close" onClick={onClose} aria-label="Schließen">
            ✕
          </button>
        )}
      </div>
      {/* touch only (hidden by CSS where a mouse hovers): step to the neighbours */}
      {pinned && total > 1 && (
        <div className="k-tl-pop-nav">
          <button type="button" className="k-tl-pop-step" onClick={() => onStep(-1)} aria-label="Vorheriger Marker">
            ‹
          </button>
          <span className="k-tl-pop-pos">
            {index + 1} von {total}
          </span>
          <button type="button" className="k-tl-pop-step" onClick={() => onStep(1)} aria-label="Nächster Marker">
            ›
          </button>
        </div>
      )}

      <div className="k-tl-pop-variants">
        {marker.items.map((it, i) => {
          const inner = (
            <>
              {it.thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.thumbUrl} alt="" loading="lazy" />
              ) : (
                <div className="k-tl-pop-noimg" />
              )}
              <div className="k-tl-pop-vt">{it.title}</div>
              {it.meta && <div className="k-tl-pop-vm">{it.meta}</div>}
            </>
          );
          return it.href ? (
            <Link className="k-tl-pop-variant k-tl-pop-link" href={it.href} key={i}>{inner}</Link>
          ) : (
            <div className="k-tl-pop-variant" key={i}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}
