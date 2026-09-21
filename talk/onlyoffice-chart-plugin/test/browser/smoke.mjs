// First look: one throwaway user, a copy of the talk deck, the panel with the local code.
//   LOCAL_PLUGIN=1 node talk/onlyoffice-chart-plugin/test/browser/smoke.mjs
import path from "node:path";
import { createUsers, deleteUsers, openBrowser, login, uploadDeck, openEditor, openPanel, waitApi, checker, OUT, ROOT } from "./harness.mjs";

const check = checker();
const users = createUsers([{ key: "a", group: true }]);
let session = null;
try {
  session = await openBrowser();
  await login(session, users.a);
  check("login through authentik", !!users.a.ncUid, users.a.ncUid);
  const fileId = await uploadDeck(session, users.a, path.join(ROOT, "../out/CCC-Talk-v1.pptx"), "smoke.pptx");
  const editor = await openEditor(session, fileId);
  const panel = await openPanel(session, editor, { user: users.a });
  const ok = await waitApi(panel);
  check("panel open, API reachable", ok === true);
  await panel.waitForSelector("#start:not([hidden]) h3", { timeout: 20000 });
  const heads = await panel.$$eval("#start h3", (hs) => hs.map((h) => h.textContent));
  check("start page sections", ["Empfohlen", "Nach Frage", "Zuletzt benutzt", "Schon im Deck", "Favoriten", "Mappen"].every((h) => heads.includes(h)), heads.join(" | "));
  await session.page.screenshot({ path: path.join(OUT, "smoke-editor.png") });
  console.log(session.consoleLog.filter((l) => /error/i.test(l)).slice(0, 10).join("\n"));
} catch (e) {
  check("no exception", false, String(e && e.stack || e));
  if (session) await session.page.screenshot({ path: path.join(OUT, "smoke-error.png") }).catch(() => {});
} finally {
  if (session) await session.close();
  deleteUsers();
  check.summary();
}
