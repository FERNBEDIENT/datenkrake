const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const WEB_CONTEXT = {
  client: { clientName: "WEB", clientVersion: "2.20260101.00.00", hl: "de", gl: "DE" },
};

async function next(body: unknown): Promise<unknown> {
  const r = await fetch("https://www.youtube.com/youtubei/v1/next?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`next ${r.status}`);
  return r.json();
}

export type FetchedComment = {
  id: string;
  /** Top-level comment id this reply belongs to; null for top-level comments. */
  parentId: string | null;
  /** 0 = top-level, 1 = reply (YouTube flattens deeper replies onto level 1). */
  replyLevel: number;
  authorName: string | null;
  authorChannelId: string | null;
  authorIsCreator: boolean;
  authorIsVerified: boolean;
  text: string;
  likeCount: number;
  replyCount: number;
  isHearted: boolean;
  publishedTimeText: string | null;
};

const NUM_RE = /([0-9]+(?:[.,][0-9]+)?)\s*([KMB]?)/i;
function parseShortNumber(s: string | undefined | null): number {
  if (!s) return 0;
  const m = s.replace(/[,\s.]+(?=\d{3}\b)/g, "").match(NUM_RE);
  if (!m) return 0;
  const raw = parseFloat((m[1] ?? "0").replace(",", "."));
  if (!isFinite(raw)) return 0;
  const mult = m[2]?.toUpperCase() === "K" ? 1e3 : m[2]?.toUpperCase() === "M" ? 1e6 : m[2]?.toUpperCase() === "B" ? 1e9 : 1;
  return Math.round(raw * mult);
}

function findAll<T>(obj: unknown, predicate: (n: any) => T | undefined, out: T[] = []): T[] {
  if (obj == null || typeof obj !== "object") return out;
  const r = predicate(obj as any);
  if (r !== undefined) out.push(r);
  if (Array.isArray(obj)) for (const x of obj) findAll(x, predicate, out);
  else for (const k in obj as object) findAll((obj as any)[k], predicate, out);
  return out;
}

function findFirst<T>(obj: unknown, predicate: (n: any) => T | undefined): T | undefined {
  if (obj == null || typeof obj !== "object") return undefined;
  const r = predicate(obj as any);
  if (r !== undefined) return r;
  if (Array.isArray(obj)) {
    for (const x of obj) {
      const v = findFirst(x, predicate);
      if (v !== undefined) return v;
    }
  } else {
    for (const k in obj as object) {
      const v = findFirst((obj as any)[k], predicate);
      if (v !== undefined) return v;
    }
  }
  return undefined;
}

function extractCommentsFromPage(page: any): {
  comments: FetchedComment[];
  nextToken: string | null;
  replyTokens: string[];
  commentsDisabled: boolean;
} {
  const payloads = findAll<any>(page, (n) => (n?.commentEntityPayload ? n.commentEntityPayload : undefined));

  // Heart state is stored separately as engagementToolbarStateEntityPayload, keyed by `toolbarStateKey`.
  const heartStates = new Map<string, boolean>();
  for (const ent of findAll<any>(page, (n) => (n?.engagementToolbarStateEntityPayload ? n.engagementToolbarStateEntityPayload : undefined))) {
    const k = ent?.key;
    if (!k) continue;
    heartStates.set(k, ent?.heartState === "TOOLBAR_HEART_STATE_HEARTED");
  }

  const out: FetchedComment[] = [];
  for (const p of payloads) {
    const props = p?.properties;
    if (!props) continue;
    const id = props.commentId;
    if (!id) continue;
    const replyLevel = props.replyLevel ?? 0;
    // Reply comment ids are formatted "<topLevelId>.<replyId>"; the part before the
    // dot is the thread (top-level) comment it belongs to.
    const dot = id.indexOf(".");
    const parentId = replyLevel > 0 && dot > 0 ? id.slice(0, dot) : null;
    const text = props?.content?.content ?? "";
    const tb = p?.toolbar ?? {};
    const a = p?.author ?? {};
    out.push({
      id,
      parentId,
      replyLevel,
      authorName: a?.displayName ?? null,
      authorChannelId: a?.channelId ?? null,
      authorIsCreator: !!a?.isCreator,
      authorIsVerified: !!a?.isVerified,
      text,
      likeCount: parseShortNumber(tb?.likeCountNotliked ?? tb?.likeCountLiked ?? "0"),
      replyCount: parseShortNumber(tb?.replyCount ?? ""),
      isHearted: heartStates.get(props.toolbarStateKey) ?? false,
      publishedTimeText: props?.publishedTime ?? null,
    });
  }

  // "View N replies" expanders: each comment thread that has replies carries a
  // `commentRepliesRenderer` whose nested continuationItemRenderer holds the reply
  // continuation token (under `continuationEndpoint`, not a button).
  const replyTokens = findAll<string>(page, (n) => {
    const rr = n?.commentRepliesRenderer;
    if (!rr) return undefined;
    const tok = findFirst<string>(rr, (m) =>
      m?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
        ? (m.continuationItemRenderer.continuationEndpoint.continuationCommand.token as string)
        : undefined,
    );
    return typeof tok === "string" ? tok : undefined;
  });

  // The page-level continuation ("Show more comments", or "Show more replies" inside a
  // reply thread) is the continuationItemRenderer token that is *not* a reply expander.
  const replySet = new Set(replyTokens);
  const conts = findAll<string>(page, (n) =>
    n?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
      ? (n.continuationItemRenderer.continuationEndpoint.continuationCommand.token as string)
      : undefined,
  ).filter((t) => !replySet.has(t));
  const nextToken = conts[conts.length - 1] ?? null;

  // Look only at messageRenderer text inside the comments section, not the whole page —
  // translation-strings show up in other panels.
  const msgs = findAll<string>(page, (n) => {
    const t = n?.messageRenderer?.text;
    if (!t) return undefined;
    const s = t?.simpleText ?? t?.runs?.map((r: any) => r?.text).join("") ?? "";
    return typeof s === "string" ? s : undefined;
  });
  const commentsDisabled = msgs.some((m) => /comments?.*(turned off|disabled)|kommentare.*deaktiviert/i.test(m));

  return { comments: out, nextToken, replyTokens, commentsDisabled };
}

function findCommentsPanelToken(nextResp: any): string | null {
  const panel = (nextResp?.engagementPanels ?? []).find(
    (p: any) =>
      p?.engagementPanelSectionListRenderer?.panelIdentifier === "engagement-panel-comments-section" ||
      p?.engagementPanelSectionListRenderer?.targetId === "engagement-panel-comments-section",
  );
  if (!panel) return null;
  return findFirst<string>(panel, (n) =>
    n?.continuationCommand?.token ? (n.continuationCommand.token as string) : undefined,
  ) ?? null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Fetch a single continuation page with exponential backoff. YouTube throttles
 * rapid /next continuation calls with 403s; retrying keeps a transient block from
 * truncating the comment set. Returns null when the page can't be fetched.
 */
async function fetchPage(token: string): Promise<any | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await next({ context: WEB_CONTEXT, continuation: token });
    } catch (e) {
      const transient = /\b(403|429|5\d\d)\b/.test(String(e));
      if (!transient || attempt === 3) return null;
      await sleep(1000 * 2 ** attempt + Math.random() * 500); // 1s, 2s, 4s
    }
  }
  return null;
}

