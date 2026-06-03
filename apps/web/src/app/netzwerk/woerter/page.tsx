import { KeywordMapLoader } from "./KeywordMapLoader";

export const dynamic = "force-dynamic";

export default function WoerterKartePage() {
  return (
    <>
      <div className="page-head">
        <h1>Wörter-Karte</h1>
        <span className="sub">
          Wichtige Wörter aus Titeln, Transkripten und Kommentaren. Zwei Wörter sind verbunden, wenn sie in
          denselben Dokumenten vorkommen — Knotengröße = Verbundenheit, Farbe = Kohorte (Louvain), Layout =
          Barnes-Hut-Kräftesimulation. Stopp- und Füllwörter sind entfernt.
        </span>
        <a className="dl" href="/netzwerk">← Kanal-Netzwerk</a>
      </div>

      <div className="note">
        Der volle Graph (Knoten + Kanten, mit Position, Kohorte und Verbundenheit) als Download für{" "}
        <a href="https://gephi.org/" target="_blank" rel="noreferrer">Gephi</a> — dort lässt er sich mit ForceAtlas2
        nachlayouten:
      </div>
      <div className="dl-row">
        <a className="dl" href="/netzwerk/keyword-map.gexf">GEXF (Gephi) ↓</a>
        <a className="dl" href="/netzwerk/keyword-edges.csv">Kanten-CSV ↓</a>
        <a className="dl" href="/netzwerk/keyword-nodes.csv">Knoten-CSV ↓</a>
      </div>

      <KeywordMapLoader />
    </>
  );
}
