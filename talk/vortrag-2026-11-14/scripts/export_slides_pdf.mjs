// Backup of the deck: every slide at its final reveal state, 1920×1080, as one PDF.
//
//   NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules" node talk/vortrag-2026-11-14/scripts/export_slides_pdf.mjs
//       → talk/vortrag-2026-11-14/folien-backup.pdf
//   … export_slides_pdf.mjs --png <dir>     every slide and every reveal state as PNG (for review)
//   … --all                                 include slides that are skipped with the current anwesend.json
//   … --out <file.pdf>                      other PDF path
//   … --firefox                             render with Firefox instead of Chromium
//
// Uses index.html?print: no animations, no live requests (snapshot values), "now" fixed to
// the snapshot time. Attendance comes from data/anwesend.json (a fresh browser has no toggles).
import fs from "node:fs";
import path from "node:path";
import { TALK, serveDeck, loadPlaywright } from "./deck_node.mjs";

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const pngDir = opt("--png");
const outPdf = opt("--out") || path.join(TALK, "folien-backup.pdf");
const includeSkipped = argv.includes("--all");

const pw = loadPlaywright();
if (!pw) {
  console.error("Playwright fehlt. Aufruf mit NODE_PATH auf ein node_modules mit playwright (siehe README).");
  process.exit(1);
}

const srv = await serveDeck();
const browser = await (argv.includes("--firefox") ? pw.firefox : pw.chromium).launch();
const problems = [];
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => problems.push("Seitenfehler: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") problems.push("Konsole: " + m.text()); });
  await page.goto(srv.url + "index.html?print", { waitUntil: "load" });
  await page.waitForFunction(() => window.Deck && Deck.ready, null, { timeout: 30000 });
  await page.evaluate(() => Deck.ready);
  const list = (await page.evaluate(() => Deck.list())).filter((s) => includeSkipped || !s.skipped);
  if (pngDir) fs.mkdirSync(pngDir, { recursive: true });
  const shots = [];
  let n = 0;
  for (const s of list) {
    n++;
    const steps = pngDir ? [...Array(s.steps + 1).keys()] : [s.steps];
    for (const st of steps) {
      await page.evaluate(([id, step]) => Deck.goto(id, step), [s.id, st]);
      await page.waitForTimeout(150);
      const buf = await page.screenshot({ type: "png" });
      if (pngDir) {
        const name = `${String(n).padStart(2, "0")}-${s.id}${s.steps ? "-" + st : ""}${s.skipped ? "-uebersprungen" : ""}.png`;
        fs.writeFileSync(path.join(pngDir, name), buf);
      }
      if (st === s.steps) shots.push(buf);
    }
    const errs = await page.evaluate((id) => Deck.errors[id] || null, s.id);
    if (errs) problems.push(`${s.id}: ${errs}`);
    const miss = await page.evaluate((id) => Deck.missing[id] || null, s.id);
    if (miss) problems.push(`${s.id}: Ersatzwert benutzt für ${miss.join(", ")}`);
  }
  // one page per slide
  const imgs = shots.map((b) => `<img src="data:image/png;base64,${b.toString("base64")}">`).join("");
  const pdfPage = await browser.newPage();
  await pdfPage.setContent(`<!DOCTYPE html><html><head><style>@page{size:1920px 1080px;margin:0}html,body{margin:0;background:#000}
    img{display:block;width:1920px;height:1080px;break-after:page}</style></head><body>${imgs}</body></html>`, { waitUntil: "load" });
  if (argv.includes("--firefox")) {
    console.warn("Mit --firefox entsteht kein PDF (Playwright kann mit Firefox keine PDFs schreiben), nur die PNGs.");
  } else {
    await pdfPage.pdf({ path: outPdf, width: "1920px", height: "1080px", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    console.log(`geschrieben: ${path.relative(process.cwd(), outPdf)} (${shots.length} Folien)`);
  }
  if (pngDir) console.log(`PNGs in ${pngDir}`);
} finally {
  await browser.close();
  await srv.close();
}
if (problems.length) {
  console.warn("Auffälligkeiten:\n  " + problems.join("\n  "));
}
