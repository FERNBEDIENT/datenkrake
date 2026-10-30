/**
 * Per-comment LLM labels: what kind of comment it is (question, correction, tip, ...),
 * its tone, whether a question got answered, and the brands, products and video
 * timestamps it names. The labels are stored per comment (comment_labels) so every
 * per-video or per-channel number is a plain count over them (see comment-signals.ts).
 *
 * A video's comments go out in chunks. Threads stay together, so the model sees the
 * replies when it judges whether a question was answered. Each labelled comment gets a
 * short local number to keep the output small. Creator comments ride along as context
 * (they show whether the creator answered) but are not labelled themselves.
 */

export const COMMENT_KINDS = [
  "question", // asks the creator or the community something
  "answer", // answers someone else's question
  "correction", // says something in the video is wrong, outdated or missing
  "info", // adds a fact, tip, workaround, link or technical detail
  "experience", // reports own use of a product or own setup
  "praise", // praise or thanks
  "criticism", // criticises the video, the creator, a product or a brand
  "request", // wishes for a video or topic
  "purchase", // where to buy, price, worth buying, discount code
  "problem", // own technical problem, asks for help
  "joke", // joke, irony, meme
  "opinion", // takes a side in a debate
  "spam", // spam, scam, bot, unrelated self-promotion
  "offtopic", // unrelated to the video
] as const;
export type CommentKind = (typeof COMMENT_KINDS)[number];

export const COMMENT_TARGETS = ["video", "creator", "product", "brand", "community", "other"] as const;
export type CommentTarget = (typeof COMMENT_TARGETS)[number];

export const ANSWER_STATES = ["open", "creator", "community"] as const;
export type AnswerState = (typeof ANSWER_STATES)[number];

export type CommentLabelInput = {
  id: string;
  parentId: string | null;
  replyLevel: number;
  authorIsCreator: boolean | null;
  isHearted: boolean | null;
  likeCount: number | null;
  text: string | null;
};

export type CommentLabelVideo = {
  channelTitle: string | null;
  title: string | null;
  /** One or two sentences on what the video is about (from analysis_llm_video), may be empty. */
  summary: string;
};

export type CommentLabelChunk = {
  /** ids[n - 1] is the comment id behind local number n. */
  ids: string[];
  prompt: string;
};

export type CommentLabel = {
  kinds: CommentKind[];
  sentiment: number; // -2..2
  toxicity: number; // 0 none, 1 rude, 2 hate
  answered: AnswerState | null; // only for questions
  target: CommentTarget | null;
  aboutAd: boolean;
  brands: string[];
  products: string[];
  times: number[]; // video timestamps in seconds the comment refers to
};

/** Labelled comments per chunk. Small enough that one bad answer costs little. */
export const LABEL_CHUNK_COMMENTS = 100;
/** Comment characters per chunk, so a few essays don't blow up one request. */
export const LABEL_CHUNK_CHARS = 24_000;
/** Longer comments are cut; the start says what kind of comment it is. */
const MAX_COMMENT_CHARS = 1_200;

