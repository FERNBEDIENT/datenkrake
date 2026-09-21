// Browser harness for the Datenkrake chart panel in the real editor (slides.internal +
// office.internal), with throwaway authentik users. Runs on the PC with Playwright:
//
//   node talk/onlyoffice-chart-plugin/test/browser/<scenario>.mjs
//
// - createUsers() makes authentik users dk-test-<key>-<tag> with random passwords (kept in this
//   process only) through `ak shell` on VM 103; users with group: true are in realm-datenkrake.
//   deleteUsers() removes every dk-test-* user from authentik and their Nextcloud account and
//   data directory on VM 100. Scenarios call it in `finally`; `node harness.mjs --cleanup`
//   does it by hand after a crash.
// - login() signs in to Nextcloud through authentik (the same session then opens the chart
//   library's login popup without asking again).
// - uploadDeck() copies a local .pptx into the user's own home (never the CCC-Talk team folder)
//   and returns its file id. openEditor() opens it, openPanel() starts the chart panel.
// - With LOCAL_PLUGIN=1 the browser gets the plugin files from this checkout's plugin/
//   folder instead of the server, service worker blocked, so new panel code can be tried
//   in the real editor before it is deployed. Nobody else sees it.
//
// Needs playwright-core (PLAYWRIGHT_CORE, default: the jmap-webmail checkout) and Chrome.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const WEB = process.env.DEPLOY_HOST || "ubuntu@62.176.249.203";
export const AUTH = process.env.AUTH_HOST || "ubuntu@62.176.249.206";
export const NC = "https://slides.internal.fernbedient.com";
export const OFFICE = "https://office.internal.fernbedient.com";
export const GUID = "92168885-74FD-4B53-9EA5-FAE07376A2D6";
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "../..");
export const OUT = path.join(ROOT, "test", "out");
const LOCAL_DIRS = [path.join(ROOT, "plugin")];
const NC_DATA = "/var/lib/nextcloud-slides-data";
const TEST_DIR = "Datenkrake-Test";
const PREFIX = "dk-test-";

const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_CORE || "C:/Users/info/Downloads/jmap-webmail/node_modules/playwright-core");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

export function ssh(host, script, opts = {}) {
  const r = spawnSync("ssh", ["-o", "BatchMode=yes", host, "bash -s"], { input: script, maxBuffer: 256 * 1024 * 1024, timeout: opts.timeout || 300000 });
  if (r.status !== 0 && !opts.allowFail) throw new Error("ssh " + host + " failed (" + r.status + "): " + String(r.stderr || "").slice(0, 800));
  return String(r.stdout || "");
}
const occ = (args) => `sudo -u www-data bash -c 'cd /var/www/nextcloud-slides && php occ ${args}'`;

// ------------------------------------------------------------------ users

export function createUsers(specs) {
  const tag = crypto.randomBytes(3).toString("hex");
  const users = specs.map((s) => ({ key: s.key, group: !!s.group, username: `${PREFIX}${s.key}-${tag}`,
    name: "Datenkrake-Test " + s.key.toUpperCase(), password: crypto.randomBytes(18).toString("base64url") }));
  const payload = Buffer.from(JSON.stringify(users)).toString("base64");
  const out = ssh(AUTH, `sudo docker exec -i authentik-server-1 ak shell <<'PYEOF'
import base64, json
from authentik.core.models import User, Group
g = Group.objects.get(name="realm-datenkrake")
for u in json.loads(base64.b64decode("${payload}")):
    obj = User.objects.create(username=u["username"], name=u["name"], email=u["username"] + "@example.invalid", path="users/datenkrake-tests")
    obj.set_password(u["password"])
    obj.save()
    if u["group"]:
        obj.ak_groups.add(g)
    print("DKTEST created", u["username"], "in realm-datenkrake" if u["group"] else "without group")
PYEOF`);
  const created = out.split("\n").filter((l) => l.startsWith("DKTEST"));
  if (created.length !== users.length) throw new Error("user creation failed: " + out.slice(-1500));
  created.forEach((l) => console.log("  " + l.slice(7)));
  return Object.fromEntries(users.map((u) => [u.key, u]));
}

