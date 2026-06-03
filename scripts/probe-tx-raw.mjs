const body = {
  context: { client: { clientName: "ANDROID", clientVersion: "20.10.38", hl: "de", gl: "DE", androidSdkVersion: 34 } },
  videoId: process.argv[2] || "MdU2VD4wrbo",
};
const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
  method: "POST",
  headers: { "Content-Type": "application/json", "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)" },
  body: JSON.stringify(body),
});
const j = await r.json();
const tracks = j?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
console.log(`tracks: ${tracks.length}`);
if (!tracks[0]) process.exit(0);
console.log("baseUrl:", tracks[0].baseUrl);
const t = await fetch(tracks[0].baseUrl, { headers: { "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)" } });
const text = await t.text();
console.log(`status: ${t.status}  bytes: ${text.length}`);
console.log("--- first 400 chars ---");
console.log(text.slice(0, 400));
