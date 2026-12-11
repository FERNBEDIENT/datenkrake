// -----------------------------------------------------------------------------
// Sponsor deep-dive LLM pass (separate from the per-video pass in llm.ts).
//
// Unit of analysis: ONE sponsor brand. The runner seeds the brand list from the
// external ad reads of the biggest channels' first-pass analyses, then for each
// brand collects:
//   - the ad-read VIDEOS it appears in (title / channel / description / product),
//   - EVERY comment across all tracked channels whose text names the brand.
// The model synthesises a community-reception + creator-framing profile. Community
// fields are grounded in the comments; creator fields in the videos/descriptions.
//
// Output is German free-text (matching the source); enum/number fields use the
// exact allowed values. Mirrors the schema conventions of LLM_VIDEO_SCHEMA:
// every object has additionalProperties:false and no min/max keywords.
// -----------------------------------------------------------------------------

export type LlmSponsorAnalysis = {
  /**
   * Final overall verdict on the sponsor, -10 (community rejects it / poor sponsor)
   * .. 0 (genuinely mixed) .. +10 (community embraces it / exemplary sponsor).
   * Weighs reception, trust vs. skepticism, complaints, and disclosure honesty.
   */
  overallScore: number;
  /** 2-4 sentence synthesis of how this brand is received and promoted. */
  summary: string;
  community: {
    overallReception: "very positive" | "positive" | "mixed" | "negative" | "very negative";
    /** Approximate comment sentiment split as percentages (should sum to ~100). */
    sentimentSplit: { positive: number; neutral: number; negative: number };
    /** How much commenters trust / endorse the brand, 0 (none) .. 5 (strong). */
    trustLevel: number;
    /** How much doubt / criticism commenters voice toward the brand, 0 .. 5. */
    skepticismLevel: number;
    /** Net "would recommend" tilt from the comments, -2 (avoid) .. 2 (strongly). */
    netRecommendation: number;
    priceSentiment: "too-expensive" | "fair" | "cheap" | "mixed" | "not-discussed";
    /** Recurring positive themes from the comments. */
    praise: string[];
    /** Recurring complaint themes from the comments. */
    complaints: string[];
    /** Concrete defects / problems commenters report. */
    qualityIssues: string[];
    /** Questions commenters repeatedly ask about the brand. */
    commonQuestions: string[];
    /** Rival brands commenters bring up as alternatives. */
    competitorsMentioned: string[];
    /** Verbatim, representative comment quotes. */
    standoutComments: string[];
    /** Comment section shows notable disagreement / controversy about the brand. */
    controversy: boolean;
    controversyNote: string;
  };
  creator: {
    /** The creators' apparent stance toward the brand across the ad reads. */
    stance: "favorable" | "critical" | "neutral" | "mixed";
    /** How openly the paid relationship is disclosed. */
    disclosureQuality: "clear" | "vague" | "none";
    /** Products / models the creators promoted for this brand. */
    promotedProducts: string[];
    /** Specific claims the creators made about the brand/product. */
    claimsMade: string[];
    typicalPlacement: "pre-roll" | "mid-roll" | "integrated" | "post-roll" | "mixed" | "unknown";
    /** True if the brand sponsors repeatedly rather than as a one-off. */
    recurringSponsor: boolean;
    /** Brief description of how the ad reads are typically delivered. */
    adReadStyle: string;
  };
  /** Do the viewers agree with how the creators frame the brand? */
  audienceVsCreator: string;
  /** One-line takeaway. */
  verdict: string;
  /**
   * Indices (into the numbered COMMENTS list in the prompt, the [#n] markers) of the
   * most representative POSITIVE comments about the brand — the model's pick, most
   * impactful first. The job resolves these back to real comment rows.
   */
  positiveCommentRefs: number[];
  /** Same, for the most representative NEGATIVE comments. */
  negativeCommentRefs: number[];
};

const strArray = { type: "array", items: { type: "string" } } as const;
const score0to5 = { type: "integer", enum: [0, 1, 2, 3, 4, 5] } as const;
const sentimentScore = { type: "integer", enum: [-2, -1, 0, 1, 2] } as const;
const scoreNeg10to10 = { type: "integer", enum: Array.from({ length: 21 }, (_, i) => i - 10) } as const;

