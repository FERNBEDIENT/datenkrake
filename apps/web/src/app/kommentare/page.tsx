import { api, type CommentScored } from "@/lib/api";
import { fmtNum, fmtShort, fmtRelative } from "@/lib/fmt";
import { Section, PageNav } from "@/components/Section";
import {
  TopAuthorsTable,
  PerChannelTable,
  CrossChannelTable,
  WordsTable,
  BigramsTable,
  TopLikedCommentsTable,
  RankedSentimentTable,
} from "./Tables";

const DOW_DE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function MoodCard({ c, tone }: { c: CommentScored; tone: "pos" | "neg" | "mixed" | "neutral" }) {
  const border =
    tone === "pos" ? "var(--accent)" :
    tone === "neg" ? "var(--bad)" :
    tone === "mixed" ? "var(--warn)" :
    "var(--line)";
  return (
    <div style={{ border: `1px solid ${border}`, padding: 10, fontSize: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 11, color: "var(--fg-dim)", marginBottom: 6 }}>
        <span>
          {c.authorName ?? "(anon)"} ·{" "}
          <a href={`/v/${c.videoId}`}>{c.videoTitle ?? c.videoId}</a>
        </span>
        <span className="mono">+{c.positive} / −{c.negative} · {fmtShort(c.likes)} ♡</span>
      </div>
      <div style={{ whiteSpace: "pre-wrap" }}>{c.text}</div>
    </div>
  );
}

export const dynamic = "force-dynamic";

function pct(x: number, d = 1) {
  if (!isFinite(x)) return "-";
  return `${(x * 100).toFixed(d)}%`;
}

// ---- minimal SVG helpers (server-rendered, no chart lib) ----

type Box = { x0: number; y0: number; w: number; h: number };
const PLOT_W = 280;
const PLOT_H = 200;
const M_L = 44;
const M_R = 10;
const M_T = 10;
const M_B = 36;
const PLOT: Box = { x0: M_L, y0: M_T, w: PLOT_W - M_L - M_R, h: PLOT_H - M_T - M_B };

function xLin(v: number, lo: number, hi: number) {
  if (hi === lo) return PLOT.x0;
  return PLOT.x0 + ((v - lo) / (hi - lo)) * PLOT.w;
}
function yLin(v: number, lo: number, hi: number) {
  if (hi === lo) return PLOT.y0 + PLOT.h;
  return PLOT.y0 + PLOT.h - ((v - lo) / (hi - lo)) * PLOT.h;
}

function Axes({
  xLabel,
  yLabel,
  xTicks,
  yTicks,
}: {
  xLabel: string;
  yLabel: string;
  xTicks?: { at: number; label: string }[];
  yTicks?: { at: number; label: string }[];
}) {
  return (
    <>
      {/* axis lines */}
      <line x1={PLOT.x0} y1={PLOT.y0 + PLOT.h} x2={PLOT.x0 + PLOT.w} y2={PLOT.y0 + PLOT.h} stroke="var(--line)" />
      <line x1={PLOT.x0} y1={PLOT.y0} x2={PLOT.x0} y2={PLOT.y0 + PLOT.h} stroke="var(--line)" />
      {/* x-axis label */}
      <text
        x={PLOT.x0 + PLOT.w / 2}
        y={PLOT_H - 6}
        textAnchor="middle"
        fontSize="10"
        fill="var(--fg-dim)"
      >
        {xLabel}
      </text>
      {/* y-axis label (rotated) */}
      <text
        x={10}
        y={PLOT.y0 + PLOT.h / 2}
        textAnchor="middle"
        fontSize="10"
        fill="var(--fg-dim)"
        transform={`rotate(-90, 10, ${PLOT.y0 + PLOT.h / 2})`}
      >
        {yLabel}
      </text>
      {(xTicks ?? []).map((t, i) => (
        <g key={`xt-${i}`}>
          <line x1={t.at} y1={PLOT.y0 + PLOT.h} x2={t.at} y2={PLOT.y0 + PLOT.h + 3} stroke="var(--line)" />
          <text x={t.at} y={PLOT.y0 + PLOT.h + 14} textAnchor="middle" fontSize="9" fill="var(--fg-mute)">{t.label}</text>
        </g>
      ))}
      {(yTicks ?? []).map((t, i) => (
        <g key={`yt-${i}`}>
          <line x1={PLOT.x0 - 3} y1={t.at} x2={PLOT.x0} y2={t.at} stroke="var(--line)" />
          <text x={PLOT.x0 - 6} y={t.at + 3} textAnchor="end" fontSize="9" fill="var(--fg-mute)">{t.label}</text>
        </g>
      ))}
    </>
  );
}

// ---- the page ----

