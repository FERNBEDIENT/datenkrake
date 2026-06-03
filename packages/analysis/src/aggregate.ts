import { FILLERS, STOPWORDS } from "./stopwords.js";
import { fullText, sentences, syllableCount, tokenize } from "./tokenize.js";
import { ngrams, isSubstantive } from "./ngrams.js";
import { sentiment } from "./sentiment.js";
import {
  capitalizedWords,
  coOccurrencePairs,
  ctaDetection,
  hapaxLegomena,
  lexicalDensity,
  loanwords,
  mtld,
  pronounStats,
  sponsorDetection,
  type CtaStats,
  type PronounStats,
} from "./metrics.js";
import type { TranscriptSegment } from "./analyze.js";

export type PerVideoInput = {
  videoId: string;
  title: string | null;
  publishedAt: Date | null;
  segments: TranscriptSegment[];
};

export type ChannelAnalysis = {
  generatedAt: string;

  videoCount: number;
  totalTokens: number;
  totalDurationSeconds: number;
  vocabularySize: number;
  avgFleschGerman: number | null;
  avgWordsPerMinute: number | null;
  avgFillerRate: number | null;
  avgSentimentScore: number | null;
  avgLexicalDensity: number | null;
  avgMtld: number | null;

  // Brand vocab
  brandTokens: Array<{ token: string; videos: number; total: number }>;
  brandPhrases: Array<{ phrase: string; videos: number; total: number }>;
  fillerProfile: Array<{ filler: string; total: number; videos: number }>;
  distinctivePerVideo: Array<{ videoId: string; title: string | null; topPhrases: Array<{ phrase: string; score: number }> }>;

  // Register
  pronounProfile: PronounStats;
  registerLabel: "very-informal-du" | "informal-du" | "mixed" | "formal-sie";

  // CTAs / sponsor
  ctaProfile: CtaStats;
  ctaPerVideo: number;
  sponsorVideoCount: number;
  sponsorVideos: Array<{ videoId: string; title: string | null; mentionCount: number }>;

  // Entities
  topCapitalizedEntities: Array<{ word: string; total: number; videos: number }>;

  // Co-occurrence
  topChannelCoOccurrence: Array<{ a: string; b: string; n: number }>;

  // Style fingerprint (multi-dim 0..1 normalized within channel)
  styleFingerprint: {
    pace: number; // higher = faster speech
    diversity: number; // higher = richer vocab
    fillers: number; // higher = more disfluencies
    formality: number; // 0 = full du, 1 = full Sie
    sentimentTilt: number; // 0=neutral, +/- = positive/negative tilt (clamped to -1..1)
    questionDensity: number; // questions per 100 sentences (normalized)
    englishMix: number; // loanword ratio
  };

  // Vocab growth curve (cumulative unique tokens in publish order)
  vocabularyGrowth: Array<{ videoIndex: number; cumulativeUnique: number }>;

  // Hapax per video
  hapaxLeaders: Array<{ videoId: string; title: string | null; hapaxCount: number; hapaxRatio: number }>;

  // Consistency: average jaccard of each video's vocab with channel vocab
  vocabConsistency: number;

  // Title vs transcript overlap
  titleTranscriptOverlap: number;

  // Recent vs old vocabulary
  recentVsOldNewTokens: { recent: number; old: number; recentOnly: number; oldOnly: number };

  // English/loanword channel-wide
  englishMixRatio: number;

  // Question-style scores
  questionMarksTotal: number;
  questionMarksPerVideo: number;
};

const log2 = (x: number) => Math.log(x) / Math.LN2;

function clamp(v: number, a = -1, b = 1): number {
  return Math.max(a, Math.min(b, v));
}

