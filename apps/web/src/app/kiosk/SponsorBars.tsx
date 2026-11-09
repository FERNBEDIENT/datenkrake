"use client";

// Interactive "Größte Sponsoren" leaderboard. Same horizontal bars as HBars, but
// each row is a button: tapping a sponsor expands the compact LLM deep-dive card
// (the same "short" card as Unter der Lupe) DIRECTLY beneath that row. Pure client
// state — everything rides along in the sponsors payload.

import { Fragment, useRef, useState } from "react";
import { fmtNum } from "@/lib/fmt";
import type { SponsorAgg } from "@/lib/api";
import { ExampleVideoGrid } from "./ExampleVideoGrid";

// LLM sponsor deep-dive verdict, on the -10..10 overallScore scale.
function scoreColor(s: number): string {
  if (s >= 3) return "var(--good)";
  if (s <= -3) return "var(--bad)";
  return "var(--secondary-text-color)";
}
const RECEPTION_DE: Record<string, string> = {
  "very positive": "sehr positiv",
  positive: "positiv",
  mixed: "gemischt",
  negative: "negativ",
  "very negative": "sehr negativ",
};
const PRICE_DE: Record<string, string> = {
  "too-expensive": "zu teuer",
  fair: "fair",
  cheap: "günstig",
  mixed: "gemischt",
  "not-discussed": "kein Thema",
};

// Compact deep-dive card beneath a tapped sponsor — mirrors the Kompakt view of
// "Unter der Lupe": score + reception, summary, the four community tiles, verdict.
function SponsorDetail({ s }: { s: SponsorAgg }) {
  const llm = s.llm;
  return (
    <div className="k-sponsor-detail">
      <p className="k-card-note" style={{ marginTop: 0 }}>
        {s.sponsor} · {fmtNum(s.videos)} Videos, {fmtNum(s.adReads)} Werbeblöcke
      </p>
      {!llm ? (
        <p className="k-card-note" style={{ margin: "6px 0 0" }}>Noch keine KI-Tiefenanalyse für diese Marke.</p>
      ) : (
        <>
          {llm.score != null && (
            <p className="k-card-note" style={{ margin: "6px 0 0" }}>
              KI-Sponsor-Score:{" "}
              <strong style={{ color: scoreColor(llm.score) }}>
                {llm.score > 0 ? "+" : ""}{fmtNum(llm.score)} / 10
              </strong>{" "}
              <span style={{ opacity: 0.7 }}>
                ({llm.reception ? RECEPTION_DE[llm.reception] ?? llm.reception : "Skala −10…+10"})
              </span>
            </p>
          )}
          {llm.summary && <p className="k-sp-text">{llm.summary}</p>}
          <div className="k-sp-tiles">
            <div className="k-sp-tile">
              <div
                className="v"
                style={{ color: (llm.netRecommendation ?? 0) > 0 ? "var(--good)" : (llm.netRecommendation ?? 0) < 0 ? "var(--bad)" : undefined }}
              >
                {llm.netRecommendation == null
                  ? "–"
                  : `${llm.netRecommendation > 0 ? "+" : ""}${fmtNum(Math.round(llm.netRecommendation * 5))} / 10`}
              </div>
              <div className="l">Weiterempfehlung</div>
            </div>
            <div className="k-sp-tile">
              <div className="v">{llm.trustLevel ?? "–"} / 5</div>
              <div className="l">Vertrauen</div>
            </div>
            <div className="k-sp-tile">
              <div className="v">{llm.skepticismLevel ?? "–"} / 5</div>
              <div className="l">Skepsis</div>
            </div>
            <div className="k-sp-tile">
              <div className="v">{llm.priceSentiment ? PRICE_DE[llm.priceSentiment] ?? llm.priceSentiment : "–"}</div>
              <div className="l">Preis-Urteil</div>
            </div>
          </div>
          {llm.verdict && <p className="k-sp-verdict">{llm.verdict}</p>}
        </>
      )}
      {s.examples.length > 0 && (
        <div className="k-intent-examples">
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>
            Videos mit {s.sponsor} als Sponsor, die meistgesehenen zuerst:
          </p>
          <ExampleVideoGrid videos={s.examples} />
        </div>
      )}
    </div>
  );
}

// The list starts with the biggest sponsors only; hundreds of rows make the page so long
// that nobody at the screen reaches what comes after it. More come in steps, and
// "Weniger" jumps back to the top of the list. Search always looks at all.
const FIRST = 20;

export function SponsorBars({ sponsors }: { sponsors: SponsorAgg[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(FIRST);
  const topRef = useRef<HTMLInputElement>(null);
  // Bar widths stay absolute (scaled to the busiest sponsor overall), not to the
  // filtered subset, so a search doesn't rescale the bars.
  const max = Math.max(1, ...sponsors.map((s) => s.videos));
  const q = query.trim().toLowerCase();
  const shown = q
    ? sponsors.filter((s) => s.sponsor.toLowerCase().includes(q))
    : sponsors.slice(0, count);

  return (
    <>
      <input
        ref={topRef}
        type="search"
        className="k-sp-search"
        placeholder={`Sponsor suchen … (${fmtNum(sponsors.length)})`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Sponsor suchen"
      />
      <div className="k-bars">
        {shown.map((s) => {
          const on = selected === s.sponsor;
          return (
            <Fragment key={s.sponsor}>
              <button
                type="button"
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
              {on && <SponsorDetail s={s} />}
            </Fragment>
          );
        })}
      </div>
      {!q && sponsors.length > FIRST && (
        <div className="k-more-row">
          {count < sponsors.length && (
            <button type="button" className="k-more" onClick={() => setCount((c) => c + FIRST)}>
              {fmtNum(Math.min(FIRST, sponsors.length - count))} weitere von {fmtNum(sponsors.length)} zeigen
            </button>
          )}
          {count > FIRST && (
            <button
              type="button"
              className="k-more"
              onClick={() => {
                setCount(FIRST);
                topRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
              }}
            >
              Weniger zeigen
            </button>
          )}
        </div>
      )}

      {shown.length === 0 && (
        <p className="k-empty">Keine Sponsoren gefunden für „{query}“.</p>
      )}

      {shown.length > 0 && selected == null && (
        <p className="k-card-note" style={{ margin: "10px 0 0" }}>
          Sponsor antippen für die KI-Kurzanalyse und die Videos, in denen diese Marke wirbt.
        </p>
      )}
    </>
  );
}
