/**
 * Masks the names of commenters in LLM output, so the analyses can be published.
 *
 * Every name the model writes comes from the comments it was shown: the author
 * handles, or @mentions inside the comment texts. Three passes, in this order:
 *
 * 1. Each known author name, with or without its @ and without YouTube's random
 *    "-x1y" suffix, wherever it stands. Without the @ only when the name is not
 *    also a word of the video itself (a commenter "@shelly" must not mask the
 *    product in a video about Shelly).
 * 2. Words right after a word for a commenter ("Kommentator Wilma", "Nutzer
 *    (blaumeise99)") when they are part of a known author handle. This catches
 *    the first names and split handles the model makes out of "@wilmakiesel1234".
 * 3. Any remaining @handle, in any script. Not e-mail addresses, "4K@120Hz"
 *    or times like "@1:05". Also YouTube's default handles ("user-ab1cd2ef3g")
 *    and channel ids outside a link.
 *
 * A few results hold the model's raw output as one string, quoted comments
 * included; such a string is cut where the quote list starts.
 *
 * Names become "…", an @handle becomes "@…".
 */

export const MASK = "…";

// Characters that end a handle. Handles may contain letters of any script,
// digits, "_", "-" and ".".
const HANDLE_CHAR = "[\\p{L}\\p{N}_.\\-]";
const NOT_BEFORE = "(?<![\\p{L}\\p{N}_.@\\-])";

/** "@KaffeeKalle-x9z" -> ["kaffeekalle-x9z", "kaffeekalle"], lowercased, without @. */
export function nameVariants(name: string): string[] {
  const base = name.trim().replace(/^@/, "").toLowerCase();
  if (base.length < 3) return [];
  const out = new Set([base]);
  const noSuffix = base.replace(/-[a-z0-9]{3}$/, "");
  if (noSuffix.length >= 3) out.add(noSuffix);
  return [...out];
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ROLE =
  "(?:[Kk]ommentator(?:in|en|innen)?|[Kk]ommentierende[rn]?|[Nn]utzer(?:in|innen)?|User(?:in)?|" +
  "[Zz]uschauer(?:in|innen)?|[Cc]ommenter|[Vv]iewer|[Aa]bonnent(?:in)?|Kommentare? von|Antwort von)";
// A role word, then optionally "(", a quote or ":", then up to three words.
// A word that ends in a letter or digit, so a full stop after a name stays.
const WORD = "[\\p{L}\\p{N}_](?:[\\p{L}\\p{N}_.\\-]*[\\p{L}\\p{N}_])?";
const ROLE_RE = new RegExp(
  `(${ROLE}\\s*[(„"»'‚:]?\\s*)((?:@?${WORD})(?:\\s+${WORD}){0,2})`,
  "gu",
);
// A handle has at least one letter, so "@1:05" (a time) stays.
const AT_RE = new RegExp(`${NOT_BEFORE}@(?=[\\p{N}_.\\-]*\\p{L})${HANDLE_CHAR}*[\\p{L}\\p{N}_]`, "gu");

/** Lowercased letters and digits only, for substring checks. */
function squash(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

// Default handles have digits in their random part, so "user-interface" stays.
const DEFAULT_HANDLE_RE = /(?<![\p{L}\p{N}_])(?:[sS]-)?user-(?=[a-z0-9]*\d)[a-z0-9]{6,}(?![\p{L}\p{N}_])/gu;
// Not in a link: ".../channel/UC..." is the creator's own channel.
const CHANNEL_ID_RE = /(?<![\/\p{L}\p{N}_\-])UC[\w-]{22}(?![\w-])/gu;
const QUOTE_LIST_RE = /["']standoutComments["']\s*:/u;

export type NameMasker = (text: string) => string;

/**
 * Build a masker for one video's commenters. `authorNames` are the
 * comments.author_name values of everyone except the creator; `ownText` is the
 * video's title, description and transcript.
 */
export function commenterMasker(
  authorNames: Iterable<string | null | undefined>,
  ownText = "",
): NameMasker {
  const ownWords = new Set(ownText.toLowerCase().match(/[\p{L}\p{N}_.\-]+/gu) ?? []);
  const variants = new Set<string>();
  const squashed = new Set<string>();
  for (const n of authorNames) {
    if (!n) continue;
    for (const v of nameVariants(n)) variants.add(v);
    const s = squash(n);
    if (s.length >= 3) squashed.add(s);
  }
  // Longest first, so "@wilma-kiesel" goes before "@wilma".
  const sorted = [...variants].sort((a, b) => b.length - a.length);
  const alt = (vs: string[]) => vs.map(escapeRe).join("|");
  const withAt = sorted.length
    ? new RegExp(`${NOT_BEFORE}@(?:${alt(sorted)})(?![\\p{L}\\p{N}_])`, "giu")
    : null;
  // Short names like "tim" are too likely ordinary words; the role-word pass catches them.
  const bareNames = sorted.filter((v) => v.length >= 4 && !ownWords.has(v));
  const bare = bareNames.length
    ? new RegExp(`${NOT_BEFORE}(?:${alt(bareNames)})(?![\\p{L}\\p{N}_])`, "giu")
    : null;
  // Only capitalised or handle-shaped words: "Kommentator Wilma", "Nutzer
  // blaumeise99", but not "Nutzer die", even when a handle reads "@dieter".
  const inHandle = (word: string): boolean => {
    if (!/^[\p{Lu}]/u.test(word) && !/[\p{N}_]/u.test(word)) return false;
    const w = squash(word);
    if (w.length < 3) return false;
    for (const s of squashed) if (s.includes(w)) return true;
    return false;
  };

  return (text: string): string => {
    let out = text;
    const dump = QUOTE_LIST_RE.exec(out);
    if (dump) out = `${out.slice(0, dump.index).trimEnd()} ${MASK}`;
    if (withAt) out = out.replace(withAt, `@${MASK}`);
    if (bare) out = out.replace(bare, MASK);
    out = out.replace(ROLE_RE, (m, lead: string, words: string) => {
      const parts = words.split(/(\s+)/);
      let masked = false;
      for (let i = 0; i < parts.length; i += 2) {
        const word = parts[i]!.replace(/^@/, "");
        if (!inHandle(word)) break;
        parts[i] = parts[i]!.startsWith("@") ? `@${MASK}` : MASK;
        masked = true;
      }
      return masked ? lead + parts.join("").replace(new RegExp(`${MASK}(\\s+${MASK})+`, "gu"), MASK) : m;
    });
    out = out.replace(AT_RE, `@${MASK}`);
    out = out.replace(DEFAULT_HANDLE_RE, MASK);
    out = out.replace(CHANNEL_ID_RE, MASK);
    return out;
  };
}

// Fields the model copies from the creator's own description: the creator's
// handles and partners stay readable there.
const CREATOR_FIELDS = new Set(["description", "selfPromo"]);

/** Apply a masker to every string of an LLM video result, except the creator's fields. */
export function maskLlmVideoData<T>(data: T, mask: NameMasker): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return mask(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    }
    return v;
  };
  if (!data || typeof data !== "object" || Array.isArray(data)) return walk(data) as T;
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, CREATOR_FIELDS.has(k) ? v : walk(v)]),
  ) as T;
}
