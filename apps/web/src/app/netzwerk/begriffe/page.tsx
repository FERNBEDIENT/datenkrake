import { api } from "@/lib/api";
import { GraphMapView } from "../GraphMapView";

export const dynamic = "force-dynamic";

export default async function BegriffePage() {
  const g = await api.graph("transcript_terms");
  if (g.status !== "ok") {
    return (
      <>
        <div className="page-head"><h1>Themen-Map</h1></div>
        <p className="empty">Karte wird noch berechnet — in ein paar Minuten wieder vorbeischauen.</p>
      </>
    );
  }
  return (
    <GraphMapView
      data={g}
      title="Themen-Map"
      intro="Begriffe aus Transkripten, die in denselben Videos vorkommen, sind verbunden. Cluster ≈ Themen."
      dl="terms"
      weightLabel="gemeinsame Videos"
      hint="Knotengröße = Anzahl Videos mit dem Begriff · Kantenstärke = gemeinsame Videos. Stopp-/Füllwörter entfernt."
    />
  );
}
