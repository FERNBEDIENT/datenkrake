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
