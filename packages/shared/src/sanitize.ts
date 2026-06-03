// Postgres `jsonb` rejects unpaired UTF-16 surrogates (the `\uD800-\uDFFF` range
// when not part of a valid high/low pair). YouTube comment payloads occasionally
// contain orphaned halves of emoji surrogate pairs, which then crash any
// downstream jsonb write. Scrub them before insert.

const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

export function stripLoneSurrogates(s: string): string {
  return s.replace(LONE_SURROGATE_RE, "");
}

/** Deep-clone-and-clean: returns a new value with all string fields stripped of lone surrogates. */
export function sanitizeForJsonb<T>(v: T): T {
  if (typeof v === "string") return stripLoneSurrogates(v) as unknown as T;
  if (Array.isArray(v)) return v.map(sanitizeForJsonb) as unknown as T;
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v as object)) {
      out[k] = sanitizeForJsonb((v as Record<string, unknown>)[k]);
    }
    return out as T;
  }
  return v;
}
