// Phase 2 in the real editor: the custom-chart form, rendering, inserting, the cache, a channel
// group, source "Eigene" in search and families, re-opening by double-click, the gate, and
// combinations the registry does not allow.
//
//   LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/custom.mjs
import path from "node:path";
import { createUsers, deleteUsers, openBrowser, login, uploadDeck, openEditor, openPanel, waitApi, deckContents,
  closePanel, doubleClickOle, panelFrame, checker, sleep, OUT, ROOT } from "./harness.mjs";

const check = checker();
const DECK = path.join(ROOT, "../out/CCC-Talk-v1.pptx");
const users = createUsers([{ key: "d", group: true }]);
let s = null;

const shot = async (frame, name) => (await frame.frameElement()).screenshot({ path: path.join(OUT, name + ".png") });
const text = (frame, sel) => frame.$eval(sel, (e) => e.textContent).catch(() => "");

async function pickMetric(panel, query, rx) {
  await panel.fill("#cm-q", query);
  await panel.dispatchEvent("#cm-q", "input");
  const buttons = await panel.$$("#cm-list button");
  for (const b of buttons) {
    if (rx.test(await b.textContent())) { await b.click(); await panel.waitForSelector("#cm-step2:not([hidden])"); return true; }
  }
  throw new Error("no metric button matches " + rx + " for " + query);
}
async function draw(panel) {
  const t0 = Date.now();
  await panel.click("#cm-go");
  await panel.waitForFunction(() => {
    const e = document.getElementById("cm-status");
    return /Fertig|gab es schon|Nicht gezeichnet|nicht zeichnen|erreichbar/.test(e.textContent) || e.classList.contains("error");
  }, null, { timeout: 240000 });
  return { ms: Date.now() - t0, status: await text(panel, "#cm-status"), error: await panel.$eval("#cm-status", (e) => e.classList.contains("error")) };
}

