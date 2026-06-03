"use client";

import { useEffect, useMemo, useState } from "react";
import type { CommenterResp, CommenterGraph } from "@/lib/api";
import { CommenterMap } from "./CommenterMap";

export function CommenterMapLoader() {
  const [data, setData] = useState<CommenterGraph | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/netzwerk/kommentatoren/data", { cache: "no-store" })
      .then((r) => r.json() as Promise<CommenterResp>)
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

  const legend = useMemo(() => {
    if (!data) return [];
    const channelsByComm = new Map<number, string[]>();
    for (const h of data.hubs) {
      if (!channelsByComm.has(h.community)) channelsByComm.set(h.community, []);
      channelsByComm.get(h.community)!.push(h.title ?? h.id);
    }
    const peopleByComm = new Map<number, number>();
    for (const c of data.cl) peopleByComm.set(c, (peopleByComm.get(c) ?? 0) + 1);
    return [...new Set([...channelsByComm.keys(), ...peopleByComm.keys()])]
      .sort((a, b) => a - b)
      .map((c) => ({
        c,
        color: data.palette[c % data.palette.length] ?? "#cfb88c",
        channels: channelsByComm.get(c) ?? [],
        people: peopleByComm.get(c) ?? 0,
      }));
  }, [data]);

  if (error) return <p className="empty">{error}</p>;
  if (!data) return <div className="net-loading">Lade Kommentatoren-Karte …</div>;

  return (
    <>
      <div className="metric-row">
        <div className="m"><div className="l">Kommentatoren (Knoten)</div><div className="v">{data.count.toLocaleString("de-DE")}</div></div>
        <div className="m"><div className="l">Kanäle (Hubs)</div><div className="v small">{data.hubs.length}</div></div>
        <div className="m"><div className="l">Cluster</div><div className="v small">{legend.length}</div></div>
        <div className="m"><div className="l">Mindest-Kanäle</div><div className="v small">≥ {data.minChannels}</div></div>
      </div>

      <div className="legend">
        {legend.map((l) => (
          <span key={l.c} className="legend-item">
            <span className="dot" style={{ background: l.color }} />
            <span className="dim">Cluster {l.c + 1} ({l.people.toLocaleString("de-DE")}):</span>{" "}
            {l.channels.slice(0, 3).join(", ")}
            {l.channels.length > 3 ? ` +${l.channels.length - 3}` : ""}
          </span>
        ))}
      </div>

      <CommenterMap data={data} />
    </>
  );
}
