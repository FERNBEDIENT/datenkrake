"""Render the Datenkrake app's charts (web app, kiosk, Grafana) to PNG for the chart plugin.

Runs nightly on VM 102 inside the Playwright image, on the compose network, so it reaches
http://web:3010 and http://grafana:3000 directly (no SSO in between, nothing exposed).

For every page it finds the chart cards, hides their heading and note (those go into the
index as title and caveat, like the audit charts), screenshots the chart, writes a 320 px
WebP thumbnail and records the sha256. Output in --out:

  png/<name>.png  thumbs/<name>.webp  index.json  SHA256SUMS

A page that fails keeps the charts it had in the previous run, so one timeout does not make
charts disappear from the plugin. Charts that a page no longer shows are dropped.

    python render_app.py --out /out/app [--only all,channel,video,grafana] [--limit N]
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import io
import json
import os
import re
import sys
import time
import unicodedata
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image
from playwright.async_api import async_playwright

WEB = os.environ.get("DK_WEB", "http://web:3010")
GRAFANA = os.environ.get("DK_GRAFANA", "http://grafana:3000")
GRAFANA_TOKEN = os.environ.get("DK_GRAFANA_TOKEN", "")
HERE = Path(__file__).resolve().parent
TZ = ZoneInfo("Europe/Berlin")
THUMB_W = 320
SCALE = 1.5

# ---- what to render -----------------------------------------------------------------------
# (path, label, default topic). Pages that only repeat a chart shown elsewhere are left out:
# /netzwerk is the kiosk "Wer kommentiert wo?" graph, /kiosk/woerter is /netzwerk/woerter.
ALL_PAGES = [
    ("/stats", "Dashboard › Statistik", ""),
    ("/kommentare", "Dashboard › Kommentare", "comments"),
    ("/netzwerk/marken", "Netzwerk › Marken", "network"),
    ("/netzwerk/begriffe", "Netzwerk › Begriffe", "network"),
    ("/netzwerk/woerter", "Netzwerk › Wörter", "network"),
    ("/netzwerk/kommentatoren", "Netzwerk › Kommentierende", "network"),
    ("/netzwerk/thumbnails", "Netzwerk › Vorschaubilder", "thumbs"),
    ("/kiosk?tab=ueberblick", "Kiosk › Überblick", "network"),
    ("/kiosk?tab=kanaele", "Kiosk › Kanäle", ""),
    ("/kiosk?tab=community", "Kiosk › Community", "comments"),
    ("/kiosk?tab=woerter", "Kiosk › Wörter", "speech"),
    ("/kiosk?tab=werbung", "Kiosk › Werbung", "ads"),
    ("/kiosk?tab=videos", "Kiosk › Videos", "videos"),
    ("/kiosk?tab=sprache", "Kiosk › Sprache", "speech"),
    ("/kiosk?tab=aktivitaet", "Kiosk › Aktivität", "videos"),
    ("/kiosk?tab=halbwertszeit", "Kiosk › Halbwertszeit", "views"),
    ("/kiosk/rezept", "Kiosk › Rezept", ""),
]
CHANNEL_PAGES = [
    ("/kiosk/c/{id}", "Überblick", ""),
    ("/kiosk/c/{id}?tab=inhalt", "Inhalt", "playback"),
    ("/kiosk/c/{id}?tab=rhythmus", "Rhythmus", "videos"),
    ("/kiosk/c/{id}?tab=werbung", "Werbung", "ads"),
    ("/kiosk/c/{id}?tab=maps", "Karten", "network"),
    ("/kiosk/c/{id}/fans", "Superfans", "comments"),
    ("/c/{id}", "Dashboard", "videos", r"^Veröffentlichungs-Heatmap"),
]
VIDEO_PAGES = [
    ("/kiosk/v/{id}", "Überblick", "views"),
    ("/kiosk/v/{id}?tab=verlauf", "Verlauf", "thumbs"),
    ("/kiosk/v/{id}?tab=inhalt", "Inhalt", "playback"),
    ("/kiosk/v/{id}?tab=community", "Community", "comments"),
]
# Grafana time series: (dashboard uid, panel id). Titles and descriptions are read from Grafana.
GRAFANA_PANELS = [
    ("datenkrake-engagement-rate", i) for i in (5, 6, 7, 8, 9, 10, 11, 12, 14)
] + [("datenkrake-overview", i) for i in (20, 21, 40)] + [("datenkrake-progress", 30)] + [
    ("datenkrake-tech", i) for i in (10, 11, 20, 21, 22, 50, 60)
] + [("datenkrake-wachstum", i) for i in (1, 2, 3)]
# Talk-relevant dashboards default to 24 h in Grafana; a month shows more than a flat line.
GRAFANA_RANGE = {"datenkrake-overview": "now-30d", "datenkrake-wachstum": "now-30d"}
GRAFANA_TOPIC = {"datenkrake-tech": "monitor", "datenkrake-progress": "monitor", "datenkrake-overview": "views",
                 "datenkrake-engagement-rate": "views", "datenkrake-wachstum": "views"}

# Topic from the chart title when it is clearer than the page's default (first match wins).
TOPIC_RULES = [
    (r"worker|warteschlange|cpu|speicher|inserts|gc-zeit|event-loop|handles", "monitor"),
    (r"werb|sponsor|rabatt|eigenwerbung|verkaufsdruck", "ads"),
    (r"thumbnail|vorschaubild|titel|a/b-test|barcode", "thumbs"),
    (r"wiederhol|replay|höhepunkt|meistwiederholt", "playback"),
    (r"komment|superfan|community|stimmung|antwort|absicht|publikum", "comments"),
    (r"wort|wörter|zipf|heaps|mtld|sprech|füllw|begriff|sprache|anrede|handlungsaufruf", "speech"),
    (r"ki-analyse|produkte", "llm"),
    (r"abonnent|aufruf|wächst|wachstum|halbwertszeit|reichweite|ungleichheit|lorenz|ccdf", "views"),
    (r"upload|veröffentlich|hochgeladen|wochentag|rhythmus|länge|dauer|sendezeit|regelmäßig", "videos"),
    (r"graph|karte|netz|marken|themen-map", "network"),
]

EXTRACT_JS = r"""
() => {
  const big = (el) => { const b = el.getBoundingClientRect(); return b.width >= 120 && b.height >= 60; };
  const chartsIn = (root) => {
    const svg = Array.from(root.querySelectorAll("svg")).filter((s) => !s.parentElement.closest("svg") && big(s));
    const canvas = Array.from(root.querySelectorAll("canvas")).filter(big);
    const bars = root.querySelectorAll(".k-bar-track, .bar .fill, [class*=bar-fill], [class*=hbar], [class*=k-bar]").length;
    return { svg, canvas, bars };
  };
  const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  const found = [];
  let n = 0;
  const mark = (el, kind, title, note) => { el.setAttribute("data-dkshot", String(n)); found.push({ id: n, kind, title, note }); n++; };

  // Kiosk cards: the whole card, heading and notes hidden while shooting.
  document.querySelectorAll("section.k-card").forEach((card) => {
    if (card.parentElement.closest("section.k-card")) return;
    if (/zum Video →/.test(card.textContent)) return;             // change feed, different every night
    const c = chartsIn(card);
    if (!c.svg.length && !c.canvas.length && c.bars < 5) return;
    const head = card.querySelector(".k-card-h > span") || card.querySelector(".k-card-h");
    const notes = Array.from(card.querySelectorAll(".k-card-note")).filter((p) => !p.closest(".k-card-h")).map(text);
    mark(card, "kcard", text(head), notes.join(" "));
  });

  // Dashboard sections: each chart's own box inside the section.
  document.querySelectorAll("details.section").forEach((sec) => {
    if (sec.closest("section.k-card")) return;
    const own = (el) => el.closest("details.section") === sec;
    const c = chartsIn(sec);
    const els = c.svg.concat(c.canvas).filter(own);
    if (!els.length) return;
    const summary = sec.querySelector(":scope > summary");
    let title = "";
    if (summary) {
      const first = Array.from(summary.childNodes).find((x) => (x.nodeType === 3 && x.textContent.trim()) || (x.nodeType === 1 && x.textContent.trim()));
      title = first ? first.textContent.replace(/\s+/g, " ").trim() : text(summary);
    }
    const notes = Array.from(sec.querySelectorAll(":scope > .body > p, :scope > .body > .muted")).map(text).filter(Boolean).slice(0, 2);
    // Sub-charts are laid out as <h3>title</h3><svg/><div class="note">…</div>; take the
    // nearest heading before the chart and the note after it (walking up to the section).
    const around = (el) => {
      let node = el, sub = "", note = "";
      while (node && node !== sec) {
        if (!sub) {
          for (let s = node.previousElementSibling; s; s = s.previousElementSibling) {
            if (s.matches("svg, canvas") || s.querySelector("svg, canvas")) break;
            if (/^H[2-5]$/.test(s.tagName)) { sub = text(s); break; }
          }
        }
        if (!note) {
          const n = node.nextElementSibling;
          if (n && n.matches(".note, .muted, p.small")) note = text(n);
        }
        if (sub) break;
        node = node.parentElement;
      }
      return { sub, note };
    };
    els.forEach((el, i) => {
      let box = el.closest(".net-canvas-wrap") || el.parentElement;
      if (box.classList.contains("body") || box === sec) box = el;
      if (box.hasAttribute("data-dkshot")) return;
      const a = around(el);
      const name = els.length > 1 ? (a.sub ? title + " › " + a.sub : title + " (" + (i + 1) + ")") : title;
      mark(box, "section", name, a.note || notes.join(" "));
    });
  });

  // Full-page maps outside any card or section.
  document.querySelectorAll(".net-canvas-wrap").forEach((w) => {
    if (w.closest("details.section, section.k-card") || w.hasAttribute("data-dkshot")) return;
    mark(w, "map", text(document.querySelector("h1")), "");
  });
  return { found, h1: text(document.querySelector("h1")), hasForce: !!document.querySelector("svg circle[r]") };
}
"""

GENERIC_TITLES = {"Interaktiver Graph", "Interaktiver Graph (Force-Layout)"}

HIDE_CSS = """
[data-dkshot] .k-card-h, [data-dkshot] .k-card-note, [data-dkshot] .k-card-cta { display: none !important; }
"""


def slug(s, n=48):
    s = unicodedata.normalize("NFKD", s.replace("ß", "ss")).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s[:n].strip("-") or "chart"


def topic_for(title, default):
    if default:
        return default
    t = title.lower()
    for rx, topic in TOPIC_RULES:
        if re.search(rx, t):
            return topic
    return "videos"


def sha256(b):
    return hashlib.sha256(b).hexdigest()


def trim(png_bytes, pad=24, tol=14):
    """Cut away empty card background around the chart, keeping a small margin."""
    im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    w, h = im.size
    inset = 24                                 # skip the card border and its rounded corners (page background shows there)
    bg = im.getpixel((min(inset + 2, w - 1), min(h // 2, h - 1)))
    from PIL import ImageChops
    diff = ImageChops.difference(im, Image.new("RGB", im.size, bg)).convert("L").point(lambda v: 255 if v > tol else 0)
    inner = diff.crop((inset, inset, max(inset + 1, w - inset), max(inset + 1, h - inset)))
    box = inner.getbbox()
    if not box:
        return png_bytes
    l, t, r, b = box[0] + inset, box[1] + inset, box[2] + inset, box[3] + inset
    l, t, r, b = max(0, l - pad), max(0, t - pad), min(w, r + pad), min(h, b + pad)
    if (r - l) * (b - t) > 0.92 * w * h:
        return png_bytes                        # nothing worth cutting
    out = io.BytesIO()
    im.crop((l, t, r, b)).save(out, "PNG", optimize=True)
    return out.getvalue()


class Renderer:
    def __init__(self, out, stamp):
        self.out = out
        self.stamp = stamp
        (out / "png").mkdir(parents=True, exist_ok=True)
        (out / "thumbs").mkdir(parents=True, exist_ok=True)
        prev = out / "index.json"
        self.prev = json.loads(prev.read_text(encoding="utf-8")) if prev.exists() else {"charts": []}
        self.charts = {}
        self.failed_pages = []
        self.skipped = []
        self.pages_ok = 0

    def keep_previous(self, page_key):
        kept = 0
        for c in self.prev.get("charts", []):
            if c.get("page_key") == page_key and c["name"] not in self.charts:
                self.charts[c["name"]] = c
                kept += 1
        return kept

    def save(self, name, png_bytes, meta):
        digest = sha256(png_bytes)
        png = self.out / "png" / (name + ".png")
        old = self.charts.get(name) or next((c for c in self.prev.get("charts", []) if c["name"] == name), None)
        if not png.exists() or sha256(png.read_bytes()) != digest:
            tmp = png.with_suffix(".tmp")
            tmp.write_bytes(png_bytes)
            tmp.replace(png)
        im = Image.open(io.BytesIO(png_bytes))
        w, h = im.size
        thumb = self.out / "thumbs" / (name + ".webp")
        if not thumb.exists() or not old or old.get("sha") != digest[:16]:
            im.convert("RGB").resize((THUMB_W, max(1, round(h * THUMB_W / w))), Image.LANCZOS).save(thumb, "WEBP", quality=82)
        meta.update(name=name, sha=digest[:16], sha_full=digest, px_w=w, px_h=h)
        self.charts[name] = meta

    async def shoot_page(self, ctx, url, page_key, scope, label, default_topic, extra, only_rx=None):
        page = await ctx.new_page()
        t0 = time.time()
        try:
            await page.goto(url, wait_until="networkidle", timeout=240_000)
            await page.evaluate("() => document.querySelectorAll('details:not([open])').forEach((d) => (d.open = true))")
            await page.wait_for_timeout(2500)
            info = await page.evaluate(EXTRACT_JS)
            if info["hasForce"] or any(f["kind"] == "map" for f in info["found"]):
                await page.wait_for_timeout(7000)     # let force layouts and canvas maps settle
            await page.add_style_tag(content=HIDE_CSS)
            used = {}
            for f in info["found"]:
                title = f["title"] or info["h1"] or label
                if only_rx and not re.search(only_rx, title):
                    continue
                if title in GENERIC_TITLES and info["h1"]:
                    title = "%s: %s" % (info["h1"], title)
                base = "app_%s_%s" % (page_key, slug(title))
                used[base] = used.get(base, 0) + 1
                name = base if used[base] == 1 else "%s-%d" % (base, used[base])
                el = page.locator('[data-dkshot="%d"]' % f["id"])
                await el.scroll_into_view_if_needed(timeout=20_000)
                box = await el.bounding_box()
                if box and box["height"] > 3 * box["width"]:
                    self.skipped.append({"url": url, "title": title, "w": round(box["width"]), "h": round(box["height"])})
                    continue
                png = trim(await el.screenshot(timeout=60_000, animations="disabled"))
                meta = dict(extra)
                meta.update(
                    page_key=page_key, level=scope, source="app", title=title, caveat=f["note"],
                    topic=topic_for(title, default_topic), page=label, url=url.replace(WEB, ""),
                    footer="Datenkrake-App · Stand %s · %s" % (self.stamp, label),
                )
                self.save(name, png, meta)
            self.pages_ok += 1
            print("ok   %5.1fs %3d charts  %s" % (time.time() - t0, len(info["found"]), url), flush=True)
        except Exception as e:  # noqa: BLE001 - one page must not stop the run
            kept = self.keep_previous(page_key)
            self.failed_pages.append({"url": url, "error": str(e)[:300], "kept_previous": kept})
            print("FAIL %5.1fs keep %d  %s  %s" % (time.time() - t0, kept, url, str(e)[:160]), flush=True)
        finally:
            await page.close()

    async def shoot_grafana(self, ctx, uid, panel_id):
        page_key = "grafana-%s-%d" % (uid.replace("datenkrake-", ""), panel_id)
        page = await ctx.new_page()
        t0 = time.time()
        try:
            meta_resp = await page.request.get("%s/api/dashboards/uid/%s" % (GRAFANA, uid))
            dash = (await meta_resp.json())["dashboard"]

            def walk(ps):
                for p in ps:
                    if p.get("type") == "row":
                        yield from walk(p.get("panels", []))
                    else:
                        yield p
            panel = next(p for p in walk(dash.get("panels", [])) if p.get("id") == panel_id)
            url = "%s/d-solo/%s/x?orgId=1&panelId=%d&theme=dark&timezone=Europe%%2FBerlin" % (GRAFANA, uid, panel_id)
            if uid in GRAFANA_RANGE:
                url += "&from=%s&to=now" % GRAFANA_RANGE[uid]
            await page.goto(url, wait_until="networkidle", timeout=120_000)
            # Grafana draws after its queries return; wait for the plot (uPlot canvas) or a no-data note.
            await page.wait_for_function(
                "() => document.querySelector('.u-over, canvas') || /No data|Keine Daten/.test(document.body.innerText)",
                timeout=60_000)
            await page.wait_for_timeout(2000)
            nodata = await page.evaluate("() => !document.querySelector('.u-over, canvas')")
            if nodata:
                raise RuntimeError("panel shows no data")
            # Only the 32 px title bar. The attribute "data-testid Panel header <title>" sits on the whole
            # panel container in Grafana 11, hiding it removes the plot as well.
            await page.add_style_tag(content='[data-testid="header-container"] { display: none !important; }')
            await page.wait_for_timeout(500)
            png = trim(await page.screenshot(timeout=60_000, animations="disabled"))
            title = panel.get("title", "Panel %d" % panel_id)
            name = "app_%s_%s" % (page_key, slug(title))
            label = "Grafana › %s" % dash.get("title", uid).replace("Datenkrake — ", "")
            self.save(name, png, dict(
                page_key=page_key, level="g", source="grafana", title=title,
                caveat=(panel.get("description") or "").strip(), topic=GRAFANA_TOPIC.get(uid, "monitor"),
                page=label, url="/d/%s?viewPanel=%d" % (uid, panel_id),
                footer="Datenkrake-Grafana · Stand %s · %s" % (self.stamp, label),
            ))
            self.pages_ok += 1
            print("ok   %5.1fs grafana %s/%d" % (time.time() - t0, uid, panel_id), flush=True)
        except Exception as e:  # noqa: BLE001
            kept = self.keep_previous(page_key)
            self.failed_pages.append({"url": "%s/%d" % (uid, panel_id), "error": str(e)[:300], "kept_previous": kept})
            print("FAIL grafana %s/%d keep %d  %s" % (uid, panel_id, kept, str(e)[:160]), flush=True)
        finally:
            await page.close()


async def run(args):
    out = Path(args.out)
    targets = json.loads((HERE / "targets.json").read_text(encoding="utf-8"))
    stamp = datetime.now(TZ).strftime("%Y-%m-%d %H:%M")
    r = Renderer(out, stamp)
    only = set(args.only.split(","))
    jobs = []

    if "all" in only:
        for path, label, topic in ALL_PAGES:
            jobs.append((WEB + path, slug(path.replace("?tab=", "-"), 40), "g", label, topic, {}, None))
    if "channel" in only:
        for ch in targets["channels"][: args.limit or None]:
            for entry in CHANNEL_PAGES:
                path, tab, topic = entry[:3]
                key = "c-%s-%s" % (slug(ch["handle"], 30), slug(tab, 12))
                jobs.append((WEB + path.format(id=ch["id"]), key, "c", "Kanal %s › %s" % (ch["handle"], tab), topic,
                             {"channel": ch["handle"]}, entry[3] if len(entry) > 3 else None))
    if "video" in only:
        for v in targets["videos"][: args.limit or None]:
            for path, tab, topic in VIDEO_PAGES:
                key = "v-%s-%s" % (v["id"], slug(tab, 12))
                jobs.append((WEB + path.format(id=v["id"]), key, "v", "Video %s › %s" % (v["id"], tab), topic,
                             {"channel": v["handle"], "video": v["id"], "views": v["views"]}, None))

    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--disable-dev-shm-usage"])
        ctx = await browser.new_context(viewport={"width": 1600, "height": 1000}, device_scale_factor=SCALE,
                                        locale="de-DE", timezone_id="Europe/Berlin", color_scheme="dark")
        queue = asyncio.Queue()
        for j in jobs:
            queue.put_nowait(j)

        async def worker():
            while True:
                try:
                    job = queue.get_nowait()
                except asyncio.QueueEmpty:
                    return
                await r.shoot_page(ctx, *job)

        await asyncio.gather(*[worker() for _ in range(args.workers)])

        if "grafana" in only:
            if not GRAFANA_TOKEN:
                print("FAIL grafana: DK_GRAFANA_TOKEN not set", flush=True)
                for uid, pid in GRAFANA_PANELS:
                    r.keep_previous("grafana-%s-%d" % (uid.replace("datenkrake-", ""), pid))
            else:
                gctx = await browser.new_context(viewport={"width": 1500, "height": 880}, device_scale_factor=SCALE,
                                                 locale="de-DE", timezone_id="Europe/Berlin",
                                                 extra_http_headers={"Authorization": "Bearer " + GRAFANA_TOKEN})
                for uid, pid in GRAFANA_PANELS:
                    await r.shoot_grafana(gctx, uid, pid)
                await gctx.close()
        await browser.close()

    # Charts from scopes that were not rendered this time (--only) stay as they were.
    rendered_prefixes = set()
    if "all" in only:
        rendered_prefixes.add("g")
    if "channel" in only:
        rendered_prefixes.add("c")
    if "video" in only:
        rendered_prefixes.add("v")
    for c in r.prev.get("charts", []):
        if c["name"] in r.charts:
            continue
        scope_rendered = (c.get("source") == "grafana" and "grafana" in only) or \
                         (c.get("source") == "app" and c.get("level") in rendered_prefixes)
        if not scope_rendered or (args.limit and c.get("level") in ("c", "v")):
            r.charts[c["name"]] = c

    charts = sorted(r.charts.values(), key=lambda c: ({"g": 0, "c": 1, "v": 2}.get(c["level"], 3), c["name"]))
    wanted = {c["name"] for c in charts}
    for d, ext in (("png", ".png"), ("thumbs", ".webp")):
        for f in (out / d).glob("*" + ext):
            if f.stem not in wanted:
                f.unlink()
    index = {
        "schema": 1,
        "kind": "app",
        "version": datetime.now(TZ).strftime("%Y%m%d%H%M"),
        "rendered_at": stamp,
        "sources": {"app": "Datenkrake-App", "grafana": "Grafana"},
        "topics_extra": [["monitor", "Technik und Erfassung"]],
        "forms_extra": {"app": "App-Diagramm", "grafana": "Grafana-Zeitreihe"},
        "failed_pages": r.failed_pages,
        "skipped_too_tall": r.skipped,
        "charts": [{k: v for k, v in c.items() if k != "sha_full"} for c in charts],
    }
    tmp = out / "index.json.tmp"
    tmp.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    sums = []
    for c in charts:
        b = (out / "png" / (c["name"] + ".png")).read_bytes()
        full = sha256(b)
        if full[:16] != c["sha"]:
            print("FAIL hash mismatch for", c["name"], file=sys.stderr)
            sys.exit(3)
        sums.append("%s  png/%s.png" % (full, c["name"]))
    (out / "SHA256SUMS").write_text("\n".join(sums) + "\n", encoding="utf-8")
    tmp.replace(out / "index.json")
    print("charts %d  pages ok %d  failed %d  skipped too tall %d  stamp %s" % (len(charts), r.pages_ok, len(r.failed_pages), len(r.skipped), stamp), flush=True)
    return 0 if r.pages_ok else 2


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="all,channel,video,grafana")
    ap.add_argument("--limit", type=int, default=0, help="only the first N channels and videos (test runs)")
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()
    sys.exit(asyncio.run(run(args)))


if __name__ == "__main__":
    main()
