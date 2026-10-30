import type { ChannelPost } from "@/lib/api";
import Link from "next/link";

// A channel's community posts rendered as a feed. Handles every format: text,
// single/multiple images, polls/quizzes (with or without choice images) and
// video-linked posts. Plain dark cards, matching the kiosk look. Styles: the
// "community posts" block of the kiosk CSS (.k-posts ...).
export function ChannelPosts({ posts }: { posts: ChannelPost[] }) {
  if (posts.length === 0) {
    return <p className="k-empty">Noch keine Beiträge erfasst. Der nächste Durchlauf über den Kanal lädt sie.</p>;
  }

  return (
    <div className="k-posts">
      {posts.map((p) => (
        <article key={p.id} className="k-card">
          <div className="k-card-note k-post-meta">
            {p.publishedText ?? ""}
            {p.votesText ? ` · ${p.votesText} Likes` : ""}
          </div>

          {p.text && (
            <p className="k-post-text">{p.text}</p>
          )}

          {p.images.length > 0 && (
            <div className={`k-post-imgs${p.images.length === 1 ? " single" : ""}`}>
              {p.images.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" loading="lazy" />
              ))}
            </div>
          )}

          {p.poll && (
            // A list of the choices, not boxes: boxes looked like vote buttons, and
            // neither voting nor the result is available here.
            <div className="k-poll">
              <div className="k-sub-h k-poll-h">Umfrage</div>
              {p.poll.choices.map((c, i) => (
                <div key={i} className="k-poll-choice">
                  {c.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.imageUrl} alt="" loading="lazy" />
                  )}
                  <span>{c.text}</span>
                </div>
              ))}
              {p.poll.totalVotesText && (
                <div className="k-card-note k-poll-total">{p.poll.totalVotesText}</div>
              )}
            </div>
          )}

          {p.video && (
            <Link href={`/kiosk/v/${p.video.id}`} className="k-post-video">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.video.thumbnailUrl ?? `https://i.ytimg.com/vi/${p.video.id}/hqdefault.jpg`}
                alt=""
                loading="lazy"
              />
              <span>{p.video.title ?? p.video.id}</span>
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}
