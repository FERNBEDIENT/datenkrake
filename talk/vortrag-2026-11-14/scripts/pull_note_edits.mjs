// Copies the speaker-note edits saved online (deploy/notes) into deck/data/notizen.json.
//
//   node talk/vortrag-2026-11-14/scripts/pull_note_edits.mjs            take every online edit that differs
//   node talk/vortrag-2026-11-14/scripts/pull_note_edits.mjs --check    only list them; exit 1 if any (deploy.sh)
//   … --from <edits.json>                                               read the edits from a file, not over SSH
//   … --file <notizen.json>                                             merge into another file (for tests)
//
// The edits come from VM 102 over SSH (VORTRAG_HOST, VORTRAG_KEY as in deploy.sh). An online
// edit wins over the file. When the file's entry had changed as well since the edit began
// ("alt"), the old file text is kept in a backup next to the system temp dir and listed.
// Afterwards: check_notes.mjs, build_notes.mjs, commit, deploy.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DECK, loadDeckJS } from "./deck_node.mjs";

const argv = process.argv.slice(2);
const check = argv.includes("--check");
const fromIdx = argv.indexOf("--from");
const HOST = process.env.VORTRAG_HOST || "ubuntu@10.10.10.70";
const KEY = process.env.VORTRAG_KEY || path.join(os.homedir(), ".ssh", "id_colo_ed25519");
const fileIdx = argv.indexOf("--file");
const FILE = fileIdx >= 0 ? path.resolve(argv[fileIdx + 1]) : path.join(DECK, "data", "notizen.json");
const ORDER = ["sprecher", "typ", "minuten", "requires", "regie", "absaetze", "uebergabe", "methode"];

function readEdits() {
  if (fromIdx >= 0) return JSON.parse(fs.readFileSync(argv[fromIdx + 1], "utf8"));
  const r = spawnSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", HOST,
    "sudo cat /var/lib/vortrag-notes/edits.json 2>/dev/null || echo '{}'"], { encoding: "utf8" });
  if (r.status !== 0) {
    console.error("Konnte die Online-Notizen nicht holen (" + HOST + "): " + (r.stderr || r.error || "").toString().trim());
    process.exit(2);
  }
  return JSON.parse(r.stdout || "{}");
}

const { Notes } = loadDeckJS();
const file = JSON.parse(fs.readFileSync(FILE, "utf8"));
const raw = readEdits();
const edits = raw.edits || raw;

const changes = [];
for (const id of Object.keys(edits).sort()) {
  const ed = edits[id];
  const state = Notes.editState(file[id], ed);
  if (state === "drin") continue;
  changes.push({ id, ed, state });
}

if (!changes.length) {
  console.log("Keine Online-Änderungen, die noch nicht in notizen.json stehen.");
  process.exit(0);
}
for (const c of changes) {
  const who = c.ed.by ? c.ed.by.split("@")[0] : "?";
  console.log(`${c.id.padEnd(22)} ${c.state === "alt" ? "Datei hatte sich auch geändert" : "neu"} · ${c.ed.at || "?"} · ${who}`);
}
if (check) {
  console.log(`\n${changes.length} Notiz(en) wurden online geändert und stehen noch nicht in notizen.json.` +
    "\nErst holen: node talk/vortrag-2026-11-14/scripts/pull_note_edits.mjs");
  process.exit(1);
}

const backup = {};
for (const c of changes) {
  if (c.state === "alt") backup[c.id] = file[c.id];
  const merged = Object.assign({}, file[c.id] || {}, { regie: c.ed.regie || [], absaetze: c.ed.absaetze || [] });
  if (!merged.regie.length) delete merged.regie;
  const out = {};
  for (const k of ORDER) if (k in merged) out[k] = merged[k];
  for (const k of Object.keys(merged)) if (!(k in out)) out[k] = merged[k];
  if (!file[c.id]) console.log(`  ${c.id}: neue Notiz ohne sprecher/typ/minuten, bitte in notizen.json ergänzen`);
  file[c.id] = out;
}
fs.writeFileSync(FILE, JSON.stringify(file, null, 2) + "\n");
console.log(`\n${changes.length} Notiz(en) in ${path.relative(process.cwd(), FILE)} übernommen.`);
if (Object.keys(backup).length) {
  const bak = path.join(os.tmpdir(), "notizen-vor-pull-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
  fs.writeFileSync(bak, JSON.stringify(backup, null, 2) + "\n");
  console.log("Die alten Dateifassungen der Folien mit „Datei hatte sich auch geändert“: " + bak);
}
console.log("Weiter: check_notes.mjs, build_notes.mjs, committen, deploy.sh.");
