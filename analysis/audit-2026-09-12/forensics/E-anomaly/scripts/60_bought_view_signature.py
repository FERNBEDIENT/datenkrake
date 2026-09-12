"""Family E / task 3 -- bought-view signature.

Tested as a JOINT condition per AGENT_BRIEF: a view-velocity spike (robust z,
computed within channel over all gap-masked sample-to-sample intervals) that
co-occurs with a COLLAPSE in the likes/views engagement ratio over the same
interval. Neither condition alone is reported as a finding -- single-condition
screens on this kind of data are noise (a normal upload can spike in views
without a ratio collapse; a ratio can wobble without a view spike from
rounding / late likes catching up).

Collector blackout 2026-08-07 00:00 -> 2026-08-15 14:00 UTC and the other 90
flagged coverage_gaps.csv runs are masked out: any sample-to-sample interval
that starts or ends inside a flagged gap, or whose span overlaps one, is
dropped before any z-score is computed.

Writes:
  data/bought_view_candidates.csv   ranked joint-condition candidates with context
  data/interval_stats_by_channel.csv per-channel interval count + velocity/ratio-delta scale (for the "n too small" gate)
  figures/e_bought_view_funnel.png   effect (ratio collapse) vs N (video's total stat samples)

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_bought_view_signature.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

MIN_INTERVALS_PER_CHANNEL = 200   # gate for a channel-level robust z to be meaningful
VELOCITY_Z_FLAG = 5.0
RATIO_Z_FLAG = -5.0               # negative: ratio collapsed relative to the channel's typical delta
MIN_DT_H = 0.05                   # ~3 min; below the 5-min hot-tier cadence -> duplicate/retry
                                   # poll artefact, not a real interval (1.9% of raw intervals)
SEED = 0


def build_gap_mask(times: pd.Series, gaps: pd.DataFrame) -> np.ndarray:
    """True where `times` falls inside any flagged coverage gap."""
    bad = np.zeros(len(times), dtype=bool)
    t = times.astype("int64").to_numpy()  # ns since epoch, tz-aware -> UTC ns
    starts = gaps["start"].astype("int64").to_numpy()
    ends = gaps["end"].astype("int64").to_numpy()
    for s, e in zip(starts, ends):
        bad |= (t >= s) & (t <= e)
    return bad


def build_span_mask(t0: pd.Series, t1: pd.Series, gaps: pd.DataFrame) -> np.ndarray:
    """True where the interval [t0, t1] OVERLAPS any flagged coverage gap, even
    when neither endpoint itself falls inside the gap (an interval that starts
    just before the 207h August blackout and ends just after it has both
    endpoints "clean" but its whole velocity is an artefact of the gap)."""
    bad = np.zeros(len(t0), dtype=bool)
    a = t0.astype("int64").to_numpy()
    b = t1.astype("int64").to_numpy()
    starts = gaps["start"].astype("int64").to_numpy()
    ends = gaps["end"].astype("int64").to_numpy()
    for s, e in zip(starts, ends):
        bad |= (a <= e) & (b >= s)
    return bad


def main():
    gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                        parse_dates=["start", "end"])
    for c in ("start", "end"):
        gaps[c] = pd.to_datetime(gaps[c], utc=True)

    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vids = dk.load("videos", columns=["id", "channel_id", "published_at", "is_short",
                                       "was_livestream"])
    ch = dk.channel_map()[["id", "handle"]]
    date_range = f"{vs['observed_at'].min().date()}..{vs['observed_at'].max().date()}"

    vs = vs.sort_values(["video_id", "observed_at"]).dropna(subset=["observed_at", "views"])
    # Credited to the cross-check pass (forensics/zero-views-bug/): poll-stats.ts:18
    # writes views=0 (instead of NULL) when the /player payload has no viewCount --
    # 94 videos permanently stuck at 0, plus 40,226 transient zero readings on 380
    # otherwise-normal videos. A views=0 sample manufactures a fake near-infinite
    # velocity on the interval either side of it. Dropped entirely (not just
    # NaN-guarded on the ratio side) so it cannot pollute the velocity series or
    # a channel's robust-z scale either.
    n_before_zero = len(vs)
    vs = vs[vs["views"] > 0]
    print(f"dropped {n_before_zero - len(vs)} views=0 samples (collector bug, "
          f"see forensics/zero-views-bug/) before computing any interval")
    vs["gap"] = build_gap_mask(vs["observed_at"], gaps)

    g = vs.groupby("video_id", sort=False)
    prev_views = g["views"].shift(1)
    prev_likes = g["likes"].shift(1)
    prev_t = g["observed_at"].shift(1)
    prev_gap = g["gap"].shift(1).fillna(False)

    iv = vs.copy()
    iv["prev_views"] = prev_views
    iv["prev_likes"] = prev_likes
    iv["prev_t"] = prev_t
    iv["prev_gap"] = prev_gap
    iv = iv.dropna(subset=["prev_views", "prev_t"])
    iv = iv[~iv["gap"] & ~iv["prev_gap"]]  # neither endpoint inside a flagged gap
    n_before_span = len(iv)
    iv = iv[~build_span_mask(iv["prev_t"], iv["observed_at"], gaps)]
    print(f"dropped {n_before_span - len(iv)} additional intervals whose span "
          f"OVERLAPS a flagged gap even though neither endpoint sits inside one "
          f"(e.g. straddling the 207h August blackout)")

    iv["dt_h"] = (iv["observed_at"] - iv["prev_t"]).dt.total_seconds() / 3600.0
    n_before_dt = len(iv)
    iv = iv[iv["dt_h"] >= MIN_DT_H]
    print(f"dropped {n_before_dt - len(iv)} sub-{MIN_DT_H*60:.0f}-min intervals "
          f"(duplicate/retry poll artefacts, not real elapsed time)")
    iv["d_views"] = iv["views"] - iv["prev_views"]
    iv["velocity"] = iv["d_views"] / iv["dt_h"]
    iv["ratio_prev"] = np.where(iv["prev_views"] > 0, iv["prev_likes"] / iv["prev_views"], np.nan)
    iv["ratio_curr"] = np.where(iv["views"] > 0, iv["likes"] / iv["views"], np.nan)
    iv["ratio_delta"] = iv["ratio_curr"] - iv["ratio_prev"]

    iv = iv.merge(vids, left_on="video_id", right_on="id", how="left")
    iv = iv.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))

    n_intervals_total = len(iv)
    print(f"gap-masked intervals: {n_intervals_total} across {iv['video_id'].nunique()} videos")

    # ---- per-channel interval counts (the n>=MIN gate) ----
    per_channel_n = iv.groupby("channel_id").size()
    per_channel_n.rename("n_intervals").reset_index().merge(
        ch, left_on="channel_id", right_on="id", how="left")[["handle", "n_intervals"]].to_csv(
        OUT / "interval_stats_by_channel.csv", index=False)
    eligible_channels = set(per_channel_n[per_channel_n >= MIN_INTERVALS_PER_CHANNEL].index)
    print(f"channels with >={MIN_INTERVALS_PER_CHANNEL} usable intervals: "
          f"{len(eligible_channels)} / {iv['channel_id'].nunique()}")

    iv["velocity_z"] = np.nan
    iv["ratio_delta_z"] = np.nan
    for cid, idx in iv.groupby("channel_id").groups.items():
        if cid not in eligible_channels:
            continue
        pos = iv.index.get_indexer(idx)
        iv.loc[idx, "velocity_z"] = dk.robust_z(iv.loc[idx, "velocity"].to_numpy())
        rd = iv.loc[idx, "ratio_delta"].to_numpy()
        z = np.full(rd.shape, np.nan)
        ok = np.isfinite(rd)
        if ok.sum() >= MIN_INTERVALS_PER_CHANNEL:
            z[ok] = dk.robust_z(rd[ok])
        iv.loc[idx, "ratio_delta_z"] = z

    n_tested = iv["velocity_z"].notna().sum()
    joint = iv[(iv["velocity_z"] >= VELOCITY_Z_FLAG) & (iv["ratio_delta_z"] <= RATIO_Z_FLAG)].copy()
    print(f"tested intervals (eligible channels): {n_tested}")
    print(f"joint-condition candidates (velocity_z>={VELOCITY_Z_FLAG} AND "
          f"ratio_delta_z<={RATIO_Z_FLAG}): {len(joint)}")

    # video-level context: total stat samples, age at spike, format flags
    video_n = vs.groupby("video_id").size().rename("video_total_samples")
    joint = joint.merge(video_n, on="video_id", how="left")
    joint["video_age_at_spike_days"] = (joint["observed_at"] - joint["published_at"]).dt.days
    keep_cols = ["video_id", "handle", "observed_at", "prev_t", "dt_h", "d_views", "velocity",
                 "velocity_z", "ratio_prev", "ratio_curr", "ratio_delta", "ratio_delta_z",
                 "views", "prev_views", "likes", "prev_likes", "is_short", "was_livestream",
                 "video_age_at_spike_days", "video_total_samples"]
    joint = joint.sort_values("velocity_z", ascending=False)[keep_cols]
    joint.to_csv(OUT / "bought_view_candidates.csv", index=False)

    if len(joint):
        print(joint.head(10).to_string(index=False))

    # The joint condition as specified flags 18-22% of tested intervals -- far
    # too many to be a rare-event screen. Root cause investigated separately
    # (see findings.md): views are counted instantly on play, likes require a
    # deliberate follow-up click, so ANY sudden velocity increase mechanically
    # dilutes likes/views for one interval, regardless of cause. velocity_z and
    # ratio_delta_z are therefore positively coupled, not independent, so a
    # naive 5-sigma x 5-sigma joint threshold does not buy the rarity it looks
    # like it should. A much stricter, purely illustrative "worth a human
    # look" shortlist -- old enough to be past initial-upload ramp, a
    # halving-or-worse of the ratio, and a materially large view jump -- is
    # written separately; it is NOT a validated detector, just a starting
    # point for manual review.
    # These specific cutoffs were chosen by inspecting where the shortlist count
    # stabilises (age>7d/ratio<=0.5x/d_views>=500 -> 0 rows corpus-wide; this
    # is the loosest of several tried that still returns a short, inspectable
    # list) -- a sensitivity boundary, not a principled detector threshold.
    REVIEW_MIN_AGE_DAYS = 3
    REVIEW_MAX_RATIO_FRACTION = 0.7
    REVIEW_MIN_DVIEWS = 200
    # likes==0 exactly, immediately after a nonzero likes count and reverting
    # to it a sample or two later, is a transient /next fetch glitch (confirmed
    # by manual inspection against raw video_stats for several hits below) --
    # not a real engagement collapse. Excluded here explicitly.
    shortlist = joint[
        (joint["video_age_at_spike_days"] > REVIEW_MIN_AGE_DAYS) &
        (joint["ratio_curr"] <= REVIEW_MAX_RATIO_FRACTION * joint["ratio_prev"]) &
        (joint["d_views"] >= REVIEW_MIN_DVIEWS) &
        (joint["likes"] > 0)
    ].sort_values("velocity_z", ascending=False).head(50)
    shortlist.to_csv(OUT / "bought_view_review_shortlist.csv", index=False)
    print(f"\nstrict manual-review shortlist (age>{REVIEW_MIN_AGE_DAYS}d, ratio<="
          f"{REVIEW_MAX_RATIO_FRACTION}x prior, d_views>={REVIEW_MIN_DVIEWS}): {len(shortlist)} rows "
          f"(of {len(joint)} raw joint hits) -- NOT a validated detector, see findings.md")

    # -------------------------------------------------------------- figure ----
    # funnel: ratio_delta at flagged intervals vs the video's total sample count
    # (a proxy for statistical precision -- a video we've polled 400 times gives
    # a much better-estimated baseline than one polled 12 times), with a
    # bootstrap null band from ALL gap-masked intervals (not just flagged ones)
    # binned by the same N.
    all_n = iv.merge(video_n, on="video_id", how="left")
    all_n = all_n.dropna(subset=["ratio_delta", "video_total_samples"])
    bins = np.geomspace(max(all_n["video_total_samples"].min(), 1),
                         all_n["video_total_samples"].max(), 14)
    BOOT_MAX_N = 4000   # subsample cap before bootstrapping -- some bins hold
                        # hundreds of thousands of rows; 2000 resamples x that
                        # size blows past available RAM for no precision gain
                        # (percentile-CI bootstrap converges well below n=4000)
    rng_sub = np.random.default_rng(SEED)
    band_x, band_lo, band_hi, band_rows = [], [], [], []
    for lo, hi in zip(bins[:-1], bins[1:]):
        sub = all_n[(all_n["video_total_samples"] >= lo) & (all_n["video_total_samples"] < hi)]
        if len(sub) < 20:
            continue
        vals = sub["ratio_delta"].to_numpy()
        if len(vals) > BOOT_MAX_N:
            vals = rng_sub.choice(vals, BOOT_MAX_N, replace=False)
        # bootstrap CI of the 1st/99th percentile band edges (the "funnel" control
        # limits), not just the raw sample percentile -- reported per PLAN's
        # "Report with CIs" instruction for this test.
        _, lo_ci_lo, lo_ci_hi = dk.boot_ci(vals, n=400,
                                            stat=lambda x, axis=None: np.percentile(x, 1, axis=axis), seed=SEED)
        _, hi_ci_lo, hi_ci_hi = dk.boot_ci(vals, n=400,
                                            stat=lambda x, axis=None: np.percentile(x, 99, axis=axis), seed=SEED)
        band_x.append(np.sqrt(lo * hi))
        band_lo.append(np.percentile(sub["ratio_delta"], 1))
        band_hi.append(np.percentile(sub["ratio_delta"], 99))
        band_rows.append({"n_bin_lo": lo, "n_bin_hi": hi, "n_in_bin": len(sub),
                           "p1": band_lo[-1], "p1_boot_ci_lo": lo_ci_lo, "p1_boot_ci_hi": lo_ci_hi,
                           "p99": band_hi[-1], "p99_boot_ci_lo": hi_ci_lo, "p99_boot_ci_hi": hi_ci_hi})
    pd.DataFrame(band_rows).to_csv(OUT / "bought_view_funnel_band.csv", index=False)

    f, ax = dk.fig(9.5, 6)
    ax.fill_between(band_x, band_lo, band_hi, color=dk.NEUTRAL, alpha=0.25,
                     label="1st-99th pct band of ratio_delta,\nall gap-masked intervals (binned by video N)")
    ax.plot(band_x, band_lo, color=dk.NEUTRAL, linewidth=1)
    ax.plot(band_x, band_hi, color=dk.NEUTRAL, linewidth=1)
    bg_sample = all_n.sample(min(6000, len(all_n)), random_state=SEED)
    ax.scatter(bg_sample["video_total_samples"], bg_sample["ratio_delta"],
               s=2, color=dk.NEUTRAL, alpha=0.12, linewidths=0)
    if len(joint):
        ax.scatter(joint["video_total_samples"], joint["ratio_delta"], s=26, color=dk.CRITICAL,
                   zorder=6, label=f"raw joint-condition hits, unvalidated (n={len(joint)};\n"
                                    f"strict review shortlist after artefact filters: {len(shortlist)})")
    ax.set_xscale("log")
    ax.set_xlabel("video's total video_stats samples (N, precision proxy)")
    ax.set_ylabel("likes/views ratio change over one interval")
    ax.set_title("Ratio-collapse effect size vs. sampling depth (funnel), with velocity-spike candidates marked")
    ax.legend(loc="lower left", fontsize=7)
    f.tight_layout()
    dk.save(f, "e_bought_view_funnel",
            "Engagement-ratio-change funnel: per-interval likes/views delta vs. the video's "
            "sampling depth, with joint velocity-spike + ratio-collapse candidates marked",
            tables=["video_stats", "videos"], script="forensics/E-anomaly/scripts/60_bought_view_signature.py",
            n=len(all_n), date_range=date_range, level="forensics",
            note=f"Gap-masked (blackout + 90 flagged coverage_gaps.csv runs excluded). "
                 f"Candidates require velocity_z>={VELOCITY_Z_FLAG} AND ratio_delta_z<={RATIO_Z_FLAG} "
                 f"within the same channel-relative distribution, channels gated at "
                 f"n>={MIN_INTERVALS_PER_CHANNEL} intervals.")
    print("wrote e_bought_view_funnel.png")


if __name__ == "__main__":
    main()
