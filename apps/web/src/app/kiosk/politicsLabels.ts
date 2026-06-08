// Shared labels/order for the political-lean enum (mirrors the values the LLM
// emits in creatorStyle.politicalLean). Order runs left → right with the two
// neutral buckets last, so the lean chart reads like a spectrum.

export const LEAN_LABEL: Record<string, string> = {
  "left-leaning": "links",
  mixed: "gemischt",
  libertarian: "libertär",
  "right-leaning": "rechts",
  apolitical: "unpolitisch",
  none: "keine",
};

export const LEAN_ORDER = [
  "left-leaning",
  "mixed",
  "libertarian",
  "right-leaning",
  "apolitical",
  "none",
];

export const leanLabel = (lean: string) => LEAN_LABEL[lean] ?? lean;

// Sort a lean list into spectrum order; unknown leans keep their incoming order
// after the known ones.
export function sortByLean<T extends { lean: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ia = LEAN_ORDER.indexOf(a.lean);
    const ib = LEAN_ORDER.indexOf(b.lean);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}
