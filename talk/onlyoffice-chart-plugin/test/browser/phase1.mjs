// Phase 1 in the real editor: start page, search with chips and timing, family cards and the
// member picker, favourites and collections shared between two users, "Stand einfrieren" with a
// simulated nightly render, the panel with the API stopped, and a user outside the group.
//
//   LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/phase1.mjs
// Screenshots go to test/out/.
import path from "node:path";
import { createUsers, deleteUsers, openBrowser, login, authentikLogin, uploadDeck, openEditor, openPanel, waitApi, deckContents,
  editOle, closeEditorAndWaitForSave, patchIndex, checker, ssh, sleep, OUT, ROOT, NC, OFFICE, WEB } from "./harness.mjs";

const check = checker();
const DECK = path.join(ROOT, "../out/CCC-Talk-v1.pptx");
const users = createUsers([{ key: "a", group: true }, { key: "b", group: true }, { key: "c", group: false }]);
const sessions = [];
let apiStopped = false;

const shot = async (frame, name) => {
  const el = await frame.frameElement();
  await el.screenshot({ path: path.join(OUT, name + ".png") });
};
const text = (frame, sel) => frame.$eval(sel, (e) => e.textContent).catch(() => "");
async function typeAndTime(panel, q) {
  await panel.fill("#q", "");
  await panel.dispatchEvent("#q", "input");
  const times = [];
  for (const ch of q) {
    await panel.type("#q", ch);
    await sleep(90);
    const t = await panel.evaluate(() => window.__dkTiming);
    if (t && t.q === (t.q || "")) times.push(t.inputToPaintMs);
  }
  return times;
}
async function waitStatus(panel, id, rx, ms = 90000) {
  await panel.waitForFunction(([id, src]) => new RegExp(src).test(document.getElementById(id).textContent) || document.getElementById(id).classList.contains("error"),
    [id, rx.source], { timeout: ms });
  return text(panel, "#" + id);
}
async function openAs(user, deckName) {
  const s = await openBrowser();
  sessions.push(s);
  await login(s, user);
  const fileId = await uploadDeck(s, user, DECK, deckName);
  const editor = await openEditor(s, fileId);
  const panel = await openPanel(s, editor, { user });
  await waitApi(panel);
  return { s, fileId, editor, panel };
}

