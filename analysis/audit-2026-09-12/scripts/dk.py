"""Shared toolkit for the 2026-09-12 Datenkrake audit.

Every analysis script in this folder imports from here, so that
  * all figures share one dark, plain style,
  * every figure is stamped with its provenance and appended to manifest.csv,
  * table loading is uniform and cached as Parquet (the csv.gz snapshot is the
    authoritative source; Parquet is a derived read cache and is disposable).

Snapshot: data/csv-2026-09-12/, DB clock at export in EXPORT_TS.txt.
"""
from __future__ import annotations

import csv
import gzip
import hashlib
import os
import threading
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

# ---------------------------------------------------------------- paths / meta

AUDIT = Path(__file__).resolve().parent.parent        # analysis/audit-2026-09-12
REPO = AUDIT.parent.parent                            # repo root
SNAPSHOT_DATE = "2026-09-12"
CSV_DIR = REPO / "data" / ("csv-" + SNAPSHOT_DATE)
PARQUET_DIR = REPO / "data" / ("parquet-" + SNAPSHOT_DATE)
FIGDIR = AUDIT / "figures"
MANIFEST = AUDIT / "manifest.csv"

EXPORT_TS = (CSV_DIR / "EXPORT_TS.txt").read_text(encoding="utf-8").strip()

# Timestamp columns per table, parsed to tz-aware UTC on load.
TS_COLS = {
    "channels": ["created_at", "inserted_at"],
    "videos": ["published_at", "uploaded_at", "first_seen_at", "last_polled_at"],
    "video_stats": ["observed_at"],
    "channel_stats": ["observed_at"],
    "channel_stats_purged_20260619": ["observed_at"],
    "video_titles": ["first_seen_at", "last_seen_at"],
    "video_descriptions": ["first_seen_at", "last_seen_at"],
    "thumbnails": ["first_seen_at", "last_seen_at"],
    "video_variants": ["first_seen_at", "last_seen_at"],
    "transcripts": ["fetched_at"],
    "comments": ["first_seen_at", "last_seen_at"],
    "comments_meta": ["last_fetched_at"],
    "channel_posts": ["first_seen_at", "captured_at"],
    "video_heatmap": ["captured_at"],
    "video_ad_segments": ["captured_at"],
    "video_storyboard": ["captured_at"],
    "video_music": ["captured_at"],
    "thumbnail_features": ["generated_at"],
    "analysis_video": ["generated_at"],
    "analysis_channel": ["generated_at"],
    "analysis_comments_video": ["generated_at"],
    "analysis_comments_channel": ["generated_at"],
    "analysis_llm_video": ["generated_at"],
    "analysis_llm_sponsor": ["generated_at"],
    "analysis_network": ["generated_at"],
    "api_calls": ["observed_at"],
    "kiosk_players": ["created_at"],
    "kiosk_scores": ["played_at"],
    "kiosk_seen": ["seen_at"],
    "kiosk_balances": ["updated_at"],
    "sponsor_quiz_config": ["updated_at"],
}

# Columns we never want silently coerced to float by pandas type sniffing.
STR_COLS = {
    "videos": ["id", "channel_id", "tier", "search_query"],
    "video_stats": ["video_id"],
    "channel_stats": ["channel_id"],
    "comments": ["id", "video_id", "parent_id", "author_name", "author_channel_id",
                 "text", "published_time_text"],
    "video_titles": ["video_id", "title"],
    "video_descriptions": ["video_id", "description"],
    "thumbnails": ["video_id", "phash", "storage_path"],
    "video_variants": ["video_id"],
    "channels": ["id", "handle", "title", "description", "country"],
    "comments_meta": ["video_id"],
    "channel_posts": ["id", "channel_id", "published_text", "votes_text"],
}

# Postgres COPY ... CSV writes booleans as the literals t / f, which pandas would
# otherwise read as strings. Converted to a nullable BooleanDtype on load.
BOOL_COLS = {
    "videos": ["is_short", "was_livestream"],
    "video_titles": ["is_canonical"],
    "transcripts": ["is_generated", "is_translated", "no_transcript"],
    "comments": ["author_is_creator", "author_is_verified", "is_hearted"],
    "comments_meta": ["comments_disabled"],
    "api_calls": ["ok"],
    "sponsor_quiz_config": ["enabled"],
}

_LOCK = threading.Lock()


def _csv_path(table):
    return CSV_DIR / (table + ".csv.gz")


def load(table, columns=None):
    """Load one snapshot table. Parquet-cached; `columns` pushes projection down.

    Empty tables come back as a zero-row frame with the right column names, so
    downstream code does not have to special-case them.
    """
    PARQUET_DIR.mkdir(parents=True, exist_ok=True)
    pq = PARQUET_DIR / (table + ".parquet")
    if not pq.exists():
        with _LOCK:
            if not pq.exists():
                _build_parquet(table, pq)
    df = pd.read_parquet(pq, columns=columns)
    for c in TS_COLS.get(table, []):
        if columns is not None and c not in columns:
            continue
        if c in df.columns and not pd.api.types.is_datetime64_any_dtype(df[c]):
            df[c] = _to_utc(df[c])
    return df


def _to_utc(s):
    """Parse a Postgres timestamptz column, whatever fractional precision it used.

    Postgres COPY ... CSV trims trailing zeros from the fractional seconds, so one
    column contains a mix of ".833+00", ".83+00", ".8+00" and bare "+00" values.
    pandas infers a single format from the first value and would coerce every other
    shape to NaT -- which silently dropped 859 channel_stats and 3,592 video_stats
    timestamps in the first run of this audit, and corrupted every
    "sort by observed_at, take the last row" aggregation because NaT sorts last.
    format="ISO8601" accepts all four shapes. Do not replace it with errors="coerce".
    """
    out = pd.to_datetime(s, utc=True, format="ISO8601")
    if out.isna().any() and not s.isna().any():
        raise ValueError(
            f"timestamp parse lost {int(out.isna().sum())} values that were present "
            f"in the source; do not silently coerce -- fix the format instead")
    return out


