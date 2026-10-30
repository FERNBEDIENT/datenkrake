// The 8-minute cliff from the talk: long videos in 10-second steps around 8:00, where
// YouTube starts to allow mid-roll ads. Static, from talk/vortrag-2026-11-14 (kioskTalkCharts.json).
import charts from "@/lib/kioskTalkCharts.json";
import { fmtNum } from "@/lib/fmt";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function EightMinutes() {
  const { headline, note, bins, threshold_s: cut } = charts.eightMinutes;
  if (bins.length === 0) return null;
  const W = 1000;
  const H = 300;
  const padL = 52;
  const padR = 30;
  const padB = 34;
  const padT = 10;
  const step = bins.length > 1 ? bins[1]!.s - bins[0]!.s : 10;
  const lo = bins[0]!.s;
  const hi = bins[bins.length - 1]!.s + step;
  const max = Math.max(...bins.map((b) => b.n));
  const top = Math.ceil(max / 20) * 20;
  const x = (s: number) => padL + ((s - lo) / (hi - lo)) * (W - padL - padR);
  const y = (n: number) => padT + (1 - n / top) * (H - padT - padB);
  const bw = ((W - padL - padR) / bins.length) * 0.82;
  const ticks = [0, top / 2, top];
  const xticks: number[] = [];
  for (let s = Math.ceil(lo / 60) * 60; s <= hi; s += 60) xticks.push(s);
  return (
    <section className="k-card">
      <div className="k-card-h"><span>{headline}</span></div>
      <svg className="k-eight" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={headline}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="var(--divider-color)" strokeWidth={1} />
            <text x={padL - 8} y={y(t) + 5} textAnchor="end" fontSize={15} fill="var(--secondary-text-color)">{fmtNum(t)}</text>
          </g>
        ))}
        {bins.map((b) => (
          <rect
            key={b.s}
            x={x(b.s) + 1}
            y={y(b.n)}
            width={bw}
            height={Math.max(0, y(0) - y(b.n))}
            fill={b.s >= cut ? "var(--accent-color)" : "var(--secondary-text-color)"}
            opacity={b.s >= cut ? 1 : 0.55}
          />
        ))}
        <line x1={x(cut)} x2={x(cut)} y1={padT} y2={y(0)} stroke="var(--primary-text-color)" strokeDasharray="4 5" strokeWidth={1.5} />
        {xticks.map((s) => (
          <text key={s} x={x(s)} y={H - 8} textAnchor="middle" fontSize={15} fill="var(--secondary-text-color)">
            {mmss(s)}
          </text>
        ))}
      </svg>
      <p className="k-card-note" style={{ margin: "12px 0 0" }}>{note}</p>
    </section>
  );
}