/* Deletes every test user. The document server saves a closed deck about 10 s later and that
 * callback set a deleted account's folder up again, so wait first, then delete, then check and
 * repeat until both the accounts and the data folders are gone. */
export function deleteUsers(opts = {}) {
  if (opts.wait !== false) spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 20000)"]);
  // Something recreates a just-deleted account for a few minutes after the editor closed (the
  // same delete works later), so retry quickly first and then once a minute.
  const lines = [];
  const waits = [15, 15, 60, 60, 60, 60];
  for (let round = 1; round <= waits.length + 1; round++) {
    const got = deleteUsersOnce();
    lines.push(...got);
    const last = got.filter((l) => /test users left: (\d+), test data dirs left: (\d+)/.test(l)).pop() || "";
    const m = /test users left: (\d+), test data dirs left: (\d+)/.exec(last);
    if (m && m[1] === "0" && m[2] === "0") { console.log("  cleanup complete after round " + round); break; }
    if (round > waits.length) { console.log("  CLEANUP INCOMPLETE: run `node test/browser/harness.mjs --cleanup` later"); break; }
    console.log("  cleanup round " + round + " left something, retrying in " + waits[round - 1] + " s");
    spawnSync(process.execPath, ["-e", "setTimeout(() => {}, " + waits[round - 1] * 1000 + ")"]);
  }
  return lines;
}

function deleteUsersOnce() {
  const a = ssh(AUTH, `sudo docker exec -i authentik-server-1 ak shell <<'PYEOF'
from authentik.core.models import User
qs = User.objects.filter(username__startswith="${PREFIX}")
print("DKTEST authentik users deleted:", [u.username for u in qs])
qs.delete()
PYEOF`, { allowFail: true });
  const n = ssh(WEB, `set -e
for uid in $(${occ("user:list --output=json")} | python3 -c 'import json,sys; d=json.load(sys.stdin); print("\\n".join(k for k,v in d.items() if str(v).startswith("Datenkrake-Test") or k.startswith("${PREFIX}")))'); do
  # The uid goes in as a positional argument: inside bash -c '…' a "$uid" would be the inner
  # shell's own (empty) variable, and occ then deleted nothing.
  if sudo -u www-data bash -c 'cd /var/www/nextcloud-slides && php occ user:delete "$1"' _ "$uid" | grep -q "was deleted"; then
    echo "DKTEST nextcloud user deleted: $uid"
  else
    echo "DKTEST nextcloud user NOT deleted: $uid"
  fi
done
# occ user:delete leaves the folder behind when files were placed there from outside (the test
# deck is copied in and scanned), so remove what is left of test users by name.
for dir in $(sudo ls "${NC_DATA}" | grep '^${PREFIX}'); do
  sudo rm -rf -- "${NC_DATA}/$dir" && echo "DKTEST data dir removed: $dir"
done
echo "DKTEST nextcloud cleanup done, test users left: $(${occ("user:list --output=json")} | grep -o '"${PREFIX}' | wc -l), test data dirs left: $(sudo ls "${NC_DATA}" | grep -c '^${PREFIX}')"`, { allowFail: true });
  const lines = (a + n).split("\n").filter((l) => l.startsWith("DKTEST")).map((l) => l.slice(7));
  lines.forEach((l) => console.log("  " + l));
  return lines;
}

// ------------------------------------------------------------------ browser

async function routeLocalPlugin(context) {
  const types = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
  await context.route(new RegExp("/sdkjs-plugins/(%7B|\\{)" + GUID + "(%7D|\\})/", "i"), async (route) => {
    let rel = "";
    try { rel = decodeURIComponent(new URL(route.request().url()).pathname).split("{" + GUID + "}/")[1] || ""; } catch {}
    for (const dir of LOCAL_DIRS) {
      const file = path.join(dir, rel);
      const inside = path.relative(dir, file);
      if (rel && inside && !inside.startsWith("..") && !path.isAbsolute(inside) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        return route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" } });
      }
    }
    return route.fulfill({ status: 404, body: "" });
  });
}

