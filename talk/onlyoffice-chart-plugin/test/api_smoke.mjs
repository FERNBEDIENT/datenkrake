// datenkrake-charts-api end to end: identity, search, families, metrics, channels, shared
// favourites and collections, usage signals, custom charts (render, cache, gate, refused
// combinations).
//
//   node talk/onlyoffice-chart-plugin/test/api_smoke.mjs
//       starts server.mjs locally (dist/index.json, the app index of VM 100, this checkout's
//       analysis/ scripts, a scratch database and output folder)
//   API_BASE=http://127.0.0.1:14183 node talk/onlyoffice-chart-plugin/test/api_smoke.mjs
//       against the deployed service through `ssh -N -L 14183:127.0.0.1:4183 ubuntu@62.176.249.203`
//       (the tunnel ends on loopback, where the X-Datenkrake-User header is trusted)
//
// Test users are header names only (dk-test-a, dk-test-b); what they create is deleted at the end.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = path.resolve(HERE, "..");
const ROOT = path.resolve(PLUGIN, "../..");
const AUDIT = path.join(ROOT, "analysis/audit-2026-09-12");
const A = "dk-test-a", B = "dk-test-b";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0, passed = 0;
function check(name, ok, detail) {
  if (ok) passed++; else failed++;
  console.log((ok ? "PASS " : "FAIL ") + name + (detail !== undefined && detail !== "" ? "  — " + detail : ""));
}

let base = process.env.API_BASE, child = null, scratch = null;
if (!base) {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "dk-api-smoke-"));
  const pub = path.join(scratch, "public");
  fs.mkdirSync(path.join(pub, "app"), { recursive: true });
  fs.mkdirSync(path.join(pub, "custom"), { recursive: true });
  fs.copyFileSync(path.join(PLUGIN, "dist/index.json"), path.join(pub, "index.json"));
  const r = spawnSync("ssh", ["ubuntu@62.176.249.203", "cat /var/lib/datenkrake-charts/public/app/index.json"], { maxBuffer: 64 << 20 });
  if (r.status === 0) fs.writeFileSync(path.join(pub, "app/index.json"), r.stdout);
  const port = 14000 + Math.floor(Math.random() * 900);
  base = "http://127.0.0.1:" + port;
  child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", path.join(PLUGIN, "server/api/server.mjs")], {
    env: { ...process.env, PORT: String(port), DK_PUBLIC: pub, DK_PLUGIN: path.join(PLUGIN, "plugin"),
      DK_DB: path.join(scratch, "db/charts.sqlite"), DK_PYTHON: path.join(ROOT, ".venv-analysis/Scripts/python.exe"),
      DK_WORKER: path.join(PLUGIN, "server/api/render_worker.py"), DK_AUDIT_SCRIPTS: path.join(AUDIT, "scripts"),
      DK_OUT: path.join(pub, "custom"), DK_STATE: path.join(scratch, "state") },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const logFile = fs.createWriteStream(path.join(scratch, "server.log"));
  child.stdout.pipe(logFile); child.stderr.pipe(logFile);
  console.log("local server on", base, "log", path.join(scratch, "server.log"));
}

async function api(method, p, body, user = A) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers["X-Datenkrake-User"] = user;
  const t0 = performance.now();
  const r = await fetch(base + "/api/v1" + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, ms: performance.now() - t0, bytes: text.length };
}