export const LLM_SPONSOR_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallScore: {
      ...scoreNeg10to10,
      description:
        "FINAL overall sponsor verdict, -10 (community rejects it / bad sponsor) .. 0 (genuinely mixed) .. +10 (community embraces it / exemplary sponsor). Weigh community reception, trust vs skepticism, net recommendation, complaints/quality issues, and how honestly the creators disclose and frame the brand.",
    },
    summary: { type: "string", description: "2-4 sentence synthesis of reception + how the brand is promoted" },
    community: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallReception: {
          type: "string",
          enum: ["very positive", "positive", "mixed", "negative", "very negative"],
          description: "Overall community reception of the brand, from the comments",
        },
        sentimentSplit: {
          type: "object",
          additionalProperties: false,
          properties: {
            positive: { type: "integer", description: "% of brand-related comments that are positive" },
            neutral: { type: "integer", description: "% neutral" },
            negative: { type: "integer", description: "% negative" },
          },
          required: ["positive", "neutral", "negative"],
        },
        trustLevel: { ...score0to5, description: "How much commenters trust/endorse the brand: 0 none .. 5 strong" },
        skepticismLevel: { ...score0to5, description: "How much doubt/criticism toward the brand: 0 none .. 5 strong" },
        netRecommendation: { ...sentimentScore, description: "Net would-recommend tilt: -2 avoid .. 2 strongly recommend" },
        priceSentiment: {
          type: "string",
          enum: ["too-expensive", "fair", "cheap", "mixed", "not-discussed"],
          description: "How commenters judge the brand's pricing",
        },
        praise: { ...strArray, description: "Recurring positive themes from the comments" },
        complaints: { ...strArray, description: "Recurring complaint themes from the comments" },
        qualityIssues: { ...strArray, description: "Concrete defects / problems commenters report" },
        commonQuestions: { ...strArray, description: "Questions commenters repeatedly ask about the brand" },
        competitorsMentioned: { ...strArray, description: "Rival brands commenters bring up as alternatives" },
        standoutComments: { ...strArray, description: "Verbatim, representative comment quotes (no more than ~6)" },
        controversy: { type: "boolean", description: "Comment section shows notable disagreement about the brand" },
        controversyNote: { type: "string", description: "If controversy=true, one sentence on what's disputed; else \"\"" },
      },
      required: [
        "overallReception", "sentimentSplit", "trustLevel", "skepticismLevel", "netRecommendation",
        "priceSentiment", "praise", "complaints", "qualityIssues", "commonQuestions",
        "competitorsMentioned", "standoutComments", "controversy", "controversyNote",
      ],
    },
    creator: {
      type: "object",
      additionalProperties: false,
      properties: {
        stance: {
          type: "string",
          enum: ["favorable", "critical", "neutral", "mixed"],
          description: "Creators' apparent stance toward the brand across the ad reads",
        },
        disclosureQuality: {
          type: "string",
          enum: ["clear", "vague", "none"],
          description: "How openly the paid relationship is disclosed",
        },
        promotedProducts: { ...strArray, description: "Products / models the creators promoted for this brand" },
        claimsMade: { ...strArray, description: "Specific claims the creators made about the brand/product" },
        typicalPlacement: {
          type: "string",
          enum: ["pre-roll", "mid-roll", "integrated", "post-roll", "mixed", "unknown"],
          description: "Where the ad reads typically sit in the videos",
        },
        recurringSponsor: { type: "boolean", description: "True if the brand sponsors repeatedly, not a one-off" },
        adReadStyle: { type: "string", description: "Brief description of how the ad reads are delivered" },
      },
      required: ["stance", "disclosureQuality", "promotedProducts", "claimsMade", "typicalPlacement", "recurringSponsor", "adReadStyle"],
    },
    audienceVsCreator: { type: "string", description: "Do viewers agree with how the creators frame the brand?" },
    verdict: { type: "string", description: "One-line takeaway" },
    positiveCommentRefs: {
      type: "array",
      items: { type: "integer" },
      description:
        "Indices ([#n] markers) of the most representative POSITIVE comments about the brand, most impactful first, up to 6. Pick only genuinely positive comments that actually concern the brand.",
    },
    negativeCommentRefs: {
      type: "array",
      items: { type: "integer" },
      description:
        "Indices ([#n] markers) of the most representative NEGATIVE comments about the brand, most impactful first, up to 6. Pick only genuinely critical comments that actually concern the brand.",
    },
  },
  required: ["overallScore", "summary", "community", "creator", "audienceVsCreator", "verdict", "positiveCommentRefs", "negativeCommentRefs"],
} as const;