export const COMMENT_LABEL_SYSTEM = [
  "You label YouTube comments from German-language smart-home and tech channels, one label object per numbered comment.",
  "You get the video (channel, title, short summary) and its comments grouped in threads. `#n` marks a comment to label; `C` marks a comment by the creator and `K` a comment repeated as context, both get no label. `↳` marks a reply.",
  "Return exactly one entry per #n, with n set to that number. Never label C or K lines, never skip a number, never invent one.",
  "Fields:",
  "k: every kind that fits, most important first. question = asks something and expects an answer (a rhetorical question is opinion or joke); answer = answers someone else's question; correction = says that something the video or the creator states is wrong, outdated or missing, e.g. a setting that changed since the video (not when commenters correct themselves or each other); info = adds a fact, tip, workaround, link or technical detail; experience = own use of a product or own setup; praise = praise or thanks; criticism = criticises the video, creator, a product or a brand; request = wishes for a video or topic; purchase = where to buy, price, worth buying, discount code; problem = own technical problem or a plea for help; joke = joke, irony, meme; opinion = takes a side in a debate; spam = spam, scam, bot or unrelated self-promotion; offtopic = unrelated to the video.",
  "s: tone from -2 (very negative) to 2 (very positive); 0 for neutral questions and facts.",
  "t: 0 = normal; 1 = rude: insults, mocking, contempt; 2 = hate: attacks people for who they are, slurs, threats, dehumanising language. Harsh but factual criticism is 0.",
  "a: only when k contains question. creator = a creator reply (C) in the thread answers it; community = another reply answers it; open = no reply answers it. A thanks or a heart is not an answer. Omit a for comments without a question.",
  "r: what the comment is mainly about: video, creator, product, brand, community (other commenters) or other. Omit when unclear.",
  "ad: true only when the comment is about the video's sponsor, ad read, discount code or affiliate link. Omit otherwise.",
  "b: brand or company names the comment mentions, canonical spelling (\"Philips Hue\" -> \"Philips Hue\", \"Shelly\", \"Home Assistant\"). p: specific products or models it mentions. Omit both when empty.",
  "ts: video timestamps the comment refers to, in seconds (\"bei 3:45\" -> 225). Omit when there are none.",
  "Judge from the comment text and its thread only. Do not guess what a comment means beyond what it says.",
].join("\n");

export const COMMENT_LABEL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    labels: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          n: { type: "integer" },
          k: { type: "array", items: { type: "string", enum: [...COMMENT_KINDS] } },
          s: { type: "integer", enum: [-2, -1, 0, 1, 2] },
          t: { type: "integer", enum: [0, 1, 2] },
          a: { type: "string", enum: [...ANSWER_STATES] },
          r: { type: "string", enum: [...COMMENT_TARGETS] },
          ad: { type: "boolean" },
          b: { type: "array", items: { type: "string" } },
          p: { type: "array", items: { type: "string" } },
          ts: { type: "array", items: { type: "integer" } },
        },
        required: ["n", "k", "s", "t"],
      },
    },
  },
  required: ["labels"],
} as const;

/** Cut to `max` UTF-16 units without leaving half a surrogate pair (the API rejects those). */
function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max).replace(/[\uD800-\uDBFF]$/, "") + " …";
}

function clean(text: string | null): string {
  return cut((text ?? "").replace(/\s+/g, " ").trim(), MAX_COMMENT_CHARS);
}

type Thread = { head: CommentLabelInput; replies: CommentLabelInput[] };

/** Top-level comments with their replies, most-liked threads first. Orphan replies become their own thread. */
function threads(comments: CommentLabelInput[]): Thread[] {
  const byId = new Map<string, Thread>();
  const out: Thread[] = [];
  for (const c of comments) {
    if (c.replyLevel === 0 || !c.parentId) {
      const t = { head: c, replies: [] };
      byId.set(c.id, t);
      out.push(t);
    }
  }
  for (const c of comments) {
    if (c.replyLevel === 0 || !c.parentId) continue;
    const t = byId.get(c.parentId);
    if (t) t.replies.push(c);
    else out.push({ head: c, replies: [] });
  }
  out.sort((a, b) => (b.head.likeCount ?? 0) - (a.head.likeCount ?? 0));
  return out;
}

const labelled = (c: CommentLabelInput) => !c.authorIsCreator && clean(c.text) !== "";

/**
 * Split a video's comments into prompt chunks. Every labellable comment (not by the
 * creator, non-empty) appears numbered in exactly one chunk; a thread is split only when
 * it alone exceeds a chunk, and then each part repeats the thread's first comment as context.
 * With `only`, just those comments are numbered; other viewer comments in the same
 * threads come along as context, and threads with nothing to label are left out.
 */
