const ctx = {
  client: { clientName: "WEB", clientVersion: "2.20260101.00.00", hl: "de", gl: "DE" },
};
const headers = { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" };

async function post(path, body) {
  const r = await fetch(`https://www.youtube.com/youtubei/v1/${path}?prettyPrint=false`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return r.json();
}

const next = await post("next", { context: ctx, videoId: "MdU2VD4wrbo" });

function find(o, pred, out = []) {
  if (!o || typeof o !== "object") return out;
  if (pred(o)) out.push(o);
  if (Array.isArray(o)) for (const x of o) find(x, pred, out);
  else for (const k in o) find(o[k], pred, out);
  return out;
}

console.log("engagementPanels:", (next.engagementPanels || []).length);
const commentsPanel = (next.engagementPanels || []).find((p) =>
  JSON.stringify(p).includes("comment-item-section") || JSON.stringify(p).includes("comments-section"),
);
console.log("comments panel found?", !!commentsPanel);

// Find continuation token to load comments.
const conts = find(next, (n) => n && n.continuationCommand && n.continuationCommand.token);
console.log("continuationCommand count:", conts.length);
for (const c of conts.slice(0, 4)) {
  console.log("  token=", c.continuationCommand.token.slice(0, 30), "...  request=", c.commandMetadata?.webCommandMetadata?.url);
}

// Take the first long-looking token (comments tokens are longer than reply continuations)
const commentToken = conts
  .map((c) => c.continuationCommand.token)
  .sort((a, b) => b.length - a.length)[0];
console.log("--- requesting continuation ---");
const page = await post("next", { context: ctx, continuation: commentToken });
console.log("keys:", Object.keys(page));

// Find any comment payload entities
const entityPayloads = find(page, (n) => n && n.commentEntityPayload);
console.log("commentEntityPayload count:", entityPayloads.length);
if (entityPayloads[0]) {
  console.log("--- sample commentEntityPayload ---");
  console.log(JSON.stringify(entityPayloads[0].commentEntityPayload, null, 2).slice(0, 1800));
}

// Also look for any continuationItem (next page)
const nextToken = find(page, (n) => n && n.continuationItemRenderer && n.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token);
console.log("has next-page token?", nextToken.length > 0);
