// datenkrake-charts-api: search, favourites, collections, usage, frozen app charts and custom
// charts for the Datenkrake chart panel (and later for Office-KI).
//
// Runs on VM 100 in /opt/datenkrake-charts-api (docker compose, host network, 127.0.0.1 only).
// nginx proxies https://office.internal.fernbedient.com/datenkrake-charts/api/ to it behind the
// same oauth2-proxy auth_request as the chart library, and passes the signed-in user as
// X-Datenkrake-User. That header is trusted only from loopback; without it every request is
// refused. No dependencies: Node 22 with node:sqlite. Search and scoring are the panel's own
// model.js and search.js, loaded from the plugin folder, so both give the same answers.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";

const CFG = {
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT || 4183),
  publicDir: process.env.DK_PUBLIC || "/data/public",
  pluginDir: process.env.DK_PLUGIN || "/plugin",
  dbPath: process.env.DK_DB || "/data/db/charts.sqlite",
  python: process.env.DK_PYTHON || "python3",
  worker: process.env.DK_WORKER || new URL("./render_worker.py", import.meta.url).pathname,
  jobTimeoutMs: Number(process.env.DK_JOB_TIMEOUT_MS || 180000),
  trusted: new Set((process.env.DK_TRUSTED || "127.0.0.1,::1,::ffff:127.0.0.1").split(",")),
  maxBody: 64 * 1024,
};
const RENDER_VERSION = 1;
const PREFIXES = ["/datenkrake-charts/api/v1", "/api/v1"];
const require = createRequire(import.meta.url);
const Model = require(path.join(CFG.pluginDir, "scripts/model.js"));
const Search = require(path.join(CFG.pluginDir, "scripts/search.js"));
const started = Date.now();

function log(event, data) {
  process.stdout.write(JSON.stringify({ t: new Date().toISOString(), event, ...data }) + "\n");
}

// ------------------------------------------------------------------ database

fs.mkdirSync(path.dirname(CFG.dbPath), { recursive: true });
const db = new DatabaseSync(CFG.dbPath);
db.exec(`
  pragma journal_mode = wal;
  create table if not exists favorites (chart text primary key, created_by text not null, created_at integer not null);
  create table if not exists collections (id text primary key, name text not null, note text not null default '',
    created_by text not null, created_at integer not null, updated_by text not null, updated_at integer not null);
  create table if not exists collection_items (collection_id text not null, position integer not null, chart text not null,
    variant text not null default '', note text not null default '', added_by text not null, added_at integer not null,
    primary key (collection_id, chart));
  create table if not exists usage (id integer primary key autoincrement, user text not null, event text not null,
    chart text not null, variant text not null default '', at integer not null);
  create index if not exists usage_chart on usage (chart, event);
  create table if not exists custom_charts (id text primary key, params text not null, status text not null,
    created_by text not null, created_at integer not null, updated_at integer not null, result text, message text);
  create table if not exists archive (sha256 text primary key, chart text not null, created_by text not null,
    created_at integer not null, bytes integer not null);
`);
const q = (sql) => db.prepare(sql);

// ------------------------------------------------------------------ model

const S0 = { M: null, S: null, stamp: "", checked: 0, questions: null, vocab: null, error: "" };

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { if (fallback !== undefined) return fallback; throw e; }
}
function mtime(file) {
  try { return fs.statSync(file).mtimeMs; } catch { return 0; }
}
const SOURCES = () => [
  path.join(CFG.publicDir, "index.json"), path.join(CFG.publicDir, "app/index.json"),
  path.join(CFG.pluginDir, "data/curation.json"), path.join(CFG.pluginDir, "data/synonyms.json"),
  path.join(CFG.pluginDir, "data/questions.json"),
];

function customRecords(where = "status = 'done'") {
  return q(`select * from custom_charts where ${where} order by created_at`).all().map(recordOut);
}

