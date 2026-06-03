import { api } from "@/lib/api";
import { Section, PageNav } from "@/components/Section";
import { ChangesTable } from "./ChangesTable";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<"title" | "thumbnail", string> = {
  title: "Titel-Änderungen",
  thumbnail: "Thumbnail-Änderungen",
};

export default async function ChangesPage() {
  const { changes } = await api.changes(200);

  const byKind: Record<"title" | "thumbnail", typeof changes> = {
    title: changes.filter((c) => c.kind === "title"),
    thumbnail: changes.filter((c) => c.kind === "thumbnail"),
  };

  const nav = [
    { id: "alle", label: `Alle (${changes.length})` },
    { id: "titel", label: `Titel (${byKind.title.length})` },
    { id: "thumb", label: `Thumbs (${byKind.thumbnail.length})` },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Letzte Änderungen</h1>
        <span className="sub">{changes.length} Ereignisse · Titel & Thumbnail-Updates</span>
      </div>
      <PageNav items={nav} />

      {changes.length === 0 ? (
        <p className="empty">Noch keine Änderungen erfasst.</p>
      ) : (
        <>
          <Section id="alle" title="Alle Änderungen (chronologisch)" count={changes.length} open>
            <ChangesTable rows={changes} storageKey="changes-all" />
          </Section>

          <Section id="titel" title={KIND_LABEL.title} count={byKind.title.length}>
            {byKind.title.length === 0 ? <p className="empty">keine</p> : <ChangesTable rows={byKind.title} storageKey="changes-title" />}
          </Section>

          <Section id="thumb" title={KIND_LABEL.thumbnail} count={byKind.thumbnail.length}>
            {byKind.thumbnail.length === 0 ? <p className="empty">keine</p> : <ChangesTable rows={byKind.thumbnail} storageKey="changes-thumb" />}
          </Section>
        </>
      )}
    </>
  );
}
