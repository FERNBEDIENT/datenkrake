import Link from "next/link";
import { fmtNum, fmtShort } from "@/lib/fmt";
import { channelColor } from "@/components/PublishingPerChannel";
import type { HalfLifeCurve, HalfLifeOk, HalfLifeVideo } from "@/lib/api";

// Highlight colours for the "all videos" graph: warm = burns out fast,
// green = evergreen / carried for weeks. Everything else stays a faint backdrop.
const STROHFEUER = "#d98a5b";
const DAUERBRENNER = "#6fae8e";

// "Halbwertszeit" panel: per-channel view-decay fingerprints derived from the
// 5-minute view-counter snapshots. Pure server-rendered SVG like the rest of
// the kiosk charts.

// Half-life durations as a human-readable German string.
function fmtHl(h: number): string {
  if (h < 1) return `${Math.round(h * 60)} Min.`;
  if (h < 48) return `${h.toLocaleString("de-DE", { maximumFractionDigits: 1 })} Std.`;
  return `${(h / 24).toLocaleString("de-DE", { maximumFractionDigits: 1 })} Tage`;
}

const pct = (f: number) => `${Math.round(f * 100)}%`;

/** One graph for every tracked video: its share of the 28-day views (y) over age
 *  (x, log scale) through the first two weeks. Every video is a faint line; the
 *  Strohfeuer (fastest half-life) and Dauerbrenner (slowest) bundles are lifted
 *  out in colour. Where a line crosses the dashed 50% mark sits its half-life —
 *  so the orange lines cross near the left edge, the green ones far to the right. */
function AllVideosChart({
  curves,
  checkpointsH,
}: {
  curves: HalfLifeCurve[];
  checkpointsH: number[];
}) {
  const W = 760;
  const H = 360;
  const left = 40;
  const right = 14;
  const top = 12;
  const bottom = 28;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const lastH = checkpointsH[checkpointsH.length - 1] ?? 336;
  const xMaxLog = Math.log10(Math.max(2, lastH));
  const xOf = (h: number) => left + (Math.log10(Math.max(1, h)) / xMaxLog) * plotW;
  const yOf = (f: number) => top + (1 - Math.min(1, f)) * plotH;

  const xTicks: Array<{ h: number; label: string }> = [
    { h: 1, label: "1 Std." },
    { h: 3, label: "3" },
    { h: 6, label: "6" },
    { h: 12, label: "12" },
    { h: 24, label: "1 Tag" },
    { h: 48, label: "2" },
    { h: 96, label: "4" },
    { h: 168, label: "7" },
    { h: 240, label: "10" },
    { h: 336, label: "14 Tage" },
  ];

  const pointsOf = (c: HalfLifeCurve) =>
    c.curve
      .map((v, k) => ({ h: checkpointsH[k], v }))
      .filter((p): p is { h: number; v: number } => p.h != null && p.v != null)
      .map((p) => `${xOf(p.h).toFixed(1)},${yOf(p.v).toFixed(1)}`)
      .join(" ");

  const background = curves.filter((c) => c.kind == null);
  const slow = curves.filter((c) => c.kind === "slow");
  const fast = curves.filter((c) => c.kind === "fast");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 980, height: "auto", display: "block" }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line
            x1={left}
            y1={yOf(f)}
            x2={W - right}
            y2={yOf(f)}
            stroke={f === 0.5 ? "var(--accent)" : "var(--line)"}
            strokeWidth={f === 0.5 ? 1 : 0.5}
            strokeDasharray={f === 0.5 ? "5 4" : undefined}
            strokeOpacity={f === 0.5 ? 0.8 : 1}
          />
          <text x={left - 6} y={yOf(f) + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">
            {Math.round(f * 100)}%
          </text>
        </g>
      ))}
      <text x={W - right} y={yOf(0.5) - 5} fontSize="9" fill="var(--accent)" textAnchor="end">
        50 % — Halbwertszeit
      </text>
      {xTicks.map((t) => (
        <g key={t.h}>
          <line x1={xOf(t.h)} y1={top} x2={xOf(t.h)} y2={H - bottom} stroke="var(--line)" strokeWidth={0.5} />
          <text x={xOf(t.h)} y={H - bottom + 14} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">
            {t.label}
          </text>
        </g>
      ))}
      {/* faint backdrop: every other tracked video */}
      {background.map((c) => {
        const pts = pointsOf(c);
        return pts ? (
          <polyline key={c.videoId} points={pts} fill="none" stroke="var(--fg-dim)" strokeWidth={0.7} strokeOpacity={0.1} strokeLinejoin="round" />
        ) : null;
      })}
      {/* Dauerbrenner — drawn under the Strohfeuer so the steep lines stay readable */}
      {slow.map((c) => {
        const pts = pointsOf(c);
        return pts ? (
          <polyline key={c.videoId} points={pts} fill="none" stroke={DAUERBRENNER} strokeWidth={1.8} strokeOpacity={0.9} strokeLinejoin="round">
            <title>{`${c.title ?? c.videoId} · ${c.channelTitle ?? "—"} · Halbwertszeit ${fmtHl(c.halfLifeH)}`}</title>
          </polyline>
        ) : null;
      })}
      {fast.map((c) => {
        const pts = pointsOf(c);
        return pts ? (
          <polyline key={c.videoId} points={pts} fill="none" stroke={STROHFEUER} strokeWidth={1.8} strokeOpacity={0.9} strokeLinejoin="round">
            <title>{`${c.title ?? c.videoId} · ${c.channelTitle ?? "—"} · Halbwertszeit ${fmtHl(c.halfLifeH)}`}</title>
          </polyline>
        ) : null;
      })}
    </svg>
  );
}

