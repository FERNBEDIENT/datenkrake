"use client";

// Interactive distribution of expressed political lean. Same vertical bars the
// kiosk uses everywhere (k-barsv); each bar is a button that reveals the most-
// viewed example videos at that lean below the chart. Pure client state — nothing
// is re-fetched. Mirrors the sponsors CommercialIntentChart.

import { useState } from "react";
import { fmtNum, fmtShort } from "@/lib/fmt";
import type { PoliticsLeanBucket } from "@/lib/api";
import { leanLabel, sortByLean } from "./politicsLabels";
import { ExampleVideoGrid } from "./ExampleVideoGrid";

export function PoliticsLeanChart({ buckets }: { buckets: PoliticsLeanBucket[] }) {
  const ordered = sortByLean(buckets);
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(1, ...ordered.map((b) => b.videos));
  const active = selected != null ? ordered.find((b) => b.lean === selected) ?? null : null;

  return (
    <>
      <div className="k-barsv k-barsv-click" style={{ height: 180 }}>
        {ordered.map((b) => {
          const on = selected === b.lean;
          return (
            <button
              type="button"
              key={b.lean}
              className={`k-barsv-col k-barsv-btn${on ? " is-active" : ""}`}
              title={`${leanLabel(b.lean)}: ${fmtNum(b.videos)} Videos`}
              onClick={() => setSelected(on ? null : b.lean)}
              disabled={b.videos === 0}
            >
              <span className="k-barsv-val">{b.videos > 0 ? fmtShort(b.videos) : ""}</span>
              <span className="k-barsv-bar" style={{ height: `${(b.videos / max) * 100}%` }} />
              <span className="k-barsv-x">{leanLabel(b.lean)}</span>
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ marginTop: 14 }}>
            Ausrichtung „{leanLabel(active.lean)}“ · {fmtNum(active.videos)} Videos.
            {active.examples.length > 0 ? " Beispiele, meistgesehen zuerst:" : ""}
          </p>
          <ExampleVideoGrid videos={active.examples} />
        </div>
      ) : (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Balken antippen, um Beispielvideos dieser Ausrichtung zu sehen.
        </p>
      )}
    </>
  );
}
