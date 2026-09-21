"""Draw the plugin's toolbar icon (three bars on a baseline) at every editor scale."""
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
BASE = 28
SCALES = {"": 1.0, "@1.25x": 1.25, "@1.5x": 1.5, "@1.75x": 1.75, "@2x": 2.0}
INK = {"light": (68, 68, 68, 255), "dark": (220, 220, 220, 255)}


def draw(size, ink):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    u = size / BASE
    base = round(22 * u)
    bw = max(2, round(4 * u))
    for x, top in ((6, 14), (12, 8), (18, 11)):
        d.rectangle([round(x * u), round(top * u), round(x * u) + bw - 1, base - 1], fill=ink)
    d.rectangle([round(4 * u), base, round(24 * u) - 1, base + max(1, round(u)) - 1], fill=ink)
    return im


for theme, ink in INK.items():
    out = HERE / "plugin" / "resources" / theme
    out.mkdir(parents=True, exist_ok=True)
    for suffix, scale in SCALES.items():
        draw(round(BASE * scale), ink).save(out / ("icon%s.png" % suffix))
print("icons written")
