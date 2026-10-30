"""More island cut-outs of the Wörter-Karte for the woerterkarte slide, next to the vacuum robots.

Builds on crop_woerterkarte.py (tile pyramid, card aspect, frame colour) and leaves it unchanged.
Each cut is the union of the measured label boxes of its core words plus a margin, widened to
the card aspect and to at least OUT_W / SCALE layout px, so the 27000 px tiles are never upscaled.

    python crop_woerterkarte_inseln.py                   the two islands and the overview with all frames
    python crop_woerterkarte_inseln.py schloss lob       only the named cuts
    python crop_woerterkarte_inseln.py --out DIR daumen  write somewhere else (the spare islands)

For every cut it lists the words whose label touches the picture and stops with an error when
one of them names a hidden channel or a person we can't place (BLOCK below). The overview holds
the whole map, so there those labels are blurred instead.
"""
import csv, math, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import crop_woerterkarte as base  # noqa: E402

FONT = pathlib.Path("C:/Windows/Fonts/segoeuisl.ttf")  # the renderer's label font
OUT_W = 1664  # same pixels as woerter-saugroboter.jpg
MIN_W = OUT_W / base.SCALE  # narrower cuts would need upscaling

# core words per island: the cut is drawn around their labels
ISLANDS = {
    "schloss": ["nuki", "switchbot", "schloss", "schlüssel", "lock", "keypad", "haustür", "türen", "fenster",
                "öffnen", "offen", "geschlossen", "geöffnet", "außen", "innen"],
    "lob": ["informativ", "unterhaltsam", "sympathisch", "lustig", "witzig", "hilfreich", "humor", "genial",
            "verständlich", "rüber", "gebracht"],
    # spares, not in the default run (laender: left out of the talk, a country next to "schrott" reads as a jab;
    # gaming: cut for time, it is part of the Linux group rather than an island of its own)
    "gaming": ["gaming", "steam", "zocken", "nvidia", "konsole", "spiele", "games", "spielen", "linux",
               "windows", "docker", "proxmox"],
    "laender": ["deutschland", "china", "USA", "EU", "absoluter", "schrott", "müll"],
    "daumen": ["hoch", "daumen", "runter", "drücke"],
    "englisch": ["very", "good", "time", "only", "more", "thanks", "what", "nice", "informative", "information"],
}
DEFAULT = ["schloss", "lob"]

# Labels that must never be readable: hidden channels (kiosk_channel_config.csv, visible = f),
# their hosts, and first names we can't tie to a visible channel.
HIDDEN_CSV = pathlib.Path(__file__).resolve().parent / "kiosk_channel_config.csv"
BLOCK_EXTRA = {"ct3003", "3003", "keno", "janssen", "heise", "daniel", "klozbücher", "pixeledi",
               "smarterathome", "techlicious", "welovetech", "appgefahren", "tobias", "thomas"}
# Generic words that also occur in a hidden channel's title: allowed, but listed for a look.
SOFT = {"tipps", "tests", "news", "tech", "hub", "smarter", "pixel", "love"}
# Names and handles of visible channels: allowed, listed.
VISIBLE_NAMES = {"simon", "simon42", "olli", "marc", "tristan", "matthias", "stefan", "jörg", "andreas",
                 "smartzeug", "steuerdeinleben", "smartlivenet", "smarthomeyourself", "smarthomeassistent",
                 "techpool", "alkly", "verdrahtet"}


def norm(s):
    return re.sub(r"[^0-9a-zäöüß]", "", s.lower())


def blocklist():
    block = set(BLOCK_EXTRA)
    for r in csv.DictReader(open(HIDDEN_CSV, encoding="utf-8")):
        if r["visible"] == "f":
            block.add(norm(r["title"]))
            block.update(t for t in (norm(w) for w in r["title"].split()) if len(t) >= 4 and t not in SOFT)
    return block


_fonts = {}


def label_box(r, slack=1.0):
    """Box of one word on the map (circle and label, as the renderer measures it), layout px.
    slack > 1 widens the label part, for the privacy listing."""
    x, y, rad = float(r["x"]), float(r["y"]), float(r["radius"])
    fs = 8 + (rad - 2.5) / 97.5 * 152
    key = int(round(fs))
    f = _fonts.setdefault(key, ImageFont.truetype(str(FONT), key))
    l, t, rg, b = f.getbbox(r["wort"])
    hw = max(rad, (rg - l) / 2 * slack + 4)
    hh = max(rad, (b - t) / 2 * slack + 4)
    return x - hw, y - hh, x + hw, y + hh


def to_aspect(x0, y0, x1, y1, aspect=base.CARD_ASPECT, min_w=0.0):
    w, h = x1 - x0, y1 - y0
    if w / h < aspect:
        x0, x1 = x0 - (h * aspect - w) / 2, x1 + (h * aspect - w) / 2
    else:
        y0, y1 = y0 - (w / aspect - h) / 2, y1 + (w / aspect - h) / 2
    w = x1 - x0
    if w < min_w:
        gx, gy = (min_w - w) / 2, (min_w - w) / aspect / 2
        x0, x1, y0, y1 = x0 - gx, x1 + gx, y0 - gy, y1 + gy
    return x0, y0, x1, y1


