import { Fragment } from "react";

export function Fingerprint({
  data,
}: {
  data: { label: string; value: number; display?: string }[];
}) {
  return (
    <div className="fingerprint">
      {data.map((d) => {
        const pct = Math.max(0, Math.min(1, d.value)) * 100;
        return (
          <Fragment key={d.label}>
            <div className="k">{d.label}</div>
            <div className="bar">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="v">{d.display ?? pct.toFixed(0)}</div>
          </Fragment>
        );
      })}
    </div>
  );
}
