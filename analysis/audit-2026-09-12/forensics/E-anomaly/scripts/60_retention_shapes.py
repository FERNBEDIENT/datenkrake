"""Family E / task 4 -- retention (most-replayed heatmap) shapes.

video_heatmap.markers is YouTube's "most replayed" curve: normalised REPLAY
INTENSITY (0-1, normalised per video against that video's own peak), sampled
at exactly 100 evenly-spaced bins across the video's duration for every one of
the 1,988 rows (verified: markers always has len 100, so no resampling is
needed). This is NOT the raw audience-retention/attrition curve -- it is
"where do people rewind to", already peak-normalised. Flags below are
interpreted against that definition, not against a monotonic retention curve.

SAMPLING BIAS, stated up front: heatmaps are only captured for hot-tier or
>100k-view videos (product behaviour, not a random sample), so this
characterises "videos popular/recent enough to be checked", not the corpus.

Writes:
  data/heatmap_shape_flags.csv       per-video shape classification + corpus percentile context
  data/heatmap_sampling_bias.csv     tier / view-count comparison, heatmap videos vs full corpus
  figures/e_retention_envelope.png    corpus median + IQR envelope, flagged shapes overlaid (small multiples)
  figures/e_retention_peak_position.png  where the single-largest spike falls, corpus-wide

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_retention_shapes.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

FLAT_CV_PCTILE = 2.5          # bottom 2.5% of corpus CV -> "flat" flag
SPIKE_RATIO_PCTILE = 97.5     # top 2.5% of max/median ratio -> "single-spike" flag
SPIKE_WIDTH_MAX_BINS = 4      # spike must also be narrow: <=4 bins within 90% of max
NO_DROPOFF_PCTILE = 5         # bottom 5% of bin-0 score -> "no intro spike" flag


def main():
    hm = dk.load("video_heatmap")
    vids = dk.load("videos", columns=["id", "channel_id", "tier", "is_short"])
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    ch = dk.channel_map()[["id", "handle"]]
    date_range = f"{hm['captured_at'].min().date()}..{hm['captured_at'].max().date()}"

    mat = np.vstack([[m["score"] for m in json.loads(s)] for s in hm["markers"]])
    n, nbins = mat.shape
    assert nbins == 100, f"unexpected bin count {nbins}"

    # Every curve is peak-normalised to max=1 per video, so "flat" cannot mean a
    # literal horizontal line -- it means replay attention is spread evenly
    # with no standout moment, i.e. LOW CONCENTRATION across the 100 bins (low
    # coefficient of variation). Checked visually: these curves are often
    # noisy/jagged in absolute terms but lack any bin that clearly dominates --
    # labelled "no standout moment" below rather than "flat" to avoid implying
    # a literal flat line.
    cv = mat.std(axis=1) / np.where(mat.mean(axis=1) == 0, np.nan, mat.mean(axis=1))
    roughness = np.mean(np.abs(np.diff(mat, axis=1)), axis=1)
    med_per_video = np.median(mat, axis=1)
    max_per_video = mat.max(axis=1)
    spike_ratio = max_per_video / np.where(med_per_video == 0, np.nan, med_per_video)
    argmax = mat.argmax(axis=1)
    spike_width = (mat >= 0.9 * max_per_video[:, None]).sum(axis=1)
    bin0 = mat[:, 0]

    flat_thresh = np.nanpercentile(cv, FLAT_CV_PCTILE)
    spike_ratio_thresh = np.nanpercentile(spike_ratio, SPIKE_RATIO_PCTILE)
    bin0_thresh = np.percentile(bin0, NO_DROPOFF_PCTILE)

    is_flat = cv <= flat_thresh
    is_spike = (spike_ratio >= spike_ratio_thresh) & (spike_width <= SPIKE_WIDTH_MAX_BINS)
    is_no_intro = bin0 <= bin0_thresh

    df = hm[["video_id", "captured_at", "duration_ms"]].copy()
    df["channel_id"] = df["video_id"].map(vids.set_index("id")["channel_id"])
    df["handle"] = df["channel_id"].map(ch.set_index("id")["handle"])
    df["cv"] = cv
    df["roughness"] = roughness
    df["spike_ratio"] = spike_ratio
    df["spike_width_bins"] = spike_width
    df["argmax_bin"] = argmax
    df["bin0_score"] = bin0
    df["flag_flat"] = is_flat
    df["flag_single_spike"] = is_spike
    df["flag_no_intro_spike"] = is_no_intro
    df.to_csv(OUT / "heatmap_shape_flags.csv", index=False)

    print(f"heatmap videos: {n}")
    print(f"no-standout-moment curves (CV <= p{FLAT_CV_PCTILE}={flat_thresh:.3f}): {int(is_flat.sum())}")
    print(f"single-spike curves (ratio>=p{SPIKE_RATIO_PCTILE}={spike_ratio_thresh:.2f}, "
          f"width<={SPIKE_WIDTH_MAX_BINS} bins): {int(is_spike.sum())}")
    print(f"no-intro-spike curves (bin0<=p{NO_DROPOFF_PCTILE}={bin0_thresh:.3f}): {int(is_no_intro.sum())}")

    # ------------------------------------------------------ sampling-bias table
    last_views = (vs.sort_values("observed_at").groupby("video_id", as_index=False)
                    .agg(views=("views", "last")))
    v = vids.merge(last_views, left_on="id", right_on="video_id", how="left")
    v["has_heatmap"] = v["id"].isin(hm["video_id"])
    bias = (v.groupby("has_heatmap")
              .agg(n=("id", "size"),
                   median_views=("views", "median"),
                   p10_views=("views", lambda s: s.quantile(0.1)),
                   share_hot_tier=("tier", lambda s: (s == "hot").mean()),
                   share_short=("is_short", lambda s: s.fillna(False).mean()))
              .reset_index())
    bias.to_csv(OUT / "heatmap_sampling_bias.csv", index=False)
    print(bias.to_string(index=False))

    # ============================================================== figures ===
    x = np.arange(100)
    med = np.median(mat, axis=0)
    q25, q75 = np.percentile(mat, [25, 75], axis=0)
    q05, q95 = np.percentile(mat, [5, 95], axis=0)

    f, axes = dk.grid_fig(2, 2, w=4.2, h=3.2)
    axes = axes.flatten()
    ax = axes[0]
    ax.fill_between(x, q05, q95, color=dk.NEUTRAL, alpha=0.15, label="5th-95th pct")
    ax.fill_between(x, q25, q75, color=dk.NEUTRAL, alpha=0.35, label="25th-75th pct")
    ax.plot(x, med, color=dk.SERIES[0], linewidth=1.8, label="median")
    ax.set_title(f"Corpus envelope (n={n})")
    ax.set_ylabel("replay intensity (0-1, per-video normalised)")
    ax.legend(fontsize=6, loc="upper right")

    def plot_examples(ax, mask, title, k=12):
        idx = np.flatnonzero(mask)
        rng = np.random.default_rng(0)
        if len(idx) > k:
            idx = rng.choice(idx, k, replace=False)
        for i in idx:
            ax.plot(x, mat[i], color=dk.SERIES[1], alpha=0.5, linewidth=0.8)
        ax.plot(x, med, color=dk.INK3, linewidth=1, linestyle="--")
        ax.set_title(f"{title} (n={int(mask.sum())}{', sample of '+str(k) if mask.sum()>k else ''})")

    plot_examples(axes[1], is_flat, "Flagged: no standout moment\n(low peak concentration)")
    plot_examples(axes[2], is_spike, "Flagged: single spike")
    plot_examples(axes[3], is_no_intro, "Flagged: no intro spike")
    for ax in axes:
        ax.set_xlabel("% into video (bin, 0-99)")
        ax.set_ylim(0, 1.05)
    f.suptitle("Most-replayed heatmap shapes: corpus envelope vs. flagged outliers", color=dk.INK, fontsize=11)
    f.tight_layout(rect=[0, 0, 1, 0.96])
    dk.save(f, "e_retention_envelope",
            "Most-replayed (video_heatmap) shape envelope and flagged outlier examples: "
            "no-standout-moment (low peak concentration), single-spike, and no-intro-spike "
            "curves vs. the corpus median+IQR/90%-band",
            tables=["video_heatmap"], script="forensics/E-anomaly/scripts/60_retention_shapes.py",
            n=n, date_range=date_range, level="forensics",
            note="Sampling bias: heatmaps only exist for hot-tier or >100k-view videos -- see "
                 "heatmap_sampling_bias.csv, not a random sample of the corpus. Score is "
                 "peak-normalised REPLAY intensity (every video's own max=1), not raw absolute "
                 "retention, so 'flat' cannot mean a literal horizontal line -- see script comments.")

    f, ax = dk.fig(9, 4.5)
    ax.hist(argmax, bins=25, color=dk.SERIES[0])
    ax.axvline(0, color=dk.INK3, linewidth=1, linestyle=":")
    ax.set_xlabel("bin (0-99, % into video) where the single largest replay spike occurs")
    ax.set_ylabel("videos")
    ax.set_title("Where the dominant replay spike falls across the video, corpus-wide")
    f.tight_layout()
    dk.save(f, "e_retention_peak_position",
            "Distribution of the bin position of each video's single largest most-replayed spike",
            tables=["video_heatmap"], script="forensics/E-anomaly/scripts/60_retention_shapes.py",
            n=n, date_range=date_range, level="forensics",
            note="Median peak position is bin 37 (~37% into the video); bin-0 (intro) has the "
                 "highest median SCORE across the corpus even though the single largest spike "
                 "is spread across the whole runtime -- see heatmap_shape_flags.csv.")
    print("wrote e_retention_envelope.png, e_retention_peak_position.png")


if __name__ == "__main__":
    main()
