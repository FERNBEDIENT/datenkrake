import { STOPWORDS, FILLERS } from "./stopwords.js";
import { sentiment } from "./sentiment.js";
import { tokenize } from "./tokenize.js";

export type Segment = { text: string; start: number; duration: number };

// ─────────────────────────────────────────────────────────────────────────────
// Lexical diversity

/** Ratio of content (non-stopword, non-filler) tokens to total tokens. 0..1. */
export function lexicalDensity(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  let content = 0;
  for (const t of tokens) if (!STOPWORDS.has(t) && !FILLERS.has(t)) content++;
  return content / tokens.length;
}

/** Moving-Average Type-Token Ratio. Length-independent diversity. Higher = richer vocab. */
export function mtld(tokens: string[], threshold = 0.72): number {
  if (tokens.length === 0) return 0;
  function pass(seq: string[]): number {
    let factors = 0;
    let types = new Set<string>();
    let length = 0;
    for (const t of seq) {
      types.add(t);
      length++;
      const ttr = types.size / length;
      if (ttr <= threshold) {
        factors++;
        types = new Set();
        length = 0;
      }
    }
    if (length > 0) {
      const ttr = types.size / length;
      factors += (1 - ttr) / (1 - threshold);
    }
    return factors > 0 ? seq.length / factors : seq.length;
  }
  const forward = pass(tokens);
  const reverse = pass([...tokens].reverse());
  return (forward + reverse) / 2;
}

