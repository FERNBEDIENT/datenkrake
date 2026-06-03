import { Section } from "@/components/Section";
import type { GraphResp } from "@/lib/api";
import { GenericForceGraph } from "./GenericForceGraph";

// A graph rendered inside a collapsible Section (used to embed the brand/term maps
// on the channel page). Shows a legend + the interactive force graph.
export function EmbeddedGraph({
  id,
  title,
  data,
  weightLabel,
  open = false,
}: {
  id: string;
  title: string;
  data: GraphResp;
  weightLabel: string;
  open?: boolean;
}) {
  if (data.status !== "ok" || data.nodes.length === 0) {
    return (
      <Section id={id} title={title} hint="Noch nicht berechnet (oder zu wenig Daten) — in ein paar Minuten neu laden.">
        <span />
      </Section>
    );
  }
  const colorOf = (c: number) => data.palette[c % data.palette.length] ?? "#cfb88c";
  return (
    <Section id={id} title={title} count={data.nodes.length} open={open}>
      <div className="legend">
        {data.communities.map((c) => (
          <span key={c.id} className="legend-item">
            <span className="dot" style={{ background: colorOf(c.id) }} />
            <span className="dim">Cluster {c.id + 1}:</span> {c.label}
          </span>
        ))}
      </div>
      <GenericForceGraph nodes={data.nodes} edges={data.edges} palette={data.palette} layout={data.layout} weightLabel={weightLabel} />
    </Section>
  );
}
