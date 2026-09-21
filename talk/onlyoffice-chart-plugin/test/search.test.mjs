// Search, chips, families and question lists against the real index, without a browser.
//
//   node talk/onlyoffice-chart-plugin/test/search.test.mjs
//
// Reads dist/index.json (build_index.py) and the live app index from VM 100 over ssh
// (APP_INDEX=<file> to use a local copy instead). Exit code 1 on any failed check.
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const require = createRequire(import.meta.url);
const Model = require(path.join(ROOT, "plugin/scripts/model.js"));
const Search = require(path.join(ROOT, "plugin/scripts/search.js"));
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

function appIndex() {
  if (process.env.APP_INDEX) return readJson(process.env.APP_INDEX);
  const r = spawnSync("ssh", [process.env.DEPLOY_HOST || "ubuntu@62.176.249.203", "cat /var/lib/datenkrake-charts/public/app/index.json"],
    { maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error("app index over ssh failed: " + r.stderr);
  return JSON.parse(r.stdout.toString("utf8"));
}

let failed = 0, passed = 0;
function check(name, ok, detail) {
  if (ok) passed++; else failed++;
  console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  — " + detail : ""));
}

const ix = readJson(path.join(ROOT, "dist/index.json"));
const vocab = readJson(path.join(ROOT, "plugin/data/synonyms.json"));
const curation = readJson(path.join(ROOT, "plugin/data/curation.json"));
const questions = readJson(path.join(ROOT, "plugin/data/questions.json"));

let t = Date.now();
const M = Model.prepare(ix, appIndex(), { curation });
const S = Search.build(M, vocab);
const buildMs = Date.now() - t;
console.log(`model: ${M.charts.length} charts, ${Object.keys(M.byFamily).length} families, build ${buildMs} ms, ${S.wordList.length} words`);

const run = (q, filters, opts) => Search.run(S, q, filters || {}, opts || {});
const fams = (r) => Search.families(r.results);

// ---- 1. simon42 werbung
{
  const r = run("simon42 werbung");
  const chip = r.parsed.chips.find((c) => c.type === "channel");
  check("simon42 becomes a channel chip", chip && chip.value === "simon42", JSON.stringify(r.parsed.chips.map((c) => c.id)));
  check("werbung is searched as text with synonyms", r.parsed.tokens.length === 1 && r.parsed.also.includes("sponsor"), "also: " + r.parsed.also.join(", "));
  const first = r.results.slice(0, 5);
  check("the first results are charts of simon42", first.length === 5 && first.every((c) => c.channel && c.channel[0] === "simon42"),
    first.map((c) => c.name).join(", "));
  const adish = (c) => c.topic === "ads" || /werb|sponsor/i.test(c.headline + " " + (c.metric ? c.metric[1] : ""));
  check("and they are about advertising", first.length > 0 && first.slice(0, 3).every(adish), first.slice(0, 3).map((c) => c.headline).join(" | "));
  const ex = Search.explain(S, first[0], r.parsed);
  const hl = Search.highlight(first[0].claim || first[0].headline, ex.needles);
  check("the match is explained", ex.needles.length > 0, JSON.stringify(ex) + " " + JSON.stringify(hl.filter((s) => s[1])));
}

// ---- 2. Werbeblöcke, typo
{
  const r = run("Werbeblöcke");
  const keys = fams(r).slice(0, 6).map((f) => f.key);
  check("Werbeblöcke finds the ad position family", keys.includes("m:video_ad_segments__position_density") || keys.includes("v:werbung"), keys.join(", "));
  const r2 = run("Wiedergabeintensitat");
  const k2 = fams(r2).slice(0, 6).map((f) => f.key);
  check("Wiedergabeintensitat finds the replay family", k2.includes("m:video_heatmap__retention_profile") || k2.includes("v:wiedergabe"), k2.join(", "));
  const r3 = run("Wiedergabeintensität");
  check("typo query and exact query agree on the first family", fams(r3)[0] && fams(r2)[0] && fams(r3)[0].key === fams(r2)[0].key);
  const r4 = run("Sprechtmpo");
  check("one-letter typo (Sprechtmpo) is accepted", r4.parsed.typos.includes("sprechtempo") && r4.results.length > 0, "typos: " + r4.parsed.typos.join(","));
  const r5 = run("Wiedergabeintensitat");
  const withHit = r5.results.slice(0, 20).filter((c) => {
    const ex = Search.explain(S, c, r5.parsed);
    return Search.highlight(c.claim || c.headline, ex.needles).some((s) => s[1]) ||
      Search.highlight(c.headline, ex.needles).some((s) => s[1]);
  });
  check("each of the first 20 results shows a highlighted match", withHit.length === Math.min(20, r5.results.length), withHit.length + "/" + Math.min(20, r5.results.length));
}

// ---- 3. families
{
  const members = M.byFamily["m:analysis_video__wordsPerMinute"] || [];
  const channels = new Set(members.filter((c) => c.level === "c").map((c) => c.channel[0]));
  check("Sprechtempo is one family with an all-channel member and per-channel members",
    members.some((c) => c.level === "g") && channels.size >= 40, members.length + " members, " + channels.size + " channels");
  const r = run("Sprechtempo");
  const cards = fams(r).filter((f) => f.key === "m:analysis_video__wordsPerMinute");
  check("it appears as exactly one card", cards.length === 1 && cards[0].members.length === members.length, cards.length + " cards");
  const r2 = run("c't sprechtempo");
  check("c't becomes the ct3003 chip", r2.parsed.chips.some((c) => c.value === "ct3003"), JSON.stringify(r2.parsed.chips.map((c) => c.id)));
  const card = fams(r2).find((f) => f.key === "m:analysis_video__wordsPerMinute");
  check("with the chip the family card shows the ct3003 member", card && card.best.channel && card.best.channel[0] === "ct3003", card && card.best.name);
  const r3 = run("große kanäle aufrufe");
  check("große kanäle becomes a group chip", r3.parsed.chips.some((c) => c.value === "grp_size:size_over100k"));
  const r4 = run("grafana video aufrufe");
  check("level and source words become chips", r4.parsed.chips.some((c) => c.type === "source") && r4.parsed.chips.some((c) => c.type === "level"));
  const app = M.byFamily["app:c/uberblick/abonnenten-verlauf"] || [];
  check("app channel charts group into one family", app.length >= 40, app.length + " members");
}

// ---- 4. questions and curation
{
  const missing = [];
  questions.questions.forEach((q) => q.families.forEach((f) => { if (!M.byFamily[f]) missing.push(q.id + ": " + f); }));
  check("every family named in questions.json exists", missing.length === 0, missing.join("; "));
  const pins = curation.pinned.filter((n) => !M.byName[n]);
  check("every pinned chart exists", pins.length === 0, pins.join(", "));
  const appF = (curation.app_families || []).filter((f) => !M.byFamily[f]);
  check("every curated app family exists", appF.length === 0, appF.join(", "));
}

// ---- 5. filters (the checks of the first build, on the shared code)
{
  const all = run("");
  const c = M.charts.filter((x) => x.level !== "a" && !M.hidden[x.name]).length;
  check("empty search without filters lists every current chart", all.results.length === c, all.results.length + " vs " + c);
  const lv = run("", { level: "c" });
  check("level filter", lv.results.every((x) => x.level === "c") && lv.results.length === all.counts.level.c, lv.results.length + " vs count " + all.counts.level.c);
  const ch = run("", { level: "all", channel: "simon42" });
  check("channel filter", ch.results.length > 0 && ch.results.every((x) => x.channel && x.channel[0] === "simon42"));
  const both = run("aufrufe", { level: "c", channel: "simon42" });
  const manual = run("aufrufe", { level: "c" }).results.filter((x) => x.channel[0] === "simon42").length;
  check("filters combine", both.results.length === manual, both.results.length + " vs " + manual);
  const src = run("", { source: "grafana" });
  check("source filter and its count", src.results.length === all.counts.source.grafana && src.results.every((x) => x.source === "grafana"));
  const minn = run("", { minn: "1000" });
  check("minimum data points", minn.results.every((x) => x.n >= 1000) && minn.results.length === all.counts.minn["1000"]);
  check("value \"\" means no restriction", run("", { topic: "" }).results.length === all.results.length);
  const noHit = run("zzzqqqxxx");
  check("nonsense finds nothing", noHit.results.length === 0);
}

// ---- 6. timing: the search itself must leave room for painting inside 50 ms
{
  const qs = ["simon42 werbung", "Werbeblöcke", "Wiedergabeintensitat", "sprechtempo große kanäle", "a", "aufrufe verlauf video", ""];
  const times = [];
  for (const q of qs) {
    const ms = [];
    for (let i = 0; i < 15; i++) { const t0 = performance.now(); run(q); ms.push(performance.now() - t0); }
    ms.sort((a, b) => a - b);
    times.push([q, ms[7]]);
  }
  const worst = Math.max(...times.map((x) => x[1]));
  check("median search time per query under 25 ms", worst < 25, times.map(([q, m]) => `"${q}" ${m.toFixed(1)} ms`).join(", "));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