/**
 * Fetch up to `limit` top-level comments for a video plus their replies. Replies
 * carry `replyLevel: 1` and a `parentId` pointing at the top-level comment they
 * belong to. Follows both the top-level "Show more comments" continuation and the
 * per-comment "View replies" continuations.
 *
 * `replyLimit` caps the total number of replies fetched across the video (safety
 * against pathological threads); pass 0 to skip replies entirely.
 */
export async function fetchTopComments(
  videoId: string,
  limit = 100,
  replyLimit = 5000,
): Promise<{ comments: FetchedComment[]; commentsDisabled: boolean }> {
  const init = await next({ context: WEB_CONTEXT, videoId });
  const startToken = findCommentsPanelToken(init);
  if (!startToken) return { comments: [], commentsDisabled: true };

  const out: FetchedComment[] = [];
  const replyTokens: string[] = [];
  let token: string | null = startToken;
  let pages = 0;
  const maxPages = Math.ceil(limit / 10) + 8; // safety
  let disabled = false;

  // Pass 1: walk the top-level comment pages, collecting reply-expander tokens.
  while (token && out.length < limit && pages < maxPages) {
    pages++;
    const resp = await fetchPage(token);
    if (!resp) break;

    const { comments, nextToken, replyTokens: rt, commentsDisabled } = extractCommentsFromPage(resp);
    if (commentsDisabled) {
      disabled = true;
      break;
    }
    for (const c of comments) {
      if (out.length >= limit) break;
      out.push(c);
    }
    replyTokens.push(...rt);
    if (!nextToken || nextToken === token) break;
    token = nextToken;
    await sleep(300 + Math.random() * 400);
  }

  // Pass 2: expand each comment thread's replies. Only keep replies whose parent we
  // actually stored, and follow "Show more replies" within each thread.
  if (replyLimit > 0) {
    const keptIds = new Set(out.map((c) => c.id));
    const seenTokens = new Set<string>();
    const queue = [...new Set(replyTokens)];
    let replyCount = 0;

    while (queue.length && replyCount < replyLimit) {
      const rtok = queue.shift()!;
      if (seenTokens.has(rtok)) continue;
      seenTokens.add(rtok);

      const resp = await fetchPage(rtok);
      if (!resp) continue;

      const { comments, nextToken, replyTokens: nested } = extractCommentsFromPage(resp);
      for (const c of comments) {
        if (replyCount >= replyLimit) break;
        if (c.replyLevel === 0) continue; // defensive: thread responses are replies
        if (c.parentId && !keptIds.has(c.parentId)) continue; // orphan; parent not stored
        out.push(c);
        replyCount++;
      }
      // "Show more replies" within the same thread, plus any nested expanders.
      if (nextToken && !seenTokens.has(nextToken)) queue.push(nextToken);
      for (const n of nested) if (!seenTokens.has(n)) queue.push(n);
      await sleep(300 + Math.random() * 400);
    }
  }

  return { comments: out, commentsDisabled: disabled };
}
