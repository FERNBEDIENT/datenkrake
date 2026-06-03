"use client";

import { useEffect, useState } from "react";
import type { GraphResp, GraphPayload } from "@/lib/api";
import { ThumbnailMap } from "./ThumbnailMap";

export function ThumbnailLoader() {
  const [data, setData] = useState<GraphPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/netzwerk/thumbnails/data", { cache: "no-store" })
      .then((r) => r.json() as Promise<GraphResp>)
      .then((d) => {
        if (!alive) return;
        if (d.status === "ok") setData(d);
        else setError("Karte wird noch berechnet — in ein paar Minuten wieder vorbeischauen.");
      })
      .catch(() => alive && setError("Konnte die Daten nicht laden."));
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <p className="empty">{error}</p>;
  if (!data) return <div className="net-loading">Lade Thumbnail-Karte …</div>;

  return (
    <>
      <div className="metric-row">
        <div className="m"><div className="l">Thumbnails (Knoten)</div><div className="v">{data.nodes.length.toLocaleString("de-DE")}</div></div>
        <div className="m"><div className="l">Stil-Cluster (k-means)</div><div className="v small">{data.communities.length}</div></div>
      </div>
      <div className="note">
        Jeder Punkt ist ein Video. Über <strong>Anordnen</strong> und <strong>Färben</strong> die Karte umschalten
        (z. B. nach Aufrufen sortieren, nach Kanal gruppieren, nach Farbton anordnen). Über einen Punkt fahren zeigt das
        Thumbnail.
      </div>
      <ThumbnailMap data={data} />
    </>
  );
}
