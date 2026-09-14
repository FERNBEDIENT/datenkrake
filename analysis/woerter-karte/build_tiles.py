"""Cut the Wörter-Karte posters into a Deep Zoom (DZI) pyramid for the web viewer.

    .venv-analysis/Scripts/python.exe analysis/woerter-karte/build_tiles.py

Reads  out/woerter-karte.png and out/woerter-karte-dunkel.png (any size)
Writes site/tiles/hell.dzi + site/tiles/hell_files/<level>/<col>_<row>.jpg
       site/tiles/dunkel.dzi + site/tiles/dunkel_files/...
       site/words.json   (word, x, y, radius, group colour — for the search box)

DZI layout as OpenSeadragon expects it: level 0 is 1x1 px, each level doubles,
the top level is the full image; tiles are TILE px with OVERLAP px shared edges.
"""
from __future__ import annotations

import csv
import json
import math
import shutil
import time
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
SITE = HERE / "site"
TILES = SITE / "tiles"
TILE = 256
OVERLAP = 1
QUALITY = 88
CANVAS = 9000  # layout px (must match render_woerter_karte.CANVAS)


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def build_pyramid(src: Path, name: str) -> tuple[int, int]:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    levels = int(math.ceil(math.log2(max(w, h)))) + 1
    root = TILES / f"{name}_files"
    if root.exists():
        shutil.rmtree(root)
    log(f"{name}: {w}x{h}, {levels} levels")
    cur = im
    for level in range(levels - 1, -1, -1):
        lw, lh = cur.size
        d = root / str(level)
        d.mkdir(parents=True, exist_ok=True)
        cols = int(math.ceil(lw / TILE))
        rows = int(math.ceil(lh / TILE))
        for c in range(cols):
            for r in range(rows):
                x0 = max(0, c * TILE - OVERLAP)
                y0 = max(0, r * TILE - OVERLAP)
                x1 = min(lw, (c + 1) * TILE + OVERLAP)
                y1 = min(lh, (r + 1) * TILE + OVERLAP)
                cur.crop((x0, y0, x1, y1)).save(d / f"{c}_{r}.jpg", "JPEG", quality=QUALITY, optimize=True)
        log(f"  level {level}: {lw}x{lh}, {cols * rows} tiles")
        if level > 0:
            nw, nh = max(1, int(math.ceil(lw / 2))), max(1, int(math.ceil(lh / 2)))
            cur = cur.resize((nw, nh), Image.LANCZOS)
    (TILES / f"{name}.dzi").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" Format="jpg" Overlap="{OVERLAP}" TileSize="{TILE}">\n'
        f'  <Size Width="{w}" Height="{h}"/>\n'
        f"</Image>\n",
        encoding="utf-8",
    )
    return w, h


def write_words(w: int, h: int) -> None:
    """Word positions in image px (scaled from layout px) for the viewer's search."""
    scale = w / CANVAS
    words = []
    with (OUT / "knoten.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            words.append(
                {
                    "w": row["wort"],
                    "x": round(float(row["x"]) * scale),
                    "y": round(float(row["y"]) * scale),
                    "r": round(float(row["radius"]) * scale, 1),
                    "c": row["farbe"],
                    "g": int(row["gruppe"]),
                    "n": int(row["dokumente"]),
                }
            )
    groups = []
    for line in (OUT / "gruppen.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("| ") and not line.startswith("| #"):
            cells = [c.strip() for c in line.strip("|").split("|")]
            groups.append({"g": int(cells[0]), "c": cells[1], "size": int(cells[2]), "top": cells[3]})
    (SITE / "words.json").write_text(
        json.dumps({"width": w, "height": h, "words": words, "groups": groups}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    log(f"words.json: {len(words)} words, {len(groups)} groups")


def main() -> None:
    TILES.mkdir(parents=True, exist_ok=True)
    w, h = build_pyramid(OUT / "woerter-karte.png", "hell")
    build_pyramid(OUT / "woerter-karte-dunkel.png", "dunkel")
    write_words(w, h)
    total = sum(p.stat().st_size for p in TILES.rglob("*.jpg"))
    log(f"done: {sum(1 for _ in TILES.rglob('*.jpg'))} tiles, {total / 1e6:.0f} MB")


if __name__ == "__main__":
    main()
