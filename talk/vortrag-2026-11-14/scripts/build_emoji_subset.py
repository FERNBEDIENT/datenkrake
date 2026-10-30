"""Bundles the emoji the deck shows as a small colour font (Noto Color Emoji, COLRv1).

    python -I talk/vortrag-2026-11-14/scripts/build_emoji_subset.py [path/to/Noto-COLRv1.ttf]

Scans deck/data/deck-data.json, deck/data/notizen.json, deck/slides/*.js and deck/kit.html
for emoji, cuts Noto-COLRv1 down to exactly those code points (ZWJ sequences, skin tones
and flags included) and writes

    deck/vendor/emoji/deck-emoji.woff2   the font
    deck/css/emoji.css                   @font-face "Deck Emoji" with the matching unicode-range

Re-run it after every data refresh (e.g. the final snapshot on 12.11.). COLRv1 renders in
Chromium and Firefox on Windows, Linux and macOS, so the emoji look the same on every
laptop instead of Segoe UI Emoji's 3D style. Needs fontTools and brotli (pip packages
"fonttools", "brotli"). Without an argument the font is downloaded once from the pinned
noto-emoji commit and cached in the temp folder. Licence: SIL OFL 1.1.
"""
import json
import pathlib
import re
import sys
import tempfile
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = pathlib.Path(__file__).resolve().parent
DECK = HERE.parent / "deck"
OUT_FONT = DECK / "vendor" / "emoji" / "deck-emoji.woff2"
OUT_CSS = DECK / "css" / "emoji.css"
COMMIT = "99701e07d3d1fe1bdbcdb14964547f0fd592966f"
URL = f"https://raw.githubusercontent.com/googlefonts/noto-emoji/{COMMIT}/2D/fonts/Noto-COLRv1.ttf"

# Basic-plane code points with Emoji_Presentation=Yes (Unicode emoji-data.txt). They render as
# emoji even without U+FE0F; every other BMP symbol only counts when FE0F follows it.
BMP_EMOJI = [
    (0x231A, 0x231B), (0x23E9, 0x23EC), (0x23F0, 0x23F0), (0x23F3, 0x23F3), (0x25FD, 0x25FE),
    (0x2614, 0x2615), (0x2648, 0x2653), (0x267F, 0x267F), (0x2693, 0x2693), (0x26A1, 0x26A1),
    (0x26AA, 0x26AB), (0x26BD, 0x26BE), (0x26C4, 0x26C5), (0x26CE, 0x26CE), (0x26D4, 0x26D4),
    (0x26EA, 0x26EA), (0x26F2, 0x26F3), (0x26F5, 0x26F5), (0x26FA, 0x26FA), (0x26FD, 0x26FD),
    (0x2705, 0x2705), (0x270A, 0x270B), (0x2728, 0x2728), (0x274C, 0x274C), (0x274E, 0x274E),
    (0x2753, 0x2755), (0x2757, 0x2757), (0x2795, 0x2797), (0x27B0, 0x27B0), (0x27BF, 0x27BF),
    (0x2B1B, 0x2B1C), (0x2B50, 0x2B50), (0x2B55, 0x2B55),
]
JOINERS = {0x200D, 0xFE0F, 0x20E3}


def bmp_emoji(cp):
    return any(a <= cp <= b for a, b in BMP_EMOJI)


def strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for k, v in obj.items():
            yield k
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)


def unescape_js(text):
    # emoji written as \u{1F44D} or as surrogate pairs \uD83D\uDC4D in the slide files
    text = re.sub(r"\\u\{([0-9a-fA-F]{1,6})\}", lambda m: chr(int(m.group(1), 16)), text)

    def pair(m):
        try:
            return json.loads('"' + m.group(0) + '"')
        except ValueError:
            return m.group(0)
    return re.sub(r"(?:\\u[dD][89abAB][0-9a-fA-F]{2}\\u[dD][c-fC-F][0-9a-fA-F]{2})|(?:\\u[0-9a-fA-F]{4})", pair, text)


def corpus():
    parts = []
    for name in ("deck-data.json", "notizen.json"):
        p = DECK / "data" / name
        if p.exists():
            parts.extend(strings(json.loads(p.read_text(encoding="utf-8"))))
    for p in sorted((DECK / "slides").glob("*.js")) + [DECK / "kit.html"]:
        if p.exists():
            parts.append(unescape_js(p.read_text(encoding="utf-8")))
    return "\n".join(parts)


def source_font():
    if len(sys.argv) > 1:
        return pathlib.Path(sys.argv[1])
    cache = pathlib.Path(tempfile.gettempdir()) / f"Noto-COLRv1-{COMMIT[:12]}.ttf"
    if not cache.exists():
        print("lade", URL)
        with urllib.request.urlopen(URL) as r:
            cache.write_bytes(r.read())
    return cache


def ranges(cps):
    out, run = [], None
    for cp in sorted(cps):
        if run and cp == run[1] + 1:
            run[1] = cp
        else:
            if run:
                out.append(run)
            run = [cp, cp]
    if run:
        out.append(run)
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    src = source_font()
    cmap = TTFont(src).getBestCmap()
    text = corpus()
    keep, shown, keycaps = set(), set(), set()
    for i, ch in enumerate(text):
        cp = ord(ch)
        nxt = ord(text[i + 1]) if i + 1 < len(text) else 0
        if cp not in cmap:
            continue
        if cp in JOINERS:
            keep.add(cp)
        elif cp >= 0x1F000 or bmp_emoji(cp) or (cp >= 0x2000 and nxt == 0xFE0F):
            keep.add(cp)
            shown.add(ch)
        elif nxt in (0xFE0F, 0x20E3) and ch in "0123456789#*":
            keep.add(cp)
            keycaps.add(ch)
    if not shown:
        print("keine Emoji gefunden, nichts geschrieben")
        return
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.flavor = "woff2"
    opts.name_IDs = ["*"]
    opts.name_languages = ["*"]
    opts.notdef_outline = True
    font = TTFont(src)
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=sorted(keep))
    sub.subset(font)
    OUT_FONT.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(OUT_FONT)
    OUT_CSS.write_text(
        "/* Generated by scripts/build_emoji_subset.py from Noto Color Emoji (COLRv1, SIL OFL 1.1).\n"
        " * Do not edit; re-run the script after a data refresh. */\n"
        "@font-face {\n"
        '  font-family: "Deck Emoji";\n'
        '  src: url("../vendor/emoji/deck-emoji.woff2") format("woff2");\n'
        "  font-display: block;\n"
        f"  unicode-range: {ranges(keep)};\n"
        "}\n",
        encoding="utf-8",
    )
    print(f"{len(shown)} Emoji, {len(keep)} Code Points, {OUT_FONT.stat().st_size // 1024} KB: {''.join(sorted(shown))}")
    if keycaps:
        print("Achtung, Tastenkappen-Ziffern im Subset:", "".join(sorted(keycaps)))


if __name__ == "__main__":
    main()
