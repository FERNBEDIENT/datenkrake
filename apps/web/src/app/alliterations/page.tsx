import { api } from "@/lib/api";
import { Section, PageNav } from "@/components/Section";
import {
  TitleAlliterationsTable,
  CommentAlliterationsTable,
  TranscriptAlliterationsTable,
} from "./AlliterationTables";

export const dynamic = "force-dynamic";

export default async function AlliterationsPage() {
  const { titles, comments, transcripts, computedAt } = await api.alliterations(200);
  const total = titles.length + comments.length + transcripts.length;

  return (
    <>
      <div className="page-head">
        <h1>Alliterationen</h1>
        <span className="sub">
          Mind. 3 aufeinanderfolgende Wörter mit gleichem Anfangslaut · {total} Phrasen · Stand{" "}
          {new Date(computedAt).toLocaleString("de-DE")}
        </span>
      </div>

      {total === 0 ? (
        <p className="empty">Noch keine Daten.</p>
      ) : (
        <>
          <PageNav
            items={[
              { id: "titles", label: `Titel (${titles.length})` },
              { id: "comments", label: `Kommentare (${comments.length})` },
              { id: "transcripts", label: `Transkripte (${transcripts.length})` },
            ]}
          />

          <Section id="titles" title="Titel" count={titles.length} open>
            {titles.length === 0 ? <p className="empty">keine</p> : <TitleAlliterationsTable rows={titles} />}
          </Section>

          <Section id="comments" title="Kommentare" count={comments.length} open>
            {comments.length === 0 ? <p className="empty">keine</p> : <CommentAlliterationsTable rows={comments} />}
          </Section>

          <Section
            id="transcripts"
            title="Transkripte"
            count={transcripts.length}
            hint="Klick auf Timestamp = Sprung zur Stelle im Video"
            open
          >
            {transcripts.length === 0 ? (
              <p className="empty">keine</p>
            ) : (
              <TranscriptAlliterationsTable rows={transcripts} />
            )}
          </Section>
        </>
      )}
    </>
  );
}