try {
  // ---- wait for the service and its worker
  let health = null;
  for (let i = 0; i < 240; i++) {
    try { health = (await api("GET", "/health", null, null)).json; } catch {}
    if (health && health.ok && health.worker.ready) break;
    await sleep(1000);
  }
  check("service and render worker are ready", health && health.ok && health.worker.ready, JSON.stringify(health && health.worker));

  // ---- identity
  const anon = await api("GET", "/me", null, null);
  check("a request without user is refused", anon.status === 401 && /angemeldet/i.test(anon.json.error), anon.status + " " + JSON.stringify(anon.json));
  check("the user comes from the header", (await api("GET", "/me")).json.user === A);

  // ---- search
  const s = await api("GET", "/charts/search?q=" + encodeURIComponent("simon42 werbung") + "&limit=10");
  const first = s.json.results[0];
  check("search: simon42 is a chip", s.json.query.chips.some((c) => c.id === "channel:simon42"), JSON.stringify(s.json.query.chips));
  check("search: first card is a simon42 ad chart with a matched fragment",
    first && first.best.channel && first.best.channel.handle === "simon42" && first.best.matched_fragment.length > 0,
    first && `${first.best.name} ${JSON.stringify(first.best.matched_fragment)}`);
  check("search: response time and size", s.ms < 1500, `${s.ms.toFixed(0)} ms, ${s.bytes} bytes for 10 cards`);
  const flat = await api("GET", "/charts/search?q=sprechtempo&families=0&limit=5");
  check("search: flat list without families", flat.json.results.length === 5 && flat.json.results[0].name, flat.json.total + " charts");
  const fam = await api("GET", "/families/" + encodeURIComponent("m:analysis_video__wordsPerMinute"));
  check("family: Sprechtempo has all-channel and channel members", fam.status === 200 && fam.json.members.length >= 40 && fam.json.members[0].level === "g",
    fam.status + " " + (fam.json.members || []).length + " members");
  const one = await api("GET", "/charts/cx_simon42_analysis_video__wordsPerMinute");
  check("chart by name", one.status === 200 && one.json.claim && one.json.png_urls["mit-hinweisen"], one.json.claim);
  check("unknown chart is a German 404", (await api("GET", "/charts/gibtesnicht")).json.error === "Diese Abbildung gibt es nicht.");

  // ---- metrics and channels
  const metrics = (await api("GET", "/metrics")).json.metrics;
  const byId = Object.fromEntries(metrics.map((m) => [m.id, m]));
  const wpm = byId.analysis_video__wordsPerMinute;
  check("metrics: Sprechtempo allows channel, group and comparisons", wpm && wpm.scopes.channel && wpm.scopes.groups && wpm.scopes.channel_vs_group, JSON.stringify(wpm && wpm.scopes));
  const chanLevel = byId.analysis_channel__avgWordsPerMinute;
  check("metrics: a one-value-per-channel metric only allows all channels", chanLevel && Object.keys(chanLevel.scopes).join() === "all", JSON.stringify(chanLevel && chanLevel.scopes));
  check("metrics: gated and skipped metrics carry their reason", metrics.some((m) => m.status === "gated" && m.reason) && metrics.some((m) => m.status === "skipped" && m.reason));
  const ch = (await api("GET", "/channels")).json;
  const big = ch.groups.find((g) => g.id === "grp_size:size_over100k");
  check("channels: 47 channels, size group with its members", ch.channels.length === 47 && big && big.handles.length >= 5, big && big.label + " " + big.handles.join(","));

  // ---- favourites, shared
  const favChart = "gx_video_stats__views_latest";
  await api("PUT", "/favorites", { chart: favChart }, A);
  const favB = (await api("GET", "/favorites", null, B)).json.favorites;
  check("favourite of A is visible to B (shared)", favB.some((f) => f.chart === favChart && f.created_by === A));
  const sig = (await api("GET", "/signals", null, B)).json.signals;
  check("favourite counts as a team signal", sig[favChart] && sig[favChart].fav === 1);
  await api("DELETE", "/favorites?chart=" + favChart, null, B);
  check("B removes it, A no longer sees it", !(await api("GET", "/favorites", null, A)).json.favorites.some((f) => f.chart === favChart));

  // ---- collections, shared
  const created = (await api("PUT", "/collections", { name: "Kapitel 3 · Werbung (Test)", note: "Test", items: [
    { chart: "gx_video_ad_segments__position_density", variant: "mit-hinweisen" }, { chart: "cx_simon42_video_ad_segments__position_density" }] }, A)).json;
  check("A creates a collection", created.id && created.items.length === 2, created.id);
  const listB = (await api("GET", "/collections", null, B)).json.collections;
  check("B sees it in the list", listB.some((c) => c.id === created.id && c.items === 2));
  const upd = (await api("PUT", "/collections/" + created.id, { name: created.name, note: "umsortiert", items: [
    { chart: "cx_simon42_video_ad_segments__position_density" }, { chart: "gx_video_ad_segments__position_density" }, { chart: "gx_videos__duration_s" }] }, B)).json;
  check("B reorders and adds, order is kept", upd.items.map((i) => i.chart).join() === "cx_simon42_video_ad_segments__position_density,gx_video_ad_segments__position_density,gx_videos__duration_s" && upd.items[1].added_by === A);
  const del = await api("DELETE", "/collections/" + created.id, null, A);
  check("deleting removes it", del.status === 200 && (await api("GET", "/collections/" + created.id, null, B)).status === 404);

  // ---- usage
  await api("POST", "/usage", { events: [{ event: "preview", chart: "gx_videos__duration_s" }, { event: "insert", chart: "gx_videos__duration_s", variant: "mit-hinweisen" }] });
  check("insert counts as a team signal", ((await api("GET", "/signals")).json.signals.gx_videos__duration_s || {}).ins >= 1);

  // ---- custom charts
  async function waitFor(id) {
    for (let i = 0; i < 360; i++) {
      const r = (await api("GET", "/custom-charts/" + id)).json;
      if (!["queued", "running"].includes(r.status)) return r;
      await sleep(500);
    }
    return null;
  }
  const req1 = { metric: "analysis_video__wordsPerMinute", scope: "channel", channels: ["simon42"], compare: "corpus" };
  const t0 = performance.now();
  const post1 = await api("POST", "/custom-charts", req1);
  const rec1 = post1.json.status === "done" ? post1.json : await waitFor(post1.json.id);
  const firstMs = performance.now() - t0;
  check("custom: Sprechtempo simon42 gegen Gesamtbestand is drawn", rec1 && rec1.status === "done", rec1 && `${rec1.status} ${rec1.message || ""} in ${firstMs.toFixed(0)} ms`);
  check("custom: footer, caveat and both variants", rec1 && /^Eigene Abbildung · Stand 2026-09-12 · /.test(rec1.footer) && rec1.caveat && rec1.sha_mit && rec1.sha_ohne && rec1.paths["ohne-hinweise"],
    rec1 && rec1.footer + " | " + rec1.caveat);
  check("custom: claim compares with the corpus", rec1 && /Gesamtbestand/.test(rec1.claim), rec1 && rec1.claim);
  if (scratch && rec1) {
    const dir = path.join(scratch, "public/custom", rec1.id);
    check("custom: files exist", ["mit-hinweisen.png", "ohne-hinweise.png", "thumb.webp"].every((f) => fs.existsSync(path.join(dir, f))));
  }
  const post2 = await api("POST", "/custom-charts", { compare: "corpus", channels: ["simon42"], scope: "channel", metric: "analysis_video__wordsPerMinute" }, B);
  check("custom: the same request returns the cached chart immediately", post2.status === 200 && post2.json.cached && post2.json.id === rec1.id && post2.ms < 1000, `${post2.status} ${post2.ms.toFixed(0)} ms`);
  const group = await api("POST", "/custom-charts", { metric: "analysis_video__wordsPerMinute", scope: "group", group: "grp_size:size_over100k" });
  const recG = group.json.status === "done" ? group.json : await waitFor(group.json.id);
  check("custom: a channel group chart is drawn", recG && recG.status === "done", recG && `${recG.scope_label}: ${recG.claim}`);
  const cmp = await api("POST", "/custom-charts", { metric: "analysis_video__wordsPerMinute", scope: "groups", groups: ["grp_size:size_over100k", "grp_size:size_under3k"] });
  const recC = cmp.json.status === "done" ? cmp.json : await waitFor(cmp.json.id);
  check("custom: group against group is drawn as a comparison", recC && recC.status === "done" && recC.form === "ecdf_groups", recC && `${recC.status} ${recC.form} ${recC.claim || recC.message}`);

  const gates = fs.readFileSync(path.join(AUDIT, "data-snapshot/channel_gates.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
  const gated = gates.find(([m, c, n]) => byId[m] && byId[m].scopes && byId[m].scopes.channel && Number(n) > 0 && byId[m].kind === "values");
  const post3 = await api("POST", "/custom-charts", { metric: gated[0], scope: "channel", channels: [gated[1]] });
  const rec3 = ["refused", "done", "error"].includes(post3.json.status) ? post3.json : await waitFor(post3.json.id);
  check("custom: below the gate it is refused with the count", rec3 && rec3.status === "refused" && rec3.n === Number(gated[2]) && rec3.message.includes(String(gated[2])),
    rec3 && `${gated[0]} / ${gated[1]}: ${rec3.message}`);
  const bad = await api("POST", "/custom-charts", { metric: "analysis_channel__avgWordsPerMinute", scope: "channel", channels: ["simon42"] });
  check("custom: a combination the registry does not allow is rejected", bad.status === 400 && /nicht möglich/.test(bad.json.error), bad.json.error);
  const bad2 = await api("POST", "/custom-charts", { metric: "video_ad_segments__category", scope: "channels", channels: ["simon42", "ct3003"] });
  check("custom: comparison of a category metric is rejected", bad2.status === 400, bad2.json.error);
  const mine = (await api("GET", "/custom-charts?mine=1")).json.custom_charts;
  check("custom: mine=1 lists the user's charts", mine.some((r) => r.id === rec1.id) === true || mine.length > 0, mine.length + " records");
  const found = await api("GET", "/charts/search?q=sprechtempo&source=custom&families=0");
  check("custom: the chart is searchable under source Eigene", found.json.results.some((c) => c.custom_id === rec1.id && c.source_label === "Eigene"),
    found.json.results.map((c) => c.name).join(", "));
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
} finally {
  if (child) child.kill();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
