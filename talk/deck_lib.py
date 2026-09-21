"""FERNBEDIENT talk deck toolkit.

The corporate identity lives in tokens.json and nowhere else. This module turns it
into a 16:9 PowerPoint theme (slide master, layouts, swatch grid) plus a small set
of slide builders. Everything keeps the bottom ~10% of the slide clear for the
c3voc lower third.

Used by build_deck.py.
"""
from __future__ import annotations

import csv
import json
import re
import shutil
import zipfile
from pathlib import Path

from lxml import etree
from PIL import Image
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
AUDIT = ROOT / "analysis" / "audit-2026-09-12"
FIGDIR = AUDIT / "figures"
T = json.loads((HERE / "tokens.json").read_text(encoding="utf-8"))

SURFACE, PANEL = T["surface"][1:], T["panel"][1:]
INK, INK2, INK3 = T["ink"][1:], T["ink2"][1:], T["ink3"][1:]
GRID, ACCENT = T["grid"][1:], T["accent"][1:]
SERIES = [c[1:] for c in T["series"]]
CRITICAL = T["status"]["critical"][1:]
GOOD = T["status"]["good"][1:]
FONT = T["font_display"]

W, H = Inches(13.333), Inches(7.5)
MARGIN = Inches(0.7)
CONTENT_W = W - 2 * MARGIN
RULE_Y = Inches(6.72)          # below this is the c3voc safe zone
TITLE_Y = Inches(0.52)
BODY_Y = Inches(1.72)

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"


# --------------------------------------------------------------------- helpers

def rgb(h):
    return RGBColor.from_string(h.upper())


def set_bg(obj, hexcolor=SURFACE):
    fill = obj.background.fill
    fill.solid()
    fill.fore_color.rgb = rgb(hexcolor)


def textbox(slide, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    return tf


def write(tf, text, size, color=INK, bold=False, para=None, line=None):
    p = para if para is not None else tf.paragraphs[0]
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.name = FONT
    run.font.color.rgb = rgb(color)
    if line:
        p.line_spacing = line
    return p


def rule(slide, y, x=MARGIN, w=None, color=GRID, thick=Pt(1)):
    w = w if w is not None else CONTENT_W
    shp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, thick)
    shp.fill.solid()
    shp.fill.fore_color.rgb = rgb(color)
    shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def blank(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide)
    return slide


def chrome(slide, n, section=""):
    """Footer rule, section label and slide number, all above the safe zone."""
    rule(slide, RULE_Y)
    if section:
        tf = textbox(slide, MARGIN, RULE_Y + Inches(0.11), Inches(9.0), Inches(0.3))
        write(tf, section.upper(), 11, INK3)
    tf = textbox(slide, MARGIN, RULE_Y + Inches(0.11), CONTENT_W, Inches(0.3))
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT
    write(tf, str(n), 11, ACCENT, para=p)


def title_of(slide, text, color=INK, size=30):
    size = mono_fit(text, size)
    tf = textbox(slide, MARGIN, TITLE_Y, CONTENT_W, Inches(1.0))
    write(tf, text, size, color, bold=True, line=1.1)
    return tf


# JetBrains Mono advances 0.6 em per glyph; every face in the deck is monospaced,
# so the width of a line is exactly predictable and text can be sized to fit.
CHAR_EM = 0.6
# Sizing exactly to the box edge still wraps (kerning, the renderer's own
# rounding), so leave 8% slack and never let a headline reflow on stage.
FIT_SLACK = 0.92
TEXT_W_IN = 11.93           # CONTENT_W in inches


def mono_fit(text, preferred_pt, min_pt=16, max_width_in=TEXT_W_IN):
    """Largest point size <= preferred_pt at which every line fits on one line."""
    longest = max((len(line) for line in text.split("\n")), default=1)
    if longest == 0:
        return preferred_pt
    fits = (max_width_in * 72.0 * FIT_SLACK) / (longest * CHAR_EM)
    return max(min_pt, min(preferred_pt, fits))


def block_height(text, size_pt, line=1.15):
    """Height in inches of a wrapped-free text block at a given size."""
    return Inches(len(text.split("\n")) * size_pt * line / 72.0 + 0.08)


def notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


# ------------------------------------------------------------- figure captions

