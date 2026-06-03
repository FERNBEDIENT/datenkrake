const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const ANDROID_UA = "com.google.android.youtube/20.10.38 (Linux; U; Android 14)";

const ANDROID_CONTEXT = {
  client: {
    clientName: "ANDROID",
    clientVersion: "20.10.38",
    hl: "de",
    gl: "DE",
    androidSdkVersion: 34,
  },
};

export type TranscriptSegment = {
  text: string;
  start: number;
  duration: number;
};

export type Transcript = {
  videoId: string;
  lang: string;
  isGenerated: boolean;
  isTranslated: boolean;
  segments: TranscriptSegment[];
};

type CaptionTrack = {
  baseUrl: string;
  languageCode: string;
  vssId?: string;
  kind?: string;
  name?: { simpleText?: string; runs?: { text: string }[] };
  isTranslatable?: boolean;
};

type PlayerWithCaptions = {
  captions?: {
    playerCaptionsTracklistRenderer?: {
      captionTracks?: CaptionTrack[];
      translationLanguages?: { languageCode: string; languageName: { simpleText: string } }[];
    };
  };
};

async function fetchPlayerCaptions(videoId: string): Promise<PlayerWithCaptions> {
  const res = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": ANDROID_UA },
    body: JSON.stringify({ context: ANDROID_CONTEXT, videoId }),
  });
  if (!res.ok) throw new Error(`player(android) ${res.status}`);
  return (await res.json()) as PlayerWithCaptions;
}

function pickTrack(tracks: CaptionTrack[], preferred: string[]): { track: CaptionTrack; lang: string; isGenerated: boolean } | null {
  for (const lang of preferred) {
    const manual = tracks.find((t) => t.languageCode === lang && t.kind !== "asr");
    if (manual) return { track: manual, lang, isGenerated: false };
  }
  for (const lang of preferred) {
    const auto = tracks.find((t) => t.languageCode === lang && t.kind === "asr");
    if (auto) return { track: auto, lang, isGenerated: true };
  }
  return null;
}

function pickTranslationSource(tracks: CaptionTrack[]): CaptionTrack | null {
  const manual = tracks.find((t) => t.kind !== "asr" && t.isTranslatable);
  if (manual) return manual;
  return tracks.find((t) => t.isTranslatable) ?? null;
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
}

/** Parse old srv1 format: <text start="..." dur="...">text</text>, seconds. */
function parseSrv1(xml: string): TranscriptSegment[] {
  const out: TranscriptSegment[] = [];
  const re = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const start = parseFloat(m[1] ?? "0");
    const duration = parseFloat(m[2] ?? "0");
    const text = decodeXmlEntities((m[3] ?? "").replace(/<[^>]+>/g, "")).trim();
    if (!text) continue;
    out.push({ start, duration, text });
  }
  return out;
}

/** Parse srv3 format: <p t="MS" d="MS"><s>word</s>...</p>, milliseconds. */
function parseSrv3(xml: string): TranscriptSegment[] {
  const out: TranscriptSegment[] = [];
  const pRe = /<p\s+([^>]*?)>([\s\S]*?)<\/p>/g;
  let m: RegExpExecArray | null;
  while ((m = pRe.exec(xml)) !== null) {
    const attrs = m[1] ?? "";
    const inner = m[2] ?? "";
    const tMatch = /\bt="(\d+)"/.exec(attrs);
    const dMatch = /\bd="(\d+)"/.exec(attrs);
    if (!tMatch) continue;
    const start = parseInt(tMatch[1] ?? "0", 10) / 1000;
    const duration = dMatch ? parseInt(dMatch[1] ?? "0", 10) / 1000 : 0;
    const text = decodeXmlEntities(inner.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    if (!text) continue;
    out.push({ start, duration, text });
  }
  return out;
}

function parseTranscriptXml(body: string): TranscriptSegment[] {
  if (body.includes('format="3"') || body.includes("<p ")) return parseSrv3(body);
  return parseSrv1(body);
}

async function fetchTimedText(baseUrl: string, translateTo?: string): Promise<TranscriptSegment[]> {
  let url = baseUrl;
  if (translateTo) url += `&tlang=${encodeURIComponent(translateTo)}`;
  const res = await fetch(url, { headers: { "User-Agent": ANDROID_UA } });
  if (!res.ok) throw new Error(`timedtext ${res.status}`);
  const body = await res.text();
  return parseTranscriptXml(body);
}

/** Fetch a German transcript. Tries: manual de -> auto de -> manual en translated -> auto en translated -> any translated. */
export async function fetchGermanTranscript(videoId: string): Promise<Transcript | null> {
  const p = await fetchPlayerCaptions(videoId);
  const tracks = p?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  if (tracks.length === 0) return null;

  const pickedDe = pickTrack(tracks, ["de"]);
  if (pickedDe) {
    const segments = await fetchTimedText(pickedDe.track.baseUrl);
    return { videoId, lang: "de", isGenerated: pickedDe.isGenerated, isTranslated: false, segments };
  }

  const pickedEn = pickTrack(tracks, ["en", "en-US", "en-GB"]);
  if (pickedEn && pickedEn.track.isTranslatable) {
    const segments = await fetchTimedText(pickedEn.track.baseUrl, "de");
    return { videoId, lang: "de", isGenerated: pickedEn.isGenerated, isTranslated: true, segments };
  }

  const translatable = pickTranslationSource(tracks);
  if (translatable) {
    const segments = await fetchTimedText(translatable.baseUrl, "de");
    return {
      videoId,
      lang: "de",
      isGenerated: translatable.kind === "asr",
      isTranslated: true,
      segments,
    };
  }

  return null;
}
