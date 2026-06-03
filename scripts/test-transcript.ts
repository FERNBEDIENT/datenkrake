import { fetchGermanTranscript } from "../packages/yt/src/transcripts.js";

const id = process.argv[2] ?? "MdU2VD4wrbo";
const t = await fetchGermanTranscript(id);
if (!t) {
  console.log("no transcript");
  process.exit(0);
}
console.log(`video=${t.videoId} lang=${t.lang} generated=${t.isGenerated} translated=${t.isTranslated} segments=${t.segments.length}`);
console.log("--- first 6 segments ---");
for (const s of t.segments.slice(0, 6)) {
  console.log(`[${s.start.toFixed(1).padStart(7)}] ${s.text}`);
}