function AllVideosLegend({ background }: { background: number }) {
  const items: Array<{ color: string; label: string }> = [
    { color: STROHFEUER, label: "Strohfeuer — am schnellsten verglüht" },
    { color: DAUERBRENNER, label: "Dauerbrenner — am längsten getragen" },
    { color: "var(--fg-dim)", label: `übrige Videos (${fmtNum(background)})` },
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", marginTop: 12 }}>
      {items.map((s, i) => (
        <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13 }}>
          <span style={{ width: 14, height: 3, background: s.color, display: "inline-block", borderRadius: 2, opacity: i === 2 ? 0.4 : 1 }} />
          <span>{s.label}</span>
        </span>
      ))}
    </div>
  );
}

type Series = { label: string; color: string; halfLifeH: number };

/** Normalised decay curves, one line per channel: share of the 28-day views (y)
 *  over video age (x, log scale so the launch hours stay readable). */
function DecayChart({
  channels,
  checkpointsH,
}: {
  channels: HalfLifeOk["channels"];
  checkpointsH: number[];
}) {
  const W = 760;
  const H = 340;
  const left = 40;
  const right = 14;
  const top = 12;
  const bottom = 28;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const xMaxLog = Math.log10(Math.max(2, checkpointsH[checkpointsH.length - 1] ?? 672));
  const xOf = (h: number) => left + (Math.log10(Math.max(1, h)) / xMaxLog) * plotW;
  const yOf = (f: number) => top + (1 - Math.min(1, f)) * plotH;

  const xTicks: Array<{ h: number; label: string }> = [
    { h: 1, label: "1 Std." },
    { h: 3, label: "3" },
    { h: 6, label: "6" },
    { h: 12, label: "12" },
    { h: 24, label: "1 Tag" },
    { h: 48, label: "2" },
    { h: 96, label: "4" },
    { h: 168, label: "7" },
    { h: 336, label: "14" },
    { h: 672, label: "28 Tage" },
  ];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 980, height: "auto", display: "block" }}>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line
            x1={left}
            y1={yOf(f)}
            x2={W - right}
            y2={yOf(f)}
            stroke={f === 0.5 ? "var(--accent)" : "var(--line)"}
            strokeWidth={f === 0.5 ? 1 : 0.5}
            strokeDasharray={f === 0.5 ? "5 4" : undefined}
            strokeOpacity={f === 0.5 ? 0.8 : 1}
          />
          <text x={left - 6} y={yOf(f) + 3} fontSize="9" fill="var(--fg-dim)" textAnchor="end">
            {Math.round(f * 100)}%
          </text>
        </g>
      ))}
      <text x={W - right} y={yOf(0.5) - 5} fontSize="9" fill="var(--accent)" textAnchor="end">
        50 % — Halbwertszeit
      </text>
      {xTicks.map((t) => (
        <g key={t.h}>
          <line x1={xOf(t.h)} y1={top} x2={xOf(t.h)} y2={H - bottom} stroke="var(--line)" strokeWidth={0.5} />
          <text x={xOf(t.h)} y={H - bottom + 14} fontSize="9" fill="var(--fg-dim)" textAnchor="middle">
            {t.label}
          </text>
        </g>
      ))}
      {channels.map((c, i) => {
        const pts = checkpointsH
          .map((h, k) => ({ h, v: c.curve[k] }))
          .filter((p): p is { h: number; v: number } => p.v != null)
          .map((p) => `${xOf(p.h).toFixed(1)},${yOf(p.v).toFixed(1)}`)
          .join(" ");
        if (!pts) return null;
        return (
          <polyline
            key={c.channelId}
            points={pts}
            fill="none"
            stroke={channelColor(i, channels.length)}
            strokeWidth={1.5}
            strokeOpacity={0.85}
            strokeLinejoin="round"
          >
            <title>{`${c.title ?? c.channelId} · Halbwertszeit ${fmtHl(c.medianHalfLifeH)} · ${c.n} Videos`}</title>
          </polyline>
        );
      })}
    </svg>
  );
}

