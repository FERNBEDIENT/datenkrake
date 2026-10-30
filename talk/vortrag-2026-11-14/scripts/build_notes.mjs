// Renders deck/data/notizen.json into the printed speaker notes:
//   notizen-linus.md, notizen-jan.md, skript-gesamt.md (and a PDF of each, next to them)
//
//   NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules" node talk/vortrag-2026-11-14/scripts/build_notes.mjs [--no-pdf]
//
// Templates are resolved with the same deck/js/notes.js the presenter view uses. Paragraphs
// that depend on a creator ("nurWennDa") are printed with both variants, because the
// attendance can still change after printing. The slide order comes from the deck itself
// (Playwright opens index.html?print); without Playwright the slide files are parsed.
import fs from "node:fs";
import path from "node:path";
import { TALK, loadDeckJS, loadData, staticSlideList, serveDeck, loadPlaywright } from "./deck_node.mjs";

const args = new Set(process.argv.slice(2));
const { Fmt, Attendees, Notes } = loadDeckJS();
const { data, notes, anwesend } = loadData();
Attendees.init(anwesend, data.channels);
const room = Attendees.room(data);

const PART_TITLES = {
  start: "Start", raum: "Ein Blick in den Raum", videos: "01 Videos & Shorts", sprache: "02 Wie die Szene spricht",
  kommentare: "03 Kommentare", rhythmus: "04 Rhythmus", thumbnails: "05 Thumbnails & Titel", geld: "06 Geld & Produkte",
  experiment: "Selbstexperiment FERNBEDIENT", danke: "Danke + Fragen",
};
const PERSON = { jan: "Jan", linus: "Linus" };

const pw = loadPlaywright();

async function slideList() {
  if (pw) {
    const srv = await serveDeck();
    const browser = await pw.chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      await page.goto(srv.url + "index.html?print", { waitUntil: "load" });
      await page.waitForFunction(() => window.Deck && Deck.ready, null, { timeout: 30000 });
      await page.evaluate(() => Deck.ready);
      return await page.evaluate(() => Deck.list());
    } finally {
      await browser.close();
      await srv.close();
    }
  }
  console.warn("Playwright nicht gefunden: Reihenfolge aus den Folien-Dateien gelesen, PDFs entfallen.");
  return staticSlideList();
}

function firstSentence(t) {
  const m = /^(.+?[.!?…])(\s|$)/.exec(t);
  return m ? m[1] : t;
}
function lastSentence(t) {
  const parts = t.split(/(?<=[.!?…])\s+/);
  return parts[parts.length - 1];
}

const slides = await slideList();
const known = new Set(slides.map((s) => s.id));
const orphans = Object.keys(notes).filter((id) => !known.has(id));
if (orphans.length) console.warn("Notizen ohne Folie (stehen am Ende): " + orphans.join(", "));
const all = slides.concat(orphans.map((id) => ({ id, title: null, part: "danke", speaker: notes[id].sprecher || "beide", minutes: notes[id].minuten || 0, steps: 0, requires: [], orphan: true })));

const missingAll = new Set();
// skipped as the deck sees it (Deck.list), or from requires when the list was parsed statically
const isSkipped = (s) => (s.skipped != null ? s.skipped : (s.requires || []).some((k) => !Attendees.has(k)));
function block(s, number) {
  const e = Notes.entry(s.id, notes, data, room);
  const reqAbsent = (s.requires || []).filter((k) => !Attendees.has(k));
  const skippedHint = reqAbsent.length ? "wird übersprungen, solange " + reqAbsent.map((k) => Attendees.title(k)).join(", ") + " fehlt"
    : s.skipReason === "skip" ? "wird zurzeit übersprungen (skip der Folie)"
    : (s.requires || []).length ? "nur wenn " + s.requires.map((k) => Attendees.title(k)).join(", ") + " da" : "";
  if (!e) {
    return { md: `### ${number}. ${s.title || s.id}\n\n*${Notes.speakerName(s.speaker)} · ${s.type || ""} · ${Notes.minutes(s.minutes)}${skippedHint ? " · " + skippedHint : ""}*\n\n_(Noch keine Notiz.)_\n`, e: null };
  }
  e.missing.forEach((m) => missingAll.add(s.id + ": " + m));
  return { md: Notes.toMarkdown(e, { number, title: s.title || s.id, speaker: s.speaker, type: s.type, skippedHint }), e };
}
function speakerOf(s) {
  return (notes[s.id] && notes[s.id].sprecher) || s.speaker || "beide";
}
function minutesOf(list) {
  return list.reduce((a, s) => a + (s.minutes || 0), 0);
}

const stand = data.meta.snapshot_label || "noch kein Snapshot";
const generated = Fmt.stamp(new Date());
const intro = (title, who) =>
  `# ${title}\n\n` +
  `YouTube Mining · Gastspiel, 14. Nov. 2026${who ? " · " + who : ""}. Daten: ${stand}. ` +
  `Erzeugt ${generated} aus deck/data/notizen.json; Anwesenheit laut data/anwesend.json (${room.count()} von ${room.total()} Kanälen).\n\n` +
  `Absätze mit **[nur wenn … da]** gelten nur, wenn die Person im Raum ist; sonst gilt der Satz unter **Sonst:**.\n`;

// ---------- full script ----------
let n = 0;
const numbers = {};
all.forEach((s) => { numbers[s.id] = isSkipped(s) ? "–" : ++n; });