export async function openBrowser(opts = {}) {
  const localPlugin = opts.localPlugin ?? process.env.LOCAL_PLUGIN === "1";
  const browser = await pw.chromium.launch({ channel: "chrome", headless: opts.headless ?? process.env.HEADED !== "1" });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: "de-DE", serviceWorkers: localPlugin ? "block" : "allow" });
  if (localPlugin) await routeLocalPlugin(context);
  const page = await context.newPage();
  const consoleLog = [];
  context.on("page", (p) => p.on("console", (m) => consoleLog.push("[" + p.url().slice(0, 60) + "] " + m.type() + ": " + m.text())));
  page.on("console", (m) => consoleLog.push(m.type() + ": " + m.text()));
  return { browser, context, page, consoleLog, localPlugin, close: () => browser.close() };
}

/* authentik's flow executor: identification, then password. */
export async function authentikLogin(page, user) {
  const uid = page.locator('input[name="uidField"]:visible');
  await uid.waitFor({ timeout: 60000 });
  await uid.fill(user.username);
  await page.keyboard.press("Enter");
  // The password stage is rendered twice while it loads: a value typed too early is wiped by the
  // second render, and Enter does not submit it. Type into the visible field once it is stable,
  // check the value, then press the button.
  for (let attempt = 0; attempt < 3; attempt++) {
    const pwd = page.locator('input[name="password"]:visible');
    await pwd.waitFor({ timeout: 30000 });
    await sleep(1200);
    await pwd.click();
    await pwd.fill("");
    await pwd.pressSequentially(user.password, { delay: 5 });
    if ((await pwd.inputValue()).length !== user.password.length) continue;
    await page.locator('button[type="submit"]:visible').first().click();
    try {
      await page.waitForURL((u) => !/identitaet\.rathblume\.de\/if\/flow\/default-authentication-flow/.test(u.href), { timeout: 20000 });
      return;
    } catch { /* still on the flow page: try again */ }
  }
  throw new Error("authentik login did not complete for " + user.username);
}

export async function login(session, user) {
  const { page } = session;
  await page.goto(NC + "/login");
  await authentikLogin(page, user);
  await page.waitForURL((u) => u.hostname === "slides.internal.fernbedient.com" && !/\/login/.test(u.pathname), { timeout: 90000 });
  await page.waitForLoadState("domcontentloaded");
  user.ncUid = ncUid(user);
  return user;
}

export function ncUid(user) {
  const out = ssh(WEB, occ("user:list --output=json"));
  const d = JSON.parse(out.slice(out.indexOf("{")));
  const uid = Object.keys(d).find((k) => k === user.username || d[k] === user.name || d[k] === user.username);
  if (!uid) throw new Error("no Nextcloud account for " + user.username);
  return uid;
}

/* Copies a local deck into <uid>/files/Datenkrake-Test/ and returns its file id. */
export async function uploadDeck(session, user, localFile, name) {
  const remoteTmp = "/tmp/dk-test-deck-" + crypto.randomBytes(4).toString("hex") + ".pptx";
  const r = spawnSync("scp", ["-q", localFile, WEB + ":" + remoteTmp]);
  if (r.status !== 0) throw new Error("scp failed: " + r.stderr);
  const dst = `${NC_DATA}/${user.ncUid}/files/${TEST_DIR}/${name}`;
  ssh(WEB, `set -e
sudo install -d -o www-data -g www-data -m 0750 "${NC_DATA}/${user.ncUid}/files/${TEST_DIR}"
sudo install -o www-data -g www-data -m 0640 "${remoteTmp}" "${dst}"
rm -f "${remoteTmp}"
${occ(`files:scan --path="${user.ncUid}/files/${TEST_DIR}"`)} >/dev/null`);
  const id = await session.page.evaluate(async ([uid, dir, file]) => {
    const r = await fetch("/remote.php/dav/files/" + encodeURIComponent(uid) + "/" + dir + "/" + encodeURIComponent(file), {
      method: "PROPFIND", headers: { Depth: "0", "Content-Type": "application/xml", requesttoken: (window.OC && OC.requestToken) || "" },
      body: '<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop><oc:fileid/></d:prop></d:propfind>',
    });
    const m = /<oc:fileid>(\d+)<\/oc:fileid>/.exec(await r.text());
    return m ? Number(m[1]) : null;
  }, [user.ncUid, TEST_DIR, name]);
  if (!id) throw new Error("no file id for " + name);
  return id;
}

