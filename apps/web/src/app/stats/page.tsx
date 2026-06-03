import type { ReactNode } from "react";
import { api } from "@/lib/api";
import { fmtNum, fmtShort, fmtRelative, fmtDuration } from "@/lib/fmt";
import { Section, PageNav } from "@/components/Section";
import { PublishHeatmap, DOW_LABELS } from "@/components/PublishHeatmap";
import { PublishingDetail } from "@/components/PublishingDetail";
import { PublishingPerChannel } from "@/components/PublishingPerChannel";

export const dynamic = "force-dynamic";

const METRIC_LABEL: Record<string, string> = {
  views: "Aufrufe",
  likes: "Likes",
  comments: "Kommentare",
  duration_s: "Dauer",
  wpm: "Wörter/Min",
  mtld: "MTLD",
  sentiment: "Stimmung",
  filler_rate: "Füllwörter",
};

function pct(x: number, digits = 1): string {
  if (!isFinite(x)) return "-";
  return (x * 100).toFixed(digits) + "%";
}

function correlationColor(rho: number): string {
  const a = Math.min(1, Math.abs(rho));
  if (rho >= 0) return `rgba(207, 184, 140, ${a.toFixed(2)})`;
  return `rgba(76, 201, 240, ${a.toFixed(2)})`;
}