const outAll = [intro("Skript gesamt", "Linus & Jan")];
let lastPart = null;
for (const s of all) {
  if (s.part !== lastPart) {
    const inPart = all.filter((x) => x.part === s.part);
    const who = [...new Set(inPart.map(speakerOf))].map((w) => Notes.speakerName(w)).join(", ");
    outAll.push(`\n## ${PART_TITLES[s.part] || s.part} · ${who} · ${Notes.minutes(minutesOf(inPart))}\n`);
    lastPart = s.part;
  }
  outAll.push(block(s, numbers[s.id]).md);
}

// ---------- one file per speaker, with cue lines around each block ----------
function forPerson(who) {
  const out = [intro("Notizen " + PERSON[who], PERSON[who])];
  const mine = (s) => speakerOf(s) === who || speakerOf(s) === "beide";
  let i = 0;
  while (i < all.length) {
    if (!mine(all[i])) { i++; continue; }
    const start = i;
    while (i < all.length && mine(all[i])) i++;
    const blockSlides = all.slice(start, i);
    const before = all[start - 1];
    const after = all[i];
    out.push(`\n## ${PART_TITLES[blockSlides[0].part] || blockSlides[0].part} · ab Folie ${numbers[blockSlides[0].id]}\n`);
    if (before) {
      const b = Notes.entry(before.id, notes, data, room);
      const lastPara = b ? (b.absaetze.filter((p) => !p.cond).pop() || { text: "" }).text : "";
      const cue = [lastPara ? "„" + lastSentence(lastPara) + "“" : "", b && b.uebergabe ? b.uebergabe : ""].filter(Boolean).join(" ");
      out.push(`**Stichwort davor** (${Notes.speakerName(speakerOf(before))}, Folie ${numbers[before.id]} ${before.title || before.id}): ${cue || "–"}\n`);
    } else {
      out.push("**Du eröffnest den Vortrag.**\n");
    }
    for (const s of blockSlides) out.push(block(s, numbers[s.id]).md);
    if (after) {
      const a = Notes.entry(after.id, notes, data, room);
      const first = a && a.absaetze.find((p) => !p.cond);
      out.push(`**Danach** übernimmt ${Notes.speakerName(speakerOf(after))} mit Folie ${numbers[after.id]} ${after.title || after.id}${first ? ": „" + firstSentence(first.text) + "“" : "."}\n`);
    } else {
      out.push("**Ende des Vortrags.**\n");
    }
  }
  return out.join("\n");
}

const files = {
  "skript-gesamt.md": outAll.join("\n"),
  "notizen-linus.md": forPerson("linus"),
  "notizen-jan.md": forPerson("jan"),
};
for (const [f, md] of Object.entries(files)) {
  fs.writeFileSync(path.join(TALK, f), md.replace(/\n{3,}/g, "\n\n"), "utf8");
  console.log("geschrieben: " + f);
}
if (missingAll.size) console.warn("Fehlende Werte in den Notizen:\n  " + [...missingAll].join("\n  "));

// ---------- PDFs ----------
function mdToHtml(md) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(.+?)\*(?=[\s).,:;]|$)/g, "$1<em>$2</em>")
    .replace(/(^|\s)_(.+?)_(?=\s|$)/g, "$1<em>$2</em>")
    .replace(/\[\?([^\]]+)\]/g, '<span class="miss">[?$1]</span>')
    .replace(/\[([^\]?][^\]]*)\]/g, '<span class="cue">[$1]</span>');
  return md.split(/\n{2,}/).map((b) => {
    b = b.trim();
    if (!b) return "";
    const m = /^(#{1,3}) (.*)$/s.exec(b);
    if (m) return `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`;
    return `<p>${inline(b).replace(/\n/g, "<br>")}</p>`;
  }).join("\n");
}
async function writePdfs() {
  if (args.has("--no-pdf")) return;
  if (!pw) { console.warn("Keine PDFs: Playwright fehlt (NODE_PATH setzen, siehe README)."); return; }
  // fonts inline: a page made with setContent may not load file:// URLs
  const font = (w, f) => `@font-face{font-family:Roboto;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(TALK, "deck", "vendor", "roboto", f)).toString("base64")}) format("woff2")}`;
  const css = `${font(400, "Roboto-Regular.woff2")}${font(500, "Roboto-Medium.woff2")}${font(700, "Roboto-Bold.woff2")}
    @page{size:A4;margin:16mm 16mm 18mm}
    body{font-family:Roboto,sans-serif;font-size:12.5pt;line-height:1.45;color:#111}
    h1{font-size:20pt;margin:0 0 6pt} h2{font-size:15pt;margin:18pt 0 6pt;padding-top:6pt;border-top:1px solid #bbb;break-after:avoid}
    h3{font-size:13pt;margin:14pt 0 2pt;break-after:avoid} p{margin:0 0 7pt;orphans:3;widows:3}
    em{color:#555} .cue{color:#00668a;font-weight:500} .miss{color:#c00;font-weight:500} strong{font-weight:700}`;
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage();
    for (const [f, md] of Object.entries(files)) {
      await page.setContent(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>${css}</style></head><body>${mdToHtml(md)}</body></html>`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const pdf = path.join(TALK, f.replace(/\.md$/, ".pdf"));
      await page.pdf({ path: pdf, format: "A4", printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
        footerTemplate: '<div style="font-size:8pt;color:#777;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
      console.log("geschrieben: " + path.basename(pdf));
    }
  } finally {
    await browser.close();
  }
}
await writePdfs();