export function buildCommentLabelChunks(
  video: CommentLabelVideo,
  comments: CommentLabelInput[],
  opts: { maxComments?: number; maxChars?: number; only?: ReadonlySet<string> } = {},
): CommentLabelChunk[] {
  const maxComments = opts.maxComments ?? LABEL_CHUNK_COMMENTS;
  const maxChars = opts.maxChars ?? LABEL_CHUNK_CHARS;
  const toLabel = (c: CommentLabelInput) => labelled(c) && (!opts.only || opts.only.has(c.id));
  const header = [
    "# VIDEO",
    `Kanal: ${video.channelTitle ?? "?"}`,
    `Titel: ${video.title ?? "?"}`,
    video.summary ? `Inhalt: ${cut(video.summary.replace(/\s+/g, " ").trim(), 500)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const chunks: CommentLabelChunk[] = [];
  let ids: string[] = [];
  let lines: string[] = [];
  let chars = 0;

  const flush = () => {
    if (ids.length) chunks.push({ ids, prompt: `${header}\n\n# KOMMENTARE\n${lines.join("\n")}` });
    ids = [];
    lines = [];
    chars = 0;
  };
  const line = (c: CommentLabelInput, reply: boolean, asContext = false): string => {
    const indent = reply ? "  ↳ " : "";
    const meta = `[${c.likeCount ?? 0}👍${c.isHearted ? " ❤" : ""}]`;
    if (c.authorIsCreator) return `${indent}C ${meta} ${clean(c.text)}`;
    if (asContext || !toLabel(c)) return `${indent}K ${meta} ${clean(c.text)}`;
    ids.push(c.id);
    return `${indent}#${ids.length} ${meta} ${clean(c.text)}`;
  };

  for (const t of threads(comments)) {
    const members = [t.head, ...t.replies].filter((c) => clean(c.text) !== "");
    const size = members.filter(toLabel).length;
    if (size === 0) continue;
    const textChars = members.reduce((n, c) => n + clean(c.text).length, 0);
    if (ids.length + size > maxComments || chars + textChars > maxChars) flush();

    for (const c of members) {
      const isHead = c === t.head;
      // A thread longer than one chunk continues in the next one, under its first comment.
      if (toLabel(c) && (ids.length >= maxComments || chars >= maxChars)) {
        flush();
        if (!isHead) lines.push(line(t.head, false, true));
      }
      lines.push(line(c, !isHead));
      chars += clean(c.text).length;
    }
  }
  flush();
  return chunks;
}

type RawLabel = {
  n: number;
  k: string[];
  s: number;
  t: number;
  a?: string;
  r?: string;
  ad?: boolean;
  b?: string[];
  p?: string[];
  ts?: number[];
};

const KIND_SET = new Set<string>(COMMENT_KINDS);
const TARGET_SET = new Set<string>(COMMENT_TARGETS);
const ANSWER_SET = new Set<string>(ANSWER_STATES);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
const names = (xs: string[] | undefined) =>
  [...new Set((xs ?? []).map((x) => x.trim()).filter((x) => x.length > 0 && x.length <= 80))].slice(0, 10);

/**
 * Map the model's answer for one chunk back to comment ids. Entries with an unknown or
 * repeated number are dropped; comments the model skipped are returned as `missing`.
 */
export function parseCommentLabels(
  chunk: CommentLabelChunk,
  output: { labels: RawLabel[] },
): { labels: Map<string, CommentLabel>; missing: string[] } {
  const labels = new Map<string, CommentLabel>();
  for (const raw of output.labels ?? []) {
    const id = chunk.ids[raw.n - 1];
    if (!id || labels.has(id)) continue;
    const kinds = [...new Set((raw.k ?? []).filter((k) => KIND_SET.has(k)))] as CommentKind[];
    const isQuestion = kinds.includes("question");
    labels.set(id, {
      kinds,
      sentiment: clamp(raw.s ?? 0, -2, 2),
      toxicity: clamp(raw.t ?? 0, 0, 2),
      answered: isQuestion ? ((raw.a && ANSWER_SET.has(raw.a) ? raw.a : "open") as AnswerState) : null,
      target: raw.r && TARGET_SET.has(raw.r) ? (raw.r as CommentTarget) : null,
      aboutAd: raw.ad === true,
      brands: names(raw.b),
      products: names(raw.p),
      times: [...new Set((raw.ts ?? []).filter((x) => Number.isFinite(x) && x >= 0 && x < 86_400).map(Math.round))].slice(0, 10),
    });
  }
  const missing = chunk.ids.filter((id) => !labels.has(id));
  return { labels, missing };
}