function loadModel(force) {
  const now = Date.now();
  if (!force && S0.M && now - S0.checked < 30000) return S0;
  S0.checked = now;
  const stamp = SOURCES().map(mtime).join("|");
  if (!force && S0.M && stamp === S0.stamp) return S0;
  const t0 = Date.now();
  const ix = readJson(path.join(CFG.publicDir, "index.json"));
  const appIx = readJson(path.join(CFG.publicDir, "app/index.json"), null);
  const curation = readJson(path.join(CFG.pluginDir, "data/curation.json"), {});
  S0.vocab = readJson(path.join(CFG.pluginDir, "data/synonyms.json"), {});
  S0.questions = readJson(path.join(CFG.pluginDir, "data/questions.json"), { questions: [] });
  const M = Model.prepare(ix, appIx, { curation, custom: customRecords() });
  Model.applySignals(M, signals());
  S0.M = M;
  S0.S = Search.build(M, S0.vocab);
  S0.stamp = stamp;
  log("model", { charts: M.charts.length, families: Object.keys(M.byFamily).length, ms: Date.now() - t0, version: ix.version });
  return S0;
}

function signals() {
  const out = {};
  for (const r of q("select chart, count(*) n from favorites group by chart").all()) (out[r.chart] ||= {}).fav = r.n;
  for (const r of q("select chart, count(*) n from usage where event = 'insert' group by chart").all()) (out[r.chart] ||= {}).ins = r.n;
  return out;
}

// ------------------------------------------------------------------ JSON views

function chartOut(M, c, extra) {
  if (!c) return null;
  const o = {
    name: c.name, source: c.source, source_label: M.sourceLabel[c.source] || c.source, level: c.level,
    level_label: M.index.levels[c.level] || "", family: c.family, family_title: Model.familyTitle(M, c.family),
    title: c.headline, claim: c.claim || "", caveat: c.caveat || "", footer: c.footer || "",
    thumb_url: "/datenkrake-charts/" + Model.thumbPath(c),
    png_urls: Object.fromEntries(c.variants.map((v) => [v, "/datenkrake-charts/" + Model.pngPath(c, v)])),
    variants: c.variants, width: c.w, height: c.h,
    channel: c.channel ? { handle: c.channel[0], title: c.channel[1] } : null,
    video: c.video || null, video_title: c.videoTitle || null,
    metric: c.metric ? { id: c.metric[0], label: c.metric[1], unit: c.metric[2] } : null,
    topic: c.topic || "", topic_label: M.topicLabel[c.topic] || "", form: c.form, page: c.page || "",
    n: c.n || 0, views: c.views || 0, score: c.rankScore, score_words: c.words || [],
  };
  if (c.source === "custom") Object.assign(o, { custom_id: c.id, created_by: c.createdBy, created_at: c.createdAt, params: c.params });
  return extra ? Object.assign(o, extra) : o;
}

function recordOut(r) {
  const res = r.result ? JSON.parse(r.result) : {};
  const params = JSON.parse(r.params);
  return {
    id: r.id, status: r.status, message: r.message || "", created_by: r.created_by,
    created_at: new Date(r.created_at).toISOString(), updated_at: new Date(r.updated_at).toISOString(),
    params, channels: params.channels || (params.series || []).flatMap((s) => s.channels).slice(0, 1),
    video: params.video || "", ...res,
    paths: r.status === "done" ? {
      "mit-hinweisen": `custom/${r.id}/mit-hinweisen.png`, "ohne-hinweise": `custom/${r.id}/ohne-hinweise.png`,
      thumb: `custom/${r.id}/thumb.webp`,
    } : null,
  };
}

// ------------------------------------------------------------------ render worker

const W = { proc: null, ready: false, catalog: null, byId: {}, queue: [], busy: null, timer: null, starts: 0, info: null };

