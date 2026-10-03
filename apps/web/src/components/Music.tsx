import type { MusicTrack } from "@/lib/api";

// "Music in this video": the songs YouTube credits, each linking to the official
// track. Plain dark cards (cover · song · artist · album) matching the kiosk look.
// Styles: the "music in this video" block of the kiosk CSS (.k-music ...).
export function Music({ tracks }: { tracks: MusicTrack[] }) {
  if (tracks.length === 0) return null;

  return (
    <div className="k-music">
      {tracks.map((t, i) => {
        const inner = (
          <>
            {t.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="k-track-cover" src={t.coverUrl} alt="" loading="lazy" />
            ) : (
              <div className="k-track-cover" />
            )}
            <div className="k-track-text">
              <div className="k-track-title">{t.title}</div>
              {t.artist && <div className="k-track-artist">{t.artist}</div>}
              {t.album && <div className="k-track-album">{t.album}</div>}
            </div>
          </>
        );
        return t.videoId ? (
          <a key={i} className="k-track" href={`https://youtu.be/${t.videoId}`} target="_blank" rel="noreferrer">
            {inner}
          </a>
        ) : (
          <div key={i} className="k-track">
            {inner}
          </div>
        );
      })}
    </div>
  );
}