try {
  s = await openBrowser();
  await login(s, users.d);
  const fileId = await uploadDeck(s, users.d, DECK, "custom.pptx");
  let editor = await openEditor(s, fileId);
  let panel = await openPanel(s, editor, { user: users.d });
  check("API reachable", await waitApi(panel));

  // ---- Sprechtempo: simon42 gegen Gesamtbestand
  await panel.click("#start button >> text=Eigene Abbildung zeichnen");
  await panel.waitForSelector("#view-custom:not([hidden])");
  await panel.waitForFunction(() => document.querySelectorAll("#cm-list button").length > 0, null, { timeout: 60000 });
  await pickMetric(panel, "Sprechtempo", /^Sprechtempo \(Wörter pro Minute\) · Sprache/);
  const scopes = await panel.$$eval("input[name=cm-scope]", (rs) => rs.map((r) => r.value));
  check("Sprechtempo offers all scopes", ["all", "channel", "channels", "group", "groups"].every((x) => scopes.includes(x)), scopes.join(","));
  await panel.check("input[name=cm-scope][value=channel]");
  await panel.selectOption("#cm-scope-detail select", "simon42");
  const summary = await text(panel, "#cm-summary");
  check("summary names the request", summary === "Sprechtempo: simon42 gegen Gesamtbestand", summary);
  check("form shown from the registry", /Histogramm/.test(await text(panel, "#cm-forms")));
  await shot(panel, "09-custom-form");
  let r = await draw(panel);
  check("custom chart drawn", !r.error && /Fertig|gab es schon/.test(r.status), `${r.status} in ${r.ms} ms`);
  const claim = await text(panel, "#cm-result .claim");
  check("result shows claim against the corpus", /Gesamtbestand/.test(claim), claim);
  await panel.click("#cm-result button >> text=Ansehen und einfügen");
  await panel.waitForSelector("#view-preview:not([hidden])");
  const chart = await panel.evaluate(() => ({ name: window.__dk.S.chart.name, id: window.__dk.S.chart.id, footer: window.__dk.S.chart.footer, caveat: window.__dk.S.chart.caveat, variants: window.__dk.S.chart.variants }));
  check("custom chart has both variants", chart.variants.join() === "mit-hinweisen,ohne-hinweise");
  check("footer starts with Eigene Abbildung · Stand 2026-09-12", /^Eigene Abbildung · Stand 2026-09-12 · /.test(chart.footer), chart.footer);
  await panel.evaluate(() => window.__dk.goToSlide(1));
  await panel.click("#insert");
  await panel.waitForFunction(() => /Eingefügt/.test(document.getElementById("status").textContent) || document.getElementById("status").classList.contains("error"), null, { timeout: 60000 });
  let deck = await deckContents(panel);
  let ole = deck.charts.find((c) => c.slide === 1 && c.data.includes(chart.id));
  const d = ole && JSON.parse(ole.data);
  check("inserted: data path custom/<id>/mit-hinweisen.png", d && d.path === "custom/" + chart.id + "/mit-hinweisen.png" && d.custom === chart.id, d && d.path);
  check("inserted: source line", ole && ole.texts.includes(chart.footer));
  check("inserted: caveat in the notes", ole && ole.notes.includes("Hinweis: " + chart.caveat), ole && ole.notes.slice(0, 120));
  await s.page.screenshot({ path: path.join(OUT, "10-custom-inserted.png") });

  // ---- the same request again: cached
  await panel.evaluate(() => window.__dk.openCustom({ metric: "analysis_video__wordsPerMinute", scope: "channel", channel: "simon42" }));
  await panel.waitForSelector("#cm-step2:not([hidden])");
  r = await draw(panel);
  check("same request again: the existing chart comes back immediately", /gab es schon/.test(r.status) && r.ms < 3000, `${r.status} in ${r.ms} ms`);

  // ---- a channel group
  await panel.check("input[name=cm-scope][value=group]");
  await panel.selectOption("#cm-scope-detail select", "grp_size:size_over100k");
  r = await draw(panel);
  const gClaim = await text(panel, "#cm-result .claim");
  check("channel group chart drawn", !r.error && /Fertig|gab es schon/.test(r.status), `${r.status} ${gClaim}`);
  await panel.click("#cm-result button >> text=Ansehen und einfügen");
  await panel.waitForSelector("#view-preview:not([hidden])");
  const gChart = await panel.evaluate(() => ({ id: window.__dk.S.chart.id, footer: window.__dk.S.chart.footer }));
  await panel.evaluate(() => window.__dk.goToSlide(2));
  await panel.click("#insert");
  await panel.waitForFunction(() => /Eingefügt/.test(document.getElementById("status").textContent) || document.getElementById("status").classList.contains("error"), null, { timeout: 60000 });
  deck = await deckContents(panel);
  check("group chart inserted with source line", deck.charts.some((c) => c.slide === 2 && c.data.includes(gChart.id) && c.texts.includes(gChart.footer)));

  // ---- appears under source Eigene and in its family
  // preview → back to the custom form (where the chart came from) → back to the list → start page
  await panel.click("#back");
  await panel.waitForSelector("#view-custom:not([hidden])");
  await panel.click("#cm-back");
  await panel.waitForSelector("#view-list:not([hidden])");
  await panel.evaluate(() => { document.getElementById("home").click(); });
  await panel.click("#toggle-filters").catch(() => {});
  await panel.fill("#q", "sprechtempo");
  await panel.dispatchEvent("#q", "input");
  await panel.selectOption("#f-source", "custom");
  // every matching chart, not only the card of each family (both custom charts share one family)
  const eig = await panel.evaluate(() => window.__dk.S.lastRun.results.filter((c) => c.source === "custom").map((c) => c.id));
  check("search with source Eigene lists both custom charts", eig.includes(chart.id) && eig.includes(gChart.id), eig.join(","));
  const meta = await panel.$$eval("#results .card .m", (ms) => ms.map((m) => m.textContent));
  check("custom cards name creator and date", meta.some((m) => /Eigene/.test(m) && /von dk-test-d-/.test(m)), meta[0]);
  const famMembers = await panel.evaluate((id) => window.__dk.Model.familyMembers(window.__dk.S.M, "m:analysis_video__wordsPerMinute").some((c) => c.id === id), chart.id);
  check("custom chart is a member of the Sprechtempo family", famMembers);

  // ---- re-open by double-click (on the slide that carries the first custom chart)
  await panel.evaluate((i) => window.__dk.goToSlide(i), ole.slide);
  await closePanel(panel);
  await doubleClickOle(s, editor, ole);
  let opened = null;
  for (let i = 0; i < 40 && !opened; i++) { await sleep(500); opened = panelFrame(s.page); }
  let editId = null;
  if (opened) {
    await opened.waitForFunction(() => window.__dk && window.__dk.S.edit && window.__dk.S.chart, null, { timeout: 60000 }).catch(() => {});
    editId = await opened.evaluate(() => window.__dk.S.edit && window.__dk.S.chart && window.__dk.S.chart.id).catch(() => null);
  }
  check("double-click re-opens the custom chart in the panel", editId === chart.id, editId);
  panel = opened || await openPanel(s, editor, { user: users.d });
  await waitApi(panel);

  // ---- gate and forbidden combinations
  await panel.evaluate(() => window.__dk.openCustom(null));
  await panel.waitForFunction(() => document.querySelectorAll("#cm-list button").length > 0, null, { timeout: 60000 });
  await pickMetric(panel, "abgerufene Kommentare", /^abgerufene Kommentare \(Kommentare\) · Kommentare/);
  await panel.check("input[name=cm-scope][value=channel]");
  await panel.selectOption("#cm-scope-detail select", "achNina");
  r = await draw(panel);
  check("below the gate: refused with the count", r.error && /nur 1 Werte, mindestens 20/.test(r.status), r.status);
  await shot(panel, "11-custom-gate");

  await pickMetric(panel, "Sprechtempo des Kanals", /^Sprechtempo des Kanals/);
  const s2 = await panel.$$eval("input[name=cm-scope]", (rs) => rs.map((r) => r.value));
  check("one value per channel: only Alle Kanäle can be chosen", s2.join() === "all", s2.join());
  check("and the panel says why", /Wert je Kanal/.test(await text(panel, "#cm-unavailable")), await text(panel, "#cm-unavailable"));
  await pickMetric(panel, "Art des Werbeblocks", /^Art des Werbeblocks/);
  const s3 = await panel.$$eval("input[name=cm-scope]", (rs) => rs.map((r) => r.value));
  check("category metric: no comparison of several channels or groups offered", !s3.includes("channels") && !s3.includes("groups"), s3.join());
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
  if (s) await s.page.screenshot({ path: path.join(OUT, "custom-error.png") }).catch(() => {});
} finally {
  if (s) await s.close();
  deleteUsers();
  check.summary();
}
