import puppeteer from "puppeteer-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const URL = "https://openai.com/de-DE/research/verify/";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: false,
  defaultViewport: { width: 1280, height: 1000 },
  args: ["--no-first-run", "--no-default-browser-check"],
});
const page = (await browser.pages())[0] ?? (await browser.newPage());
page.setDefaultTimeout(60000);

const seen = [];
page.on("response", (r) => {
  const u = r.url();
  if (u.includes("provenance") || u.includes("verify/api")) seen.push(`${r.status()} ${u}`);
});

console.log("navigating...");
await page.goto(URL, { waitUntil: "networkidle2", timeout: 90000 });
await new Promise((r) => setTimeout(r, 4000));

const info = await page.evaluate(() => {
  const inputs = [...document.querySelectorAll('input[type="file"]')].map((el) => ({
    name: el.name,
    accept: el.accept,
    hidden: el.offsetParent === null,
    id: el.id,
  }));
  const buttons = [...document.querySelectorAll('button,[role="button"]')]
    .map((b) => (b.textContent || "").trim())
    .filter(Boolean)
    .slice(0, 30);
  const iframes = [...document.querySelectorAll("iframe")].map((f) => f.src).slice(0, 10);
  return { title: document.title, url: location.href, inputs, buttons, iframes };
});

console.log(JSON.stringify(info, null, 2));
await page.screenshot({ path: "recon.png", fullPage: true });
console.log("screenshot -> recon.png");
console.log("verify-related responses:", seen);

await new Promise((r) => setTimeout(r, 1500));
await browser.close();
