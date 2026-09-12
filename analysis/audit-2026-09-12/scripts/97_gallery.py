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


def index(man: pd.DataFrame, made):
    L = ["# Figure gallery and index", "",
         f"{len(man)} figures, snapshot `data/csv-{dk.SNAPSHOT_DATE}` "
         f"(DB clock `{dk.EXPORT_TS}`). Full provenance for every figure — source "
         f"tables, producing script, SQL, N, date range — is in `../manifest.csv`; "
         f"this page is the skimmable view.", "",
         "## Contact sheets", ""]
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
    index(man, made)


if __name__ == "__main__":
    main()
