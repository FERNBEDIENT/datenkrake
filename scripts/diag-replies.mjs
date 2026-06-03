// Self-contained diagnostic: find where reply-continuation tokens live in the
// InnerTube /next response. Run inside the container:
//   docker exec -i datenkrake-worker-1 node --input-type=module < scripts/diag-replies.mjs <videoId>
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const WEB_CONTEXT = { client: { clientName: "WEB", clientVersion: "2.20260101.00.00", hl: "de", gl: "DE" } };
const videoId = process.argv[2] || "2Y1bDEVdm6w";

async function next(body) {
  const r = await fetch("https://www.youtube.com/youtubei/v1/next?prettyPrint=false", {
    method: "POST", headers: { "Content-Type": "application/json", "User-Agent": UA }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`next ${r.status}`);
  return r.json();
}
function findFirst(obj, pred) {
  if (obj == null || typeof obj !== "object") return undefined;
  const r = pred(obj); if (r !== undefined) return r;
  if (Array.isArray(obj)) { for (const x of obj) { const v = findFirst(x, pred); if (v !== undefined) return v; } }
  else { for (const k in obj) { const v = findFirst(obj[k], pred); if (v !== undefined) return v; } }
  return undefined;
}
// Walk and record the key-path of every `continuationCommand.token` we find.
function walk(obj, path, out) {
  if (obj == null || typeof obj !== "object") return;
  if (Array.isArray(obj)) { obj.forEach((x) => walk(x, path + "[]", out)); return; }
  for (const k in obj) {
    if (k === "continuationCommand" && obj[k] && typeof obj[k].token === "string") {
      out.push(path + "." + k);
    }
    walk(obj[k], path + "." + k, out);
  }
}

const init = await next({ context: WEB_CONTEXT, videoId });
const startToken = findFirst(init, (n) => {
  const p = n?.engagementPanelSectionListRenderer;
  if (p && (p.panelIdentifier === "engagement-panel-comments-section" || p.targetId === "engagement-panel-comments-section")) {
    return findFirst(n, (m) => (m?.continuationCommand?.token ? m.continuationCommand.token : undefined));
  }
  return undefined;
});
console.log("startToken?", !!startToken);
const page = await next({ context: WEB_CONTEXT, continuation: startToken });

const paths = [];
walk(page, "$", paths);
// Summarize unique path *shapes* (strip array indices already done; collapse repeats)
const counts = new Map();
for (const p of paths) counts.set(p, (counts.get(p) ?? 0) + 1);
console.log("\n=== continuationCommand.token paths (shape -> count) ===");
for (const [p, c] of [...counts.entries()].sort((a, b) => b[1] - a[1])) console.log(`${c}\t${p}`);

// Show the immediate wrapper object for a few non-page tokens (likely reply expanders).
console.log("\n=== sample wrappers around continuationItemRenderer ===");
let shown = 0;
function showWrappers(obj) {
  if (obj == null || typeof obj !== "object" || shown >= 3) return;
  if (Array.isArray(obj)) { obj.forEach(showWrappers); return; }
  if (obj.continuationItemRenderer) {
    const cir = obj.continuationItemRenderer;
    console.log("--- continuationItemRenderer keys:", Object.keys(cir).join(", "));
    console.log(JSON.stringify(cir, null, 1).slice(0, 1200));
    shown++;
  }
  for (const k in obj) showWrappers(obj[k]);
}
showWrappers(page);
