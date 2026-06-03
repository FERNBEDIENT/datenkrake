import { ThumbnailLoader } from "./ThumbnailLoader";
import { ThumbnailStats } from "./ThumbnailStats";

export const dynamic = "force-dynamic";

export default function ThumbnailsPage() {
  return (
    <>
      <div className="page-head">
        <h1>Thumbnail-Karte</h1>
        <span className="sub">
          Jeder Punkt ist ein Video, platziert nach Bildmerkmalen (Farbe, Helligkeit, Kontrast …) und in seiner
          dominanten Farbe eingefärbt.
        </span>
        <a className="dl" href="/netzwerk">← Kanal-Netzwerk</a>
      </div>

      <ThumbnailStats />

      <div className="note">
        Download für <a href="https://gephi.org/" target="_blank" rel="noreferrer">Gephi</a> (Knoten mit Bildmerkmalen +
        Stil-Cluster, inkl. Position):
      </div>
      <div className="dl-row">
        <a className="dl" href="/netzwerk/thumbnails.gexf">GEXF (Gephi) ↓</a>
        <a className="dl" href="/netzwerk/thumbnails-edges.csv">Kanten-CSV ↓</a>
        <a className="dl" href="/netzwerk/thumbnails-nodes.csv">Knoten-CSV ↓</a>
      </div>

      <ThumbnailLoader />
    </>
  );
}
