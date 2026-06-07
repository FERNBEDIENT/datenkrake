export function Sparkline({
  values,
  height = 28,
  line = false,
}: {
  values: number[];
  height?: number;
  line?: boolean;
}) {
  if (values.length === 0) return null;

  // Line variant: thin line + soft area fill, matching the Home Assistant
  // mini-graph look. Used on the kiosk; the admin app keeps the bar variant.
  if (line) {
    if (values.length < 2) return null;
    const W = 500;
    const H = height;
    const pad = 2;
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min || 1;
    const x = (i: number) => pad + (i / (values.length - 1)) * (W - 2 * pad);
    const y = (v: number) => pad + (1 - (v - min) / span) * (H - 2 * pad);
    const d = values
      .map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
    const area = `${d} L${x(values.length - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z`;
    return (
      <svg className="sparkline" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }}>
        <path className="area" d={area} />
        <path className="line" d={d} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }

  const max = Math.max(...values, 1);
  const barW = 100 / values.length;
  return (
    <svg className="sparkline" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
      {values.map((v, i) => {
        const h = (v / max) * height;
        return <rect key={i} className="b" x={i * barW} y={height - h} width={barW * 0.85} height={h} />;
      })}
    </svg>
  );
}