export default async function StatsPage() {
  const s = await api.stats();

  const lorenzPath = s.views.lorenz
    .map((p, i) => `${i === 0 ? "M" : "L"} ${(p.p * 200).toFixed(1)} ${(160 - p.q * 160).toFixed(1)}`)
    .join(" ");

  const benfordMax = Math.max(
    ...s.views.benford.digits.map((d) => Math.max(d.observedShare, d.expectedShare)),
  );

  const zipfPoints = s.zipf.topN.map((p) => ({
    x: Math.log10(p.rank),
    y: Math.log10(p.freq),
    rank: p.rank,
    freq: p.freq,
    word: p.word,
  }));
  const zipfXMax = zipfPoints.length > 0 ? zipfPoints[zipfPoints.length - 1]!.x : 1;
  const zipfYMin = zipfPoints.length > 0 ? zipfPoints[zipfPoints.length - 1]!.y : 0;
  const zipfYMax = zipfPoints.length > 0 ? zipfPoints[0]!.y : 1;

  const heapsPoints = s.heaps.points.map((p) => ({
    x: Math.log10(p.tokens),
    y: Math.log10(p.unique),
  }));
  const heapsXMin = heapsPoints.length > 0 ? Math.min(...heapsPoints.map((p) => p.x)) : 0;
  const heapsXMax = heapsPoints.length > 0 ? Math.max(...heapsPoints.map((p) => p.x)) : 1;
  const heapsYMin = heapsPoints.length > 0 ? Math.min(...heapsPoints.map((p) => p.y)) : 0;
  const heapsYMax = heapsPoints.length > 0 ? Math.max(...heapsPoints.map((p) => p.y)) : 1;

  const ccdfPts = s.views.ccdf.map((p) => ({ x: Math.log10(p.x), y: Math.log10(p.share) }));
  const cXMin = ccdfPts.length > 0 ? ccdfPts[0]!.x : 0;
  const cXMax = ccdfPts.length > 0 ? ccdfPts[ccdfPts.length - 1]!.x : 1;
  const cYMin = ccdfPts.length > 0 ? Math.min(...ccdfPts.map((p) => p.y)) : 0;
  const cYMax = ccdfPts.length > 0 ? Math.max(...ccdfPts.map((p) => p.y)) : 1;

  const viewsHistMax = Math.max(1, ...s.views.histogram.map((b) => b.count));

  const durHistMax = Math.max(1, ...s.durations.histogram.map((b) => b.count));
  const durLogMin = s.durations.histogram.length > 0 ? Math.log10(s.durations.histogram[0]!.binStart) : 0;
  const durLogMax = s.durations.histogram.length > 0 ? Math.log10(s.durations.histogram[s.durations.histogram.length - 1]!.binEnd) : 1;
  const shortsFrac = Math.min(1, Math.max(0, (Math.log10(60) - durLogMin) / Math.max(durLogMax - durLogMin, 0.001)));

  const vdPts = s.scatter.viewsVsDuration.map((p) => ({
    x: Math.log10(p.duration),
    y: Math.log10(p.views),
    short: p.isShort,
  }));
  const vdXMin = vdPts.length > 0 ? Math.min(...vdPts.map((p) => p.x)) : 0;
  const vdXMax = vdPts.length > 0 ? Math.max(...vdPts.map((p) => p.x)) : 1;
  const vdYMin = vdPts.length > 0 ? Math.min(...vdPts.map((p) => p.y)) : 0;
  const vdYMax = vdPts.length > 0 ? Math.max(...vdPts.map((p) => p.y)) : 1;

  const vlPts = s.scatter.viewsVsLikes.map((p) => ({ x: Math.log10(p.views), y: Math.log10(p.likes) }));
  const vlXMin = vlPts.length > 0 ? Math.min(...vlPts.map((p) => p.x)) : 0;
  const vlXMax = vlPts.length > 0 ? Math.max(...vlPts.map((p) => p.x)) : 1;
  const vlYMin = vlPts.length > 0 ? Math.min(...vlPts.map((p) => p.y)) : 0;
  const vlYMax = vlPts.length > 0 ? Math.max(...vlPts.map((p) => p.y)) : 1;

  const mdPts = s.scatter.mtldVsDuration.map((p) => ({ x: p.mtld, y: Math.log10(p.duration) }));
  const mdXMin = mdPts.length > 0 ? Math.min(...mdPts.map((p) => p.x)) : 0;
  const mdXMax = mdPts.length > 0 ? Math.max(...mdPts.map((p) => p.x)) : 1;
  const mdYMin = mdPts.length > 0 ? Math.min(...mdPts.map((p) => p.y)) : 0;
  const mdYMax = mdPts.length > 0 ? Math.max(...mdPts.map((p) => p.y)) : 1;

  const sentHistMax = Math.max(1, ...s.sentiment.histogram.map((b) => b.count));

  const METRIC_KEYS = ["views", "likes", "comments", "duration_s", "wpm", "mtld", "sentiment", "filler_rate"] as const;
  const corrMatrix: Record<string, Record<string, number>> = {};
  for (const k of METRIC_KEYS) {
    corrMatrix[k] = {};
    for (const j of METRIC_KEYS) corrMatrix[k]![j] = k === j ? 1 : 0;
  }
  for (const p of s.spearman.pairs) {
    if (corrMatrix[p.a]) corrMatrix[p.a]![p.b] = p.rho;
    if (corrMatrix[p.b]) corrMatrix[p.b]![p.a] = p.rho;
  }

  const nav = [
    { id: "uebersicht", label: "Übersicht" },
    { id: "aufrufe", label: "Aufrufe" },
    { id: "engagement", label: "Engagement" },
    { id: "sprache", label: "Sprache" },
    { id: "korrelationen", label: "Korrelationen" },
    { id: "form", label: "Format & Stimmung" },
    { id: "publishing", label: "Publishing" },
    { id: "kanaele", label: "Kanal-Konzentration" },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Allgemeine Statistik</h1>
        <span className="sub">Aggregat über das gesamte erfasste Korpus · berechnet {fmtRelative(s.generatedAt)}</span>
      </div>
      <PageNav items={nav} />

      <Section id="uebersicht" title="Übersicht" open>
        <div className="cols-4">
          <div className="stat-card"><div className="v">{fmtNum(s.totals.channels)}</div><div className="l">Kanäle</div></div>
          <div className="stat-card"><div className="v">{fmtNum(s.totals.videos)}</div><div className="l">Videos</div></div>
          <div className="stat-card"><div className="v">{fmtShort(s.totals.totalViews)}</div><div className="l">Aufrufe gesamt</div></div>
          <div className="stat-card"><div className="v">{(s.totals.totalDurationSeconds / 3600).toFixed(0)}h</div><div className="l">Stunden Material</div></div>
          <div className="stat-card"><div className="v">{fmtNum(s.totals.transcriptsWithText)}</div><div className="l">Transkripte mit Text</div></div>
          <div className="stat-card"><div className="v">{fmtNum(s.totals.transcripts - s.totals.transcriptsWithText)}</div><div className="l">ohne Transkript</div></div>
          <div className="stat-card"><div className="v">{fmtNum(s.totals.analyzedVideos)}</div><div className="l">analysierte Videos</div></div>
          <div className="stat-card"><div className="v">{fmtNum(s.totals.comments)}</div><div className="l">Kommentare gesammelt</div></div>
        </div>
      </Section>

      <Section id="aufrufe" title="Aufrufe: Verteilung & Ungleichheit" count={`Gini ${s.views.gini.toFixed(2)}`}>
        <Section title="Lorenz-Kurve & Gini-Koeffizient" open>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="10" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="10" y1="0" x2="10" y2="160" stroke="var(--line)" />
                <line x1="10" y1="160" x2="210" y2="0" stroke="var(--fg-mute)" strokeDasharray="3 3" />
                <path d={`M 10 160 ${lorenzPath} L 210 0`} fill="none" stroke="var(--accent)" strokeWidth="1.5" transform="translate(10, 0)" />
                <text x="110" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">Anteil Videos (sortiert, von wenig zu viel)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">Anteil aller Aufrufe</text>
              </svg>
            </div>
            <div>
              <div className="kv">
                <div className="k">Gini-Koeffizient</div>
                <div className="v">{s.views.gini.toFixed(3)}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{fmtNum(s.views.n)} Videos</div>
                <div className="k">Median Aufrufe</div>
                <div className="v">{fmtNum(Math.round(s.views.median))}</div>
                <div className="k">P90 Aufrufe</div>
                <div className="v">{fmtNum(Math.round(s.views.p90))}</div>
                <div className="k">Max Aufrufe</div>
                <div className="v">{fmtNum(Math.round(s.views.max))}</div>
                <div className="k">Hill α (Pareto-Schwanz)</div>
                <div className="v">{s.views.hill.alpha > 0 ? s.views.hill.alpha.toFixed(2) : "-"} <span className="dim">(n={s.views.hill.n})</span></div>
              </div>
              <div className="note">
                Gini reicht von 0 (alle Videos gleich beliebt) bis 1 (ein Video schluckt alle Aufrufe).
                Diagonale = Gleichheit, Kurve = Realität.
              </div>
            </div>
          </div>
        </Section>

        <Section title="CCDF & Histogramm (log-log)">
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {ccdfPts.map((p, i) => {
                  const px = 20 + ((p.x - cXMin) / Math.max(cXMax - cXMin, 0.001)) * 190;
                  const py = 160 - ((p.y - cYMin) / Math.max(cYMax - cYMin, 0.001)) * 160;
                  return <circle key={i} cx={px} cy={py} r={1.6} fill="var(--accent)" />;
                })}
                {s.views.hill.alpha > 0 && (() => {
                  const slope = -s.views.hill.alpha;
                  const xAnchor = Math.log10(s.views.hill.xmin);
                  const yAnchor = Math.log10(Math.max(s.views.hill.n / Math.max(s.views.n, 1), 1e-6));
                  const yAt = (x: number) => slope * (x - xAnchor) + yAnchor;
                  const py0 = 160 - ((yAt(cXMin) - cYMin) / Math.max(cYMax - cYMin, 0.001)) * 160;
                  const py1 = 160 - ((yAt(cXMax) - cYMin) / Math.max(cYMax - cYMin, 0.001)) * 160;
                  return <line x1={20} y1={py0} x2={210} y2={py1} stroke="var(--fg-mute)" strokeDasharray="3 3" />;
                })()}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">log₁₀(Aufrufe)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(P[X ≥ x])</text>
              </svg>
              <div className="note">
                Empirische Komplementär-Verteilung („Anteil der Videos mit mindestens x Aufrufen").
                Eine gerade Linie auf log-log-Skala = Pareto/Power-Law-Verteilung; die gestrichelte Linie ist die
                aus dem Hill-Schätzer rekonstruierte Pareto-Anpassung mit Steigung −α. Je flacher die Steigung,
                desto schwerer der Schwanz (viele Mega-Hits).
              </div>
            </div>
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {s.views.histogram.map((b, i) => {
                  const w = 190 / s.views.histogram.length;
                  const h = (b.count / viewsHistMax) * 150;
                  return <rect key={i} x={20 + i * w + 1} y={160 - h} width={Math.max(0, w - 1)} height={h} fill="var(--accent)" />;
                })}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">Aufrufe (logarithmische Bins)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">Anzahl Videos</text>
              </svg>
              <div className="note">
                Histogramm in logarithmischen Bins (jeder Balken = ein Aufruf-Bereich um Faktor 10×). Mehrgipfelige
                Muster (z.B. Shorts vs Long-Form) treten als zwei separate Hügel hervor; ein einzelner abfallender
                Buckel deutet auf eine glatte Power-Law-Verteilung.
              </div>
            </div>
          </div>
        </Section>

        <Section title="Pareto-Aufteilung">
          <table>
            <thead>
              <tr>
                <th>Top-Anteil Videos</th>
                <th className="n">Videos</th>
                <th className="n">Anteil Aufrufe</th>
                <th>Balken</th>
              </tr>
            </thead>
            <tbody>
              {s.views.pareto.map((p) => (
                <tr key={p.topPct}>
                  <td>top {p.topPct.toFixed(0)}%</td>
                  <td className="n">{fmtNum(p.count)}</td>
                  <td className="n">{pct(p.shareOfTotal)}</td>
                  <td>
                    <div className="bar" style={{ width: 200 }}>
                      <div className="fill" style={{ width: `${(p.shareOfTotal * 100).toFixed(1)}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Benford's Law (führende Ziffer)" count={`χ² ${s.views.benford.chiSquare.toFixed(1)}`}>
          <div className="cols-2">
            <table>
              <thead>
                <tr>
                  <th>Ziffer</th>
                  <th className="n">beobachtet</th>
                  <th className="n">erwartet</th>
                  <th>Vergleich</th>
                </tr>
              </thead>
              <tbody>
                {s.views.benford.digits.map((d) => (
                  <tr key={d.digit}>
                    <td className="mono">{d.digit}</td>
                    <td className="n">{pct(d.observedShare)}</td>
                    <td className="n dim">{pct(d.expectedShare)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        <div className="bar" style={{ width: 140 }}>
                          <div className="fill" style={{ width: `${(d.observedShare / benfordMax) * 100}%` }} />
                        </div>
                        <div className="bar" style={{ width: 140, opacity: 0.4 }}>
                          <div className="fill" style={{ width: `${(d.expectedShare / benfordMax) * 100}%`, background: "var(--fg-dim)" }} />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <div className="kv">
                <div className="k">χ² (8 d.f.)</div>
                <div className="v">{s.views.benford.chiSquare.toFixed(2)}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{fmtNum(s.views.benford.n)}</div>
              </div>
              <div className="note">
                „1" sollte ~30% der Beobachtungen ausmachen. Krit. χ² bei 8 d.f. (p=0.05) ≈ 15.5.
              </div>
            </div>
          </div>
        </Section>
      </Section>

      <Section id="engagement" title="Engagement & Format-Skalierung">
        <Section title="Aufrufe vs. Video-Dauer (Streudiagramm)" open>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {(() => {
                  const xAt60 = 20 + ((Math.log10(60) - vdXMin) / Math.max(vdXMax - vdXMin, 0.001)) * 190;
                  if (xAt60 < 20 || xAt60 > 210) return null;
                  return (
                    <>
                      <line x1={xAt60} y1={0} x2={xAt60} y2={160} stroke="var(--fg-mute)" strokeDasharray="3 3" />
                      <text x={xAt60 + 2} y={12} fontSize="9" fill="var(--fg-mute)">60 s</text>
                    </>
                  );
                })()}
                {vdPts.map((p, i) => {
                  const px = 20 + ((p.x - vdXMin) / Math.max(vdXMax - vdXMin, 0.001)) * 190;
                  const py = 160 - ((p.y - vdYMin) / Math.max(vdYMax - vdYMin, 0.001)) * 160;
                  const fill = p.short ? "var(--warn)" : "var(--accent)";
                  return <circle key={i} cx={px} cy={py} r={1.4} fill={fill} fillOpacity={0.55} />;
                })}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">log₁₀(Dauer in s)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(Aufrufe)</text>
              </svg>
            </div>
            <div>
              <div className="note">
                Punkt = Video. Orange = regulär, hellbraun = Short. Linie bei 60 s = typische Shorts-Grenze.
              </div>
              <div className="kv">
                <div className="k">Punkte</div>
                <div className="v">{fmtNum(vdPts.length)}</div>
                <div className="k">Spearman (Dauer, Aufrufe)</div>
                <div className="v">
                  {(() => {
                    const p = s.spearman.pairs.find((x) => (x.a === "duration_s" && x.b === "views") || (x.a === "views" && x.b === "duration_s"));
                    return p ? `${p.rho >= 0 ? "+" : ""}${p.rho.toFixed(3)}` : "—";
                  })()}
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Likes vs. Aufrufe (log-log)" count={`R² ${s.scatter.viewsLikesFit.r2.toFixed(2)}`}>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {vlPts.map((p, i) => {
                  const px = 20 + ((p.x - vlXMin) / Math.max(vlXMax - vlXMin, 0.001)) * 190;
                  const py = 160 - ((p.y - vlYMin) / Math.max(vlYMax - vlYMin, 0.001)) * 160;
                  return <circle key={i} cx={px} cy={py} r={1.4} fill="var(--accent)" fillOpacity={0.5} />;
                })}
                {(() => {
                  const { slope, intercept } = s.scatter.viewsLikesFit;
                  if (slope === 0) return null;
                  const yAt = (x: number) => slope * x + intercept;
                  const py0 = 160 - ((yAt(vlXMin) - vlYMin) / Math.max(vlYMax - vlYMin, 0.001)) * 160;
                  const py1 = 160 - ((yAt(vlXMax) - vlYMin) / Math.max(vlYMax - vlYMin, 0.001)) * 160;
                  return <line x1={20} y1={py0} x2={210} y2={py1} stroke="var(--fg-mute)" strokeDasharray="3 3" />;
                })()}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">log₁₀(Aufrufe)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(Likes)</text>
              </svg>
            </div>
            <div>
              <div className="kv">
                <div className="k">Steigung</div>
                <div className="v">{s.scatter.viewsLikesFit.slope.toFixed(3)}</div>
                <div className="k">Achsenabschnitt</div>
                <div className="v">{s.scatter.viewsLikesFit.intercept.toFixed(3)}</div>
                <div className="k">R²</div>
                <div className="v">{s.scatter.viewsLikesFit.r2.toFixed(3)}</div>
                <div className="k">Median Likes/Aufruf</div>
                <div className="v">{(s.views.medianLikesPerView * 100).toFixed(3)}%</div>
                <div className="k">Punkte</div>
                <div className="v">{fmtNum(vlPts.length)}</div>
              </div>
              <div className="note">
                Steigung 1 = Likes wachsen proportional mit Aufrufen. &lt; 1 = Sättigungs­verhalten.
              </div>
            </div>
          </div>
        </Section>
      </Section>

      <Section id="sprache" title="Korpus-Sprache: Zipf, Heaps, Top-Wörter" count={`${fmtNum(s.zipf.sampleSize)} Wörter`}>
        <Section title="Zipf-Gesetz (Rang-Frequenz)" count={`s ${s.zipf.exponent.toFixed(2)}`} open>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {zipfPoints.map((p, i) => {
                  const px = 20 + ((p.x) / Math.max(zipfXMax, 0.001)) * 190;
                  const py = 160 - ((p.y - zipfYMin) / Math.max(zipfYMax - zipfYMin, 0.001)) * 160;
                  return <circle key={i} cx={px} cy={py} r={2} fill="var(--accent)" />;
                })}
                {(() => {
                  // Anchor the fitted slope at the centroid of the visible points (log-log).
                  // The corpus-wide Zipf exponent (~1.5) fits the full long tail; using it
                  // from (0, zipfYMax) makes the line plunge off-chart. Anchoring on the
                  // visible centroid keeps the dashed line through the data cloud so the
                  // SLOPE comparison stays meaningful even though the intercept may differ.
                  if (zipfPoints.length === 0) return null;
                  const xMean = zipfPoints.reduce((a, p) => a + p.x, 0) / zipfPoints.length;
                  const yMean = zipfPoints.reduce((a, p) => a + p.y, 0) / zipfPoints.length;
                  const slope = -s.zipf.exponent;
                  const yAt = (x: number) => slope * (x - xMean) + yMean;
                  const py0 = 160 - ((yAt(0) - zipfYMin) / Math.max(zipfYMax - zipfYMin, 0.001)) * 160;
                  const py1 = 160 - ((yAt(zipfXMax) - zipfYMin) / Math.max(zipfYMax - zipfYMin, 0.001)) * 160;
                  return <line x1="20" y1={py0} x2="210" y2={py1} stroke="var(--fg-mute)" strokeDasharray="3 3" />;
                })()}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">log₁₀(Rang)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(Frequenz)</text>
              </svg>
            </div>
            <div>
              <div className="kv">
                <div className="k">Exponent s</div>
                <div className="v">{s.zipf.exponent.toFixed(3)}</div>
                <div className="k">R²</div>
                <div className="v">{s.zipf.r2.toFixed(3)}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{fmtNum(s.zipf.sampleSize)} Wörter</div>
              </div>
              <div className="note">
                Ideal s ≈ 1. Höher = spitzer verteilt, wenige Wörter dominieren stärker.
              </div>
            </div>
          </div>
        </Section>

        <Section title="Top 20 Wörter">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Wort</th>
                <th className="n">Frequenz</th>
                <th>Balken</th>
              </tr>
            </thead>
            <tbody>
              {s.zipf.topN.map((w) => {
                const max = s.zipf.topN[0]?.freq ?? 1;
                return (
                  <tr key={w.rank}>
                    <td className="dim">{w.rank}</td>
                    <td className="mono">{w.word}</td>
                    <td className="n">{fmtNum(w.freq)}</td>
                    <td>
                      <div className="bar" style={{ width: 200 }}>
                        <div className="fill" style={{ width: `${(w.freq / max) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>

        <Section title="Heaps' Law (Wortschatz-Wachstum)" count={`β ${s.heaps.beta.toFixed(2)}`}>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {heapsPoints.map((p, i) => {
                  const px = 20 + ((p.x - heapsXMin) / Math.max(heapsXMax - heapsXMin, 0.001)) * 190;
                  const py = 160 - ((p.y - heapsYMin) / Math.max(heapsYMax - heapsYMin, 0.001)) * 160;
                  return <circle key={i} cx={px} cy={py} r={3} fill="var(--accent)" />;
                })}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">log₁₀(Tokens)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(Wortschatz)</text>
              </svg>
            </div>
            <div>
              <div className="kv">
                <div className="k">β (Exponent)</div>
                <div className="v">{s.heaps.beta.toFixed(3)}</div>
                <div className="k">K (Konstante)</div>
                <div className="v">{s.heaps.k.toFixed(2)}</div>
                <div className="k">R²</div>
                <div className="v">{s.heaps.r2.toFixed(3)}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{s.heaps.points.length} Kanäle</div>
              </div>
              <div className="note">
                V ≈ K·N<sup>β</sup>. Typisch β ≈ 0.4–0.6: doppelte Tokens bringen 30–50% mehr neue Wörter.
              </div>
            </div>
          </div>
        </Section>

        <Section title="MTLD (Wortschatz-Vielfalt) vs. Dauer">
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {mdPts.map((p, i) => {
                  const px = 20 + ((p.x - mdXMin) / Math.max(mdXMax - mdXMin, 0.001)) * 190;
                  const py = 160 - ((p.y - mdYMin) / Math.max(mdYMax - mdYMin, 0.001)) * 160;
                  return <circle key={i} cx={px} cy={py} r={1.4} fill="var(--accent)" fillOpacity={0.5} />;
                })}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">MTLD (Wortschatz-Vielfalt)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">log₁₀(Dauer in s)</text>
              </svg>
            </div>
            <div>
              <div className="note">
                Wandert die Wolke nach rechts bei längeren Videos → reicheres Vokabular.
                Zufällig → Diversität von Länge entkoppelt.
              </div>
              <div className="kv">
                <div className="k">Punkte</div>
                <div className="v">{fmtNum(mdPts.length)}</div>
                <div className="k">Spearman (Dauer, MTLD)</div>
                <div className="v">
                  {(() => {
                    const p = s.spearman.pairs.find((x) => (x.a === "duration_s" && x.b === "mtld") || (x.a === "mtld" && x.b === "duration_s"));
                    return p ? `${p.rho >= 0 ? "+" : ""}${p.rho.toFixed(3)}` : "—";
                  })()}
                </div>
              </div>
            </div>
          </div>
        </Section>
      </Section>

      <Section id="korrelationen" title="Korrelationen zwischen Metriken">
        <Section title="Heatmap (Spearman ρ)" open>
          <svg viewBox="0 0 640 540" style={{ width: "100%", maxWidth: 720, height: "auto", display: "block" }}>
            {(() => {
              const cell = 48;
              const left = 130;
              const top = 80;
              const cells: ReactNode[] = [];
              // column headers — rotated -50° from the cell center, anchored at the bottom
              METRIC_KEYS.forEach((m, j) => {
                const cx = left + j * cell + cell / 2;
                const cy = top - 6;
                cells.push(
                  <text
                    key={`t-${j}`}
                    x={cx}
                    y={cy}
                    fontSize="11"
                    fill="var(--fg-dim)"
                    textAnchor="start"
                    transform={`rotate(-50, ${cx}, ${cy})`}
                  >
                    {METRIC_LABEL[m] ?? m}
                  </text>,
                );
              });
              METRIC_KEYS.forEach((mi, i) => {
                cells.push(
                  <text
                    key={`l-${i}`}
                    x={left - 8}
                    y={top + i * cell + cell / 2 + 4}
                    fontSize="11"
                    fill="var(--fg-dim)"
                    textAnchor="end"
                  >
                    {METRIC_LABEL[mi] ?? mi}
                  </text>,
                );
                METRIC_KEYS.forEach((mj, j) => {
                  const rho = corrMatrix[mi]?.[mj] ?? 0;
                  const x = left + j * cell;
                  const y = top + i * cell;
                  cells.push(
                    <rect
                      key={`c-${i}-${j}`}
                      x={x}
                      y={y}
                      width={cell - 1}
                      height={cell - 1}
                      fill={correlationColor(rho)}
                      stroke="var(--line)"
                    />,
                  );
                  cells.push(
                    <text
                      key={`v-${i}-${j}`}
                      x={x + cell / 2}
                      y={y + cell / 2 + 4}
                      fontSize="12"
                      fill={Math.abs(rho) > 0.55 ? "#000" : "var(--fg)"}
                      textAnchor="middle"
                      fontFamily="ui-monospace, monospace"
                    >
                      {rho >= 0 ? "+" : ""}{rho.toFixed(2)}
                    </text>,
                  );
                });
              });
              // ---- color-scale legend ----
              const legY = top + METRIC_KEYS.length * cell + 30;
              const legW = 220;
              const legH = 12;
              const legX = left;
              // build a gradient from blue (−1) through neutral (0) to accent (+1)
              cells.push(
                <defs key="defs">
                  <linearGradient id="rhoGradient" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stopColor="rgba(76,201,240,1)" />
                    <stop offset="50%" stopColor="rgba(60,60,60,1)" />
                    <stop offset="100%" stopColor="rgba(207,184,140,1)" />
                  </linearGradient>
                </defs>,
              );
              cells.push(
                <rect key="leg-bar" x={legX} y={legY} width={legW} height={legH} fill="url(#rhoGradient)" stroke="var(--line)" />,
              );
              [-1, -0.5, 0, 0.5, 1].forEach((v) => {
                const px = legX + ((v + 1) / 2) * legW;
                cells.push(
                  <line key={`leg-t-${v}`} x1={px} y1={legY + legH} x2={px} y2={legY + legH + 3} stroke="var(--fg-dim)" />,
                );
                cells.push(
                  <text
                    key={`leg-l-${v}`}
                    x={px}
                    y={legY + legH + 14}
                    fontSize="10"
                    fill="var(--fg-dim)"
                    textAnchor="middle"
                    fontFamily="ui-monospace, monospace"
                  >
                    {v > 0 ? `+${v}` : v}
                  </text>,
                );
              });
              cells.push(
                <text key="leg-label" x={legX + legW + 16} y={legY + legH - 1} fontSize="11" fill="var(--fg-dim)">
                  ρ (Spearman): −1 = gegenläufig · 0 = unabhängig · +1 = gleichläufig
                </text>,
              );
              return cells;
            })()}
          </svg>
          <div className="note">
            Jede Zelle (i,j) zeigt die Spearman-Rang-Korrelation ρ zwischen Metrik i (Zeile) und Metrik j (Spalte).
            Wärmer (orange) = gleichläufig (+ρ), blau = gegenläufig (−ρ). Werte nahe 0 → kein Zusammenhang. Die Diagonale
            ist trivial +1 (jede Metrik mit sich selbst). Spearman ist rangbasiert und damit robust gegen Skalen und
            Ausreißer.
          </div>
        </Section>

        <Section title="Scatter-Plot-Matrix (SPLOM)" hint="Für jedes Metrik-Paar das tatsächliche Streudiagramm — so siehst du nicht nur die ρ-Zahl, sondern WIE die beiden Werte zusammenhängen. Hover über eine Kachel = ausführliche Erklärung.">
          {(() => {
            // ---- SPLOM: 8×8 scatter-plot matrix ----
            const LOG_KEYS = new Set(["views", "likes", "comments", "duration_s"]);
            const POINTS = s.splomSamples;
            type MK = (typeof METRIC_KEYS)[number];

            // ---- per-pair substantive interpretation (keyed by sorted pair) ----
            const PAIR_NOTE: Record<string, string> = {
              "likes|views":          "Beide messen Engagement — wer mehr Aufrufe hat, bekommt fast immer proportional mehr Likes. Sehr hohes ρ ist hier die Norm.",
              "comments|views":       "Mehr Reichweite zieht mehr Diskussion. Steigt nicht ganz so steil wie Likes weil viele Zuschauer nur passiv konsumieren.",
              "duration_s|views":     "Format-Effekt: Shorts (≤60 s) und Long-Form bilden oft zwei separate Punktwolken. Ein klarer Trend ist selten.",
              "views|wpm":            "Sprechtempo vs. Reichweite. Meist schwach — Inhalt zählt mehr als Pace.",
              "mtld|views":           "Reicheres Vokabular spricht oft ein Nischen-Publikum an → tendenziell leicht negativ.",
              "sentiment|views":      "Positive Inhalte sind im Aggregat zugänglicher — oft schwach positiv.",
              "filler_rate|views":    "Füllwort-Dichte vs Reichweite. Negativ = professionellere Sprache wird belohnt.",
              "comments|likes":       "Beide direkte Engagement-Signale, fast immer ρ > 0.9. Wer kommentiert, hat oft auch geliked.",
              "duration_s|likes":     "Werden lange Videos überproportional belohnt? Hängt stark von der Community ab.",
              "likes|wpm":            "Sprechtempo vs Wertschätzung. Sollte fast keinen Zusammenhang zeigen.",
              "likes|mtld":           "Zugängliche Sprache zieht mehr Likes — tendenziell negativ.",
              "likes|sentiment":      "Allgemeine YouTube-Regel: Positives bekommt mehr Likes.",
              "filler_rate|likes":    "Saubere Sprache wird tendenziell belohnt → negativ.",
              "comments|duration_s":  "Lange Videos bieten mehr Stoff zum Diskutieren — meist leicht positiv.",
              "comments|wpm":         "Tempo vs Diskussion. Meist neutral.",
              "comments|mtld":        "Reiches Vokabular vs Diskussionsdichte.",
              "comments|sentiment":   "Negative oder kontroverse Inhalte triggern oft mehr Kommentare → kann negativ sein.",
              "comments|filler_rate": "Disfluenz vs Diskussion.",
              "duration_s|wpm":       "In langen Videos wird oft langsamer gesprochen (Pausen, Erklärungen). Erwartung: leicht negativ.",
              "duration_s|mtld":      "Lange Videos haben mehr Wortschatz-Spielraum → tendenziell positiv.",
              "duration_s|sentiment": "Hängt vom Format ab — Tutorials neutral, Vlogs schwankend.",
              "duration_s|filler_rate": "Längere Videos sind meist besser geprobt → Füllwortrate tendenziell niedriger.",
              "mtld|wpm":             "Schnelle Sprecher mit reichem Vokabular? Sehr schwach.",
              "sentiment|wpm":        "Tempo vs Stimmung: aufgeregt = schnell = positiv? Meist sehr schwach.",
              "filler_rate|wpm":      "Schnelle Sprecher stolpern oft mehr (positiv) oder haben es so drauf, dass nichts mehr stockt (negativ).",
              "mtld|sentiment":       "Vokabular-Vielfalt vs Stimmungs-Tilt.",
              "filler_rate|mtld":     "Wer flüssig spricht, hat oft auch mehr Wörter parat → erwartungsgemäß negativ.",
              "filler_rate|sentiment": "Negative Stimmung könnte mit mehr Stocken einhergehen — schwacher Effekt.",
            };

            function strengthDe(abs: number): string {
              if (abs < 0.1) return "vernachlässigbarer";
              if (abs < 0.3) return "schwacher";
              if (abs < 0.5) return "moderater";
              if (abs < 0.7) return "starker";
              return "sehr starker";
            }

            function explainCell(rowKey: MK, colKey: MK, rho: number, nSample: number): string {
              const rowL = METRIC_LABEL[rowKey] ?? rowKey;
              const colL = METRIC_LABEL[colKey] ?? colKey;
              if (rowKey === colKey) {
                return `${rowL} vs. sich selbst — trivial ρ = +1. Diese Diagonal-Zellen dienen nur als Label.`;
              }
              const abs = Math.abs(rho);
              const dirArrow = rho > 0 ? "↗ gleichläufig" : "↘ gegenläufig";
              const trendSentence = rho > 0
                ? `Höhere ${colL} → tendenziell höhere ${rowL}.`
                : `Höhere ${colL} → tendenziell niedrigere ${rowL}.`;
              const pairKey = [rowKey, colKey].slice().sort().join("|");
              const substantive = PAIR_NOTE[pairKey] ?? "";
              return [
                `${rowL}  vs.  ${colL}`,
                `ρ = ${rho >= 0 ? "+" : ""}${rho.toFixed(3)}   (n = ${nSample.toLocaleString("de-DE")})`,
                "",
                `${strengthDe(abs)} ${dirArrow} Zusammenhang`,
                trendSentence,
                substantive ? "" : "",
                substantive,
                "",
                "y-Achse: " + rowL + (LOG_KEYS.has(rowKey) ? " (log)" : ""),
                "x-Achse: " + colL + (LOG_KEYS.has(colKey) ? " (log)" : ""),
              ].filter(Boolean).join("\n");
            }

            // pre-compute per-metric min/max (in log space if log-scaled) for axis bounds
            const bounds = {} as Record<MK, { lo: number; hi: number }>;
            for (const k of METRIC_KEYS) {
              const log = LOG_KEYS.has(k);
              const vals: number[] = [];
              for (const r of POINTS) {
                const v = r[k as keyof typeof r];
                if (v == null || !isFinite(v as number)) continue;
                if (log && (v as number) <= 0) continue;
                vals.push(log ? Math.log10(v as number) : (v as number));
              }
              if (vals.length === 0) {
                bounds[k] = { lo: 0, hi: 1 };
              } else {
                vals.sort((a, b) => a - b);
                bounds[k] = { lo: vals[0]!, hi: vals[vals.length - 1]! };
              }
            }
            const tx = (k: MK, v: number | null): number | null => {
              if (v == null || !isFinite(v)) return null;
              const log = LOG_KEYS.has(k);
              if (log && v <= 0) return null;
              return log ? Math.log10(v) : v;
            };

            const cell = 88;
            const pad = 6; // inner padding inside a cell
            const labelGutter = 90; // left + top reserved for labels
            const N = METRIC_KEYS.length;
            const W = labelGutter + N * cell + 10;
            const H = labelGutter + N * cell + 10;

            const nodes: ReactNode[] = [];
            // top column labels
            METRIC_KEYS.forEach((m, j) => {
              const x = labelGutter + j * cell + cell / 2;
              nodes.push(
                <text key={`tl-${j}`} x={x} y={labelGutter - 8} fontSize="11" fill="var(--fg-dim)" textAnchor="middle">
                  {METRIC_LABEL[m] ?? m}
                </text>,
              );
              if (LOG_KEYS.has(m)) {
                nodes.push(
                  <text key={`tlog-${j}`} x={x} y={labelGutter + 4} fontSize="9" fill="var(--fg-mute)" textAnchor="middle" fontFamily="ui-monospace, monospace">
                    log
                  </text>,
                );
              }
            });
            // left row labels
            METRIC_KEYS.forEach((m, i) => {
              const y = labelGutter + i * cell + cell / 2;
              nodes.push(
                <text key={`ll-${i}`} x={labelGutter - 10} y={y + 4} fontSize="11" fill="var(--fg-dim)" textAnchor="end">
                  {METRIC_LABEL[m] ?? m}
                </text>,
              );
              if (LOG_KEYS.has(m)) {
                nodes.push(
                  <text key={`llog-${i}`} x={labelGutter - 10} y={y + 16} fontSize="9" fill="var(--fg-mute)" textAnchor="end" fontFamily="ui-monospace, monospace">
                    log
                  </text>,
                );
              }
            });

            // cells — each one wrapped in a <g> with a <title> tooltip
            METRIC_KEYS.forEach((mi, i) => {
              METRIC_KEYS.forEach((mj, j) => {
                const cx = labelGutter + j * cell;
                const cy = labelGutter + i * cell;
                const innerX = cx + pad;
                const innerY = cy + pad;
                const innerW = cell - 2 * pad;
                const innerH = cell - 2 * pad;
                const rho = corrMatrix[mi]?.[mj] ?? 0;
                const bg = i === j ? "var(--bg-alt)" : correlationColor(rho);

                // count points actually plotted (those where both metrics are non-null)
                let plottedN = 0;
                const cellNodes: ReactNode[] = [];

                cellNodes.push(
                  <rect key="bg" x={cx} y={cy} width={cell - 1} height={cell - 1} fill={bg} stroke="var(--line)" />,
                );

                if (i === j) {
                  cellNodes.push(
                    <text key="diag" x={cx + cell / 2} y={cy + cell / 2 + 4} fontSize="13" fill="var(--fg)" textAnchor="middle" fontWeight="600">
                      {METRIC_LABEL[mi] ?? mi}
                    </text>,
                  );
                  for (const r of POINTS) {
                    if (tx(mi, r[mi as keyof typeof r]) != null) plottedN++;
                  }
                } else {
                  // off-diagonal: scatter (x = column metric, y = row metric)
                  const xB = bounds[mj];
                  const yB = bounds[mi];
                  const xR = Math.max(xB.hi - xB.lo, 1e-9);
                  const yR = Math.max(yB.hi - yB.lo, 1e-9);
                  for (let idx = 0; idx < POINTS.length; idx++) {
                    const r = POINTS[idx]!;
                    const xv = tx(mj, r[mj as keyof typeof r]);
                    const yv = tx(mi, r[mi as keyof typeof r]);
                    if (xv == null || yv == null) continue;
                    plottedN++;
                    const px = innerX + ((xv - xB.lo) / xR) * innerW;
                    const py = innerY + innerH - ((yv - yB.lo) / yR) * innerH;
                    cellNodes.push(
                      <circle key={`p-${idx}`} cx={px} cy={py} r={0.9} fill="var(--fg)" fillOpacity={0.5} />,
                    );
                  }
                  const tagFill = Math.abs(rho) > 0.55 ? "#000" : "var(--fg-dim)";
                  cellNodes.push(
                    <text
                      key="rho"
                      x={cx + cell - 4}
                      y={cy + 11}
                      fontSize="9"
                      fill={tagFill}
                      textAnchor="end"
                      fontFamily="ui-monospace, monospace"
                    >
                      {rho >= 0 ? "+" : ""}{rho.toFixed(2)}
                    </text>,
                  );
                }

                nodes.push(
                  <g key={`g-${i}-${j}`}>
                    <title>{explainCell(mi, mj, rho, plottedN)}</title>
                    {cellNodes}
                  </g>,
                );
              });
            });

            return (
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 880, height: "auto", display: "block" }}>
                {nodes}
              </svg>
            );
          })()}
          <div className="note">
            <b>Lesart:</b> jede Zelle (i, j) zeigt das Streudiagramm der Metrik in Zeile <i>i</i> (y-Achse) gegen
            die Metrik in Spalte <i>j</i> (x-Achse) — ein Punkt pro Video (Stichprobe: {fmtNum(s.splomSamples.length)} Videos).
            Logarithmisch skaliert für Aufrufe, Likes, Kommentare und Dauer (gekennzeichnet mit „log" am Achsenrand);
            linear für Sprechtempo, MTLD, Stimmung und Füllwortrate.{" "}
            <b>Zellhintergrund</b> = Spearman-Korrelation derselben Daten (orange ≈ +ρ, blau ≈ −ρ) — so siehst du auf
            einen Blick die Stärke; <b>die Punktwolke selbst</b> zeigt die FORM des Zusammenhangs (linear, kurvig,
            mit/ohne Cluster, Ausreißer-getrieben). Die ρ-Zahl oben rechts in jeder Zelle bestätigt das.
            Diagonale: Metrik-Name (jede Variable mit sich selbst hat trivial ρ = +1).
          </div>
        </Section>

        <Section title="Stärkste Paare (Tabelle)">
          <table>
            <thead>
              <tr>
                <th>A</th>
                <th>B</th>
                <th className="n">ρ</th>
                <th className="n">n</th>
                <th>Stärke</th>
              </tr>
            </thead>
            <tbody>
              {s.spearman.pairs.slice(0, 15).map((p, i) => (
                <tr key={i}>
                  <td>{METRIC_LABEL[p.a] ?? p.a}</td>
                  <td>{METRIC_LABEL[p.b] ?? p.b}</td>
                  <td className="n mono">{p.rho >= 0 ? "+" : ""}{p.rho.toFixed(3)}</td>
                  <td className="n dim">{fmtNum(p.n)}</td>
                  <td>
                    <div style={{ background: correlationColor(p.rho), width: `${Math.abs(p.rho) * 100}%`, height: 8, maxWidth: 200 }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </Section>

      <Section id="form" title="Video-Dauern & Stimmungs-Verteilung">
        <Section title="Dauern: Bimodalität & Streuung" count={`BC ${s.durations.bimodalityCoefficient.toFixed(2)}`} open>
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {s.durations.histogram.map((b, i) => {
                  const w = 190 / s.durations.histogram.length;
                  const h = (b.count / durHistMax) * 150;
                  return <rect key={i} x={20 + i * w + 1} y={160 - h} width={Math.max(0, w - 1)} height={h} fill="var(--accent)" />;
                })}
                {(() => {
                  const x60 = 20 + shortsFrac * 190;
                  return (
                    <>
                      <line x1={x60} y1={0} x2={x60} y2={160} stroke="var(--fg-mute)" strokeDasharray="3 3" />
                      <text x={x60 + 2} y={12} fontSize="9" fill="var(--fg-mute)">60 s (Shorts)</text>
                    </>
                  );
                })()}
                <text x="115" y="178" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">Dauer in s (logarithmische Bins)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">Anzahl Videos</text>
              </svg>
              <div className="note">
                Zwei Peaks links/rechts der 60-s-Linie = hoher Bimodalitäts-Koeffizient. Shorts und Long-Form sind getrennte Welten.
              </div>
            </div>
            <div>
              <div className="kv">
                <div className="k">Sarle's Bimodalitäts-Koeffizient</div>
                <div className="v">{s.durations.bimodalityCoefficient.toFixed(3)} <span className="dim">(Schwelle ≈ 0.555)</span></div>
                <div className="k">Schiefe</div>
                <div className="v">{s.durations.skewness.toFixed(2)}</div>
                <div className="k">Exzess-Kurtosis</div>
                <div className="v">{s.durations.excessKurtosis.toFixed(2)}</div>
                <div className="k">Mittel / Median</div>
                <div className="v">{fmtDuration(Math.round(s.durations.meanS))} / {fmtDuration(Math.round(s.durations.medianS))}</div>
                <div className="k">Standardabweichung</div>
                <div className="v">{fmtDuration(Math.round(s.durations.stdS))}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{fmtNum(s.durations.n)} Videos</div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Stimmungs-Verteilung (Sentiment je Video)">
          <div className="cols-2">
            <div>
              <svg viewBox="0 0 220 180" style={{ width: "100%", maxWidth: 360, height: "auto", display: "block" }}>
                <line x1="20" y1="160" x2="210" y2="160" stroke="var(--line)" />
                <line x1="20" y1="0" x2="20" y2="160" stroke="var(--line)" />
                {(() => {
                  const x0 = 20 + 0.5 * 190;
                  return <line x1={x0} y1={0} x2={x0} y2={160} stroke="var(--fg-mute)" strokeDasharray="3 3" />;
                })()}
                {s.sentiment.histogram.map((b, i) => {
                  const w = 190 / s.sentiment.histogram.length;
                  const h = (b.count / sentHistMax) * 150;
                  const center = (b.binStart + b.binEnd) / 2;
                  const fill = center > 0.05 ? "var(--accent)" : center < -0.05 ? "rgba(76, 201, 240, 0.7)" : "var(--fg-mute)";
                  return <rect key={i} x={20 + i * w + 1} y={160 - h} width={Math.max(0, w - 1)} height={h} fill={fill} />;
                })}
                <text x="20" y="172" fontSize="9" textAnchor="start" fill="var(--fg-dim)">−1 (negativ)</text>
                <text x="115" y="172" fontSize="9" textAnchor="middle" fill="var(--fg-dim)">Stimmung pro Video (normalisiert)</text>
                <text x="210" y="172" fontSize="9" textAnchor="end" fill="var(--fg-dim)">+1 (positiv)</text>
                <text x="11" y="80" fontSize="10" textAnchor="middle" fill="var(--fg-dim)" transform="rotate(-90, 11, 80)">Anzahl Videos</text>
              </svg>
            </div>
            <div>
              <div className="kv">
                <div className="k">Mittelwert</div>
                <div className="v">{s.sentiment.mean >= 0 ? "+" : ""}{s.sentiment.mean.toFixed(3)}</div>
                <div className="k">Median</div>
                <div className="v">{s.sentiment.median >= 0 ? "+" : ""}{s.sentiment.median.toFixed(3)}</div>
                <div className="k">Positiv (&gt; 0.05)</div>
                <div className="v">{pct(s.sentiment.positivePct)}</div>
                <div className="k">Negativ (&lt; −0.05)</div>
                <div className="v">{pct(s.sentiment.negativePct)}</div>
                <div className="k">Stichprobe</div>
                <div className="v">{fmtNum(s.sentiment.n)} Videos</div>
              </div>
              <div className="note">
                Schiefe nach rechts ist typisch — neutral-positive Sprache verkauft.
              </div>
            </div>
          </div>
        </Section>
      </Section>

      <Section id="publishing" title="Veröffentlichungs-Heatmap" count={`Peak: ${DOW_LABELS[s.publishing.peakDow - 1]} ${String(s.publishing.peakHour).padStart(2, "0")}:00`}>
        <PublishHeatmap
          cells={s.publishing.heatmap}
          n={s.publishing.n}
          peakDow={s.publishing.peakDow}
          peakHour={s.publishing.peakHour}
        />
        {s.publishingDetail && s.publishingDetail.n > 0 && <PublishingDetail data={s.publishingDetail} />}
        {s.publishingPerChannel && s.publishingPerChannel.channels.length > 0 && (
          <PublishingPerChannel data={s.publishingPerChannel} />
        )}
      </Section>

      <Section id="kanaele" title="Kanal-Konzentration (Shannon-Entropie)" count={`${(s.channels.entropyNormalized * 100).toFixed(0)}% Gleichverteilung`}>
        <div className="cols-2">
          <div>
            <div className="kv">
              <div className="k">Entropie H</div>
              <div className="v">{s.channels.entropy.toFixed(3)} Bits</div>
              <div className="k">Max (log₂ Kanäle)</div>
              <div className="v">{s.channels.entropyMax.toFixed(3)} Bits</div>
              <div className="k">Normiert</div>
              <div className="v">{(s.channels.entropyNormalized * 100).toFixed(1)}%</div>
            </div>
            <div className="note">
              100% = gleichmäßige Verteilung über alle Kanäle. Niedriger Wert = wenige Kanäle dominieren das Korpus.
            </div>
          </div>
          <div>
            <table>
              <thead>
                <tr>
                  <th>Kanal</th>
                  <th className="n">Videos</th>
                  <th className="n">Anteil</th>
                </tr>
              </thead>
              <tbody>
                {s.channels.distribution.map((c) => (
                  <tr key={c.channelId}>
                    <td><a href={`/c/${c.channelId}`}>{c.title ?? c.channelId}</a></td>
                    <td className="n">{c.videos}</td>
                    <td className="n dim">{pct(c.share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>
    </>
  );
}
