"""Cut deck images out of the existing Wörter-Karte tile pyramid (no re-render).

Reads analysis/woerter-karte/site/tiles/dunkel_files/15/*.jpg (27000 px level,
256 px tiles with 1 px overlap) and knoten.csv (layout coordinates, 9000 px space,
poster scale 3). Writes talk/vortrag-2026-11-14/deck/assets/karten/.
"""
import csv, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[3]
TILES = ROOT / "analysis/woerter-karte/site/tiles/dunkel_files/15"
NODES = ROOT / "analysis/woerter-karte/out/knoten.csv"
OUT = ROOT / "talk/vortrag-2026-11-14/deck/assets/karten"
SCALE, T, OV = 3, 256, 1


def crop(x0, y0, w, h):
    img = Image.new("RGB", (w, h))
    for col in range(x0 // T, (x0 + w - 1) // T + 1):
        for row in range(y0 // T, (y0 + h - 1) // T + 1):
            tile = Image.open(TILES / f"{col}_{row}.jpg")
            # tiles carry OV px of the neighbour on every inner edge
            ox = col * T - (OV if col > 0 else 0)
            oy = row * T - (OV if row > 0 else 0)
            img.paste(tile, (ox - x0, oy - y0))
    return img


def around(word, w_layout, out_w, name):
    rows = {r["wort"]: r for r in csv.DictReader(open(NODES, encoding="utf-8"))}
    cx, cy = float(rows[word]["x"]) * SCALE, float(rows[word]["y"]) * SCALE
    w, h = int(w_layout * SCALE), int(w_layout * SCALE * 9 / 16)
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    img = crop(x0, y0, w, h).resize((out_w, int(out_w * 9 / 16)), Image.LANCZOS)
    img.save(OUT / name, quality=90)
    print(name, img.size, "centre", word)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    around("kontrolle", 360, 2880, "woerter-kontrolle-nah.jpg")
    around("kontrolle", 1400, 2880, "woerter-kontrolle-weit.jpg")
    full = Image.open(ROOT / "analysis/woerter-karte/out/woerter-karte-dunkel-preview.png").convert("RGB")
    full.save(OUT / "woerter-gesamt.jpg", quality=90)
    print("woerter-gesamt.jpg", full.size)