/** Shannon entropy (bits) over the token distribution. Higher = less predictable speech. */
export function shannonEntropy(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
  const N = tokens.length;
  let h = 0;
  for (const c of counts.values()) {
    const p = c / N;
    h -= p * Math.log2(p);
  }
  return h;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hapax / loanwords / compounds

/** Words that appear exactly once. Often product names, foreign words, one-offs. */
export function hapaxLegomena(tokens: string[]): { count: number; ratio: number; sample: string[] } {
  const counts = new Map<string, number>();
  for (const t of tokens) {
    if (STOPWORDS.has(t) || FILLERS.has(t) || t.length < 4) continue;
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const hapaxes = [...counts.entries()].filter(([, c]) => c === 1).map(([w]) => w);
  return { count: hapaxes.length, ratio: tokens.length === 0 ? 0 : hapaxes.length / tokens.length, sample: hapaxes.slice(0, 40) };
}

const ENGLISH_HINTS = new Set<string>([
  "the","and","you","with","this","that","what","when","where","how","why","because","just","really","very",
  "have","make","made","done","done","go","goes","going","gone","get","got","getting","gotten","setup","set",
  "smart","home","app","tool","point","switch","router","bridge","mesh","gateway","stream","video","subscribe",
  "like","share","comment","bell","link","check","cool","awesome","best","worst","top","new","old","update",
  "device","camera","mode","power","update","review","unbox","unboxing","feature","features","price","cheap",
  "expensive","fast","slow","easy","hard","actually","absolutely","probably","obviously","seriously","totally",
  "tutorial","review","comparison","build","testing","control","working","help","need","want","look","looks",
]);

/** Crude English loanword detection — flags tokens that are common English words. */
export function loanwords(tokens: string[]): { count: number; ratio: number; sample: string[] } {
  const seen = new Set<string>();
  let count = 0;
  for (const t of tokens) {
    if (ENGLISH_HINTS.has(t)) {
      count++;
      seen.add(t);
    }
  }
  return { count, ratio: tokens.length === 0 ? 0 : count / tokens.length, sample: [...seen].slice(0, 30) };
}

/** German compound noun stats. Long lowercased words are usually compounds. */
export function compoundStats(tokens: string[]): {
  avgLength: number;
  longCompoundCount: number;
  longestWords: Array<{ word: string; len: number }>;
} {
  if (tokens.length === 0) return { avgLength: 0, longCompoundCount: 0, longestWords: [] };
  let total = 0;
  let longCount = 0;
  const lengthMap = new Map<string, number>();
  for (const t of tokens) {
    total += t.length;
    if (t.length >= 12 && !ENGLISH_HINTS.has(t)) {
      longCount++;
      lengthMap.set(t, t.length);
    }
  }
  const longest = [...lengthMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([word, len]) => ({ word, len }));
  return { avgLength: total / tokens.length, longCompoundCount: longCount, longestWords: longest };
}

// ─────────────────────────────────────────────────────────────────────────────
// Pronouns / register

const PRON_ICH = new Set(["ich","mich","mir","mein","meine","meinen","meiner","meines","meinem"]);
const PRON_DU = new Set(["du","dich","dir","dein","deine","deinen","deiner","deines","deinem"]);
const PRON_WIR = new Set(["wir","uns","unser","unsere","unseren","unserer","unseres","unserem"]);
// "ihr" lowercase is almost always possessive ("her/their"), so don't count it as 2nd-pl.
// "euch" is unambiguous 2nd-pl ("you all").
const PRON_IHR_PLURAL = new Set(["euch","euer","eure","euren","eurer","eures","eurem"]);

// Formal "Sie/Ihnen/Ihre/..." is spelled identically to "sie" (3rd-person she/they) except for case.
// Match on raw (case-preserving) text. Skip sentence-initial capitalization by requiring the match
// to not be preceded by sentence-end punctuation (rough heuristic).
const FORMAL_SIE_RE = /(?<![.!?]\s)(?<!^)\b(Sie|Ihnen|Ihre|Ihres|Ihrem|Ihren|Ihrer)\b/g;

export type PronounStats = {
  ich: number;
  du: number;
  wir: number;
  ihrPlural: number;
  siePolite: number;
  total: number;
  duToSieRatio: number | null; // null = du-only channel (no formal Sie hits)
};

export function pronounStats(tokens: string[], rawText: string = ""): PronounStats {
  let ich = 0, du = 0, wir = 0, ihr = 0;
  for (const t of tokens) {
    if (PRON_ICH.has(t)) ich++;
    if (PRON_DU.has(t)) du++;
    if (PRON_WIR.has(t)) wir++;
    if (PRON_IHR_PLURAL.has(t)) ihr++;
  }
  const siePolite = rawText ? (rawText.match(FORMAL_SIE_RE) ?? []).length : 0;
  return {
    ich, du, wir, ihrPlural: ihr, siePolite,
    total: ich + du + wir + ihr + siePolite,
    duToSieRatio: siePolite === 0 ? null : du / siePolite,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CTA / sponsor / question detection

const CTA_PATTERNS: Array<{ key: keyof CtaStats; re: RegExp }> = [
  { key: "subscribe", re: /\b(abonn(?:iert|ier|ier doch|ier mich)|subscribe)\b/giu },
  { key: "like", re: /\b(daumen\s*hoch|like|gefäll(?:t|s)\s*euch|lasst.*like)\b/giu },
  { key: "comment", re: /\b(schreibt.*kommentar|kommentier|in die kommentare|comment)\b/giu },
  { key: "bell", re: /\b(glocke|aktiviert.*benachrichtigung|notification)\b/giu },
  { key: "share", re: /\b(teil(?:en|t)|sharen|schick(?:t)\b)/giu },
  { key: "link", re: /\b(link.*beschreibung|in der beschreibung|link in der video|link below|description)\b/giu },
];

export type CtaStats = {
  subscribe: number;
  like: number;
  comment: number;
  bell: number;
  share: number;
  link: number;
  total: number;
};

export function ctaDetection(text: string): CtaStats {
  const r: CtaStats = { subscribe: 0, like: 0, comment: 0, bell: 0, share: 0, link: 0, total: 0 };
  for (const { key, re } of CTA_PATTERNS) {
    const n = (text.match(re) ?? []).length;
    r[key] = n;
    r.total += n;
  }
  return r;
}

const SPONSOR_RE = /\b(werbung|sponsoring|sponsored|anzeige|dieses video wird (?:präsentiert|unterstützt)|in zusammenarbeit mit|danke an .{1,40} (?:für|dass)|gesponsert|partner(?:in)? dieser folge|partner dieses videos|code .{1,30} für|rabatt(?:code)? .{1,30}|gutschein(?:code)? .{1,30}|werbepartner|brand deal)\b/giu;

export function sponsorDetection(segments: Segment[]): { count: number; samples: Array<{ text: string; start: number }> } {
  const samples: Array<{ text: string; start: number }> = [];
  let count = 0;
  for (const seg of segments) {
    const matches = seg.text.match(SPONSOR_RE);
    if (matches) {
      count += matches.length;
      if (samples.length < 8) samples.push({ text: seg.text.trim(), start: seg.start });
    }
  }
  return { count, samples };
}

const QUESTION_WORDS = new Set(["wie","warum","weshalb","wieso","was","wer","wem","wen","wo","wohin","woher","wann","welche","welcher","welches","welchen","ob"]);

export function questionStats(text: string, tokens: string[]): {
  questionMarks: number;
  questionTokens: number;
  questionDensityPer100Sent: number;
} {
  const qm = (text.match(/\?/g) ?? []).length;
  let qw = 0;
  for (const t of tokens) if (QUESTION_WORDS.has(t)) qw++;
  return {
    questionMarks: qm,
    questionTokens: qw,
    questionDensityPer100Sent: 0, // filled in by caller who knows sentence count
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Named-entity proxy (capitalized words in raw transcript text)

const CAPITALIZED_RE = /\b([A-ZÄÖÜ][a-zäöü]{3,})\b/g;

export function capitalizedWords(text: string, opts: { dropAt?: Set<string> } = {}): {
  total: number;
  unique: number;
  top: Array<{ word: string; n: number }>;
} {
  const counts = new Map<string, number>();
  let total = 0;
  for (const m of text.matchAll(CAPITALIZED_RE)) {
    const w = (m[1] ?? "").trim();
    if (!w) continue;
    if (opts.dropAt?.has(w.toLowerCase())) continue;
    total++;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 25)
    .map(([word, n]) => ({ word, n }));
  return { total, unique: counts.size, top };
}

// ─────────────────────────────────────────────────────────────────────────────
// Co-occurrence

export function coOccurrencePairs(tokens: string[], window = 5, top = 20): Array<{ a: string; b: string; n: number }> {
  const filtered = tokens.filter((t) => !STOPWORDS.has(t) && !FILLERS.has(t) && t.length > 2);
  const counts = new Map<string, number>();
  for (let i = 0; i < filtered.length; i++) {
    const a = filtered[i]!;
    for (let j = i + 1; j < Math.min(i + 1 + window, filtered.length); j++) {
      const b = filtered[j]!;
      if (a === b) continue;
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
    .slice(0, top)
    .map(([k, n]) => {
      const [a, b] = k.split("|") as [string, string];
      return { a, b, n };
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Pauses + sections

export function pauseStats(segments: Segment[]): {
  count: number;
  maxGapS: number;
  medianGapS: number;
  longestGaps: Array<{ atSecond: number; gapS: number }>;
} {
  if (segments.length < 2) return { count: 0, maxGapS: 0, medianGapS: 0, longestGaps: [] };
  const gaps: Array<{ atSecond: number; gapS: number }> = [];
  for (let i = 0; i < segments.length - 1; i++) {
    const cur = segments[i]!;
    const nxt = segments[i + 1]!;
    const gap = nxt.start - (cur.start + (cur.duration ?? 0));
    if (gap >= 1.5) gaps.push({ atSecond: cur.start + (cur.duration ?? 0), gapS: gap });
  }
  if (gaps.length === 0) return { count: 0, maxGapS: 0, medianGapS: 0, longestGaps: [] };
  const sorted = [...gaps].sort((a, b) => a.gapS - b.gapS);
  const median = sorted[Math.floor(sorted.length / 2)]!.gapS;
  const longest = [...gaps].sort((a, b) => b.gapS - a.gapS).slice(0, 6);
  return { count: gaps.length, maxGapS: sorted[sorted.length - 1]!.gapS, medianGapS: median, longestGaps: longest };
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-minute timelines

export function sentimentPerMinute(segments: Segment[]): number[] {
  const buckets: Array<{ pos: number; neg: number; total: number }> = [];
  for (const seg of segments) {
    const minute = Math.floor(seg.start / 60);
    while (buckets.length <= minute) buckets.push({ pos: 0, neg: 0, total: 0 });
    const tks = tokenize(seg.text);
    const s = sentiment(tks);
    buckets[minute]!.pos += s.positive;
    buckets[minute]!.neg += s.negative;
    buckets[minute]!.total += tks.length;
  }
  return buckets.map((b) => (b.total === 0 ? 0 : ((b.pos - b.neg) / b.total) * 1000));
}

export function paceStats(tokensPerMinute: number[]): {
  meanWpm: number;
  stdWpm: number;
  maxWpm: number;
  minWpm: number;
} {
  if (tokensPerMinute.length === 0) return { meanWpm: 0, stdWpm: 0, maxWpm: 0, minWpm: 0 };
  const mean = tokensPerMinute.reduce((a, b) => a + b, 0) / tokensPerMinute.length;
  const variance = tokensPerMinute.reduce((a, b) => a + (b - mean) ** 2, 0) / tokensPerMinute.length;
  return {
    meanWpm: mean,
    stdWpm: Math.sqrt(variance),
    maxWpm: Math.max(...tokensPerMinute),
    minWpm: Math.min(...tokensPerMinute),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sentence-length distribution

export function sentenceLengthDistribution(sentenceStrings: string[]): {
  short: number;
  medium: number;
  long: number;
  veryLong: number;
} {
  let s = 0, m = 0, l = 0, vl = 0;
  for (const sent of sentenceStrings) {
    const n = (sent.toLowerCase().match(/[a-zäöüß]+/g) ?? []).length;
    if (n <= 5) s++;
    else if (n <= 12) m++;
    else if (n <= 20) l++;
    else vl++;
  }
  return { short: s, medium: m, long: l, veryLong: vl };
}
