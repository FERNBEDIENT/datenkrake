import { api, type SearchScope } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";
import { Section } from "@/components/Section";
import { CommentHitsTable, TranscriptHitsTable } from "./SearchTables";

export const dynamic = "force-dynamic";

const SCOPES: { value: SearchScope; label: string }[] = [
  { value: "all", label: "Alles" },
  { value: "comments", label: "Kommentar-Text" },
  { value: "users", label: "Nutzer" },
  { value: "transcripts", label: "Transkripte" },
];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; scope?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const scope: SearchScope = SCOPES.some((s) => s.value === sp.scope)
    ? (sp.scope as SearchScope)
    : "all";

  const result = q.length >= 2 ? await api.search(q, scope, 200) : null;

  return (
    <>
      <div className="page-head">
        <h1>Suche</h1>
        <span className="sub">Volltextsuche über Kommentare (Text + Nutzer) und Transkripte</span>
      </div>

      <form method="get" className="search-form">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Suchbegriff oder Nutzername…"
          autoFocus
          autoComplete="off"
        />
        <select name="scope" defaultValue={scope}>
          {SCOPES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button type="submit">Suchen</button>
      </form>

      {result === null ? (
        <p className="empty">
          {q.length === 1 ? "Mindestens 2 Zeichen eingeben." : "Suchbegriff eingeben, um Kommentare und Transkripte zu durchsuchen."}
        </p>
      ) : result.comments.length === 0 && result.transcripts.length === 0 ? (
        <p className="empty">Keine Treffer für „{q}".</p>
      ) : (
        <>
          <div className="metric-row">
            <div className="m"><div className="l">Kommentar-Treffer</div><div className="v">{fmtNum(result.comments.length)}{result.truncated.comments ? "+" : ""}</div></div>
            <div className="m"><div className="l">Transkript-Treffer</div><div className="v">{fmtNum(result.transcripts.length)}{result.truncated.transcripts ? "+" : ""}</div></div>
          </div>

          {(scope === "all" || scope === "comments" || scope === "users") && (
            <Section
              id="comments"
              title="Kommentare"
              count={`${result.comments.length}${result.truncated.comments ? "+" : ""}`}
              hint={result.truncated.comments ? "Nur die ersten 200 Treffer (nach Likes) werden gezeigt." : undefined}
              open
            >
              {result.comments.length === 0 ? (
                <p className="empty">keine</p>
              ) : (
                <CommentHitsTable rows={result.comments} query={q} />
              )}
            </Section>
          )}

          {(scope === "all" || scope === "transcripts") && (
            <Section
              id="transcripts"
              title="Transkripte"
              count={`${result.transcripts.length}${result.truncated.transcripts ? "+" : ""}`}
              hint={result.truncated.transcripts ? "Nur die ersten 200 Segment-Treffer werden gezeigt." : undefined}
              open
            >
              {result.transcripts.length === 0 ? (
                <p className="empty">keine</p>
              ) : (
                <TranscriptHitsTable rows={result.transcripts} query={q} />
              )}
            </Section>
          )}
        </>
      )}
    </>
  );
}
