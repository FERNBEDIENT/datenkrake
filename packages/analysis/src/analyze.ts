import { FILLERS, STOPWORDS } from "./stopwords.js";
import { fullText, sentences, syllableCount, tokenize, tokensWithTime } from "./tokenize.js";
import { ngrams, topK, topNgrams } from "./ngrams.js";
import { sentiment, type SentimentResult } from "./sentiment.js";
import {
  capitalizedWords,
  coOccurrencePairs,
  compoundStats,
  ctaDetection,
  hapaxLegomena,
  lexicalDensity,
  loanwords,
  mtld,
  paceStats,
  pauseStats,
  pronounStats,
  questionStats,
  sentenceLengthDistribution,
  sentimentPerMinute,
  shannonEntropy,
  sponsorDetection,
  type CtaStats,
  type PronounStats,
} from "./metrics.js";

export type TranscriptSegment = { text: string; start: number; duration: number };

export type VideoAnalysis = {
  generatedAt: string;
  language: string | null;

  // raw counts
  segmentCount: number;
  tokenCount: number;
  uniqueTokens: number;
  sentenceCount: number;
  durationSeconds: number;

  // basic derived
  typeTokenRatio: number;
  wordsPerMinute: number | null;
  avgWordLength: number;
  avgSentenceLengthWords: number;
  fleschGerman: number | null;

  // diversity
  mtld: number;
  lexicalDensity: number;
  shannonEntropy: number;

  // fillers
  fillerCount: number;
  fillerRate: number;
  topFillers: Array<{ phrase: string; n: number }>;

  // n-grams
  topUnigrams: Array<{ phrase: string; n: number }>;
  topBigrams: Array<{ phrase: string; n: number }>;
  topTrigrams: Array<{ phrase: string; n: number }>;
  topQuadgrams: Array<{ phrase: string; n: number }>;
  catchphrases: Array<{ phrase: string; n: number }>;

  // co-occurrence
  coOccurrencePairs: Array<{ a: string; b: string; n: number }>;

  // sentiment
  sentiment: SentimentResult;
  sentimentPerMinute: number[];

  // structure / pacing
  opener: string;
  closer: string;
  tokensPerMinute: number[];
  paceStats: { meanWpm: number; stdWpm: number; maxWpm: number; minWpm: number };
  pauseStats: { count: number; maxGapS: number; medianGapS: number; longestGaps: Array<{ atSecond: number; gapS: number }> };
  sentenceLengthDistribution: { short: number; medium: number; long: number; veryLong: number };

  // register
  pronouns: PronounStats;

  // questions
  questionMarks: number;
  questionTokens: number;
  questionDensityPer100Sent: number;

  // ctas / sponsor
  ctas: CtaStats;
  sponsorMentionCount: number;
  sponsorSamples: Array<{ text: string; start: number }>;

  // named entities (capitalized words)
  capitalizedUnique: number;
  capitalizedTotal: number;
  topCapitalized: Array<{ word: string; n: number }>;

  // compounds / loanwords / hapax
  longCompoundCount: number;
  longestWords: Array<{ word: string; len: number }>;
  loanwordsCount: number;
  loanwordsRatio: number;
  loanwordsSample: string[];
  hapaxCount: number;
  hapaxRatio: number;
  hapaxSample: string[];

  // numerics
  numbersSpoken: number;
  pricesSpoken: number;
  percentSpoken: number;
};

function fleschGerman(tokens: string[], sentenceN: number): number | null {
  if (tokens.length === 0 || sentenceN === 0) return null;
  const asl = tokens.length / sentenceN;
  let syl = 0;
  for (const t of tokens) syl += syllableCount(t);
  const asw = syl / tokens.length;
  return 180 - asl - 58.5 * asw;
}

const NUMBER_RE = /\b\d+([.,]\d+)?\b/g;
const PRICE_RE = /\b\d+([.,]\d+)?\s*(€|euro|eur|cent|cents|dollar|\$)\b/giu;
const PERCENT_RE = /\b\d+([.,]\d+)?\s*(%|prozent)\b/giu;

