// Writes the slide list as it actually runs: id, part, speaker, type, minutes, reveal steps,
// requires/skip and the rendered headline at the final step, with the attendees from
// data/anwesend.json and the snapshot data (print mode, no live requests).
//
//   NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules" node talk/vortrag-2026-11-14/scripts/outline_from_deck.mjs > outline.md
import { serveDeck, loadPlaywright } from "./deck_node.mjs";

const pw = loadPlaywright();
if (!pw) {
  console.error("Playwright fehlt. Aufruf mit NODE_PATH auf ein node_modules mit playwright (siehe README).");
  process.exit(1);
}
const srv = await serveDeck();
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(srv.url + "index.html?print", { waitUntil: "load" });
await page.evaluate(() => Deck.ready);

const list = await page.evaluate(() => Deck.list());
const TYPE = { zusammenhang: "Z", schaufenster: "S", kapitel: "K", titel: "T" };
const fmtMin = (m) => String(m).replace(".", ",");
const rows = [];
let n = 0;
for (const s of list) {
  let headline = "";
  if (!s.skipped) {
    await page.evaluate(([id, st]) => Deck.goto(id, st), [s.id, s.steps]);
    headline = await page.evaluate(() => {
      const h = document.querySelector(".deck-layer:last-of-type .ha-headline") || document.querySelector(".ha-headline");
      if (!h) return "";
      // Guess slides keep question and answer in the headline and fade one out: take only visible text.
      const visible = (el) => {
        for (let e = el; e && e !== h.parentElement; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
        }
        return true;
      };
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      let text = "";
      for (let t = walker.nextNode(); t; t = walker.nextNode()) if (visible(t.parentElement)) text += t.textContent;
      return text.replace(/\s+/g, " ").trim();
    });
  }
  n += s.skipped ? 0 : 1;
  const cond = [s.requires.length ? "requires " + s.requires.join(", ") : "", s.skipped ? "übersprungen (" + s.skipReason + ")" : ""]
    .filter(Boolean).join("; ");
  rows.push(`| ${s.index + 1} | \`${s.id}\` | ${s.part} | ${s.speaker} | ${fmtMin(s.minutes)} | ${TYPE[s.type] || s.type} | ${s.steps} | ${headline.replace(/\|/g, "\\|")} | ${cond} |`);
}
const total = list.reduce((a, s) => a + (s.minutes || 0), 0);
const shown = list.filter((s) => !s.skipped).reduce((a, s) => a + (s.minutes || 0), 0);
console.log("| # | ID | Teil | Wer | Min. | Typ | Reveals | Überschrift (Ende, Standard-Anwesenheit) | Bedingung |");
console.log("|---|---|---|---|---|---|---|---|---|");
console.log(rows.join("\n"));
console.log(`\n${list.length} Folien, davon ${n} mit der Standard-Anwesenheit sichtbar; geplant ${fmtMin(Math.round(total * 100) / 100)} Min., ohne übersprungene ${fmtMin(Math.round(shown * 100) / 100)} Min.`);
await browser.close();
await srv.close();