def rows():
    return list(csv.DictReader(open(base.NODES, encoding="utf-8")))


def island_box(name, margin=0.06):
    by = {r["wort"]: r for r in rows()}
    boxes = [label_box(by[w]) for w in ISLANDS[name]]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    pad = margin * max(x1 - x0, y1 - y0)
    return to_aspect(x0 - pad, y0 - pad, x1 + pad, y1 + pad, min_w=MIN_W)


def blocked(word, block):
    w = norm(word)
    return w in block or any(len(b) >= 4 and b in w for b in block)


def words_in(box):
    """Every word whose label (generously measured) touches the box, largest first."""
    x0, y0, x1, y1 = box
    hit = []
    for r in rows():
        a, b, c, d = label_box(r, slack=1.15)
        if c >= x0 and a <= x1 and d >= y0 and b <= y1:
            hit.append(r)
    return sorted(hit, key=lambda r: -float(r["radius"]))


def check(name, box):
    block = blocklist()
    ws = words_in(box)
    bad = [r["wort"] for r in ws if blocked(r["wort"], block)]
    soft = [r["wort"] for r in ws if norm(r["wort"]) in SOFT]
    seen = [r["wort"] for r in ws if norm(r["wort"]) in VISIBLE_NAMES]
    print(f"  {len(ws)} words: " + ", ".join(r["wort"] for r in ws))
    print(f"  visible-channel names: {seen or 'none'}; generic words from hidden titles: {soft or 'none'}")
    if bad:
        sys.exit(f"  BLOCKED in {name}: {bad}")


def cut(name, out):
    x0, y0, x1, y1 = island_box(name)
    w, h = round((x1 - x0) * base.SCALE), round((y1 - y0) * base.SCALE)
    img = base.crop(round(x0 * base.SCALE), round(y0 * base.SCALE), w, h)
    img = img.resize((OUT_W, round(OUT_W / base.CARD_ASPECT)), Image.LANCZOS)
    img.save(out / f"woerter-{name}.jpg", quality=90)
    print(f"woerter-{name}.jpg", img.size, "layout box", [round(v) for v in (x0, y0, x1, y1)],
          f"width {x1 - x0:.0f} layout px")
    check(name, (x0, y0, x1, y1))


def cut_overview(names, out):
    """woerter-gesamt-breit.jpg again, with one orange frame per island (vacuum robots included)."""
    full = Image.open(base.ROOT / "analysis/woerter-karte/out/woerter-karte-dunkel-preview.png").convert("RGB")
    k = full.width / 9000
    rs = rows()
    xs = sorted(float(r["x"]) * k for r in rs)
    ys = sorted(float(r["y"]) * k for r in rs)
    q = lambda v, f: v[int(f * (len(v) - 1))]
    x0, x1, y0, y1 = q(xs, 0.04), q(xs, 0.96), q(ys, 0.04), q(ys, 0.96)
    m = 0.02 * full.width
    frames = [base.island_box()] + [island_box(n) for n in names]
    x0 = min([x0] + [f[0] * k for f in frames]) - m
    y0 = min([y0] + [f[1] * k for f in frames]) - m
    x1 = max([x1] + [f[2] * k for f in frames]) + m
    y1 = max([y1] + [f[3] * k for f in frames]) + m
    x0, y0, x1, y1 = to_aspect(x0, y0, x1, y1)
    canvas = Image.new("RGB", (round(x1 - x0), round(y1 - y0)), full.getpixel((5, 5)))
    canvas.paste(full, (round(-x0), round(-y0)))
    img = canvas.resize((OUT_W, round(OUT_W / base.CARD_ASPECT)), Image.LANCZOS)
    s = OUT_W / canvas.width
    # The whole map holds every word, blocked ones too. They are 1.5 to 6 px tall here, unreadable
    # on stage, but "tobias" can be guessed when zooming into the file, so blur each blocked label.
    block = blocklist()
    for r in rs:
        if blocked(r["wort"], block):
            bx0, by0, bx1, by1 = label_box(r, slack=1.15)
            b = [round((bx0 * k - x0) * s) - 3, round((by0 * k - y0) * s) - 3,
                 round((bx1 * k - x0) * s) + 3, round((by1 * k - y0) * s) + 3]
            img.paste(img.crop(b).filter(ImageFilter.GaussianBlur(2.5)), b[:2])
            print(f"  blurred '{r['wort']}' in the overview")
    d = ImageDraw.Draw(img)
    for fx0, fy0, fx1, fy1 in frames:
        d.rectangle([(fx0 * k - x0) * s, (fy0 * k - y0) * s, (fx1 * k - x0) * s, (fy1 * k - y0) * s],
                    outline=base.FRAME, width=3)
    img.save(out / "woerter-gesamt-breit-inseln.jpg", quality=90)
    print("woerter-gesamt-breit-inseln.jpg", img.size, "frames:", ["saugroboter"] + names)


if __name__ == "__main__":
    args = sys.argv[1:]
    out = base.OUT
    if args[:1] == ["--out"]:
        out, args = pathlib.Path(args[1]), args[2:]
    out.mkdir(parents=True, exist_ok=True)
    names = args or DEFAULT
    for n in names:
        if n != "gesamt":
            cut(n, out)
    if not args or "gesamt" in args:
        cut_overview(DEFAULT, out)
