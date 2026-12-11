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

/** Controlled product categories — keep in sync with PRODUCT_CATEGORIES below. */
export type ProductCategory =
  | "sensor" | "hub" | "light" | "lock" | "vacuum" | "voice-assistant"
  | "charger" | "software" | "wearable" | "camera" | "energy" | "network"
  | "robot" | "vehicle" | "audio" | "display-tv" | "other";

export type LlmProduct = {
  name: string;
  brand: string;
  /** Parent company if well-known and different from brand, else same as brand. */
  manufacturer: string;
  category: ProductCategory;
  context: string;
  source: "video" | "comments" | "both";
  /** Tone of how it was discussed. */
  sentiment: "positive" | "neutral" | "negative" | "mixed";
  /** Did the creator/commenters recommend, criticise, or merely mention it? */
  stance: "recommended" | "criticized" | "mentioned";
  /** Lifecycle / availability stage as stated in the content. */
  status: "available" | "preorder" | "announced" | "concept" | "rumor" | "discontinued" | "unknown";
  /** Numeric euro price if explicitly stated (e.g. "39.99"), else "". */
  priceEur: string;
  /** Mentioned as a paid sponsorship / affiliate placement. */
  isSponsored: boolean;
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
    /** Quantified comment metrics (model-estimated). */
    stats: {
      /** Approximate sentiment split as percentages (should sum to ~100). */
      sentimentSplit: { positive: number; neutral: number; negative: number };
      /** Number of comments requesting a specific product/topic/video. */
      productRequestCount: number;
      /** Comment section shows notable disagreement / controversy. */
      isControversial: boolean;
      /** Topics or products viewers most asked to be covered. */
      topRequestedTopics: string[];
    };
  };
  crossSource: {
    unansweredQuestions: string[];
    contradictions: string[];
  };
  /** Normalised tags from a fixed vocabulary — feeds keyword/network maps. */
  tags: string[];
  /** Quantitative per-video metrics for charting/aggregation. */
  videoStats: {
    contentType: "news-roundup" | "review" | "tutorial" | "opinion" | "interview" | "vlog" | "other";
    hasSponsor: boolean;
    sponsorCount: number;
    /** Creator's net sentiment toward smart-home tech, -2 (very negative) .. 2 (very positive). */
    smartHomeSentiment: number;
    /** Creator's net sentiment toward AI/LLM features, -2 .. 2. */
    aiSentiment: number;
    /** Video contains political commentary / tangents. */
    hasPolitics: boolean;
    productCount: number;
    /** How salesy/commercial the video is overall, 0 (none) .. 5 (infomercial). */
    commercialIntent: number;
  };
  /** Sponsored ad-read segments. Timestamps come from the [m:ss] transcript markers. */
  adSegments: {
    sponsor: string;
    /** Promoted product, if any. */
    product: string;
    placement: "pre-roll" | "mid-roll" | "integrated" | "post-roll" | "unknown";
    /** "m:ss" from the transcript markers; "" if not locatable. */
    startTime: string;
    endTime: string;
    /** Rough length of the ad read in seconds. */
    approxSeconds: number;
    /** True if it promotes the creator's own shop/product rather than an external sponsor. */
    isOwnProduct: boolean;
  }[];
  /** Discounts / promo codes offered. */
  discounts: {
    brand: string;
    /** The code string, "" if none. */
    code: string;
    type: "percentage" | "fixed-amount" | "free-shipping" | "bundle" | "giveaway" | "sale-event" | "unknown";
    detail: string;
  }[];
  /** Creator self-promotion (non-sponsor): membership, merch, events, etc. */
  selfPromo: {
    type: "membership" | "merch" | "event-tickets" | "newsletter" | "patreon" | "own-shop" | "social" | "other-video" | "other";
    detail: string;
  }[];
  /** Creator voice/style signals (per-video; aggregate across videos for stable traits). */
  creatorStyle: {
    /** Recurring phrases / verbal tics used in this video. */
    catchphrases: string[];
    /** Joke/humour density, 0 (dry) .. 5 (comedy-heavy). */
    humorDensity: number;
    /** Expressed political lean (low-confidence). */
    politicalLean: "none" | "apolitical" | "left-leaning" | "right-leaning" | "libertarian" | "mixed";
    /** Political themes raised, if any. */
    politicalTopics: string[];
  };
  /**
   * Per-brand editorial bias + polarity. One row per brand the video engages with.
   * Feeds the cross-video brand-polarity matrix and editorial-bias-over-time rollups.
   */
  brandSignals: {
    brand: string;
    /** Creator's net sentiment toward the brand, -2..2. */
    creatorSentiment: number;
    /** Commenters' net sentiment toward the brand, -2..2 (0 if not discussed). */
    audienceSentiment: number;
    /** The creator's apparent editorial leaning toward the brand. */
    editorialLean: "favorable" | "critical" | "neutral" | "mixed";
    note: string;
  }[];
};