/* Downloads the saved deck back from Nextcloud (after the document server has saved it). */
export function downloadDeck(user, name) {
  const b64 = ssh(WEB, `sudo base64 -w0 "${NC_DATA}/${user.ncUid}/files/${TEST_DIR}/${name}"`);
  return Buffer.from(b64.trim(), "base64");
}

export async function openEditor(session, fileId) {
  const { page } = session;
  await page.goto(NC + "/apps/onlyoffice/" + fileId, { waitUntil: "domcontentloaded" });
  let editor = null;
  for (let i = 0; i < 240 && !editor; i++) {
    editor = page.frames().find((f) => /presentationeditor/.test(f.url()));
    if (!editor) await sleep(500);
  }
  if (!editor) throw new Error("the presentation editor did not appear");
  await editor.waitForFunction(() => window.editor && window.editor.isDocumentLoadComplete, null, { timeout: 120000 });
  await sleep(1500);
  return editor;
}

export function panelFrame(page) {
  return page.frames().find((f) => new RegExp(GUID, "i").test(decodeURIComponent(f.url())) && /index\.html/.test(f.url())) || null;
}

/* Starts the chart panel (like the toolbar button) and signs in to the chart library if asked. */
export async function openPanel(session, editor, opts = {}) {
  const { page } = session;
  let panel = panelFrame(page);
  if (!panel) {
    await editor.evaluate((guid) => window.editor.asc_pluginRun("asc.{" + guid + "}", 0, ""), GUID);
    for (let i = 0; i < 120 && !panel; i++) { panel = panelFrame(page); if (!panel) await sleep(500); }
  }
  if (!panel) throw new Error("the chart panel did not open");
  await panel.waitForSelector("#view-list:not([hidden]), #view-login:not([hidden])", { timeout: 60000 });
  if (await panel.$("#view-login:not([hidden])")) {
    if (opts.noLogin) return panel;
    const popupPromise = session.context.waitForEvent("page", { timeout: 30000 });
    await panel.click("#login");
    const popup = await popupPromise;
    await popup.waitForLoadState("domcontentloaded").catch(() => {});
    if (/identitaet/.test(popup.url()) && opts.user) await authentikLogin(popup, opts.user).catch(() => {});
    await panel.waitForSelector("#view-list:not([hidden])", { timeout: 90000 });
  }
  await panel.waitForFunction(() => window.__dk && window.__dk.S.M, null, { timeout: 60000 });
  return panel;
}

export async function waitApi(panel) {
  await panel.waitForFunction(() => window.__dk.S.api.ok !== null, null, { timeout: 30000 });
  return panel.evaluate(() => window.__dk.S.api.ok);
}

/* Reads every Datenkrake chart on the slides, with its source line and note text. */
export async function deckContents(panel) {
  return panel.evaluate(() => new Promise((resolve) => {
    window.__dk.command(function () {
      var pres = Api.GetPresentation(), out = [];
      for (var i = 0; i < pres.GetSlidesCount(); i++) {
        var slide = pres.GetSlideByIndex(i), oles = slide.GetAllOleObjects(), shapes = slide.GetAllShapes(), texts = [];
        for (var k = 0; k < shapes.length; k++) {
          try {
            var dc = shapes[k].GetDocContent();
            if (!dc) continue;
            var t = [];
            for (var e = 0; e < dc.GetElementsCount(); e++) { var p = dc.GetElement(e); if (p && p.GetText) t.push(p.GetText().replace(/[\r\n]+$/, "")); }
            texts.push(t.join("\n"));
          } catch (x) {}
        }
        var notes = "";
        try { var body = slide.GetNotesPage().GetBodyShape(); var d2 = body.GetDocContent(); for (var n = 0; n < d2.GetElementsCount(); n++) notes += d2.GetElement(n).GetText(); } catch (x) {}
        for (var j = 0; j < oles.length; j++) {
          out.push({ slide: i, data: oles[j].GetData(), x: oles[j].GetPosX(), y: oles[j].GetPosY(), w: oles[j].GetWidth(), h: oles[j].GetHeight(), texts: texts, notes: notes });
        }
      }
      var freeze = null;
      try { freeze = pres.GetCustomProperties().Get("datenkrake-freeze"); } catch (x) {}
      return { charts: out, freeze: freeze, count: pres.GetSlidesCount(), cur: pres.GetCurSlideIndex() };
    }, {}).then(resolve);
  }));
}

