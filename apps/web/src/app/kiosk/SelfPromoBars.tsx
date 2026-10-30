"use client";

// Interactive "Eigenwerbung" leaderboard. Same horizontal bars as the static
// CompareBars, but each row is a button: tapping a self-promo type reveals the
// most-viewed videos using that kind of plug below. Pure client state — the
// examples ride along in the sponsors payload.

import { useState } from "react";
import { fmtNum } from "@/lib/fmt";
import type { SponsorSelfPromoBucket } from "@/lib/api";
import { ExampleVideoGrid } from "./ExampleVideoGrid";

export function SelfPromoBars({
  items,
  labels,
}: {
  items: SponsorSelfPromoBucket[];
  labels: Record<string, string>;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(1, ...items.map((s) => s.count));
  const active = selected != null ? items.find((s) => s.type === selected) ?? null : null;
  const label = (t: string) => labels[t] ?? t;

  return (
    <>
      <div className="k-bars">
        {items.map((s) => {
          const on = selected === s.type;
          return (
            <button
              type="button"
              key={s.type}
              className={`k-bar-row k-bar-btn${on ? " is-active" : ""}`}
              onClick={() => setSelected(on ? null : s.type)}
              title={`${label(s.type)}: ${fmtNum(s.count)} Videos`}
            >
              <span className="k-bar-label">{label(s.type)}</span>
              <span className="k-bar-track">
                <span className="k-bar-fill" style={{ width: `${(s.count / max) * 100}%` }} />
              </span>
              <span className="k-bar-val">{fmtNum(s.count)}</span>
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ marginTop: 14 }}>
            {label(active.type)} · {fmtNum(active.count)} Videos
            {active.examples.length > 0 ? ". Die meistgesehenen Beispiele:" : ""}
          </p>
          <ExampleVideoGrid videos={active.examples} />
        </div>
      ) : (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Antippen, um Beispielvideos dieser Eigenwerbung zu sehen.
        </p>
      )}
    </>
  );
}