function startWorker() {
  W.ready = false;
  W.starts++;
  const env = { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" };
  const proc = spawn(CFG.python, [CFG.worker], { env, stdio: ["pipe", "pipe", "pipe"] });
  W.proc = proc;
  const t0 = Date.now();
  readline.createInterface({ input: proc.stdout }).on("line", (line) => {
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    if (msg.type === "ready") {
      W.info = { ...msg, ready_ms: Date.now() - t0 };
      log("worker_ready", W.info);
      proc.stdin.write(JSON.stringify({ cmd: "catalog" }) + "\n");
    } else if (msg.type === "catalog") {
      W.catalog = msg.metrics;
      W.byId = Object.fromEntries(msg.metrics.map((m) => [m.id, m]));
      W.ready = true;
      pump();
    } else if (msg.type === "result") {
      finishJob(msg);
    } else if (msg.type === "fatal") {
      log("worker_fatal", msg);
    }
  });
  readline.createInterface({ input: proc.stderr }).on("line", (line) => {
    if (!/Warning|warn\(/.test(line)) log("worker_stderr", { line: line.slice(0, 500) });
  });
  proc.on("exit", (code, sig) => {
    log("worker_exit", { code, sig });
    if (W.busy) finishJob({ id: W.busy.id, status: "error", message: "Der Zeichendienst wurde neu gestartet. Bitte noch einmal versuchen." });
    W.proc = null;
    W.ready = false;
    setTimeout(startWorker, Math.min(60000, 2000 * W.starts));
  });
}

function pump() {
  if (!W.ready || W.busy || !W.queue.length) return;
  const job = W.queue.shift();
  W.busy = job;
  q("update custom_charts set status = 'running', updated_at = ? where id = ?").run(Date.now(), job.id);
  W.proc.stdin.write(JSON.stringify({ cmd: "render", id: job.id, params: job.params }) + "\n");
  W.timer = setTimeout(() => {
    log("job_timeout", { id: job.id });
    const p = W.proc;
    finishJob({ id: job.id, status: "error", message: "Das Zeichnen hat zu lange gedauert (über " + Math.round(CFG.jobTimeoutMs / 1000) + " s). Einen kleineren Umfang wählen." });
    if (p) p.kill("SIGKILL");
  }, CFG.jobTimeoutMs);
}

function finishJob(msg) {
  if (!W.busy || W.busy.id !== msg.id) return;
  clearTimeout(W.timer);
  W.busy = null;
  const now = Date.now();
  if (msg.status === "done") {
    const { type, id, status, ...result } = msg;
    q("update custom_charts set status = 'done', result = ?, message = '', updated_at = ? where id = ?").run(JSON.stringify(result), now, msg.id);
    const rec = recordOut(q("select * from custom_charts where id = ?").get(msg.id));
    if (S0.M) {
      const c = Model.addCustom(S0.M, rec);
      if (c) { Model.applySignals(S0.M, signals()); Search.addCharts(S0.S, [c]); }
    }
    log("job_done", { id: msg.id, ms: msg.ms, rss_mb: msg.rss_mb });
  } else {
    const { type, id, status, message, ...rest } = msg;
    q("update custom_charts set status = ?, result = ?, message = ?, updated_at = ? where id = ?")
      .run(status === "refused" ? "refused" : "error", JSON.stringify(rest), message || "", now, msg.id);
    log("job_" + status, { id: msg.id, message });
  }
  pump();
}

// ------------------------------------------------------------------ custom chart parameters

class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}
const bad = (msg, extra) => new HttpError(400, msg, extra);

function groupInfo(M, id) {
  const [dim, value] = String(id || "").split(":");
  const col = (M.index.channel_columns || []).indexOf(dim);
  const facet = M.index.facets.groups.find((g) => g[0] === dim);
  const val = facet && facet[2].find((v) => v[0] === value);
  if (col < 0 || !facet || !val) throw bad("Diese Kanalgruppe gibt es nicht: " + id);
  const handles = M.index.channels.filter((ch) => ch[col] === value).map((ch) => ch[0]).sort();
  const label = facet[1].replace(/\s*\(.*\)\s*$/, "") + " " + val[1];
  return { id, label, handles };
}

function channelHandle(M, h) {
  if (!M.channelByHandle[h]) throw bad("Diesen Kanal gibt es nicht: " + h);
  return h;
}

/* Request body -> normalised parameters (what the worker gets and what the cache key is). */
function normalize(body, M) {
  if (!W.catalog) throw new HttpError(503, "Der Zeichendienst startet noch. Bitte in einer Minute noch einmal versuchen.");
  const metric = W.byId[String(body.metric || "")];
  if (!metric) throw bad("Diese Messgröße gibt es nicht.");
  if (metric.status !== "charted") throw bad(`„${metric.label}“ hat kein Bild: ${metric.reason}`);
  const scopes = metric.scopes || {};
  const scope = String(body.scope || "");
  const need = (s) => { if (!scopes[s]) throw bad(`Für „${metric.label}“ ist dieser Umfang nicht möglich. Möglich: ${Object.keys(scopes).map(scopeLabel).join(", ")}.`); };
  const compare = ["corpus", "none", "group"].includes(body.compare) ? body.compare : "corpus";
  const p = { metric: metric.id, scope };
  if (scope === "all") {
    need("all");
  } else if (scope === "channel") {
    const h = channelHandle(M, String((body.channels || [])[0] || body.channel || ""));
    if (compare === "group") {
      need("channel_vs_group");
      const g = groupInfo(M, body.group);
      Object.assign(p, { compare, group: g.id, channels: [h], label: `${h} gegen ${g.label}`,
        series: [{ label: h, channels: [h] }, { label: `${g.label} ohne ${h}`, channels: g.handles.filter((x) => x !== h) }] });
    } else {
      need("channel");
      Object.assign(p, { compare, channels: [h], label: h });
    }
  } else if (scope === "channels") {
    need("channels");
    const hs = [...new Set((body.channels || []).map((h) => channelHandle(M, String(h))))].sort();
    if (hs.length < 2 || hs.length > 4) throw bad("Für einen Vergleich 2 bis 4 Kanäle wählen.");
    Object.assign(p, { channels: hs, label: hs.join(", "), series: hs.map((h) => ({ label: h, channels: [h] })) });
  } else if (scope === "group") {
    need("group");
    const g = groupInfo(M, body.group);
    Object.assign(p, { compare: compare === "group" ? "corpus" : compare, group: g.id, channels: g.handles, label: g.label });
  } else if (scope === "groups") {
    need("groups");
    const gs = [...new Set((body.groups || []).map(String))].sort().map((id) => groupInfo(M, id));
    if (gs.length < 2 || gs.length > 4) throw bad("Für einen Vergleich 2 bis 4 Kanalgruppen wählen.");
    Object.assign(p, { groups: gs.map((g) => g.id), label: gs.map((g) => g.label).join(" / "),
      series: gs.map((g) => ({ label: g.label, channels: g.handles })) });
  } else if (scope === "video") {
    need("video");
    const v = String(body.video || "");
    if (!/^[A-Za-z0-9_-]{11}$/.test(v)) throw bad("Eine Video-ID hat 11 Zeichen.");
    p.video = v;
  } else {
    throw bad("Unbekannter Umfang: " + scope);
  }
  const key = JSON.stringify({ v: RENDER_VERSION, metric: p.metric, scope: p.scope, channels: p.channels || null,
    group: p.group || null, groups: p.groups || null, compare: p.compare || null, video: p.video || null });
  return { params: p, id: crypto.createHash("sha256").update(key).digest("hex").slice(0, 16) };
}

function scopeLabel(s) {
  return { all: "Alle Kanäle", channel: "ein Kanal", channels: "mehrere Kanäle", group: "eine Kanalgruppe",
    groups: "Kanalgruppen im Vergleich", channel_vs_group: "Kanal gegen Gruppe", video: "ein Video" }[s] || s;
}

// ------------------------------------------------------------------ archive (frozen app charts)

function archiveChart(M, name, user) {
  const c = M.byName[name];
  if (!c || (c.source !== "app" && c.source !== "grafana")) throw bad("Nur App- und Grafana-Abbildungen werden eingefroren.");
  const src = path.join(CFG.publicDir, "app/png", name + ".png");
  let buf;
  try { buf = fs.readFileSync(src); } catch { throw new HttpError(404, "Das Bild ist gerade nicht in der Bibliothek."); }
  const sha = crypto.createHash("sha256").update(buf).digest("hex");
  const dir = path.join(CFG.publicDir, "archive");
  const dst = path.join(dir, sha + ".png");
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = dst + ".tmp-" + process.pid;
    fs.writeFileSync(tmp, buf, { mode: 0o644 });
    fs.renameSync(tmp, dst);
  }
  q("insert or ignore into archive (sha256, chart, created_by, created_at, bytes) values (?, ?, ?, ?, ?)").run(sha, name, user, Date.now(), buf.length);
  return { chart: name, path: "archive/" + sha + ".png", sha256: sha.slice(0, 16), sha256_full: sha, bytes: buf.length,
    url: "/datenkrake-charts/archive/" + sha + ".png" };
}

