"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { CommenterGraph, CommenterResp, CommentHit, SearchResult } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { KioskCommenterMap } from "./KioskCommenterMap";

type Status = "idle" | "searching" | "done";

export function FindYourself() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [map, setMap] = useState<CommenterGraph | null>(null);
  const [mapErr, setMapErr] = useState(false);
  const [hits, setHits] = useState<CommentHit[]>([]);

  // Load the (heavy) commenter map once, in the background.
  useEffect(() => {
    let alive = true;
    fetch("/kiosk/data/commenters", { cache: "no-store" })
      .then((r) => r.json() as Promise<CommenterResp>)
      .then((d) => alive && (d.status === "ok" ? setMap(d) : setMapErr(true)))
      .catch(() => alive && setMapErr(true));
    return () => {
      alive = false;
    };
  }, []);

  const reqId = useRef(0);
  async function run(q: string) {
    const trimmed = q.trim();
    setQuery(trimmed);
    if (trimmed.length < 2) {
      ++reqId.current; // a search still on its way must not refill the cleared list
      setStatus("idle");
      setHits([]);
      return;
    }
    const id = ++reqId.current;
    setStatus("searching");
    try {
      const res = (await fetch(`/kiosk/find?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      }).then((r) => r.json())) as SearchResult;
      if (id !== reqId.current) return;
      setHits(res.comments ?? []);
    } catch {
      if (id !== reqId.current) return;
      setHits([]);
    }
    if (id === reqId.current) setStatus("done");
  }

  // Indices of map nodes whose display name matches the query.
  const highlight = useMemo(() => {
    if (!map || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    const exact: number[] = [];
    const partial: number[] = [];
    for (let i = 0; i < map.count; i++) {
      const name = (map.names[i] || "").toLowerCase();
      if (!name) continue;
      if (name === q) exact.push(i);
      else if (name.includes(q)) partial.push(i);
    }
    return exact.length > 0 ? exact : partial.slice(0, 40);
  }, [map, query]);

  // Distinct authors among the comment hits (the people we "found").
  const people = useMemo(() => {
    const seen = new Map<string, { name: string; channels: Set<string>; comments: number }>();
    for (const h of hits) {
      const key = h.author_channel_id ?? `name:${h.author_name}`;
      const cur = seen.get(key) ?? { name: h.author_name ?? "(anonym)", channels: new Set(), comments: 0 };
      if (h.channel_title) cur.channels.add(h.channel_title);
      cur.comments += 1;
      seen.set(key, cur);
    }
    return [...seen.values()].sort((a, b) => b.comments - a.comments);
  }, [hits]);

  return (
    <div className="k-page k-find-page">
      <div className="k-hero">
        <h1>Finde dich selbst</h1>
        <p>
          Tippe deinen YouTube-Namen ein. Wir suchen dich in {fmtShort(map?.count ?? null)} Personen, die bei
          mehreren dieser Kanäle kommentiert haben, und zeigen dich auf der Karte.
        </p>
      </div>

      <form
        className="k-search"
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
      >
        <input
          type="search"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            // emptied: the comments of whoever searched before must not stay on screen
            if (!e.target.value.trim()) run("");
          }}
          placeholder="Dein YouTube-Name…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button type="submit" disabled={status === "searching"}>
          {status === "searching" ? "Sucht …" : "Suchen"}
        </button>
      </form>

      {status === "done" && (
        <div className="k-find-result">
          {people.length === 0 && highlight.length === 0 ? (
            <p className="k-empty big">
              Keine Treffer für „{query}". Schreibt sich dein Name vielleicht anders? Probiere die genaue
              Schreibweise inkl. Groß-/Kleinschreibung-egal.
            </p>
          ) : (
            <>
              <div className="k-find-summary">
                {highlight.length > 0 ? (
                  <span className="hit">✦ Gefunden! Du bist auf der Karte hervorgehoben.</span>
                ) : (
                  <span className="hit dim">
                    Wir haben Kommentare gefunden, aber nur Personen mit Kommentaren bei mehreren Kanälen
                    erscheinen auf der Karte.
                  </span>
                )}
              </div>

              {people.slice(0, 6).map((p, i) => (
                <div className="k-person" key={i}>
                  <span className="k-person-name">{p.name}</span>
                  <span className="k-person-meta">
                    {fmtNum(p.comments)} Kommentare · {p.channels.size} Kanäle
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {map ? (
        <section className="k-card k-find-map">
          <div className="k-card-h"><span>Kommentar-Karte</span></div>
          <p className="k-card-note">
            Jeder Punkt ist eine Person, die bei mindestens {map.minChannels} der Kanäle kommentiert hat. Position =
            zwischen den Kanälen, bei denen sie aktiv ist; Farbe = Community.
          </p>
          <KioskCommenterMap data={map} highlight={highlight} />
        </section>
      ) : mapErr ? (
        <p className="k-empty">Die Karte wird noch berechnet. In ein paar Minuten noch einmal versuchen.</p>
      ) : (
        <p className="k-empty">Lade Kommentar-Karte …</p>
      )}

      {status === "done" && hits.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Deine Kommentare</span></div>
          <div className="k-comments">
            {hits.slice(0, 12).map((h) => (
              <Link className="k-comment k-comment-link" key={h.id} href={`/kiosk/v/${h.video_id}?tab=community`}>
                <div className="k-comment-top">
                  <span className="k-comment-author">{h.author_name ?? "(anonym)"}</span>
                  {h.like_count ? <span className="k-comment-likes">{fmtShort(h.like_count)} ♥</span> : null}
                </div>
                <div className="k-comment-text">{h.text}</div>
                <div className="k-comment-meta">
                  {h.channel_title ?? ""}{h.video_title ? ` · ${h.video_title}` : ""}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
