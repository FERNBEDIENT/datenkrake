import type { ChannelBarcode as ChannelBarcodeData } from "@/lib/api";
import { fmtNum } from "@/lib/fmt";

// The channel's visual identity as a barcode: one equal-width stripe per dated
// video, oldest → newest, coloured by the dominant colour of its thumbnail.
// Rebrands and the drift toward louder thumbnails become visible at a glance.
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
  const ticks: Array<{ i: number; year: number }> = [];
  stripes.forEach((s, i) => {
    const year = new Date(s.published_at).getUTCFullYear();
    if (year !== prevYear && i - lastKept >= minGap) {
      ticks.push({ i, year });
      lastKept = i;
    }
    if (year !== prevYear) prevYear = year;
  });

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
      <svg
        className="k-chart"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height: H, display: "block" }}
      >
        {stripes.map((s, i) => (
          <rect key={s.id} x={i * slot} y={0} width={slot + 0.5} height={H} fill={s.hex ?? "var(--line)"}>
            <title>
              {(s.title ?? s.id) +
                " · " +
                new Date(s.published_at).toLocaleDateString("de-DE", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
            </title>
          </rect>
        ))}
      </svg>
      <div style={{ position: "relative", height: 16, marginTop: 6 }}>
        {ticks.map((t) => (
          <span
            key={t.year}
            style={{
              position: "absolute",
              left: `${((t.i + 0.5) / n) * 100}%`,
              transform: "translateX(-50%)",
              fontSize: 10,
              color: "var(--secondary-text-color)",
              whiteSpace: "nowrap",
            }}
          >
            {t.year}
          </span>
        ))}
      </div>
      {barcode.colored < barcode.total && (
        <p className="k-card-note" style={{ marginTop: 8, marginBottom: 0 }}>
          {fmtNum(barcode.colored)} von {fmtNum(barcode.total)} Thumbnails analysiert — graue Streifen sind noch
          nicht analysierte Videos.
        </p>
      )}
    </section>
  );
}
