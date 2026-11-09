"use client";

// "Sponsoren unter der Lupe" — the per-brand deep-dive shown on the cross-channel
// Werbung tab. Each brand is one collapsible <details> card synthesised by the separate
// sponsor LLM pass (apps/worker/src/backfill-llm-sponsors.ts): community reception
// from every comment that names the brand, plus how the creators frame it. Client
// island so the list can be re-sorted (score / A–Z / sponsorings / comments).

import { useRef, useState } from "react";
import { fmtNum } from "@/lib/fmt";
import { SentimentBar } from "@/components/KioskCharts";
import type { SponsorInsight } from "@/lib/api";

type SortKey = "score" | "brand" | "sponsorships" | "comments";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "brand", label: "A–Z" },
  { key: "sponsorships", label: "Sponsorings" },
  { key: "comments", label: "Kommentare" },
];

function scoreOf(s: SponsorInsight): number {
  return typeof s.data?.overallScore === "number" ? s.data.overallScore : 0;
}

function sortSponsors(sponsors: SponsorInsight[], key: SortKey): SponsorInsight[] {
  const list = [...sponsors];
  switch (key) {
    case "brand":
      return list.sort((a, b) => a.brand.localeCompare(b.brand, "de"));
    case "sponsorships":
      return list.sort((a, b) => b.videosAnalyzed - a.videosAnalyzed || b.commentsAnalyzed - a.commentsAnalyzed);
    case "comments":
      return list.sort((a, b) => b.commentsAnalyzed - a.commentsAnalyzed || a.brand.localeCompare(b.brand, "de"));
    case "score":
    default:
      return list.sort((a, b) => scoreOf(b) - scoreOf(a) || b.commentsAnalyzed - a.commentsAnalyzed);
  }
}

const RECEPTION_LABEL: Record<string, string> = {
  "very positive": "sehr positiv",
  positive: "positiv",
  mixed: "gemischt",
  negative: "negativ",
  "very negative": "sehr negativ",
};
const PRICE_LABEL: Record<string, string> = {
  "too-expensive": "zu teuer",
  fair: "fair",
  cheap: "günstig",
  mixed: "gemischt",
  "not-discussed": "kein Thema",
};
const STANCE_LABEL: Record<string, string> = {
  favorable: "wohlwollend",
  critical: "kritisch",
  neutral: "neutral",
  mixed: "gemischt",
};
const DISCLOSURE_LABEL: Record<string, string> = {
  clear: "klar gekennzeichnet",
  vague: "vage gekennzeichnet",
  none: "nicht gekennzeichnet",
};
const PLACEMENT_LABEL: Record<string, string> = {
  "pre-roll": "Am Anfang",
  "mid-roll": "In der Mitte",
  integrated: "Eingebaut",
  "post-roll": "Am Ende",
  mixed: "Gemischt",
  unknown: "Unklar",
};

function receptionTone(r: string): string {
  if (r === "very positive" || r === "positive") return "var(--good)";
  if (r === "very negative" || r === "negative") return "var(--bad)";
  return "var(--secondary-text-color)";
}

function scoreTone(n: number): string {
  if (n >= 3) return "var(--good)";
  if (n <= -3) return "var(--bad)";
  return "var(--secondary-text-color)";
}

function ChipList({ title, items }: { title: string; items: string[] }) {
  // LLM output can mistype a field (e.g. a string instead of string[]); guard hard.
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div className="k-sp-block">
      <div className="k-sp-block-h">{title}</div>
      <div className="k-chips">
        {items.map((t, i) => (
          <span key={i} className="k-chip">{t}</span>
        ))}
      </div>
    </div>
  );
}

