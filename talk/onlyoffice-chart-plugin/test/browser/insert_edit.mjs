// Insert, re-edit, variant switch, replace with another chart, stale warning and update,
// "zusätzlich einfügen", app screenshot, double-click, saved file. The checks of the first build,
// rebuilt on the new panel (the original script was not kept in the repo).
//
//   LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/insert_edit.mjs
import path from "node:path";
import { createUsers, deleteUsers, openBrowser, login, uploadDeck, openEditor, openPanel, waitApi, deckContents,
  editOle, closePanel, doubleClickOle, closeEditorAndWaitForSave, downloadDeck, patchIndex, checker, sleep, OUT, ROOT, GUID } from "./harness.mjs";
import { unzipNames, unzipText } from "./zip.mjs";

const check = checker();
const DECK = path.join(ROOT, "../out/CCC-Talk-v1.pptx");
const NAME = "insert-edit.pptx";
const A = "cx_simon42_analysis_video__wordsPerMinute";
const B = "cx_ct3003_analysis_video__wordsPerMinute";
const users = createUsers([{ key: "e", group: true }]);
let s = null;

async function statusAfter(panel, id, rx, ms = 90000) {
  await panel.waitForFunction(([id, src]) => {
    const e = document.getElementById(id);
    return new RegExp(src).test(e.textContent) || e.classList.contains("error");
  }, [id, rx.source], { timeout: ms });
  return panel.$eval("#" + id, (e) => ({ text: e.textContent, error: e.classList.contains("error") }));
}
const chartInfo = (panel, name) => panel.evaluate((n) => {
  const c = window.__dk.S.M.byName[n];
  return c && { name: c.name, footer: c.footer, headline: c.headline, caveat: c.caveat, w: c.w, h: c.h, sha: c.sha, variants: c.variants, source: c.source };
}, name);
const onSlide = (deck, slide) => deck.charts.filter((c) => c.slide === slide);

