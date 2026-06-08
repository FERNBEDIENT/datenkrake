"use client";

// Interactive version of the "Wie werblich sind die Videos?" histogram. The bars
// are the same vertical bars the kiosk uses everywhere (k-barsv), but each one is
// a button: tapping a bar reveals the most-viewed example videos sitting at that
// Verkaufsdruck level below the chart. Pure client state — nothing is re-fetched.

import { useState } from "react";
import Link from "next/link";
import { fmtNum, fmtShort } from "@/lib/fmt";
import type { IntentBucket } from "@/lib/api";

const INTENT_LABEL: Record<number, string> = {
  0: "rein redaktionell",
  1: "kaum werblich",
  2: "leicht werblich",
  3: "spürbar werblich",
  4: "stark werblich",
  5: "Dauerwerbesendung",
};

export function CommercialIntentChart({ buckets }: { buckets: IntentBucket[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(1, ...buckets.map((b) => b.videos));
  const active = selected != null ? buckets.find((b) => b.intent === selected) ?? null : null;

  return (
    <>
      <div className="k-barsv k-barsv-click" style={{ height: 180 }}>
        {buckets.map((b) => {
          const on = selected === b.intent;
          return (
            <button
              type="button"
              key={b.intent}
              className={`k-barsv-col k-barsv-btn${on ? " is-active" : ""}`}
              title={`Verkaufsdruck ${b.intent} (${INTENT_LABEL[b.intent]}): ${fmtNum(b.videos)} Videos`}
              onClick={() => setSelected(on ? null : b.intent)}
              disabled={b.videos === 0}
            >
              <span className="k-barsv-val">{b.videos > 0 ? fmtShort(b.videos) : ""}</span>
              <span className="k-barsv-bar" style={{ height: `${(b.videos / max) * 100}%` }} />
              <span className="k-barsv-x">{b.intent}</span>
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ marginTop: 14 }}>
            Verkaufsdruck {active.intent} — {INTENT_LABEL[active.intent]} · {fmtNum(active.videos)} Videos.
            {active.examples.length > 0 ? " Beispiele, meistgesehen zuerst:" : ""}
          </p>
          {active.examples.length === 0 ? (
            <p className="k-empty">keine Beispielvideos</p>
          ) : (
            <div className="k-vid-grid">
              {active.examples.map((v) => (
                <Link key={v.videoId} className="k-vid" href={`/kiosk/v/${v.videoId}`}>
                  <div className="k-vid-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`} alt="" loading="lazy" />
                  </div>
                  <div className="k-vid-title">{v.title ?? v.videoId}</div>
                  <div className="k-vid-meta">
                    {v.channelTitle ?? "—"} · {fmtShort(v.views)} Aufrufe
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Balken antippen, um Beispielvideos dieser Stufe zu sehen.
        </p>
      )}
    </>
  );
}