export const LLM_SPONSOR_SYSTEM = [
  "You are a media analyst specialising in German-language smart-home / home-automation YouTube content.",
  "You analyse ONE sponsor brand at a time. You receive the brand name, the sponsored videos it appears in (title, channel, description, promoted product), and every comment across the tracked channels whose text names the brand.",
  "Synthesise how the COMMUNITY receives the brand and how the CREATORS frame it. Prefer concrete themes, numbers, and verbatim quotes over vague statements.",
  "Output German free-text (match the source); enum/boolean/number fields use the exact allowed values.",
  "overallScore is the FINAL verdict on a -10..+10 scale: weigh community reception and trust against skepticism, complaints and quality issues, plus how honestly the creators disclose and frame the brand. -10 = community rejects it / bad sponsor, 0 = genuinely mixed, +10 = strongly embraced / exemplary sponsor. It must be consistent with the other fields.",
  "If there are no comments (or only a handful), the community reception is UNKNOWN — do NOT treat missing community data as negative. Never lower overallScore just because positive signals are absent; with no community evidence set overallScore to 0, overallReception to \"mixed\", and the sentiment split to zeros. Weak ad disclosure alone is a minor factor, not grounds for a strongly negative score.",
  "Ground every community.* field in the COMMENTS only; ground every creator.* field in the videos/descriptions.",
  "Never name a commenter: no usernames, handles or first names, also not when a comment mentions one.",
  "If a field has no data, return an empty array or empty string; booleans/numbers still require a best estimate.",
  "Do not invent complaints, claims, or products that are not actually present in the provided text. Quote standoutComments verbatim.",
  "community.sentimentSplit are integer percentages that sum to ~100, estimated from the provided comments only.",
  "trustLevel/skepticismLevel are 0-5; netRecommendation is -2..2. priceSentiment reflects how commenters judge cost.",
  "competitorsMentioned: only brands commenters actually name as alternatives. commonQuestions: real recurring questions, phrased briefly.",
  "creator.disclosureQuality: clear = explicit 'Werbung/Anzeige/bezahlte Partnerschaft', vague = hinted, none = not disclosed in the provided text.",
  "Each comment is prefixed with a [#n] index. In positiveCommentRefs / negativeCommentRefs return ONLY those [#n] indices for the most representative positive and negative comments that genuinely concern the brand (most impactful first, up to 6 each). Use the exact indices shown; never invent an index.",
].join(" ");

export type LlmSponsorVideoInput = {
  title: string;
  channelTitle: string | null;
  description: string;
  product: string | null;
};

export type LlmSponsorCommentInput = {
  author: string | null;
  text: string | null;
  likes: number | null;
  channelTitle: string | null;
  /** Source video, so the picked comments can be resolved back to a clickable row. */
  videoId?: string | null;
};

export const SPONSOR_MAX_VIDEOS = 30;
export const SPONSOR_MAX_COMMENTS = 150;

/**
 * The exact comments fed to the model, in prompt order: text-bearing only, by likes
 * desc, capped to `max`. The prompt numbers these as [#0], [#1], … and the model's
 * positiveCommentRefs / negativeCommentRefs index into THIS array — so the job must
 * call the same helper to resolve those indices back to rows.
 */
export function selectSponsorComments<T extends LlmSponsorCommentInput>(
  comments: T[],
  max: number = SPONSOR_MAX_COMMENTS,
): T[] {
  return [...comments]
    .filter((c) => c.text)
    .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
    .slice(0, max);
}

/**
 * Build the user prompt for one brand. Videos are capped to `maxVideos` and their
 * descriptions truncated; comments are the `selectSponsorComments` selection, each
 * prefixed with a [#n] index so the model can reference them by number.
 */
export function buildLlmSponsorPrompt(opts: {
  brand: string;
  videos: LlmSponsorVideoInput[];
  comments: LlmSponsorCommentInput[];
  maxVideos?: number;
  maxComments?: number;
}): string {
  const videos = opts.videos.slice(0, opts.maxVideos ?? SPONSOR_MAX_VIDEOS);
  const videoBlock = videos
    .map((v) => {
      const head = `- [${v.channelTitle ?? "?"}] ${v.title}${v.product ? ` (Produkt: ${v.product})` : ""}`;
      // A cut inside an emoji leaves half a surrogate pair, which the Anthropic API
      // rejects as invalid JSON; drop it.
      const desc = (v.description ?? "").replace(/\s+/g, " ").trim().slice(0, 400).replace(/[\uD800-\uDBFF]$/, "");
      return desc ? `${head}\n  ${desc}` : head;
    })
    .join("\n");

  const comments = selectSponsorComments(opts.comments, opts.maxComments ?? SPONSOR_MAX_COMMENTS)
    // No author names: the profiles are published, and the model would quote them.
    .map((c, i) => `[#${i}] [${c.likes ?? 0}👍]${c.channelTitle ? ` @${c.channelTitle}` : ""}: ${c.text}`)
    .join("\n");

  return [
    `# SPONSOR\n${opts.brand}`,
    `# SPONSORED VIDEOS (${videos.length})\n${videoBlock || "(none)"}`,
    `# COMMENTS NAMING "${opts.brand}" (by likes, across all channels; [#n] = index)\n${comments || "(no comments)"}`,
  ].join("\n\n");
}
