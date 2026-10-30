// Checks the speaker notes (deck/data/notizen.json) against deck-data.json and the slide files.
//
//   node talk/vortrag-2026-11-14/scripts/check_notes.mjs            # report, exit code 1 on problems
//   node talk/vortrag-2026-11-14/scripts/check_notes.mjs --words    # also words and minutes per slide
//
// What it checks:
// - every {{template}} resolves (text and „sonst“ of every paragraph, regie, uebergabe, methode)
//   for three attendance states: everyone present, data/anwesend.json, nobody present;
// - positional paths (rows.0, rows[0]) that can point at another row after a data refresh,
//   so they are listed; prefer rows[ch=…], series[year=…] (see deck/ENGINE.md, „Notes“);
// - notes without a slide, slides without a note, and sprecher/typ/minuten that differ from the slide;
// - spoken words per part against the planned minutes (130 words per minute, stage directions in
//   [brackets] not counted, nurWennDa paragraphs as the present or the absent variant).
// Needs no Playwright: the slide list is read from index.html and the slide files.
import fs from "node:fs";
import path from "node:path";
import { DECK, loadDeckJS, loadData, slideFiles } from "./deck_node.mjs";

const args = new Set(process.argv.slice(2));
const WPM = 130;
const { Attendees, Notes } = loadDeckJS();
const { data, notes, anwesend } = loadData();

// ---------- slides, read statically (part may be a constant like `var PART = "rhythmus"`) ----------
function slides() {
  const out = [];
  for (const rel of slideFiles()) {
    const src = fs.readFileSync(path.join(DECK, rel), "utf8");
    const partConst = (/\bvar\s+PART\s*=\s*["']([^"']+)["']/.exec(src) || [])[1];
    for (const b of src.split(/Deck\.slide\(\s*\{/).slice(1)) {
      const get = (k) => (new RegExp(`\\b${k}:\\s*["']([^"']+)["']`).exec(b) || [])[1];
      const id = get("id");
      if (!id) continue;
      const req = (/\brequires:\s*\[([^\]]*)\]/.exec(b) || [])[1] || "";
      out.push({
        id,
        part: get("part") || (/\bpart:\s*PART\b/.test(b) ? partConst : null) || "?",
        speaker: get("speaker") || "?",
        type: get("type") || "?",
        minutes: Number((/\bminutes:\s*([\d.]+)/.exec(b) || [])[1] || 0),
        requires: [...req.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]),
      });
    }
  }
  return out;
}

// ---------- attendance states ----------
function withPresence(fn) {
  const file = JSON.parse(JSON.stringify(anwesend || { channels: {} }));
  for (const [k, c] of Object.entries(file.channels || {})) if (k !== "fernbedient") c.present = fn(k, c);
  return file;
}
const STATES = {
  "alle da": withPresence(() => true),
  "anwesend.json": anwesend,
  "niemand da": withPresence(() => false),
};

// ---------- templates ----------
const TEMPLATE = /\{\{\s*([^}|]+?)\s*(?:\|\s*([\w]+)\s*)?\}\}/g;
function texts(n) {
  const out = [];
  (n.absaetze || []).forEach((a, i) => {
    if (typeof a === "string") out.push(["absatz " + (i + 1), a]);
    else {
      out.push(["absatz " + (i + 1), a.text || ""]);
      if (a.sonst) out.push(["absatz " + (i + 1) + " sonst", a.sonst]);
    }
  });
  [].concat(n.regie || []).forEach((r, i) => out.push(["regie " + (i + 1), r]));
  if (n.uebergabe) out.push(["uebergabe", n.uebergabe]);
  if (n.methode) out.push(["methode", n.methode]);
  return out;
}
const positional = (p) => /\.\d+(\.|$)|\[\s*\d+\s*\]/.test(p);

