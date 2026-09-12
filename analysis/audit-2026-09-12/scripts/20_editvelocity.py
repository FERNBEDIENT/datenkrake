"""Family B / item 5: does a title edit / thumbnail swap coincide with a
velocity changepoint?

Self-contained version (Family C runs the real ruptures/PELT changepoint
detector on gap-masked series): view-rate in the 24h before vs the 24h after
each clean (non-rotation-linked) title edit / thumbnail swap, paired
comparison with bootstrap CIs. Restricted to videos with dense sampling on
BOTH sides and no flagged coverage gap touching the +-24h window.

Causal status: [observational+controls] at best. Two confounds are named
explicitly and not swept under the rug:
  1. Reverse causation -- creators often edit a title/thumbnail BECAUSE a
     video is underperforming, so "velocity rose after the edit" can equally
     mean "velocity was already about to mean-revert upward".
  2. Natural decay -- ALL videos slow down with age (attention half-life);
     a rising after/before ratio partly reflects where on the decay curve
     the edit happened to land, not the edit's effect.
No causal claim from this script clears [quasi-experimental].

Writes:
  tables/editvelocity_title.csv
  tables/editvelocity_thumbnail.csv
  figures/b_editvelocity_paired.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_editvelocity.py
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
SCRIPT = "scripts/20_editvelocity.py"
DATE_RANGE = "2026-05-25..2026-09-12"
MIN_N = 30
MIN_SAMPLES_PER_WINDOW = 4
WINDOW_H = 24


def load_gaps():
    g = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                     parse_dates=["start", "end"])
    g["start"] = pd.to_datetime(g["start"], utc=True)
    g["end_excl"] = pd.to_datetime(g["end"], utc=True) + pd.Timedelta(hours=1)
    return g


def window_touches_gap(t0, t1, gaps):
    gs, ge = gaps["start"].values, gaps["end_excl"].values
    t0v, t1v = pd.Timestamp(t0).to_datetime64(), pd.Timestamp(t1).to_datetime64()
    return bool(np.any((t0v < ge) & (t1v > gs)))


def velocity_for_window(vs_video, t0, t1):
    """views/hour inside [t0, t1), using the first and last sample strictly
    inside the window (not interpolated across the boundary), plus the
    in-window sample count for the density gate."""
    w = vs_video[(vs_video["observed_at"] >= t0) & (vs_video["observed_at"] < t1)]
    if len(w) < MIN_SAMPLES_PER_WINDOW:
        return np.nan, len(w)
    dt = (w["observed_at"].iloc[-1] - w["observed_at"].iloc[0]).total_seconds() / 3600.0
    if dt <= 0:
        return np.nan, len(w)
    dv = w["views"].iloc[-1] - w["views"].iloc[0]
    return dv / dt, len(w)


def evaluate(events, vs_by_video, gaps, label):
    rows = []
    for _, ev in events.iterrows():
        vid = ev["video_id"]
        t = ev["event_time"]
        t0, t1 = t - pd.Timedelta(hours=WINDOW_H), t + pd.Timedelta(hours=WINDOW_H)
        if window_touches_gap(t0, t1, gaps):
            continue
        vsv = vs_by_video.get(vid)
        if vsv is None:
            continue
        v_before, n_before = velocity_for_window(vsv, t0, t)
        v_after, n_after = velocity_for_window(vsv, t, t1)
        if not (np.isfinite(v_before) and np.isfinite(v_after)):
            continue
        if v_before <= 0 or v_after <= 0:
            continue  # log-ratio undefined / degenerate (flat or declining to 0)
        rows.append({"video_id": vid, "channel_id": ev.get("channel_id"),
                     "event_time": t, "velocity_before": v_before, "velocity_after": v_after,
                     "log_ratio": np.log(v_after / v_before),
                     "n_before": n_before, "n_after": n_after})
    df = pd.DataFrame(rows)
    fname = TAB / f"editvelocity_{label}.csv"
    df.to_csv(fname, index=False)

    print(f"\n{label.upper()}: {len(events)} clean edit events -> {len(df)} pass the "
          f"dense-sampling + no-gap-in-window gate")
    if len(df) < MIN_N:
        print(f"  n={len(df)} < {MIN_N}: n too small, not reporting an effect.")
        return df, None
    point, lo, hi = dk.boot_ci(df["log_ratio"].values, stat=np.median, seed=0)
    frac_up = float((df["log_ratio"] > 0).mean())
    print(f"  median log(after/before) velocity ratio: {point:.3f} "
          f"[{lo:.3f}, {hi:.3f}] (95% bootstrap CI, n={len(df)})")
    print(f"  share of events with velocity higher after than before: {frac_up:.1%}")
    print("  [observational+controls]: reverse causation (edits often follow "
          "underperformance) and natural attention decay are both live confounds; "
          "see README.")
    return df, (point, lo, hi, frac_up)


def main():
    ch = dk.channel_map()[["id", "handle", "slug"]]
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vv = dk.load("video_variants", columns=["video_id", "title_id", "thumbnail_id"])
    gaps = load_gaps()

    # views=0 collector sentinel mask (poll-stats.ts:18; credit: audit lead
    # cross-check, see 20_zero_sentinel.py). Left unmasked, a sentinel 0
    # falling inside a +-24h window would manufacture a fake velocity crash
    # or explosion right at an edit event -- exactly the effect this script
    # is trying to measure honestly.
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vs = vs.dropna(subset=["observed_at"])
    maxv = vs.groupby("video_id")["views"].transform("max")
    vs = vs.loc[maxv > 0].copy()
    vs = vs.loc[vs["views"] > 0].sort_values(["video_id", "observed_at"])
    vs_by_video = {vid: g[["observed_at", "views"]].reset_index(drop=True)
                   for vid, g in vs.groupby("video_id")}

    # ---- title events (clean, non-rotation-linked canonical changes) ----
    vt = dk.load("video_titles").sort_values(["video_id", "first_seen_at"])
    canon = vt[vt["is_canonical"].fillna(False)].copy()
    canon["prev_title"] = canon.groupby("video_id")["title"].shift(1)
    changes = canon[canon["prev_title"].notna() & (canon["title"] != canon["prev_title"])].copy()
    variant_title_ids = set(vv["title_id"].dropna().astype("int64"))
    changes = changes[~changes["id"].isin(variant_title_ids)]
    changes = changes.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id",
                             how="left", suffixes=("", "_v"))
    title_events = changes.rename(columns={"first_seen_at": "event_time"})[
        ["video_id", "channel_id", "event_time"]]

    # ---- thumbnail events (clean, non-rotation-linked swaps) ----
    th = dk.load("thumbnails").sort_values(["video_id", "first_seen_at"])
    th["prev_t"] = th.groupby("video_id")["first_seen_at"].shift(1)
    swaps = th.dropna(subset=["prev_t"]).copy()
    variant_thumb_ids = set(vv["thumbnail_id"].dropna().astype("int64"))
    swaps = swaps[~swaps["id"].isin(variant_thumb_ids)]
    swaps = swaps.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id",
                         how="left", suffixes=("", "_v"))
    thumb_events = swaps.rename(columns={"first_seen_at": "event_time"})[
        ["video_id", "channel_id", "event_time"]]

    title_df, title_stat = evaluate(title_events, vs_by_video, gaps, "title")
    thumb_df, thumb_stat = evaluate(thumb_events, vs_by_video, gaps, "thumbnail")

    fig_paired(title_df, thumb_df, title_stat, thumb_stat)
    print("\ndone.")


def fig_paired(title_df, thumb_df, title_stat, thumb_stat):
    panels = [("title edit", title_df, title_stat, dk.SERIES[0]),
              ("thumbnail swap", thumb_df, thumb_stat, dk.SERIES[1])]
    # min-N gate (PLAN.md Sec.1): a panel without a bootstrap CI (n<MIN_N)
    # is not plotted, per "print n too small rather than reporting an
    # underpowered cell".
    panels = [p for p in panels if p[2] is not None]
    if not panels:
        return
    f, axes = dk.grid_fig(1, len(panels), w=4.5, h=5.0)
    axes = np.atleast_1d(axes)
    for ax, (label, df, stat, color) in zip(axes, panels):
        n = len(df)
        rng = np.random.default_rng(0)
        jitter = rng.uniform(-0.08, 0.08, n)
        ax.scatter(np.zeros(n) + jitter, df["velocity_before"], s=10, alpha=0.35,
                   color=dk.NEUTRAL, linewidths=0)
        ax.scatter(np.ones(n) + jitter, df["velocity_after"], s=10, alpha=0.35,
                   color=color, linewidths=0)
        for i in range(n):
            ax.plot([jitter[i], 1 + jitter[i]],
                    [df["velocity_before"].iloc[i], df["velocity_after"].iloc[i]],
                    color=dk.GRID, linewidth=0.4, alpha=0.35, zorder=0)
        ax.set_yscale("log")
        ax.set_xticks([0, 1])
        ax.set_xticklabels([f"24h before\n(n={n})", "24h after"])
        title_txt = f"{label}"
        if stat:
            point, lo, hi, frac_up = stat
            title_txt += (f"\nmedian log-ratio {point:.2f} [{lo:.2f},{hi:.2f}], "
                          f"{frac_up:.0%} higher after")
        ax.set_title(title_txt, fontsize=8)
    axes[0].set_ylabel("view velocity (views/hour, log)")
    f.suptitle("Paired view-rate, 24h before vs 24h after a clean edit "
                "[observational+controls] — reverse causation not ruled out",
                color=dk.INK, fontsize=9.5, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.90))
    n_total = sum(len(p[1]) for p in panels)
    dk.save(f, "b_editvelocity_paired", svg=True,
            title="Paired view-velocity before/after title edits and thumbnail swaps",
            tables=["video_stats", "video_titles", "thumbnails", "video_variants"],
            script=SCRIPT, n=n_total, date_range=DATE_RANGE, level="forensics",
            scope="B-monotonicity",
            note="[observational+controls]. Events require >=4 samples and no flagged "
                 "coverage gap in both the -24h and +24h windows. Reverse causation "
                 "(edits often follow underperformance) and natural attention decay "
                 "are live, unaddressed confounds.")


if __name__ == "__main__":
    main()
