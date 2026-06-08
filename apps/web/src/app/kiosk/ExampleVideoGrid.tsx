// Presentational grid of example-video cards, shared by the Politik islands. No
// hooks, so it imports cleanly into the "use client" charts. Mirrors the card
// markup the sponsors CommercialIntentChart uses (k-vid-grid / k-vid).

import Link from "next/link";
import { fmtShort } from "@/lib/fmt";
import type { PoliticsExampleVideo } from "@/lib/api";

export function ExampleVideoGrid({ videos }: { videos: PoliticsExampleVideo[] }) {
  if (videos.length === 0) return <p className="k-empty">keine Beispielvideos</p>;
  return (
    <div className="k-vid-grid">
      {videos.map((v) => (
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
  );
}
