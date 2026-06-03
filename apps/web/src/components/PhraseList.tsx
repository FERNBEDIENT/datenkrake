export function PhraseList({
  items,
  field = "phrase",
  maxBar,
}: {
  items: Array<{ phrase?: string; token?: string; n: number; videos?: number; total?: number; score?: number }>;
  field?: "phrase" | "token";
  maxBar?: number;
}) {
  if (items.length === 0) return <p className="empty">keine</p>;
  const max = maxBar ?? Math.max(...items.map((i) => i.n ?? i.total ?? i.score ?? 0));
  return (
    <div className="phrase-list">
      {items.map((it, i) => {
        const label = (field === "token" ? it.token : it.phrase) ?? "";
        const n = it.n ?? it.total ?? it.score ?? 0;
        const pct = max > 0 ? Math.round((n / max) * 100) : 0;
        return (
          <div className="row" key={i}>
            <span className="ph" title={label}>
              {label}
            </span>
            <span className="n">{typeof n === "number" ? n.toLocaleString("de-DE", { maximumFractionDigits: 1 }) : n}</span>
            <div className="bar" style={{ width: 60 }}>
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
