"""F2 task 7 -- video_storyboard as an independent cross-check of videos.duration_s.

video_storyboard.total_frames x interval_ms should equal (approximately) the video's
duration in ms: the storyboard tiles the whole video at a fixed sampling interval.
sheet_count=0 rows are the documented sentinel ("checked, watch page had none") and are
excluded -- their total_frames/interval_ms/frame_width are meaningless zeros, not a
video with a 0-frame storyboard.

Reported as a Bland-Altman agreement plot (implied duration vs. videos.duration_s).
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk
import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parents[1]
DATA = HERE / "data"


def main():
    sb = dk.load("video_storyboard")
    vids = dk.load("videos", columns=["id", "duration_s", "is_short", "was_livestream"])
    m = sb.merge(vids, left_on="video_id", right_on="id", how="left")

    n_sentinel = int((m.sheet_count == 0).sum())
    print(f"video_storyboard rows: {len(m)}; sentinel (sheet_count=0, 'checked, none available'): {n_sentinel}")
    m = m[m.sheet_count > 0].copy()
    n_no_duration = int(m["duration_s"].isna().sum())
    print(f"usable storyboard rows: {len(m)}; of these missing videos.duration_s: {n_no_duration}")

    m["implied_s"] = m["total_frames"] * m["interval_ms"] / 1000.0
    have_both = m.dropna(subset=["duration_s"]).copy()
    have_both["diff_s"] = have_both["implied_s"] - have_both["duration_s"]
    have_both["diff_intervals"] = have_both["diff_s"] / (have_both["interval_ms"] / 1000.0)
    have_both["mean_s"] = (have_both["implied_s"] + have_both["duration_s"]) / 2
    have_both["pct_err"] = have_both["diff_s"] / have_both["duration_s"] * 100

    n = len(have_both)
    bias = have_both["diff_s"].mean()
    sd = have_both["diff_s"].std()
    loa_lo, loa_hi = bias - 1.96 * sd, bias + 1.96 * sd
    within2pct = (have_both["pct_err"].abs() <= 2).mean()
    print(f"n={n} videos with both a usable storyboard and a known duration_s")
    print(f"Bland-Altman: mean bias={bias:.2f}s, sd={sd:.2f}s, 95% limits of agreement [{loa_lo:.2f}, {loa_hi:.2f}]s")
    print(f"within +-2% relative error: {within2pct:.1%}")
    print("bias in units of the storyboard's own sampling interval (diff_intervals):")
    print(have_both["diff_intervals"].describe())
    vc = have_both["diff_intervals"].round(1).value_counts().sort_index()
    print(vc.head(10).to_string())

    outliers = have_both[have_both["diff_intervals"].abs() > 10]
    print(f"gross outliers (>10 intervals off): {len(outliers)}")
    if len(outliers):
        print(outliers[["video_id", "duration_s", "implied_s", "interval_ms", "total_frames",
                         "is_short", "was_livestream"]].to_string(index=False))

    # THE caveat that matters: does this actually help fill the NULL 32.5%?
    print(f"storyboard rows whose video's duration_s is itself NULL: {n_no_duration} "
          f"of {len(m)} usable storyboard rows "
          f"({n_no_duration / len(m):.1%}) -- storyboards are fetched only for hot/popular "
          f"videos, which are the same population that already has duration_s populated by "
          f"other means, so this method is validated but cannot in practice backfill the "
          f"32.5% NULL population (that gap sits in the cold/never-hot tier storyboards don't reach).")

    have_both.to_csv(DATA / "storyboard_duration_crosscheck.csv", index=False)

    # Bland-Altman figure
    f, ax = dk.fig(8, 5)
    ax.scatter(have_both["mean_s"] / 60, have_both["diff_s"], s=10, alpha=0.4,
               color=dk.SERIES[0], edgecolors="none")
    ax.axhline(bias, color=dk.SERIES[1], lw=1.6, label=f"mean bias = {bias:.1f}s")
    ax.axhline(loa_lo, color=dk.WARN, lw=1.2, ls="--", label="95% limits of agreement")
    ax.axhline(loa_hi, color=dk.WARN, lw=1.2, ls="--")
    n_outliers_offscale = int((have_both["diff_s"].abs() > 300).sum())
    ax.set_ylim(-300, 300)
    if n_outliers_offscale:
        ax.annotate(f"{n_outliers_offscale} outlier off-scale (see findings.md)",
                    xy=(0.98, 0.03), xycoords="axes fraction", ha="right", fontsize=7.5,
                    color=dk.WARN)
    ax.set_xlabel("mean of (storyboard-implied, recorded) duration [minutes]")
    ax.set_ylabel("storyboard-implied minus videos.duration_s [seconds]")
    ax.set_title("Bland-Altman: storyboard-implied duration vs. videos.duration_s")
    ax.legend(fontsize=8)
    dk.save(f, "f2_storyboard_duration_bland_altman",
            "Storyboard-implied duration (total_frames x interval_ms) agrees with videos.duration_s "
            "to within a small, systematic quantization bias",
            tables=["video_storyboard", "videos"], script="global/F2-media/scripts/80_05_storyboard.py",
            n=n, date_range="2026-05-25..2026-09-12", level="global", scope="")

    print("saved f2_storyboard_duration_bland_altman.png")


if __name__ == "__main__":
    main()
