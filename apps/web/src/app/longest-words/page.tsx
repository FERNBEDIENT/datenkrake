import { api } from "@/lib/api";
import { LongestWordsTable } from "./LongestWordsTable";

export const dynamic = "force-dynamic";

export default async function LongestWordsPage() {
  const { words } = await api.longestWords(200);

  return (
    <>
      <div className="page-head">
        <h1>Längste Wörter</h1>
        <span className="sub">{words.length} Einträge · Klick auf Timestamp = Sprung zur ersten Erwähnung</span>
      </div>

      {words.length === 0 ? (
        <p className="empty">Noch keine Analyse-Daten.</p>
      ) : (
        <LongestWordsTable rows={words} />
      )}
    </>
  );
}