try {
  s = await openBrowser();
  await login(s, users.e);
  const fileId = await uploadDeck(s, users.e, DECK, NAME);
  let editor = await openEditor(s, fileId);
  let panel = await openPanel(s, editor, { user: users.e });
  await waitApi(panel);
  const geo = await panel.evaluate(() => window.__dk.S.M.index.geometry);
  check("slide jump: GoToSlide reaches slide 3", await panel.evaluate(() => window.__dk.goToSlide(2)), await panel.evaluate(() => window.__dk.S.deck.slideBase));
  const a = await chartInfo(panel, A);

  // ---- insert
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n], "mit-hinweisen"), A);
  check("preview shows the claim above the chart", (await panel.$eval("#p-claim", (e) => !e.hidden && e.textContent.length > 20)));
  check("preview offers the family member picker", await panel.$eval("#p-family", (e) => !e.hidden));
  await panel.click("#insert");
  let st = await statusAfter(panel, "status", /Eingefügt/);
  check("insert reports success", !st.error && /Quellenzeile und Hinweis/.test(st.text), st.text);
  let deck = await deckContents(panel);
  let here = onSlide(deck, 2);
  check("one chart object on slide 3", here.length === 1, here.length);
  let ole = here[0], d = JSON.parse(ole.data);
  check("data: kind and version", d.kind === "datenkrake-chart" && d.v === 2);
  check("data: path, variant, chart", d.path === "mit-hinweisen/" + A + ".png" && d.variant === "mit-hinweisen" && d.chart === A, d.path);
  check("data: sha256 of the variant", d.sha256 === a.sha["mit-hinweisen"]);
  check("data: footer", d.footer === a.footer);
  check("data: metric", d.metric === "analysis_video__wordsPerMinute");
  const fb = geo.figure_box;
  check("object inside the figure box", ole.x >= fb[0] - 2 && ole.y >= fb[1] - 2 && ole.x + ole.w <= fb[0] + fb[2] + 2 && ole.y + ole.h <= fb[1] + fb[3] + 2, [ole.x, ole.y, ole.w, ole.h, fb]);
  check("aspect ratio kept", Math.abs(ole.w / ole.h - a.w / a.h) < 0.01, (ole.w / ole.h).toFixed(3) + " vs " + (a.w / a.h).toFixed(3));
  check("fills the box in one direction", Math.abs(ole.w - fb[2]) < 3 || Math.abs(ole.h - fb[3]) < 3);
  check("centred in the box", Math.abs(ole.x + ole.w / 2 - (fb[0] + fb[2] / 2)) < 3 && Math.abs(ole.y + ole.h / 2 - (fb[1] + fb[3] / 2)) < 3);
  check("source line text box with the footer", ole.texts.filter((t) => t === a.footer).length === 1);
  check("note: [name] headline (Fassung). Hinweis: caveat", ole.notes.includes("[" + A + "] " + a.headline + " (mit Hinweisen). Hinweis: " + a.caveat), ole.notes.slice(0, 160));
  check("insert counted in Zuletzt benutzt", await panel.evaluate((n) => JSON.parse(localStorage.getItem("datenkrake-charts-recent-v1"))[0].name === n, A));

  // ---- re-edit: variant
  await editOle(panel, A);
  check("edit banner shown", await panel.$eval("#edit-banner", (e) => !e.hidden));
  check("same chart: button says it is on the slide", await panel.$eval("#replace", (b) => !b.hidden && b.disabled && /Steht so/.test(b.textContent)));
  check("no stale warning for the current version", await panel.$eval("#stale", (e) => e.hidden));
  await panel.check('input[name=variant][value="ohne-hinweise"]');
  check("switching the variant enables replacing", await panel.$eval("#replace", (b) => !b.disabled && /aktualisieren|ersetzen/i.test(b.textContent)), await panel.$eval("#replace", (b) => b.textContent));
  await panel.click("#replace");
  st = await statusAfter(panel, "status", /Ersetzt/);
  check("replace reports success", !st.error, st.text);
  deck = await deckContents(panel);
  here = onSlide(deck, 2);
  d = JSON.parse(here[0].data);
  check("still one chart object", here.length === 1, here.length);
  check("variant changed in the data", d.variant === "ohne-hinweise" && d.path === "ohne-hinweise/" + A + ".png" && d.sha256 === a.sha["ohne-hinweise"]);
  check("kept its place", Math.abs(here[0].x - ole.x) < 3 && Math.abs(here[0].y - ole.y) < 3);
  check("still exactly one source line", here[0].texts.filter((t) => t === a.footer).length === 1);
  check("note rewritten, not duplicated", (here[0].notes.match(new RegExp("\\[" + A + "\\]", "g")) || []).length === 1 && here[0].notes.includes("(ohne Hinweise)"));
  check("button now says it is on the slide", await panel.$eval("#replace", (b) => b.disabled && /Steht so/.test(b.textContent)));

  // ---- replace with another member of the family
  const b = await chartInfo(panel, B);
  const picker = await panel.evaluate((n) => ({
    chart: window.__dk.S.chart && window.__dk.S.chart.name, family: document.getElementById("p-family").dataset.family,
    hidden: document.getElementById("p-family").hidden, filter: document.getElementById("p-member-filter").value,
    options: document.querySelectorAll("#p-member option").length, hasB: !!document.querySelector('#p-member option[value="' + n + '"]'),
    members: window.__dk.Model.familyMembers(window.__dk.S.M, window.__dk.S.chart.family).length,
  }), B);
  check("member picker lists the ct3003 member", picker.hasB, picker);
  await panel.selectOption("#p-member", B);
  await panel.waitForFunction((n) => window.__dk.S.chart && window.__dk.S.chart.name === n, B);
  check("member picker opened the ct3003 chart", true);
  check("a different chart can replace", await panel.$eval("#replace", (b) => !b.disabled && /Abbildung ersetzen/.test(b.textContent)));
  await panel.click("#replace");
  st = await statusAfter(panel, "status", /Ersetzt/);
  deck = await deckContents(panel);
  here = onSlide(deck, 2);
  d = JSON.parse(here[0].data);
  check("replaced by the other chart", here.length === 1 && d.chart === B && d.footer === b.footer, d.chart);
  check("old source line removed, new one there", !here[0].texts.includes(a.footer) && here[0].texts.filter((t) => t === b.footer).length === 1);
  check("note of the old chart removed", !here[0].notes.includes("[" + A + "]") && here[0].notes.includes("[" + B + "]"));

  // ---- insert extra
  await panel.click("#insert-extra");
  st = await statusAfter(panel, "status", /Eingefügt/);
  deck = await deckContents(panel);
  check("zusätzlich einfügen adds a second object", onSlide(deck, 2).length === 2, onSlide(deck, 2).length);

  // ---- app screenshot on slide 4
  await panel.evaluate(() => window.__dk.endEdit());
  await panel.evaluate(() => window.__dk.goToSlide(3));
  const appName = await panel.evaluate(() => window.__dk.S.M.charts.find((c) => c.source === "app" && c.level === "c" && c.channel && c.channel[0] === "simon42").name);
  const app = await chartInfo(panel, appName);
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), appName);
  check("app chart: one variant, no variant switch", await panel.$eval(".variants", (e) => e.hidden));
  await panel.click("#insert");
  st = await statusAfter(panel, "status", /Eingefügt/);
  deck = await deckContents(panel);
  const appOle = onSlide(deck, 3).find((c) => c.data.includes(appName));
  const ad = appOle && JSON.parse(appOle.data);
  check("app chart inserted with path app/<name>.png", ad && ad.path === "app/" + appName + ".png" && ad.variant === "app" && ad.sha256 === app.sha.app && !ad.frozen, ad && ad.path);
  check("app chart source line", appOle && appOle.texts.includes(app.footer));

  // ---- stale: the nightly render changes the app chart and the audit index changes chart B
  await closePanel(panel);
  await patchIndex(s.context, "app", (ix) => { ix.charts.find((c) => c.name === appName).sha = "0000stale0000000"; });
  await patchIndex(s.context, "audit", (ix) => {
    // both variants: chart B is on the slide in the variant chosen before the member switch
    const row = ix.charts.find((r) => r[0] === B);
    row[ix.columns.indexOf("sha_mit")] = "1111stale1111111";
    row[ix.columns.indexOf("sha_ohne")] = "2222stale2222222";
  });
  editor = await openEditor(s, fileId);
  panel = await openPanel(s, editor, { user: users.e });
  await panel.evaluate(() => window.__dk.goToSlide(3));
  await editOle(panel, appName);
  check("stale warning for the re-rendered app chart", await panel.$eval("#stale", (e) => !e.hidden));
  check("its button offers the update", await panel.$eval("#replace", (b) => !b.disabled && /aktualisieren/.test(b.textContent)));
  await panel.click("#stale-update");
  st = await statusAfter(panel, "status", /Ersetzt/);
  deck = await deckContents(panel);
  const upd = JSON.parse(onSlide(deck, 3).find((c) => c.data.includes(appName)).data);
  check("update writes the new sha", upd.sha256 === "0000stale0000000");
  check("no stale warning after the update", await panel.$eval("#stale", (e) => e.hidden));
  await panel.evaluate(() => window.__dk.goToSlide(2));
  await editOle(panel, B);
  check("audit chart with a regenerated image: stale warning", await panel.$eval("#stale", (e) => !e.hidden));

  // ---- double-click opens the panel on the chart
  await closePanel(panel);
  deck = await (async () => { const p2 = await openPanel(s, editor, { user: users.e }); const dd = await deckContents(p2); await closePanel(p2); return dd; })();
  const target = onSlide(deck, 2)[0];
  await doubleClickOle(s, editor, target);
  let opened = null;
  for (let i = 0; i < 40 && !opened; i++) { await sleep(500); opened = (await import("./harness.mjs")).panelFrame(s.page); }
  if (opened) {
    await opened.waitForSelector("#view-preview:not([hidden]), #view-list:not([hidden])", { timeout: 60000 }).catch(() => {});
    await opened.waitForFunction(() => window.__dk && window.__dk.S.edit, null, { timeout: 30000 }).catch(() => {});
    const e = await opened.evaluate(() => window.__dk && window.__dk.S.edit && window.__dk.S.edit.meta.chart).catch(() => null);
    check("double-click opens the panel in edit mode on that chart", e === JSON.parse(target.data).chart, e);
    panel = opened;
  } else {
    check("double-click opens the panel in edit mode on that chart", false, "no panel after double-click");
  }
  await s.page.screenshot({ path: path.join(OUT, "insert-edit.png") });

  // ---- saved file
  const saved = await closeEditorAndWaitForSave(s, users.e, NAME);
  check("Nextcloud received the saved deck", saved);
  if (saved) {
    const buf = downloadDeck(users.e, NAME);
    const names = unzipNames(buf);
    const slides = names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).map((n) => unzipText(buf, n)).join("");
    check("saved slides contain the plugin's OLE objects", (slides.match(new RegExp(GUID, "gi")) || []).length >= 3, (slides.match(new RegExp(GUID, "gi")) || []).length);
    editor = await openEditor(s, fileId);
    panel = await openPanel(s, editor, { user: users.e });
    deck = await deckContents(panel);
    check("after reopening, the charts are read back with their data", deck.charts.filter((c) => /datenkrake-chart/.test(c.data)).length === 3, deck.charts.length);
  }
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
  if (s) await s.page.screenshot({ path: path.join(OUT, "insert-edit-error.png") }).catch(() => {});
} finally {
  if (s) await s.close();
  deleteUsers();
  check.summary();
}
