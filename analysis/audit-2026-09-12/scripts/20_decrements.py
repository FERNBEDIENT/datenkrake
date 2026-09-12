"""Family B / item 1: every decrement in views and likes, per video.

Magnitude, relative magnitude, dt, video age at the time; aggregated per channel
and per ISO week; split by whether the decrement straddles a flagged coverage
gap (data-snapshot/coverage_gaps.csv), with the 207h August blackout called out
separately.

Data-integrity note (credit: audit lead cross-check pass, see
20_zero_sentinel.py for the full writeup): video_stats.views=0 is ambiguous --
it can mean a real zero or a parseInt(viewCount ?? "0") collector fallback
when the field was unreadable. This script drops the 94 always-zero videos
outright and treats every other views=0 reading as missing, so the
"positive views -> exactly 0" collector artefact never enters the genuine-
decrement set below.

Writes:
  forensics/B-monotonicity/tables/decrements_views.csv       every view decrement
  forensics/B-monotonicity/tables/decrements_likes.csv       every like decrement
  forensics/B-monotonicity/tables/decrements_by_channel.csv
  forensics/B-monotonicity/tables/decrements_by_isoweek.csv
  figures/b_decrements_calendar.png     calendar heatmap, decrements/day
  figures/b_decrements_waterfall.png    per-channel decrement "budget"
  figures/b_decrements_gap_share.png    gap-straddling vs dense-polling split

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_decrements.py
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
SCRIPT = "scripts/20_decrements.py"
DATE_RANGE = "2026-05-25..2026-09-12"

BLACKOUT_START = pd.Timestamp("2026-08-07 00:00:00", tz="UTC")
BLACKOUT_END = pd.Timestamp("2026-08-15 15:00:00", tz="UTC")  # end+1h, exclusive


def load_gaps():
    g = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                     parse_dates=["start", "end"])
    g["start"] = pd.to_datetime(g["start"], utc=True)
    # gap rows are hour-floors; the flagged hour itself is included, so the
    # real "bad" window runs to end + 1h.
    g["end_excl"] = pd.to_datetime(g["end"], utc=True) + pd.Timedelta(hours=1)
    return g


def flag_straddles_gap(t0, t1, gaps):
    """Boolean: does the half-open interval [t0, t1) touch ANY flagged gap.

    t0, t1: numpy datetime64[ns] arrays (same length).
    gaps: dataframe with start / end_excl.
    Vectorised per-gap; ~90 gaps x N rows, done as a handful of full-array
    passes rather than a python loop over rows.
    """
    hit = np.zeros(len(t0), dtype=bool)
    gs = gaps["start"].values
    ge = gaps["end_excl"].values
    for i in range(len(gaps)):
        # overlap of [t0,t1) and [gs_i, ge_i)
        hit |= (t0 < ge[i]) & (t1 > gs[i])
    return hit


def flag_straddles_blackout(t0, t1):
    return (t0 < BLACKOUT_END.to_datetime64()) & (t1 > BLACKOUT_START.to_datetime64())


def load_video_stats_clean():
    """Mask the views=0 collector sentinel (poll-stats.ts:18 writes
    parseInt(viewCount ?? "0") -- a missing field silently becomes 0, not
    NULL). Found by the audit lead's cross-check pass during this family's
    review; independently verified here (see 20_zero_sentinel.py for the
    full writeup and the reconciliation note on transition-count magnitude).

    94 videos report views=0 at EVERY sample (12,819 samples) -- these are
    access-restricted videos our anonymous client cannot read at all (91/94
    comments_disabled, only 4/94 have a real transcript), dropped outright.
    A further 380 videos have 40,226 individual views=0 readings mixed into
    an otherwise real series; every such reading is treated as missing (the
    row dropped, not imputed) rather than as a real 0, per instruction.
    """
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vs = vs.dropna(subset=["observed_at"])
    maxv = vs.groupby("video_id")["views"].transform("max")
    always_zero_mask = maxv == 0
    n_az_videos = int(vs.loc[always_zero_mask, "video_id"].nunique())
    n_az_samples = int(always_zero_mask.sum())
    vs = vs.loc[~always_zero_mask].copy()
    sentinel_mask = vs["views"] == 0
    n_sentinel = int(sentinel_mask.sum())
    vs = vs.loc[~sentinel_mask].copy()
    print(f"[zero-sentinel mask] dropped {n_az_videos} always-zero videos "
          f"({n_az_samples} samples) and {n_sentinel} sentinel views=0 readings "
          f"on the remaining videos (see 20_zero_sentinel.py)")
    return vs


def main():
    vs = load_video_stats_clean()
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    ch = dk.channel_map()[["id", "handle", "slug"]]

    vs = vs.sort_values(["video_id", "observed_at"])
    vs = vs.reset_index(drop=True)

    g = vs.groupby("video_id", sort=False)
    vs["prev_views"] = g["views"].shift(1)
    vs["prev_likes"] = g["likes"].shift(1)
    vs["prev_t"] = g["observed_at"].shift(1)

    pair = vs.dropna(subset=["prev_t"]).copy()
    pair["dt_h"] = (pair["observed_at"] - pair["prev_t"]).dt.total_seconds() / 3600.0
    pair["dviews"] = pair["views"] - pair["prev_views"]
    pair["dlikes"] = pair["likes"] - pair["prev_likes"]

    n_pairs = len(pair)
    print(f"consecutive sample pairs: {n_pairs:,}")

    gaps = load_gaps()
    t0 = pair["prev_t"].values
    t1 = pair["observed_at"].values
    pair["gap_straddle"] = flag_straddles_gap(t0, t1, gaps)
    pair["blackout_straddle"] = flag_straddles_blackout(t0, t1)

    # ---- base rate: share of ALL consecutive pairs that straddle a gap ----
    base_gap_rate = float(pair["gap_straddle"].mean())
    base_blackout_rate = float(pair["blackout_straddle"].mean())
    print(f"base rate, all pairs straddling any flagged gap: {base_gap_rate:.4%}")
    print(f"base rate, all pairs straddling the Aug blackout: {base_blackout_rate:.4%}")

    pair = pair.merge(vids, left_on="video_id", right_on="id", how="left")
    pair["age_h"] = (pair["observed_at"] - pair["published_at"]).dt.total_seconds() / 3600.0
    pair["isoweek"] = pair["observed_at"].dt.strftime("%G-W%V")
    pair["day"] = pair["observed_at"].dt.floor("D")

    # ---------------------------------------------------------------- views
    dv = pair[pair["dviews"] < 0].copy()
    dv["rel_mag"] = -dv["dviews"] / dv["prev_views"].replace(0, np.nan)
    dv = dv.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    dv_cols = ["video_id", "channel_id", "handle", "observed_at", "prev_t", "dt_h",
               "prev_views", "views", "dviews", "rel_mag", "age_h", "isoweek", "day",
               "gap_straddle", "blackout_straddle"]
    dv[dv_cols].to_csv(TAB / "decrements_views.csv", index=False)

    n_dv = len(dv)
    dv_gap = int(dv["gap_straddle"].sum())
    dv_blackout = int(dv["blackout_straddle"].sum())
    print(f"\nVIEW decrements: {n_dv:,} of {n_pairs:,} pairs ({n_dv/n_pairs:.4%})")
    print(f"  straddling any flagged gap: {dv_gap:,} ({dv_gap/n_dv:.2%})"
          f"  [base rate on all pairs: {base_gap_rate:.4%} -> "
          f"{(dv_gap/n_dv)/base_gap_rate if base_gap_rate else float('nan'):.1f}x enrichment]")
    print(f"  straddling the Aug blackout specifically: {dv_blackout:,} ({dv_blackout/n_dv:.2%})")
    print(f"  in dense polling (no flagged gap): {n_dv - dv_gap:,} ({(n_dv-dv_gap)/n_dv:.2%})")
    print(f"  median magnitude: {(-dv['dviews']).median():.0f} views, "
          f"median relative magnitude: {dv['rel_mag'].median():.4%}")
    print(f"  median dt: {dv['dt_h'].median():.2f} h")

    # ---------------------------------------------------------------- likes
    dl = pair.dropna(subset=["dlikes"])
    dl = dl[dl["dlikes"] < 0].copy()
    dl["rel_mag"] = -dl["dlikes"] / dl["prev_likes"].replace(0, np.nan)
    dl = dl.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    dl_cols = ["video_id", "channel_id", "handle", "observed_at", "prev_t", "dt_h",
               "prev_likes", "likes", "dlikes", "rel_mag", "age_h", "isoweek", "day",
               "gap_straddle", "blackout_straddle"]
    dl[dl_cols].to_csv(TAB / "decrements_likes.csv", index=False)

    n_dl = len(dl)
    dl_gap = int(dl["gap_straddle"].sum())
    print(f"\nLIKE decrements: {n_dl:,} of pairs with non-null likes on both sides "
          f"({n_dl/pair.dropna(subset=['dlikes']).shape[0]:.4%})")
    print(f"  straddling any flagged gap: {dl_gap:,} ({dl_gap/n_dl:.2%} of like decrements)"
          if n_dl else "  n=0")
    if n_dl:
        print(f"  median magnitude: {(-dl['dlikes']).median():.0f} likes, "
              f"median relative magnitude: {dl['rel_mag'].median():.4%}")

    # ---------------------------------------------------------- per channel
    by_ch = (dv.groupby(["channel_id", "handle"])
               .agg(n_decrements=("dviews", "size"),
                    n_gap_straddle=("gap_straddle", "sum"),
                    total_views_lost=("dviews", lambda s: float(-s.sum())),
                    median_mag=("dviews", lambda s: float(-s.median())),
                    median_rel_mag=("rel_mag", "median"))
               .reset_index()
               .sort_values("n_decrements", ascending=False))
    by_ch["share_gap_straddle"] = by_ch["n_gap_straddle"] / by_ch["n_decrements"]
    by_ch.to_csv(TAB / "decrements_by_channel.csv", index=False)

    # ---------------------------------------------------------- per ISO week
    by_wk = (dv.groupby("isoweek")
               .agg(n_decrements=("dviews", "size"),
                    n_gap_straddle=("gap_straddle", "sum"),
                    n_blackout=("blackout_straddle", "sum"))
               .reset_index().sort_values("isoweek"))
    by_wk["share_gap_straddle"] = by_wk["n_gap_straddle"] / by_wk["n_decrements"]
    by_wk.to_csv(TAB / "decrements_by_isoweek.csv", index=False)

    # ================================================================ figures

    # --- calendar heatmap: decrements per day ---
    by_day = dv.groupby("day").size()
    day_min, day_max = pair["day"].min(), pair["day"].max()
    all_days = pd.date_range(day_min, day_max, freq="D", tz="UTC")
    by_day = by_day.reindex(all_days, fill_value=0)

    weeks = ((by_day.index - all_days[0]).days // 7)
    dow = by_day.index.dayofweek
    n_weeks = weeks.max() + 1
    grid = np.full((7, n_weeks), np.nan)
    for d, wk, dw, val in zip(by_day.index, weeks, dow, by_day.values):
        grid[dw, wk] = val

    f, ax = dk.fig(w=12, h=3.2)
    im = ax.imshow(grid, aspect="auto", cmap=dk.SEQ, interpolation="nearest")
    ax.set_yticks(range(7))
    ax.set_yticklabels(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    week_starts = [all_days[0] + pd.Timedelta(weeks=w) for w in range(n_weeks)]
    tick_idx = list(range(0, n_weeks, 2))
    ax.set_xticks(tick_idx)
    ax.set_xticklabels([week_starts[i].strftime("%Y-%m-%d") for i in tick_idx],
                        rotation=45, ha="right")
    ax.grid(False)
    cbar = f.colorbar(im, ax=ax, fraction=0.02, pad=0.01)
    cbar.set_label("view decrements / day (count)", color=dk.INK2)
    # mark the blackout week(s)
    ax.set_title("View-count decrements per day (calendar heatmap) — "
                  "Aug 7-15 blackout is largely blank, not \"clean\"")
    f.tight_layout()
    dk.save(f, "b_decrements_calendar", svg=True,
            title="View-count decrements per calendar day",
            tables=["video_stats"], script=SCRIPT, n=n_dv, date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity",
            note="Cell = count of samples where views(t) < views(t-1) for that video, "
                 "that day. Blank/near-zero cells in the 2026-08-07..08-15 window "
                 "reflect the collector blackout (no samples), not a stable counter.")

    # --- waterfall: per-channel decrement "budget" (views lost) ---
    top = by_ch.nlargest(15, "total_views_lost").copy()
    other_total = by_ch["total_views_lost"].sum() - top["total_views_lost"].sum()
    other_n = by_ch["n_decrements"].sum() - top["n_decrements"].sum()
    if other_total > 0:
        top = pd.concat([top, pd.DataFrame([{
            "handle": "Other (32 channels)", "total_views_lost": other_total,
            "n_decrements": other_n}])], ignore_index=True)
    top = top.sort_values("total_views_lost", ascending=False)

    f, ax = dk.fig(w=10, h=5.5)
    cum = 0.0
    xs = range(len(top))
    for i, (_, r) in enumerate(top.iterrows()):
        col = dk.NEUTRAL if r["handle"] == "Other (32 channels)" else dk.SERIES[0]
        ax.bar(i, r["total_views_lost"], bottom=cum, color=col, width=0.7)
        cum += r["total_views_lost"]
    ax.plot(list(xs), np.cumsum(top["total_views_lost"]), color=dk.WARN,
            linewidth=1.2, marker="o", markersize=3, label="cumulative")
    ax.set_xticks(list(xs))
    labels = [h if len(str(h)) <= 18 else str(h)[:16] + "…" for h in top["handle"]]
    ax.set_xticklabels(labels, rotation=60, ha="right", fontsize=7)
    ax.set_ylabel("sum of |view decrement| across all samples (views, stacked)")
    ax.set_title("Per-channel decrement budget — waterfall of summed view-count drops")
    ax.legend(loc="upper left")
    f.tight_layout()
    dk.save(f, "b_decrements_waterfall", svg=True,
            title="Per-channel decrement budget (waterfall)",
            tables=["video_stats", "videos", "channels"], script=SCRIPT,
            n=int(by_ch["n_decrements"].sum()), date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity",
            note="total_views_lost sums -dviews over every decrement sample for that "
                 "channel; it is a display-counter artifact tally, not lost real views.")

    # --- gap-straddling share: decrements vs base rate ---
    f, ax = dk.fig(w=6.5, h=4.2)
    cats = ["all consecutive\npairs (base rate)", "view\ndecrements", "like\ndecrements"]
    vals = [base_gap_rate * 100, (dv_gap / n_dv) * 100 if n_dv else 0,
            (dl_gap / n_dl) * 100 if n_dl else 0]
    colors = [dk.NEUTRAL, dk.SERIES[1], dk.SERIES[0]]
    ax.bar(cats, vals, color=colors, width=0.55)
    for i, v in enumerate(vals):
        ax.text(i, v + max(vals) * 0.02, f"{v:.2f}%", ha="center", fontsize=8,
                color=dk.INK2)
    ax.set_ylabel("share of pairs/decrements straddling a flagged coverage gap (%)")
    ax.set_title("Decrements are far more likely to straddle a coverage gap than "
                  "a random sample pair")
    f.tight_layout()
    dk.save(f, "b_decrements_gap_share",
            title="Gap-straddling share: decrements vs all sample pairs",
            tables=["video_stats"], script=SCRIPT, n=n_pairs, date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity")

    print("\nwrote:", *[p.name for p in sorted(TAB.glob("decrements*"))])


if __name__ == "__main__":
    main()
