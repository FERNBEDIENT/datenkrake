"""Cut deck images out of the existing Wörter-Karte tile pyramid (no re-render).

Reads analysis/woerter-karte/site/tiles/dunkel_files/15/*.jpg (27000 px level,
256 px tiles with 1 px overlap) and knoten.csv (layout coordinates, 9000 px space,
poster scale 3). Writes talk/vortrag-2026-11-14/deck/assets/karten/.

    python crop_woerterkarte.py                 every cut
    python crop_woerterkarte.py saugroboter     only the named cuts (kontrolle, saugroboter, gesamt, gesamt-breit)

The deck uses only saugroboter from here. The overview comes from crop_woerterkarte_inseln.py,
which blurs hidden channels and unplaced names; gesamt, gesamt-breit and kontrolle don't, so
they are not in the deck any more. Run this with "saugroboter" only.
"""
import csv, math, pathlib, sys
from PIL import Image, ImageDraw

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


def around(word, w_layout, out_w, name, aspect=16 / 9):
    """Cut w_layout layout px around one word (or the mean position of several words)."""
    rows = {r["wort"]: r for r in csv.DictReader(open(NODES, encoding="utf-8"))}
    words = [word] if isinstance(word, str) else list(word)
    cx = sum(float(rows[w]["x"]) for w in words) / len(words) * SCALE
    cy = sum(float(rows[w]["y"]) for w in words) / len(words) * SCALE
    w, h = int(w_layout * SCALE), int(w_layout * SCALE / aspect)
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    img = crop(x0, y0, w, h).resize((out_w, round(out_w / aspect)), Image.LANCZOS)
    img.save(OUT / name, quality=90)
    print(name, img.size, "centre", "+".join(words))


# The vacuum-robot island for the woerterkarte slide: the picture card there is 1109 x 741
# stage px, so the cuts have that aspect and 1.5 times the pixels.
ISLAND = ["roborock", "dreame", "saugroboter", "wischen", "station", "wasser", "saugen", "ecovacs", "amazon", "ultra"]
CARD_ASPECT = 1109 / 741
FRAME = (255, 152, 0)  # HA accent orange, the deck's "point" colour


def label_box(r):
    """Approximate box of one word on the map, circle and label, in layout px. The font size
    follows render_woerter_karte.py: linear in the radius, 8 to 160 px for radius 2.5 to 100."""
    x, y, rad = float(r["x"]), float(r["y"]), float(r["radius"])
    fs = 8 + (rad - 2.5) / 97.5 * 152
    half_w = max(0.26 * fs * len(r["wort"]), rad)
    half_h = max(0.6 * fs, rad)
    return x - half_w, y - half_h, x + half_w, y + half_h


def island_box(radius=450, margin=0.04):
    """Layout box around the island: every word of roborock's group within `radius` layout px
    of the island's centre, labels included, plus a margin, widened to the card's aspect.
    So no word of the island is cut at the edge of the close-up."""
    rows = list(csv.DictReader(open(NODES, encoding="utf-8")))
    by = {r["wort"]: r for r in rows}
    cx = sum(float(by[w]["x"]) for w in ISLAND) / len(ISLAND)
    cy = sum(float(by[w]["y"]) for w in ISLAND) / len(ISLAND)
    group = by["roborock"]["gruppe"]
    boxes = [label_box(r) for r in rows if r["gruppe"] == group
             and math.hypot(float(r["x"]) - cx, float(r["y"]) - cy) < radius]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    pad = margin * (x1 - x0)
    x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
    w, h = x1 - x0, y1 - y0
    if w / h < CARD_ASPECT:
        grow = h * CARD_ASPECT - w
        x0, x1 = x0 - grow / 2, x1 + grow / 2
    else:
        grow = w / CARD_ASPECT - h
        y0, y1 = y0 - grow / 2, y1 + grow / 2
    return x0, y0, x1, y1


def cut_kontrolle():
    around("kontrolle", 360, 2880, "woerter-kontrolle-nah.jpg")
    around("kontrolle", 1400, 2880, "woerter-kontrolle-weit.jpg")


def cut_saugroboter():
    x0, y0, x1, y1 = island_box()
    w, h = round((x1 - x0) * SCALE), round((y1 - y0) * SCALE)
    img = crop(round(x0 * SCALE), round(y0 * SCALE), w, h).resize((1664, round(1664 / CARD_ASPECT)), Image.LANCZOS)
    img.save(OUT / "woerter-saugroboter.jpg", quality=90)
    print("woerter-saugroboter.jpg", img.size, "layout box", [round(v) for v in (x0, y0, x1, y1)])


def cut_gesamt():
    full = Image.open(ROOT / "analysis/woerter-karte/out/woerter-karte-dunkel-preview.png").convert("RGB")
    full.save(OUT / "woerter-gesamt.jpg", quality=90)
    print("woerter-gesamt.jpg", full.size)


def cut_gesamt_breit():
    """The whole map for the same picture card: the dark 2000 px preview, cut to the body of
    the map (4th to 96th percentile of the word positions plus a margin) and padded with the
    map's background to the card's aspect. An orange frame marks the island cut-out."""
    aspect, out_w = CARD_ASPECT, 1664
    full = Image.open(ROOT / "analysis/woerter-karte/out/woerter-karte-dunkel-preview.png").convert("RGB")
    k = full.width / 9000  # preview px per layout px
    rows = list(csv.DictReader(open(NODES, encoding="utf-8")))
    xs = sorted(float(r["x"]) * k for r in rows)
    ys = sorted(float(r["y"]) * k for r in rows)
    q = lambda v, f: v[int(f * (len(v) - 1))]
    x0, x1, y0, y1 = q(xs, 0.04), q(xs, 0.96), q(ys, 0.04), q(ys, 0.96)
    m = 0.02 * full.width
    ix0, iy0, ix1, iy1 = island_box()
    # the frame around the island must fit in the picture too
    x0, x1 = min(x0, ix0 * k) - m, max(x1, ix1 * k) + m
    y0, y1 = min(y0, iy0 * k) - m, max(y1, iy1 * k) + m
    w, h = x1 - x0, y1 - y0
    if w / h < aspect:
        grow = h * aspect - w
        x0, x1 = x0 - grow / 2, x1 + grow / 2
    else:
        grow = w / aspect - h
        y0, y1 = y0 - grow / 2, y1 + grow / 2
    bg = full.getpixel((5, 5))
    canvas = Image.new("RGB", (round(x1 - x0), round(y1 - y0)), bg)
    canvas.paste(full, (round(-x0), round(-y0)))
    img = canvas.resize((out_w, round(out_w / aspect)), Image.LANCZOS)
    f = out_w / canvas.width
    ImageDraw.Draw(img).rectangle([((ix0 * k) - x0) * f, ((iy0 * k) - y0) * f, ((ix1 * k) - x0) * f, ((iy1 * k) - y0) * f],
                                  outline=FRAME, width=3)
    img.save(OUT / "woerter-gesamt-breit.jpg", quality=90)
    print("woerter-gesamt-breit.jpg", img.size, "from preview box", [round(v) for v in (x0, y0, x1, y1)])


CUTS = {"kontrolle": cut_kontrolle, "saugroboter": cut_saugroboter, "gesamt": cut_gesamt, "gesamt-breit": cut_gesamt_breit}


if __name__ == "__main__":
    # python crop_woerterkarte.py [kontrolle|saugroboter|gesamt ...]   no argument: all cuts
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or list(CUTS):
        CUTS[name]()