def _build_parquet(table, pq):
    """Build the Parquet read-cache for one table, atomically.

    The write goes to a process-unique temp file and is then moved into place with
    os.replace, which is atomic on Windows and POSIX alike. This matters because the
    audit runs many agent processes concurrently and `_LOCK` is only a *thread* lock:
    without the atomic move, two processes building the same table at once produced
    torn files, and a third reading mid-write saw either a corrupt page header or --
    worse, because it is silent -- partial rows. That actually happened during this
    audit: one agent read a video as having 8 views and 1,862 likes, an impossible
    combination that came from a half-written cache, not from the data.
    """
    dtypes = {c: "string" for c in STR_COLS.get(table, [])}
    src = _csv_path(table)
    chunks = []
    for chunk in pd.read_csv(
        src, compression="gzip", dtype=dtypes, chunksize=400_000,
        engine="c", quotechar='"', keep_default_na=True, na_values=[""],
        low_memory=False,
    ):
        chunks.append(chunk)
    if chunks:
        df = pd.concat(chunks, ignore_index=True)
    else:
        df = pd.read_csv(src, compression="gzip", dtype=dtypes)
    for c in TS_COLS.get(table, []):
        if c in df.columns:
            df[c] = _to_utc(df[c])
    for c in BOOL_COLS.get(table, []):
        if c in df.columns:
            df[c] = (df[c].map({"t": True, "f": False, True: True, False: False})
                     .astype("boolean"))
    tmp = pq.with_suffix(f".{os.getpid()}.tmp")
    try:
        df.to_parquet(tmp, index=False, compression="zstd")
        os.replace(tmp, pq)          # atomic; a concurrent reader sees old or new, never half
    finally:
        if tmp.exists():
            tmp.unlink()


def row_count(table):
    """Row count straight from the csv.gz, without materialising the table."""
    with gzip.open(_csv_path(table), "rt", encoding="utf-8", newline="") as fh:
        return max(sum(1 for _ in csv.reader(fh)) - 1, 0)


def channel_map():
    """channels with a `slug` column safe to use as a directory name."""
    ch = load("channels")
    ch["slug"] = (ch["handle"].fillna(ch["id"])
                  .str.replace(r"[^A-Za-z0-9_.-]", "_", regex=True))
    return ch


def groups():
    """The audit channel groups, as written by scripts/00_recon.py."""
    return pd.read_csv(AUDIT / "data-snapshot" / "channel_groups.csv")


# ----------------------------------------------------------------- plot style

# Dark, plain, sysadmin-tool aesthetic. The categorical hues are the dark column
# of the validated reference palette (dataviz skill, references/palette.md):
# all six checks PASS on surface #1a1a19 for the adjacent pairlist; the first
# three slots also pass all-pairs, which is why anything scatter-like caps at 3
# colours and folds the rest into NEUTRAL or small multiples.
SURFACE = "#1a1a19"
PANEL = "#121211"
INK = "#ffffff"
INK2 = "#c3c2b7"
INK3 = "#8a8a80"
GRID = "#33332f"
SERIES = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181",
          "#008300", "#9085e9", "#e66767"]
SERIES_ALLPAIRS = SERIES[:3]      # scatter / bubble / small-multiple use
NEUTRAL = "#6e6e66"               # "Other" / background-of-many
# Status ramp, reserved -- never reused as a series colour.
GOOD, WARN, SERIOUS, CRITICAL = "#199e70", "#c98500", "#d95926", "#e66767"
# Sequential = one hue, light->dark. Diverging = two hues + neutral midpoint.
SEQ = "blues_dk"
DIVERGING = "div_dk"

matplotlib.colormaps.register(
    matplotlib.colors.LinearSegmentedColormap.from_list(
        SEQ, ["#12212e", "#1d4f7f", "#2f77bf", "#66a7e8", "#c6e0f7"]), force=True)
matplotlib.colormaps.register(
    matplotlib.colors.LinearSegmentedColormap.from_list(
        DIVERGING, ["#3987e5", "#8fb8e8", GRID, "#e0a98f", "#d95926"]), force=True)

STYLE = {
    "figure.facecolor": SURFACE, "figure.edgecolor": SURFACE,
    "savefig.facecolor": SURFACE, "savefig.edgecolor": SURFACE,
    "axes.facecolor": PANEL, "axes.edgecolor": GRID, "axes.linewidth": 0.8,
    "axes.labelcolor": INK2, "axes.titlecolor": INK,
    "axes.titlesize": 11, "axes.titleweight": "normal", "axes.titlelocation": "left",
    "axes.labelsize": 9, "axes.grid": True, "axes.axisbelow": True,
    "axes.spines.top": False, "axes.spines.right": False,
    "grid.color": GRID, "grid.linewidth": 0.6, "grid.alpha": 0.9,
    "xtick.color": INK3, "ytick.color": INK3,
    "xtick.labelcolor": INK2, "ytick.labelcolor": INK2,
    "xtick.labelsize": 8, "ytick.labelsize": 8,
    "xtick.direction": "out", "ytick.direction": "out",
    "text.color": INK,
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans Mono", "Consolas", "DejaVu Sans"],
    "font.size": 9,
    "legend.frameon": False, "legend.fontsize": 8, "legend.labelcolor": INK2,
    "lines.linewidth": 2.0, "lines.markersize": 4,
    "patch.linewidth": 0.0,
    "figure.dpi": 110, "savefig.dpi": 200, "savefig.bbox": "tight",
}
plt.rcParams.update(STYLE)