const strArray = { type: "array", items: { type: "string" } } as const;

/** Controlled vocabulary for product categories. */
export const PRODUCT_CATEGORIES = [
  "sensor", "hub", "light", "lock", "vacuum", "voice-assistant",
  "charger", "software", "wearable", "camera", "energy", "network",
  "robot", "vehicle", "audio", "display-tv", "other",
] as const;

/**
 * Controlled vocabulary for tags. Enforced as an enum on each tag so
 * co-occurrence stays consistent across videos (feeds the keyword/network maps).
 * Extend deliberately — every new tag is a new dimension in the maps.
 */
export const TAG_VOCAB = [
  "matter", "thread", "zigbee", "z-wave", "wifi", "bluetooth", "lora",
  "homekit", "alexa", "google-home", "smartthings", "home-assistant", "homebridge",
  "ai-assistant", "llm", "robotics", "vacuum-robot", "lighting", "smart-lock",
  "sensor", "presence-detection", "camera-security", "energy-management", "solar-pv",
  "heat-pump", "ev-charging", "wearable", "fitness", "privacy", "data-retention",
  "politics", "sponsorship", "charging", "audio", "display-tv", "network-infra",
  "diy-automation", "standards", "voice-control", "automotive",
] as const;

const sentimentScore = {
  type: "integer",
  enum: [-2, -1, 0, 1, 2],
} as const;