/* Selects the first OLE object on the current slide whose data contains `sub` and puts the
 * panel into edit mode for it, the way the selection banner's "Bearbeiten" does. */
export async function editOle(panel, sub) {
  const selected = await panel.evaluate((sub) => window.__dk.command(function () {
    var s = Asc.scope, slide = Api.GetPresentation().GetCurrentSlide(), oles = slide.GetAllOleObjects();
    for (var i = 0; i < oles.length; i++) {
      if (oles[i].GetData().indexOf(s.sub) >= 0) { oles[i].Select(); return true; }
    }
    return false;
  }, { sub }), sub);
  if (!selected) throw new Error("no OLE object with " + sub + " on the current slide");
  await sleep(300);
  const list = await panel.evaluate(() => window.__dk.method("GetSelectedOleObjects", []));
  const o = (list || []).find((x) => x && String(x.data || "").indexOf(sub) >= 0);
  if (!o) throw new Error("GetSelectedOleObjects did not return the object: " + JSON.stringify(list).slice(0, 300));
  await panel.evaluate((o) => window.__dk.enterEdit(o.objectId, o.data), o);
  await panel.waitForSelector("#view-preview:not([hidden])", { timeout: 20000 });
  return o;
}

export async function closePanel(panel) {
  await panel.evaluate(() => window.Asc.plugin.executeCommand("close", "")).catch(() => {});
  await sleep(1500);
}

/* Double-clicks an OLE object in the slide canvas (panel closed), which opens the panel on it.
 * The object's position in EMU is converted with the editor's own drawing document. */
export async function doubleClickOle(session, editor, ole) {
  const pt = await editor.evaluate(([x, y, w, h, slide]) => {
    const dd = window.editor.WordControl.m_oDrawingDocument;
    const mm = 1 / 36000;
    const p = dd.ConvertCoordsToCursorWR((x + w / 2) * mm, (y + h / 2) * mm, slide);
    return p ? { X: p.X, Y: p.Y } : null;
  }, [ole.x, ole.y, ole.w, ole.h, ole.slide]);
  if (!pt) throw new Error("could not convert the object position");
  const box = await (await editor.frameElement()).boundingBox();
  await session.page.mouse.dblclick(box.x + pt.X, box.y + pt.Y);
  return pt;
}

/* Leaves the editor and waits until Nextcloud has the file the document server saved. */
export async function closeEditorAndWaitForSave(session, user, name, timeoutMs = 180000) {
  const file = `${NC_DATA}/${user.ncUid}/files/${TEST_DIR}/${name}`;
  const before = ssh(WEB, `sudo stat -c %Y "${file}"`).trim();
  await sleep(15000);          // co-editing sends changes on a timer; leaving earlier loses them
  await session.page.goto("about:blank");
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const now = ssh(WEB, `sudo stat -c %Y "${file}"`).trim();
    if (now !== before) { await sleep(3000); return true; }
    await sleep(5000);
  }
  return false;
}

/* Serves a modified copy of index.json or app/index.json to this browser only. */
export async function patchIndex(context, which, patch) {
  const rx = which === "app" ? /\/datenkrake-charts\/app\/index\.json/ : /\/datenkrake-charts\/index\.json/;
  await context.route(rx, async (route) => {
    const resp = await route.fetch();
    const json = await resp.json();
    patch(json);
    await route.fulfill({ response: resp, body: JSON.stringify(json), headers: { ...resp.headers(), "content-type": "application/json", "content-encoding": "" } });
  });
}

export function checker() {
  let passed = 0, failed = 0;
  const results = [];
  const check = (name, ok, detail) => {
    if (ok) passed++; else failed++;
    results.push({ name, ok: !!ok, detail });
    console.log((ok ? "PASS " : "FAIL ") + name + (detail !== undefined && detail !== "" ? "  — " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""));
  };
  check.summary = () => { console.log(`\n${passed} passed, ${failed} failed`); return { passed, failed, results }; };
  return check;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes("--cleanup")) {
  deleteUsers();
}
