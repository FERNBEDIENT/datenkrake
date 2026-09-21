"""Contact-sheet galleries so the whole figure set can be skimmed.

One sheet per level (global / group / channel / forensics), each a grid of thumbnails
with the figure name under it, plus an index markdown listing every figure with its
manifest provenance.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/97_gallery.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/97_gallery.py"
COLS = 5
THUMB_W = 520


def sheets(man: pd.DataFrame):
    made = []
    for level, grp in man.groupby("level"):
        names = sorted(grp["figure"].unique())
        chunks = [names[i:i + COLS * 6] for i in range(0, len(names), COLS * 6)]
        for ci, chunk in enumerate(chunks):
            rows = (len(chunk) + COLS - 1) // COLS
            f, axes = plt.subplots(rows, COLS, figsize=(COLS * 3.3, rows * 2.5))
            axes = [axes] if rows * COLS == 1 else list(axes.ravel())
            for ax, fn in zip(axes, chunk):
                p = dk.FIGDIR / fn
                if not p.exists():
                    ax.set_axis_off()
                    continue
                im = Image.open(p)
                im.thumbnail((THUMB_W, THUMB_W))
                ax.imshow(im)
                ax.set_title(fn.replace(".png", ""), fontsize=5.2, color=dk.INK2,
                             loc="left")
                ax.set_axis_off()
            for ax in axes[len(chunk):]:
                ax.set_axis_off()
            suffix = "" if len(chunks) == 1 else f"_{ci + 1}"
            name = f"gallery_{level}{suffix}"
            f.suptitle(f"{level} figures — sheet {ci + 1} of {len(chunks)} "
                       f"({len(chunk)} of {len(names)})",
                       color=dk.INK, fontsize=11, x=0.01, ha="left")
            # Galleries are navigation, not evidence: they carry their own provenance
            # but are deliberately kept out of manifest.csv, which indexes the figures
            # that make claims.
            f.text(0.005, -0.004, f"contact sheet of figures/ | snapshot "
                                  f"{dk.SNAPSHOT_DATE} | {SCRIPT}",
                   color=dk.INK3, fontsize=6, ha="left", va="top", family="monospace")
            out = dk.FIGDIR / f"{name}.png"
            f.savefig(out, facecolor=dk.SURFACE, bbox_inches="tight", dpi=130)
            plt.close(f)
            made.append(out.name)
            print("  ", out.name, f"({len(chunk)} figures)")
    return made


SIMPLE_KEYS = ["archive", "duration", "viewtail_1", "viewtail_2", "growth",
               "velocity_1", "velocity_2", "cadence", "engagement_1",
               "engagement_2", "edits_1", "edits_2"]

# The coverage set (scripts/92-98). Its three levels are named by the figure
# prefix, so they are grouped by that rather than by template.
COVERAGE_PREFIXES = {"gx_": "abdeckung-gesamt", "cx_": "abdeckung-kanal",
                     "vx_": "abdeckung-video"}
PER_SHEET = COLS * 6
# The video level runs to ~1,800 figures, which is 60 contact sheets of near
# identical thumbnails. A sheet is navigation, not evidence (see `sheets` below),
# so the video level gets a stated SAMPLE: the first PER_SHEET figures in
# filename order, per chart kind. Everything is still listed in manifest.csv.
VIDEO_SAMPLE_KINDS = ["aufrufe", "likes", "wiedergabe", "werbung", "kommentare"]


def _sheet(names, title, out_name, footer_dir):
    """One contact sheet of thumbnails, with the figure name under each."""
    rows = (len(names) + COLS - 1) // COLS
    f, axes = plt.subplots(rows, COLS, figsize=(COLS * 3.3, rows * 2.3))
    axes = [axes] if rows * COLS == 1 else list(np.atleast_1d(axes).ravel())
    for ax, fn in zip(axes, names):
        im = Image.open(dk.SIMPLE_DIR / fn)
        im.thumbnail((THUMB_W, THUMB_W))
        ax.imshow(im)
        ax.set_title(fn.rsplit("/", 1)[-1].replace(".png", "")[:52], fontsize=5.2,
                     color=dk.INK2, loc="left")
        ax.set_axis_off()
    for ax in axes[len(names):]:
        ax.set_axis_off()
    f.suptitle(title, color=dk.INK, fontsize=11, x=0.01, ha="left")
    f.text(0.005, -0.004, f"contact sheet of {footer_dir} | snapshot "
                          f"{dk.SNAPSHOT_DATE} | {SCRIPT}",
           color=dk.INK3, fontsize=6, ha="left", va="top", family="monospace")
    out = dk.SIMPLE_DIR / f"{out_name}.png"
    f.savefig(out, facecolor=dk.SURFACE, bbox_inches="tight", dpi=110)
    plt.close(f)
    print("  ", out.name, f"({len(names)} figures)")
    return out.name


def coverage_sheets(man):
    """Contact sheets for the coverage set, chunked so a page stays skimmable."""
    made = []
    for prefix, label in COVERAGE_PREFIXES.items():
        names = sorted(n for n in man["figure"]
                       if n.rsplit("/", 1)[-1].startswith(prefix)
                       and (dk.SIMPLE_DIR / n).exists())
        if not names:
            continue
        if prefix == "vx_":
            for kind in VIDEO_SAMPLE_KINDS:
                sub = [n for n in names if n.endswith(f"_{kind}.png")][:PER_SHEET]
                if sub:
                    total = sum(1 for n in names if n.endswith(f"_{kind}.png"))
                    made.append(_sheet(
                        sub, f"figures/simple — {label} / {kind}: Stichprobe "
                             f"({len(sub)} von {total})",
                        f"gallery_{label}_{kind}", "figures/simple/"))
            continue
        chunks = [names[i:i + PER_SHEET] for i in range(0, len(names), PER_SHEET)]
        for ci, chunk in enumerate(chunks, 1):
            suffix = "" if len(chunks) == 1 else f"_{ci}"
            made.append(_sheet(
                chunk, f"figures/simple — {label} — Blatt {ci} von {len(chunks)} "
                       f"({len(chunk)} von {len(names)})",
                f"gallery_{label}{suffix}", "figures/simple/"))
    return made


def simple_sheets():
    """Contact sheets for figures/simple/, grouped by template rather than by
    level: 47 channels' version of the same chart on one page is what makes an
    outlier channel visible, and it is how someone checks the redesign held up
    across the whole corpus.
    """
    man_p = dk.SIMPLE_DIR / "manifest.csv"
    if not man_p.exists():
        return []
    man = pd.read_csv(man_p).drop_duplicates(subset=["figure"], keep="last")
    # Sheets are built from the hints variant only: it is the superset, and two
    # sheets per template would be 26 pages of near-identical thumbnails.
    man = man[man["variant"] == "mit-hinweisen"]

    def kind_of(fig):
        stem = fig.rsplit("/", 1)[-1].rsplit(".", 1)[0]
        return next((k for k in SIMPLE_KEYS if stem.endswith("_" + k)), "headline")

    # The coverage set has its own sheets (see `coverage_sheets`); without this
    # every gx_/cx_/vx_ figure falls into the "headline" bucket and that one page
    # becomes 3,000 thumbnails.
    is_cov = man["figure"].map(
        lambda n: n.rsplit("/", 1)[-1].startswith(tuple(COVERAGE_PREFIXES)))
    made = coverage_sheets(man[is_cov])
    man = man[~is_cov].assign(kind=man.loc[~is_cov, "figure"].map(kind_of))
    for kind in SIMPLE_KEYS + ["headline"]:
        names = sorted(man.loc[man["kind"] == kind, "figure"])
        names = [n for n in names if (dk.SIMPLE_DIR / n).exists()]
        if not names:
            continue
        rows = (len(names) + COLS - 1) // COLS
        f, axes = plt.subplots(rows, COLS, figsize=(COLS * 3.3, rows * 2.3))
        axes = [axes] if rows * COLS == 1 else list(np.atleast_1d(axes).ravel())
        for ax, fn in zip(axes, names):
            im = Image.open(dk.SIMPLE_DIR / fn)
            im.thumbnail((THUMB_W, THUMB_W))
            ax.imshow(im)
            ax.set_title(fn.rsplit("/", 1)[-1].replace(".png", ""), fontsize=5.2,
                         color=dk.INK2, loc="left")
            ax.set_axis_off()
        for ax in axes[len(names):]:
            ax.set_axis_off()
        f.suptitle(f"figures/simple — {kind} ({len(names)} figures)",
                   color=dk.INK, fontsize=11, x=0.01, ha="left")
        f.text(0.005, -0.004, f"contact sheet of figures/simple/ | snapshot "
                              f"{dk.SNAPSHOT_DATE} | {SCRIPT}",
               color=dk.INK3, fontsize=6, ha="left", va="top", family="monospace")
        out = dk.SIMPLE_DIR / f"gallery_simple_{kind}.png"
        f.savefig(out, facecolor=dk.SURFACE, bbox_inches="tight", dpi=110)
        plt.close(f)
        made.append(out.name)
        print("  ", out.name, f"({len(names)} figures)")
    return made


def coverage_index():
    """A skimmable index of the coverage set, from the census and the manifest."""
    import cx_metrics as cx
    man_p = dk.SIMPLE_DIR / "manifest.csv"
    if not (cx.CENSUS.exists() and man_p.exists()):
        return
    cen = pd.read_csv(cx.CENSUS)
    man = pd.read_csv(man_p).drop_duplicates(subset=["figure"], keep="last")
    man = man[(man["variant"] == "mit-hinweisen")
              & (man["metric"].fillna("").astype(str) != "")]
    if man.empty:
        return
    per = man.groupby(["metric", "level"]).size().unstack(fill_value=0)
    L = ["# Abdeckungs-Index — jede Messgröße und ihre Bilder", "",
         f"Stand {dk.SNAPSHOT_DATE}. {len(cen)} Messgrößen in der Erhebung "
         f"([metric_census.csv](../../data-snapshot/metric_census.csv)), "
         f"{len(man)} Bilder je Variante. Warum eine Messgröße kein Bild hat, "
         f"steht in der Spalte `reason` der Erhebung und in "
         f"[COVERAGE.md](COVERAGE.md).", "",
         "| Messgröße | Tabelle | Form | Gesamt | Kanal | Video |",
         "|---|---|---|---:|---:|---:|"]
    for r in cen[cen["status"] == "charted"].sort_values("id").itertuples(
            index=False):
        row = per.loc[r.id] if r.id in per.index else None
        g = int(row.get("global", 0)) if row is not None else 0
        c = int(row.get("channel", 0)) if row is not None else 0
        v = int(row.get("video", 0)) if row is not None else 0
        L.append(f"| `{r.id}` | `{r.table}` | {r.chart_form} | {g} | {c} | {v} |")
    (dk.SIMPLE_DIR / "COVERAGE_INDEX.md").write_text("\n".join(L) + "\n",
                                                     encoding="utf-8")
    print(f"wrote figures/simple/COVERAGE_INDEX.md "
          f"({int((cen['status'] == 'charted').sum())} charted metrics)")


def index(man: pd.DataFrame, made):
    n_simple = n_simple_files = 0
    simple_man = dk.SIMPLE_DIR / "manifest.csv"
    if simple_man.exists():
        sm = pd.read_csv(simple_man).drop_duplicates(subset=["figure"])
        n_simple_files = len(sm)
        n_simple = int((sm["variant"] == "mit-hinweisen").sum())
    L = ["# Figure gallery and index", "",
         f"{len(man)} figures, snapshot `data/csv-{dk.SNAPSHOT_DATE}` "
         f"(DB clock `{dk.EXPORT_TS}`). Full provenance for every figure — source "
         f"tables, producing script, SQL, N, date range — is in `../manifest.csv`; "
         f"this page is the skimmable view.", ""]
    if n_simple:
        L += [f"`simple/` holds a second rendering of the same analysis: "
              f"{n_simple} German, phone-legible figures for a reader with no "
              f"statistics training, each in two variants "
              f"(`mit-hinweisen/` and `ohne-hinweise/`, {n_simple_files} files). "
              f"**Those images carry no title, no caveat line and no provenance "
              f"footer — that text is metadata instead.** It is written into each "
              f"PNG's own tEXt chunks (Title / Description / Source / Comment) and "
              f"into [simple/manifest.csv](simple/manifest.csv), which also carries "
              f"the full provenance: source tables, producing script, N, date "
              f"range, export timestamp, sha256, and the original figure each one "
              f"was derived from. What changed in each is in "
              f"[simple/README.md](simple/README.md).", ""]
    L += ["## Contact sheets", ""]
    for m in made:
        L.append(f"- [{m}]({m})")
    L.append("")
    L.append("## All figures by level")
    for level, grp in man.groupby("level"):
        L.append("")
        L.append(f"### {level} — {len(grp)} figures")
        L.append("")
        L.append("| figure | title | scope | source tables | N |")
        L.append("|---|---|---|---|---:|")
        for _, r in grp.sort_values("figure").iterrows():
            L.append(f"| [`{r['figure']}`]({r['figure']}) | {r['title']} | "
                     f"{r['scope'] or '—'} | `{r['source_tables']}` | {r['n']} |")
    (dk.FIGDIR / "README.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"wrote figures/README.md ({len(man)} figures indexed)")


# Figures whose logic is additionally written out as documented SQL under sql/.
# The audit computes everything in pandas against the snapshot, so the SQL is a
# readable statement of the same logic rather than the thing that produced the
# figure -- but the manifest should still point at it where one exists.
SQL_FOR_SCRIPT = {
    "scripts/00_recon.py": "sql/02_coverage_gaps.sql",
    "scripts/02_global_overview.py": "sql/01_recon_freshness.sql",
    "scripts/03_zero_views_bug.py": "sql/02_monotonicity.sql",
    "scripts/ch_common.py": "sql/02_monotonicity.sql",
}
SQL_FOR_PREFIX = {
    "b_": "sql/02_monotonicity.sql",
    "g_": "sql/02_coverage_gaps.sql",
    "g4_network": "sql/02_shared_audience.sql",
    "e_network": "sql/02_shared_audience.sql",
    "ch_": "sql/02_monotonicity.sql",
}


def normalize(man: pd.DataFrame) -> pd.DataFrame:
    """Fix two metadata inconsistencies agents introduced, and document them.

    1. `level="channel"` is reserved for a figure that belongs to ONE channel's
       report, identified by `scope`. Several families used it for corpus-wide
       figures that happen to be *broken down by* channel (per-channel forest
       plots, small-multiple grids, clustermaps). Those are global figures and are
       reclassified, so that the level counts mean what the layout says they mean.
    2. The `sql` column was left empty by every family, because the analysis runs
       in pandas. Where sql/ documents the equivalent query, point at it.
    """
    mis = (man["level"] == "channel") & (~man["figure"].str.startswith("ch_"))
    if mis.any():
        print(f"  reclassified {int(mis.sum())} corpus-wide-but-per-channel figures "
              f"from level=channel to level=global")
        man.loc[mis, "level"] = "global"

    def pick_sql(row):
        if isinstance(row["sql"], str) and row["sql"].strip():
            return row["sql"]
        s = str(row["script"]).replace("\\", "/")
        for k, v in SQL_FOR_SCRIPT.items():
            if s.endswith(k):
                return v
        for k, v in SQL_FOR_PREFIX.items():
            if row["figure"].startswith(k):
                return v
        return ""

    man["sql"] = man.apply(pick_sql, axis=1)
    print(f"  sql column populated for {int((man['sql'] != '').sum())} of {len(man)} "
          f"figures (empty where no documented SQL equivalent exists)")
    return man


def main():
    man = pd.read_csv(dk.MANIFEST)
    # Agents re-run their scripts, so the same figure can appear more than once.
    # The last row wins, matching the PNG actually on disk.
    before = len(man)
    man = man.drop_duplicates(subset=["figure"], keep="last").reset_index(drop=True)
    man = man[man["figure"].apply(lambda f: (dk.FIGDIR / f).exists())]
    man = normalize(man)
    man = man.sort_values(["level", "figure"])
    man.to_csv(dk.MANIFEST, index=False)
    print(f"manifest: {before} rows -> {len(man)} unique existing figures")
    made = sheets(man)
    simple_sheets()          # written into figures/simple/, indexed by its own README
    coverage_index()
    index(man, made)


if __name__ == "__main__":
    main()