def _manifest_index():
    idx = {}
    mpath = AUDIT / "manifest.csv"
    if not mpath.exists():
        return idx
    with mpath.open(encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            idx[Path(row["figure"]).stem] = row
    return idx


MAN = _manifest_index()


def provenance(name):
    """The manifest row for a figure, rendered as a one-line German caption."""
    row = MAN.get(name)
    if not row:
        return ""
    bits = []
    if row.get("n"):
        try:
            bits.append("n = {:,}".format(int(float(row["n"]))).replace(",", "."))
        except (TypeError, ValueError):
            pass
    if row.get("date_range"):
        bits.append(row["date_range"])
    if row.get("script"):
        bits.append(Path(row["script"]).name)
    return "   ·   ".join(bits)


# ----------------------------------------------------------------- slide kinds

def s_title(prs, kicker, title, subtitle, meta):
    """Auftakt. The title sizes itself down so long headlines cannot collide
    with the subtitle below."""
    slide = blank(prs)
    size = mono_fit(title, 52)
    th = block_height(title, size, 1.08)

    # Lay the block out upward from the meta line so it stays clear of the
    # c3voc safe zone no matter how tall the title turns out.
    meta_y = Inches(6.02)
    rule_y = meta_y - Inches(0.30)
    sub_y = rule_y - block_height(subtitle, 21, 1.25) - Inches(0.22)
    title_y = sub_y - th - Inches(0.28)
    kicker_y = title_y - Inches(0.52)

    tf = textbox(slide, MARGIN, kicker_y, CONTENT_W, Inches(0.4))
    write(tf, kicker.upper(), 13, ACCENT)
    tf = textbox(slide, MARGIN, title_y, CONTENT_W, th)
    write(tf, title, size, INK, bold=True, line=1.08)
    tf = textbox(slide, MARGIN, sub_y, Inches(11.6), Inches(0.9))
    write(tf, subtitle, 21, INK2, line=1.25)
    rule(slide, rule_y, w=Inches(3.2), color=ACCENT, thick=Pt(2))
    tf = textbox(slide, MARGIN, meta_y, CONTENT_W, Inches(0.7))
    write(tf, meta, 14, INK3, line=1.35)
    return slide


def s_section(prs, n, number, title, blurb=""):
    slide = blank(prs)
    rule(slide, Inches(2.16), w=Inches(2.0), color=ACCENT, thick=Pt(2))
    tf = textbox(slide, MARGIN, Inches(2.36), CONTENT_W, Inches(0.6))
    write(tf, number, 15, ACCENT)
    tsize = mono_fit(title, 44)
    tf = textbox(slide, MARGIN, Inches(2.95), CONTENT_W, block_height(title, tsize, 1.1))
    write(tf, title, tsize, INK, bold=True, line=1.1)
    if blurb:
        tf = textbox(slide, MARGIN, Inches(4.55), Inches(8.6), Inches(1.2))
        write(tf, blurb, 18, INK2, line=1.35)
    chrome(slide, n)
    return slide


def s_bullets(prs, n, title, bullets, section=""):
    """Bullets. A tuple entry renders its first part in the chrome accent."""
    slide = blank(prs)
    title_of(slide, title)
    tf = textbox(slide, MARGIN, BODY_Y, CONTENT_W, Inches(4.6))
    for i, b in enumerate(bullets):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        if isinstance(b, tuple):
            lead, rest = b
            write(tf, lead, 22, ACCENT, bold=True, para=p, line=1.35)
            write(tf, rest, 22, INK2, para=p, line=1.35)
        else:
            write(tf, b, 22, INK2, para=p, line=1.35)
        p.space_after = Pt(16)
    chrome(slide, n, section)
    return slide


def s_statement(prs, n, text, sub="", section="", color=INK):
    slide = blank(prs)
    size = mono_fit(text, 40)
    th = block_height(text, size, 1.18)
    y = Inches(2.25)
    tf = textbox(slide, MARGIN, y, CONTENT_W, th)
    write(tf, text, size, color, bold=True, line=1.18)
    if sub:
        tf = textbox(slide, MARGIN, y + th + Inches(0.42), Inches(11.0), Inches(1.4))
        write(tf, sub, 19, INK3, line=1.4)
    chrome(slide, n, section)
    return slide


def s_stat(prs, n, value, label, sub="", section="", color=None):
    slide = blank(prs)
    vsize = mono_fit(value, 86)
    vh = block_height(value, vsize, 1.0)
    y = Inches(1.95)
    tf = textbox(slide, MARGIN, y, CONTENT_W, vh)
    write(tf, value, vsize, color or ACCENT, bold=True, line=1.0)

    lsize = mono_fit(label, 26)
    ly = y + vh + Inches(0.30)
    tf = textbox(slide, MARGIN, ly, CONTENT_W, block_height(label, lsize, 1.2))
    write(tf, label, lsize, INK, line=1.2)
    if sub:
        tf = textbox(slide, MARGIN, ly + block_height(label, lsize, 1.2) + Inches(0.30),
                     Inches(11.0), Inches(1.4))
        write(tf, sub, 17, INK3, line=1.4)
    chrome(slide, n, section)
    return slide


def s_figure(prs, n, title, figname, note="", section=""):
    """Figure fitted into the content box, with its manifest provenance beneath."""
    slide = blank(prs)
    title_of(slide, title, size=26)

    path = FIGDIR / "{}.png".format(figname)
    cap_y = Inches(6.36)
    box_x, box_y = MARGIN, Inches(1.32)
    box_w, box_h = CONTENT_W, cap_y - box_y - Inches(0.12)

    if path.exists():
        iw, ih = Image.open(path).size
        scale = min(box_w / iw, box_h / ih)
        w, h = int(iw * scale), int(ih * scale)
        x = box_x + int((box_w - w) / 2)
        y = box_y + int((box_h - h) / 2)
        slide.shapes.add_picture(str(path), x, y, width=w, height=h)
    else:
        tf = textbox(slide, box_x, box_y + Inches(1.5), box_w, Inches(0.5))
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        write(tf, "[fehlende Abbildung: {}]".format(figname), 18, CRITICAL, para=p)

    tf = textbox(slide, MARGIN, cap_y, CONTENT_W, Inches(0.42))
    p = tf.paragraphs[0]
    if note:
        write(tf, note + "   ", 13, INK2, para=p)
    write(tf, provenance(figname) or figname, 13, INK3, para=p)
    chrome(slide, n, section)
    return slide


# ------------------------------------------------------------------ the theme

def theme_xml(original):
    """Replace the colour and font scheme of a theme part with the CI."""
    accents = "".join(
        '<a:accent{0}><a:srgbClr val="{1}"/></a:accent{0}>'.format(i + 1, c)
        for i, c in enumerate(SERIES)
    )
    clr = (
        '<a:clrScheme name="FERNBEDIENT">'
        '<a:dk1><a:srgbClr val="{surface}"/></a:dk1>'
        '<a:lt1><a:srgbClr val="{ink}"/></a:lt1>'
        '<a:dk2><a:srgbClr val="{panel}"/></a:dk2>'
        '<a:lt2><a:srgbClr val="{ink2}"/></a:lt2>'
        '{accents}'
        '<a:hlink><a:srgbClr val="{accent}"/></a:hlink>'
        '<a:folHlink><a:srgbClr val="{ink3}"/></a:folHlink>'
        '</a:clrScheme>'
    ).format(surface=SURFACE, ink=INK, panel=PANEL, ink2=INK2,
             accents=accents, accent=ACCENT, ink3=INK3)

    fnt = (
        '<a:fontScheme name="FERNBEDIENT">'
        '<a:majorFont><a:latin typeface="{f}"/><a:ea typeface=""/>'
        '<a:cs typeface=""/></a:majorFont>'
        '<a:minorFont><a:latin typeface="{f}"/><a:ea typeface=""/>'
        '<a:cs typeface=""/></a:minorFont>'
        '</a:fontScheme>'
    ).format(f=FONT)

    out = re.sub(r"<a:clrScheme.*?</a:clrScheme>", clr, original, count=1, flags=re.S)
    out = re.sub(r"<a:fontScheme.*?</a:fontScheme>", fnt, out, count=1, flags=re.S)
    return out


def restyle_masters(prs):
    """Dark background and CI text styles on the master and every layout."""
    master = prs.slide_master
    set_bg(master)

    tx = master.element.find(P + "txStyles")
    if tx is not None:
        for style, color, size in (("titleStyle", INK, 3000),
                                   ("bodyStyle", INK2, 2000),
                                   ("otherStyle", INK2, 1800)):
            node = tx.find(P + style)
            if node is None:
                continue
            for lvl in node:
                dr = lvl.find(A + "defRPr")
                if dr is None:
                    continue
                for child in list(dr):
                    if child.tag in (A + "solidFill", A + "latin"):
                        dr.remove(child)
                dr.set("sz", str(size))
                sf = etree.SubElement(dr, A + "solidFill")
                etree.SubElement(sf, A + "srgbClr").set("val", color)
                etree.SubElement(dr, A + "latin").set("typeface", FONT)

    for layout in prs.slide_layouts:
        set_bg(layout)
        for ph in layout.placeholders:
            is_title = ph.placeholder_format.idx == 0
            for para in ph.text_frame.paragraphs:
                para.font.name = FONT
                para.font.color.rgb = rgb(INK if is_title else INK2)


# ------------------------------------------------------------------- packaging

def apply_theme_to(path):
    """Rewrite every theme part in a saved package with the CI theme."""
    with zipfile.ZipFile(path) as zin:
        items = [(i, zin.read(i.filename)) for i in zin.infolist()]
    tmp = path.with_suffix(path.suffix + ".tmp")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for info, data in items:
            if re.match(r"ppt/theme/theme\d+\.xml$", info.filename):
                data = theme_xml(data.decode("utf-8")).encode("utf-8")
            zout.writestr(info, data)
    shutil.move(str(tmp), str(path))


PRES_CT = ("application/vnd.openxmlformats-officedocument."
           "presentationml.presentation.main+xml")
TMPL_CT = ("application/vnd.openxmlformats-officedocument."
           "presentationml.template.main+xml")


def to_potx(pptx_path, potx_path):
    """Copy a .pptx to a .potx by swapping the presentation content type."""
    with zipfile.ZipFile(pptx_path) as zin:
        items = [(i, zin.read(i.filename)) for i in zin.infolist()]
    with zipfile.ZipFile(potx_path, "w", zipfile.ZIP_DEFLATED) as zout:
        for info, data in items:
            if info.filename == "[Content_Types].xml":
                data = data.decode("utf-8").replace(PRES_CT, TMPL_CT).encode("utf-8")
            zout.writestr(info, data)
