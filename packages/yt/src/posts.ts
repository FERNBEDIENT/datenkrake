import { browseChannel, browseContinuation } from "./innertube.js";

// browse `params` selecting a channel's Community/Posts tab (base64 "community").
const CHANNEL_POSTS_PARAMS = "Egljb21tdW5pdHk%3D";

export type PostPollChoice = { text: string; imageUrl: string | null };
export type ParsedPost = {
  id: string;
  text: string | null;
  publishedText: string | null;
  votesText: string | null; // like count, as shown ("489")
  images: string[]; // 0 (text/poll), 1 (single image) or many (multi-image)
  poll: { choices: PostPollChoice[]; totalVotesText: string | null } | null;
  video: { id: string; title: string | null; thumbnailUrl: string | null } | null;
};

function findAll<T>(obj: unknown, predicate: (v: any) => T | undefined, out: T[] = []): T[] {
  if (obj == null) return out;
  const v = predicate(obj as any);
  if (v !== undefined) out.push(v);
  if (Array.isArray(obj)) for (const item of obj) findAll(item, predicate, out);
  else if (typeof obj === "object") for (const k in obj as object) findAll((obj as any)[k], predicate, out);
  return out;
}

// runs[].text → joined string; falls back to simpleText. Plain text only (link
// targets in the runs are dropped — the post still reads correctly).
function runs(o: any): string | null {
  if (!o) return null;
  if (Array.isArray(o.runs)) return o.runs.map((r: any) => r?.text ?? "").join("");
  if (typeof o.simpleText === "string") return o.simpleText;
  return null;
}

// Largest variant from an InnerTube thumbnails list ({url,width}[]).
function largestThumb(thumbs: unknown): string | null {
  if (!Array.isArray(thumbs) || thumbs.length === 0) return null;
  let best: { url?: string; width?: number } | null = null;
  for (const t of thumbs as Array<{ url?: string; width?: number }>) {
    if (typeof t?.url !== "string") continue;
    if (!best || (t.width ?? 0) > (best.width ?? 0)) best = t;
  }
  return best?.url ?? null;
}

function parsePost(p: any): ParsedPost | null {
  const id = p?.postId;
  if (typeof id !== "string") return null;

  const att = p?.backstageAttachment ?? {};

  // Images: a single backstageImageRenderer or a postMultiImageRenderer wrapping
  // several. Scanning the attachment for every backstageImageRenderer covers both.
  const images = findAll<any>(att, (n) => (n?.backstageImageRenderer ? n.backstageImageRenderer : undefined))
    .map((ir) => largestThumb(ir?.image?.thumbnails))
    .filter((u): u is string => !!u);

  // Poll / quiz: choices (text + optional per-choice image) and the total vote count.
  // Actual vote shares are hidden by YouTube until you vote, so only the total shows.
  const pollR = att?.pollRenderer ?? att?.quizRenderer;
  const poll = pollR
    ? {
        choices: (pollR.choices ?? []).map((c: any) => ({
          text: runs(c?.text) ?? "",
          imageUrl: largestThumb(c?.image?.thumbnails) ?? null,
        })),
        totalVotesText: runs(pollR.totalVotes),
      }
    : null;

  // Attached video.
  const vr = att?.videoRenderer;
  const video = vr?.videoId
    ? { id: vr.videoId as string, title: runs(vr.title), thumbnailUrl: largestThumb(vr?.thumbnail?.thumbnails) }
    : null;

  const votesText =
    typeof p?.voteCount?.simpleText === "string" ? p.voteCount.simpleText : runs(p?.voteCount);

  return {
    id,
    text: runs(p?.contentText),
    publishedText: runs(p?.publishedTimeText),
    votesText,
    images: poll ? [] : images, // poll choice images live inside the poll, not as post images
    poll,
    video,
  };
}

/** List a channel's community posts (the Posts/Community tab), following continuation
 * tokens. Handles every post format: text, single/multi image, poll/quiz (with or
 * without choice images) and video-linked posts. */
export async function listChannelPosts(channelId: string, maxPosts = 100, maxPages = 6): Promise<ParsedPost[]> {
  const out: ParsedPost[] = [];
  const seen = new Set<string>();

  function ingest(resp: unknown): string | null {
    const renderers = findAll<any>(resp, (n) => (n?.postRenderer ? n.postRenderer : undefined));
    for (const r of renderers) {
      const post = parsePost(r);
      if (!post || seen.has(post.id)) continue;
      seen.add(post.id);
      out.push(post);
      if (out.length >= maxPosts) return null;
    }
    const tokens = findAll<string>(resp, (n) => n?.continuationCommand?.token);
    return tokens[0] ?? null;
  }

  let token: string | null = null;
  try {
    token = ingest(await browseChannel(channelId, CHANNEL_POSTS_PARAMS));
  } catch {
    return out;
  }

  for (let i = 0; i < maxPages && token && out.length < maxPosts; i++) {
    try {
      const before = out.length;
      token = ingest(await browseContinuation(token));
      if (out.length === before) break;
    } catch {
      break;
    }
  }

  return out;
}
