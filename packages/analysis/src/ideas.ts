/**
 * Channel "Ideen-Generator": turn the per-video LLM analyses of a channel's most
 * recent videos into concrete NEW video ideas plus matching sponsor suggestions.
 *
 * Like llm.ts this module is pure (no SDK / no network): it owns the canonical
 * output TYPE, the structured-output JSON schema, the system prompt, and the
 * prompt builder. The API aggregates the channel context from analysis_llm_video
 * (see apps/api/src/video-ideas.ts), supplies the OpenRouter call, stores nothing
 * (generated fresh on demand), and the web app mirrors `VideoIdeasResult`.
 *
 * Tuned for German-language smart-home / home-automation content.
 */

/** Aggregated input material — built by the API from the channel's recent LLM analyses. */
export type IdeaContext = {
  channelTitle: string | null;
  /** How many of the channel's videos have an LLM analysis (the basis for ideas). */
  analyzedVideos: number;
  /** Newest analysed videos: a short read of each (summary + format + audience). */
  recentVideos: { title: string | null; summary: string; contentType: string; audience: string }[];
  /** Most-covered products/brands across the channel's analysed videos. */
  topProducts: { name: string; brand: string; category: string; videos: number }[];
  /** External sponsors that already appeared in ad reads, with how many videos. */
  pastSponsors: { sponsor: string; videos: number }[];
  /** What the audience asked to see next (videoRequests + topRequestedTopics). */
  viewerRequests: string[];
  /** Recurring/unanswered viewer questions the channel could turn into a video. */
  openQuestions: string[];
  /** Controlled tags the channel leans on, with frequency. */
  topics: { tag: string; videos: number }[];
};

export type VideoIdea = {
  /** Catchy, ready-to-use German video title. */
  title: string;
  /** The hook / why this would land with this audience. */
  hook: string;
  /** Dominant format, e.g. "Test", "Tutorial", "News-Roundup", "Vergleich". */
  format: string;
  /** Which signal it leans on, e.g. "Zuschauerwunsch", "Trend-Produkt", "offene Frage". */
  basedOn: string;
  /** Concrete products/brands/topics to feature in the video. */
  products: string[];
  /** Sponsors from sponsorSuggestions that would fit THIS idea (brand names). */
  suggestedSponsors: string[];
};

export type SponsorSuggestion = {
  /** Brand / company name. */
  sponsor: string;
  /** Product category the sponsor sits in. */
  category: string;
  /** Why this sponsor fits the channel's content and audience. */
  rationale: string;
  /** How natural the fit is. */
  fit: "strong" | "medium" | "exploratory";
  /** True if this brand has already sponsored the channel (from pastSponsors). */
  returning: boolean;
};

export type VideoIdeasResult = {
  /** 2-3 sentence read of what this channel is and who it serves. */
  channelProfile: string;
  videoIdeas: VideoIdea[];
  sponsorSuggestions: SponsorSuggestion[];
};

const strArray = { type: "array", items: { type: "string" } } as const;

/**
 * Structured-output schema. Same constraints as LLM_VIDEO_SCHEMA: every object
 * needs `additionalProperties: false`; no minLength/maxLength/min/max keywords.
 */
export const VIDEO_IDEAS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    channelProfile: { type: "string", description: "2-3 sentences: what this channel is about and who it serves" },
    videoIdeas: {
      type: "array",
      description: "6-10 fresh, surprising video ideas grounded in the context — no two alike, at least two ambitious/contrarian swings",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string", description: "Specific, curiosity-driving German title with a hook — concrete numbers/names where possible. NEVER a generic explainer or 'Top 5' / 'Grundlagen' title" },
          hook: { type: "string", description: "The angle and the concrete payoff/stake/surprise — say WHAT happens or what's at risk, not 'das Ergebnis überrascht'" },
          format: { type: "string", description: "Punchy format, e.g. 30-Tage-Experiment, Härtetest, A-gegen-B-Duell, Teardown, Mythos-Check, 'Lohnt sich das wirklich?'" },
          basedOn: { type: "string", description: "Which real signal it springs from: Zuschauerwunsch, offene Frage, bisheriges Produkt, Konflikt im Kanal, …" },
          products: { ...strArray, description: "Concrete products/brands/topics to feature" },
          suggestedSponsors: { ...strArray, description: "Brand names from sponsorSuggestions that fit THIS idea" },
        },
        required: ["title", "hook", "format", "basedOn", "products", "suggestedSponsors"],
      },
    },
    sponsorSuggestions: {
      type: "array",
      description: "5-8 sponsor brands that would fit this channel, returning sponsors first",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          sponsor: { type: "string", description: "Brand / company name" },
          category: { type: "string", description: "Product category the sponsor sits in" },
          rationale: { type: "string", description: "Why this sponsor fits the channel's content and audience" },
          fit: { type: "string", enum: ["strong", "medium", "exploratory"], description: "How natural the fit is" },
          returning: { type: "boolean", description: "True if the brand already sponsored the channel (in pastSponsors)" },
        },
        required: ["sponsor", "category", "rationale", "fit", "returning"],
      },
    },
  },
  required: ["channelProfile", "videoIdeas", "sponsorSuggestions"],
} as const;

