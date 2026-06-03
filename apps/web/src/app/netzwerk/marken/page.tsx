import { api } from "@/lib/api";
import { GraphMapView } from "../GraphMapView";

export const dynamic = "force-dynamic";

export default async function MarkenPage() {
  const g = await api.graph("brands");
  if (g.status !== "ok") {
    return (
      <>
        <div className="page-head"><h1>Marken & Produkte</h1></div>
        <p className="empty">Karte wird noch berechnet — in ein paar Minuten wieder vorbeischauen.</p>
      </>
    );
  }
  return (
    <GraphMapView
      data={g}
      title="Marken & Produkte"
      intro="Zwei Marken sind verbunden, wenn sie im selben Video (Transkript) erwähnt werden. Cluster ≈ Produkt-Ökosysteme."
      dl="brands"
      weightLabel="gemeinsame Videos"
      hint="Knotengröße = Anzahl Videos mit Erwähnung · Kantenstärke = gemeinsame Videos. Lexikon-basiert (kuratierte Smart-Home-Marken/Protokolle)."
    />
  );
}