function ChartLegend({ series }: { series: Series[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", marginTop: 12 }}>
      {series.map((s, i) => (
        <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13 }}>
          <span style={{ width: 14, height: 3, background: s.color, display: "inline-block", borderRadius: 2 }} />
          <span>{s.label}</span>
          <span style={{ color: "var(--fg-dim)" }}>{fmtHl(s.halfLifeH)}</span>
        </span>
      ))}
    </div>
  );
}

function VideoList({ videos }: { videos: HalfLifeVideo[] }) {
  if (videos.length === 0) return <p className="k-empty">noch keine Daten</p>;
  return (
    <div className="k-titlelist">
      {videos.map((v) => (
        <Link className="k-titlerow" key={v.videoId} href={`/kiosk/v/${v.videoId}`}>
          <span className="k-titlerow-t">{v.title ?? v.videoId}</span>
          <span className="k-titlerow-m">
            {v.channelTitle ?? "—"} · {fmtHl(v.halfLifeH)} · {fmtShort(v.refViews)} Aufrufe
          </span>
        </Link>
      ))}
    </div>
  );
}

export function HalfLifePanel({ data }: { data: HalfLifeOk }) {
  const channels = data.channels;
  const maxHl = Math.max(1, ...channels.map((c) => c.medianHalfLifeH));
  const fastestChannel = channels[0] ?? null;
  const legend: Series[] = channels.map((c, i) => ({
    label: c.title ?? c.channelId,
    color: channelColor(i, channels.length),
    halfLifeH: c.medianHalfLifeH,
  }));

  return (
    <>
      <div className="k-hero">
        <h1>Die Halbwertszeit eines Videos</h1>
        <p>
          Wie schnell verglüht ein Video? Aus den 5-Minuten-Messungen der Aufrufzähler lässt sich für jedes
          von Geburt an verfolgte Video die komplette Startkurve rekonstruieren. Die Halbwertszeit ist der
          Moment, in dem die Hälfte aller Aufrufe der ersten {data.params.refDays} Tage erreicht ist — jeder
          Kanal hat dabei seine eigene, erstaunlich stabile Signatur.
        </p>
      </div>

      <div className="k-tiles">
        <div className="k-tile">
          <div className="v">{fmtHl(data.overall.medianHalfLifeH)}</div>
          <div className="l">Halbwertszeit (Median)</div>
        </div>
        <div className="k-tile">
          <div className="v">{fmtNum(data.n)}</div>
          <div className="l">Videos ab Geburt verfolgt</div>
        </div>
        <div className="k-tile">
          <div className="v">{pct(data.overall.medianDay1Share)}</div>
          <div className="l">der Aufrufe am ersten Tag</div>
        </div>
        <div className="k-tile">
          <div className="v">{pct(data.overall.medianWeek1Share)}</div>
          <div className="l">nach einer Woche</div>
        </div>
        {fastestChannel && (
          <div className="k-tile">
            <div className="v">{fmtHl(fastestChannel.medianHalfLifeH)}</div>
            <div className="l">schnellster Kanal: {fastestChannel.title ?? fastestChannel.channelId}</div>
          </div>
        )}
      </div>

      {data.curves.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Alle Videos in den ersten zwei Wochen</span></div>
          <p className="k-card-note">
            Jede Linie ist ein einzelnes Video: Anteil seiner {data.params.refDays}-Tage-Aufrufe (y) über das
            Alter (x, logarithmisch), normalisiert — so liegen winzige und riesige Videos in derselben Kurve.
            Wo eine Linie die gestrichelte 50%-Marke kreuzt, ist ihre Halbwertszeit erreicht. Orange = die
            steilsten <strong>Strohfeuer</strong> (kreuzen schon nach Stunden), grün = die flachsten{" "}
            <strong>Dauerbrenner</strong>, die nach zwei Wochen noch klettern.
          </p>
          <AllVideosChart curves={data.curves} checkpointsH={data.curveCheckpointsH} />
          <AllVideosLegend background={data.curves.filter((c) => c.kind == null).length} />
        </section>
      )}

      {channels.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Der Fingerabdruck jedes Kanals</span></div>
          <p className="k-card-note">
            Jede Linie ist die typische (Median-)Kurve eines Kanals: Anteil der {data.params.refDays}-Tage-Aufrufe
            über das Videoalter, Zeitachse logarithmisch. Wo eine Linie die gestrichelte 50%-Marke kreuzt, liegt
            die Halbwertszeit. Steile Kurven = Strohfeuer, flache = Dauerbrenner, die noch Wochen später gefunden
            werden.
          </p>
          <DecayChart channels={channels} checkpointsH={data.checkpointsH} />
          <ChartLegend series={legend} />
        </section>
      )}

      {channels.length > 0 && (
        <section className="k-card">
          <div className="k-card-h"><span>Median-Halbwertszeit je Kanal</span></div>
          <div className="k-bars">
            {channels.map((c) => (
              <Link key={c.channelId} href={`/kiosk/c/${c.channelId}`} className="k-bar-row">
                <span className="k-bar-label">{c.title ?? c.channelId}</span>
                <span className="k-bar-track">
                  <span className="k-bar-fill" style={{ width: `${(c.medianHalfLifeH / maxHl) * 100}%` }} />
                </span>
                <span className="k-bar-val">{fmtHl(c.medianHalfLifeH)} · {c.n} Videos</span>
              </Link>
            ))}
          </div>
          <p className="k-card-note" style={{ marginTop: 12, marginBottom: 0 }}>
            Kurze Balken = die Aufrufe kommen sofort, das Video lebt vom Abo-Feed. Lange Balken = die Suche
            und der Algorithmus tragen das Video noch wochenlang.
          </p>
        </section>
      )}

      <div className="k-grid-2">
        <section className="k-card">
          <div className="k-card-h"><span>Strohfeuer — am schnellsten verglüht</span></div>
          <p className="k-card-note">Videos, die die Hälfte ihrer Aufrufe am schnellsten eingesammelt haben.</p>
          <VideoList videos={data.fastest} />
        </section>
        <section className="k-card">
          <div className="k-card-h"><span>Dauerbrenner — am längsten getragen</span></div>
          <p className="k-card-note">Videos, deren Aufrufe am gleichmäßigsten über Wochen eintrudelten.</p>
          <VideoList videos={data.slowest} />
        </section>
      </div>

      <section className="k-card">
        <div className="k-card-h"><span>Methodik</span></div>
        <p className="k-card-note" style={{ marginBottom: 0 }}>
          Berücksichtigt sind {fmtNum(data.n)} reguläre Videos (keine Shorts, keine Livestreams), deren erste
          Messung höchstens {data.params.maxFirstSnapshotHours} Stunden nach Veröffentlichung lag und die
          mindestens {data.params.minTrackDays} Tage verfolgt wurden. Referenz sind die Aufrufe nach{" "}
          {data.params.refDays} Tagen (bzw. der letzten Messung davor); Kanäle brauchen mindestens{" "}
          {data.params.minChannelVideos} solcher Videos für eine eigene Kurve. Zählerkorrekturen nach unten
          werden geglättet.
        </p>
      </section>
    </>
  );
}

export function HalfLifeEmpty() {
  return (
    <section className="k-card">
      <div className="k-card-h"><span>Halbwertszeit</span></div>
      <p className="k-empty">
        Noch nicht genug Daten — es braucht Videos, die von der Veröffentlichung an mindestens zwei Wochen
        lang eng getaktet gemessen wurden. Die Ansicht füllt sich, je länger der Tracker läuft.
      </p>
    </section>
  );
}