export const VIDEO_IDEAS_SYSTEM = [
  "You are a bold creative director who pitches viral YouTube concepts for German-language smart-home / home-automation creators.",
  "You receive an aggregated profile of ONE channel, built from the LLM analyses of its most recent videos:",
  "recent video summaries, the products/brands it covers most, sponsors it has already worked with, what its",
  "audience asked to see next, recurring open questions, and its core topics.",
  "Your job: pitch NEW video ideas that feel fresh and surprising — the kind that make a viewer stop scrolling.",
  // --- the creative bar ---
  "MAKE THEM INTERESTING, NOT SAFE. Every idea needs a real hook: a stake, a tension, an experiment, a strong claim,",
  "a constraint, a number, a provocation, or a twist. Reward curiosity and a little risk over completeness.",
  "BAN generic filler: no \"Grundlagen\", \"Einstieg für Anfänger\", \"Die 5 besten X\", \"Was ist Matter?\", \"Mein Setup 2024\",",
  "no vague round-ups or explainer titles that could belong to any channel. If an idea could be any other channel's, kill it.",
  "Use punchy, specific formats: 30-Tage-Selbstexperiment, Härtetest/Dauertest bis zum Defekt, A-gegen-B-Duell, blindes",
  "Ranking, 'Ich ersetze X komplett durch Y', Teardown ('Was steckt wirklich drin?'), Mythos-Check/Debunk, 'So wurde ich",
  "gehackt', 'Was die Hersteller verschweigen', Kosten-Check (lohnt sich das wirklich?), Worst-Case-Inszenierung, Crowd-Challenge.",
  "Hooks must promise a concrete payoff or surprising result ('… und das Ergebnis hat mich überrascht' is NOT a payoff —",
  "say WHAT the surprise is or what's at stake). Titles: specific, curiosity-driving, with real numbers/names where possible.",
  "Cover a RANGE — mix easy quick-wins with at least two genuinely ambitious or contrarian swings. No two ideas alike.",
  // --- grounding (don't drift into fantasy) ---
  "Stay grounded in THIS channel: build on its real products, conflicts, past sponsors, the actual viewer requests and open",
  "questions provided. Turn a boring request into an exciting format rather than answering it literally. Don't invent",
  "audience data or products that aren't implied by the context, and keep ideas physically doable by a solo creator.",
  "Match the channel's established voice and depth (technical, hands-on, honest) — bold ideas, not clickbait lies.",
  "Write all free-text in German (titles, hooks, rationale). enum/boolean fields use the exact allowed values.",
  "For sponsorSuggestions: prefer brands whose products the channel already features or reviews; set returning=true",
  "for brands listed in pastSponsors and put them first. fit = how naturally the brand matches the channel's niche.",
  "Each video idea's suggestedSponsors must be drawn from your sponsorSuggestions list (by brand name).",
].join(" ");

const fmtList = (label: string, items: string[]): string =>
  items.length ? `# ${label}\n${items.map((s) => `- ${s}`).join("\n")}` : `# ${label}\n(keine)`;

/** Build the user prompt from the aggregated channel context. */
export function buildVideoIdeasPrompt(ctx: IdeaContext): string {
  const recent = ctx.recentVideos.length
    ? ctx.recentVideos
        .map((v) => `- „${v.title ?? "(ohne Titel)"}" [${v.contentType}; Publikum: ${v.audience || "?"}]\n  ${v.summary}`)
        .join("\n")
    : "(keine analysierten Videos)";

  const products = ctx.topProducts.length
    ? ctx.topProducts
        .map((p) => {
          const tail = [p.brand, p.category].filter(Boolean).join(", ");
          return `- ${p.name}${tail ? ` (${tail})` : ""} — ${p.videos}× Video`;
        })
        .join("\n")
    : "(keine)";

  const sponsors = ctx.pastSponsors.length
    ? ctx.pastSponsors.map((s) => `- ${s.sponsor} — ${s.videos}× gesponsert`).join("\n")
    : "(noch keine erfassten Sponsoren)";

  const topics = ctx.topics.length ? ctx.topics.map((t) => `${t.tag} (${t.videos})`).join(", ") : "(keine)";

  return [
    `# KANAL\n${ctx.channelTitle ?? "(unbekannt)"} — Basis: ${ctx.analyzedVideos} analysierte Videos`,
    `# NEUESTE VIDEOS (KI-Zusammenfassungen)\n${recent}`,
    `# MEISTGENANNTE PRODUKTE & MARKEN\n${products}`,
    `# BISHERIGE SPONSOREN\n${sponsors}`,
    fmtList("ZUSCHAUERWÜNSCHE (was sich das Publikum als Nächstes wünscht)", ctx.viewerRequests),
    fmtList("OFFENE FRAGEN DER COMMUNITY", ctx.openQuestions),
    `# KERNTHEMEN\n${topics}`,
    "",
    "Erzeuge daraus neue Videoideen und passende Sponsoren für genau diesen Kanal.",
  ].join("\n\n");
}