export function analyzeChannel(videos: PerVideoInput[]): ChannelAnalysis {
  const perVideoTokens: Array<{
    videoId: string;
    tokens: string[];
    text: string;
    title: string | null;
    publishedAt: Date | null;
    segments: TranscriptSegment[];
  }> = [];
  for (const v of videos) {
    const text = fullText(v.segments);
    perVideoTokens.push({
      videoId: v.videoId,
      tokens: tokenize(text),
      text,
      title: v.title,
      publishedAt: v.publishedAt,
      segments: v.segments,
    });
  }

  const N = perVideoTokens.length;

  // unigram doc freq + totals
  const tokenDocFreq = new Map<string, number>();
  const tokenTotal = new Map<string, number>();
  for (const v of perVideoTokens) {
    const seen = new Set<string>();
    for (const t of v.tokens) {
      tokenTotal.set(t, (tokenTotal.get(t) ?? 0) + 1);
      if (!seen.has(t)) {
        tokenDocFreq.set(t, (tokenDocFreq.get(t) ?? 0) + 1);
        seen.add(t);
      }
    }
  }

  // phrase doc freq for tf-idf (bigrams + trigrams)
  const phraseDocFreq = new Map<string, number>();
  const phraseTotal = new Map<string, number>();
  const perVideoPhraseCounts = new Map<string, Map<string, number>>();
  for (const v of perVideoTokens) {
    const counts = new Map<string, number>();
    for (const n of [2, 3]) {
      for (const [phrase, c] of ngrams(v.tokens, n)) {
        if (!isSubstantive(phrase)) continue;
        counts.set(phrase, (counts.get(phrase) ?? 0) + c);
        phraseTotal.set(phrase, (phraseTotal.get(phrase) ?? 0) + c);
      }
    }
    perVideoPhraseCounts.set(v.videoId, counts);
    for (const phrase of counts.keys()) phraseDocFreq.set(phrase, (phraseDocFreq.get(phrase) ?? 0) + 1);
  }

  const brandTokens = [...tokenDocFreq.entries()]
    .filter(([t]) => !STOPWORDS.has(t) && !FILLERS.has(t) && t.length > 2)
    .sort((a, b) => b[1] - a[1] || (tokenTotal.get(b[0]) ?? 0) - (tokenTotal.get(a[0]) ?? 0))
    .slice(0, 40)
    .map(([token, vids]) => ({ token, videos: vids, total: tokenTotal.get(token) ?? 0 }));

  const brandPhrases = [...phraseDocFreq.entries()]
    .filter(([, vids]) => vids >= Math.max(2, Math.ceil(N * 0.15)))
    .sort((a, b) => b[1] - a[1] || (phraseTotal.get(b[0]) ?? 0) - (phraseTotal.get(a[0]) ?? 0))
    .slice(0, 25)
    .map(([phrase, vids]) => ({ phrase, videos: vids, total: phraseTotal.get(phrase) ?? 0 }));

  const distinctive: ChannelAnalysis["distinctivePerVideo"] = [];
  for (const v of perVideoTokens) {
    const counts = perVideoPhraseCounts.get(v.videoId) ?? new Map();
    const scored = [...counts.entries()]
      .map(([phrase, c]) => {
        const df = phraseDocFreq.get(phrase) ?? 1;
        const idf = log2((N + 1) / (df + 1)) + 1;
        return { phrase, score: c * idf };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
    if (scored.length > 0) distinctive.push({ videoId: v.videoId, title: v.title, topPhrases: scored });
  }

  const fillerTotals = new Map<string, { total: number; videos: number }>();
  for (const v of perVideoTokens) {
    const seen = new Set<string>();
    for (const t of v.tokens) {
      if (!FILLERS.has(t)) continue;
      const cur = fillerTotals.get(t) ?? { total: 0, videos: 0 };
      cur.total++;
      if (!seen.has(t)) {
        cur.videos++;
        seen.add(t);
      }
      fillerTotals.set(t, cur);
    }
  }
  const fillerProfile = [...fillerTotals.entries()]
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 15)
    .map(([filler, x]) => ({ filler, total: x.total, videos: x.videos }));

  // Capitalized entities aggregated
  const capDocFreq = new Map<string, number>();
  const capTotal = new Map<string, number>();
  for (const v of perVideoTokens) {
    const cap = capitalizedWords(v.text);
    const seen = new Set<string>();
    for (const { word, n } of cap.top) {
      capTotal.set(word, (capTotal.get(word) ?? 0) + n);
      if (!seen.has(word)) {
        capDocFreq.set(word, (capDocFreq.get(word) ?? 0) + 1);
        seen.add(word);
      }
    }
  }
  const topCapitalizedEntities = [...capTotal.entries()]
    .sort((a, b) => b[1] - a[1] || (capDocFreq.get(b[0]) ?? 0) - (capDocFreq.get(a[0]) ?? 0))
    .slice(0, 30)
    .map(([word, total]) => ({ word, total, videos: capDocFreq.get(word) ?? 0 }));

  // Channel-wide co-occurrence: aggregate per-video pairs
  const coOccAgg = new Map<string, number>();
  for (const v of perVideoTokens) {
    for (const { a, b, n } of coOccurrencePairs(v.tokens, 5, 30)) {
      const key = `${a}|${b}`;
      coOccAgg.set(key, (coOccAgg.get(key) ?? 0) + n);
    }
  }
  const topChannelCoOccurrence = [...coOccAgg.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 25)
    .map(([k, n]) => {
      const [a, b] = k.split("|") as [string, string];
      return { a, b, n };
    });

  // CTA aggregation
  const ctaTotals: CtaStats = { subscribe: 0, like: 0, comment: 0, bell: 0, share: 0, link: 0, total: 0 };
  for (const v of perVideoTokens) {
    const c = ctaDetection(v.text);
    ctaTotals.subscribe += c.subscribe;
    ctaTotals.like += c.like;
    ctaTotals.comment += c.comment;
    ctaTotals.bell += c.bell;
    ctaTotals.share += c.share;
    ctaTotals.link += c.link;
    ctaTotals.total += c.total;
  }

  // Sponsor detection per video
  const sponsorVideos: Array<{ videoId: string; title: string | null; mentionCount: number }> = [];
  for (const v of perVideoTokens) {
    const s = sponsorDetection(v.segments);
    if (s.count > 0) sponsorVideos.push({ videoId: v.videoId, title: v.title, mentionCount: s.count });
  }
  sponsorVideos.sort((a, b) => b.mentionCount - a.mentionCount);

  // Hapax leaders
  const hapaxLeaders = perVideoTokens
    .map((v) => {
      const h = hapaxLegomena(v.tokens);
      return { videoId: v.videoId, title: v.title, hapaxCount: h.count, hapaxRatio: h.ratio };
    })
    .sort((a, b) => b.hapaxRatio - a.hapaxRatio)
    .slice(0, 12);

  // Register: aggregated pronoun stats
  const aggPron: PronounStats = { ich: 0, du: 0, wir: 0, ihrPlural: 0, siePolite: 0, total: 0, duToSieRatio: 0 };
  for (const v of perVideoTokens) {
    const p = pronounStats(v.tokens, v.text);
    aggPron.ich += p.ich;
    aggPron.du += p.du;
    aggPron.wir += p.wir;
    aggPron.ihrPlural += p.ihrPlural;
    aggPron.siePolite += p.siePolite;
    aggPron.total += p.total;
  }
  aggPron.duToSieRatio = aggPron.siePolite === 0 ? null : aggPron.du / aggPron.siePolite;
  let registerLabel: ChannelAnalysis["registerLabel"];
  const ratio = aggPron.duToSieRatio;
  if (ratio === null || ratio > 20) registerLabel = "very-informal-du";
  else if (ratio > 4) registerLabel = "informal-du";
  else if (ratio > 0.5) registerLabel = "mixed";
  else registerLabel = "formal-sie";

  // Title/transcript overlap
  const titleTokens = new Set<string>();
  for (const v of perVideoTokens) {
    if (!v.title) continue;
    for (const t of tokenize(v.title)) if (!STOPWORDS.has(t)) titleTokens.add(t);
  }
  const transcriptTokens = new Set<string>([...tokenTotal.keys()].filter((t) => !STOPWORDS.has(t)));
  let overlap = 0;
  for (const t of titleTokens) if (transcriptTokens.has(t)) overlap++;
  const titleTranscriptOverlap = titleTokens.size === 0 ? 0 : overlap / titleTokens.size;

  // Recent vs old vocab
  const dated = perVideoTokens.filter((v) => v.publishedAt).sort((a, b) => a.publishedAt!.getTime() - b.publishedAt!.getTime());
  const old5 = dated.slice(0, 5);
  const new5 = dated.slice(-5);
  const oldVocab = new Set<string>();
  const newVocab = new Set<string>();
  for (const v of old5) for (const t of v.tokens) if (!STOPWORDS.has(t)) oldVocab.add(t);
  for (const v of new5) for (const t of v.tokens) if (!STOPWORDS.has(t)) newVocab.add(t);
  const recentOnly = [...newVocab].filter((t) => !oldVocab.has(t)).length;
  const oldOnly = [...oldVocab].filter((t) => !newVocab.has(t)).length;

  // Vocab growth curve in publish order
  const vocabGrowth: Array<{ videoIndex: number; cumulativeUnique: number }> = [];
  {
    const seenSet = new Set<string>();
    const sequence = dated.length > 0 ? dated : perVideoTokens;
    let i = 0;
    for (const v of sequence) {
      for (const t of v.tokens) if (!STOPWORDS.has(t)) seenSet.add(t);
      vocabGrowth.push({ videoIndex: ++i, cumulativeUnique: seenSet.size });
    }
  }

  // Totals + averages
  let totalTokens = 0;
  let totalDuration = 0;
  let wpmSum = 0;
  let wpmN = 0;
  let fleschSum = 0;
  let fleschN = 0;
  let fillerRateSum = 0;
  let fillerRateN = 0;
  let sentimentSum = 0;
  let sentimentN = 0;
  let lexDensitySum = 0;
  let lexDensityN = 0;
  let mtldSum = 0;
  let mtldN = 0;
  let qmTotal = 0;
  let englishCount = 0;
  let englishTotal = 0;
  let ctaPerVideoSum = 0;

  // Per-video vocab consistency vs channel
  let consistencySum = 0;
  let consistencyN = 0;

  for (const v of perVideoTokens) {
    const tks = v.tokens;
    totalTokens += tks.length;
    const segLast = v.segments[v.segments.length - 1];
    const dur = segLast ? segLast.start + (segLast.duration ?? 0) : 0;
    totalDuration += dur;
    if (dur > 0) {
      wpmSum += (tks.length / dur) * 60;
      wpmN++;
    }
    if (tks.length > 0) {
      const fillers = tks.reduce((acc, t) => acc + (FILLERS.has(t) ? 1 : 0), 0);
      fillerRateSum += (fillers / tks.length) * 1000;
      fillerRateN++;

      const sents = sentences(v.text);
      if (sents.length > 0) {
        const asl = tks.length / sents.length;
        let syl = 0;
        for (const t of tks) syl += syllableCount(t);
        const asw = syl / tks.length;
        fleschSum += 180 - asl - 58.5 * asw;
        fleschN++;
      }

      const s = sentiment(tks);
      sentimentSum += s.normalizedScore;
      sentimentN++;

      lexDensitySum += lexicalDensity(tks);
      lexDensityN++;

      mtldSum += mtld(tks);
      mtldN++;

      const lw = loanwords(tks);
      englishCount += lw.count;
      englishTotal += tks.length;

      const c = ctaDetection(v.text);
      ctaPerVideoSum += c.total;

      qmTotal += (v.text.match(/\?/g) ?? []).length;

      // Vocab consistency: jaccard with channel-wide vocab
      const vSet = new Set<string>(tks.filter((t) => !STOPWORDS.has(t)));
      const channelSet = transcriptTokens;
      const intersection = [...vSet].filter((t) => channelSet.has(t)).length;
      const union = vSet.size + channelSet.size - intersection;
      if (union > 0) {
        consistencySum += intersection / union;
        consistencyN++;
      }
    }
  }

  const avgWpm = wpmN === 0 ? null : wpmSum / wpmN;
  const avgFiller = fillerRateN === 0 ? null : fillerRateSum / fillerRateN;
  const avgSent = sentimentN === 0 ? null : sentimentSum / sentimentN;
  const avgLex = lexDensityN === 0 ? null : lexDensitySum / lexDensityN;
  const avgMtld = mtldN === 0 ? null : mtldSum / mtldN;

  const englishMixRatio = englishTotal === 0 ? 0 : englishCount / englishTotal;
  const ctaPerVideo = N === 0 ? 0 : ctaPerVideoSum / N;

  // Style fingerprint: each dimension is a roughly-normalized score
  const styleFingerprint = {
    pace: avgWpm != null ? Math.min(1, avgWpm / 220) : 0,
    diversity: avgMtld != null ? Math.min(1, avgMtld / 200) : 0,
    fillers: avgFiller != null ? Math.min(1, avgFiller / 100) : 0,
    formality:
      aggPron.duToSieRatio === Infinity
        ? 0
        : aggPron.du + aggPron.siePolite === 0
          ? 0.5
          : aggPron.siePolite / (aggPron.du + aggPron.siePolite),
    sentimentTilt: avgSent != null ? clamp(avgSent / 30) : 0,
    questionDensity: N === 0 ? 0 : Math.min(1, qmTotal / (N * 25)),
    englishMix: Math.min(1, englishMixRatio * 30),
  };

  return {
    generatedAt: new Date().toISOString(),

    videoCount: N,
    totalTokens,
    totalDurationSeconds: totalDuration,
    vocabularySize: tokenDocFreq.size,
    avgFleschGerman: fleschN === 0 ? null : fleschSum / fleschN,
    avgWordsPerMinute: avgWpm,
    avgFillerRate: avgFiller,
    avgSentimentScore: avgSent,
    avgLexicalDensity: avgLex,
    avgMtld,

    brandTokens,
    brandPhrases,
    fillerProfile,
    distinctivePerVideo: distinctive.slice(0, 40),

    pronounProfile: aggPron,
    registerLabel,

    ctaProfile: ctaTotals,
    ctaPerVideo,
    sponsorVideoCount: sponsorVideos.length,
    sponsorVideos: sponsorVideos.slice(0, 15),

    topCapitalizedEntities,
    topChannelCoOccurrence,

    styleFingerprint,
    vocabularyGrowth: vocabGrowth,
    hapaxLeaders,
    vocabConsistency: consistencyN === 0 ? 0 : consistencySum / consistencyN,
    titleTranscriptOverlap,
    recentVsOldNewTokens: { recent: newVocab.size, old: oldVocab.size, recentOnly, oldOnly },

    englishMixRatio,
    questionMarksTotal: qmTotal,
    questionMarksPerVideo: N === 0 ? 0 : qmTotal / N,
  };
}
