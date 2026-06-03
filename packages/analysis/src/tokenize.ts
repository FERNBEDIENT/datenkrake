const WORD_RE = /[a-zäöüß][a-zäöüß0-9'\-]*/giu;
const SENTENCE_END_RE = /[.!?…]+/g;

export type TimedToken = { token: string; start: number };

/** Lowercase German-aware tokenizer. Returns just the tokens. */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(WORD_RE) ?? []).filter(Boolean);
}

/** Split into sentence-ish chunks. Cheap heuristic — transcripts rarely have proper punctuation. */
export function sentences(text: string): string[] {
  return text
    .split(SENTENCE_END_RE)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Distribute each segment's tokens evenly across its duration. Returns [(token, start_seconds), ...]. */
export function tokensWithTime(segments: { text: string; start: number; duration: number }[]): TimedToken[] {
  const out: TimedToken[] = [];
  for (const seg of segments) {
    const words = (seg.text.toLowerCase().match(WORD_RE) ?? []).filter(Boolean);
    if (words.length === 0) continue;
    const step = (seg.duration ?? 0) / Math.max(words.length, 1);
    for (let i = 0; i < words.length; i++) out.push({ token: words[i]!, start: seg.start + i * step });
  }
  return out;
}

const VOWELS_DE = new Set(["a","e","i","o","u","ä","ö","ü","y"]);

/** Crude syllable count for German. Used for Flesch-style readability. */
export function syllableCount(word: string): number {
  let n = 0;
  let prevVowel = false;
  for (const ch of word) {
    const v = VOWELS_DE.has(ch);
    if (v && !prevVowel) n++;
    prevVowel = v;
  }
  return Math.max(1, n);
}

export function fullText(segments: { text: string }[]): string {
  return segments.map((s) => s.text.trim()).filter(Boolean).join(" ");
}
