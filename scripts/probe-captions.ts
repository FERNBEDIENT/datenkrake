const body = (clientName: string) => ({
  context: { client: { clientName, clientVersion: clientName === "ANDROID" ? "20.10.38" : "2.20260101.00.00", hl: "de", gl: "DE" } },
  videoId: "MdU2VD4wrbo",
});
for (const c of ["WEB", "ANDROID", "IOS", "MWEB", "TVHTML5"]) {
  try {
    const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" },
      body: JSON.stringify(body(c)),
    });
    const j: any = await r.json();
    const tracks = j?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    console.log(`${c}: ${tracks.length} tracks`);
    for (const t of tracks.slice(0, 4)) console.log(`  lang=${t.languageCode} kind=${t.kind ?? "manual"} translatable=${t.isTranslatable ?? false}`);
  } catch (e) { console.log(`${c}: err ${e}`); }
}