const problems = [];
const warnings = [];
const list = slides();
const ids = new Set(list.map((s) => s.id));
for (const id of Object.keys(notes)) if (!ids.has(id)) problems.push(`Notiz ohne Folie: ${id}`);
for (const s of list) {
  const n = notes[s.id];
  if (!n) { problems.push(`Folie ohne Notiz: ${s.id}`); continue; }
  if (n.sprecher !== s.speaker) problems.push(`${s.id}: sprecher ${n.sprecher}, Folie ${s.speaker}`);
  if (String(n.typ || "").toLowerCase() !== s.type) problems.push(`${s.id}: typ ${n.typ}, Folie ${s.type}`);
  if (n.minuten !== s.minutes) problems.push(`${s.id}: minuten ${n.minuten}, Folie ${s.minutes}`);
}

const missing = new Set();
const pos = new Set();
for (const [state, file] of Object.entries(STATES)) {
  Attendees.init(file, data.channels);
  const room = Attendees.room(data);
  for (const [id, n] of Object.entries(notes)) {
    for (const [where, t] of texts(n)) {
      for (const m of String(t).matchAll(TEMPLATE)) {
        const p = m[1];
        if (positional(p)) pos.add(`${id} (${where}): ${p}`);
        const v = Notes.resolvePath(p, data, room);
        if (v === undefined || v === null || (typeof v === "number" && !isFinite(v))) missing.add(`${id} (${where}, ${state}): [?${p}]`);
        else if (m[2] && Notes.format(v, m[2]).startsWith("[?|")) missing.add(`${id} (${where}): unbekannter Formatierer |${m[2]}`);
      }
    }
  }
}
for (const m of missing) problems.push(m);
for (const p of pos) warnings.push(`Pfad nach Position: ${p}`);

// ---------- words and minutes, attendance from anwesend.json ----------
Attendees.init(anwesend, data.channels);
const room = Attendees.room(data);
const countWords = (t) => String(t).replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const parts = [];
const byPart = {};
for (const s of list) {
  const e = Notes.entry(s.id, notes, data, room);
  if (!e) continue;
  const words = e.absaetze.reduce((a, p) => a + countWords(p.present ? p.text : p.sonst || ""), 0);
  const skipped = (s.requires || []).some((k) => !Attendees.has(k));
  if (!byPart[s.part]) { byPart[s.part] = { words: 0, minutes: 0 }; parts.push(s.part); }
  if (!skipped) { byPart[s.part].words += words; byPart[s.part].minutes += s.minutes; }
  if (args.has("--words")) {
    const long = words > s.minutes * WPM * 1.15 ? "  lang" : "";
    console.log(`${s.id.padEnd(20)} ${String(words).padStart(4)} Wörter  ${(words / WPM).toFixed(2).replace(".", ",")} von ${String(s.minutes).replace(".", ",")} Min.${skipped ? "  (übersprungen)" : ""}${long}`);
  }
}
console.log(`\nWörter je Teil (anwesend.json, ${WPM} Wörter je Minute, ohne Rate- und Lesepausen):`);
let tw = 0, tm = 0;
for (const p of parts) {
  const v = byPart[p];
  tw += v.words; tm += v.minutes;
  console.log(`  ${p.padEnd(12)} ${String(v.words).padStart(5)} Wörter  ${(v.words / WPM).toFixed(1).replace(".", ",")} von ${String(v.minutes).replace(".", ",")} Min.`);
}
console.log(`  ${"gesamt".padEnd(12)} ${String(tw).padStart(5)} Wörter  ${(tw / WPM).toFixed(1).replace(".", ",")} von ${String(tm).replace(".", ",")} Min.`);
console.log("  (Folien mit „requires“, deren Creator fehlt, sind nicht mitgezählt; Folien mit fehlenden Prod-Daten schon.)");

if (warnings.length) console.log("\nHinweise:\n  " + warnings.join("\n  "));
if (problems.length) {
  console.log("\nProbleme:\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("\nAlle Platzhalter lösen sich auf (alle da, anwesend.json, niemand da).");