def fig(w=9.0, h=5.0, **kw):
    """A figure + axes in the audit style."""
    f, ax = plt.subplots(figsize=(w, h), **kw)
    return f, ax


def grid_fig(nrows, ncols, w=3.0, h=2.2, **kw):
    """A small-multiples grid, sized per panel."""
    f, axes = plt.subplots(nrows, ncols, figsize=(w * ncols, h * nrows), **kw)
    return f, np.atleast_1d(axes)


# ------------------------------------------------------------- figure saving

_MANIFEST_COLS = ["figure", "title", "level", "scope", "source_tables",
                  "script", "sql", "n", "date_range", "export_ts", "sha256"]


def save(f, name, title, tables, script, n, date_range,
         level="global", scope="", sql="", svg=False, note=""):
    """Save a figure into figures/ and record its provenance in manifest.csv.

    Every argument except svg/note is mandatory provenance:
      title        what the figure claims
      tables       source snapshot table(s)
      script       path of the producing script, relative to the audit root
      n            the N the figure rests on (int, or a short string)
      date_range   the data window, e.g. "2026-05-25..2026-09-12"
      level        global | group | channel | forensics
      scope        the group name or channel handle, empty for global
      sql          path (under sql/) of the query, if the figure came from one
    """
    FIGDIR.mkdir(parents=True, exist_ok=True)
    if isinstance(tables, str):
        tables = [tables]
    # The footer carries provenance into the image itself, so a figure copied out
    # of the folder still says where it came from.
    foot = ("src: " + "+".join(tables) + " | snapshot " + SNAPSHOT_DATE +
            " (db clock " + EXPORT_TS + ") | N=" + str(n) + " | " + date_range +
            " | " + script)
    if note:
        foot += "\n" + note
    # Placed just BELOW the figure box (negative y) rather than inside it: savefig's
    # tight bbox still captures it, and it can no longer collide with an x-axis label.
    f.text(0.005, -0.012, foot, color=INK3, fontsize=5.6, ha="left", va="top",
           family="monospace")
    out = FIGDIR / (name + ".png")
    f.savefig(out)
    if svg:
        f.savefig(FIGDIR / (name + ".svg"))
    plt.close(f)
    digest = hashlib.sha256(out.read_bytes()).hexdigest()[:16]
    row = {"figure": out.name, "title": title, "level": level, "scope": scope,
           "source_tables": " ".join(tables), "script": script, "sql": sql,
           "n": str(n), "date_range": date_range, "export_ts": EXPORT_TS,
           "sha256": digest}
    with _LOCK:
        new = not MANIFEST.exists()
        with MANIFEST.open("a", encoding="utf-8", newline="") as fh:
            wr = csv.DictWriter(fh, fieldnames=_MANIFEST_COLS)
            if new:
                wr.writeheader()
            wr.writerow(row)
    return out


# ------------------------------------------------------------------- stats aids

def bh_fdr(p, q=0.05):
    """Benjamini-Hochberg. Returns (reject, qvalues) aligned to the input order."""
    p = np.asarray(p, dtype=float)
    ok = ~np.isnan(p)
    out_q = np.full(p.shape, np.nan)
    rej = np.zeros(p.shape, dtype=bool)
    pv = p[ok]
    if pv.size == 0:
        return rej, out_q
    order = np.argsort(pv)
    m = pv.size
    ranked = pv[order]
    qv = ranked * m / np.arange(1, m + 1)
    qv = np.minimum.accumulate(qv[::-1])[::-1]
    qv = np.clip(qv, 0, 1)
    q_un = np.empty_like(qv)
    q_un[order] = qv
    out_q[ok] = q_un
    rej[ok] = q_un <= q
    return rej, out_q


def robust_z(x):
    """Median/MAD z-score. Returns NaN where MAD is 0 (no usable spread)."""
    x = np.asarray(x, dtype=float)
    med = np.nanmedian(x)
    mad = np.nanmedian(np.abs(x - med))
    if not np.isfinite(mad) or mad == 0:
        return np.full(x.shape, np.nan)
    return 0.6745 * (x - med) / mad