export default async function CommentsAnalysisPage() {
  const s = await api.commentStats();
  const t = s.totals;

  // ---- like Lorenz path ----
  const lorenzPath = s.likes.lorenz
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xLin(p.p, 0, 1).toFixed(1)} ${yLin(p.q, 0, 1).toFixed(1)}`)
    .join(" ");

  // ---- author Lorenz path ----
  const authorLorenzPath = s.authors.lorenz
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xLin(p.p, 0, 1).toFixed(1)} ${yLin(p.q, 0, 1).toFixed(1)}`)
    .join(" ");

  // ---- likes histogram (log bins) ----
  const likeHistMax = Math.max(1, ...s.likes.histogram.map((b) => b.count));
  const likeHistLogLo = s.likes.histogram[0] ? Math.log10(s.likes.histogram[0].binStart) : 0;
  const likeHistLogHi = s.likes.histogram[s.likes.histogram.length - 1] ? Math.log10(s.likes.histogram[s.likes.histogram.length - 1]!.binEnd) : 1;

  // ---- CCDF (log-log) ----
  const ccdfPts = s.likes.ccdf.map((p) => ({ lx: Math.log10(p.x), ly: Math.log10(Math.max(p.share, 1e-6)) }));
  const ccdfXLo = ccdfPts.length ? Math.min(...ccdfPts.map((p) => p.lx)) : 0;
  const ccdfXHi = ccdfPts.length ? Math.max(...ccdfPts.map((p) => p.lx)) : 1;
  const ccdfYLo = ccdfPts.length ? Math.min(...ccdfPts.map((p) => p.ly)) : -1;
  const ccdfYHi = ccdfPts.length ? Math.max(...ccdfPts.map((p) => p.ly)) : 0;

  // ---- length histogram (log bins) ----
  const lenHistMax = Math.max(1, ...s.length.histogram.map((b) => b.count));

  // ---- length-vs-likes scatter (log-log) ----
  const lvl = s.lengthVsLikes
    .filter((p) => p.words > 0)
    .map((p) => ({ lx: Math.log10(p.words), ly: p.likes > 0 ? Math.log10(p.likes) : 0 }));
  const lvlXLo = lvl.length ? Math.min(...lvl.map((p) => p.lx)) : 0;
  const lvlXHi = lvl.length ? Math.max(...lvl.map((p) => p.lx)) : 1;
  const lvlYLo = 0; // likes=1 -> log=0; pin to 0 so we include "no likes" floor
  const lvlYHi = lvl.length ? Math.max(...lvl.map((p) => p.ly), 1) : 1;

  // ---- sentiment histogram ----
  const sentMax = Math.max(1, ...s.sentiment.histogram.map((b) => b.count));
  const sentLo = s.sentiment.histogram[0]?.binStart ?? -1;
  const sentHi = s.sentiment.histogram[s.sentiment.histogram.length - 1]?.binEnd ?? 1;

  // ---- intents bar chart ----
  const intentsTotal = s.intents.reduce((a, b) => a + b.count, 0);
  const intentMax = Math.max(1, ...s.intents.map((i) => i.count));

  // ---- cross-channel author distribution (with shares) ----
  const ccTotal = s.authors.crossChannelDistribution.reduce((a, r) => a + r.authors, 0);
  const ccRows = s.authors.crossChannelDistribution.map((r) => ({
    ...r,
    share: ccTotal > 0 ? r.authors / ccTotal : 0,
  }));

  // ---- engagement-tier bar ----
  const engMax = Math.max(
    s.engagement.creator.meanLikes,
    s.engagement.verified.meanLikes,
    s.engagement.regular.meanLikes,
    0.001,
  );

  // ---- reply distribution bar ----
  const replyMax = Math.max(1, ...s.replyDistribution.map((b) => b.count));

  const nav = [
    { id: "uebersicht", label: "Übersicht" },
    { id: "likes", label: "Likes" },
    { id: "laenge", label: "Länge" },
    { id: "zeit", label: "Zeit" },
    { id: "autoren", label: "Autoren" },
    { id: "kanaele", label: "Kanäle" },
    { id: "sprache", label: "Sprache" },
    { id: "intent", label: "Intents" },
    { id: "sentiment", label: "Stimmung" },
    { id: "ranking", label: "Pos./Neg.-Ranking" },
    { id: "moods", label: "Mood-Beispiele" },
    { id: "top", label: "Top-Kommentare" },
  ];

  // ---- time-section pre-compute ----
  const monthlyMax = Math.max(1, ...s.timing.monthly.map((m) => m.count));
  const hourMax = Math.max(1, ...s.timing.hourOfDay.map((h) => h.count));
  const dowMax = Math.max(1, ...s.timing.dayOfWeek.map((d) => d.count));
  const heatMax = Math.max(1, ...s.timing.dowHourGrid.map((c) => c.count));

  // sentiment-mix bar (corpus-wide)
  const cs = s.corpusSentiment;

  return (
    <>
      <div className="page-head">
        <h1>Kommentar-Analyse</h1>
        <span className="sub">
          Tiefenanalyse über {fmtNum(t.comments)} Kommentare ({fmtNum(t.topLevel)} Top-Level + {fmtNum(t.fetchedReplies)} Antworten) aus {fmtNum(t.videosWithComments)} Videos · berechnet {fmtRelative(s.generatedAt)}
        </span>
      </div>
      <PageNav items={nav} />

      <Section id="uebersicht" title="Übersicht" open>
        <div className="cols-4">
          <div className="stat-card"><div className="v">{fmtNum(t.comments)}</div><div className="l">Kommentare gesamt</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.topLevel)}</div><div className="l">Top-Level-Kommentare</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.fetchedReplies)}</div><div className="l">erfasste Antworten</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.creatorReplies)}</div><div className="l">Antworten vom Creator</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.uniqueAuthors)}</div><div className="l">eindeutige Autoren</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.videosWithComments)}</div><div className="l">Videos mit Kommentaren</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.channelsWithComments)}</div><div className="l">Kanäle</div></div>
          <div className="stat-card"><div className="v">{fmtShort(t.totalLikes)}</div><div className="l">Likes gesamt</div></div>
          <div className="stat-card"><div className="v">{fmtShort(t.totalReplies)}</div><div className="l">Antworten gesamt (laut Zähler)</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.hearted)}</div><div className="l">vom Creator geherzt</div></div>
          <div className="stat-card"><div className="v">{fmtNum(t.fromCreator)}</div><div className="l">vom Creator selbst</div></div>
        </div>
      </Section>

      <Section id="likes" title="Like-Verteilung" count={`Gini ${s.likes.gini.toFixed(2)}`}>
        <Section title="Lorenz-Kurve der Likes" hint="Misst, wie ungleich die Likes über die Kommentare verteilt sind." open>
          <div className="cols-2">
            <div>
              <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
                <Axes
                  xLabel="Anteil Kommentare (sortiert von wenig zu viel Likes)"
                  yLabel="Anteil aller Likes"
                  xTicks={[
                    { at: xLin(0, 0, 1), label: "0" },
                    { at: xLin(0.5, 0, 1), label: "50%" },
                    { at: xLin(1, 0, 1), label: "100%" },
                  ]}
                  yTicks={[
                    { at: yLin(0, 0, 1), label: "0" },
                    { at: yLin(0.5, 0, 1), label: "50%" },
                    { at: yLin(1, 0, 1), label: "100%" },
                  ]}
                />
                {/* equality diagonal */}
                <line
                  x1={xLin(0, 0, 1)}
                  y1={yLin(0, 0, 1)}
                  x2={xLin(1, 0, 1)}
                  y2={yLin(1, 0, 1)}
                  stroke="var(--fg-mute)"
                  strokeDasharray="3 3"
                />
                <path d={lorenzPath} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
              </svg>
              <div className="note">
                Gestrichelt: perfekte Gleichverteilung. Je tiefer die orange Kurve abknickt, desto stärker dominieren wenige
                Kommentare die gesamten Likes.
              </div>
            </div>
            <div>
              <div className="kv">
                <div className="k">Gini-Koeffizient</div>
                <div className="v">{s.likes.gini.toFixed(3)}</div>
                <div className="k">ø Likes / Kommentar</div>
                <div className="v">{s.likes.mean.toFixed(2)}</div>
                <div className="k">Median</div>
                <div className="v">{Math.round(s.likes.median)}</div>
                <div className="k">P90 / P99</div>
                <div className="v">{fmtNum(Math.round(s.likes.p90))} / {fmtNum(Math.round(s.likes.p99))}</div>
                <div className="k">Maximum</div>
                <div className="v">{fmtNum(s.likes.max)}</div>
                <div className="k">Top 1 % der Kommentare</div>
                <div className="v">{pct(s.likes.pareto[0]?.shareOfTotal ?? 0)} aller Likes</div>
                <div className="k">Top 10 %</div>
                <div className="v">{pct(s.likes.pareto[2]?.shareOfTotal ?? 0)} aller Likes</div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Pareto-Aufteilung der Likes">
          <table>
            <thead>
              <tr>
                <th>Top-Anteil Kommentare</th>
                <th className="n">Kommentare</th>
                <th className="n">Anteil Likes</th>
                <th>Balken</th>
              </tr>
            </thead>
            <tbody>
              {s.likes.pareto.map((p) => (
                <tr key={p.topPct}>
                  <td>top {p.topPct.toFixed(0)}%</td>
                  <td className="n">{fmtNum(p.count)}</td>
                  <td className="n">{pct(p.shareOfTotal)}</td>
                  <td>
                    <div className="bar" style={{ width: 240 }}>
                      <div className="fill" style={{ width: `${(p.shareOfTotal * 100).toFixed(1)}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="note">
            Wenn die obersten 10 % deutlich über 50 % der Likes auf sich vereinen, gilt grob die „80/20-Regel".
          </div>
        </Section>

        <Section title="Like-Verteilung & Power-Law-Schwanz (log-log)" hint="Schwere Schwänze visualisieren.">
          <div className="cols-2">
            <div>
              <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
                <Axes
                  xLabel="Likes pro Kommentar (log-Bins)"
                  yLabel="Anzahl Kommentare"
                  xTicks={(() => {
                    const ticks = [];
                    for (let p = Math.ceil(likeHistLogLo); p <= Math.floor(likeHistLogHi); p++) {
                      ticks.push({ at: xLin(p, likeHistLogLo, likeHistLogHi), label: `10^${p}` });
                    }
                    return ticks;
                  })()}
                  yTicks={[
                    { at: yLin(0, 0, likeHistMax), label: "0" },
                    { at: yLin(likeHistMax / 2, 0, likeHistMax), label: fmtShort(Math.round(likeHistMax / 2)) },
                    { at: yLin(likeHistMax, 0, likeHistMax), label: fmtShort(likeHistMax) },
                  ]}
                />
                {s.likes.histogram.map((b, i) => {
                  const x = xLin(Math.log10(b.binStart), likeHistLogLo, likeHistLogHi);
                  const xN = xLin(Math.log10(b.binEnd), likeHistLogLo, likeHistLogHi);
                  const h = (b.count / likeHistMax) * PLOT.h;
                  return (
                    <rect key={i} x={x + 1} y={PLOT.y0 + PLOT.h - h} width={Math.max(0, xN - x - 1)} height={h} fill="var(--accent)" />
                  );
                })}
              </svg>
              <div className="note">
                Logarithmische Bins. Wenn die Balken nach rechts hin glatt fallen, folgt die Verteilung einem Potenzgesetz.
                Ein „Buckel" rechts deutet auf wenige Hit-Kommentare mit unverhältnismäßig vielen Likes.
              </div>
            </div>
            <div>
              <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
                <Axes
                  xLabel="log₁₀(Likes)"
                  yLabel="log₁₀(P[X ≥ x])"
                  xTicks={(() => {
                    const ticks = [];
                    for (let p = Math.ceil(ccdfXLo); p <= Math.floor(ccdfXHi); p++) {
                      ticks.push({ at: xLin(p, ccdfXLo, ccdfXHi), label: `${p}` });
                    }
                    return ticks;
                  })()}
                  yTicks={(() => {
                    const ticks = [];
                    for (let p = Math.ceil(ccdfYLo); p <= Math.floor(ccdfYHi); p++) {
                      ticks.push({ at: yLin(p, ccdfYLo, ccdfYHi), label: `${p}` });
                    }
                    return ticks;
                  })()}
                />
                {ccdfPts.map((p, i) => (
                  <circle key={i} cx={xLin(p.lx, ccdfXLo, ccdfXHi)} cy={yLin(p.ly, ccdfYLo, ccdfYHi)} r={1.8} fill="var(--accent)" />
                ))}
              </svg>
              <div className="note">
                Komplementäre Verteilungsfunktion: „Anteil Kommentare mit mindestens x Likes". Eine gerade Linie auf
                log-log-Skala = Pareto-Verteilung; je flacher die Steigung, desto schwerer der Schwanz (viele
                Mega-Likes).
              </div>
            </div>
          </div>
        </Section>
      </Section>

      <Section id="laenge" title="Kommentar-Länge" count={`Median ${Math.round(s.length.median)} Wörter`}>
        <div className="cols-2">
          <div>
            <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
              <Axes
                xLabel="Wortzahl pro Kommentar (log-Bins)"
                yLabel="Anzahl Kommentare"
                xTicks={(() => {
                  const lo = s.length.histogram[0] ? Math.log10(s.length.histogram[0].binStart) : 0;
                  const hi = s.length.histogram[s.length.histogram.length - 1] ? Math.log10(s.length.histogram[s.length.histogram.length - 1]!.binEnd) : 1;
                  const ticks = [];
                  for (let p = Math.ceil(lo); p <= Math.floor(hi); p++) {
                    const v = Math.pow(10, p);
                    ticks.push({ at: xLin(p, lo, hi), label: v < 10 ? String(v) : v < 1000 ? String(v) : fmtShort(v) });
                  }
                  return ticks;
                })()}
                yTicks={[
                  { at: yLin(0, 0, lenHistMax), label: "0" },
                  { at: yLin(lenHistMax / 2, 0, lenHistMax), label: fmtShort(Math.round(lenHistMax / 2)) },
                  { at: yLin(lenHistMax, 0, lenHistMax), label: fmtShort(lenHistMax) },
                ]}
              />
              {(() => {
                const lo = s.length.histogram[0] ? Math.log10(s.length.histogram[0].binStart) : 0;
                const hi = s.length.histogram[s.length.histogram.length - 1] ? Math.log10(s.length.histogram[s.length.histogram.length - 1]!.binEnd) : 1;
                return s.length.histogram.map((b, i) => {
                  const x = xLin(Math.log10(b.binStart), lo, hi);
                  const xN = xLin(Math.log10(b.binEnd), lo, hi);
                  const h = (b.count / lenHistMax) * PLOT.h;
                  return <rect key={i} x={x + 1} y={PLOT.y0 + PLOT.h - h} width={Math.max(0, xN - x - 1)} height={h} fill="var(--accent)" />;
                });
              })()}
            </svg>
            <div className="note">
              Wortzahl-Histogramm. Typische YouTube-Kommentare sind sehr kurz; ein dicker Schwanz nach rechts
              entspricht den langen „Aufsatz"-Antworten.
            </div>
          </div>
          <div>
            <div className="kv">
              <div className="k">ø Länge</div>
              <div className="v">{s.length.mean.toFixed(1)} Wörter</div>
              <div className="k">Median</div>
              <div className="v">{Math.round(s.length.median)} Wörter</div>
              <div className="k">P90 / P99</div>
              <div className="v">{Math.round(s.length.p90)} / {Math.round(s.length.p99)} Wörter</div>
              <div className="k">Max</div>
              <div className="v">{fmtNum(s.length.max)} Wörter</div>
              <div className="k">Spearman ρ (Länge ↔ Likes)</div>
              <div className="v">{s.length.spearmanWithLikes >= 0 ? "+" : ""}{s.length.spearmanWithLikes.toFixed(3)}</div>
            </div>
            <div className="note">
              ρ &gt; 0 = längere Kommentare bekommen tendenziell mehr Likes; ρ ≈ 0 = unabhängig; ρ &lt; 0 = kurze
              Einzeiler ziehen.
            </div>
          </div>
        </div>

        <Section title="Länge vs. Likes (Streudiagramm, log-log)">
          <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 480, display: "block" }}>
            <Axes
              xLabel="log₁₀(Wortzahl)"
              yLabel="log₁₀(Likes)"
              xTicks={(() => {
                const ticks = [];
                for (let p = Math.ceil(lvlXLo); p <= Math.floor(lvlXHi); p++) {
                  ticks.push({ at: xLin(p, lvlXLo, lvlXHi), label: `${p}` });
                }
                return ticks;
              })()}
              yTicks={(() => {
                const ticks = [];
                for (let p = Math.ceil(lvlYLo); p <= Math.floor(lvlYHi); p++) {
                  ticks.push({ at: yLin(p, lvlYLo, lvlYHi), label: `${p}` });
                }
                return ticks;
              })()}
            />
            {lvl.map((p, i) => (
              <circle
                key={i}
                cx={xLin(p.lx, lvlXLo, lvlXHi)}
                cy={yLin(p.ly, lvlYLo, lvlYHi)}
                r={1.2}
                fill="var(--accent)"
                fillOpacity={0.35}
              />
            ))}
          </svg>
          <div className="note">
            Jeder Punkt = ein Kommentar (Stichprobe ~{fmtNum(lvl.length)}). Eine sichtbare Wolke statt eines klaren
            Aufwärts-Trends bestätigt: Likes hängen schwach von der Kommentarlänge ab — Witz, Timing oder Position
            zählen deutlich mehr.
          </div>
        </Section>
      </Section>

      <Section id="autoren" title="Autoren-Beteiligung" count={`${fmtNum(s.authors.superfanCount)} Cross-Channel-Autoren`}>
        <Section title="Lorenz-Kurve: Kommentare pro Autor" hint="Wer trägt wie viel zur Diskussion bei?" open>
          <div className="cols-2">
            <div>
              <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
                <Axes
                  xLabel="Anteil Autoren (sortiert nach Kommentar-Anzahl)"
                  yLabel="Anteil aller Kommentare"
                  xTicks={[
                    { at: xLin(0, 0, 1), label: "0" },
                    { at: xLin(0.5, 0, 1), label: "50%" },
                    { at: xLin(1, 0, 1), label: "100%" },
                  ]}
                  yTicks={[
                    { at: yLin(0, 0, 1), label: "0" },
                    { at: yLin(0.5, 0, 1), label: "50%" },
                    { at: yLin(1, 0, 1), label: "100%" },
                  ]}
                />
                <line
                  x1={xLin(0, 0, 1)}
                  y1={yLin(0, 0, 1)}
                  x2={xLin(1, 0, 1)}
                  y2={yLin(1, 0, 1)}
                  stroke="var(--fg-mute)"
                  strokeDasharray="3 3"
                />
                <path d={authorLorenzPath} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
              </svg>
              <div className="note">
                Die meisten Zuschauer kommentieren genau einmal. Wo die Kurve flach beginnt, schweigt die Mehrheit;
                der steile Anstieg ganz rechts sind die wenigen Vielschreiber.
              </div>
            </div>
            <div>
              <div className="kv">
                <div className="k">Autoren gesamt</div>
                <div className="v">{fmtNum(s.authors.nAuthors)}</div>
                <div className="k">Gini</div>
                <div className="v">{s.authors.gini.toFixed(3)}</div>
                <div className="k">Top 1 % Autoren</div>
                <div className="v">{pct(s.authors.pareto[0]?.shareOfTotal ?? 0)} aller Kommentare</div>
                <div className="k">Top 10 % Autoren</div>
                <div className="v">{pct(s.authors.pareto[2]?.shareOfTotal ?? 0)} aller Kommentare</div>
                <div className="k">Cross-Channel (≥2 Kanäle)</div>
                <div className="v">{fmtNum(s.authors.superfanCount)}</div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Verteilung: Wie viele Kanäle kommentieren Autoren?">
          <CrossChannelTable rows={ccRows} />
          <div className="note">
            Die meisten Autoren kommentieren in genau einem Kanal. Wer in vielen kommentiert, ist ein Nischen-Knoten
            zwischen Communities — oft ein Spambot oder ein echter Vielnutzer.
          </div>
        </Section>

        <Section title="Top-Autoren (nach Kommentar-Anzahl)" count={s.authors.topAuthors.length}>
          <TopAuthorsTable rows={s.authors.topAuthors} />
        </Section>
      </Section>

      <Section id="kanaele" title="Pro Kanal" count={s.perChannel.length}>
        <PerChannelTable rows={s.perChannel} />
        <div className="note">
          „ø Likes/Kommentar" misst, wie sehr die Community jeden Kommentar belohnt. „♥ %" zeigt, wie aktiv der
          Creator selbst Kommentare wertschätzt. „Fragen %" gibt einen groben Indikator für eine ratsuchende vs.
          feiernde Community.
        </div>
      </Section>

      <Section id="sprache" title="Sprache der Community" count={`${fmtNum(s.topWords.length)} Wörter, ${fmtNum(s.topEmojis.length)} Emojis`}>
        <Section title="Top-Wörter im Kommentar-Korpus" open>
          <WordsTable rows={s.topWords} storageKey="cmt-words" label="Wort" />
        </Section>
        <Section title="Top-Bigramme">
          <BigramsTable rows={s.topBigrams} storageKey="cmt-bigrams" label="Bigramm" />
        </Section>
        <Section title="Top-Trigramme">
          <BigramsTable rows={s.topTrigrams} storageKey="cmt-trigrams" label="Trigramm" />
        </Section>
        <Section title={`Top-Emojis (${s.topEmojis.length})`}>
          <div className="phrase-list" style={{ maxWidth: 480 }}>
            {s.topEmojis.length === 0 ? (
              <p className="empty">keine</p>
            ) : (
              s.topEmojis.map((e) => {
                const max = s.topEmojis[0]?.total ?? 1;
                return (
                  <div className="row" key={e.emoji}>
                    <span className="ph" style={{ fontSize: 18 }}>{e.emoji}</span>
                    <span className="n">{fmtNum(e.total)}</span>
                    <div className="bar" style={{ width: 200 }}>
                      <div className="fill" style={{ width: `${(e.total / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Section>
        <Section title={`Top-@Erwähnungen (${s.topMentions.length})`}>
          <div className="phrase-list" style={{ maxWidth: 480 }}>
            {s.topMentions.length === 0 ? (
              <p className="empty">keine</p>
            ) : (
              s.topMentions.map((m) => {
                const max = s.topMentions[0]?.total ?? 1;
                return (
                  <div className="row" key={m.handle}>
                    <span className="ph">@{m.handle}</span>
                    <span className="n">{fmtNum(m.total)}</span>
                    <div className="bar" style={{ width: 200 }}>
                      <div className="fill" style={{ width: `${(m.total / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Section>
      </Section>

      <Section id="intent" title="Publikums-Absichten" count={fmtNum(intentsTotal)}>
        <svg viewBox={`0 0 ${PLOT_W + 100} ${PLOT_H + 40}`} style={{ width: "100%", maxWidth: 640, display: "block" }}>
          {s.intents.map((it, i) => {
            const rowH = 16;
            const y = M_T + i * rowH;
            const w = (it.count / intentMax) * (PLOT_W - 140);
            return (
              <g key={it.key}>
                <text x={130} y={y + 11} textAnchor="end" fontSize="11" fill="var(--fg-dim)">{it.label}</text>
                <rect x={134} y={y + 3} width={Math.max(0, w)} height={10} fill="var(--accent)" />
                <text x={134 + w + 4} y={y + 11} fontSize="10" fill="var(--fg-mute)" fontFamily="ui-monospace, monospace">{fmtNum(it.count)}</text>
              </g>
            );
          })}
        </svg>
        <div className="note">
          Aggregat aller Per-Video-Kommentar-Analysen: wie oft schreibt das Publikum konkrete Kaufabsicht, How-to-Fragen,
          Lob, Kritik etc. „Lob" + „Dank" misst die Stimmung; „Kaufabsicht" + „Produktfragen" zeigt Monetarisierungs-Potenzial.
        </div>
      </Section>

      <Section id="sentiment" title="Stimmungs-Verteilung" count={`Mittel ${s.sentiment.mean >= 0 ? "+" : ""}${s.sentiment.mean.toFixed(2)}`}>
        <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 480, display: "block" }}>
          <Axes
            xLabel="Mittlere Stimmung pro Video (neg ◄ → pos)"
            yLabel="Anzahl Videos"
            xTicks={[
              { at: xLin(sentLo, sentLo, sentHi), label: sentLo.toFixed(1) },
              { at: xLin(0, sentLo, sentHi), label: "0" },
              { at: xLin(sentHi, sentLo, sentHi), label: sentHi.toFixed(1) },
            ]}
            yTicks={[
              { at: yLin(0, 0, sentMax), label: "0" },
              { at: yLin(sentMax / 2, 0, sentMax), label: String(Math.round(sentMax / 2)) },
              { at: yLin(sentMax, 0, sentMax), label: String(sentMax) },
            ]}
          />
          {/* zero line */}
          <line
            x1={xLin(0, sentLo, sentHi)}
            y1={PLOT.y0}
            x2={xLin(0, sentLo, sentHi)}
            y2={PLOT.y0 + PLOT.h}
            stroke="var(--fg-mute)"
            strokeDasharray="2 4"
          />
          {s.sentiment.histogram.map((b, i) => {
            const x = xLin(b.binStart, sentLo, sentHi);
            const xN = xLin(b.binEnd, sentLo, sentHi);
            const h = (b.count / sentMax) * PLOT.h;
            const mid = (b.binStart + b.binEnd) / 2;
            const color = mid > 0.05 ? "var(--accent)" : mid < -0.05 ? "var(--bad)" : "var(--fg-mute)";
            return <rect key={i} x={x + 1} y={PLOT.y0 + PLOT.h - h} width={Math.max(0, xN - x - 1)} height={h} fill={color} />;
          })}
        </svg>
        <div className="note">
          Wertebereich: Summe positiver vs. negativer Token-Treffer pro Kommentar, je Video gemittelt. Die meisten
          Videos sitzen leicht positiv, weil YouTube-Kommentare insgesamt freundlicher sind als z.B. Twitter.
          P10 = {s.sentiment.p10.toFixed(2)}, P90 = {s.sentiment.p90.toFixed(2)}.
        </div>
      </Section>

      <Section title="Antwort-Verteilung" hint="Wie viele Antworten zieht ein Top-Level-Kommentar?">
        <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
          <Axes
            xLabel="Antworten pro Kommentar"
            yLabel="Anzahl Kommentare"
            xTicks={s.replyDistribution.map((r, i) => ({
              at: PLOT.x0 + ((i + 0.5) / s.replyDistribution.length) * PLOT.w,
              label: r.label,
            }))}
            yTicks={[
              { at: yLin(0, 0, replyMax), label: "0" },
              { at: yLin(replyMax / 2, 0, replyMax), label: fmtShort(Math.round(replyMax / 2)) },
              { at: yLin(replyMax, 0, replyMax), label: fmtShort(replyMax) },
            ]}
          />
          {s.replyDistribution.map((r, i) => {
            const w = PLOT.w / s.replyDistribution.length;
            const h = (r.count / replyMax) * PLOT.h;
            return (
              <rect key={r.label} x={PLOT.x0 + i * w + 2} y={PLOT.y0 + PLOT.h - h} width={w - 4} height={h} fill="var(--accent)" />
            );
          })}
        </svg>
        <div className="note">
          Nur Top-Level-Kommentare ({fmtNum(t.topLevel)}); Antworten selbst sind hier ausgeklammert. Die meisten
          Kommentare bleiben unbeantwortet. Mehr als 20 Antworten ist selten — meist auf einen besonders
          provozierenden Kommentar oder einen vom Creator selbst. Tatsächlich erfasst haben wir davon{" "}
          {fmtNum(t.fetchedReplies)} Antworten ({fmtNum(t.creatorReplies)} davon vom Creator).
        </div>
      </Section>

      <Section title="Engagement nach Autor-Typ" hint="Wie unterschiedlich werden Creator, verifizierte Accounts und reguläre Nutzer belohnt?">
        <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
          <Axes
            xLabel="Autor-Typ"
            yLabel="ø Likes pro Kommentar"
            xTicks={[
              { at: PLOT.x0 + (PLOT.w / 6) * 1, label: "Creator" },
              { at: PLOT.x0 + (PLOT.w / 6) * 3, label: "verifiziert" },
              { at: PLOT.x0 + (PLOT.w / 6) * 5, label: "regulär" },
            ]}
            yTicks={[
              { at: yLin(0, 0, engMax), label: "0" },
              { at: yLin(engMax / 2, 0, engMax), label: (engMax / 2).toFixed(1) },
              { at: yLin(engMax, 0, engMax), label: engMax.toFixed(1) },
            ]}
          />
          {[
            { label: "Creator", v: s.engagement.creator.meanLikes, n: s.engagement.creator.count },
            { label: "verifiziert", v: s.engagement.verified.meanLikes, n: s.engagement.verified.count },
            { label: "regulär", v: s.engagement.regular.meanLikes, n: s.engagement.regular.count },
          ].map((g, i) => {
            const x = PLOT.x0 + (PLOT.w / 6) * (2 * i + 1) - 18;
            const h = (g.v / engMax) * PLOT.h;
            return (
              <g key={g.label}>
                <rect x={x} y={PLOT.y0 + PLOT.h - h} width={36} height={h} fill="var(--accent)" />
                <text x={x + 18} y={PLOT.y0 + PLOT.h - h - 4} textAnchor="middle" fontSize="9" fill="var(--fg-dim)" fontFamily="ui-monospace, monospace">
                  {g.v.toFixed(1)}
                </text>
                <text x={x + 18} y={PLOT.y0 + PLOT.h - 4} textAnchor="middle" fontSize="9" fill="var(--bg)" fontFamily="ui-monospace, monospace">
                  n={fmtNum(g.n)}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="note">
          Creator-Kommentare bekommen typischerweise deutlich mehr Likes als reguläre — sowohl wegen Halo-Effekt als
          auch weil sie oft an die Spitze sortiert werden. Die n-Werte zeigen den Stichprobenumfang pro Gruppe.
        </div>
      </Section>

      <Section id="ranking" title="Sentiment-Ranking: positivste & negativste Kommentare" count={`${s.rankedSentiment.mostPositive.length} + ${s.rankedSentiment.mostNegative.length}`}>
        <p className="note">
          Jeder Kommentar wird mit einem deutschen Stimmungs-Lexikon getaggt — pro Treffer +1 (Positiv-Wort)
          oder −1 (Negativ-Wort). Das Score ist die Summe der Differenzen. Kurze Kommentare (&lt; 3 Wörter) sind
          ausgeschlossen, damit ein einzelnes „Geil!" oder „Mist!" das Ranking nicht dominiert.
        </p>

        <Section title="Top 25 positivste Kommentare" open>
          <RankedSentimentTable rows={s.rankedSentiment.mostPositive} mood="positive" storageKey="cmt-rank-pos" />
        </Section>

        <Section title="Top 25 negativste Kommentare">
          <RankedSentimentTable rows={s.rankedSentiment.mostNegative} mood="negative" storageKey="cmt-rank-neg" />
        </Section>

        <div className="cols-3" style={{ marginTop: 16 }}>
          <div className="stat-card">
            <div className="v" style={{ color: "var(--accent)" }}>{fmtNum(cs.positiveCount)}</div>
            <div className="l">positiv ({(cs.positivePct * 100).toFixed(1)}%)</div>
          </div>
          <div className="stat-card">
            <div className="v" style={{ color: "var(--fg-mute)" }}>{fmtNum(cs.neutralCount)}</div>
            <div className="l">neutral ({(cs.neutralPct * 100).toFixed(1)}%)</div>
          </div>
          <div className="stat-card">
            <div className="v" style={{ color: "var(--bad)" }}>{fmtNum(cs.negativeCount)}</div>
            <div className="l">negativ ({(cs.negativePct * 100).toFixed(1)}%)</div>
          </div>
        </div>
        <div style={{ display: "flex", height: 14, marginTop: 4 }}>
          <div style={{ width: `${cs.negativePct * 100}%`, background: "var(--bad)" }} title={`negativ ${(cs.negativePct * 100).toFixed(1)}%`} />
          <div style={{ width: `${cs.neutralPct * 100}%`, background: "var(--fg-mute)" }} title={`neutral ${(cs.neutralPct * 100).toFixed(1)}%`} />
          <div style={{ width: `${cs.positivePct * 100}%`, background: "var(--accent)" }} title={`positiv ${(cs.positivePct * 100).toFixed(1)}%`} />
        </div>
        <div className="note">
          Balken: Korpus-Anteile der drei Stimmungs-Klassen (negativ → neutral → positiv, von links nach rechts).
          Die ganz große Mehrheit ist neutral (kein Treffer im Lexikon), eine deutliche positive Schlagseite ist bei
          deutschsprachigen YouTube-Kommentaren typisch.
        </div>
      </Section>

      <Section id="moods" title="Mood-Beispiele" hint="Stichprobe je Stimmungs-Kategorie (gewichtet nach Likes)">
        <p className="note">
          Pro Kategorie 6 zufällige Kommentare aus den Top-80 nach Likes der jeweiligen Stimmung — gibt einen
          repräsentativen Eindruck statt einer Rosinenpickerei.
        </p>

        <Section title={`Positiv (Score ≥ +2) — ${s.moodExamples.positive.length} Beispiele`} open>
          <div className="cols-2">
            {s.moodExamples.positive.map((c) => <MoodCard key={c.id} c={c} tone="pos" />)}
          </div>
        </Section>

        <Section title={`Negativ (Score ≤ −2) — ${s.moodExamples.negative.length} Beispiele`}>
          <div className="cols-2">
            {s.moodExamples.negative.map((c) => <MoodCard key={c.id} c={c} tone="neg" />)}
          </div>
        </Section>

        <Section title={`Ambivalent (positiv ≥ 1 UND negativ ≥ 1) — ${s.moodExamples.mixed.length} Beispiele`} hint="Loben Funktion X, kritisieren Y im selben Kommentar.">
          <div className="cols-2">
            {s.moodExamples.mixed.map((c) => <MoodCard key={c.id} c={c} tone="mixed" />)}
          </div>
        </Section>

        <Section title={`Neutral mit hohem Engagement (≥ 10 Likes) — ${s.moodExamples.neutral.length} Beispiele`} hint="Top-Kommentare ohne klaren Stimmungs-Treffer — meist sachliche Tipps oder Fragen.">
          <div className="cols-2">
            {s.moodExamples.neutral.map((c) => <MoodCard key={c.id} c={c} tone="neutral" />)}
          </div>
        </Section>
      </Section>

      <Section id="zeit" title="Veröffentlichungs-Zeit" count={`${fmtNum(s.timing.parsedN)}/${fmtNum(s.timing.totalN)} datierbar`}>
        <p className="note">
          YouTube liefert nur grobe relative Zeitangaben („vor 5 Minuten", „vor 2 Tagen", „vor 3 Jahren"). Je gröber die Einheit,
          desto weniger sagt der rekonstruierte Zeitpunkt über das echte Posting-Datum aus — z.&nbsp;B. wirft „vor 2 Tagen"
          den Stundenanteil komplett weg und übernimmt damit unwillkürlich die Stunde, in der unser Worker den Kommentar
          erfasst hat. Jede Auswertung unten wird deshalb nur mit den Kommentaren befüllt, deren Auflösung sie hergibt:
          <br />
          <span className="dim">
            Tageszeit &amp; Heatmap: {fmtNum(s.timing.hourResolutionN)} Kommentare (≤ Stunden-Auflösung) ·{" "}
            Wochentag: {fmtNum(s.timing.dayResolutionN)} (≤ Tag) ·{" "}
            Timeline: {fmtNum(s.timing.monthResolutionN)} (≤ Monat).{" "}
            Verteilung: {(["second","minute","hour","day","week","month","year"] as const).map((g) => {
              const n = s.timing.granularityCounts[g];
              return n > 0 ? `${g}=${fmtNum(n)}` : null;
            }).filter(Boolean).join(" · ")}.{" "}
            Zeitzone: Europa/Berlin (fester +1&nbsp;h-Offset, ignoriert Sommerzeit).
          </span>
        </p>

        <Section title="Monatliche Aktivität (Timeline)" count={`${fmtNum(s.timing.monthResolutionN)} Kommentare`} open>
          <svg viewBox={`0 0 ${PLOT_W + 60} ${PLOT_H}`} style={{ width: "100%", maxWidth: 720, display: "block" }}>
            <Axes
              xLabel="Monat (Veröffentlichung)"
              yLabel="Anzahl Kommentare"
              xTicks={(() => {
                const months = s.timing.monthly;
                if (months.length === 0) return [];
                const n = months.length;
                const stride = Math.max(1, Math.floor(n / 8));
                const ticks = [];
                for (let i = 0; i < n; i += stride) {
                  const m = months[i]!;
                  ticks.push({ at: PLOT.x0 + (i / Math.max(n - 1, 1)) * PLOT.w, label: m.month });
                }
                return ticks;
              })()}
              yTicks={[
                { at: yLin(0, 0, monthlyMax), label: "0" },
                { at: yLin(monthlyMax / 2, 0, monthlyMax), label: fmtShort(Math.round(monthlyMax / 2)) },
                { at: yLin(monthlyMax, 0, monthlyMax), label: fmtShort(monthlyMax) },
              ]}
            />
            {s.timing.monthly.map((m, i) => {
              const n = s.timing.monthly.length;
              const w = PLOT.w / Math.max(n, 1);
              const x = PLOT.x0 + i * w;
              const h = (m.count / monthlyMax) * PLOT.h;
              return (
                <rect key={m.month} x={x + 0.5} y={PLOT.y0 + PLOT.h - h} width={Math.max(0, w - 1)} height={h} fill="var(--accent)">
                  <title>{m.month}: {fmtNum(m.count)}</title>
                </rect>
              );
            })}
          </svg>
          <div className="note">
            Jeder Balken = ein Kalendermonat, in dem die jeweils enthaltenen Kommentare ursprünglich abgegeben wurden.
            Spitzen markieren virale Phasen einzelner Videos; das Auslaufen nach rechts zeigt, dass wir gerade erst
            kommentierte Videos seltener vollständig erfassen.
          </div>
        </Section>

        <div className="cols-2" style={{ marginTop: 12 }}>
          <Section title="Tageszeit (Stunde, Europa/Berlin)" count={`${fmtNum(s.timing.hourResolutionN)} Kommentare`} open>
            <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
              <Axes
                xLabel="Uhrzeit (0 – 23)"
                yLabel="Anzahl Kommentare"
                xTicks={[0, 6, 12, 18, 23].map((h) => ({
                  at: PLOT.x0 + ((h + 0.5) / 24) * PLOT.w,
                  label: String(h).padStart(2, "0"),
                }))}
                yTicks={[
                  { at: yLin(0, 0, hourMax), label: "0" },
                  { at: yLin(hourMax / 2, 0, hourMax), label: fmtShort(Math.round(hourMax / 2)) },
                  { at: yLin(hourMax, 0, hourMax), label: fmtShort(hourMax) },
                ]}
              />
              {s.timing.hourOfDay.map((h, i) => {
                const w = PLOT.w / 24;
                const x = PLOT.x0 + i * w;
                const bh = (h.count / hourMax) * PLOT.h;
                return (
                  <rect key={i} x={x + 0.5} y={PLOT.y0 + PLOT.h - bh} width={Math.max(0, w - 1)} height={bh} fill="var(--accent)">
                    <title>{String(h.hour).padStart(2, "0")}:00 — {fmtNum(h.count)}</title>
                  </rect>
                );
              })}
            </svg>
            <div className="note">
              Welche Stunden sind Kommentar-Hochbetrieb? Klassischer abendlicher Peak zwischen 19 und 23 Uhr; flache
              Nachtstunden.
            </div>
          </Section>
          <Section title="Wochentag" count={`${fmtNum(s.timing.dayResolutionN)} Kommentare`} open>
            <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ width: "100%", maxWidth: 420, display: "block" }}>
              <Axes
                xLabel="Wochentag"
                yLabel="Anzahl Kommentare"
                xTicks={DOW_DE.map((d, i) => ({ at: PLOT.x0 + ((i + 0.5) / 7) * PLOT.w, label: d }))}
                yTicks={[
                  { at: yLin(0, 0, dowMax), label: "0" },
                  { at: yLin(dowMax / 2, 0, dowMax), label: fmtShort(Math.round(dowMax / 2)) },
                  { at: yLin(dowMax, 0, dowMax), label: fmtShort(dowMax) },
                ]}
              />
              {s.timing.dayOfWeek.map((d, i) => {
                const w = PLOT.w / 7;
                const x = PLOT.x0 + i * w;
                const bh = (d.count / dowMax) * PLOT.h;
                return (
                  <rect key={i} x={x + 2} y={PLOT.y0 + PLOT.h - bh} width={w - 4} height={bh} fill="var(--accent)">
                    <title>{DOW_DE[i]} — {fmtNum(d.count)}</title>
                  </rect>
                );
              })}
            </svg>
            <div className="note">
              Wochenende vs. Werktag — viele Communities kommentieren stärker am Sonntag und Mittwoch (nach
              klassischen Video-Veröffentlichungs-Tagen).
            </div>
          </Section>
        </div>

        <Section title="Heatmap: Wochentag × Tageszeit (wann wird kommentiert?)" count={`${fmtNum(s.timing.hourResolutionN)} Kommentare`}>
          <svg viewBox="0 0 480 220" style={{ width: "100%", maxWidth: 720, display: "block" }}>
            {(() => {
              const cellW = 16;
              const cellH = 22;
              const left = 36;
              const top = 22;
              const nodes: React.ReactNode[] = [];
              for (let h = 0; h < 24; h++) {
                if (h % 3 === 0) {
                  nodes.push(
                    <text key={`h-${h}`} x={left + h * cellW + cellW / 2} y={top - 6} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">
                      {String(h).padStart(2, "0")}
                    </text>,
                  );
                }
              }
              for (let d = 0; d < 7; d++) {
                const y = top + d * cellH;
                nodes.push(
                  <text key={`d-${d}`} x={left - 6} y={y + cellH / 2 + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">
                    {DOW_DE[d]}
                  </text>,
                );
              }
              for (const c of s.timing.dowHourGrid) {
                const x = left + c.hour * cellW;
                const y = top + c.dow * cellH;
                const intensity = c.count / heatMax;
                nodes.push(
                  <rect
                    key={`g-${c.dow}-${c.hour}`}
                    x={x}
                    y={y}
                    width={cellW - 1}
                    height={cellH - 1}
                    fill={`rgba(207, 184, 140, ${(intensity * 0.95 + (c.count > 0 ? 0.05 : 0)).toFixed(3)})`}
                    stroke="var(--line)"
                  >
                    <title>{DOW_DE[c.dow]} {String(c.hour).padStart(2, "0")}:00 — {fmtNum(c.count)} Kommentare</title>
                  </rect>,
                );
              }
              // axis labels
              nodes.push(
                <text key="x-label" x={left + 12 * cellW} y={top + 7 * cellH + 26} fontSize="10" fill="var(--fg-dim)" textAnchor="middle">
                  Uhrzeit (Europa/Berlin)
                </text>,
              );
              return nodes;
            })()}
          </svg>
          <div className="note">
            Dunklere Zellen = mehr Kommentare in dieser Wochentag/Stunden-Kombination. Klassische YouTube-Pattern:
            Abend-Peak Mo-Fr ab 19 Uhr, Sonntagnachmittag-Welle und ein deutlicher Werktags-Mittagsbuckel um 12-13 Uhr.
          </div>
        </Section>
      </Section>

      <Section id="top" title="Top-Kommentare im gesamten Korpus" count={s.topLikedComments.length}>
        <TopLikedCommentsTable rows={s.topLikedComments} />
      </Section>
    </>
  );
}
