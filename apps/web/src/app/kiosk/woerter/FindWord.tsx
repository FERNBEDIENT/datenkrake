"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { KeywordGraph, KeywordResp, SearchResult, CommentHit, TranscriptHit } from "@/lib/api";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { KioskKeywordMap } from "./KioskKeywordMap";

type Status = "idle" | "searching" | "done";

export function FindWord({ initial = "" }: { initial?: string }) {
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [map, setMap] = useState<KeywordGraph | null>(null);
  const [mapErr, setMapErr] = useState(false);
  const [comments, setComments] = useState<CommentHit[]>([]);
  const [transcripts, setTranscripts] = useState<TranscriptHit[]>([]);

  // Load the (heavy) keyword map once, in the background.
  useEffect(() => {
    let alive = true;
    fetch("/kiosk/data/keywords", { cache: "no-store" })
      .then((r) => r.json() as Promise<KeywordResp>)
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
      setComments([]);
      setTranscripts([]);
      return;
    }
    const id = ++reqId.current;
    setStatus("searching");
    try {
      const res = (await fetch(`/kiosk/find-word?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      }).then((r) => r.json())) as SearchResult;
      if (id !== reqId.current) return;
      setComments(res.comments ?? []);
      setTranscripts(res.transcripts ?? []);
    } catch {
      if (id !== reqId.current) return;
      setComments([]);
      setTranscripts([]);
    }
    if (id === reqId.current) setStatus("done");
  }

  // A word handed in through the URL is searched right away.
  useEffect(() => {
    if (initial.length >= 2) run(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Indices of map nodes whose term matches the query (exact first, else prefix/substring).
  const highlight = useMemo(() => {
    if (!map || query.trim().length < 2) return [];
    const q = query.trim().toLowerCase();
    const exact: number[] = [];
    const prefix: number[] = [];
    const partial: number[] = [];
    for (let i = 0; i < map.count; i++) {
      const t = (map.terms[i] || "").toLowerCase();
      if (!t) continue;
      if (t === q) exact.push(i);
      else if (t.startsWith(q)) prefix.push(i);
      else if (t.includes(q)) partial.push(i);
    }
    if (exact.length > 0) return exact;
    if (prefix.length > 0) return prefix.slice(0, 40);
    return partial.slice(0, 40);
  }, [map, query]);

  // The cohort the top match belongs to, for the result summary.
  const matchCohort = useMemo(() => {
    if (!map || highlight.length === 0) return null;
    const c = map.cl[highlight[0]!]!;
    return map.cohorts.find((co) => co.id === c) ?? null;
  }, [map, highlight]);

  return (
    <div className="k-page k-find-page">
      <div className="k-hero">
        <h1>Finde ein Wort</h1>
        <p>
          Tippe ein Wort ein, z. B. einen Produktnamen, eine Marke oder ein Thema. Wir suchen es in{" "}
          {fmtShort(map?.count ?? null)} wichtigen Wörtern aus Titeln, Transkripten und Kommentaren und zeigen, wo
          es auf der Karte sitzt.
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
            // emptied (keyboard's clear key, the field's ×): the old results go too
            if (!e.target.value.trim()) run("");
          }}
          placeholder="Ein Wort … (z. B. Matter, Hue, Akku)"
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
          {highlight.length === 0 && comments.length === 0 && transcripts.length === 0 ? (
            <p className="k-empty big">
              Keine Treffer für „{query}". Vielleicht kommt das Wort zu selten vor, um auf der Karte zu landen.
              Probiere eine andere Schreibweise.
            </p>
          ) : (
            <div className="k-find-summary">
              {highlight.length > 0 ? (
                <span className="hit">
                  ✦ Gefunden! Auf der Karte hervorgehoben
                  {matchCohort ? ` (Kohorte „${matchCohort.label}")` : ""}.
                </span>
              ) : (
                <span className="hit dim">
                  Wir haben Erwähnungen gefunden, aber das Wort kommt zu selten vor, um einen eigenen Punkt auf der
                  Karte zu bekommen.
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {map ? (
        <section className="k-card k-find-map">
          <div className="k-card-h"><span>Wörter-Karte</span></div>
          <p className="k-card-note">
            Jeder Punkt ist ein wichtiges Wort. Position = zwischen den Kanälen, die es benutzen; Farbe = Kohorte.
            Wörter unter {map.minDocs} Dokumenten sind ausgeblendet.
          </p>
          <KioskKeywordMap data={map} highlight={highlight} />
        </section>
      ) : mapErr ? (
        <p className="k-empty">Die Karte wird noch berechnet. Bitte in ein paar Minuten erneut versuchen.</p>
      ) : (
        <p className="k-empty">Lade Wörter-Karte …</p>
      )}

      {status === "done" && transcripts.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>So fällt das Wort in Videos</span></div>
          <div className="k-comments">
            {transcripts.slice(0, 8).map((t, i) => (
              <Link className="k-comment k-comment-link" key={i} href={`/kiosk/v/${t.video_id}?tab=inhalt`}>
                <div className="k-comment-text">…{t.text}…</div>
                <div className="k-comment-meta">
                  {t.channel_title ?? ""}{t.video_title ? ` · ${t.video_title}` : ""}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {status === "done" && comments.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>In Kommentaren</span></div>
          <div className="k-comments">
            {comments.slice(0, 8).map((h) => (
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

      {map && status !== "done" && (
        <section className="k-card">
          <div className="k-card-h"><span>Die Kohorten</span></div>
          <div className="k-chips">
            {map.cohorts.map((co) => (
              <span
                key={co.id}
                className="k-chip"
                style={{ borderColor: map.palette[co.id % map.palette.length] ?? "#cfb88c" }}
              >
                {co.label}
              </span>
            ))}
          </div>
          <p className="k-card-note">{fmtNum(map.count)} Wörter in {map.cohorts.length} Kohorten.</p>
        </section>
      )}
    </div>
  );
}