function SponsorCard({ s, full }: { s: SponsorInsight; full: boolean }) {
  // LLM output isn't guaranteed complete (DeepSeek occasionally drops fields), so
  // normalise with safe defaults — a single partial row must not crash the SSR page.
  const d = s.data ?? ({} as SponsorInsight["data"]);
  const c = d.community ?? ({} as SponsorInsight["data"]["community"]);
  const cr = d.creator ?? ({} as SponsorInsight["data"]["creator"]);
  const score = typeof d.overallScore === "number" ? d.overallScore : 0;
  const netRec = typeof c.netRecommendation === "number" ? c.netRecommendation : 0;
  const rawSplit = (c.sentimentSplit && typeof c.sentimentSplit === "object") ? c.sentimentSplit : null;
  const split = {
    positive: Number(rawSplit?.positive) || 0,
    neutral: Number(rawSplit?.neutral) || 0,
    negative: Number(rawSplit?.negative) || 0,
  };
  const standout = Array.isArray(c.standoutComments) ? c.standoutComments : [];
  return (
    <details className="k-sp-insight">
      <summary>
        <span className="k-sp-score" style={{ color: scoreTone(score), borderColor: scoreTone(score) }}>
          {score > 0 ? "+" : ""}{fmtNum(score)}<small> / 10</small>
        </span>
        <span className="k-sp-brand">{s.brand}</span>
        <span className="k-sp-reception" style={{ color: receptionTone(c.overallReception ?? "") }}>
          {RECEPTION_LABEL[c.overallReception] ?? c.overallReception ?? "–"}
        </span>
        <span className="k-sp-summary-meta">
          {fmtNum(s.commentsAnalyzed)} Kommentare · {fmtNum(s.videosAnalyzed)} Videos
        </span>
      </summary>

      <p className="k-sp-text">{d.summary}</p>

      <div className="k-sp-tiles">
        <div className="k-sp-tile">
          <div className="v" style={{ color: netRec > 0 ? "var(--good)" : netRec < 0 ? "var(--bad)" : undefined }}>
            {netRec > 0 ? "+" : ""}{fmtNum(Math.round(netRec * 5))} / 10
          </div>
          <div className="l">Weiterempfehlung</div>
        </div>
        <div className="k-sp-tile">
          <div className="v">{c.trustLevel ?? "–"} / 5</div>
          <div className="l">Vertrauen</div>
        </div>
        <div className="k-sp-tile">
          <div className="v">{c.skepticismLevel ?? "–"} / 5</div>
          <div className="l">Skepsis</div>
        </div>
        <div className="k-sp-tile">
          <div className="v">{PRICE_LABEL[c.priceSentiment] ?? c.priceSentiment ?? "–"}</div>
          <div className="l">Preis-Urteil</div>
        </div>
      </div>

      {full && (
      <>
      <div className="k-sp-block">
        <div className="k-sp-block-h">Stimmung in den Kommentaren</div>
        <SentimentBar
          positivePct={split.positive}
          neutralPct={split.neutral}
          negativePct={split.negative}
        />
      </div>

      <ChipList title="Was gelobt wird" items={c.praise} />
      <ChipList title="Worüber geklagt wird" items={c.complaints} />
      <ChipList title="Gemeldete Probleme" items={c.qualityIssues} />
      <ChipList title="Häufige Fragen" items={c.commonQuestions} />
      <ChipList title="Genannte Alternativen" items={c.competitorsMentioned} />

      {standout.length > 0 && (
        <div className="k-sp-block">
          <div className="k-sp-block-h">Markante Stimmen</div>
          <div className="k-sp-quotes">
            {standout.map((q, i) => (
              <blockquote key={i} className="k-sp-quote">{q}</blockquote>
            ))}
          </div>
        </div>
      )}

      {c.controversy && c.controversyNote && (
        <p className="k-sp-controversy">⚡ Umstritten: {c.controversyNote}</p>
      )}

      <div className="k-sp-block">
        <div className="k-sp-block-h">Wie die Creator werben</div>
        <div className="k-chips">
          <span className="k-chip">Haltung: {STANCE_LABEL[cr.stance] ?? cr.stance}</span>
          <span className="k-chip">{DISCLOSURE_LABEL[cr.disclosureQuality] ?? cr.disclosureQuality}</span>
          <span className="k-chip">Platzierung: {PLACEMENT_LABEL[cr.typicalPlacement] ?? cr.typicalPlacement}</span>
          <span className="k-chip">{cr.recurringSponsor ? "Stammsponsor" : "Einmalig"}</span>
        </div>
        {cr.adReadStyle && <p className="k-sp-text" style={{ marginTop: 10 }}>{cr.adReadStyle}</p>}
      </div>

      <ChipList title="Beworbene Produkte" items={cr.promotedProducts} />
      <ChipList title="Werbeversprechen" items={cr.claimsMade} />

      {d.audienceVsCreator && (
        <div className="k-sp-block">
          <div className="k-sp-block-h">Publikum vs. Creator</div>
          <p className="k-sp-text">{d.audienceVsCreator}</p>
        </div>
      )}
      </>
      )}

      {d.verdict && <p className="k-sp-verdict">{d.verdict}</p>}
    </details>
  );
}

export function SponsorInsights({ sponsors }: { sponsors: SponsorInsight[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [full, setFull] = useState(false);
  // the first few by the chosen order, more in steps on request (all of them run
  // for metres); "Weniger" jumps back to the top of the card
  const FIRST = 24;
  const [count, setCount] = useState(FIRST);
  const topRef = useRef<HTMLElement>(null);
  if (sponsors.length === 0) return null;
  const sorted = sortSponsors(sponsors, sortKey);
  const shown = sorted.slice(0, count);
  return (
    <section className="k-card" ref={topRef}>
      <div className="k-card-h">
        <span>Sponsoren unter der Lupe</span>
        <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(sponsors.length)} Marken</span>
      </div>
      <p className="k-card-note">
        Für jede Marke eine eigene KI-Auswertung: wie die Community auf den Sponsor reagiert (aus allen
        Kommentaren, die ihn beim Namen nennen) und wie die Creator ihn bewerben. Antippen klappt die Marke auf.
      </p>
      <div className="k-sortbar">
        <span className="k-sortbar-label">Sortieren:</span>
        {SORTS.map((o) => (
          <button
            type="button"
            key={o.key}
            className={`k-sortbtn ${sortKey === o.key ? "active" : ""}`}
            aria-pressed={sortKey === o.key}
            onClick={() => setSortKey(o.key)}
          >
            {o.label}
          </button>
        ))}
        <span className="k-sortbar-label" style={{ marginLeft: "auto" }}>Ansicht:</span>
        <button
          type="button"
          className={`k-sortbtn ${!full ? "active" : ""}`}
          aria-pressed={!full}
          onClick={() => setFull(false)}
        >
          Kompakt
        </button>
        <button
          type="button"
          className={`k-sortbtn ${full ? "active" : ""}`}
          aria-pressed={full}
          onClick={() => setFull(true)}
        >
          Alle Daten
        </button>
      </div>
      <div className="k-sp-insights">
        {shown.map((s) => (
          <SponsorCard key={s.brand} s={s} full={full} />
        ))}
      </div>
      {sorted.length > FIRST && (
        <div className="k-more-row">
          {count < sorted.length && (
            <button type="button" className="k-more" onClick={() => setCount((c) => c + FIRST)}>
              {fmtNum(Math.min(FIRST, sorted.length - count))} weitere von {fmtNum(sorted.length)} zeigen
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
    </section>
  );
}
