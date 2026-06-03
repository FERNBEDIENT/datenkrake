import { api, type NetworkNode } from "@/lib/api";
import { fmtNum, fmtShort, fmtTs } from "@/lib/fmt";
import { Section } from "@/components/Section";
import { NetworkGraph } from "./NetworkGraph";

export const dynamic = "force-dynamic";

const label = (n: NetworkNode) => n.title ?? n.handle ?? n.id;

export default async function NetzwerkPage() {
  const net = await api.network();

  if (net.status !== "ok") {
    return (
      <>
        <div className="page-head">
          <h1>Kanal-Netzwerk</h1>
        </div>
        <p className="empty">Netzwerk wird noch berechnet — in ein paar Minuten wieder vorbeischauen.</p>
      </>
    );
  }

  const { nodes, edges, generatedAt, palette } = net;
  const isolated = nodes.filter((n) => !edges.some((e) => e.source === n.id || e.target === n.id)).length;
  const titleById = new Map(nodes.map((n) => [n.id, label(n)]));
  const colorOf = (c: number) => palette[c % palette.length] ?? "#cfb88c";

  // communities → member channel titles, for the legend
  const communities = new Map<number, string[]>();
  for (const n of [...nodes].sort((a, b) => b.commenters - a.commenters)) {
    if (!communities.has(n.community)) communities.set(n.community, []);
    communities.get(n.community)!.push(label(n));
  }
  const communityList = [...communities.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <>
      <div className="page-head">
        <h1>Kanal-Netzwerk</h1>
        <span className="sub">
          Zwei Kanäle sind verbunden, wenn dieselbe Person bei beiden kommentiert. Stand {fmtTs(generatedAt)}
        </span>
      </div>

      <div className="dl-row">
        <a className="dl" href="/netzwerk/kommentatoren">Kommentatoren-Karte →</a>
        <a className="dl" href="/netzwerk/woerter">Wörter-Karte →</a>
        <a className="dl" href="/netzwerk/marken">Marken & Produkte →</a>
        <a className="dl" href="/netzwerk/begriffe">Themen-Map →</a>
        <a className="dl" href="/netzwerk/thumbnails">Thumbnail-Stile →</a>
      </div>

      <div className="metric-row">
        <div className="m"><div className="l">Kanäle (Knoten)</div><div className="v">{fmtNum(nodes.length)}</div></div>
        <div className="m"><div className="l">Verbindungen (Kanten)</div><div className="v">{fmtNum(edges.length)}</div></div>
        <div className="m"><div className="l">ohne Verbindung</div><div className="v small">{fmtNum(isolated)}</div></div>
        <div className="m"><div className="l">stärkste Kante</div><div className="v small">{fmtNum(edges[0]?.weight ?? 0)} geteilte</div></div>
      </div>

      <div className="note">
        Download für <a href="https://gephi.org/" target="_blank" rel="noreferrer">Gephi</a>:{" "}
        <strong>Gewicht</strong> = Anzahl gemeinsamer Kommentatoren, <strong>jaccard</strong> = größen­normalisierte
        Überschneidung (0–1). In Gephi: GEXF öffnen → ForceAtlas2 → Modularity → nach Community einfärben.
      </div>
      <div className="dl-row">
        <a className="dl" href="/netzwerk/channel-network.gexf">GEXF (Gephi) ↓</a>
        <a className="dl" href="/netzwerk/channel-edges.csv">Kanten-CSV ↓</a>
        <a className="dl" href="/netzwerk/channel-nodes.csv">Knoten-CSV ↓</a>
      </div>

      <div className="legend">
        {communityList.map(([c, titles]) => (
          <span key={c} className="legend-item">
            <span className="dot" style={{ background: colorOf(c) }} />
            <span className="dim">Cluster {c + 1}:</span> {titles.slice(0, 4).join(", ")}
            {titles.length > 4 ? ` +${titles.length - 4}` : ""}
          </span>
        ))}
      </div>

      <Section id="graph" title="Interaktiver Graph (Force-Layout)" hint="Knoten ziehen zum Umordnen · über einen Kanal fahren hebt seine Verbindungen hervor · Schieberegler blendet schwache Kanten aus. Farbe = Community (Louvain), Knotengröße = Kommentatoren, Kantenstärke = gemeinsame Kommentatoren." open>
        <NetworkGraph nodes={nodes} edges={edges} palette={palette} />
      </Section>

      <Section id="edges" title="Verbindungen (nach gemeinsamen Kommentatoren)" count={edges.length} open>
        <table>
          <thead>
            <tr>
              <th>Kanal A</th>
              <th>Kanal B</th>
              <th className="n">geteilte Kommentatoren</th>
              <th className="n">Jaccard</th>
            </tr>
          </thead>
          <tbody>
            {edges.slice(0, 200).map((e, i) => (
              <tr key={i}>
                <td>{titleById.get(e.source) ?? e.source}</td>
                <td>{titleById.get(e.target) ?? e.target}</td>
                <td className="n">{fmtNum(e.weight)}</td>
                <td className="n">{e.jaccard.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section id="nodes" title="Kanäle" count={nodes.length}>
        <table>
          <thead>
            <tr>
              <th>Kanal</th>
              <th>Cluster</th>
              <th className="n">Abonnenten</th>
              <th className="n">Kommentatoren</th>
              <th className="n">Kommentare</th>
              <th className="n">Videos</th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((n) => (
              <tr key={n.id}>
                <td>
                  <a href={`/c/${n.id}`}>{label(n)}</a>
                </td>
                <td>
                  <span className="dot" style={{ background: colorOf(n.community) }} /> {n.community + 1}
                </td>
                <td className="n">{fmtShort(n.subscribers)}</td>
                <td className="n">{fmtNum(n.commenters)}</td>
                <td className="n">{fmtNum(n.comments)}</td>
                <td className="n">{fmtNum(n.videos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </>
  );
}
