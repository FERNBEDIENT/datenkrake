import { FILLERS, STOPWORDS } from "./stopwords.js";
import { tokenize } from "./tokenize.js";
import { ngrams, isSubstantive, topK, topNgrams } from "./ngrams.js";
import { sentiment, type SentimentResult } from "./sentiment.js";
import { capitalizedWords, coOccurrencePairs } from "./metrics.js";

export type CommentInput = {
  id: string;
  authorName: string | null;
  authorChannelId: string | null;
  authorIsCreator: boolean | null;
  authorIsVerified: boolean | null;
  text: string | null;
  likeCount: number | null;
  replyCount: number | null;
  isHearted: boolean | null;
  /** 0 = top-level comment, 1 = reply. Defaults to top-level when absent. */
  replyLevel?: number | null;
};

// ─────────────────────────────────────────────────────────────────────────────
// Superfan threshold
//
// A "superfan" isn't just someone who commented twice — it's someone who shows up
// under a real share of the channel's catalogue. We require a fan to have commented
// on at least SUPERFAN_MIN_VIDEO_SHARE of the videos we captured comments for, with
// a floor of 2 so tiny catalogues don't collapse to "commented once". Tune the share
// here; it's used both for the stored analysis and the live /superfans roster so the
// two always agree.

export const SUPERFAN_MIN_VIDEO_SHARE = 0.1;

export function superfanVideoThreshold(capturedVideos: number): number {
  return Math.max(2, Math.ceil(capturedVideos * SUPERFAN_MIN_VIDEO_SHARE));
}

// ─────────────────────────────────────────────────────────────────────────────
// Intent / interest patterns

export type IntentSignals = {
  purchaseIntent: number;
  productInquiry: number;
  contentRequest: number;
  howToQuestion: number;
  gratitude: number;
  disappointment: number;
  praise: number;
  correction: number;
  comparison: number;
  affiliation: number;
};

