import type { VideoStoryboardResp } from "@/lib/api";

type Ok = Extract<VideoStoryboardResp, { status: "ok" }>;

function mmss(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/**
 * Storyboard contact sheet: every scrubber-preview frame of the video, sliced out
 * of the mirrored sprite sheets with pure CSS (background-position) and laid out as
 * a timestamped grid. No image processing — the browser does the slicing.
 *
 * The last sheet is cropped to the rows it actually needs (e.g. 3×2, not 3×3), so
 * the row count is computed per sheet rather than assumed, otherwise the final
 * frames would be positioned against the wrong grid height.
 */
export function Storyboard({ data, videoId }: { data: Ok; videoId: string }) {
  const { frameWidth, frameHeight, cols, rows, intervalMs, totalFrames, sheets } = data;
  const perSheet = cols * rows;

  const frames = Array.from({ length: totalFrames }, (_, i) => {
    const sheetIdx = Math.floor(i / perSheet);
    const framesInSheet = Math.min(perSheet, totalFrames - sheetIdx * perSheet);
    const rowsInSheet = Math.max(1, Math.ceil(framesInSheet / cols));
    const within = i % perSheet;
    const fr = Math.floor(within / cols);
    const fc = within % cols;
    return {
      i,
      url: sheets[sheetIdx]!,
      // Percentage positioning slices the sheet into a cols×rowsInSheet grid and
      // picks cell (fc, fr); guard the single-row/col case against /0.
      posX: cols > 1 ? (fc / (cols - 1)) * 100 : 0,
      posY: rowsInSheet > 1 ? (fr / (rowsInSheet - 1)) * 100 : 0,
      sizeX: cols * 100,
      sizeY: rowsInSheet * 100,
      t: i * intervalMs,
    };
  });

  const everyS = Math.round(intervalMs / 1000);

  return (
    <>
      <p className="k-card-note">
        Jedes Vorschaubild aus dem YouTube-Player, im {everyS}-Sekunden-Takt — der ganze Film als Kontaktabzug.
        {" "}{totalFrames} Bilder.
      </p>
      <div className="k-sb-grid">
        {frames.map((f) => (
          <a
            key={f.i}
            href={`https://youtu.be/${videoId}?t=${Math.floor(f.t / 1000)}`}
            target="_blank"
            rel="noreferrer"
            title={mmss(f.t)}
            className="k-sb-frame"
            style={{
              aspectRatio: `${frameWidth} / ${frameHeight}`,
              backgroundImage: `url(${f.url})`,
              backgroundSize: `${f.sizeX}% ${f.sizeY}%`,
              backgroundPosition: `${f.posX}% ${f.posY}%`,
            }}
          >
            <span className="k-sb-time">{mmss(f.t)}</span>
          </a>
        ))}
      </div>
    </>
  );
}
