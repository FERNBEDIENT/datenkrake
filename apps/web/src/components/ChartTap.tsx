"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";

// Touch access to chart values. The kiosk charts were built for a mouse: a
// crosshair that follows the pointer, SVG <title> tooltips, title attributes.
// None of that exists on the upright touchscreen, where a pointer of type
// "touch" has no hover and leaves the element the moment the finger lifts.
//
// The rules every chart follows here:
//   - a tap picks, and the pick stays until the next tap or a tap elsewhere
//   - a horizontal drag scrubs; a vertical drag is left to the browser, so the
//     page still scrolls over a chart (the plot carries touch-action: pan-y)
//   - a scroll that starts on a chart picks nothing: the pick happens on
//     pointerup, which a gesture the browser took over never delivers
//   - the mouse keeps the behaviour it had

type Pt = { clientX: number; clientY: number };

/**
 * Pointer handlers for a chart readout. `pick` gets the pointer position,
 * `clear` removes the readout. With `mouse` (default) a mouse scrubs on move and
 * clears on leave, as the charts always did; without it the mouse is ignored.
 */
export function useChartScrub(pick: (p: Pt) => void, clear: () => void, mouse = true) {
  const start = useRef<{ id: number; x: number; drag: boolean } | null>(null);
  return {
    onPointerDown(e: React.PointerEvent) {
      if (e.pointerType === "mouse") return;
      start.current = { id: e.pointerId, x: e.clientX, drag: false };
    },
    onPointerMove(e: React.PointerEvent) {
      if (e.pointerType === "mouse") {
        if (mouse) pick(e);
        return;
      }
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      // a finger never rests still: only a clear sideways move is a scrub
      if (!s.drag && Math.abs(e.clientX - s.x) < 8) return;
      s.drag = true;
      pick(e);
    },
    onPointerUp(e: React.PointerEvent) {
      if (e.pointerType === "mouse") return;
      const s = start.current;
      start.current = null;
      if (s && s.id === e.pointerId) pick(e);
    },
    onPointerCancel() {
      start.current = null;
    },
    onPointerLeave(e: React.PointerEvent) {
      if (e.pointerType === "mouse" && mouse) clear();
    },
  };
}

/** While `active`, a tap or click outside `ref` calls `clear`. Listens for click,
 *  not pointerdown, so scrolling the page does not dismiss a readout. */
export function useDismissOutside(ref: RefObject<HTMLElement | null>, active: boolean, clear: () => void) {
  const clearRef = useRef(clear);
  clearRef.current = clear;
  useEffect(() => {
    if (!active) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) clearRef.current();
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, [ref, active]);
}

/**
 * Tap readout for a chart made of equal-width slots (bars, stripes, weekday
 * groups) whose values used to live in a tooltip. Wrap the chart, mark its plot
 * element with `data-tap-plot`, and pass one label per slot: a tap or a sideways
 * drag over the plot outlines the slot and prints its label in a line under the
 * chart. That line is always there (it holds a hint while nothing is picked), so
 * picking moves nothing. With a mouse the line and the outline are hidden by CSS
 * and the existing tooltips do the work.
 *
 * `x0`/`x1`: where the slots start and end, as fractions of the plot's width.
 */
export function TapReadout({
  labels,
  hrefs,
  hint = "Antippen zeigt den Wert",
  x0 = 0,
  x1 = 1,
  children,
}: {
  labels: string[];
  hrefs?: Array<string | null>;
  hint?: string;
  x0?: number;
  x1?: number;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  // slot index plus its box in percent of the root, so it holds under any zoom
  const [sel, setSel] = useState<{ i: number; left: number; width: number; top: number; height: number } | null>(null);
  const n = labels.length;

  const pick = (p: Pt) => {
    const root = rootRef.current;
    if (!root || n === 0) return;
    const plot = root.querySelector("[data-tap-plot]") ?? root;
    const r = plot.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    if (!r.width || !rr.width || !rr.height) return;
    // the axis labels and the readout line itself are not the plot
    if (p.clientY < r.top || p.clientY > r.bottom || p.clientX < r.left - 12 || p.clientX > r.right + 12) return;
    const left = r.left + x0 * r.width;
    const width = (x1 - x0) * r.width;
    const i = Math.max(0, Math.min(n - 1, Math.floor(((p.clientX - left) / width) * n)));
    setSel({
      i,
      left: ((left + (i * width) / n - rr.left) / rr.width) * 100,
      width: (width / n / rr.width) * 100,
      top: ((r.top - rr.top) / rr.height) * 100,
      height: (r.height / rr.height) * 100,
    });
  };
  const clear = () => setSel(null);
  const handlers = useChartScrub(pick, clear, false);
  useDismissOutside(rootRef, sel !== null, clear);

  const cur = sel && sel.i < n ? sel : null;
  const href = cur ? hrefs?.[cur.i] : null;

  return (
    <div className="k-tap" ref={rootRef} {...handlers}>
      {children}
      {cur && (
        <span
          className="k-tap-cursor"
          style={{ left: `${cur.left}%`, width: `${cur.width}%`, top: `${cur.top}%`, height: `${cur.height}%` }}
        />
      )}
      <div className="k-tap-read" aria-live="polite">
        {cur ? (
          href ? (
            <Link className="k-tap-read-link" href={href}>
              <span>{labels[cur.i]}</span>
              <span className="k-tap-read-go" aria-hidden="true">→</span>
            </Link>
          ) : (
            <span>{labels[cur.i]}</span>
          )
        ) : (
          <span className="k-tap-hint">{hint}</span>
        )}
      </div>
    </div>
  );
}
