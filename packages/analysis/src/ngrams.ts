import { STOPWORDS } from "./stopwords.js";

/** Generic n-gram counter over a token stream. */
export function ngrams(tokens: string[], n: number): Map<string, number> {
  const out = new Map<string, number>();
  if (tokens.length < n) return out;
  for (let i = 0; i <= tokens.length - n; i++) {
    const window = tokens.slice(i, i + n).join(" ");
    out.set(window, (out.get(window) ?? 0) + 1);
  }
  return out;
}

/** Top-K entries from a counter map, sorted by count desc, then alphabetic. */
export function topK<T>(counts: Map<T, number>, k: number): Array<{ key: T; n: number }> {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .slice(0, k)
    .map(([key, n]) => ({ key, n }));
}

/** An n-gram is "substantive" if it has at least one non-stopword AND doesn't end with one
 * (helps surface meaningful phrases over function-word noise). */
export function isSubstantive(phrase: string): boolean {
  const parts = phrase.split(" ");
  if (parts.length === 0) return false;
  const last = parts[parts.length - 1]!;
  if (STOPWORDS.has(last)) return false;
  const first = parts[0]!;
  if (STOPWORDS.has(first) && parts.length === 1) return false;
  return parts.some((p) => !STOPWORDS.has(p));
}

/** Substantive n-grams: top-K phrases of length n that pass `isSubstantive`. */
export function topNgrams(tokens: string[], n: number, k: number): Array<{ phrase: string; n: number }> {
  const counts = ngrams(tokens, n);
  return [...counts.entries()]
    .filter(([phrase]) => isSubstantive(phrase))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, k)
    .map(([phrase, n]) => ({ phrase, n }));
}