const INTENT_PATTERNS: Array<{ key: keyof IntentSignals; re: RegExp }> = [
  {
    key: "purchaseIntent",
    re: /\b(wo (?:kann|gibt) (?:man|es)|wo zu kaufen|kaufen wo|link für|wo (?:bestell|gekauft)|bezugsquelle|gibt es das|wo bekommt man|preis|kostet|teuer|günstig|amazon\.|gibt[' ]?s das)\b/giu,
  },
  {
    key: "productInquiry",
    re: /\b(welche[srn]?\s+(?:produkt|gerät|modell|version|app|software|hardware|marke|sensor|kamera|schalter)|was für (?:ein|eine)\b|was nutzt du|was benutzt du|empfehlung für|alternative zu)\b/giu,
  },
  {
    key: "contentRequest",
    re: /\b(kannst du.*video|machst du.*video|wäre (?:cool|interessant|super)|wäre toll wenn|video (?:über|zum thema|zu|mit)|hätte gerne|kommt noch|nächste(?:s)? video|video machen|videoidee|wunsch|vorschlag|test(?:est|en) du|review.*bitte|drehst du)\b/giu,
  },
  {
    key: "howToQuestion",
    re: /\b(wie (?:hast du|funktioniert|kann (?:ich|man)|macht man|geht das|kommt|installiert|baust du|machst du|läuft das)|tutorial|anleitung|how to|kann mir.*helfen|weiß jemand|jemand erfahrung|hat jemand|wer kann)\b/giu,
  },
  {
    key: "gratitude",
    re: /\b(danke(?:schön)?|vielen dank|merci|danke dir|tausend dank|herzlichen dank|thank you)\b/giu,
  },
  {
    key: "disappointment",
    re: /\b(leider|schade|enttäusch\w*|nicht (?:funktioniert|geklappt|gefunden|ganz)|hätte mir gewünscht|nervt|stört|schlecht|umständlich|nicht überzeugt|kein guter|nicht (?:so )?(?:gut|toll))\b/giu,
  },
  {
    key: "praise",
    re: /\b(weiter so|toller content|super video|sehr gut(?:es video)?|gut gemacht|cool gemacht|geil(?:es video)?|bestes video|liebe deine videos|mega|absolute empfehlung|spitze|grandios|hilfreich|hammer|on point)\b/giu,
  },
  {
    key: "correction",
    re: /\b(nicht ganz richtig|stimmt nicht|kleine korrektur|kleiner fehler|eigentlich .{0,20}(?:falsch|nicht)|fyi|info am rande|kleiner hinweis|achtung:)\b/giu,
  },
  {
    key: "comparison",
    re: /\b((?:im )?vergleich zu|besser als|schlechter als|im gegensatz zu|alternative|wie sieht.*aus|gegen)\b/giu,
  },
  {
    key: "affiliation",
    re: /\b(bin (?:dabei|fan|abonnent)|abonniert|seit jahren|großer fan|liebe deinen kanal|stamm(?:zuschauer|gast)|fan deines kanals)\b/giu,
  },
];

function detectIntents(text: string): IntentSignals {
  const out: IntentSignals = {
    purchaseIntent: 0, productInquiry: 0, contentRequest: 0, howToQuestion: 0,
    gratitude: 0, disappointment: 0, praise: 0, correction: 0, comparison: 0, affiliation: 0,
  };
  for (const { key, re } of INTENT_PATTERNS) {
    out[key] = (text.match(re) ?? []).length;
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Emoji extraction

const EMOJI_RE =
  /\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|[\u{FE0F}\u{200D}]\p{Extended_Pictographic})*/gu;

function topEmojis(text: string, k = 12): Array<{ emoji: string; n: number }> {
  const counts = new Map<string, number>();
  for (const m of text.matchAll(EMOJI_RE)) {
    const e = m[0];
    counts.set(e, (counts.get(e) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([emoji, n]) => ({ emoji, n }));
}

// ─────────────────────────────────────────────────────────────────────────────
// @mentions and URLs

function extractMentions(text: string): Array<{ handle: string; n: number }> {
  const counts = new Map<string, number>();
  for (const m of text.matchAll(/@([\w.\-]+)/g)) {
    const h = (m[1] ?? "").toLowerCase();
    if (h.length < 2) continue;
    counts.set(h, (counts.get(h) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([handle, n]) => ({ handle, n }));
}

function extractUrls(text: string): number {
  return (text.match(/\bhttps?:\/\/\S+/g) ?? []).length;
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-video analysis

export type CommentSample = {
  id: string;
  author: string | null;
  text: string;
  likes: number;
  replies: number;
  isHearted: boolean;
};

export type VideoCommentAnalysis = {
  generatedAt: string;
  commentCount: number;

  // Top-level vs reply split of the analysed comments.
  topLevelCount: number;
  fetchedReplies: number;
  creatorReplies: number;

  totalTokens: number;
  uniqueTokens: number;
  avgLength: number;
  medianLength: number;

  uniqueAuthors: number;
  uniqueLoggedAuthorChannels: number;

  totalLikes: number;
  avgLikes: number;
  medianLikes: number;
  paretoTopDecilePctOfLikes: number;
  heartedCount: number;

  totalReplies: number;
  avgReplies: number;
  questionCount: number;
  questionRate: number;

  sentiment: SentimentResult;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;

  intents: IntentSignals;
  intentRates: IntentSignals;

  topUnigrams: Array<{ phrase: string; n: number }>;
  topBigrams: Array<{ phrase: string; n: number }>;
  topTrigrams: Array<{ phrase: string; n: number }>;

  topEntities: Array<{ word: string; n: number }>;
  topEmojis: Array<{ emoji: string; n: number }>;
  topMentions: Array<{ handle: string; n: number }>;
  urlCount: number;

  coOccurrencePairs: Array<{ a: string; b: string; n: number }>;

  topByLikes: CommentSample[];
  topByReplies: CommentSample[];
  topQuestions: CommentSample[];
  topAuthorsByCount: Array<{ author: string; count: number }>;
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2 : sorted[mid] ?? 0;
}

export function analyzeComments(comments: CommentInput[]): VideoCommentAnalysis {
  const N = comments.length;
  const fullText = comments.map((c) => c.text ?? "").join(" \n ");
  const tokensAll: string[] = [];
  let totalLikes = 0;
  let totalReplies = 0;
  let positive = 0, negative = 0;
  const intents: IntentSignals = {
    purchaseIntent: 0, productInquiry: 0, contentRequest: 0, howToQuestion: 0,
    gratitude: 0, disappointment: 0, praise: 0, correction: 0, comparison: 0, affiliation: 0,
  };
  let heartedCount = 0;
  let questionCount = 0;
  let topLevelCount = 0;
  let fetchedReplies = 0;
  let creatorReplies = 0;
  const lengths: number[] = [];
  const likes: number[] = [];
  const authorCounts = new Map<string, number>();
  const channelIdSeen = new Set<string>();
  const samples: CommentSample[] = [];

  for (const c of comments) {
    const text = c.text ?? "";
    const tks = tokenize(text);
    for (const t of tks) tokensAll.push(t);
    lengths.push(tks.length);
    const l = c.likeCount ?? 0;
    likes.push(l);
    totalLikes += l;
    totalReplies += c.replyCount ?? 0;
    if (c.isHearted) heartedCount++;
    if (text.includes("?")) questionCount++;
    if ((c.replyLevel ?? 0) > 0) {
      fetchedReplies++;
      if (c.authorIsCreator) creatorReplies++;
    } else {
      topLevelCount++;
    }

    const s = sentiment(tks);
    if (s.score > 0) positive++;
    else if (s.score < 0) negative++;

    const i = detectIntents(text);
    for (const k of Object.keys(intents) as Array<keyof IntentSignals>) intents[k] += i[k];

    const a = c.authorName ?? "(anon)";
    authorCounts.set(a, (authorCounts.get(a) ?? 0) + 1);
    if (c.authorChannelId) channelIdSeen.add(c.authorChannelId);

    samples.push({
      id: c.id,
      author: c.authorName,
      text: text.slice(0, 320),
      likes: l,
      replies: c.replyCount ?? 0,
      isHearted: !!c.isHearted,
    });
  }

  const ngramFilter = (entries: Array<[string, number]>) =>
    entries.filter(([w]) => !FILLERS.has(w) && !STOPWORDS.has(w) && w.length > 2);

  const unigramCounts = ngrams(tokensAll, 1);
  const topU = topK(new Map(ngramFilter([...unigramCounts])), 25).map((e) => ({ phrase: e.key, n: e.n }));

  const cap = capitalizedWords(fullText);
  const emoji = topEmojis(fullText, 12);
  const mentions = extractMentions(fullText);
  const urlCount = extractUrls(fullText);
  const pairs = coOccurrencePairs(tokensAll, 5, 20);

  // Sort samples by likes / replies / questions
  const topByLikes = [...samples].sort((a, b) => b.likes - a.likes).slice(0, 10);
  const topByReplies = [...samples].sort((a, b) => b.replies - a.replies).slice(0, 8);
  const topQuestions = [...samples].filter((s) => s.text.includes("?")).sort((a, b) => b.likes - a.likes).slice(0, 8);

  const topAuthorsByCount = [...authorCounts.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([author, count]) => ({ author, count }));

  // Pareto: what fraction of total likes come from the top 10% of comments
  const likesSorted = [...likes].sort((a, b) => b - a);
  const topDecileSize = Math.max(1, Math.floor(likesSorted.length * 0.1));
  const topDecileSum = likesSorted.slice(0, topDecileSize).reduce((a, b) => a + b, 0);
  const paretoTopDecilePctOfLikes = totalLikes === 0 ? 0 : (topDecileSum / totalLikes) * 100;

  const intentRates: IntentSignals = { ...intents };
  for (const k of Object.keys(intentRates) as Array<keyof IntentSignals>) {
    intentRates[k] = N === 0 ? 0 : (intents[k] / N) * 100;
  }

  return {
    generatedAt: new Date().toISOString(),
    commentCount: N,

    topLevelCount,
    fetchedReplies,
    creatorReplies,

    totalTokens: tokensAll.length,
    uniqueTokens: unigramCounts.size,
    avgLength: N === 0 ? 0 : tokensAll.length / N,
    medianLength: median(lengths),

    uniqueAuthors: authorCounts.size,
    uniqueLoggedAuthorChannels: channelIdSeen.size,

    totalLikes,
    avgLikes: N === 0 ? 0 : totalLikes / N,
    medianLikes: median(likes),
    paretoTopDecilePctOfLikes,
    heartedCount,

    totalReplies,
    avgReplies: N === 0 ? 0 : totalReplies / N,
    questionCount,
    questionRate: N === 0 ? 0 : (questionCount / N) * 100,

    sentiment: sentiment(tokensAll),
    positiveCount: positive,
    negativeCount: negative,
    neutralCount: N - positive - negative,

    intents,
    intentRates,

    topUnigrams: topU,
    topBigrams: topNgrams(tokensAll, 2, 20),
    topTrigrams: topNgrams(tokensAll, 3, 20),

    topEntities: cap.top,
    topEmojis: emoji,
    topMentions: mentions,
    urlCount,
    coOccurrencePairs: pairs,

    topByLikes,
    topByReplies,
    topQuestions,
    topAuthorsByCount,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Channel aggregate

export type PerVideoCommentInput = {
  videoId: string;
  title: string | null;
  comments: CommentInput[];
};

export type ChannelCommentAnalysis = {
  generatedAt: string;
  videoCount: number;
  videosWithComments: number;
  totalComments: number;
  avgCommentsPerVideo: number;
  totalLikes: number;
  heartedCount: number;

  // Reply breakdown across the channel.
  fetchedReplies: number;
  creatorReplies: number;

  uniqueCommenters: number;

  // True number of superfans (authors who commented on ≥ superfanMinVideos of the
  // channel's captured videos). `topSuperfans` is only a top-15 preview; this is the
  // full count. superfanMinVideos is the per-channel threshold that was applied.
  superfanCount: number;
  superfanMinVideos: number;

  // Most active community members across the channel (preview, capped at 15)
  topSuperfans: Array<{ author: string; channelId: string | null; videos: number; comments: number; totalLikes: number }>;

  // What the audience talks about (channel-wide)
  topBrandPhrases: Array<{ phrase: string; videos: number; total: number }>;
  topEntities: Array<{ word: string; videos: number; total: number }>;
  topEmojis: Array<{ emoji: string; n: number }>;
  topMentions: Array<{ handle: string; n: number }>;

  // Channel-wide intent profile (sum + per-100-comments rate)
  intentsTotal: IntentSignals;
  intentsRatePer100: IntentSignals;

  questionRate: number;
  positivePct: number;
  negativePct: number;

  // Top comments
  topLikedComments: Array<{
    videoId: string;
    videoTitle: string | null;
    author: string | null;
    text: string;
    likes: number;
    isHearted: boolean;
  }>;

  // Per-video roll-ups
  videosByComments: Array<{ videoId: string; title: string | null; count: number }>;
  videosByQuestions: Array<{ videoId: string; title: string | null; questionCount: number; questionRate: number }>;
  videosByPraise: Array<{ videoId: string; title: string | null; praiseCount: number }>;
  videosByCritique: Array<{ videoId: string; title: string | null; critiqueCount: number }>;
  videosByPurchase: Array<{ videoId: string; title: string | null; purchaseSignals: number }>;
};

export function analyzeChannelComments(videos: PerVideoCommentInput[]): ChannelCommentAnalysis {
  let totalComments = 0;
  let totalLikes = 0;
  let heartedCount = 0;
  let questionTotal = 0;
  let positive = 0;
  let negative = 0;
  let fetchedReplies = 0;
  let creatorReplies = 0;

  const intentsTotal: IntentSignals = {
    purchaseIntent: 0, productInquiry: 0, contentRequest: 0, howToQuestion: 0,
    gratitude: 0, disappointment: 0, praise: 0, correction: 0, comparison: 0, affiliation: 0,
  };

  type AuthorAgg = { name: string; channelId: string | null; videos: Set<string>; comments: number; totalLikes: number; isCreator: boolean };
  const authorAgg = new Map<string, AuthorAgg>();

  const phraseDocFreq = new Map<string, number>();
  const phraseTotal = new Map<string, number>();
  const entityDocFreq = new Map<string, number>();
  const entityTotal = new Map<string, number>();
  const emojiTotal = new Map<string, number>();
  const mentionTotal = new Map<string, number>();

  const topLiked: Array<{ videoId: string; videoTitle: string | null; author: string | null; text: string; likes: number; isHearted: boolean }> = [];

  const videosByComments: Array<{ videoId: string; title: string | null; count: number }> = [];
  const videosByQuestions: Array<{ videoId: string; title: string | null; questionCount: number; questionRate: number }> = [];
  const videosByPraise: Array<{ videoId: string; title: string | null; praiseCount: number }> = [];
  const videosByCritique: Array<{ videoId: string; title: string | null; critiqueCount: number }> = [];
  const videosByPurchase: Array<{ videoId: string; title: string | null; purchaseSignals: number }> = [];

  let videosWithComments = 0;

  for (const v of videos) {
    if (v.comments.length === 0) continue;
    videosWithComments++;
    const text = v.comments.map((c) => c.text ?? "").join(" \n ");
    const tokens = tokenize(text);

    let qCount = 0;
    let praiseHere = 0;
    let critHere = 0;
    let purchaseHere = 0;

    for (const c of v.comments) {
      totalComments++;
      totalLikes += c.likeCount ?? 0;
      if (c.isHearted) heartedCount++;
      if ((c.replyLevel ?? 0) > 0) {
        fetchedReplies++;
        if (c.authorIsCreator) creatorReplies++;
      }
      if ((c.text ?? "").includes("?")) {
        questionTotal++;
        qCount++;
      }

      const cTokens = tokenize(c.text ?? "");
      const cs = sentiment(cTokens);
      if (cs.score > 0) positive++;
      else if (cs.score < 0) negative++;

      const ci = detectIntents(c.text ?? "");
      praiseHere += ci.praise;
      critHere += ci.disappointment;
      purchaseHere += ci.purchaseIntent;
      for (const k of Object.keys(intentsTotal) as Array<keyof IntentSignals>) intentsTotal[k] += ci[k];

      const author = c.authorName ?? "(anon)";
      const key = c.authorChannelId ?? author;
      const cur = authorAgg.get(key) ?? { name: author, channelId: c.authorChannelId, videos: new Set<string>(), comments: 0, totalLikes: 0, isCreator: false };
      cur.comments++;
      cur.totalLikes += c.likeCount ?? 0;
      cur.videos.add(v.videoId);
      if (c.authorIsCreator) cur.isCreator = true;
      if (!cur.name && c.authorName) cur.name = c.authorName;
      authorAgg.set(key, cur);

      topLiked.push({
        videoId: v.videoId,
        videoTitle: v.title,
        author: c.authorName,
        text: (c.text ?? "").slice(0, 300),
        likes: c.likeCount ?? 0,
        isHearted: !!c.isHearted,
      });
    }

    // Build bigram + trigram doc-freq for channel brand-phrases
    const seenPhrases = new Set<string>();
    for (const n of [2, 3]) {
      for (const [phrase, c] of ngrams(tokens, n)) {
        if (!isSubstantive(phrase)) continue;
        phraseTotal.set(phrase, (phraseTotal.get(phrase) ?? 0) + c);
        if (!seenPhrases.has(phrase)) {
          phraseDocFreq.set(phrase, (phraseDocFreq.get(phrase) ?? 0) + 1);
          seenPhrases.add(phrase);
        }
      }
    }

    const cap = capitalizedWords(text);
    const seenCap = new Set<string>();
    for (const { word, n } of cap.top) {
      entityTotal.set(word, (entityTotal.get(word) ?? 0) + n);
      if (!seenCap.has(word)) {
        entityDocFreq.set(word, (entityDocFreq.get(word) ?? 0) + 1);
        seenCap.add(word);
      }
    }
    for (const m of text.matchAll(EMOJI_RE)) {
      const e = m[0];
      emojiTotal.set(e, (emojiTotal.get(e) ?? 0) + 1);
    }
    for (const m of text.matchAll(/@([\w.\-]+)/g)) {
      const h = (m[1] ?? "").toLowerCase();
      if (h.length < 2) continue;
      mentionTotal.set(h, (mentionTotal.get(h) ?? 0) + 1);
    }

    videosByComments.push({ videoId: v.videoId, title: v.title, count: v.comments.length });
    videosByQuestions.push({
      videoId: v.videoId,
      title: v.title,
      questionCount: qCount,
      questionRate: v.comments.length === 0 ? 0 : (qCount / v.comments.length) * 100,
    });
    if (praiseHere > 0) videosByPraise.push({ videoId: v.videoId, title: v.title, praiseCount: praiseHere });
    if (critHere > 0) videosByCritique.push({ videoId: v.videoId, title: v.title, critiqueCount: critHere });
    if (purchaseHere > 0) videosByPurchase.push({ videoId: v.videoId, title: v.title, purchaseSignals: purchaseHere });
  }

  const N = videos.length;
  const intentsRatePer100: IntentSignals = { ...intentsTotal };
  for (const k of Object.keys(intentsRatePer100) as Array<keyof IntentSignals>) {
    intentsRatePer100[k] = totalComments === 0 ? 0 : (intentsTotal[k] / totalComments) * 100;
  }

  const minVideos = Math.max(2, Math.ceil(videosWithComments * 0.15));
  const topBrandPhrases = [...phraseDocFreq.entries()]
    .filter(([, v]) => v >= minVideos)
    .sort((a, b) => b[1] - a[1] || (phraseTotal.get(b[0]) ?? 0) - (phraseTotal.get(a[0]) ?? 0))
    .slice(0, 25)
    .map(([phrase, v]) => ({ phrase, videos: v, total: phraseTotal.get(phrase) ?? 0 }));

  const topEntities = [...entityTotal.entries()]
    .sort((a, b) => b[1] - a[1] || (entityDocFreq.get(b[0]) ?? 0) - (entityDocFreq.get(a[0]) ?? 0))
    .slice(0, 30)
    .map(([word, t]) => ({ word, total: t, videos: entityDocFreq.get(word) ?? 0 }));

  const topEmojis = [...emojiTotal.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([emoji, n]) => ({ emoji, n }));
  const topMentions = [...mentionTotal.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([handle, n]) => ({ handle, n }));

  // Full superfan population: authors who commented on at least SUPERFAN_MIN_VIDEO_SHARE
  // of the channel's captured videos (floor of 2). We keep the exact count here so the
  // kiosk can show the real number; the embedded list is still a top-15 preview — the
  // full roster is served live by /channels/:id/superfans.
  const superfanMinVideos = superfanVideoThreshold(videosWithComments);
  const superfanAggs = [...authorAgg.values()]
    .filter((a) => a.videos.size >= superfanMinVideos && !a.isCreator)
    .sort((a, b) => b.videos.size - a.videos.size || b.comments - a.comments);
  // Count only identifiable authors (those with a real channel id). Anonymous
  // commenters collapse under a single name-key and can't be drilled into, so
  // excluding them keeps this in step with the live /superfans roster.
  const superfanCount = superfanAggs.filter((a) => a.channelId != null).length;
  const topSuperfans = superfanAggs
    .slice(0, 15)
    .map((a) => ({ author: a.name, channelId: a.channelId, videos: a.videos.size, comments: a.comments, totalLikes: a.totalLikes }));

  topLiked.sort((a, b) => b.likes - a.likes);
  videosByComments.sort((a, b) => b.count - a.count);
  videosByQuestions.sort((a, b) => b.questionCount - a.questionCount);
  videosByPraise.sort((a, b) => b.praiseCount - a.praiseCount);
  videosByCritique.sort((a, b) => b.critiqueCount - a.critiqueCount);
  videosByPurchase.sort((a, b) => b.purchaseSignals - a.purchaseSignals);

  return {
    generatedAt: new Date().toISOString(),
    videoCount: N,
    videosWithComments,
    totalComments,
    avgCommentsPerVideo: N === 0 ? 0 : totalComments / N,
    totalLikes,
    heartedCount,
    fetchedReplies,
    creatorReplies,
    uniqueCommenters: authorAgg.size,
    superfanCount,
    superfanMinVideos,
    topSuperfans,
    topBrandPhrases,
    topEntities,
    topEmojis,
    topMentions,
    intentsTotal,
    intentsRatePer100,
    questionRate: totalComments === 0 ? 0 : (questionTotal / totalComments) * 100,
    positivePct: totalComments === 0 ? 0 : (positive / totalComments) * 100,
    negativePct: totalComments === 0 ? 0 : (negative / totalComments) * 100,
    topLikedComments: topLiked.slice(0, 15),
    videosByComments: videosByComments.slice(0, 12),
    videosByQuestions: videosByQuestions.slice(0, 12),
    videosByPraise: videosByPraise.slice(0, 12),
    videosByCritique: videosByCritique.slice(0, 12),
    videosByPurchase: videosByPurchase.slice(0, 12),
  };
}
