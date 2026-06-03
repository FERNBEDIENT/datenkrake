"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type Column<T> = {
  /** stable key, also used for persisting width / sort state */
  key: string;
  header: string;
  align?: "left" | "right";
  /** cell renderer */
  render: (row: T, index: number) => ReactNode;
  /** scalar used for sorting; omit to make the column non-sortable */
  sortValue?: (row: T) => number | string | null | undefined;
  /** initial width in px (column stays resizable regardless) */
  width?: number;
  className?: string;
};

type SortState = { key: string; dir: "asc" | "desc" } | null;

function compare(a: number | string | null | undefined, b: number | string | null | undefined): number {
  const an = a == null;
  const bn = b == null;
  if (an && bn) return 0;
  if (an) return 1; // nulls last
  if (bn) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "de", { numeric: true, sensitivity: "base" });
}

export function DataTable<T>({
  rows,
  columns,
  storageKey,
  initialRows = 50,
  step = 50,
  defaultSort,
}: {
  rows: T[];
  columns: Column<T>[];
  /** if set, column widths persist in localStorage under this key */
  storageKey?: string;
  initialRows?: number;
  step?: number;
  defaultSort?: { key: string; dir: "asc" | "desc" };
}) {
  const [sort, setSort] = useState<SortState>(defaultSort ?? null);
  const [visible, setVisible] = useState(initialRows);
  const [widths, setWidths] = useState<Record<string, number>>({});

  // restore persisted widths
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`dt:${storageKey}`);
      if (raw) setWidths(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  const persistWidths = (w: Record<string, number>) => {
    setWidths(w);
    if (storageKey) {
      try {
        localStorage.setItem(`dt:${storageKey}`, JSON.stringify(w));
      } catch {
        /* ignore */
      }
    }
  };

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const sv = col.sortValue;
    const arr = rows.map((r, i) => [r, i] as [T, number]);
    arr.sort((x, y) => {
      const c = compare(sv(x[0]), sv(y[0]));
      return (sort.dir === "asc" ? c : -c) || x[1] - y[1];
    });
    return arr.map((p) => p[0]);
  }, [rows, columns, sort]);

  const shown = sortedRows.slice(0, visible);
  const remaining = sortedRows.length - shown.length;

  function toggleSort(col: Column<T>) {
    if (!col.sortValue) return;
    setSort((prev) => {
      if (!prev || prev.key !== col.key) return { key: col.key, dir: "asc" };
      if (prev.dir === "asc") return { key: col.key, dir: "desc" };
      return null; // third click clears sort
    });
  }

  // --- column resizing ---
  const dragRef = useRef<{ key: string; startX: number; startW: number } | null>(null);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      const d = dragRef.current;
      if (!d) return;
      const next = Math.max(40, d.startW + (e.clientX - d.startX));
      setWidths((w) => ({ ...w, [d.key]: next }));
    }
    function onUp() {
      if (dragRef.current) {
        dragRef.current = null;
        document.body.style.userSelect = "";
        setWidths((w) => {
          if (storageKey) {
            try {
              localStorage.setItem(`dt:${storageKey}`, JSON.stringify(w));
            } catch {
              /* ignore */
            }
          }
          return w;
        });
      }
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [storageKey]);

  function startResize(e: React.MouseEvent, col: Column<T>) {
    e.preventDefault();
    e.stopPropagation();
    const th = (e.currentTarget as HTMLElement).closest("th") as HTMLElement | null;
    const startW = widths[col.key] ?? th?.offsetWidth ?? col.width ?? 120;
    dragRef.current = { key: col.key, startX: e.clientX, startW };
    document.body.style.userSelect = "none";
  }

  return (
    <div className="dt-wrap">
      <table className="dt">
        <thead>
          <tr>
            {columns.map((col) => {
              const w = widths[col.key] ?? col.width;
              const active = sort?.key === col.key;
              const arrow = active ? (sort!.dir === "asc" ? " ▲" : " ▼") : "";
              return (
                <th
                  key={col.key}
                  className={`${col.align === "right" ? "n" : ""} ${col.sortValue ? "sortable" : ""}`.trim()}
                  style={w ? { width: w, minWidth: w } : undefined}
                  onClick={() => toggleSort(col)}
                  title={col.sortValue ? "Klick zum Sortieren" : undefined}
                >
                  <span className="dt-h">{col.header}{arrow}</span>
                  <span className="dt-resizer" onMouseDown={(e) => startResize(e, col)} />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => {
                const w = widths[col.key] ?? col.width;
                return (
                  <td
                    key={col.key}
                    className={`${col.align === "right" ? "n" : ""} ${col.className ?? ""}`.trim()}
                    style={w ? { width: w, minWidth: w, maxWidth: w } : undefined}
                  >
                    {col.render(row, i)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {remaining > 0 && (
        <div className="dt-more">
          <button type="button" onClick={() => setVisible((v) => v + step)}>
            Mehr laden (+{Math.min(step, remaining)})
          </button>
          <button type="button" className="ghost" onClick={() => setVisible(sortedRows.length)}>
            Alle {sortedRows.length} zeigen
          </button>
          <span className="dt-count">{shown.length} / {sortedRows.length}</span>
        </div>
      )}
    </div>
  );
}