// ------------------------------------------------------------------ collections

function collectionOut(row) {
  if (!row) return null;
  const items = q("select chart, variant, note, added_by, added_at from collection_items where collection_id = ? order by position").all(row.id);
  return { id: row.id, name: row.name, note: row.note, created_by: row.created_by, created_at: new Date(row.created_at).toISOString(),
    updated_by: row.updated_by, updated_at: new Date(row.updated_at).toISOString(),
    items: items.map((i) => ({ chart: i.chart, variant: i.variant, note: i.note, added_by: i.added_by })) };
}

function saveCollection(id, body, user) {
  const name = String(body.name || "").trim().slice(0, 120);
  if (!name) throw bad("Eine Mappe braucht einen Namen.");
  const note = String(body.note || "").slice(0, 2000);
  const items = Array.isArray(body.items) ? body.items.slice(0, 200) : null;
  const now = Date.now();
  db.exec("begin");
  try {
    const old = q("select * from collections where id = ?").get(id);
    if (old) q("update collections set name = ?, note = ?, updated_by = ?, updated_at = ? where id = ?").run(name, note, user, now, id);
    else q("insert into collections (id, name, note, created_by, created_at, updated_by, updated_at) values (?, ?, ?, ?, ?, ?, ?)").run(id, name, note, user, now, user, now);
    if (items) {
      const prev = Object.fromEntries(q("select chart, added_by, added_at from collection_items where collection_id = ?").all(id).map((r) => [r.chart, r]));
      q("delete from collection_items where collection_id = ?").run(id);
      const ins = q("insert or ignore into collection_items (collection_id, position, chart, variant, note, added_by, added_at) values (?, ?, ?, ?, ?, ?, ?)");
      items.forEach((it, i) => {
        const chart = String(it.chart || it.name || "").slice(0, 200);
        if (!chart) return;
        const p = prev[chart];
        ins.run(id, i, chart, String(it.variant || "").slice(0, 20), String(it.note || "").slice(0, 500), p ? p.added_by : user, p ? p.added_at : now);
      });
    }
    db.exec("commit");
  } catch (e) {
    db.exec("rollback");
    throw e;
  }
  return collectionOut(q("select * from collections where id = ?").get(id));
}

