"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { UploadRhythmChannel } from "@/lib/api";
import { chanColor, fmtClock } from "./rhythm";
import { fmtRate, fmtPct, NBSP } from "@/lib/fmt";

type SortKey =
  | "title"
  | "uploadsPerWeek"
  | "medianGapDays"
  | "typicalHour"
  | "weekdayPct"
  | "regularityScore"
  | "scheduleScore";

type Dir = "asc" | "desc";

const COLUMNS: {
  key: SortKey;
  label: string;
  num: boolean;
  defaultDir: Dir;
}[] = [
  { key: "title", label: "Kanal", num: false, defaultDir: "asc" },
  { key: "uploadsPerWeek", label: "Uploads/Wo", num: true, defaultDir: "desc" },
  { key: "medianGapDays", label: "Ø Abstand", num: true, defaultDir: "asc" },
  { key: "typicalHour", label: "Typ. Zeit", num: true, defaultDir: "asc" },
  { key: "weekdayPct", label: "Werktags", num: true, defaultDir: "desc" },
  { key: "regularityScore", label: "Regelmäßigkeit", num: false, defaultDir: "desc" },
  { key: "scheduleScore", label: "Feste Zeit", num: false, defaultDir: "desc" },
];

// String for the name column, otherwise the raw numeric metric. Nulls sort to the
// bottom regardless of direction.
function cmpValue(c: UploadRhythmChannel, key: SortKey): string | number | null {
  switch (key) {
    case "title":
      return (c.title ?? c.id).toLocaleLowerCase("de");
    case "medianGapDays":
      return c.medianGapDays;
    default:
      return c[key];
  }
}

export function RegularityTable({ channels }: { channels: UploadRhythmChannel[] }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: Dir }>({
    key: "regularityScore",
    dir: "desc",
  });

  const ranked = useMemo(() => {
    const { key, dir } = sort;
    const mul = dir === "asc" ? 1 : -1;
    return [...channels].sort((a, b) => {
      const va = cmpValue(a, key);
      const vb = cmpValue(b, key);
      // Push nulls to the end no matter the direction.
      if (va == null && vb == null) return b.n - a.n;
      if (va == null) return 1;
      if (vb == null) return -1;
      let d: number;
      if (typeof va === "string" && typeof vb === "string") d = va.localeCompare(vb, "de");
      else d = (va as number) - (vb as number);
      if (d !== 0) return d * mul;
      return b.n - a.n; // stable tie-break: best-tracked first
    });
  }, [channels, sort]);

  function onSort(key: SortKey) {
    setSort((prev) => {
      if (prev.key === key) return { key, dir: prev.dir === "asc" ? "desc" : "asc" };
      return { key, dir: COLUMNS.find((c) => c.key === key)!.defaultDir };
    });
  }

  return (
    <div className="k-rt-wrap">
      <table className="k-rt">
        <thead>
          <tr>
            {COLUMNS.map((col) => {
              const active = sort.key === col.key;
              return (
                <th key={col.key} className={col.num ? "num" : undefined} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                  <button type="button" className={`k-rt-sortbtn${active ? " active" : ""}`} onClick={() => onSort(col.key)}>
                    {col.label}
                    <span className="k-rt-arrow" aria-hidden="true">{active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {ranked.map((c) => (
            <tr key={c.id}>
              <th scope="row">
                <Link className="k-rt-chan" href={`/kiosk/c/${c.id}`}>
                  <span className="k-winner-dot" style={{ background: chanColor(c.id) }} />
                  {c.title ?? c.id}
                </Link>
              </th>
              <td className="num">{fmtRate(c.uploadsPerWeek)}</td>
              <td className="num">
                {c.medianGapDays != null ? `${fmtRate(c.medianGapDays)}${NBSP}Tage` : "–"}
              </td>
              <td className="num">
                {fmtClock(c.typicalHour)}
                <span className="k-rt-sub"> ±{fmtRate(c.hourSpreadHours)}&nbsp;Std.</span>
              </td>
              <td className="num">{fmtPct(c.weekdayPct)}</td>
              <td>
                <span className="k-rt-meter">
                  <span style={{ width: `${c.regularityScore}%` }} />
                </span>
                <span className="k-rt-score">{c.regularityScore}</span>
              </td>
              <td>
                <span className="k-rt-meter accent">
                  <span style={{ width: `${c.scheduleScore}%` }} />
                </span>
                <span className="k-rt-score">{c.scheduleScore}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