try {
  // ================================================================ user A: start page, search
  let A = await openAs(users.a, "phase1-a.pptx");
  let panel = A.panel;
  await panel.waitForSelector("#start:not([hidden]) h3");
  const heads = await panel.$$eval("#start h3", (hs) => hs.map((h) => h.textContent));
  check("start page: Empfohlen, Nach Frage, Zuletzt benutzt, Schon im Deck, Favoriten, Mappen",
    ["Empfohlen", "Nach Frage", "Zuletzt benutzt", "Schon im Deck", "Favoriten", "Mappen"].every((h) => heads.includes(h)), heads.join(" | "));
  check("start page: 15 questions", (await panel.$$("#start .qlist button")).length === 15);
  const rec = await panel.evaluate(() => window.__dk.recommended().slice(0, 25).map((c) => ({ name: c.name, score: c.rankScore, words: c.words, topic: c.topic })));
  check("start page: recommended charts", rec.length >= 20, rec.slice(0, 10).map((r) => r.name).join(", "));
  await shot(panel, "01-start-page");

  // question
  await panel.click("#start .qlist button >> text=Wo sitzt die Werbung im Video?");
  await panel.waitForSelector("#question-head:not([hidden])");
  const qCards = await panel.evaluate(() => window.__dk.S.cards.map((g) => g.key));
  check("question opens its families in order", qCards[0] === "m:video_ad_segments__position_density" && qCards.includes("v:werbung"), qCards.slice(0, 6).join(", "));
  await panel.click("#home");

  // search with a channel chip, per keystroke
  const t1 = await typeAndTime(panel, "simon42 werbung");
  const chips = await panel.$$eval("#chips .chip span", (s) => s.map((x) => x.textContent));
  check("search: simon42 becomes a chip", chips.includes("Kanal: simon42"), chips.join(" | "));
  const firstCards = await panel.evaluate(() => window.__dk.S.cards.slice(0, 5).map((g) => ({ name: g.best.name, ch: g.best.channel && g.best.channel[0], topic: g.best.topic })));
  check("search: the first cards are ad charts of simon42", firstCards.every((c) => c.ch === "simon42") && firstCards.slice(0, 3).every((c) => c.topic === "ads"), JSON.stringify(firstCards.slice(0, 3)));
  const marks = await panel.$$eval("#results .card", (cs) => cs.slice(0, 10).map((c) => c.querySelectorAll("mark").length));
  check("search: every shown card marks the matched words", marks.length > 0 && marks.every((n) => n > 0), marks.join(","));
  const also = await text(panel, "#also");
  check("search: shows the synonyms searched as well", /auch gesucht: .*sponsor/.test(also), also);
  check("search: keystroke to painted list under 50 ms", t1.length > 5 && Math.max(...t1) < 50, t1.join(", ") + " ms");
  await shot(panel, "02-search-chips");

  const t2 = await typeAndTime(panel, "Werbeblöcke");
  const k2 = await panel.evaluate(() => window.__dk.S.cards.slice(0, 6).map((g) => g.key));
  check("search: Werbeblöcke finds the ad position family", k2.includes("m:video_ad_segments__position_density") || k2.includes("v:werbung"), k2.join(", "));
  const t3 = await typeAndTime(panel, "Wiedergabeintensitat");
  const k3 = await panel.evaluate(() => window.__dk.S.cards.slice(0, 6).map((g) => g.key));
  check("search: the typo Wiedergabeintensitat finds the replay family", k3.includes("m:video_heatmap__retention_profile") || k3.includes("v:wiedergabe"), k3.join(", "));
  check("search: typing stays under 50 ms", Math.max(...t2, ...t3) < 50, "max " + Math.max(...t2, ...t3) + " ms");
  const chipClose = await panel.$("#chips .chip button");
  await typeAndTime(panel, "simon42 werbung");
  await (await panel.$("#chips .chip button")).click();
  check("search: removing the chip turns the word into text", !(await panel.$$eval("#chips .chip span", (s) => s.map((x) => x.textContent))).includes("Kanal: simon42"));

  // family card and member picker
  await typeAndTime(panel, "Sprechtempo");
  const fam = await panel.evaluate(() => window.__dk.S.cards.filter((g) => g.key === "m:analysis_video__wordsPerMinute").map((g) => ({ n: g.members.length, total: window.__dk.S.M.byFamily[g.key].length })));
  check("family: Sprechtempo for 45 channels is one card", fam.length === 1 && fam[0].total >= 46, JSON.stringify(fam));
  const cardMeta = await panel.$$eval("#results .card", (cs) => cs.map((c) => c.textContent).find((t) => /Abbildungen dieser Art/.test(t) && /Sprechtempo/.test(t)) || "");
  check("family card says how many charts it stands for", fam.length === 1 && new RegExp(fam[0].total + " Abbildungen dieser Art").test(cardMeta), cardMeta.slice(0, 160));
  await panel.evaluate(() => { const g = window.__dk.S.cards.find((x) => x.key === "m:analysis_video__wordsPerMinute"); document.querySelector('.card[data-name="' + g.best.name + '"]').click(); });
  await panel.waitForSelector("#view-preview:not([hidden]) #p-family:not([hidden])");
  await panel.fill("#p-member-filter", "c't");
  await panel.dispatchEvent("#p-member-filter", "input");
  const opts = await panel.$$eval("#p-member option", (os) => os.map((o) => o.value));
  check("member picker filters channels (c't)", opts.includes("cx_ct3003_analysis_video__wordsPerMinute") && opts.length <= 3, opts.join(", "));
  await panel.selectOption("#p-member", "cx_ct3003_analysis_video__wordsPerMinute");
  await panel.waitForFunction(() => window.__dk.S.chart.name === "cx_ct3003_analysis_video__wordsPerMinute");
  await shot(panel, "03-family-card-preview");
  await panel.evaluate(() => window.__dk.goToSlide(1));
  await panel.click("#insert");
  await waitStatus(panel, "status", /Eingefügt/);
  let deck = await deckContents(panel);
  check("family: the picked member is the chart on the slide", deck.charts.some((c) => c.slide === 1 && JSON.parse(c.data).chart === "cx_ct3003_analysis_video__wordsPerMinute"));

  // big view and compare
  await panel.click("#p-compare");
  await panel.waitForSelector("#overlay:not([hidden]) figure");
  check("compare shows two charts", (await panel.$$("#ov-body figure")).length === 2);
  await shot(panel, "04-compare");
  await panel.click("#ov-close");

  // start page again: Schon im Deck, Zuletzt benutzt
  await panel.click("#back");
  await panel.click("#home");
  await panel.waitForFunction(() => document.querySelectorAll("#start .cards .card .m").length > 0 && [...document.querySelectorAll("#start .card .m")].some((m) => /Folie 2/.test(m.textContent)), null, { timeout: 30000 });
  check("start page: Schon im Deck lists the inserted chart with its slide", true);
  const recent = await panel.$$eval("#start .card .m", (ms) => ms.map((m) => m.textContent).filter((t) => /eingefügt|angesehen/.test(t)).length);
  check("start page: Zuletzt benutzt lists previewed and inserted charts", recent > 0, recent);

  // favourite and collection by A
  const FAV = "gx_video_stats__views_latest";
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), FAV);
  await panel.click("#p-fav");
  await panel.waitForFunction(() => document.getElementById("p-fav").textContent === "Gemerkt");
  await panel.selectOption("#p-collection", "__new");
  await panel.fill("#p-newcoll-name", "Kapitel 3 · Werbung (Test)");
  await panel.click("#p-newcoll-save");
  await waitStatus(panel, "status", /angelegt/);
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), "gx_video_ad_segments__position_density");
  const collId = await panel.evaluate(() => window.__dk.S.api.collections.find((c) => /Kapitel 3/.test(c.name)).id);
  await panel.selectOption("#p-collection", collId);
  await waitStatus(panel, "status", /In die Mappe/);
  check("A: favourite and collection with two charts saved", true, collId);

  // ================================================================ user B sees them
  let B = await openAs(users.b, "phase1-b.pptx");
  await B.panel.waitForSelector("#start:not([hidden]) h3");
  const bFav = await B.panel.evaluate((n) => window.__dk.S.api.favorites.some((f) => f.chart === n && /dk-test-a/.test(f.created_by)), FAV);
  check("B sees A's favourite", bFav);
  const bColl = await B.panel.$$eval("#start .link-list button", (bs) => bs.map((b) => b.textContent));
  check("B sees A's collection", bColl.some((t) => /Kapitel 3 · Werbung \(Test\) · 2 Abbildungen/.test(t)), bColl.join(" | "));
  await B.panel.evaluate((id) => window.__dk.openCollection(id), collId);
  await B.panel.waitForFunction(() => document.querySelectorAll("#c-items .card").length === 2);
  await shot(B.panel, "05-collection");
  await B.panel.evaluate(() => window.__dk.goToSlide(4));
  await B.panel.click("#c-insert-all");
  await B.panel.waitForSelector("#c-confirm:not([hidden])");
  const confirmText = await text(B.panel, "#c-confirm-text");
  check("insert all asks first", /2 Abbildungen nacheinander auf Folie 5 bis 6/.test(confirmText), confirmText);
  await B.panel.click("#c-confirm-yes");
  const done = await waitStatus(B.panel, "c-status", /eingefügt|abgebrochen/, 180000);
  deck = await deckContents(B.panel);
  const onFive = deck.charts.filter((c) => c.slide === 4).map((c) => JSON.parse(c.data).chart);
  const onSix = deck.charts.filter((c) => c.slide === 5).map((c) => JSON.parse(c.data).chart);
  check("insert all: one chart per slide, in collection order", onFive[0] === FAV && onSix[0] === "gx_video_ad_segments__position_density", done + " " + JSON.stringify([onFive, onSix]));

  // reload B: still there
  B.editor = await openEditor(B.s, B.fileId);
  B.panel = await openPanel(B.s, B.editor, { user: users.b });
  await waitApi(B.panel);
  check("after a reload B still sees favourite and collection",
    await B.panel.evaluate(([n, id]) => window.__dk.S.api.favorites.some((f) => f.chart === n) && window.__dk.S.api.collections.some((c) => c.id === id), [FAV, collId]));

  // A deletes both, B no longer sees them
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), FAV);
  await panel.click("#p-fav");
  await panel.waitForFunction(() => document.getElementById("p-fav").textContent === "Merken");
  await panel.evaluate((id) => window.__dk.openCollection(id), collId);
  await panel.waitForSelector("#view-collection:not([hidden]) #c-items .card");
  await panel.click("#c-delete");
  await panel.waitForSelector("#view-list:not([hidden])");
  B.editor = await openEditor(B.s, B.fileId);
  B.panel = await openPanel(B.s, B.editor, { user: users.b });
  await waitApi(B.panel);
  check("deleted by A, gone for B", await B.panel.evaluate(([n, id]) => !window.__dk.S.api.favorites.some((f) => f.chart === n) && !window.__dk.S.api.collections.some((c) => c.id === id), [FAV, collId]));

  // ================================================================ freeze
  const appNames = await panel.evaluate(() => {
    const fam = window.__dk.S.M.byFamily["app:c/uberblick/abonnenten-verlauf"];
    return [fam.find((c) => c.channel[0] === "simon42").name, fam.find((c) => c.channel[0] === "ct3003").name];
  });
  const [FROZEN, LIVE] = appNames;
  await panel.evaluate(() => window.__dk.goToSlide(6));
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), LIVE);
  await panel.click("#insert");
  await waitStatus(panel, "status", /Eingefügt/);
  await panel.check("#freeze");
  await panel.waitForFunction(() => window.__dk.S.deck.freeze === true);
  deck = await deckContents(panel);
  check("freeze switch stored in the deck (custom property)", deck.freeze === "1", deck.freeze);
  await panel.evaluate(() => window.__dk.goToSlide(7));
  await panel.evaluate((n) => window.__dk.openPreview(window.__dk.S.M.byName[n]), FROZEN);
  await panel.click("#insert");
  const fst = await waitStatus(panel, "status", /Eingefügt/);
  deck = await deckContents(panel);
  const fOle = deck.charts.find((c) => c.data.includes(FROZEN));
  const fd = fOle && JSON.parse(fOle.data);
  check("frozen insert: data says frozen and points at the archive", fd && fd.frozen === true && /^archive\/[0-9a-f]{64}\.png$/.test(fd.path), fst + " " + (fd && fd.path));
  const archived = await panel.evaluate((p) => fetch("/datenkrake-charts/" + p, { credentials: "same-origin" }).then((r) => r.status + " " + r.headers.get("content-type")), fd.path);
  check("archived image is reachable", /^200 image\/png/.test(archived), archived);
  const liveD = JSON.parse(deck.charts.find((c) => c.data.includes(LIVE)).data);
  check("the chart inserted before the switch is not frozen", !liveD.frozen && liveD.path === "app/" + LIVE + ".png");

  // save, then simulate the nightly render (both app charts get a new image sha)
  check("A's deck saved", await closeEditorAndWaitForSave(A.s, users.a, "phase1-a.pptx"));
  await patchIndex(A.s.context, "app", (ix) => {
    ix.charts.find((c) => c.name === FROZEN).sha = "9999night9999999";
    ix.charts.find((c) => c.name === LIVE).sha = "8888night8888888";
  });
  A.editor = await openEditor(A.s, A.fileId);
  panel = A.panel = await openPanel(A.s, A.editor, { user: users.a });
  await waitApi(panel);
  deck = await deckContents(panel);
  check("freeze switch survives save and reload", deck.freeze === "1" && await panel.$eval("#freeze", (e) => e.checked), deck.freeze);
  await panel.evaluate(() => window.__dk.goToSlide(7));
  await editOle(panel, FROZEN);
  check("frozen chart after the nightly render: no stale warning", await panel.$eval("#stale", (e) => e.hidden));
  check("frozen chart: offers the new version instead", await panel.$eval("#frozen", (e) => !e.hidden) && /Neue Fassung ansehen/.test(await text(panel, "#frozen-current")));
  check("frozen chart: preview shows the archived image", /\/archive\//.test(await panel.$eval("#p-img", (i) => i.src)));
  await shot(panel, "06-frozen");
  await panel.click("#frozen-current");
  check("new version shown on request", /\/app\/png\//.test(await panel.$eval("#p-img", (i) => i.src)));
  check("archived image still reachable after the render", /^200/.test(await panel.evaluate((p) => fetch("/datenkrake-charts/" + p).then((r) => String(r.status)), fd.path)));
  await panel.evaluate(() => window.__dk.goToSlide(6));
  await editOle(panel, LIVE);
  check("control: the unfrozen app chart shows the stale warning", await panel.$eval("#stale", (e) => !e.hidden));
  await panel.evaluate(() => window.__dk.endEdit());

  // ================================================================ API stopped
  ssh(WEB, "sudo docker stop datenkrake-charts-api >/dev/null");
  apiStopped = true;
  A.editor = await openEditor(A.s, A.fileId);
  panel = A.panel = await openPanel(A.s, A.editor, { user: users.a });
  const ok = await waitApi(panel);
  check("API stopped: the panel says so", ok === false && await panel.$eval("#api-note", (e) => !e.hidden), await text(panel, "#api-note-text"));
  await typeAndTime(panel, "sprechtempo");
  const n = await panel.evaluate(() => window.__dk.S.cards.length);
  check("API stopped: search still works", n > 0, n + " cards");
  await panel.evaluate(() => window.__dk.goToSlide(8));
  await panel.evaluate(() => window.__dk.openPreview(window.__dk.S.M.byName["gx_videos__duration_s"]));
  await panel.click("#insert");
  const st = await waitStatus(panel, "status", /Eingefügt/);
  deck = await deckContents(panel);
  check("API stopped: insert still works", deck.charts.some((c) => c.slide === 8 && c.data.includes("gx_videos__duration_s")), st);
  await shot(panel, "07-api-down");
  ssh(WEB, "sudo docker start datenkrake-charts-api >/dev/null; for i in $(seq 1 40); do curl -s -m 2 http://127.0.0.1:4183/api/v1/health | grep -q '\"ready\":true' && break; sleep 3; done");
  apiStopped = false;

  // ================================================================ outside the group
  const C = await openBrowser({ localPlugin: false });
  sessions.push(C);
  await C.page.goto(NC + "/login");
  await authentikLogin(C.page, users.c).catch(() => {});
  await sleep(4000);
  const cText = await C.page.textContent("body").catch(() => "");
  check("user outside the group: Nextcloud slides denied by authentik", !/slides\.internal/.test(C.page.url()) || /verweigert|denied|Erlaubnis/i.test(cText), C.page.url().slice(0, 80) + " " + cText.replace(/\s+/g, " ").slice(0, 120));
  const api = await C.page.goto(OFFICE + "/datenkrake-charts/api/v1/me");
  check("user outside the group: the API answers 401 without a chart-library session", api.status() === 401, api.status() + " " + (await api.text()).slice(0, 80));
  await C.page.goto(OFFICE + "/datenkrake-charts/login");
  await sleep(5000);
  const lText = await C.page.textContent("body").catch(() => "");
  check("user outside the group: the chart-library login is denied", /verweigert|denied|Erlaubnis|not allowed/i.test(lText) && !/Angemeldet\. Das Diagramm-Panel/.test(lText), lText.replace(/\s+/g, " ").slice(0, 160));
  await C.page.screenshot({ path: path.join(OUT, "08-outside-group.png") });
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
  for (const s of sessions) await s.page.screenshot({ path: path.join(OUT, "phase1-error-" + sessions.indexOf(s) + ".png") }).catch(() => {});
} finally {
  if (apiStopped) ssh(WEB, "sudo docker start datenkrake-charts-api >/dev/null", { allowFail: true });
  for (const s of sessions) await s.close().catch(() => {});
  deleteUsers();
  check.summary();
}