def boot_ci(x, stat=np.mean, n=2000, alpha=0.05, seed=0):
    """Percentile bootstrap CI of `stat` over a 1-D sample."""
    x = np.asarray(x, dtype=float)
    x = x[np.isfinite(x)]
    if x.size < 3:
        return (np.nan, np.nan, np.nan)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, x.size, size=(n, x.size))
    vals = stat(x[idx], axis=1)
    lo, hi = np.percentile(vals, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    return (float(stat(x)), float(lo), float(hi))


# =====================================================================  simple mode
#
# A second rendering mode for the same figures, aimed at a reader on a phone who has
# never seen a correlation coefficient (CHART_SIMPLIFICATION_BRIEF.md).
#
# Nothing above this line changed. `save()` and its signature are untouched on
# purpose: 35 scripts and 545 registered figures depend on them, and three of the
# four bugs in CORRECTIONS.md came from editing shared tooling in place. Simple mode
# is additive -- new constants, new helpers, and a parallel `save_simple()` that
# writes to figures/simple/ with its own manifest, so the audit's provenance trail
# and 99_verify.py are untouched.

import re as _re
import textwrap as _textwrap

import matplotlib.dates as _mdates
from matplotlib.container import BarContainer as _BarContainer
from matplotlib.ticker import (FixedLocator as _FixedLocator,
                               FuncFormatter as _FuncFormatter,
                               LogLocator as _LogLocator,
                               MaxNLocator as _MaxNLocator)

SIMPLE_DIR = FIGDIR / "simple"
SIMPLE_MANIFEST = SIMPLE_DIR / "manifest.csv"

# Sizes from the brief section 6. Nothing on a simple figure may be under 9pt.
SIMPLE_MIN_PT = 9.0
SIMPLE_MAX_W, SIMPLE_MAX_H = 7.5, 7.0     # inches; 5.0 for anything not category-tall
SIMPLE_STYLE = {
    "axes.titlesize": 14, "axes.titleweight": "normal", "axes.titlelocation": "left",
    "axes.titlepad": 10,
    "axes.labelsize": 12, "axes.labelpad": 6,
    "xtick.labelsize": 11, "ytick.labelsize": 11,
    "font.size": 11,
    "legend.fontsize": 11,
    # Proportional sans, not the mono of the analyst-facing set: at 14pt a mono
    # title runs ~8.4pt per character, so a 60-character plain-language title does
    # not fit across 7.5in. Everything else about the look -- dark surface, hairline
    # grid, no gradients, no decoration -- is unchanged.
    "font.sans-serif": ["DejaVu Sans", "Segoe UI", "Arial"],
    "grid.alpha": 0.55,
    "figure.figsize": (7.5, 4.6),
    "lines.linewidth": 2.2,
    # Constrained layout instead of a tight bbox, so the saved PNG is exactly the
    # figure size: with bbox="tight" a long category label or an overflowing
    # callout silently grew the output past the brief's 1,500px cap (one edits
    # chart came out 1,739px wide). Now the labels are packed *inside* 7.5in.
    "figure.constrained_layout.use": True,
    "figure.constrained_layout.h_pad": 0.04,
    "figure.constrained_layout.w_pad": 0.04,
    "figure.dpi": 110, "savefig.dpi": 200, "savefig.bbox": None,
}


# Language of the *rendered* text. The simple set is for German readers looking at
# German channels, so it is German end to end -- including the number format, where
# 22,410 / 1.7% must render as 22.410 / 1,7 %.
LANG = "de"


def simple_style(lang="de"):
    """Switch the process to the phone-legible rendering mode. Idempotent."""
    global LANG
    LANG = lang
    plt.rcParams.update(STYLE)
    plt.rcParams.update(SIMPLE_STYLE)


def _localize(s):
    """Swap an en-formatted number to the German separators: 1,234.5 -> 1.234,5."""
    if LANG != "de":
        return s
    return s.replace(",", "\x00").replace(".", ",").replace("\x00", ".")


def simple_fig(w=7.5, h=4.6, **kw):
    """A single-panel figure inside the simple-mode size cap."""
    w, h = min(w, SIMPLE_MAX_W), min(h, SIMPLE_MAX_H)
    f, ax = plt.subplots(figsize=(w, h), **kw)
    return f, ax


def simple_grid(nrows, ncols, w=7.5, h=5.0, **kw):
    """A small-multiples grid inside the simple-mode size cap."""
    w, h = min(w, SIMPLE_MAX_W), min(h, SIMPLE_MAX_H)
    kw.setdefault("layout", "constrained")
    f, axes = plt.subplots(nrows, ncols, figsize=(w, h), **kw)
    return f, np.atleast_1d(axes).ravel()


# ------------------------------------------------------------------ plain numbers

def num(v, decimals=None):
    """A number as a person writes it: thousands separators, never 1.13e-16."""
    try:
        v = float(v)
    except (TypeError, ValueError):
        return str(v)
    if not np.isfinite(v):
        return ""
    a = abs(v)
    if decimals is not None:
        return _localize(f"{v:,.{decimals}f}")
    if a == 0:
        return "0"
    if a >= 10:
        return _localize(f"{v:,.0f}")
    if a >= 1:
        s = f"{v:,.1f}"
        return _localize(s.rstrip("0").rstrip(".") if "." in s else s)
    # Never clamp a small value to "0": the brief bans scientific notation, and
    # rounding data away is worse than a long tick label. A tick this small is a
    # design error the acceptance check will catch, not something to hide here.
    d = min(int(np.ceil(-np.log10(a))) + 1, 20)
    return _localize(f"{v:.{d}f}".rstrip("0").rstrip("."))


def pct(v, decimals=1):
    """A share in 0..1 as a percentage, at most one decimal (brief section 4)."""
    if v is None or not np.isfinite(v):
        return ""
    s = f"{100 * v:,.{decimals}f}"
    if "." in s:                 # only ever strip zeros *after* a decimal point --
        s = s.rstrip("0").rstrip(".")   # a bare rstrip turned 100% into 1%
    s = _localize(s or "0")
    return s + (" %" if LANG == "de" else "%")


def per_k(rate, what=None, per=None, k=1000):
    """0.0041 -> "4 Likes pro 1.000 Aufrufe" (brief section 4).

    Rates below one-per-thousand keep two decimals rather than rounding to zero:
    the brief bans scientific notation, not the data.
    """
    what = what or ("Likes" if LANG == "de" else "likes")
    per = per or ("Aufrufe" if LANG == "de" else "views")
    if rate is None or not np.isfinite(rate):
        return "nicht messbar" if LANG == "de" else "not measurable"
    v = rate * k
    s = f"{v:,.0f}" if v >= 1 else f"{v:.2f}".rstrip("0").rstrip(".")
    s, kk = _localize(s), _localize(f"{k:,}")
    return (f"{s} {what} pro {kk} {per}" if LANG == "de"
            else f"{s} {what} per {kk} {per}")


_CHANCE_DE = [(1e-12, "weniger als 1 zu einer Billion"),
              (1e-9, "weniger als 1 zu einer Milliarde"),
              (1e-6, "weniger als 1 zu einer Million"),
              (1e-3, "weniger als 1 zu tausend")]
_CHANCE_EN = [(1e-12, "less than 1 in a trillion chance"),
              (1e-9, "less than 1 in a billion chance"),
              (1e-6, "less than 1 in a million chance"),
              (1e-3, "less than 1 in a thousand chance")]


def chance(p):
    """A p-value as a sentence. Scientific notation is banned from chart text."""
    de = LANG == "de"
    if p is None or not np.isfinite(p):
        return "nicht messbar" if de else "not measurable"
    for thr, txt in (_CHANCE_DE if de else _CHANCE_EN):
        if p < thr:
            return txt
    if p < 0.01:
        n = _localize(f"{int(round(1 / p)):,}")
        return (f"etwa 1 zu {n}" if de else f"about a 1 in {n} chance")
    if p < 0.05:
        return (f"etwa {pct(p)} Wahrscheinlichkeit, dass es Zufall ist" if de
                else f"about a {pct(p)} chance of being coincidence")
    return "kann gut Zufall sein" if de else "could easily be coincidence"


def _plain_formatter(decimals=None):
    return _FuncFormatter(lambda v, _pos: num(v, decimals))


def _n_log_ticks(lo, hi, subs):
    """How many s x 10^k ticks fall inside [lo, hi] for this ladder of subs."""
    k0 = int(np.floor(np.log10(lo)))
    k1 = int(np.ceil(np.log10(hi)))
    return sum(1 for k in range(k0, k1 + 1) for s in subs
               if lo <= s * 10.0 ** k <= hi)


def plain_ticks(ax, axis="both", kind="auto", nticks=5, decimals=None):
    """Plain-number ticks, four to six of them, no scientific notation anywhere.

    matplotlib will not do this for you on a log axis -- LogFormatterSciNotation
    renders mathtext 10^-1, which the brief bans -- so both the locator and the
    formatter are set explicitly.

    kind: "auto" | "linear" | "log" | "pct"
    """
    for which in (("x", "y") if axis == "both" else (axis,)):
        a = ax.xaxis if which == "x" else ax.yaxis
        scale = ax.get_xscale() if which == "x" else ax.get_yscale()
        k = scale if kind == "auto" else kind
        if k == "pct":
            a.set_major_locator(_MaxNLocator(nbins=nticks))
            a.set_major_formatter(_FuncFormatter(
                lambda v, _p: pct(v, 0 if decimals is None else decimals)))
        elif k in ("linear", "log") and decimals == 0 and k == "linear":
            # decimals=0 on a fractional locator renders 0, 0.5, 1, 1.5 as
            # "0, 0, 1, 1" -- duplicate ticks that read as a broken axis. If the
            # caller wants whole numbers, the *locator* has to produce them.
            a.set_major_locator(_MaxNLocator(nbins=nticks, integer=True))
            a.set_major_formatter(_plain_formatter(0))
        elif k == "log":
            lo, hi = (ax.get_xlim() if which == "x" else ax.get_ylim())
            lo, hi = max(lo, 1e-300), max(hi, 1e-299)
            # LogLocator's numticks is advisory, so a 1-2-3-5 ladder over 1.5
            # decades quietly produces nine ticks. Count what each ladder would
            # actually place inside the view and take the first that fits.
            subs, base = (1.0,), 10.0
            for cand in ((1.0, 2.0, 3.0, 5.0), (1.0, 3.0), (1.0,)):
                subs = cand
                if _n_log_ticks(lo, hi, cand) <= nticks + 1:
                    break
            n1 = _n_log_ticks(lo, hi, (1.0,))
            if subs == (1.0,) and n1 > nticks + 1:
                # Over seven decades even one tick per decade is nine ticks. Thin
                # to every second or third decade: LogLocator's base does that.
                base = 10.0 ** int(np.ceil(n1 / float(nticks + 1)))
            a.set_major_locator(_LogLocator(base=base, subs=(1.0,),
                                            numticks=nticks + 3)
                                if base != 10.0 else
                                _LogLocator(base=10.0, subs=subs,
                                            numticks=nticks + 3))
            a.set_major_formatter(_plain_formatter(decimals))
            a.set_minor_locator(_LogLocator(base=10.0, subs=np.arange(2, 10) * 0.1,
                                            numticks=100))
            a.set_minor_formatter(_FuncFormatter(lambda *_a: ""))
        else:
            a.set_major_locator(_MaxNLocator(nbins=nticks))
            a.set_major_formatter(_plain_formatter(decimals))
        a.get_offset_text().set_visible(False)
        ax.tick_params(axis=which, which="minor", length=0)
    return ax


def log_step_note(ax, axis):
    """The truthful version of the brief's "each step is 10x the last" note.

    `plain_ticks` widens a log axis to 1-3-10 or 1-2-3-5 steps when the data spans
    less than three decades, so a hard-coded "10x" note is often simply wrong. This
    reads back the ticks that were actually placed and says what they do.
    """
    a = ax.xaxis if axis == "x" else ax.yaxis
    lo, hi = (ax.get_xlim() if axis == "x" else ax.get_ylim())
    lo, hi = min(lo, hi), max(lo, hi)
    t = np.array([v for v in a.get_majorticklocs() if lo <= v <= hi and v > 0])
    if t.size < 2:
        return ""
    de = LANG == "de"
    r = t[1:] / t[:-1]
    # 1-3-10 ticks alternate 3.0 and 3.33, which is one step to a reader; 20% is
    # loose enough to call that "about 3x" and tight enough to catch a real mix.
    if r.max() / r.min() <= 1.2:
        step = num(float(np.exp(np.mean(np.log(r)))))
        # Short on purpose: this note rides on an axis label, and a full sentence
        # there is a paragraph rotated 90 degrees down the side of the chart.
        return (f"×{step} je Schritt" if de else f"×{step} per step")
    return ("Schritte multiplizieren sich" if de else "steps multiply")


def log_label(ax, axis, text, width=58):
    """An axis label with the right step note appended. Call after `plain_ticks`.

    Wrapped: matplotlib never wraps an axis label, so a long one is silently
    clipped by the figure edge rather than shrunk.
    """
    note = log_step_note(ax, axis)
    full = f"{text} ({note})" if note else text
    full = "\n".join(_textwrap.wrap(full, width))
    if axis == "x":
        ax.set_xlabel(full)
    else:
        ax.set_ylabel(full)
    return ax


def thin_log_ticks(ax, axis, values, labels=None):
    """Hand-placed ticks on a log axis, for the cases where decades are the wrong
    unit -- "1 hour / 1 day / 1 week / 1 month" rather than 0.04 / 1 / 7 / 30."""
    a = ax.xaxis if axis == "x" else ax.yaxis
    values = list(values)
    labels = list(labels) if labels is not None else [num(v) for v in values]
    a.set_major_locator(_FixedLocator(values))
    a.set_major_formatter(_FuncFormatter(
        lambda v, _p: next((lb for x, lb in zip(values, labels)
                            if np.isclose(v, x, rtol=1e-6)), "")))
    a.set_minor_locator(_LogLocator(base=10.0, subs=np.arange(2, 10) * 0.1,
                                    numticks=100))
    a.set_minor_formatter(_FuncFormatter(lambda *_a: ""))
    a.get_offset_text().set_visible(False)
    ax.tick_params(axis=axis, which="minor", length=0)
    return ax


# ------------------------------------------------------------ titles and callouts

def simple_title(ax, text, width=52):
    """Record the chart's plain-language title. It is NOT drawn on the image.

    Title, caveat and provenance footer are metadata, not ink: they are written
    into the PNG's own tEXt chunks (Title / Description / Source) and into
    figures/simple/manifest.csv, so whatever embeds the image renders them as
    text beside it. `width` is kept in the signature for call-site symmetry.
    """
    ax.figure._dk_title = text
    return ax


def title_with_caveat(ax, title, caveat, width=52, cwidth=74):
    """Record the title plus the one caveat that changes what the chart means --
    "these are the comments we downloaded, not YouTube's counter". Both are
    metadata; neither is drawn. Everything else belongs in the report.
    """
    ax.figure._dk_title = title
    ax.figure._dk_caveat = caveat
    return ax


def hint(ax, *artists):
    """Register artists as hints, so the no-hints variant can hide them.

    Every callout and every reference line registers itself. Use this for a
    hand-drawn indicator -- an equality diagonal, a "tracking starts here" rule --
    that a reader needs the label to understand and that is not data.
    """
    f = ax.figure if hasattr(ax, "figure") else ax
    if not hasattr(f, "_dk_hints"):
        f._dk_hints = []
    f._dk_hints.extend(a for a in artists if a is not None)
    return artists[0] if artists else None


_CORNERS = {                       # name: (box origin, anchor, ha, va)
    "upper left":  ((0.00, 0.52), (0.025, 0.975), "left", "top"),
    "upper right": ((0.48, 0.52), (0.975, 0.975), "right", "top"),
    "lower left":  ((0.00, 0.00), (0.025, 0.30), "left", "top"),
    "lower right": ((0.48, 0.00), (0.975, 0.30), "right", "top"),
}


def free_corner(ax, xs, ys, exclude=()):
    """Which corner of the axes has the least data in it.

    Hand-placing a callout on 500 charts guesses wrong somewhere; this measures.
    Returns (xytext, ha, va) for `callout`. Works on log axes because it converts
    through transData rather than assuming a linear mapping.
    """
    P = np.column_stack([np.asarray(xs, dtype=float), np.asarray(ys, dtype=float)])
    P = P[np.isfinite(P).all(axis=1)]
    if P.size:
        P = ax.transAxes.inverted().transform(ax.transData.transform(P))
        P = P[np.isfinite(P).all(axis=1)]
    best, best_n = "upper left", None
    for name, ((x0, y0), anchor, ha, va) in _CORNERS.items():
        if name in exclude:
            continue
        if P.size:
            n = int(((P[:, 0] >= x0) & (P[:, 0] <= x0 + 0.52) &
                     (P[:, 1] >= y0) & (P[:, 1] <= y0 + 0.48)).sum())
        else:
            n = 0
        if best_n is None or n < best_n:
            best, best_n = name, n
    _, anchor, ha, va = _CORNERS[best]
    return anchor, ha, va


def callout(ax, text, xy=None, xytext=None, *, width=42, color=None,
            ha="left", va="bottom", arrow=True, coords="data", avoid=None,
            exclude=(), shade=False):
    """The one thing the chart is for, said in a sentence containing the number.

    `xy` is the point being pointed at (data coordinates by default), `xytext`
    where the words go (axes fraction). With no `xy` the label parks in a free
    corner and no leader line is drawn.
    """
    color = color or SERIES[1]
    txt = "\n".join(_textwrap.wrap(text, width))
    if avoid is not None:
        xytext, ha, va = free_corner(ax, avoid[0], avoid[1], exclude=exclude)
    # Over a heatmap or a hexbin there is no empty region to park a label in, so
    # the label carries the surface with it. Flat, no border, no shadow -- this is
    # legibility, not decoration.
    kw = {}
    if shade:
        kw["bbox"] = dict(facecolor=SURFACE, edgecolor="none", alpha=0.82,
                          boxstyle="square,pad=0.35")
    if xy is None:
        t = ax.annotate(txt, xy=(xytext or (0.02, 0.97)), xycoords="axes fraction",
                        ha=ha, va=("top" if va == "bottom" else va),
                        color=color, fontsize=12, fontweight="bold", zorder=6, **kw)
    else:
        if arrow:
            # Grey, hairline: a leader line in the series colour is indistinguishable
            # from a data line and reads as a trend that is not in the data.
            kw["arrowprops"] = dict(arrowstyle="-", color=INK3, lw=0.8,
                                    shrinkA=3, shrinkB=5)
        t = ax.annotate(txt, xy=xy, xycoords=coords,
                        xytext=(xytext or (0.05, 0.9)), textcoords="axes fraction",
                        ha=ha, va=va, color=color, fontsize=12, fontweight="bold",
                        zorder=6, **kw)
    ax.figure._dk_callout = True          # read back by the acceptance check
    hint(ax, t)
    return t


def refline(ax, value, text, axis="y", color=None, where=None, va=None, ha="left"):
    """A reference value as one labelled line, with the words on the line (§7).

    `where` defaults to the headroom band at the top of the axes -- the one strip
    a chart with `set_ylim(0, max*1.2)` is guaranteed to have free. Passing it
    explicitly overrides that.
    """
    color = color or INK3
    if axis == "y":
        ln = ax.axhline(value, color=color, lw=1.2, ls="--", zorder=2)
        tx = ax.annotate(text, xy=(0.015 if where is None else where, value),
                         xycoords=("axes fraction", "data"),
                         xytext=(0, 3), textcoords="offset points", color=color,
                         fontsize=10, ha=ha, va=va or "bottom", zorder=6)
    else:
        ln = ax.axvline(value, color=color, lw=1.2, ls="--", zorder=2)
        tx = ax.annotate(text, xy=(value, 0.985 if where is None else where),
                         xycoords=("data", "axes fraction"),
                         xytext=(5, 0), textcoords="offset points", color=color,
                         fontsize=10, ha=ha, va=va or "top", zorder=6)
    hint(ax, ln, tx)
    return ax


# ----------------------------------------------------- simple-mode figure saving

_SCI = _re.compile(r"(e[+-]?\d)|(10\^)|(\\times)|(mathdefault)|(×\s*10)|([⁰¹²³⁴⁵⁶⁷⁸⁹⁻])",
                   _re.I)
_NUMERIC = _re.compile(r"^[\s−+-]*[\d,.]+\s*[%kKmM]?$")

_SIMPLE_COLS = ["figure", "variant", "metric", "headline", "caveat", "footer",
                "title", "level", "scope", "source_tables", "script",
                "sql", "n", "date_range", "export_ts", "sha256",
                "derived_from", "claim", "note", "fig_w_in", "fig_h_in",
                "px_w", "px_h",
                "min_pt", "min_pt_text", "max_ticks", "sci_ticks", "title_chars",
                "caveat_chars",
                "cat_rows", "legend_entries", "callout"]

# The two renderings of every figure. "mit-hinweisen" carries the callouts and the
# labelled reference lines; "ohne-hinweise" is the same chart with every indicator
# hidden -- same data, same axes, same limits, nothing pointing at anything.
VARIANTS = {"mit-hinweisen": True, "ohne-hinweise": False}


def _simple_footer(tables, n, n_unit):
    """One line, at most 90 characters. The full provenance is in the manifest."""
    n_txt = _localize(f"{n:,}") if isinstance(n, (int, np.integer)) else str(n)
    n_txt = (n_txt + " " + n_unit).strip()
    head = (f"Datenkrake-Audit · Stand {SNAPSHOT_DATE} · {n_txt} · " if LANG == "de"
            else f"datenkrake audit · {SNAPSHOT_DATE} snapshot · {n_txt} · ")
    keep = []
    for t in tables:
        tail = "+".join(keep + [t])
        rest = len(tables) - len(keep) - 1
        suffix = "" if rest == 0 else f" +{rest} more"
        if len(head + tail + suffix) <= 90:
            keep.append(t)
        else:
            break
    if not keep:
        return (head + tables[0])[:90]
    left = len(tables) - len(keep)
    return head + "+".join(keep) + (f" +{left} more" if left else "")


def _tickinfo(ax, which):
    """Visible major tick labels on one axis, after the renderer has run."""
    axis = ax.xaxis if which == "x" else ax.yaxis
    lo, hi = (ax.get_xlim() if which == "x" else ax.get_ylim())
    lo, hi = min(lo, hi), max(lo, hi)
    span = (hi - lo) or 1.0
    labs = []
    for loc, t in zip(axis.get_majorticklocs(), axis.get_majorticklabels()):
        if not (lo - 1e-6 * span <= loc <= hi + 1e-6 * span):
            continue
        s = t.get_text()
        if s and s.strip():
            labs.append(s)
    off = axis.get_offset_text()
    if off.get_visible() and off.get_text().strip():
        labs.append(off.get_text())
    return labs


def _simple_audit(f):
    """Introspect a rendered figure against the brief's section-6/7/8 limits.

    Recorded per figure into figures/simple/manifest.csv so that
    scripts/96_check_simple.py can grade the whole set without re-rendering it.
    """
    import matplotlib.text as _mtext
    w_in, h_in = f.get_size_inches()
    min_pt, min_txt = 99.0, ""
    for t in f.findobj(_mtext.Text):
        if not t.get_visible():
            continue
        s = t.get_text()
        if not s or not s.strip():
            continue
        sz = float(t.get_fontsize())
        if sz < min_pt:
            min_pt, min_txt = sz, s.replace("\n", " ")[:40]
    max_ticks, cat_rows, sci, n_leg = 0, 0, 0, 0
    title_chars, caveat_chars = 0, 0
    for ax in f.axes:
        if not ax.get_visible():
            continue
        for which in ("x", "y"):
            labs = _tickinfo(ax, which)
            sci += sum(1 for s in labs if _SCI.search(s))
            n_cat = sum(1 for s in labs if not _NUMERIC.match(s))
            # A colourbar's axis is not a category axis, and neither is a heatmap's
            # weekday column; only count where the marks are bars. A date axis
            # renders "2024"/"Jul", which is not a category either.
            axis_obj = ax.xaxis if which == "x" else ax.yaxis
            is_date = isinstance(axis_obj.get_major_locator(), _mdates.DateLocator)
            is_cat = bool(n_cat) and not is_date and any(
                isinstance(c, _BarContainer) for c in ax.containers)
            if is_cat:
                # A bar chart's category axis is governed by the 12-row cap, not by
                # the 4-6-ticks rule, which is about reading a numeric scale.
                cat_rows = max(cat_rows, n_cat)
            else:
                max_ticks = max(max_ticks, len(labs))
        lg = ax.get_legend()
        if lg is not None and lg.get_visible():
            n_leg = max(n_leg, len(lg.get_texts()))
    for lg in f.legends:
        if lg.get_visible():
            n_leg = max(n_leg, len(lg.get_texts()))
    # The headline and the caveat are metadata, not ink (see save_simple), so they
    # are measured from what was recorded rather than from what was drawn -- the
    # 80-character limit still applies to the words a reader will see beside the
    # image, it just is not enforced against an empty <title> artist.
    title_chars = len(str(getattr(f, "_dk_title", "") or "").replace("\n", " "))
    caveat_chars = len(str(getattr(f, "_dk_caveat", "") or "").replace("\n", " "))
    return {"fig_w_in": round(float(w_in), 2), "fig_h_in": round(float(h_in), 2),
            "min_pt": min_pt, "min_pt_text": min_txt, "max_ticks": max_ticks,
            "sci_ticks": sci, "title_chars": title_chars,
            "caveat_chars": caveat_chars, "cat_rows": cat_rows,
            "legend_entries": n_leg,
            "callout": bool(getattr(f, "_dk_callout", False))}


def save_simple(f, name, title, tables, script, n, date_range,
                level="global", scope="", sql="", svg=False, note="",
                n_unit="videos", derived_from="", claim="", metric=""):
    """Save a phone-legible figure in both variants, with its provenance.

    The image carries the chart and nothing else: axis labels, tick labels, a
    legend when there are two or more series, and the data. **Headline, caveat
    line and provenance footer are not drawn.** They are written twice over --
    into the PNG's own tEXt chunks (Title / Description / Source / Comment) so a
    copied-out file still says what it is, and into
    figures/simple/manifest.csv so a page embedding the image can render them as
    real text at whatever size the reader's device wants.

    Two files come out of one draw:
      mit-hinweisen/<name>.png   callouts and labelled reference lines shown
      ohne-hinweise/<name>.png   the identical chart with every indicator hidden

    They are the same figure rendered twice rather than drawn twice, so the two
    cannot drift apart in axis limits, binning or colour.

    Deliberately a separate tree and a separate manifest: 99_verify.py requires
    every PNG directly in figures/ to appear in the top-level manifest.csv, and
    this set is a re-rendering of figures already recorded there rather than new
    evidence. `derived_from` names the original figure, `claim` the one sentence
    the chart is making.

    `metric` names the quantity the chart is about, as the id used in
    data-snapshot/metric_census.csv. It is how scripts/96_check_simple.py proves
    that every metric the census says is charted actually has a figure. It
    defaults to "" so the channel-report and headline call sites are unaffected.
    """
    if isinstance(tables, str):
        tables = [tables]
    foot = _simple_footer(tables, n, n_unit)
    headline = getattr(f, "_dk_title", "") or ""
    caveat = getattr(f, "_dk_caveat", "") or ""
    hints = list(getattr(f, "_dk_hints", []))

    # No footer strip to reserve any more; supxlabel still keeps a hard-coded
    # y=0.008 in figure coordinates, so a small-multiples figure needs a little
    # room under it or the label sits on the figure edge.
    eng = f.get_layout_engine()
    h = f.get_size_inches()[1]
    sx = getattr(f, "_supxlabel", None)
    strip = 0.04
    if sx is not None and sx.get_text().strip():
        sx.set_y(0.05 / h)
        strip = 0.34
    if eng is not None and hasattr(eng, "set"):
        eng.set(rect=(0.004, strip / h, 0.992, 1 - (strip + 0.04) / h))

    meta = {"Title": headline or title, "Description": caveat or claim or title,
            "Source": foot, "Comment": note, "Software": script}
    meta = {k: v for k, v in meta.items() if v}

    audit, out_first = None, None
    for variant, show in VARIANTS.items():
        for a in hints:
            a.set_visible(show)
        d = SIMPLE_DIR / variant
        d.mkdir(parents=True, exist_ok=True)
        out = d / (name + ".png")
        f.savefig(out, metadata=meta)
        if audit is None:                    # measured on the superset rendering
            audit = _simple_audit(f)
            out_first = out
        if svg:
            f.savefig(d / (name + ".svg"), metadata=meta)
        raw = out.read_bytes()
        px_w, px_h = _png_size(raw)
        row = {"figure": f"{variant}/{out.name}", "variant": variant,
               "metric": metric,
               "headline": headline, "caveat": caveat, "footer": foot,
               "title": title, "level": level, "scope": scope,
               "source_tables": " ".join(tables), "script": script, "sql": sql,
               "n": str(n), "date_range": date_range, "export_ts": EXPORT_TS,
               "sha256": hashlib.sha256(raw).hexdigest()[:16],
               "derived_from": derived_from, "claim": claim, "note": note,
               "px_w": px_w, "px_h": px_h, **audit}
        row["callout"] = bool(audit["callout"]) and show
        with _LOCK:
            new = not SIMPLE_MANIFEST.exists()
            with SIMPLE_MANIFEST.open("a", encoding="utf-8", newline="") as fh:
                wr = csv.DictWriter(fh, fieldnames=_SIMPLE_COLS)
                if new:
                    wr.writeheader()
                wr.writerow(row)
    plt.close(f)
    return out_first


def _png_size(raw: bytes):
    """Pixel dimensions from a PNG IHDR, without decoding the image."""
    if raw[:8] != b"\x89PNG\r\n\x1a\n":
        return 0, 0
    return (int.from_bytes(raw[16:20], "big"), int.from_bytes(raw[20:24], "big"))