// ------------------------------------------------------------------ HTTP

function send(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > CFG.maxBody) { reject(new HttpError(413, "Die Anfrage ist zu groß.")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch { reject(bad("Die Anfrage ist kein gültiges JSON.")); }
    });
    req.on("error", reject);
  });
}

function filtersFrom(sp) {
  const f = {};
  for (const k of Search.FILTERS) if (sp.has(k)) f[k] = sp.get(k);
  return f;
}

async function handle(req, res) {
  const url = new URL(req.url, "http://localhost");
  let p = url.pathname;
  const prefix = PREFIXES.find((x) => p === x || p.startsWith(x + "/"));
  if (!prefix) throw new HttpError(404, "Unbekannter Pfad.");
  p = p.slice(prefix.length) || "/";
  const method = req.method;

  if (p === "/health" && method === "GET") {
    const st = S0.M ? { charts: S0.M.charts.length, version: S0.M.index.version, app_version: S0.M.appVersion } : { error: S0.error };
    return send(res, 200, { ok: !!S0.M, worker: { ready: W.ready, queue: W.queue.length, busy: !!W.busy, starts: W.starts, ...(W.info || {}) },
      model: st, uptime_s: Math.round((Date.now() - started) / 1000) });
  }

  if (!CFG.trusted.has(req.socket.remoteAddress)) throw new HttpError(403, "Nur über office.internal.fernbedient.com erreichbar.");
  // preferred_username from the id token; the proxy's user id if the token has none
  const user = String(req.headers["x-datenkrake-user"] || req.headers["x-datenkrake-user-id"] || "").trim().slice(0, 100);
  if (!user) throw new HttpError(401, "Nicht angemeldet.");
  const { M, S } = loadModel();
  const seg = p.split("/").filter(Boolean).map(decodeURIComponent);
  const sp = url.searchParams;

  if (p === "/me" && method === "GET") return send(res, 200, { user });

  if (p === "/charts/search" && method === "GET") {
    const limit = Math.max(1, Math.min(200, Number(sp.get("limit") || 20)));
    const offset = Math.max(0, Number(sp.get("cursor") || 0));
    const suppressed = Object.fromEntries((sp.get("plain") || "").split(",").filter(Boolean).map((x) => [x, true]));
    const r = Search.run(S, sp.get("q") || "", filtersFrom(sp), { sort: sp.get("sort") || "relevance", suppressed });
    const wantFamilies = sp.get("families") !== "0";
    const list = wantFamilies ? Search.families(r.results) : r.results.map((c) => ({ best: c, members: [c], key: c.family }));
    const page = list.slice(offset, offset + limit).map((g) => {
      const ex = Search.explain(S, g.best, r.parsed);
      const extra = { matched: ex, matched_fragment: Search.highlight(g.best.claim || g.best.headline, ex.needles).filter((s) => s[1]).map((s) => s[0]) };
      return wantFamilies
        ? { family: g.key, title: Model.familyTitle(M, g.key), members_total: (M.byFamily[g.key] || []).length, members_matching: g.members.length, best: chartOut(M, g.best, extra) }
        : chartOut(M, g.best, extra);
    });
    return send(res, 200, {
      query: { q: sp.get("q") || "", chips: r.parsed.chips, also_searched: r.parsed.also, typo_matches: r.parsed.typos, filters: r.filters },
      total: list.length, total_charts: r.results.length, results: page,
      next_cursor: offset + limit < list.length ? String(offset + limit) : null, ms: r.ms,
    });
  }

  if (seg[0] === "charts" && seg.length === 2 && method === "GET") {
    const c = M.byName[seg[1]];
    if (!c) throw new HttpError(404, "Diese Abbildung gibt es nicht.");
    const fav = q("select created_by, created_at from favorites where chart = ?").get(c.name);
    return send(res, 200, chartOut(M, c, { favorite: fav ? { by: fav.created_by } : null,
      family_members: (M.byFamily[c.family] || []).length }));
  }

  if (seg[0] === "families" && seg.length === 2 && method === "GET") {
    const key = seg[1];
    if (!M.byFamily[key]) throw new HttpError(404, "Diese Familie gibt es nicht.");
    return send(res, 200, { family: key, title: Model.familyTitle(M, key), best: Model.bestMember(M, key).name,
      members: Model.familyMembers(M, key).map((c) => chartOut(M, c)) });
  }

  if (p === "/metrics" && method === "GET") {
    if (!W.catalog) throw new HttpError(503, "Der Zeichendienst startet noch. Bitte in einer Minute noch einmal versuchen.");
    return send(res, 200, { metrics: W.catalog.map((m) => ({ ...m, scope_labels: m.scopes ? Object.fromEntries(Object.keys(m.scopes).map((s) => [s, scopeLabel(s)])) : null,
      form_labels: m.scopes ? Object.fromEntries(Object.values(m.scopes).flat().map((f) => [f, M.index.facets.forms[f] || f])) : null,
      topic: M.index.facets.table_topic[m.table] || "", topic_label: M.topicLabel[M.index.facets.table_topic[m.table]] || "" })) });
  }

  if (p === "/channels" && method === "GET") {
    const cols = M.index.channel_columns;
    return send(res, 200, {
      channels: M.index.channels.map((ch) => ({ handle: ch[0], title: ch[1],
        groups: M.groupDims.filter((d) => ch[cols.indexOf(d)]).map((d) => ({ id: d + ":" + ch[cols.indexOf(d)], label: M.groupLabel[d + ":" + ch[cols.indexOf(d)]] || "" })) })),
      groups: M.index.facets.groups.flatMap((g) => g[2].map((v) => groupInfo(M, g[0] + ":" + v[0]))),
    });
  }

  if (p === "/questions" && method === "GET") return send(res, 200, S0.questions);

  if (p === "/signals" && method === "GET") return send(res, 200, { signals: signals(), weights: M.weights });

  if (p === "/favorites") {
    if (method === "GET") {
      return send(res, 200, { favorites: q("select chart, created_by, created_at from favorites order by created_at desc").all()
        .map((r) => ({ chart: r.chart, created_by: r.created_by, created_at: new Date(r.created_at).toISOString(), exists: !!M.byName[r.chart] })) });
    }
    const body = method === "DELETE" && sp.get("chart") ? { chart: sp.get("chart") } : await readBody(req);
    const chart = String(body.chart || "").slice(0, 200);
    if (!chart) throw bad("Welche Abbildung? (chart fehlt)");
    if (method === "PUT") {
      if (!M.byName[chart]) throw new HttpError(404, "Diese Abbildung gibt es nicht.");
      q("insert or ignore into favorites (chart, created_by, created_at) values (?, ?, ?)").run(chart, user, Date.now());
    } else if (method === "DELETE") {
      q("delete from favorites where chart = ?").run(chart);
    } else throw new HttpError(405, "Nicht erlaubt.");
    Model.applySignals(M, signals());
    return send(res, 200, { ok: true, chart, favorite: method === "PUT" });
  }

  if (p === "/collections") {
    if (method === "GET") {
      const rows = q("select c.*, (select count(*) from collection_items i where i.collection_id = c.id) n from collections c order by c.updated_at desc").all();
      return send(res, 200, { collections: rows.map((r) => ({ id: r.id, name: r.name, note: r.note, items: r.n, created_by: r.created_by, updated_by: r.updated_by, updated_at: new Date(r.updated_at).toISOString() })) });
    }
    if (method === "PUT" || method === "POST") {
      const body = await readBody(req);
      return send(res, 200, saveCollection(body.id && /^[a-z0-9]{8,32}$/.test(body.id) ? body.id : crypto.randomBytes(8).toString("hex"), body, user));
    }
    throw new HttpError(405, "Nicht erlaubt.");
  }
  if (seg[0] === "collections" && seg.length === 2) {
    const id = seg[1];
    const row = q("select * from collections where id = ?").get(id);
    if (method === "GET") { if (!row) throw new HttpError(404, "Diese Mappe gibt es nicht."); return send(res, 200, collectionOut(row)); }
    if (method === "PUT") return send(res, 200, saveCollection(id, await readBody(req), user));
    if (method === "DELETE") {
      q("delete from collection_items where collection_id = ?").run(id);
      q("delete from collections where id = ?").run(id);
      return send(res, 200, { ok: true, id });
    }
    throw new HttpError(405, "Nicht erlaubt.");
  }

  if (p === "/usage" && method === "POST") {
    const body = await readBody(req);
    const events = Array.isArray(body.events) ? body.events.slice(0, 50) : [body];
    const ins = q("insert into usage (user, event, chart, variant, at) values (?, ?, ?, ?, ?)");
    let n = 0;
    for (const e of events) {
      if (!["preview", "insert"].includes(e.event) || !e.chart) continue;
      ins.run(user, e.event, String(e.chart).slice(0, 200), String(e.variant || "").slice(0, 20), Date.now());
      n++;
    }
    if (n && events.some((e) => e.event === "insert")) Model.applySignals(M, signals());
    return send(res, 200, { ok: true, recorded: n });
  }

  if (p === "/archive" && method === "POST") {
    const body = await readBody(req);
    return send(res, 200, archiveChart(M, String(body.chart || ""), user));
  }

  if (p === "/custom-charts") {
    if (method === "GET") {
      const mine = sp.get("mine") === "1";
      const rows = mine ? q("select * from custom_charts where created_by = ? order by created_at desc").all(user)
        : q("select * from custom_charts where status = 'done' order by created_at desc").all();
      return send(res, 200, { custom_charts: rows.map(recordOut) });
    }
    if (method === "POST") {
      const body = await readBody(req);
      const { params, id } = normalize(body, M);
      const old = q("select * from custom_charts where id = ?").get(id);
      if (old && (old.status === "done" || old.status === "refused" || old.status === "queued" || old.status === "running")) {
        const out = recordOut(old);
        out.cached = old.status === "done";
        return send(res, old.status === "done" || old.status === "refused" ? 200 : 202, out);
      }
      const now = Date.now();
      if (old) q("update custom_charts set status = 'queued', params = ?, result = null, message = '', updated_at = ? where id = ?").run(JSON.stringify(params), now, id);
      else q("insert into custom_charts (id, params, status, created_by, created_at, updated_at) values (?, ?, 'queued', ?, ?, ?)").run(id, JSON.stringify(params), user, now, now);
      W.queue.push({ id, params });
      pump();
      const out = recordOut(q("select * from custom_charts where id = ?").get(id));
      out.queue_position = W.queue.findIndex((j) => j.id === id) + 1;
      return send(res, 202, out);
    }
    throw new HttpError(405, "Nicht erlaubt.");
  }
  if (seg[0] === "custom-charts" && seg.length === 2 && method === "GET") {
    const row = q("select * from custom_charts where id = ?").get(seg[1]);
    if (!row) throw new HttpError(404, "Diese eigene Abbildung gibt es nicht.");
    const out = recordOut(row);
    if (row.status === "queued") out.queue_position = W.queue.findIndex((j) => j.id === row.id) + 1;
    return send(res, 200, out);
  }

  throw new HttpError(404, "Unbekannter Pfad.");
}

const server = http.createServer((req, res) => {
  const t0 = Date.now();
  handle(req, res).catch((e) => {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) log("error", { path: req.url, error: String(e && e.stack || e).slice(0, 1500) });
    send(res, status, { error: status === 500 ? "Interner Fehler im Diagrammdienst." : e.message, ...(e.extra || {}) });
  }).finally(() => {
    if (!/\/health$/.test(req.url)) log("request", { method: req.method, path: req.url.slice(0, 300), status: res.statusCode, ms: Date.now() - t0, user: String(req.headers["x-datenkrake-user"] || "").slice(0, 40) });
  });
});

// Jobs that were waiting when the service stopped are drawn after the restart.
for (const r of q("select id, params from custom_charts where status in ('queued', 'running') order by created_at").all()) {
  W.queue.push({ id: r.id, params: JSON.parse(r.params) });
}
try { loadModel(true); } catch (e) { S0.error = String(e.message || e); log("model_error", { error: S0.error }); }
startWorker();
server.listen(CFG.port, CFG.host, () => log("listening", { host: CFG.host, port: CFG.port }));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { if (W.proc) W.proc.kill(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000); });
