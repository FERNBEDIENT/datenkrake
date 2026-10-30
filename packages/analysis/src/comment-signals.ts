/**
 * Per-video comment signals: counts over the per-comment labels (comment-labels.ts) and
 * the badges the kiosk shows on thumbnails. A badge says "this video's comments are
 * unusual in this way": its rate (e.g. open questions per labelled comment) ranks in the
 * top 20 % of all videos with enough comments, and a minimum count keeps one stray
 * comment from labelling a whole video.
 */
import { COMMENT_KINDS, type CommentKind } from "./comment-labels.js";

/** Per-video counts, filled by the recompute job. */
export type CommentSignalCounts = {
  /** Viewer comments with a label. */
  labelled: number;
  kinds: Record<CommentKind, number>;
  questions: number;
  openQuestions: number;
  answeredByCreator: number;
  answeredByCommunity: number;
  /** Comments with a positive / negative tone. */
  positive: number;
  negative: number;
  rude: number;
  hate: number;
};

export const BADGE_KEYS = [
  "open-questions",
  "creator-answers",
  "corrections",
  "facts",
  "experience",
  "problems",
  "requests",
  "purchase",
  "praise",
  "controversy",
  "jokes",
  "rough",
  "spam",
] as const;
export type BadgeKey = (typeof BADGE_KEYS)[number];

type BadgeRule = {
  key: BadgeKey;
  /** The rate that gets ranked; null when it can't be computed for this video. */
  value: (c: CommentSignalCounts) => number | null;
  /** Minimum counts before the badge can show at all. */
  enough: (c: CommentSignalCounts) => boolean;
};

const per = (n: number, c: CommentSignalCounts) => (c.labelled > 0 ? n / c.labelled : null);

export const BADGE_RULES: readonly BadgeRule[] = [
  { key: "open-questions", value: (c) => per(c.openQuestions, c), enough: (c) => c.openQuestions >= 3 },
  {
    key: "creator-answers",
    value: (c) => (c.questions > 0 ? c.answeredByCreator / c.questions : null),
    enough: (c) => c.answeredByCreator >= 3,
  },
  { key: "corrections", value: (c) => per(c.kinds.correction, c), enough: (c) => c.kinds.correction >= 2 },
  { key: "facts", value: (c) => per(c.kinds.info, c), enough: (c) => c.kinds.info >= 3 },
  { key: "experience", value: (c) => per(c.kinds.experience, c), enough: (c) => c.kinds.experience >= 3 },
  { key: "problems", value: (c) => per(c.kinds.problem, c), enough: (c) => c.kinds.problem >= 3 },
  { key: "requests", value: (c) => per(c.kinds.request, c), enough: (c) => c.kinds.request >= 3 },
  { key: "purchase", value: (c) => per(c.kinds.purchase, c), enough: (c) => c.kinds.purchase >= 3 },
  { key: "praise", value: (c) => per(c.kinds.praise, c), enough: (c) => c.kinds.praise >= 5 },
  {
    // Both camps present: the smaller of the two sides, as a share of all comments.
    key: "controversy",
    value: (c) => per(Math.min(c.positive, c.negative), c),
    enough: (c) => Math.min(c.positive, c.negative) >= 3,
  },
  { key: "jokes", value: (c) => per(c.kinds.joke, c), enough: (c) => c.kinds.joke >= 3 },
  { key: "rough", value: (c) => per(c.rude + c.hate, c), enough: (c) => c.rude + c.hate >= 2 },
  { key: "spam", value: (c) => per(c.kinds.spam, c), enough: (c) => c.kinds.spam >= 3 },
];

/** Videos with fewer labelled comments get no ranks and no badges: their rates are noise. */
export const MIN_LABELLED_FOR_BADGES = 8;
export const MAX_BADGES = 5;
/** A badge needs a rank in the top 20 %; the top 5 % show it stronger. */
const BADGE_RANK = 0.8;
const STRONG_RANK = 0.95;

