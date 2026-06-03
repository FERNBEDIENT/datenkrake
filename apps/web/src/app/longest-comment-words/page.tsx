import { api } from "@/lib/api";
import { LongestCommentWordsTable } from "./LongestCommentWordsTable";

export const dynamic = "force-dynamic";

export default async function LongestCommentWordsPage() {
  const { words, computedAt } = await api.longestCommentWords(200);

  return (
    <>
      <div className="page-head">
        <h1>Längste Wörter (Kommentare)</h1>
        <span className="sub">
          {words.length} Einträge · aus dem Kommentar-Korpus · Stand {new Date(computedAt).toLocaleString("de-DE")}
        </span>
      </div>

      {words.length === 0 ? (
        <p className="empty">Noch keine Kommentar-Daten.</p>
      ) : (
        <LongestCommentWordsTable rows={words} />
      )}
    </>
  );
}
