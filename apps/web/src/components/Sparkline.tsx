export function Sparkline({ values, height = 28 }: { values: number[]; height?: number }) {
  if (values.length === 0) return null;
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
