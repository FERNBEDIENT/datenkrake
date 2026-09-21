// Once after a plugin deploy: does Firefox get the new plugin files? The editor's service worker
// keeps plugin files per /9.4.0-<hash>/ path, so this opens the deployed panel (no local files)
// in Playwright's Firefox and looks for Firefox's request of scripts/app.js in the nginx log.
//
//   node talk/onlyoffice-chart-plugin/test/browser/firefox_check.mjs
// Needs Playwright's Firefox: node <jmap-webmail>/node_modules/playwright-core/cli.js install firefox
import path from "node:path";
import { createRequire } from "node:module";
import { createUsers, deleteUsers, login, uploadDeck, openEditor, openPanel, waitApi, checker, ssh, WEB, OUT, ROOT } from "./harness.mjs";

const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_CORE || "C:/Users/info/Downloads/jmap-webmail/node_modules/playwright-core");
const check = checker();
const users = createUsers([{ key: "f", group: true }]);
let browser = null;

try {
  browser = await pw.firefox.launch({ headless: process.env.HEADED !== "1" });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: "de-DE" });
  const page = await context.newPage();
  const s = { browser, context, page, consoleLog: [], close: () => browser.close() };
  const ua = await page.evaluate(() => navigator.userAgent);
  check("the browser is Firefox", /Firefox/.test(ua), ua);
  await login(s, users.f);
  const fileId = await uploadDeck(s, users.f, path.join(ROOT, "../out/CCC-Talk-v1.pptx"), "firefox.pptx");
  const editor = await openEditor(s, fileId);
  const panel = await openPanel(s, editor, { user: users.f });
  check("API reachable from Firefox", await waitApi(panel));
  const isNew = await panel.evaluate(() => !!document.getElementById("view-custom") && !!window.DKSearch && !!window.DKModel);
  check("Firefox runs the new panel (custom-chart view, shared search)", isNew);
  const pluginUrl = await panel.evaluate(() => location.pathname);
  const log = ssh(WEB, `sudo sh -c 'grep -h "92168885" /var/log/nginx/*access*.log 2>/dev/null | grep "scripts/app.js" | grep "Firefox" | tail -2'`);
  check("nginx served scripts/app.js to Firefox", /Firefox/.test(log), log.trim().split("\n").pop());
  check("under the current editor version path", log.includes(pluginUrl.split("/sdkjs-plugins/")[0]), pluginUrl.split("/sdkjs-plugins/")[0]);
  await page.screenshot({ path: path.join(OUT, "firefox-panel.png") });
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
} finally {
  if (browser) await browser.close();
  deleteUsers();
  check.summary();
}
