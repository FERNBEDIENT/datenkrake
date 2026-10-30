import { COMMENT_BADGES } from "@/lib/commentBadges";
import type { CommentBadgeItem } from "@/lib/api";

// What a video's comments stand out for, as colour + icon chips over the thumbnail.
// A ring marks the strong ones (top 5 % of all videos).
export function CommentBadges({ badges }: { badges: CommentBadgeItem[] | null | undefined }) {
  const list = (badges ?? []).filter((b) => COMMENT_BADGES[b.key]);
  if (!list.length) return null;
  return (
    <div className="k-vid-cbadges" aria-label={list.map((b) => COMMENT_BADGES[b.key]!.label).join(", ")}>
      {list.map((b) => {
        const def = COMMENT_BADGES[b.key]!;
        return (
          <span
            key={b.key}
            className={`k-cbadge${b.level >= 2 ? " strong" : ""}`}
            style={{ background: def.color }}
            title={def.label}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={def.icon} /></svg>
          </span>
        );
      })}
    </div>
  );
}
