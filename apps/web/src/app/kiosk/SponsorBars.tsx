"use client";

// Interactive "Größte Sponsoren" leaderboard. Same horizontal bars as HBars, but
// each row is a button: tapping a sponsor reveals its most-viewed videos below.
// Pure client state — the examples ride along in the sponsors payload.

import { useState } from "react";
import { fmtNum } from "@/lib/fmt";
import type { SponsorAgg } from "@/lib/api";
import { ExampleVideoGrid } from "./ExampleVideoGrid";

export function SponsorBars({ sponsors }: { sponsors: SponsorAgg[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(1, ...sponsors.map((s) => s.videos));
  const active = selected != null ? sponsors.find((s) => s.sponsor === selected) ?? null : null;

  return (
    <>
      <div className="k-bars">
        {sponsors.map((s) => {
          const on = selected === s.sponsor;
          return (
            <button
              type="button"
              key={s.sponsor}
              className={`k-bar-row k-bar-btn${on ? " is-active" : ""}`}
              onClick={() => setSelected(on ? null : s.sponsor)}
              title={`${s.sponsor}: ${fmtNum(s.videos)} Videos`}
            >
              <span className="k-bar-label">{s.sponsor}</span>
              <span className="k-bar-track">
                <span className="k-bar-fill" style={{ width: `${(s.videos / max) * 100}%` }} />
              </span>
              <span className="k-bar-val">{fmtNum(s.videos)}</span>
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ marginTop: 14 }}>
            {active.sponsor} · {fmtNum(active.videos)} Videos, {fmtNum(active.adReads)} Werbeblöcke
            {active.examples.length > 0 ? " — meistgesehene Beispiele:" : ""}
          </p>
          <ExampleVideoGrid videos={active.examples} />
        </div>
      ) : (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Sponsor antippen, um Beispielvideos mit dieser Marke zu sehen.
        </p>
      )}
    </>
  );
}
