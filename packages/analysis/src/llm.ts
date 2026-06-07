/**
 * LLM (Claude) analysis of a video's transcript + description + comments.
 *
 * This module is pure (no SDK / no network): it owns the canonical output TYPE,
 * the structured-output JSON schema, the system prompt, and the user-prompt
 * builder. The worker imports these and supplies the Anthropic SDK call; the API
 * passes the stored JSON straight through; the web app mirrors `LlmVideoAnalysis`.
 *
 * Tuned for German-language smart-home / home-automation content.
 */

export type LlmProduct = {
  name: string;
  brand: string;
  category: string;
  context: string;
  source: "video" | "comments" | "both";
};

export type LlmVideoAnalysis = {
  summary: string;
  topics: string[];
  keyTakeaways: string[];
  notableClaims: string[];
  targetAudience: string;
  videoTone: string;
  products: LlmProduct[];
  description: {
    links: string[];
    sponsors: string[];
    affiliateOrDiscountCodes: string[];
    callsToAction: string[];
  };
  comments: {
    overallSentiment: "very positive" | "positive" | "mixed" | "negative" | "very negative";
    themes: string[];
    commonQuestions: string[];
    praise: string[];
    criticism: string[];
    standoutComments: string[];
    videoRequests: string[];
  };
  crossSource: {
    unansweredQuestions: string[];
    contradictions: string[];
  };
};

const strArray = { type: "array", items: { type: "string" } } as const;

/**
 * Claude structured-output schema. Constraints to respect: every object needs
 * `additionalProperties: false`; no minLength/maxLength/min/max keywords.
 */
export const LLM_VIDEO_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    summary: { type: "string", description: "2-3 sentence summary of the video" },
    topics: { ...strArray, description: "Main themes/topics covered" },
    keyTakeaways: { ...strArray, description: "Concrete takeaways or tips a viewer learns" },
    notableClaims: { ...strArray, description: "Specific factual or opinionated claims worth flagging" },
    targetAudience: { type: "string" },
    videoTone: { type: "string", description: "e.g. enthusiastic, critical, tutorial, review" },
    products: {
      type: "array",
      description: "Smart-home products, brands, tools, or integrations mentioned (video AND comments)",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          brand: { type: "string" },
          category: { type: "string", description: "e.g. sensor, hub, light, software, voice assistant" },
          context: { type: "string", description: "How/why it was mentioned; praised, criticised, recommended?" },
          source: { type: "string", enum: ["video", "comments", "both"] },
        },
        required: ["name", "brand", "category", "context", "source"],
      },
    },
    description: {
      type: "object",
      additionalProperties: false,
      properties: {
        links: { ...strArray, description: "URLs in the description" },
        sponsors: { ...strArray, description: "Sponsors or paid partnerships mentioned" },
        affiliateOrDiscountCodes: { ...strArray, description: "Affiliate links, promo/discount codes" },
        callsToAction: { ...strArray, description: "CTAs e.g. subscribe, join Patreon, buy X" },
      },
      required: ["links", "sponsors", "affiliateOrDiscountCodes", "callsToAction"],
    },
    comments: {
      type: "object",
      additionalProperties: false,
      properties: {
        overallSentiment: { type: "string", enum: ["very positive", "positive", "mixed", "negative", "very negative"] },
        themes: { ...strArray, description: "Main discussion themes in the comments" },
        commonQuestions: { ...strArray, description: "Recurring questions viewers ask" },
        praise: { ...strArray },
        criticism: { ...strArray },
        standoutComments: { ...strArray, description: "Notable, funny, or insightful individual comments (quote briefly)" },
        videoRequests: { ...strArray, description: "Topics viewers want covered next" },
      },
      required: ["overallSentiment", "themes", "commonQuestions", "praise", "criticism", "standoutComments", "videoRequests"],
    },
    crossSource: {
      type: "object",
      additionalProperties: false,
      properties: {
        unansweredQuestions: { ...strArray, description: "Viewer questions the video doesn't answer" },
        contradictions: { ...strArray, description: "Where comments dispute or extend the video's claims" },
      },
      required: ["unansweredQuestions", "contradictions"],
    },
  },
  required: [
    "summary", "topics", "keyTakeaways", "notableClaims", "targetAudience", "videoTone",
    "products", "description", "comments", "crossSource",
  ],
} as const;

export const LLM_VIDEO_SYSTEM = [
  "You are a media analyst specialising in German-language smart-home / home-automation YouTube content.",
  "You receive a video's transcript, its description, and its top comments.",
  "Extract a rigorous, specific analysis. Prefer concrete names, numbers, and quotes over vague statements.",
  "Output in German (match the source content). If a field has no data, return an empty array or an empty string.",
  "Do not invent products or claims that are not actually present in the provided text.",
].join(" ");

export type LlmCommentInput = {
  authorName: string | null;
  text: string | null;
  likeCount: number | null;
  replyCount: number | null;
  replyLevel: number;
  authorIsCreator: boolean | null;
  isHearted: boolean | null;
};

/** Build the user prompt. Comments are capped to the top `maxComments` by likes. */
export function buildLlmVideoPrompt(opts: {
  title: string;
  description: string;
  transcript: string;
  transcriptNote: string;
  comments: LlmCommentInput[];
  maxComments?: number;
}): string {
  const topComments = [...opts.comments]
    .filter((c) => c.text)
    .sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0))
    .slice(0, opts.maxComments ?? 80)
    .map((c) => {
      const tag = c.authorIsCreator ? " [CREATOR]" : c.isHearted ? " [❤ by creator]" : "";
      const lvl = c.replyLevel > 0 ? "  ↳ " : "";
      return `${lvl}[${c.likeCount ?? 0}👍 ${c.replyCount ?? 0}↩] ${c.authorName ?? "?"}${tag}: ${c.text}`;
    })
    .join("\n");

  return [
    `# VIDEO TITLE\n${opts.title}`,
    `# DESCRIPTION\n${opts.description || "(none)"}`,
    `# TRANSCRIPT (${opts.transcriptNote})\n${opts.transcript || "(no transcript available)"}`,
    `# TOP COMMENTS (by likes; ↳ = reply)\n${topComments || "(no comments)"}`,
  ].join("\n\n");
}
