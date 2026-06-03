"use client";

import { useEffect, useState } from "react";
import type { KeywordResp, KeywordGraph } from "@/lib/api";
import { KeywordMap } from "./KeywordMap";

export function KeywordMapLoader() {
  const [data, setData] = useState<KeywordGraph | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/netzwerk/woerter/data", { cache: "no-store" })
      .then((r) => r.json() as Promise<KeywordResp>)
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
  if (!data) return <div className="net-loading">Lade Wörter-Karte …</div>;

  const colorOf = (c: number) => data.palette[c % data.palette.length] ?? "#cfb88c";

  return (
    <>
      <div className="metric-row">
        <div className="m"><div className="l">Wörter (Knoten)</div><div className="v">{data.count.toLocaleString("de-DE")}</div></div>
        <div className="m"><div className="l">Verbindungen (Kanten)</div><div className="v">{data.es.length.toLocaleString("de-DE")}</div></div>
        <div className="m"><div className="l">Kohorten</div><div className="v small">{data.cohorts.length}</div></div>
        <div className="m"><div className="l">Mindest-Dokumente</div><div className="v small">≥ {data.minDocs}</div></div>
      </div>

      <div className="legend">
        {data.cohorts.map((co) => (
          <span key={co.id} className="legend-item">
            <span className="dot" style={{ background: colorOf(co.id) }} />
            <span className="dim">
              Kohorte {co.id + 1} ({co.size.toLocaleString("de-DE")} Wörter):
            </span>{" "}
            {co.label}
          </span>
        ))}
      </div>

      <KeywordMap data={data} />
    </>
  );
}