const score0to5 = {
  type: "integer",
  enum: [0, 1, 2, 3, 4, 5],
} as const;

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
          name: { type: "string", description: "The specific product/model name, e.g. \"Nano 45W\", \"Presence Soft Sensor\" — not a generic grouping" },
          brand: { type: "string", description: "Canonical company/manufacturer name as a stats key, e.g. \"Anker\", \"Aqara\", \"Philips Hue\". Real company only — never a placeholder like \"Verschiedene\"; \"\" only if genuinely unknown" },
          manufacturer: { type: "string", description: "Parent company if well-known and different from brand (e.g. brand \"WiZ\" -> \"Signify\"; brand \"Fitbit\" -> \"Google\"); else repeat the brand" },
          category: { type: "string", enum: PRODUCT_CATEGORIES, description: "Closest fit from the fixed category list" },
          context: { type: "string", description: "How/why it was mentioned; praised, criticised, recommended?" },
          source: { type: "string", enum: ["video", "comments", "both"] },
          sentiment: { type: "string", enum: ["positive", "neutral", "negative", "mixed"], description: "Tone of how the product was discussed" },
          stance: { type: "string", enum: ["recommended", "criticized", "mentioned"], description: "Was it recommended, criticised, or just mentioned?" },
          status: { type: "string", enum: ["available", "preorder", "announced", "concept", "rumor", "discontinued", "unknown"], description: "Lifecycle/availability stage as stated in the content" },
          priceEur: { type: "string", description: "Numeric euro price if explicitly stated, e.g. \"39.99\"; empty string if not stated" },
          isSponsored: { type: "boolean", description: "Mentioned as a paid sponsorship / affiliate placement" },
        },
        required: ["name", "brand", "manufacturer", "category", "context", "source", "sentiment", "stance", "status", "priceEur", "isSponsored"],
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
        stats: {
          type: "object",
          additionalProperties: false,
          description: "Quantified comment metrics (your best estimate from the provided comments)",
          properties: {
            sentimentSplit: {
              type: "object",
              additionalProperties: false,
              description: "Approximate sentiment split as integer percentages; should sum to ~100",
              properties: {
                positive: { type: "integer" },
                neutral: { type: "integer" },
                negative: { type: "integer" },
              },
              required: ["positive", "neutral", "negative"],
            },
            productRequestCount: { type: "integer", description: "Number of comments requesting a specific product/topic/video" },
            isControversial: { type: "boolean", description: "Comment section shows notable disagreement / controversy" },
            topRequestedTopics: { ...strArray, description: "Topics or products viewers most asked to be covered" },
          },
          required: ["sentimentSplit", "productRequestCount", "isControversial", "topRequestedTopics"],
        },
      },
      required: ["overallSentiment", "themes", "commonQuestions", "praise", "criticism", "standoutComments", "videoRequests", "stats"],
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
    tags: {
      type: "array",
      description: "Normalised tags chosen ONLY from the fixed vocabulary; pick all that genuinely apply",
      items: { type: "string", enum: TAG_VOCAB },
    },
    videoStats: {
      type: "object",
      additionalProperties: false,
      description: "Quantitative per-video metrics for charting and aggregation",
      properties: {
        contentType: {
          type: "string",
          enum: ["news-roundup", "review", "tutorial", "opinion", "interview", "vlog", "other"],
          description: "Dominant format of the video",
        },
        hasSponsor: { type: "boolean" },
        sponsorCount: { type: "integer", description: "Distinct sponsors / paid placements" },
        smartHomeSentiment: { ...sentimentScore, description: "Creator's net sentiment toward smart-home tech, -2..2" },
        aiSentiment: { ...sentimentScore, description: "Creator's net sentiment toward AI/LLM features, -2..2" },
        hasPolitics: { type: "boolean", description: "Contains political commentary / tangents" },
        productCount: { type: "integer", description: "Distinct products covered (should match products[].length)" },
        commercialIntent: { ...score0to5, description: "How salesy/commercial the video is overall: 0 none .. 5 infomercial" },
      },
      required: ["contentType", "hasSponsor", "sponsorCount", "smartHomeSentiment", "aiSentiment", "hasPolitics", "productCount", "commercialIntent"],
    },
    adSegments: {
      type: "array",
      description: "Sponsored ad-read segments. Use the [m:ss] transcript markers to locate start/end.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          sponsor: { type: "string", description: "Sponsoring company/brand (canonical name)" },
          product: { type: "string", description: "Promoted product, if any; else \"\"" },
          placement: { type: "string", enum: ["pre-roll", "mid-roll", "integrated", "post-roll", "unknown"], description: "Where in the video the ad read sits" },
          startTime: { type: "string", description: "Start as \"m:ss\" from the nearest transcript marker; \"\" if not locatable" },
          endTime: { type: "string", description: "End as \"m:ss\"; \"\" if not locatable" },
          approxSeconds: { type: "integer", description: "Rough length of the ad read in seconds" },
          isOwnProduct: { type: "boolean", description: "True if promoting the creator's OWN shop/product, not an external sponsor" },
        },
        required: ["sponsor", "product", "placement", "startTime", "endTime", "approxSeconds", "isOwnProduct"],
      },
    },
    discounts: {
      type: "array",
      description: "Discounts / promo codes offered in the video or description",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          brand: { type: "string" },
          code: { type: "string", description: "The promo code string; \"\" if none" },
          type: { type: "string", enum: ["percentage", "fixed-amount", "free-shipping", "bundle", "giveaway", "sale-event", "unknown"], description: "Kind of discount" },
          detail: { type: "string", description: "e.g. \"10% mit Code XYZ\", \"3 für 2\"" },
        },
        required: ["brand", "code", "type", "detail"],
      },
    },
    selfPromo: {
      type: "array",
      description: "Creator self-promotion that is NOT a paid external sponsor",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          type: { type: "string", enum: ["membership", "merch", "event-tickets", "newsletter", "patreon", "own-shop", "social", "other-video", "other"] },
          detail: { type: "string" },
        },
        required: ["type", "detail"],
      },
    },
    creatorStyle: {
      type: "object",
      additionalProperties: false,
      description: "Creator voice/style signals for this video",
      properties: {
        catchphrases: { ...strArray, description: "Recurring phrases / verbal tics the creator uses (quote them)" },
        humorDensity: { ...score0to5, description: "Joke/humour density: 0 dry .. 5 comedy-heavy" },
        politicalLean: { type: "string", enum: ["none", "apolitical", "left-leaning", "right-leaning", "libertarian", "mixed"], description: "Expressed political lean (low-confidence; use \"none\" if no political content)" },
        politicalTopics: { ...strArray, description: "Political themes raised, if any" },
      },
      required: ["catchphrases", "humorDensity", "politicalLean", "politicalTopics"],
    },
    brandSignals: {
      type: "array",
      description: "Per-brand editorial bias + polarity: one row per brand the video engages with",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          brand: { type: "string", description: "Canonical brand name (matches products[].brand where applicable)" },
          creatorSentiment: { ...sentimentScore, description: "Creator's net sentiment toward the brand, -2..2" },
          audienceSentiment: { ...sentimentScore, description: "Commenters' net sentiment toward the brand, -2..2; 0 if not discussed" },
          editorialLean: { type: "string", enum: ["favorable", "critical", "neutral", "mixed"], description: "Creator's apparent editorial leaning toward the brand" },
          note: { type: "string", description: "Brief justification / evidence" },
        },
        required: ["brand", "creatorSentiment", "audienceSentiment", "editorialLean", "note"],
      },
    },
  },
  required: [
    "summary", "topics", "keyTakeaways", "notableClaims", "targetAudience", "videoTone",
    "products", "description", "comments", "crossSource", "tags", "videoStats",
    "adSegments", "discounts", "selfPromo", "creatorStyle", "brandSignals",
  ],
} as const;

