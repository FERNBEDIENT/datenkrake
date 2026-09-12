"""Sunburst of the corpus's hierarchical composition: size group -> channel -> format.

The one figure form in the brief's §8 list that nothing else in the audit covers. It
earns its place here rather than being drawn for completeness: the corpus has a genuine
two-level hierarchy (which size bracket a channel sits in, then how that channel splits
its output between long-form, Shorts and livestream archives), and the existing
composition figures each show only part of it -- `gl_treemap_videos` is one level,
`gl_marimekko_format` is two levels but linear and capped at 24 channels, and
`gl_waffle_composition` is corpus-wide with no per-channel structure. A radial hierarchy
shows both levels for all 47 channels at once, with angle proportional to video count.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/04_composition_sunburst.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.patches import Wedge

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SCRIPT = "scripts/04_composition_sunburst.py"
WINDOW = "2026-05-25..2026-09-12"

SIZE_ORDER = ["size_over100k", "size_30k_100k", "size_10k_30k", "size_3k_10k",
              "size_under3k"]
SIZE_LABEL = {"size_over100k": ">100k subs", "size_30k_100k": "30-100k",
              "size_10k_30k": "10-30k", "size_3k_10k": "3-10k",
              "size_under3k": "<3k"}
FMT = [("long", "long-form upload"), ("shorts", "Short"),
       ("streams", "livestream archive")]


def main():
    feats = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    f = feats.copy()
    f["streams"] = f["livestreams"]
    f["long"] = (f["videos"] - f["shorts"] - f["streams"]).clip(lower=0)
    f["total"] = f[["long", "shorts", "streams"]].sum(axis=1)
    f = f[f["total"] > 0]
    grand = float(f["total"].sum())

    fig, ax = dk.fig(9.2, 9.2)
    r0, r1, r2 = 0.30, 0.62, 0.98      # hub / size ring / channel ring / format ring
    ring2 = 1.30

    theta = 0.0
    # Sequential ramp on an ordered quantity (size bracket), not 47 categorical hues.
    cmap = dk.matplotlib.colormaps[dk.SEQ]
    for si, sg in enumerate(SIZE_ORDER):
        grp = f[f["grp_size"] == sg].sort_values("total", ascending=False)
        if not len(grp):
            continue
        span = 360.0 * float(grp["total"].sum()) / grand
        shade = cmap(0.30 + 0.62 * (si / max(len(SIZE_ORDER) - 1, 1)))
        ax.add_patch(Wedge((0, 0), r1, theta, theta + span, width=r1 - r0,
                           facecolor=shade, edgecolor=dk.SURFACE, lw=1.4))
        # Size-ring label, placed along the arc when there is room for it.
        mid = np.radians(theta + span / 2)
        if span > 16:
            ax.text(0.46 * np.cos(mid), 0.46 * np.sin(mid),
                    f"{SIZE_LABEL[sg]}\n{int(grp['total'].sum()):,}",
                    ha="center", va="center", fontsize=7.4,
                    color="#0b0b0b" if si >= 3 else dk.INK)

        # Channel ring, then the format ring inside each channel's angular slice.
        ct = theta
        for _, row in grp.iterrows():
            cspan = 360.0 * float(row["total"]) / grand
            ax.add_patch(Wedge((0, 0), r2, ct, ct + cspan, width=r2 - r1,
                               facecolor=shade, alpha=0.55,
                               edgecolor=dk.SURFACE, lw=0.9))
            ft = ct
            for (key, _), colour in zip(FMT, dk.SERIES[:3]):
                fspan = cspan * float(row[key]) / float(row["total"])
                if fspan <= 0:
                    ft += fspan
                    continue
                ax.add_patch(Wedge((0, 0), ring2, ft, ft + fspan,
                                   width=ring2 - r2, facecolor=colour,
                                   edgecolor=dk.SURFACE, lw=0.5))
                ft += fspan
            # Channel handles only where the slice is wide enough to read.
            if cspan > 3.4:
                cm = np.radians(ct + cspan / 2)
                rot = (ct + cspan / 2) % 360
                flip = 90 < rot < 270
                ax.text((ring2 + 0.04) * np.cos(cm), (ring2 + 0.04) * np.sin(cm),
                        row["handle"], fontsize=5.9, color=dk.INK2,
                        rotation=rot + 180 if flip else rot,
                        rotation_mode="anchor",
                        ha="right" if flip else "left", va="center")
            ct += cspan
        theta += span

    from matplotlib.patches import Patch
    # Legend below the disc, not in the hub: at loc="center" it sat on top of the
    # total-count label.
    ax.legend(handles=[Patch(facecolor=c, label=lab)
                       for (_, lab), c in zip(FMT, dk.SERIES[:3])],
              loc="upper center", bbox_to_anchor=(0.5, 0.045), ncols=3, fontsize=8.5,
              frameon=False)
    ax.text(0, 0, f"{int(grand):,}\nvideos", ha="center", va="center",
            color=dk.INK2, fontsize=9)
    lim = ring2 + 0.30
    ax.set_xlim(-lim, lim)
    ax.set_ylim(-lim, lim)
    ax.set_aspect("equal")
    ax.set_axis_off()
    ax.set_title("Corpus composition as a hierarchy: subscriber bracket -> channel -> "
                 "format\n(angle is proportional to tracked video count; "
                 "inner ring shaded by bracket)",
                 fontsize=10.5, loc="left")
    dk.save(fig, "gl_sunburst_composition",
            title="Sunburst: corpus composition by subscriber bracket, channel and format",
            tables=["videos", "channels", "channel_stats"], script=SCRIPT,
            n=int(grand), date_range=WINDOW, level="global", svg=True,
            note="'long-form upload' is videos minus is_short minus was_livestream, "
                 "clipped at 0; channel handles shown only where the slice is wide "
                 "enough to label")
    print(f"wrote sunburst over {int(grand):,} videos, {len(f)} channels")


if __name__ == "__main__":
    main()
