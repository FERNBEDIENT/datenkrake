"""Family B / item 3: channel_stats subscriber reversals, rounding-step
quantization, and subscribers vs tracked-video view sum.

Subscriber counts are displayed to ~3 significant figures, so a one-step
"reversal" is an expected artifact of quantization noise near a rounding
boundary, not a real subscriber loss. This script:

  1. Quantifies the rounding-step size empirically, by subscriber-count
     bracket (the size of the smallest nonzero jump YouTube's counter ever
     shows at that magnitude).
  2. Reports reversals *larger than one rounding step* as the interesting set
     (small-N, listed individually).
  3. Bland-Altman plots of successive-sample (mean, difference) pairs, which
     makes the quantization ladder visible directly.
  4. Subscribers vs the sum of *tracked-video* views over time (channel_stats
     .total_views is 100% NULL, so this is a different, smaller quantity than
     the channel's real total view count -- stated explicitly, not implied).

Writes:
  tables/subscriber_rounding_steps.csv
  tables/subscriber_reversals_all.csv
  tables/subscriber_reversals_gt1step.csv
  figures/b_subscriber_blandaltman.png
  figures/b_subscriber_rounding_steps.png
  figures/b_subs_vs_trackedviews_index.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_subscribers.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "forensics" / "B-monotonicity"
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)
SCRIPT = "scripts/20_subscribers.py"
DATE_RANGE = "2026-05-25..2026-09-12"

BUCKET_EDGES = [0, 1_000, 10_000, 30_000, 100_000, 500_000]
BUCKET_LABELS = ["<1k", "1k-10k", "10k-30k", "30k-100k", "100k-500k"]


def build_pairs():
    """channel_stats consecutive-sample diffs. NaT observed_at rows are
    dropped BEFORE sorting -- otherwise pandas sorts them to one end and the
    shift() pairs a real reading with a temporally unrelated one, which
    manufactures spurious "reversals" (verified against this bug directly:
    every top-multiplier reversal traced back to a NaT-adjacent pair before
    this filter was added).
    """
    cs = dk.load("channel_stats")
    cs = cs.dropna(subset=["observed_at", "subscribers"]).sort_values(
        ["channel_id", "observed_at"])
    g = cs.groupby("channel_id")
    cs["prev"] = g["subscribers"].shift(1)
    cs["prev_t"] = g["observed_at"].shift(1)
    p = cs.dropna(subset=["prev"]).copy()
    p["d"] = p["subscribers"] - p["prev"]
    p["mean_val"] = (p["subscribers"] + p["prev"]) / 2.0
    p["mag_bucket"] = pd.cut(p["prev"], BUCKET_EDGES, labels=BUCKET_LABELS)
    return p


def rounding_steps(p, ch):
    nz = p[p["d"] != 0].copy()
    step_by_bucket = (nz.groupby("mag_bucket", observed=True)["d"]
                        .apply(lambda s: float(s.abs().median())))
    mode_by_bucket = (nz.groupby("mag_bucket", observed=True)["d"]
                        .apply(lambda s: float(s.abs().mode().iloc[0])
                               if len(s.abs().mode()) else np.nan))
    tbl = pd.DataFrame({"median_abs_step": step_by_bucket, "mode_abs_step": mode_by_bucket})
    tbl["n_nonzero_changes"] = nz.groupby("mag_bucket", observed=True).size()
    tbl.to_csv(TAB / "subscriber_rounding_steps.csv")
    print("rounding step by subscriber-count bracket (median / mode absolute jump):")
    print(tbl.to_string())

    step_map = dict(zip(tbl.index.astype(str), tbl["mode_abs_step"]))
    nz["step"] = nz["mag_bucket"].astype(str).map(step_map)
    rev = nz[nz["d"] < 0].copy()
    rev["mult_of_step"] = rev["d"].abs() / rev["step"]
    rev = rev.merge(ch, left_on="channel_id", right_on="id", how="left")
    keep = ["handle", "channel_id", "prev_t", "observed_at", "prev", "subscribers",
            "d", "mag_bucket", "step", "mult_of_step"]
    rev[keep].sort_values("mult_of_step", ascending=False).to_csv(
        TAB / "subscriber_reversals_all.csv", index=False)

    big = rev[rev["mult_of_step"] > 1.0].sort_values("mult_of_step", ascending=False)
    big[keep].to_csv(TAB / "subscriber_reversals_gt1step.csv", index=False)

    print(f"\ntotal nonzero subscriber-count changes: {len(nz):,}")
    print(f"reversals (any decrease): {len(rev):,} ({len(rev)/len(nz):.1%} of nonzero changes)")
    print(f"reversals > 1 rounding step (the interesting set): {len(big)} "
          f"({len(big)/len(rev):.1%} of reversals, {len(big)/len(nz):.2%} of all changes)")
    return nz, rev, big, tbl


def fig_blandaltman(p):
    nz = p[p["d"] != 0].dropna(subset=["mag_bucket"])
    buckets = [b for b in BUCKET_LABELS if (nz["mag_bucket"] == b).sum() >= 5]
    f, axes = dk.grid_fig(1, len(buckets), w=3.0, h=3.2, sharey=False)
    axes = np.atleast_1d(axes)
    for ax, b in zip(axes, buckets):
        sub = nz[nz["mag_bucket"] == b]
        ax.scatter(sub["mean_val"], sub["d"], s=14, alpha=0.55, color=dk.SERIES[0],
                   linewidths=0)
        ax.axhline(0, color=dk.GRID, linewidth=0.8)
        md = sub["d"].mean()
        ax.axhline(md, color=dk.WARN, linewidth=0.8, linestyle="--")
        ax.set_title(f"{b}  (n={len(sub)})", fontsize=8)
        ax.set_xlabel("mean of the pair\n(subscribers)", fontsize=7)
        ax.tick_params(labelsize=6)
    axes[0].set_ylabel("difference (current - previous, subscribers)")
    f.suptitle("Bland-Altman: successive subscriber-count samples, by magnitude bracket — "
                "banding = the rounding-step ladder", color=dk.INK, fontsize=10,
                x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.93))
    dk.save(f, "b_subscriber_blandaltman", svg=True,
            title="Bland-Altman plot of successive channel_stats.subscribers samples",
            tables=["channel_stats"], script=SCRIPT, n=len(nz), date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity",
            note="Only samples where the displayed count actually changed are shown; "
                 "identical-reading pairs (the vast majority) sit at diff=0 and are "
                 "omitted for readability. Horizontal bands are the discrete rounding "
                 "steps YouTube's UI uses at that subscriber count.")


def fig_rounding_steps(tbl):
    f, ax = dk.fig(w=7, h=4.5)
    x = range(len(tbl))
    ax.bar(x, tbl["mode_abs_step"], color=dk.SERIES[0], width=0.55)
    for i, (n, v) in enumerate(zip(tbl["n_nonzero_changes"], tbl["mode_abs_step"])):
        ax.text(i, v * 1.05, f"step={v:.0f}\nn={n}", ha="center", fontsize=7, color=dk.INK2)
    ax.set_yscale("log")
    ax.set_xticks(list(x))
    ax.set_xticklabels(tbl.index.astype(str))
    ax.set_xlabel("subscriber-count bracket (previous reading)")
    ax.set_ylabel("modal absolute jump size (subscribers, log)")
    ax.set_title("Subscriber-count rounding granularity scales with magnitude "
                 "(~3 significant figures)")
    f.tight_layout()
    dk.save(f, "b_subscriber_rounding_steps",
            title="Modal subscriber rounding step by magnitude bracket",
            tables=["channel_stats"], script=SCRIPT,
            n=int(tbl["n_nonzero_changes"].sum()), date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity")


def fig_subs_vs_views(ch):
    """Subscribers vs sum of TRACKED-video views, indexed to 100 at first
    common day. channel_stats.total_views is 100% NULL -- this is therefore
    NOT a subscriber-vs-real-total-views divergence test, only a comparison
    against the views of the videos this audit happens to track.
    """
    cs = dk.load("channel_stats", columns=["channel_id", "observed_at", "subscribers"])
    cs = cs.dropna(subset=["observed_at", "subscribers"])
    cs["day"] = cs["observed_at"].dt.floor("D")
    subs_daily = (cs.sort_values("observed_at")
                    .groupby(["channel_id", "day"])["subscribers"].last())

    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    vs = vs.dropna(subset=["observed_at"])
    vs["day"] = vs["observed_at"].dt.floor("D")
    vsd = vs.merge(vids, left_on="video_id", right_on="id", how="left")

    day_min = min(cs["day"].min(), vs["day"].min())
    day_max = max(cs["day"].max(), vs["day"].max())
    all_days = pd.date_range(day_min, day_max, freq="D", tz="UTC")

    # pick the 8 channels with the longest tracked history (most stable series)
    tenure = ch.copy()
    counts = dk.load("videos", columns=["channel_id"])["channel_id"].value_counts()
    tenure["n_videos"] = tenure["id"].map(counts).fillna(0)
    top_ch = tenure.nlargest(8, "n_videos")["id"].tolist()

    f, axes = dk.grid_fig(2, 4, w=3.1, h=2.5, sharex=True)
    axes = axes.ravel()
    handles = ch.set_index("id")["handle"].to_dict()
    for ax, cid in zip(axes, top_ch):
        s_sub = subs_daily.xs(cid, level="channel_id", drop_level=True).reindex(all_days).ffill()
        g = vsd[vsd["channel_id"] == cid]
        vpivot = (g.sort_values("observed_at").groupby(["video_id", "day"])["views"]
                    .last().unstack("video_id").reindex(all_days).ffill())
        s_views = vpivot.sum(axis=1, min_count=1)

        both = pd.concat([s_sub, s_views], axis=1, keys=["subs", "views"]).dropna()
        if len(both) < 10:
            ax.set_visible(False)
            continue
        base_sub, base_views = both["subs"].iloc[0], both["views"].iloc[0]
        idx_sub = both["subs"] / base_sub * 100
        idx_views = both["views"] / base_views * 100
        ax.plot(both.index, idx_sub, color=dk.SERIES[0], linewidth=1.3, label="subscribers")
        ax.plot(both.index, idx_views, color=dk.SERIES[1], linewidth=1.3,
                label="tracked-video views")
        ax.set_title(handles.get(cid, cid)[:18], fontsize=8)
        ax.tick_params(axis="x", labelrotation=45, labelsize=6)
        ax.tick_params(axis="y", labelsize=6)
    axes[0].legend(fontsize=6, loc="upper left")
    f.suptitle("Subscribers vs sum of tracked-video views, both indexed to 100 at first "
                "shared day (one axis)", color=dk.INK, fontsize=9.5, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.94))
    dk.save(f, "b_subs_vs_trackedviews_index", svg=True,
            title="Subscribers vs tracked-video view sum, indexed (top-8 by video count)",
            tables=["channel_stats", "video_stats", "videos"], script=SCRIPT,
            n="8 channels", date_range=DATE_RANGE, level="forensics",
            scope="B-monotonicity",
            note="channel_stats.total_views is 100%% NULL: 'tracked-video views' is the "
                 "sum over videos this audit polls, NOT YouTube's channel view total. "
                 "Both series indexed to 100 at the first day both exist, single shared "
                 "y-axis (no dual-axis).")


def main():
    ch = dk.channel_map()[["id", "handle", "slug"]]
    p = build_pairs()
    nz, rev, big, tbl = rounding_steps(p, ch)
    fig_blandaltman(p)
    fig_rounding_steps(tbl)
    fig_subs_vs_views(ch)
    print("\ndone.")


if __name__ == "__main__":
    main()
