import { CommenterMapLoader } from "./CommenterMapLoader";

export const dynamic = "force-dynamic";

export default function KommentatorenKartePage() {
  return (
    <>
      <div className="page-head">
        <h1>Kommentatoren-Karte</h1>
        <span className="sub">
          Jeder Punkt ist eine Person, die bei mindestens zwei der Kanäle kommentiert hat. Position = zwischen den
          Kanälen, bei denen sie aktiv ist; Farbe = Community.
        </span>
        <a className="dl" href="/netzwerk">← Kanal-Netzwerk</a>
      </div>

      <div className="note">
        Die volle Karte (alle Cross-Channel-Kommentatoren, als bipartites Kommentator↔Kanal-Netzwerk mit Community-
        Attribut) als Download für <a href="https://gephi.org/" target="_blank" rel="noreferrer">Gephi</a>:
      </div>
      <div className="dl-row">
        <a className="dl" href="/netzwerk/commenter-network.gexf">GEXF (Gephi) ↓</a>
        <a className="dl" href="/netzwerk/commenter-edges.csv">Kanten-CSV ↓</a>
        <a className="dl" href="/netzwerk/commenter-nodes.csv">Knoten-CSV ↓</a>
      </div>

      <CommenterMapLoader />
    </>
  );
}
