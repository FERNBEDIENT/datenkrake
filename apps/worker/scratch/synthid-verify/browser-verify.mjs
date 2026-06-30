/**
 * Drive headful system-Chrome through OpenAI's public "Verify" tool, uploading
 * each thumbnail variant from manifest.json and capturing the provenance result.
 * Each upload lets the page's own Turnstile widget mint a fresh token.
 *
 * Resume-aware (skips prior HTTP-200s in results.json), writes results after EVERY
 * variant (crash-safe), throttles + backs off on OpenAI's 429 upload limit, and
 * relaunches the whole browser on a detached-frame / connection-closed crash.
 *
 *   node browser-verify.mjs ./thumbs
 *   DELAY=30000 BACKOFF=180000 RETRIES=4 node browser-verify.mjs ./thumbs
 */
import puppeteer from "puppeteer-core";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const URL = "https://openai.com/de-DE/research/verify/";
const DIR = resolve(process.argv[2] ?? "./thumbs");
const RESULTS_PATH = join(DIR, "results.json");
const DELAY = Number(process.env.DELAY ?? 30000);
const BACKOFF = Number(process.env.BACKOFF ?? 180000);
const RETRIES = Number(process.env.RETRIES ?? 4);

let manifest = JSON.parse(readFileSync(join(DIR, "manifest.json"), "utf8"));
if (process.env.MAX) manifest = manifest.slice(0, Number(process.env.MAX));

const prior = existsSync(RESULTS_PATH) ? JSON.parse(readFileSync(RESULTS_PATH, "utf8")) : [];
const done = new Map(prior.filter((r) => r.status === 200).map((r) => [String(r.thumb_id), r]));
const todo = manifest.filter((m) => !done.has(String(m.thumb_id)));
console.log(`${manifest.length} variants · ${done.size} already done · ${todo.length} to do`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const order = new Map(manifest.map((m, i) => [String(m.thumb_id), i]));

function saveResults(freshArr) {
  const merged = [...done.values(), ...freshArr.filter(Boolean)];
  merged.sort((a, b) => (order.get(String(a.thumb_id)) ?? 0) - (order.get(String(b.thumb_id)) ?? 0));
  writeFileSync(RESULTS_PATH, JSON.stringify(merged, null, 2));
}

let browser;
let page;
let pending = null;

async function newPage() {
  const p = await browser.newPage();
  await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, "webdriver", { get: () => undefined }));
  p.setDefaultTimeout(90000);
  p.on("response", async (r) => {
    if (!r.url().includes("provenance_checks") || r.request().method() !== "POST") return;
    let body = null;
    try {
      body = JSON.parse(await r.text());
    } catch {}
    if (pending) {
      const cb = pending;
      pending = null;
      cb.resolve({ status: r.status(), body });
    }
  });
  return p;
}

async function launchBrowser() {
  browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: false,
    defaultViewport: { width: 1280, height: 1000 },
    ignoreDefaultArgs: ["--enable-automation"],
    args: ["--no-first-run", "--no-default-browser-check", "--disable-blink-features=AutomationControlled", "--start-maximized"],
  });
  page = await newPage();
}

async function relaunch() {
  try {
    await browser?.close();
  } catch {}
  await sleep(2000);
  await launchBrowser();
}

async function loadFresh() {
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
  await sleep(2500);
  try {
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button,[role="button"]')].find((x) => /alle akzeptieren/i.test(x.textContent || ""));
      if (b) b.click();
    });
  } catch {}
  await sleep(6000);
}

function waitProvenance(ms = 70000) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => {
      pending = null;
      rej(new Error("timeout waiting for provenance_checks"));
    }, ms);
    pending = { resolve: (v) => (clearTimeout(t), res(v)) };
  });
}

function summarise(results) {
  if (!Array.isArray(results)) return "no-results";
  const c2pa = results.find((r) => r.type === "c2pa");
  const synth = results.find((r) => r.type === "synthid");
  const synthTag = synth?.outcome === "detected" ? "synthid=DETECTED" : `synthid=${synth?.outcome ?? "?"}`;
  const c2paTag = c2pa?.outcome === "detected" ? `c2pa=DETECTED(${c2pa.issuer ?? "?"})` : `c2pa=${c2pa?.outcome ?? c2pa?.validation_state ?? "?"}`;
  return `${synthTag}  ${c2paTag}`;
}

const isCrash = (msg) => /detached Frame|Target closed|Session closed|Connection closed|Protocol error/i.test(msg);

await launchBrowser();
await loadFresh();

const fresh = [];
for (let i = 0; i < todo.length; i++) {
  const m = todo[i];
  const absPath = join(DIR, m.file);
  const tag = `[${i + 1}/${todo.length}] ${m.file} ${m.video_id}`;
  let saved = null;

  for (let n = 1; n <= RETRIES; n++) {
    try {
      if (i > 0 || n > 1) await loadFresh();
      const input = await page.waitForSelector('input[type="file"]', { timeout: 30000 });
      const waiter = waitProvenance();
      await input.uploadFile(absPath);
      const { status, body } = await waiter;
      if (status === 429) {
        console.log(`${tag}  429 rate-limited (${n}/${RETRIES}) — backoff ${BACKOFF / 1000}s`);
        await sleep(BACKOFF);
        continue;
      }
      saved = { ...m, status, results: body?.results ?? null, raw: body };
      console.log(`${tag}  ${status === 200 ? summarise(body?.results) : `HTTP ${status} ${JSON.stringify(body).slice(0, 70)}`}`);
      break;
    } catch (e) {
      const msg = String(e);
      console.log(`${tag}  attempt ${n}/${RETRIES} failed: ${msg.slice(0, 80)}`);
      if (isCrash(msg)) {
        console.log("  -> browser crash, relaunching");
        await relaunch();
      }
      if (n === RETRIES) saved = { ...m, status: null, error: msg };
      else await sleep(5000);
    }
  }
  fresh.push(saved);
  saveResults(fresh); // crash-safe: persist after every variant
  await sleep(DELAY);
}

// Final roll-up.
const merged = [...done.values(), ...fresh.filter(Boolean)].sort(
  (a, b) => (order.get(String(a.thumb_id)) ?? 0) - (order.get(String(b.thumb_id)) ?? 0),
);
console.log("\n" + "=".repeat(78));
const byVideo = new Map();
for (const r of merged) {
  if (!byVideo.has(r.video_id)) byVideo.set(r.video_id, []);
  byVideo.get(r.video_id).push(r);
}
let detected = 0;
let errs = 0;
for (const [vid, rs] of byVideo) {
  console.log(`\n▶ ${vid}  ${(rs[0].published_at ?? "").slice(0, 10)}  ${(rs[0].video_title ?? "").slice(0, 55)}`);
  for (const r of rs) {
    const line = r.status === 200 ? summarise(r.results) : r.error ? `ERROR ${String(r.error).slice(0, 50)}` : `HTTP ${r.status}`;
    if (line.includes("DETECTED")) detected++;
    if (r.status !== 200) errs++;
    console.log(`    [${r.thumb_id}] ${line}`);
  }
}
console.log("\n" + "=".repeat(78));
console.log(`done · ${merged.length} variants · ${detected} detected · ${errs} unresolved`);

await sleep(1500);
await browser.close();