export function analyzeVideo(segments: TranscriptSegment[], opts: { language?: string | null } = {}): VideoAnalysis {
  const text = fullText(segments);
  const tokens = tokenize(text);
  const sents = sentences(text);
  const timed = tokensWithTime(segments);
  const lastSeg = segments[segments.length - 1];
  const durationSeconds = lastSeg ? lastSeg.start + (lastSeg.duration ?? 0) : 0;

  const unigramCounts = ngrams(tokens, 1);
  const filterFiller = (entries: Array<[string, number]>) =>
    entries.filter(([w]) => !FILLERS.has(w) && !STOPWORDS.has(w));

  const fillerCount = tokens.reduce((acc, t) => acc + (FILLERS.has(t) ? 1 : 0), 0);
  const topFillers = topK(new Map(tokens.filter((t) => FILLERS.has(t)).map((t) => [t, (unigramCounts.get(t) ?? 0)])), 12)
    .map((e) => ({ phrase: e.key, n: e.n }));

  const totalLetters = tokens.reduce((acc, t) => acc + t.length, 0);

  const tokensPerMinute: number[] = [];
  for (const tt of timed) {
    const bucket = Math.floor(tt.start / 60);
    while (tokensPerMinute.length <= bucket) tokensPerMinute.push(0);
    tokensPerMinute[bucket] = (tokensPerMinute[bucket] ?? 0) + 1;
  }

  const numbers = (text.match(NUMBER_RE) ?? []).length;
  const prices = (text.match(PRICE_RE) ?? []).length;
  const percents = (text.match(PERCENT_RE) ?? []).length;

  const openerTokens = tokens.slice(0, 30).join(" ");
  const closerTokens = tokens.slice(-30).join(" ");

  const catchphrases = topNgrams(tokens, 5, 8);

  const qs = questionStats(text, tokens);
  qs.questionDensityPer100Sent = sents.length === 0 ? 0 : (qs.questionMarks / sents.length) * 100;

  const sponsor = sponsorDetection(segments);
  const cap = capitalizedWords(text);
  const compounds = compoundStats(tokens);
  const lw = loanwords(tokens);
  const hp = hapaxLegomena(tokens);

  return {
    generatedAt: new Date().toISOString(),
    language: opts.language ?? null,

    segmentCount: segments.length,
    tokenCount: tokens.length,
    uniqueTokens: unigramCounts.size,
    sentenceCount: sents.length,
    durationSeconds,

    typeTokenRatio: tokens.length === 0 ? 0 : unigramCounts.size / tokens.length,
    wordsPerMinute: durationSeconds > 0 ? (tokens.length / durationSeconds) * 60 : null,
    avgWordLength: tokens.length === 0 ? 0 : totalLetters / tokens.length,
    avgSentenceLengthWords: sents.length === 0 ? 0 : tokens.length / sents.length,
    fleschGerman: fleschGerman(tokens, sents.length),

    mtld: mtld(tokens),
    lexicalDensity: lexicalDensity(tokens),
    shannonEntropy: shannonEntropy(tokens),

    fillerCount,
    fillerRate: tokens.length === 0 ? 0 : (fillerCount / tokens.length) * 1000,
    topFillers,

    topUnigrams: topK(new Map(filterFiller([...unigramCounts])), 30).map((e) => ({ phrase: e.key, n: e.n })),
    topBigrams: topNgrams(tokens, 2, 30),
    topTrigrams: topNgrams(tokens, 3, 30),
    topQuadgrams: topNgrams(tokens, 4, 20),
    catchphrases,

    coOccurrencePairs: coOccurrencePairs(tokens, 5, 20),

    sentiment: sentiment(tokens),
    sentimentPerMinute: sentimentPerMinute(segments),

    opener: openerTokens,
    closer: closerTokens,
    tokensPerMinute,
    paceStats: paceStats(tokensPerMinute),
    pauseStats: pauseStats(segments),
    sentenceLengthDistribution: sentenceLengthDistribution(sents),

    pronouns: pronounStats(tokens, text),

    questionMarks: qs.questionMarks,
    questionTokens: qs.questionTokens,
    questionDensityPer100Sent: qs.questionDensityPer100Sent,

    ctas: ctaDetection(text),
    sponsorMentionCount: sponsor.count,
    sponsorSamples: sponsor.samples,

    capitalizedUnique: cap.unique,
    capitalizedTotal: cap.total,
    topCapitalized: cap.top,

    longCompoundCount: compounds.longCompoundCount,
    longestWords: compounds.longestWords,
    loanwordsCount: lw.count,
    loanwordsRatio: lw.ratio,
    loanwordsSample: lw.sample,
    hapaxCount: hp.count,
    hapaxRatio: hp.ratio,
    hapaxSample: hp.sample,

    numbersSpoken: numbers,
    pricesSpoken: prices,
    percentSpoken: percents,
  };
}
