"""Collect the chart agents' README tables into CHARTS.md (gallery), charts.json (for the
kiosk) and a contact sheet PNG. Run from the repo root with -X utf8."""
import re, json, pathlib, math
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("analysis/funfacts-2026-10-18/charts-kiosk")
THEME_DE = {"A-growth": "Wachstum und Dynamik", "B-titles": "Titel und A/B-Tests", "C-thumbnails": "Thumbnails",
            "D-language": "Sprache", "E-sponsors": "Sponsoren und Geld", "F-replayed": "Meistgesehene Stellen",
            "G-rhythm": "Upload-Rhythmus", "H-durations": "Länge und Format", "I-history": "Kanalgeschichte",
            "J-comments": "Kommentare", "K-network": "Netzwerk und Publikum", "L-music-posts": "Musik, Vorschaubilder, Community-Posts",
            "M-scale": "Die Datenkrake selbst", "O-what-works": "Was innerhalb eines Kanals wirkt"}

rows, not_chartable = [], []
for readme in sorted(ROOT.glob("*/README.md")):
    theme = readme.parent.name
    text = readme.read_text(encoding="utf-8")
    in_table = False
    for line in text.splitlines():
        if line.startswith("|") and not line.startswith("|---"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if cells and re.match(r"^[A-Z]\d{3}$", cells[0]) and len(cells) >= 6:
                fid, chart, holds, n_all, n_kiosk, de = cells[:6]
                note = cells[6] if len(cells) > 6 else ""
                pngs = re.findall(r"[\w\-/\.]+\.png", chart)
                png = None
                for p in pngs:
                    cand = (readme.parent / p) if not p.startswith("analysis/") else pathlib.Path(p)
                    if "mit-hinweisen" in str(cand) and cand.exists():
                        png = cand; break
                    if cand.exists() and png is None:
                        png = cand
                if png is None and not chart.lower().startswith("none"):
                    # try by slug: any token that names an existing file in mit-hinweisen
                    for tok in re.findall(r"[a-z0-9\-]{4,}", chart):
                        cand = readme.parent / "mit-hinweisen" / f"{tok}.png"
                        if cand.exists():
                            png = cand; break
                rows.append({"id": fid, "theme": theme, "theme_de": THEME_DE.get(theme, theme), "chart": str(png).replace("\\", "/") if png else None,
                             "chart_plain": str(png).replace("\\", "/").replace("mit-hinweisen", "ohne-hinweise") if png else None,
                             "holds": holds, "number_all": n_all, "number_kiosk": n_kiosk, "de": de, "note": note})
        if line.lower().startswith("## not chartable") or line.lower().startswith("not chartable"):
            in_table = True
        elif in_table and line.strip().startswith(("-", "*")):
            not_chartable.append((theme, line.strip("-* ").strip()))

rows.sort(key=lambda r: (r["theme"], r["chart"] is None, r["id"]))
charted = [r for r in rows if r["chart"]]
print(len(rows), "facts in READMEs,", len(charted), "with a chart")

out = ["# Datenkrake, Diagramme für den Kiosk", "",
       "Jedes Diagramm ohne die acht im Kiosk ausgeblendeten Kanäle, Zahlen neu berechnet (Stand 2026-10-18 22:08 UTC). "
       "Zwei Varianten je Bild: `mit-hinweisen/` (mit Anmerkungen) und `ohne-hinweise/`; die Daten liegen als CSV daneben, das Skript in `scripts/`. "
       "Titel, Beschreibung und Quelle stehen in den PNG-Metadaten, nicht im Bild.", ""]
cur = None
for r in charted:
    if r["theme"] != cur:
        cur = r["theme"]; out += [f"## {r['theme_de']}", ""]
    rel = r["chart"].split("charts-kiosk/")[1]
    out += [f"### {r['id']}", "", r["de"], "", f"![{r['id']}]({rel})", "",
            f"Zahl (alle 47 Kanäle): {r['number_all']} · Zahl (Kiosk, 39 Kanäle): {r['number_kiosk']} · gilt noch: {r['holds']}" + (f" · {r['note']}" if r["note"] else ""), ""]
nc = [r for r in rows if not r["chart"]]
if nc:
    out += ["## Ohne Diagramm", "", "| id | Thema | warum |", "|---|---|---|"] + [f"| {r['id']} | {r['theme']} | {r['note'] or r['holds']} |" for r in nc]
(ROOT / "CHARTS.md").write_text("\n".join(out), encoding="utf-8")
json.dump(rows, open(ROOT / "charts.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# contact sheet
thumbs = []
for r in charted:
    try:
        im = Image.open(r["chart"]).convert("RGB"); im.thumbnail((600, 400)); thumbs.append((r["id"], im))
    except Exception as e:
        print("skip", r["chart"], e)
if thumbs:
    cols = 5; rows_n = math.ceil(len(thumbs) / cols); cw, ch = 620, 380
    sheet = Image.new("RGB", (cols * cw, rows_n * ch), "#111111")
    d = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype("arial.ttf", 22)
    except Exception: font = ImageFont.load_default()
    for i, (fid, im) in enumerate(thumbs):
        x, y = (i % cols) * cw + 10, (i // cols) * ch + 10
        sheet.paste(im, (x, y + 24)); d.text((x, y), fid, fill="#dddddd", font=font)
    sheet.save(ROOT / "contact-sheet.png")
    print("contact sheet", sheet.size)