/** Sorted rates per badge over all videos that qualify, for ranking. */
export type BadgeDistribution = Map<BadgeKey, number[]>;

export function badgeDistribution(all: CommentSignalCounts[]): BadgeDistribution {
  const dist: BadgeDistribution = new Map();
  for (const rule of BADGE_RULES) {
    const values: number[] = [];
    for (const c of all) {
      if (c.labelled < MIN_LABELLED_FOR_BADGES) continue;
      const v = rule.value(c);
      if (v !== null) values.push(v);
    }
    dist.set(rule.key, values.sort((a, b) => a - b));
  }
  return dist;
}

/** Mid-rank percentile of v in a sorted list: ties count half, so a shared 0 never ranks high. */
function percentile(sorted: number[], v: number): number {
  if (sorted.length === 0) return 0;
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid]! < v) lo = mid + 1;
    else hi = mid;
  }
  const below = lo;
  let equal = 0;
  while (below + equal < sorted.length && sorted[below + equal] === v) equal++;
  return (below + equal / 2) / sorted.length;
}

export type CommentBadge = { key: BadgeKey; level: 1 | 2; value: number; rank: number };
export type CommentScore = { value: number; rank: number };

/**
 * Rank one video on every badge dimension and pick its badges, the most unusual first.
 * `scores` covers every dimension (for the video page); `badges` only those that pass.
 */
export function scoreCommentSignals(
  c: CommentSignalCounts,
  dist: BadgeDistribution,
): { scores: Partial<Record<BadgeKey, CommentScore>>; badges: CommentBadge[] } {
  const scores: Partial<Record<BadgeKey, CommentScore>> = {};
  const badges: CommentBadge[] = [];
  if (c.labelled < MIN_LABELLED_FOR_BADGES) return { scores, badges };
  for (const rule of BADGE_RULES) {
    const value = rule.value(c);
    if (value === null) continue;
    const rank = percentile(dist.get(rule.key) ?? [], value);
    scores[rule.key] = { value: round(value, 3), rank: round(rank, 3) };
    if (value > 0 && rank >= BADGE_RANK && rule.enough(c)) {
      badges.push({ key: rule.key, level: rank >= STRONG_RANK ? 2 : 1, value: round(value, 3), rank: round(rank, 3) });
    }
  }
  badges.sort((a, b) => b.rank - a.rank || BADGE_KEYS.indexOf(a.key) - BADGE_KEYS.indexOf(b.key));
  return { scores, badges: badges.slice(0, MAX_BADGES) };
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

/** Example comments the video page lists, by kind (comment ids, most liked first, never rude ones). */
export const EXAMPLE_KINDS = ["open", "correction", "info", "request", "problem", "experience", "purchase"] as const;
export type ExampleKind = (typeof EXAMPLE_KINDS)[number];

/** One analysis_comment_signals row. */
export type VideoCommentSignals = CommentSignalCounts & {
  generatedAt: string;
  /** Comments by the creator in this video's comment section (not labelled). */
  creatorComments: number;
  sentimentMean: number;
  /** Comments about the sponsor, ad read, code or affiliate link, and their mean tone. */
  adComments: number;
  adSentiment: number | null;
  brands: Array<{ name: string; n: number }>;
  products: Array<{ name: string; n: number }>;
  /** Video moments (30 s bins, start in seconds) that at least two comments point to. */
  moments: Array<{ t: number; n: number }>;
  examples: Partial<Record<ExampleKind, string[]>>;
  scores: Partial<Record<BadgeKey, CommentScore>>;
  badges: CommentBadge[];
};

/** Zero counts for every kind, for building CommentSignalCounts. */
export function emptyKindCounts(): Record<CommentKind, number> {
  return Object.fromEntries(COMMENT_KINDS.map((k) => [k, 0])) as Record<CommentKind, number>;
}
