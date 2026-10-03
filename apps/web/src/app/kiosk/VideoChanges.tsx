import Link from "next/link";
import type { VideoChange, VideoChangesResp } from "@/lib/api";
import { fmtNum, fmtDec } from "@/lib/fmt";

// Renders the "nachträglich geändert" block (videos whose title/thumbnail was
// swapped after publishing). Extracted from the old /kiosk/aenderungen route so it
// can fold into the Overview "Videos" tab. The caller fetches api.videoChanges()
// and passes the response; this component is presentation only.

// storage_path → browser URL under /thumbs/ (nginx serves that prefix). Mirrors the
// thumbHref helper on the video page: paths are stored Windows- or POSIX-style.
function thumbHref(storagePath: string): string {
  const norm = storagePath.replace(/\\/g, "/");
  const idx = norm.lastIndexOf("/thumbs/");
  if (idx >= 0) return norm.slice(idx);
  return `/thumbs/${norm.split("/").slice(-2).join("/")}`;
}

function fmtDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString("de-DE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Berlin",
  });
}

function fmtAge(days: number): string {
  if (days < 1) return `${Math.round(days * 24)} Std.`;
  return `${Math.round(days)} ${Math.round(days) === 1 ? "Tag" : "Tagen"}`;
}

// Warm-tier videos crawl at <10 views/h; show a decimal there so the before/after
// comparison doesn't round to the same number.
function fmtVph(v: number): string {
  return v < 10 ? v.toFixed(1).replace(".", ",") : fmtNum(Math.round(v));
}

// View counts on the chart need enough precision that the start and end labels
// visibly differ — 37.42K, not 37K.
function fmtViews(v: number): string {
  if (v < 1000) return String(v);
  if (v < 1_000_000) return fmtDec(v / 1000, 2) + " Tsd.";
  return fmtDec(v / 1_000_000, 2) + " Mio.";
}

const KIND_LABEL: Record<VideoChange["kind"], string> = {
  title: "Titel geändert",
  thumbnail: "Thumbnail getauscht",
  both: "Titel + Thumbnail",
};

// What to write at the marker line in the view-count chart.
function changeLabel(ch: VideoChange): string {
  if (ch.kind === "thumbnail") return "Thumbnail getauscht";
  if (ch.oldTitle && ch.newTitle) {
    const suffix = ch.kind === "both" ? " (+ neues Thumbnail)" : "";
    return `„${ch.oldTitle}“ → „${ch.newTitle}“${suffix}`;
  }
  return KIND_LABEL[ch.kind];
}

