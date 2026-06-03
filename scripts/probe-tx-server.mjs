import { fetchGermanTranscript } from "/app/packages/yt/src/transcripts.ts";
const t = await fetchGermanTranscript(process.argv[2] || "MdU2VD4wrbo");
if (!t) {
  console.log("no transcript");
  process.exit(0);
}
console.log(`lang=${t.lang} generated=${t.isGenerated} translated=${t.isTranslated} segments=${t.segments.length}`);
for (const s of t.segments.slice(0, 6)) console.log(`[${s.start.toFixed(1)}] ${s.text}`);
