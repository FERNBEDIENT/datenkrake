// Shared helpers for the Node build scripts: load the deck's browser JS (fmt, attendees,
// notes) into a vm context, read the data files, list the slides, serve the deck over HTTP,
// and find Playwright.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TALK = path.resolve(HERE, "..");
export const DECK = path.join(TALK, "deck");

export function readJSON(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

// Fmt, Attendees and Notes from deck/js, the same code the browser runs.
export function loadDeckJS() {
  const sandbox = { console, Intl, Date, Math, JSON, Number, String, Array, Object, RegExp, isFinite };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ["fmt.js", "attendees.js", "notes.js"]) {
    vm.runInContext(fs.readFileSync(path.join(DECK, "js", f), "utf8"), sandbox, { filename: f });
  }
  return { Fmt: sandbox.Fmt, Attendees: sandbox.Attendees, Notes: sandbox.Notes };
}

export function loadData() {
  const data = readJSON(path.join(DECK, "data", "deck-data.json"), {}) || {};
  return {
    data: { meta: data.meta || {}, channels: data.channels || {}, facts: data.facts || {} },
    notes: readJSON(path.join(DECK, "data", "notizen.json"), {}) || {},
    anwesend: readJSON(path.join(DECK, "data", "anwesend.json"), null),
  };
}

// The slide files in talk order, as listed in index.html.
export function slideFiles() {
  const html = fs.readFileSync(path.join(DECK, "index.html"), "utf8");
  return [...html.matchAll(/<script[^>]+src="(slides\/[^"]+\.js)"/g)].map((m) => m[1]);
}

// Static parse of Deck.slide({...}) calls; good enough when Playwright is missing.
export function staticSlideList() {
  const out = [];
  for (const rel of slideFiles()) {
    let src;
    try {
      src = fs.readFileSync(path.join(DECK, rel), "utf8");
    } catch {
      continue;
    }
    const blocks = src.split(/Deck\.slide\(\s*\{/).slice(1);
    for (const b of blocks) {
      const get = (k) => (new RegExp(`\\b${k}:\\s*["']([^"']+)["']`).exec(b) || [])[1];
      const id = get("id");
      if (!id) continue;
      const minutes = Number((/\bminutes:\s*([\d.]+)/.exec(b) || [])[1] || 1);
      const steps = Number((/\bsteps:\s*(\d+)/.exec(b) || [])[1] || 0);
      const req = (/\brequires:\s*\[([^\]]*)\]/.exec(b) || [])[1] || "";
      out.push({
        id, title: get("title") || null, part: get("part") || "start", speaker: get("speaker") || "beide",
        type: get("type") || "zusammenhang", minutes, steps,
        requires: [...req.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]),
      });
    }
  }
  return out;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".md": "text/markdown; charset=utf-8" };

// A tiny static server for deck/ on a free port. Returns { url, close }.
export function serveDeck() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const file = path.join(DECK, u === "/" ? "index.html" : u);
      if (!file.startsWith(DECK)) { res.writeHead(403).end(); return; }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404).end(); return; }
        res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
        res.end(buf);
      });
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ url: `http://127.0.0.1:${port}/`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

// Playwright is not installed in this repo; it is taken from NODE_PATH (see README).
export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try {
    return require("playwright");
  } catch {
    return null;
  }
}