// Inline view-count chart around the change: one polyline plus a dashed marker at
// the last sample where the old title/thumbnail was definitely still live — the
// edit happened between that sample and the next discovery — labelled with what
// changed there.
function Spark({ change }: { change: VideoChange }) {
  const spark = change.spark;
  if (!spark || spark.length < 2) return null;
  const W = 600;
  const H = 64;
  const PAD = 2;
  const min = Math.min(...spark.map((p) => p.views));
  const max = Math.max(...spark.map((p) => p.views));
  const range = max - min || 1;
  const x = (i: number) => PAD + (i / (spark.length - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - min) / range) * (H - 2 * PAD);
  const points = spark.map((p, i) => `${x(i).toFixed(1)},${y(p.views).toFixed(1)}`).join(" ");
  const endX = change.sparkEndIdx != null ? x(change.sparkEndIdx) : null;
  const label = endX != null ? changeLabel(change) : null;
  // The tag centres on the marker but stays clear of the card edges.
  const labelLeft =
    change.sparkEndIdx != null
      ? Math.min(80, Math.max(20, (change.sparkEndIdx / (spark.length - 1)) * 100))
      : 0;
  return (
    <div className={`k-abtest-spark ${label ? "has-tag" : ""}`}>
      {label && <div className="k-abtest-spark-tag" style={{ left: `${labelLeft}%` }}>{label}</div>}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {endX != null && (
          <line
            x1={endX}
            y1={0}
            x2={endX}
            y2={H}
            stroke="var(--secondary-text-color)"
            strokeWidth={1}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <polyline
          points={points}
          fill="none"
          stroke="var(--primary-color)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="k-abtest-spark-l">
        <span>{fmtViews(spark[0]!.views)} Aufrufe</span>
        <span>{fmtViews(spark[spark.length - 1]!.views)} Aufrufe</span>
      </div>
    </div>
  );
}

function ChangeCard({ change }: { change: VideoChange }) {
  const vel = change.velocity;
  const showTitles = change.kind !== "thumbnail" && change.oldTitle && change.newTitle;
  const showThumbs = change.kind !== "title" && change.oldThumb && change.newThumb;
  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>
          {change.channelTitle ?? "Unbekannter Kanal"}
          {change.videoTitle ? ` · ${change.videoTitle}` : ""}
        </span>
        <span className="k-card-note" style={{ margin: 0 }}>
          <Link href={`/kiosk/v/${change.videoId}`}>zum Video →</Link>
        </span>
      </div>
      <p className="k-card-note">
        <span className="k-chip">{KIND_LABEL[change.kind]}</span> {fmtDate(change.changedAt)}
        {change.videoAgeDaysAtChange != null
          ? ` · Video war zu dem Zeitpunkt ${fmtAge(change.videoAgeDaysAtChange)} alt`
          : ""}
      </p>
      {showTitles && (
        <div className="k-vchange-titles">
          <div className="k-vchange-row">
            <span className="k-vchange-l">Vorher</span>
            <span className="k-vchange-old">{change.oldTitle}</span>
          </div>
          <div className="k-vchange-row">
            <span className="k-vchange-l">Nachher</span>
            <span>{change.newTitle}</span>
          </div>
        </div>
      )}
      {showThumbs && (
        <div className="k-variants" style={{ marginTop: showTitles ? 14 : 0 }}>
          <div className="k-variant">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbHref(change.oldThumb!)} alt="" />
            <div className="k-variant-meta">Vorher</div>
          </div>
          <div className="k-variant">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbHref(change.newThumb!)} alt="" />
            <div className="k-variant-meta">Nachher</div>
          </div>
        </div>
      )}
      {vel && (
        <p className="k-card-note" style={{ margin: "14px 0 0" }}>
          Hat es was gebracht? {fmtVph(vel.beforeVph)} Aufrufe/h vor der Änderung →{" "}
          {fmtVph(vel.afterVph)} Aufrufe/h danach ({vel.changePct >= 0 ? "+" : ""}
          {vel.changePct.toFixed(0)} %). Achtung: Videos verlieren auch ohne Änderung mit dem Alter
          an Tempo.
        </p>
      )}
      <Spark change={change} />
    </section>
  );
}

// Caps the number of change cards shown inline in the Videos tab so the page stays
// scannable; the full history is no longer its own route.
const MAX_CHANGES = 12;

export function VideoChanges({ data }: { data: VideoChangesResp }) {
  const { summary, changes } = data;
  if (changes.length === 0) return null;
  return (
    <>
      <section className="k-card">
        <div className="k-card-h"><span>Nachträglich geändert</span></div>
        <p className="k-card-note">
          Wenn ein Video nicht läuft, wird nachgebessert: neuer Titel, neues Thumbnail — oft Tage nach
          der Veröffentlichung. Der Poller merkt sich jeden Titel und jedes Thumbnail, das ein Video je
          hatte. Die gestrichelte Linie im Verlauf markiert die letzte Beobachtung vor der Änderung.
        </p>
        <div className="k-tiles">
          <div className="k-tile">
            <div className="v">{fmtNum(summary.totalChanges)}</div>
            <div className="l">Änderungen erfasst</div>
          </div>
          <div className="k-tile">
            <div className="v">{fmtNum(summary.titleChanges + summary.bothChanges)}</div>
            <div className="l">Titel geändert</div>
          </div>
          <div className="k-tile">
            <div className="v">{fmtNum(summary.thumbnailChanges + summary.bothChanges)}</div>
            <div className="l">Thumbnails getauscht</div>
          </div>
          <div className="k-tile">
            <div className="v">{summary.medianAgeDays != null ? fmtAge(summary.medianAgeDays) : "—"}</div>
            <div className="l">typisches Videoalter dabei</div>
          </div>
        </div>
      </section>
      {/* no box of its own on the wall (display: contents); two columns on the portrait touchscreen */}
      <div className="k-vchanges">
        {changes.slice(0, MAX_CHANGES).map((c) => (
          <ChangeCard change={c} key={`${c.videoId}-${c.kind}-${c.changedAt}`} />
        ))}
      </div>
    </>
  );
}
