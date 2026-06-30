import puppeteer from "puppeteer-core";
import { resolve, join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const URL = "https://openai.com/de-DE/research/verify/";
const DIR = resolve(process.argv[2] ?? "./thumbs");
const FILE = process.argv[3] ?? "281590.jpg";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: false,
  defaultViewport: { width: 1280, height: 1000 },
  ignoreDefaultArgs: ["--enable-automation"],
  args: [
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-blink-features=AutomationControlled",
    "--start-maximized",
  ],
});
const page = (await browser.pages())[0] ?? (await browser.newPage());
await page.evaluateOnNewDocument(() => {
  Object.defineProperty(navigator, "webdriver", { get: () => undefined });
});
page.setDefaultTimeout(60000);

page.on("request", (r) => {
  const u = r.url();
  if (u.includes("openai.com") && (u.includes("/api/") || u.includes("provenance") || u.includes("turnstile") || u.includes("challenge")))
    console.log(`REQ  ${r.method()} ${u.slice(0, 110)}`);
});
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("openai.com") && (u.includes("/api/") || u.includes("provenance") || u.includes("turnstile") || u.includes("challenge")))
    console.log(`RES  ${r.status()} ${u.slice(0, 110)}`);
});
page.on("framenavigated", (f) => {
  if (f.url().includes("turnstile") || f.url().includes("challenge")) console.log(`FRAME ${f.url().slice(0, 110)}`);
});

await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 2000));
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button,[role="button"]')].find((x) => /alle akzeptieren/i.test(x.textContent || ""));
  if (b) b.click();
});
await new Promise((r) => setTimeout(r, 6000)); // let managed Turnstile settle

console.log("uploading", FILE);
const input = await page.$('input[type="file"]');
await input.uploadFile(join(DIR, FILE));

// watch for 30s
await new Promise((r) => setTimeout(r, 30000));

const state = await page.evaluate(() => {
  const txt = document.body.innerText.replace(/\s+/g, " ").slice(0, 600);
  const iframes = [...document.querySelectorAll("iframe")].map((f) => ({ src: f.src, title: f.title })).slice(0, 10);
  return { txt, iframes };
});
console.log("\n--- page text ---\n", state.txt);
console.log("\n--- iframes ---\n", JSON.stringify(state.iframes, null, 2));
await page.screenshot({ path: "debug.png", fullPage: true });
console.log("screenshot -> debug.png");

await browser.close();
