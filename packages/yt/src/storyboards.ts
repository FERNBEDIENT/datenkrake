const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

// The scrubber-preview "storyboard": a contact sheet of the whole video, one small
// frame every few seconds, tiled into sprite sheets. The spec lives in the watch
// page's ytInitialPlayerResponse — NOT the anonymous innertube /player call, which
// YouTube now returns UNPLAYABLE (bot-gated) for, stripping storyboards. The plain
// watch HTML still ships a playable response with the spec.
export type StoryboardSpec = {
  level: number; // which detail level we picked (higher = bigger frames)
  frameWidth: number;
  frameHeight: number;
  cols: number; // frames per row in each sheet
  rows: number; // rows of frames per sheet
  intervalMs: number; // real time between consecutive frames
  totalFrames: number;
  sheetCount: number;
  sheetUrls: string[]; // fully-resolved sprite-sheet URLs, M0…M(n-1)
};

// Pull ytInitialPlayerResponse out of the watch HTML by balanced-brace scan (a regex
// can't reliably bound a JSON blob that contains braces/quotes inside strings).
function extractInitialPlayerResponse(html: string): unknown | null {
  const marker = "ytInitialPlayerResponse";
  let at = html.indexOf(marker);
  if (at < 0) return null;
  at = html.indexOf("{", at);
  if (at < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = at; i < html.length; i++) {
    const ch = html[i]!;
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(at, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/**
 * Fetch + parse a video's storyboard spec. Returns null when the video has none
 * (Shorts, very fresh uploads, or a non-playable watch page) — callers store that
 * as a sentinel rather than retrying every tick.
 */
export async function fetchStoryboard(videoId: string): Promise<StoryboardSpec | null> {
  const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=de`, {
    headers: { "User-Agent": UA, "Accept-Language": "de" },
  });
  if (!res.ok) throw new Error(`watch ${videoId} -> ${res.status}`);
  const html = await res.text();
  const pr = extractInitialPlayerResponse(html) as
    | { storyboards?: { playerStoryboardSpecRenderer?: { spec?: string; recommendedLevel?: number } } }
    | null;
  const sb = pr?.storyboards?.playerStoryboardSpecRenderer;
  if (!sb || typeof sb.spec !== "string") return null;

  // spec = "<baseUrlTemplate>|<level0 fields>|<level1 fields>|…", '#'-separated fields:
  //   width#height#totalFrames#cols#rows#intervalMs#nameTemplate#sigh
  // The base template carries $L (level) and $N (sheet name); the name template
  // carries $M (sheet index). The per-sheet signature `sigh` goes on as a query arg.
  const parts = sb.spec.split("|");
  const base = parts[0];
  const levels = parts.slice(1);
  if (!base || levels.length === 0) return null;

  const level =
    typeof sb.recommendedLevel === "number" && sb.recommendedLevel >= 0 && sb.recommendedLevel < levels.length
      ? sb.recommendedLevel
      : levels.length - 1;
  const f = levels[level]!.split("#");
  const frameWidth = Number(f[0]);
  const frameHeight = Number(f[1]);
  const totalFrames = Number(f[2]);
  const cols = Number(f[3]);
  const rows = Number(f[4]);
  const intervalMs = Number(f[5]);
  const name = f[6] ?? "M$M";
  const sigh = f[7] ?? "";
  if (!(frameWidth > 0 && frameHeight > 0 && cols > 0 && rows > 0 && totalFrames > 0)) return null;

  const perSheet = cols * rows;
  const sheetCount = Math.ceil(totalFrames / perSheet);
  const sheetUrls: string[] = [];
  for (let m = 0; m < sheetCount; m++) {
    const url = base.replace("$L", String(level)).replace("$N", name.replace("$M", String(m))) + "&sigh=" + sigh;
    sheetUrls.push(url);
  }

  return { level, frameWidth, frameHeight, cols, rows, intervalMs, totalFrames, sheetCount, sheetUrls };
}

/** Download one sprite sheet. Returns the bytes and the real image extension
 * (YouTube serves webp under a .jpg path depending on the sqp param), so the
 * caller can store it with a truthful extension and serve a correct content-type. */
export async function downloadStoryboardSheet(url: string): Promise<{ bytes: Buffer; ext: string }> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`storyboard sheet -> ${res.status}`);
  const ct = res.headers.get("content-type") ?? "";
  const ext = ct.includes("webp") ? "webp" : ct.includes("png") ? "png" : "jpg";
  return { bytes: Buffer.from(await res.arrayBuffer()), ext };
}
