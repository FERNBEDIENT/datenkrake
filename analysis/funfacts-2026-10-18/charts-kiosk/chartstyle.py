"""Shared chart style for the kiosk chart pass. Import from any script run from the repo root:

    import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
    from chartstyle import db, setup, fig, save, fmt_num, fmt_pct, HIDDEN_SQL, COLORS

Every chart: dark background, German labels, no title text inside the image (title,
description and source go into the PNG metadata via save()), two variants
(mit-hinweisen with annotations, ohne-hinweise without), 2400 px wide, CSV next to it.
"""
import os, re, math, pathlib
import duckdb
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import rcParams

ROOT = pathlib.Path("analysis/funfacts-2026-10-18/charts-kiosk")
DB = "data/csv-2026-10-18/datenkrake.duckdb"
SNAPSHOT = "Datenkrake, Snapshot 2026-10-18 22:08 UTC, ohne die im Kiosk ausgeblendeten Kanäle"

# channel ids hidden in the kiosk; also a table `kiosk_hidden_channels(channel_id, title)` in the DuckDB file
HIDDEN_SQL = "(SELECT channel_id FROM kiosk_hidden_channels)"
VISIBLE_VIDEOS_SQL = f"SELECT * FROM videos WHERE channel_id NOT IN {HIDDEN_SQL}"

COLORS = {
    "bg": "#111111", "fg": "#dddddd", "muted": "#888888", "grid": "#2a2a2a",
    "accent": "#e0a033",   # orange: the thing the sentence is about
    "second": "#4a90d9",   # blue: the comparison
    "third": "#6fbf73",    # green: a third series when unavoidable
    "neg": "#d9534f",      # red: only for "worse" / "down"
}
SERIES = [COLORS["accent"], COLORS["second"], COLORS["third"], "#b58cd9", "#d98c4a", "#8c8c8c"]


def db():
    con = duckdb.connect(DB, read_only=True)
    con.execute("SET TimeZone='UTC'")
    con.execute("SET memory_limit='3GB'")
    return con


def setup():
    rcParams.update({
        "figure.facecolor": COLORS["bg"], "axes.facecolor": COLORS["bg"], "savefig.facecolor": COLORS["bg"],
        "axes.edgecolor": COLORS["muted"], "axes.labelcolor": COLORS["fg"], "axes.titlecolor": COLORS["fg"],
        "xtick.color": COLORS["fg"], "ytick.color": COLORS["fg"], "text.color": COLORS["fg"],
        "grid.color": COLORS["grid"], "grid.linewidth": 0.8, "axes.grid": True, "axes.grid.axis": "y",
        "axes.spines.top": False, "axes.spines.right": False,
        "font.family": "DejaVu Sans", "font.size": 15, "axes.labelsize": 15, "xtick.labelsize": 13, "ytick.labelsize": 13,
        "legend.frameon": False, "legend.fontsize": 13,
        "axes.prop_cycle": matplotlib.cycler(color=SERIES),
    })


def fig(w=12, h=6.75):
    """A 2400 px wide figure at dpi 200."""
    setup()
    return plt.subplots(figsize=(w, h), dpi=200)


def fmt_num(x, decimals=None):
    """German number: 12.300, 1,2 Mio., 38 % handled by fmt_pct. Follows kiosk_nako.md."""
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "–"
    neg = x < 0
    x = abs(x)
    if decimals is None and 1000 <= x < 1e6:
        # NAKO: round first (4-5 digits to hundreds, 6 digits to thousands), then pick the class
        x = round(x, -2) if x < 1e5 else round(x, -3)
    if decimals is not None:
        s = f"{x:,.{decimals}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    elif x >= 1e9:
        v = x / 1e9; s = (f"{v:.1f}".replace(".", ",") if v < 10 else f"{v:.0f}") + " Mrd."
        s = s.replace(",0 ", " ")
    elif x >= 1e6:
        v = x / 1e6; s = (f"{v:.1f}".replace(".", ",") if v < 10 else f"{v:.0f}") + " Mio."
        s = s.replace(",0 ", " ")
    elif x >= 1000:
        s = f"{int(round(x)):,}".replace(",", ".")
    elif float(x).is_integer():
        s = f"{int(x)}"
    elif x >= 10:
        s = f"{x:.0f}"
    else:
        s = f"{x:.1f}".replace(".", ",")
    return ("−" if neg else "") + s


def fmt_pct(x, decimals=None):
    """x in percent (38 -> '38 %', 4.5 -> '4,5 %')."""
    if decimals is None:
        decimals = 1 if abs(x) < 10 and not float(x).is_integer() else 0
    s = f"{abs(x):.{decimals}f}".replace(".", ",")
    return ("−" if x < 0 else "") + s + " %"


def _apply_metadata(fig_, title, description):
    return {"Title": title, "Description": description, "Source": SNAPSHOT, "Software": "matplotlib"}


def save(fig_, theme, slug, title, description, annotate=None, data=None):
    """Save both variants and the data CSV.

    annotate: a function ax_or_fig -> None that adds the annotations; it is called only
    for the mit-hinweisen variant, after the plain variant was saved. data: a pandas
    DataFrame saved as <slug>.csv.
    """
    out = ROOT / theme
    (out / "mit-hinweisen").mkdir(parents=True, exist_ok=True)
    (out / "ohne-hinweise").mkdir(parents=True, exist_ok=True)
    meta = _apply_metadata(fig_, title, description)
    fig_.savefig(out / "ohne-hinweise" / f"{slug}.png", dpi=200, bbox_inches="tight", pad_inches=0.3, metadata=meta)
    if annotate:
        annotate(fig_)
    fig_.savefig(out / "mit-hinweisen" / f"{slug}.png", dpi=200, bbox_inches="tight", pad_inches=0.3, metadata=meta)
    if data is not None:
        data.to_csv(out / f"{slug}.csv", index=False, encoding="utf-8")
    plt.close(fig_)
    return out / "mit-hinweisen" / f"{slug}.png"


def short_channel(title):
    """Channel titles as the kiosk shortens them for axis labels."""
    t = re.sub(r"\s*[|\-–]\s*(Smart Home.*|Vieles Rund.*|Olli|Flo)$", "", title).strip()
    return {"Jan Pörtner - Smart Home | Heimnetzwerk | Technik": "Jan Pörtner",
            "Tech:Things - Vieles Rund um Technik-Gadgets": "Tech:Things",
            "Flotomation | Flo": "Flotomation", "smarterkram | Olli": "smarterkram",
            "Tech_Sweety I Svetlana": "Tech_Sweety"}.get(title, t)