type LlmVideoKey = keyof typeof LLM_VIDEO_SCHEMA.properties;

/**
 * Claude rejects the full LLM_VIDEO_SCHEMA as a structured output ("The compiled
 * grammar is too large"), so Claude models get two calls with the same prompt, each
 * constrained to one part, and the caller merges the two objects. products, tags and
 * brandSignals share a part so their brand names agree.
 */
export const LLM_VIDEO_SCHEMA_SPLIT: readonly (readonly LlmVideoKey[])[] = [
  ["summary", "topics", "keyTakeaways", "notableClaims", "targetAudience", "videoTone",
    "products", "tags", "videoStats", "brandSignals", "adSegments"],
  ["description", "comments", "crossSource", "discounts", "selfPromo", "creatorStyle"],
];

export const LLM_VIDEO_SCHEMA_PARTS = LLM_VIDEO_SCHEMA_SPLIT.map((keys) => ({
  type: "object",
  additionalProperties: false,
  properties: Object.fromEntries(keys.map((k) => [k, LLM_VIDEO_SCHEMA.properties[k]])),
  required: [...keys],
}));

export const LLM_VIDEO_SYSTEM = [
  "You are a media analyst specialising in German-language smart-home / home-automation YouTube content.",
  "You receive a video's transcript, its description, and its top comments.",
  "Never name a commenter: no usernames, handles or first names, also not when a comment mentions one. Write \"ein Kommentator\" or \"mehrere Kommentatoren\".",
  "Extract a rigorous, specific analysis. Prefer concrete names, numbers, and quotes over vague statements.",
  "Output German free-text (match the source); enum/boolean/number fields use the exact allowed values.",
  "If a field has no data, return an empty array or an empty string (booleans/numbers still require a best estimate).",
  "Do not invent products or claims that are not actually present in the provided text.",
  // Guidance for the quantitative fields:
  "products[].category and tags[] MUST use only the provided controlled vocabularies — pick the closest fit; never invent a value. Each tag at most once.",
  // Company / brand extraction — this is a priority:
  "Emit ONE products[] entry per distinct product or model. NEVER merge several products into one generic entry (no \"Verschiedene Produkte\", \"Various concepts\"). If a company shows 4 products, that is 4 entries.",
  "brand = the canonical company/manufacturer name, normalised for use as a grouping key: consistent spelling and casing, no legal suffixes, no descriptors (\"Anker\", not \"Anker Innovations GmbH\" or \"die Firma Anker\"). Use the brand the video actually names. Use \"\" ONLY when no company can be identified at all — never a placeholder.",
  "manufacturer = the parent company when it is well-known and differs from brand (e.g. brand \"WiZ\" -> manufacturer \"Signify\"; \"Fitbit\" -> \"Google\"; \"Hue\" -> \"Signify\"); otherwise repeat the brand verbatim. Do not guess obscure parent companies.",
  "name = the specific product/model (\"Nano 45W\", \"Hydro Duo\"), not the company and not a category.",
  "List each distinct product once; do not repeat entries. priceEur is the numeric euro amount if explicitly stated (e.g. \"39.99\", no currency symbol), otherwise an empty string.",
  "sentiment = the tone of discussion; stance = whether it was recommended/criticised/merely mentioned; status = its availability (available/announced/concept/rumor/unknown).",
  "videoStats.smartHomeSentiment and aiSentiment are integers from -2 (very negative) to 2 (very positive) reflecting the creator's stance.",
  "comments.stats.sentimentSplit are integer percentages that sum to ~100; estimate from the provided comments only.",
  // Commercial / ad fields:
  "The transcript is prefixed with [m:ss] time markers. For adSegments, give startTime/endTime using the nearest markers (\"m:ss\"); if a read can't be located, use \"\" and still estimate approxSeconds.",
  "An ad read = a clearly sponsored promotional passage. placement: pre-roll (near start), mid-roll (middle), post-roll (near end), integrated (woven into normal content), unknown. Set isOwnProduct=true when it promotes the creator's OWN shop/product instead of an external sponsor.",
  "discounts: capture explicit promo codes / deals with their type. selfPromo: the creator plugging their membership, merch, events, newsletter, own shop, socials, or other videos (NOT external sponsors).",
  "videoStats.commercialIntent (0-5) rates how salesy the whole video is. creatorStyle.humorDensity (0-5) rates how joke-heavy it is; catchphrases are recurring phrases/verbal tics (quote them verbatim).",
  "creatorStyle.politicalLean: only infer from explicit political commentary; use \"none\" when there is no political content. Keep it low-confidence and factual.",
  "brandSignals: one row per brand the creator meaningfully engages with — creatorSentiment vs audienceSentiment (-2..2) plus an editorialLean. This is the brand-polarity matrix; base audienceSentiment on the comments only.",
].join(" ");

