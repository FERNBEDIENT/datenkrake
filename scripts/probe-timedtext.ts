const body = {
  context: { client: { clientName: "ANDROID", clientVersion: "20.10.38", hl: "de", gl: "DE", androidSdkVersion: 34 } },
  videoId: "MdU2VD4wrbo",
};
const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
  method: "POST",
  headers: { "Content-Type": "application/json", "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)" },
  body: JSON.stringify(body),
});
const j: any = await r.json();
const tracks = j.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
console.log(`tracks: ${tracks.length}`);
for (const t of tracks) {
  console.log("baseUrl:", t.baseUrl.substring(0, 200));
}
const u = tracks[0]?.baseUrl;
if (u) {
  for (const fmt of ["", "&fmt=json3", "&fmt=srv3", "&fmt=vtt"]) {
    const res = await fetch(u + fmt, { headers: { "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)" } });
    const body = await res.text();
    console.log(`${fmt || "(default)"} -> ${res.status} ${body.length}b first200: ${body.slice(0,200).replace(/\n/g," ")}`);
  }
}
