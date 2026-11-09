import type { ReactNode } from "react";

// "Anweisung + Beweis" building block for the Rezept page. Every recommendation on
// that page is one of these: a concrete imperative rendered prominently, the
// evidence that justifies it in muted secondary text, and the sample size n. A
// claim only counts as solid at n ≥ minN (default 30) — below that the step renders
// "zu wenig Daten" instead of dressing a thin number up as proof.

const MIN_N = 30;

// accent is HA's orange, as on the BigStats: the primary blue marks what a tap opens
const TONE: Record<string, string> = {
  good: "var(--good)",
  bad: "var(--bad)",
  accent: "var(--accent-color)",
};

export function RecipeStep({
  n,
  instruction,
  evidence,
  stat,
  statSub,
  tone,
  minN = MIN_N,
}: {
  /** Sample size behind the claim; null = not computable. */
  n: number | null;
  /** The concrete, testable imperative (German). */
  instruction: string;
  /** The proof line(s): correlation, median split, distribution. */
  evidence: ReactNode;
  /** Optional headline figure (ρ, %, a band) shown to the right. */
  stat?: string;
  /** Optional small label under the headline figure. */
  statSub?: string;
  tone?: "good" | "bad" | "accent";
  minN?: number;
}) {
  const thin = n == null || n < minN;
  const color = tone ? TONE[tone] : undefined;

  return (
    <div className={`k-recipe-step${thin ? " is-thin" : ""}`}>
      <div className="k-recipe-main">
        <div className="k-recipe-instruction">{instruction}</div>
        {thin ? (
          <div className="k-recipe-thin">
            zu wenig Daten{n != null ? ` (n = ${n})` : ""}, als Tipp nicht belastbar
          </div>
        ) : (
          <div className="k-recipe-evidence">
            {evidence}
            <span className="k-recipe-n"> · n = {n.toLocaleString("de-DE")}</span>
          </div>
        )}
      </div>
      {!thin && stat ? (
        <div className="k-recipe-stat">
          <span className="k-recipe-stat-v" style={color ? { color } : undefined}>
            {stat}
          </span>
          {statSub ? <span className="k-recipe-stat-l">{statSub}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

// Compact one-line variant for the closing Checkliste: imperative + its key number.
export function RecipeCheck({
  instruction,
  number,
  ok = true,
}: {
  instruction: string;
  number: string;
  ok?: boolean;
}) {
  return (
    <div className="k-recipe-check">
      <span className="k-recipe-check-mark" aria-hidden="true">
        {ok ? "✓" : "–"}
      </span>
      <span className="k-recipe-check-t">{instruction}</span>
      <span className="k-recipe-check-n">{number}</span>
    </div>
  );
}
