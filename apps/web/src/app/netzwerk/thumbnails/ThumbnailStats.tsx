import { api } from "@/lib/api";
import { fmtNum, fmtDec, fmtRate, fmtPct } from "@/lib/fmt";
import { Section } from "@/components/Section";

// Correlations of thumbnail features with views + per-channel colour signatures.
// With a channelId it is scoped to a single channel (and the per-channel table is hidden).
export async function ThumbnailStats({ channelId }: { channelId?: string } = {}) {
  let stats;
  try {
    stats = await api.thumbnailStats(channelId);
  } catch {
    return null;
  }
  if (stats.counts.analyzed === 0) return null;

  const corr = [...stats.correlations].filter((c) => c.n >= 8).sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman));
  const faceLift = stats.faceLift;
  const liftPct =
    faceLift && faceLift.noFaceMedianViews > 0
      ? (faceLift.withFaceMedianViews / faceLift.noFaceMedianViews - 1) * 100
      : null;

  return (
    <>
      <div className="metric-row">
        <div className="m"><div className="l">analysiert</div><div className="v">{fmtNum(stats.counts.analyzed)}</div></div>
        <div className="m"><div className="l">mit Gesichts-Daten</div><div className="v small">{fmtNum(stats.counts.withFace)}</div></div>
        <div className="m"><div className="l">mit Text-Daten</div><div className="v small">{fmtNum(stats.counts.withText)}</div></div>
        {liftPct !== null ? (
          <div className="m">
            <div className="l">Gesicht → Aufrufe</div>
            <div className="v small" style={{ color: liftPct >= 0 ? "var(--accent)" : "var(--bad)" }}>
              {fmtPct(liftPct, { signed: true })}
            </div>
          </div>
        ) : null}
      </div>

      <Section id="corr" title="Bildmerkmal ↔ Aufrufe (Spearman-Korrelation)" hint="Positiv = mehr von diesem Merkmal geht mit mehr Aufrufen einher. Werte ±0,1 sind schwach; ±0,3 deutlich." open>
        <table>
          <thead>
            <tr><th>Merkmal</th><th className="n">Korrelation</th><th className="n">n</th><th>Richtung</th></tr>
          </thead>
          <tbody>
            {corr.map((c) => (
              <tr key={c.key}>
                <td>{c.label}</td>
                <td className="n" style={{ color: c.spearman >= 0 ? "var(--accent)" : "var(--warn)" }}>{fmtDec(c.spearman, 2)}</td>
                <td className="n dim">{fmtNum(c.n)}</td>
                <td>
                  <span style={{ display: "inline-block", width: `${Math.min(100, Math.abs(c.spearman) * 250)}px`, height: 8, background: c.spearman >= 0 ? "var(--accent)" : "var(--warn)" }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {faceLift ? (
          <p className="note">
            Median-Aufrufe mit Gesicht: {fmtNum(faceLift.withFaceMedianViews)} ({fmtNum(faceLift.withFaceN)} Videos) ·
            ohne Gesicht: {fmtNum(faceLift.noFaceMedianViews)} ({fmtNum(faceLift.noFaceN)} Videos).
          </p>
        ) : null}
      </Section>

      {channelId ? null : (
      <Section id="sig" title="Farb-Signatur pro Kanal" count={stats.channels.length}>
        <table>
          <thead>
            <tr>
              <th>Kanal</th><th>Ø Farbe</th><th className="n">Helligkeit</th><th className="n">Farbigkeit</th>
              <th className="n">Gesicht-Quote</th><th className="n">Ø Text-Wörter</th><th className="n">n</th>
            </tr>
          </thead>
          <tbody>
            {stats.channels.map((c) => (
              <tr key={c.channel ?? "?"}>
                <td>{c.channel ?? "?"}</td>
                <td><span className="dot" style={{ background: c.avgHex, width: 14, height: 14 }} /> <span className="dim mono">{c.avgHex}</span></td>
                <td className="n">{fmtDec(c.brightness, 2)}</td>
                <td className="n">{fmtDec(c.colorfulness, 2)}</td>
                <td className="n">{fmtPct(c.faceRate * 100)}</td>
                <td className="n">{fmtRate(c.avgTextWords)}</td>
                <td className="n dim">{fmtNum(c.n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      )}
    </>
  );
}
