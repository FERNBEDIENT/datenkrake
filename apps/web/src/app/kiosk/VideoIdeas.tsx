"use client";

// Channel "Ideen-Generator". One button: it asks the API to roll up the channel's
// recent KI-Analysen (Zusammenfassungen, Produkte, bisherige Sponsoren, Zuschauer-
// wünsche, offene Fragen) and have OpenRouter propose fresh video ideas + passende
// Sponsoren. Generated live on each click — nothing is stored. The POST is proxied
// through /kiosk/c/<id>/ideas because the browser can't reach the internal API.

import { useState } from "react";
import type { VideoIdeasResp, VideoIdeasResult, SponsorSuggestion } from "@/lib/api";

const FIT_LABEL: Record<SponsorSuggestion["fit"], string> = {
  strong: "starke Passung",
  medium: "mittlere Passung",
  exploratory: "explorativ",
};

function SponsorCard({ s }: { s: SponsorSuggestion }) {
  return (
    <div className={`k-idea-sponsor fit-${s.fit}`}>
      <div className="k-idea-sponsor-h">
        <span className="k-idea-sponsor-name">{s.sponsor}</span>
        <span className="k-idea-sponsor-fit">{FIT_LABEL[s.fit] ?? s.fit}</span>
      </div>
      <div className="k-idea-sponsor-meta">
        {s.category}
        {s.returning ? " · bereits Sponsor" : ""}
      </div>
      <p className="k-idea-sponsor-why">{s.rationale}</p>
    </div>
  );
}

function Results({ data }: { data: Extract<VideoIdeasResp, { status: "ok" }> }) {
  const r: VideoIdeasResult = data.result;
  return (
    <>
      <section className="k-card">
        <div className="k-card-h"><span>Kanal-Profil</span></div>
        <p className="k-idea-profile">{r.channelProfile}</p>
        <p className="k-card-note" style={{ margin: "12px 0 0" }}>
          Basis: {data.analyzedVideos} analysierte Videos · {data.basedOn.viewerRequests} Zuschauerwünsche ·
          {" "}{data.basedOn.openQuestions} offene Fragen · {data.basedOn.pastSponsors} bisherige Sponsoren ·
          {" "}Modell {data.model}
        </p>
      </section>

      <section className="k-card">
        <div className="k-card-h">
          <span>Videoideen</span>
          <span className="k-card-note" style={{ margin: 0 }}>{r.videoIdeas.length} Vorschläge</span>
        </div>
        {r.videoIdeas.length === 0 ? (
          <p className="k-empty">Keine Ideen erzeugt.</p>
        ) : (
          <div className="k-idea-list">
            {r.videoIdeas.map((idea, i) => (
              <div className="k-idea-card" key={i}>
                <div className="k-idea-card-h">
                  <span className="k-idea-num">{i + 1}</span>
                  <h3 className="k-idea-title">{idea.title}</h3>
                  <span className="k-idea-format">{idea.format}</span>
                </div>
                <p className="k-idea-hook">{idea.hook}</p>
                <div className="k-idea-tags">
                  <span className="k-idea-basedon">{idea.basedOn}</span>
                  {idea.products.map((p, j) => (
                    <span className="k-chip" key={`p${j}`}>{p}</span>
                  ))}
                </div>
                {idea.suggestedSponsors.length > 0 && (
                  <div className="k-idea-sponsorrow">
                    <span className="k-idea-sponsorrow-l">Sponsor-Idee:</span>
                    {idea.suggestedSponsors.map((s, j) => (
                      <span className="k-chip k-chip-sponsor" key={`s${j}`}>{s}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="k-card">
        <div className="k-card-h">
          <span>Passende Sponsoren</span>
          <span className="k-card-note" style={{ margin: 0 }}>{r.sponsorSuggestions.length} Marken</span>
        </div>
        {r.sponsorSuggestions.length === 0 ? (
          <p className="k-empty">Keine Sponsoren vorgeschlagen.</p>
        ) : (
          <div className="k-idea-sponsorgrid">
            {r.sponsorSuggestions.map((s, i) => (
              <SponsorCard s={s} key={i} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export function VideoIdeas({ channelId, analyzedVideos }: { channelId: string; analyzedVideos: number }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [data, setData] = useState<Extract<VideoIdeasResp, { status: "ok" }> | null>(null);
  const [error, setError] = useState<string>("");

  async function generate() {
    setState("loading");
    setError("");
    try {
      const res = await fetch(`/kiosk/c/${encodeURIComponent(channelId)}/ideas`, { method: "POST" });
      // The body can be empty or non-JSON if something upstream broke — parse safely
      // so the UI shows a real message instead of crashing on JSON.parse.
      const text = await res.text();
      let json: VideoIdeasResp | null = null;
      try {
        json = text ? (JSON.parse(text) as VideoIdeasResp) : null;
      } catch {
        json = null;
      }
      if (!json) {
        setError("Die Ideen lassen sich gerade nicht erzeugen. Bitte später noch einmal versuchen.");
        setState("error");
        return;
      }
      if (json.status === "ok") {
        setData(json);
        setState("done");
      } else if (json.status === "not_ready") {
        setError("Für diesen Kanal liegen noch keine KI-Analysen vor, also gibt es keine Datenbasis für Ideen.");
        setState("error");
      } else {
        // the API's reason is meant for the operator (e.g. a missing key), not the visitor
        setError("Die Ideen lassen sich gerade nicht erzeugen. Bitte später noch einmal versuchen.");
        setState("error");
      }
    } catch {
      setError("Die Ideen lassen sich gerade nicht erzeugen. Bitte später noch einmal versuchen.");
      setState("error");
    }
  }

  const noBasis = analyzedVideos === 0;

  return (
    <>
      <section className="k-card">
        <div className="k-card-h"><span>Ideen-Generator</span></div>
        <p className="k-card-note">
          Grundlage sind die KI-Analysen der neuesten Videos dieses Kanals: Zusammenfassungen, meistgenannte
          Produkte, bisherige Sponsoren, Zuschauerwünsche und offene Fragen. Daraus schlägt die KI neue
          Videoideen und passende Sponsoren vor. Jeder Tipp erzeugt einen frischen Satz.
        </p>
        <div className="k-idea-launch">
          <button
            type="button"
            className="k-quiz-btn k-idea-btn"
            onClick={generate}
            disabled={state === "loading" || noBasis}
          >
            {state === "loading"
              ? "Generiere Ideen…"
              : state === "done"
                ? "Neue Ideen generieren"
                : "Ideen generieren"}
          </button>
          <span className="k-card-note" style={{ margin: 0 }}>
            {noBasis
              ? "Noch keine analysierten Videos für diesen Kanal."
              : `Datenbasis: ${analyzedVideos} analysierte Videos`}
          </span>
        </div>
        {state === "loading" && (
          <p className="k-card-note" style={{ margin: "14px 0 0" }}>
            Die KI liest die letzten Analysen und denkt sich Formate aus. Das dauert ein paar Sekunden.
          </p>
        )}
        {state === "error" && <p className="k-idea-error">{error}</p>}
      </section>

      {state === "done" && data && <Results data={data} />}
    </>
  );
}
