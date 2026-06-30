import type { ChannelPost } from "@/lib/api";
import Link from "next/link";

// A channel's community posts rendered as a feed. Handles every format: text,
// single/multiple images, polls/quizzes (with or without choice images) and
// video-linked posts. Plain dark cards, matching the kiosk look.
export function ChannelPosts({ posts }: { posts: ChannelPost[] }) {
  if (posts.length === 0) {
    return <p className="k-empty">Noch keine Beiträge erfasst — werden beim nächsten Kanal-Scan geladen.</p>;
  }

  return (
    <div style={{ display: "grid", gap: 14, maxWidth: 760 }}>
      {posts.map((p) => (
        <article key={p.id} className="k-card">
          <div className="k-card-note" style={{ margin: "0 0 10px" }}>
            {p.publishedText ?? ""}
            {p.votesText ? ` · ${p.votesText} Likes` : ""}
          </div>

          {p.text && (
            <p style={{ whiteSpace: "pre-wrap", margin: "0 0 12px", lineHeight: 1.6 }}>{p.text}</p>
          )}

          {p.images.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: p.images.length === 1 ? "1fr" : "repeat(auto-fit, minmax(160px, 1fr))",
                gap: 6,
              }}
            >
              {p.images.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt=""
                  loading="lazy"
                  style={{
                    width: "100%",
                    maxHeight: p.images.length === 1 ? 460 : 240,
                    objectFit: "contain",
                    borderRadius: 6,
                    background: "#000",
                  }}
                />
              ))}
            </div>
          )}

          {p.poll && (
            <div style={{ display: "grid", gap: 6 }}>
              {p.poll.choices.map((c, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 12px",
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                  }}
                >
                  {c.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.imageUrl}
                      alt=""
                      loading="lazy"
                      style={{ width: 40, height: 40, borderRadius: 4, objectFit: "cover", flex: "0 0 auto" }}
                    />
                  )}
                  <span>{c.text}</span>
                </div>
              ))}
              {p.poll.totalVotesText && (
                <div className="k-card-note" style={{ margin: "2px 0 0" }}>{p.poll.totalVotesText}</div>
              )}
            </div>
          )}

          {p.video && (
            <Link
              href={`/kiosk/v/${p.video.id}`}
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                padding: 8,
                border: "1px solid var(--line)",
                borderRadius: 6,
                color: "inherit",
                textDecoration: "none",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.video.thumbnailUrl ?? `https://i.ytimg.com/vi/${p.video.id}/hqdefault.jpg`}
                alt=""
                loading="lazy"
                style={{ width: 168, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 4, flex: "0 0 auto" }}
              />
              <span style={{ fontWeight: 500 }}>{p.video.title ?? p.video.id}</span>
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}
