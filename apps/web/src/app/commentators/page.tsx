import { api } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";
import { Section, PageNav } from "@/components/Section";
import { CommentersTable } from "./CommentersTable";

export const dynamic = "force-dynamic";

export default async function CommentatorsPage() {
  const { commenters, summary } = await api.commentators(200);
  const multiPct = summary.total_commenters
    ? (summary.multi_channel / summary.total_commenters) * 100
    : 0;

  const multiChannel = commenters.filter((c) => c.channel_count > 1);
  const singleChannel = commenters.filter((c) => c.channel_count <= 1);

  const nav = [
    { id: "alle", label: `Alle (${commenters.length})` },
    { id: "multi", label: `Cross-Channel (${multiChannel.length})` },
    { id: "single", label: `Single-Channel (${singleChannel.length})` },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Kommentator-Analyse</h1>
        <span className="sub">
          {commenters.length} aktivste · {fmtNum(summary.total_commenters)} insgesamt
        </span>
      </div>
      <PageNav items={nav} />

      <div className="metric-row">
        <div className="m"><div className="l">Kommentatoren gesamt</div><div className="v">{fmtNum(summary.total_commenters)}</div></div>
        <div className="m"><div className="l">Kommentare gesamt</div><div className="v">{fmtNum(summary.total_comments)}</div></div>
        <div className="m"><div className="l">nur ein Kanal</div><div className="v">{fmtNum(summary.single_channel)}</div></div>
        <div className="m"><div className="l">mehrere Kanäle</div><div className="v">{fmtNum(summary.multi_channel)} <span className="dim" style={{ fontSize: 11 }}>({multiPct.toFixed(1)}%)</span></div></div>
      </div>

      {commenters.length === 0 ? (
        <p className="empty">Noch keine Kommentare gesammelt.</p>
      ) : (
        <>
          <Section
            id="multi"
            title="Cross-Channel-Kommentatoren (≥2 Kanäle)"
            count={multiChannel.length}
            hint="Wahrscheinlich Marker für Cross-Channel-Communities — besonders interessant."
            open
          >
            {multiChannel.length === 0 ? <p className="empty">keine</p> : <CommentersTable rows={multiChannel} storageKey="commenters-multi" />}
          </Section>

          <Section id="alle" title="Alle Kommentatoren (sortiert nach Kommentaren)" count={commenters.length}>
            <CommentersTable rows={commenters} storageKey="commenters-all" />
          </Section>

          <Section id="single" title="Single-Channel-Kommentatoren" count={singleChannel.length}>
            {singleChannel.length === 0 ? <p className="empty">keine</p> : <CommentersTable rows={singleChannel} storageKey="commenters-single" />}
          </Section>
        </>
      )}
    </>
  );
}
