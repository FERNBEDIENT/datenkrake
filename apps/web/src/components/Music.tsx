import type { MusicTrack } from "@/lib/api";

// "Music in this video": the songs YouTube credits, each linking to the official
// track. Plain dark cards (cover · song · artist · album) matching the kiosk look.
export function Music({ tracks }: { tracks: MusicTrack[] }) {
  if (tracks.length === 0) return null;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: 10,
      }}
    >
      {tracks.map((t, i) => {
        const inner = (
          <>
            {t.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={t.coverUrl}
                alt=""
                loading="lazy"
                style={{ width: 52, height: 52, borderRadius: 4, flex: "0 0 auto", objectFit: "cover" }}
              />
            ) : (
              <div style={{ width: 52, height: 52, borderRadius: 4, flex: "0 0 auto", background: "var(--line)" }} />
            )}
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {t.title}
              </div>
              {t.artist && (
                <div style={{ color: "var(--secondary-text-color)", fontSize: 13, marginTop: 2 }}>{t.artist}</div>
              )}
              {t.album && (
                <div style={{ color: "var(--fg-dim, var(--secondary-text-color))", fontSize: 12, marginTop: 1 }}>
                  {t.album}
                </div>
              )}
            </div>
          </>
        );
        const style: React.CSSProperties = {
          display: "flex",
          gap: 12,
          alignItems: "center",
          padding: 10,
          border: "1px solid var(--line)",
          borderRadius: 6,
          color: "inherit",
          textDecoration: "none",
        };
        return t.videoId ? (
          <a key={i} href={`https://youtu.be/${t.videoId}`} target="_blank" rel="noreferrer" style={style}>
            {inner}
          </a>
        ) : (
          <div key={i} style={style}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
