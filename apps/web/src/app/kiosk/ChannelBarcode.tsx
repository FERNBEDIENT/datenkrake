import type { ChannelBarcode as ChannelBarcodeData } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";
import { TapReadout } from "@/components/ChartTap";

// The channel's visual identity as a barcode: one equal-width stripe per dated
// video, oldest → newest, coloured by the dominant colour of its thumbnail.
// Rebrands and the drift toward louder thumbnails become visible at a glance.
// Which video a stripe is: its <title> for the mouse, the tap readout (with a
// link to the video) for a finger; a sideways drag runs through the years.
export function ChannelBarcode({ barcode }: { barcode: ChannelBarcodeData | null }) {
  if (!barcode || barcode.stripes.length < 8 || barcode.colored === 0) return null;
  const stripes = barcode.stripes;
  const W = 1000;
  const H = 110;
  const n = stripes.length;
  const slot = W / n;

  // Year tick at the first video of each year; drop ticks that would sit on top
  // of the previous one (a channel with a few stray old videos packs early years
  // into a handful of stripes).
  const minGap = n * 0.05;
  let prevYear = 0;
  let lastKept = -Infinity;
  // `tight`: kept here, but too close to its neighbour for the larger labels of
  // the portrait touchscreen, where CSS drops it.
  const wideGap = n * 0.065;
  let lastWide = -Infinity;
  const ticks: Array<{ i: number; year: number; tight: boolean }> = [];
  stripes.forEach((s, i) => {
    const year = new Date(s.published_at).getUTCFullYear();
    if (year !== prevYear && i - lastKept >= minGap) {
      const tight = i - lastWide < wideGap;
      ticks.push({ i, year, tight });
      lastKept = i;
      if (!tight) lastWide = i;
    }
    if (year !== prevYear) prevYear = year;
  });

  const dateOf = (iso: string) =>
    new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });

  return (
    <section className="k-card">
      <div className="k-card-h">
        <span>Thumbnail-Barcode</span>
        <span className="k-card-note" style={{ margin: 0 }}>{fmtNum(n)} Videos</span>
      </div>
      <p className="k-card-note">
        Jeder Streifen ist ein Video — chronologisch vom ältesten (links) zum neuesten (rechts), eingefärbt nach
        der dominanten Farbe seines Thumbnails. Die visuelle Identität des Kanals über die Jahre auf einen Blick.
      </p>
      <TapReadout
        labels={stripes.map((s) => `${dateOf(s.published_at)} · ${s.title ?? s.id}`)}
        hrefs={stripes.map((s) => `/kiosk/v/${s.id}`)}
        hint="Streifen antippen oder darüber wischen zeigt das Video"
      >
      <svg
        className="k-chart k-barcode"
        data-tap-plot
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height: H, display: "block" }}
      >
        {stripes.map((s, i) => (
          <rect key={s.id} x={i * slot} y={0} width={slot + 0.5} height={H} fill={s.hex ?? "var(--line)"}>
            <title>{(s.title ?? s.id) + " · " + dateOf(s.published_at)}</title>
          </rect>
        ))}
      </svg>
      <div className="k-axis-ticks">
        {ticks.map((t) => (
          <span key={t.year} className={`k-axis-tick${t.tight ? " tight" : ""}`} style={{ left: `${((t.i + 0.5) / n) * 100}%` }}>
            {t.year}
          </span>
        ))}
      </div>
      </TapReadout>
      {barcode.colored < barcode.total && (
        <p className="k-card-note" style={{ marginTop: 8, marginBottom: 0 }}>
          {fmtNum(barcode.colored)} von {fmtNum(barcode.total)} Thumbnails analysiert — graue Streifen sind noch
          nicht analysierte Videos.
        </p>
      )}
    </section>
  );
}