/**
 * Format transcript segments into a timestamped string for the prompt: each
 * ~`windowSec`-second window is prefixed with an `[m:ss]` marker. This lets the
 * model report ad-read start/end times. Keeps token overhead low by grouping
 * segments into windows rather than marking every segment.
 */
export function formatTimedTranscript(
  segments: { start: number; text: string }[],
  windowSec = 12,
): string {
  if (segments.length === 0) return "";
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const lines: string[] = [];
  let windowStart = -Infinity;
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) lines.push(`[${mmss(windowStart)}] ${buf.join(" ").replace(/\s+/g, " ").trim()}`);
    buf = [];
  };
  for (const seg of segments) {
    if (seg.start - windowStart >= windowSec) {
      flush();
      windowStart = seg.start;
    }
    if (seg.text) buf.push(seg.text);
  }
  flush();
  return lines.join("\n");
}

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
      // No author names: the analyses are published, and the model would quote them.
      return `${lvl}[${c.likeCount ?? 0}👍 ${c.replyCount ?? 0}↩]${tag}: ${c.text}`;
    })
    .join("\n");

  return [
    `# VIDEO TITLE\n${opts.title}`,
    `# DESCRIPTION\n${opts.description || "(none)"}`,
    `# TRANSCRIPT (${opts.transcriptNote})\n${opts.transcript || "(no transcript available)"}`,
    `# TOP COMMENTS (by likes; ↳ = reply)\n${topComments || "(no comments)"}`,
  ].join("\n\n");
}
