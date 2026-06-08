"use client";

// The political-topic wall: every concrete theme the LLM pulled out of the videos
// (creatorStyle.politicalTopics), as tappable chips. Tapping a chip reveals the
// videos that raised that topic. Pure client state.

import { useState } from "react";
import { fmtNum } from "@/lib/fmt";
import type { PoliticsTopicAgg } from "@/lib/api";
import { ExampleVideoGrid } from "./ExampleVideoGrid";

export function PoliticsTopicWall({ topics }: { topics: PoliticsTopicAgg[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected != null ? topics[selected] ?? null : null;

  if (topics.length === 0) return <p className="k-empty">keine politischen Themen erkannt</p>;

  return (
    <>
      <div className="k-topics">
        {topics.map((t, i) => {
          const on = selected === i;
          return (
            <button
              type="button"
              key={t.topic + i}
              className={`k-topic${on ? " is-active" : ""}`}
              title={`${t.topic}: ${fmtNum(t.videos)} Video${t.videos === 1 ? "" : "s"}, ${fmtNum(t.channels)} Kanäle`}
              onClick={() => setSelected(on ? null : i)}
            >
              <span className="k-topic-label">{t.topic}</span>
              <span className="k-topic-n">{fmtNum(t.videos)}</span>
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ marginTop: 14 }}>
            „{active.topic}“ · {fmtNum(active.videos)} Video{active.videos === 1 ? "" : "s"} in{" "}
            {fmtNum(active.channels)} Kanä{active.channels === 1 ? "l" : "len"}.
            {active.examples.length > 0 ? " Beispiele, meistgesehen zuerst:" : ""}
          </p>
          <ExampleVideoGrid videos={active.examples} />
        </div>
      ) : (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Thema antippen, um die Videos zu sehen, die es ansprechen.
        </p>
      )}
    </>
  );
}
