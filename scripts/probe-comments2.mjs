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

// Find the comments engagement panel by targetId
const panel = (next.engagementPanels || []).find(
  (p) => p?.engagementPanelSectionListRenderer?.panelIdentifier === "engagement-panel-comments-section" ||
         p?.engagementPanelSectionListRenderer?.targetId === "engagement-panel-comments-section",
);
console.log("panel found?", !!panel);
if (panel) {
  console.log("panel keys:", Object.keys(panel.engagementPanelSectionListRenderer));
  const t = find(panel, (n) => n?.continuationCommand?.token)[0]?.continuationCommand?.token;
  console.log("panel token:", t?.slice(0, 50));
  if (t) {
    const page = await post("next", { context: ctx, continuation: t });
    const eps = find(page, (n) => n?.commentEntityPayload);
    console.log("commentEntityPayload count:", eps.length);
    if (eps.length === 0) {
      // Try sorting by "Top comments" — usually a second continuation inside this page
      const sort = find(page, (n) => n?.menuItem?.menuServiceItemRenderer || n?.sortFilterSubMenuRenderer);
      console.log("sort options found:", sort.length);
      const sortTokens = find(page, (n) => n?.continuationCommand?.token).map((c) => c.continuationCommand.token);
      console.log("page continuation tokens:", sortTokens.length);
      for (const st of sortTokens.slice(0, 4)) {
        const page2 = await post("next", { context: ctx, continuation: st });
        const eps2 = find(page2, (n) => n?.commentEntityPayload);
        console.log(`  token ${st.slice(0,30)}... -> ${eps2.length} comments`);
        if (eps2.length > 0) {
          console.log("--- SAMPLE ---");
          console.log(JSON.stringify(eps2[0].commentEntityPayload, null, 2).slice(0, 2200));
          break;
        }
      }
    } else {
      console.log("--- SAMPLE ---");
      console.log(JSON.stringify(eps[0].commentEntityPayload, null, 2).slice(0, 2200));
    }
  }
}
