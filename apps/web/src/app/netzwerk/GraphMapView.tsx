import { fmtNum, fmtTs } from "@/lib/fmt";
import { Section } from "@/components/Section";
import type { GraphPayload } from "@/lib/api";
import { GenericForceGraph } from "./GenericForceGraph";

// Server view shared by the brand and transcript-term maps (small enough to embed
// directly). `dl` is the download file-stem used by the /netzwerk/[file] proxy.
export function GraphMapView({
  data,
  title,
  intro,
  dl,
  weightLabel,
  hint,
}: {
  data: GraphPayload;
  title: string;
  intro: string;
  dl: string;
  weightLabel: string;
  hint: string;
}) {
  const { nodes, edges, palette, communities, generatedAt, layout } = data;
  const colorOf = (c: number) => palette[c % palette.length] ?? "#cfb88c";

  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
        <span className="sub">
          {intro} Stand {fmtTs(generatedAt)}
        </span>
        <a className="dl" href="/netzwerk">← Kanal-Netzwerk</a>
      </div>

      <div className="metric-row">
        <div className="m"><div className="l">Knoten</div><div className="v">{fmtNum(nodes.length)}</div></div>
        <div className="m"><div className="l">Kanten</div><div className="v">{fmtNum(edges.length)}</div></div>
        <div className="m"><div className="l">Cluster</div><div className="v small">{communities.length}</div></div>
      </div>

      <div className="note">{hint}</div>
      <div className="dl-row">
        <a className="dl" href={`/netzwerk/${dl}.gexf`}>GEXF (Gephi) ↓</a>
        <a className="dl" href={`/netzwerk/${dl}-edges.csv`}>Kanten-CSV ↓</a>
        <a className="dl" href={`/netzwerk/${dl}-nodes.csv`}>Knoten-CSV ↓</a>
      </div>

      <div className="legend">
        {communities.map((c) => (
          <span key={c.id} className="legend-item">
            <span className="dot" style={{ background: colorOf(c.id) }} />
            <span className="dim">Cluster {c.id + 1} ({c.size}):</span> {c.label}
          </span>
        ))}
      </div>

      <Section id="graph" title="Interaktiver Graph" open>
        <GenericForceGraph nodes={nodes} edges={edges} palette={palette} layout={layout} weightLabel={weightLabel} />
      </Section>

      <Section id="nodes" title="Knoten" count={nodes.length}>
        <table>
          <thead>
            <tr>
              <th>Knoten</th>
              <th>Cluster</th>
              <th className="n">Videos</th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((n) => (
              <tr key={n.id}>
                <td>{n.label}</td>
                <td>
                  <span className="dot" style={{ background: colorOf(n.community) }} /> {n.community + 1}
                </td>
                <td className="n">{fmtNum(Number(n.meta?.videos ?? n.size))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </>
  );
}
