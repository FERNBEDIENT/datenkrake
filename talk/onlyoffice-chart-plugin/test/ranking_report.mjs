// The ranking as the panel shows it: the first 10 of "Empfohlen" and of three questions, each
// with its score, score words and the inputs of the score (ranking.py parts for audit charts,
// the app base for screenshots). For the report and for judging the weights.
//
//   node talk/onlyoffice-chart-plugin/test/ranking_report.mjs [question-id ...] > ranking.md
//
// Needs dist/index.json and dist/ranking_parts.json (build_index.py) and the app index of VM 100
// (APP_INDEX=<file> for a local copy).
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Model = require(path.join(ROOT, "plugin/scripts/model.js"));
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

const ix = read("dist/index.json");
const parts = read("dist/ranking_parts.json");
const curation = read("plugin/data/curation.json");
const questions = read("plugin/data/questions.json").questions;
let appIx = null;
if (process.env.APP_INDEX) appIx = JSON.parse(fs.readFileSync(process.env.APP_INDEX, "utf8"));
else {
  const r = spawnSync("ssh", ["ubuntu@62.176.249.203", "cat /var/lib/datenkrake-charts/public/app/index.json"], { maxBuffer: 64 << 20 });
  if (r.status === 0) appIx = JSON.parse(r.stdout.toString("utf8"));
}
const M = Model.prepare(ix, appIx, { curation });

// the same selection as app.js recommended() and renderQuestion()
function recommended() {
  const pinned = [], topics = [], seen = {};
  const min = M.weights.recommend_min === undefined ? -Infinity : M.weights.recommend_min;
  (curation.pinned || []).forEach((n) => { const c = M.byName[n]; if (c && !seen[c.family]) { pinned.push(c); seen[c.family] = true; } });
  const order = M.charts.slice().sort((a, b) => (b.rankScore - a.rankScore) || (a.ix - b.ix));
  ix.facets.topics.forEach((t) => {
    const c = order.find((x) => x.topic === t[0] && x.level !== "a" && !M.hidden[x.name] && !seen[x.family]);
    if (c && c.rankScore >= min) { topics.push(c); seen[c.family] = true; }
  });
  topics.sort((a, b) => b.rankScore - a.rankScore);
  const out = [];
  for (let i = 0; i < Math.max(pinned.length, topics.length); i++) {
    if (pinned[i]) out.push(pinned[i]);
    if (topics[i]) out.push(topics[i]);
  }
  return out;
}
function questionCards(q) {
  return (q.families || []).filter((k) => M.byFamily[k]).map((key) =>
    Model.bestMember(M, key, (c) => c.level === "g" || c.source !== "audit" || key.indexOf("m:") !== 0));
}

function inputs(c) {
  if (c.source !== "audit") {
    const W = M.weights;
    const curated = (c.words || []).includes("empfohlen");
    return `app_base ${W.app_base}` + (curated ? ` + app_curated ${W.app_curated}` : "") + (c.topic === "monitor" ? ` + app_monitor ${W.app_monitor}` : "");
  }
  const p = parts[c.name];
  if (!p) return "?";
  const nums = Object.entries(p.parts).filter(([k]) => !k.startsWith("_")).map(([k, v]) => `${k} ${v}`).join(" + ");
  const inp = p.parts._inputs && Object.keys(p.parts._inputs).length ? " · " + JSON.stringify(p.parts._inputs) : "";
  return nums + inp;
}

function table(title, list) {
  console.log(`\n### ${title}\n`);
  console.log("| # | Abbildung | Ebene | Score | Wörter | Eingaben |");
  console.log("|---|---|---|---:|---|---|");
  list.slice(0, 10).forEach((c, i) => {
    const label = (c.family.startsWith("m:") && c.metric && c.headline.indexOf(c.metric[1]) < 0 ? c.metric[1] + ": " : "") + c.headline;
    console.log(`| ${i + 1} | ${label.replace(/\|/g, "/")} (\`${c.name}\`) | ${c.source === "audit" ? ix.levels[c.level] : M.sourceLabel[c.source]} | ${c.rankScore.toFixed(2)} | ${(c.words || []).join(", ")} | ${inputs(c).replace(/\|/g, "/")} |`);
  });
}

console.log("## Ranking weights\n\n```json\n" + JSON.stringify(M.weights, null, 1) + "\n```");
table("Empfohlen", recommended());
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ["werbung-position", "wachstum", "sprache"];
ids.forEach((id) => {
  const q = questions.find((x) => x.id === id);
  if (q) table("Frage: " + q.label, questionCards(q));
});
