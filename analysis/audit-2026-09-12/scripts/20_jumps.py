"""Family B / item 2: impossible jumps and flat-then-cliff staircases.

1. Delta-views / delta-t above a per-channel robust (MAD-based) ceiling, on
   gap-masked intervals only (a jump across a flagged coverage gap is "we
   missed the growth", not "impossible").
2. Runs of exactly-constant views (>=3 consecutive samples) followed by a
   jump: the staircase signature of a cached/lagged public counter. Step
   sizes at the cliff are quantified, not treated as anomalous per se.
3. CUSUM / EWMA control charts on per-channel daily aggregate tracked-view
   totals (the classic counter-manipulation detector), gap-masked.

Writes:
  tables/jumps_ceiling_violations.csv
  tables/jumps_by_channel.csv
  tables/staircase_runs.csv
  tables/staircase_step_sizes.csv
  figures/b_jumps_ceiling_scatter.png
  figures/b_staircase_lagstep.png            (lag/step plot)
  figures/b_cusum_smallmultiples.png
  figures/b_ewma_control_chart.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_jumps.py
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
SCRIPT = "scripts/20_jumps.py"
DATE_RANGE = "2026-05-25..2026-09-12"
RNG_SEED = 0

BLACKOUT_START = pd.Timestamp("2026-08-07 00:00:00", tz="UTC")
BLACKOUT_END = pd.Timestamp("2026-08-15 15:00:00", tz="UTC")

MIN_N_CHANNEL = 30   # PLAN.md min-N: per-channel correlation/ceiling gate


def load_gaps():
    g = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                     parse_dates=["start", "end"])
    g["start"] = pd.to_datetime(g["start"], utc=True)
    g["end_excl"] = pd.to_datetime(g["end"], utc=True) + pd.Timedelta(hours=1)
    return g


def flag_straddles_gap(t0, t1, gaps):
    hit = np.zeros(len(t0), dtype=bool)
    gs, ge = gaps["start"].values, gaps["end_excl"].values
    for i in range(len(gaps)):
        hit |= (t0 < ge[i]) & (t1 > gs[i])
    return hit


def load_video_stats_clean():
    """Mask the views=0 collector sentinel (poll-stats.ts:18 --
    parseInt(viewCount ?? "0") turns an unreadable field into a hard 0, not
    NULL). Credit: audit lead cross-check pass; see 20_zero_sentinel.py for
    the full writeup. Left unmasked, this manufactures both fake decrements
    (real->0) and fake "impossible" jumps (0->real, which looks like an
    instant explosive view-rate spike) -- exactly the two phenomena this
    script screens for, so the mask matters here more than anywhere else in
    the family.
    """
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vs = vs.dropna(subset=["observed_at"])
    maxv = vs.groupby("video_id")["views"].transform("max")
    always_zero_mask = maxv == 0
    n_az = int(vs.loc[always_zero_mask, "video_id"].nunique())
    vs = vs.loc[~always_zero_mask].copy()
    sentinel_mask = vs["views"] == 0
    n_sentinel = int(sentinel_mask.sum())
    vs = vs.loc[~sentinel_mask].copy()
    print(f"[zero-sentinel mask] dropped {n_az} always-zero videos and "
          f"{n_sentinel} sentinel views=0 readings (see 20_zero_sentinel.py)")
    return vs


def build_pairs():
    vs = load_video_stats_clean()
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vs = vs.sort_values(["video_id", "observed_at"])
    g = vs.groupby("video_id", sort=False)
    vs["prev_views"] = g["views"].shift(1)
    vs["prev_t"] = g["observed_at"].shift(1)
    pair = vs.dropna(subset=["prev_t"]).copy()
    pair["dt_h"] = (pair["observed_at"] - pair["prev_t"]).dt.total_seconds() / 3600.0
    pair["dviews"] = pair["views"] - pair["prev_views"]
    gaps = load_gaps()
    pair["gap_straddle"] = flag_straddles_gap(pair["prev_t"].values,
                                               pair["observed_at"].values, gaps)
    pair = pair.merge(vids, left_on="video_id", right_on="id", how="left")
    return pair


def part1_ceiling(pair, ch):
    """Delta-views/Delta-t above a per-channel robust MAD ceiling.

    views/hour is heavy-tailed and right-skewed (most pairs are near-zero
    growth; a handful are viral spikes), which makes a MAD computed on the
    raw rate collapse to ~0 and mislabels a huge share of ordinary pairs as
    "impossible". The robust z-score is therefore computed on log1p(rate),
    the standard heavy-tail correction; the ceiling is reported back in
    views/hour for readability. Threshold z>15 on the log scale (~0.15% of
    pairs corpus-wide) rather than the textbook 3.5, chosen so the flagged
    set is a genuinely rare tail, not a fifth of the corpus.
    """
    clean = pair[(~pair["gap_straddle"]) & (pair["dt_h"] > 0) & (pair["dviews"] > 0)].copy()
    clean["rate"] = clean["dviews"] / clean["dt_h"]  # views / hour
    clean["lograte"] = np.log1p(clean["rate"])
    Z_THRESH = 15

    rows = []
    flagged = []
    for cid, g in clean.groupby("channel_id"):
        if len(g) < MIN_N_CHANNEL:
            continue
        z = dk.robust_z(g["lograte"].values)
        med_log = float(np.nanmedian(g["lograte"]))
        mad_log = float(np.nanmedian(np.abs(g["lograte"] - med_log)))
        ceiling = float(np.expm1(med_log + Z_THRESH * mad_log / 0.6745)) if mad_log > 0 else np.nan
        n_viol = int(np.sum(z > Z_THRESH)) if np.isfinite(z).any() else 0
        rows.append({"channel_id": cid, "n_pairs": len(g),
                     "median_rate_views_per_h": float(np.expm1(med_log)),
                     "ceiling_views_per_h": ceiling,
                     "n_ceiling_violations": n_viol,
                     "share_violations": n_viol / len(g)})
        if n_viol:
            v = g.loc[z > Z_THRESH].copy()
            v["robust_z"] = z[z > Z_THRESH]
            flagged.append(v)

    by_ch = pd.DataFrame(rows).merge(ch, left_on="channel_id", right_on="id", how="left")
    by_ch = by_ch.sort_values("n_ceiling_violations", ascending=False)
    by_ch.to_csv(TAB / "jumps_by_channel.csv", index=False)

    viol = pd.concat(flagged, ignore_index=True) if flagged else pd.DataFrame()
    if len(viol):
        viol = viol.merge(ch, left_on="channel_id", right_on="id", how="left",
                           suffixes=("", "_ch"))
        keep = ["video_id", "channel_id", "handle", "prev_t", "observed_at", "dt_h",
                "prev_views", "views", "dviews", "rate", "robust_z", "published_at"]
        viol[keep].to_csv(TAB / "jumps_ceiling_violations.csv", index=False)

    n_channels_tested = len(by_ch)
    n_total_viol = int(by_ch["n_ceiling_violations"].sum())
    print(f"channels tested (n>={MIN_N_CHANNEL} non-gap growth pairs): {n_channels_tested}")
    print(f"pairs tested: {len(clean):,}; ceiling violations "
          f"(robust z>{Z_THRESH} on log1p(rate), within channel): "
          f"{n_total_viol} ({n_total_viol/len(clean):.4%})")
    return clean, by_ch, viol


def part2_staircase(pair):
    """Runs of exactly-constant views followed by a jump."""
    p = pair.sort_values(["video_id", "observed_at"]).copy()
    p["same_as_prev"] = p["dviews"] == 0
    # run id: increments whenever the value changes
    p["run_break"] = (~p["same_as_prev"]) | (p["video_id"] != p["video_id"].shift(1))
    p["run_id"] = p.groupby("video_id")["run_break"].cumsum()

    runs = (p[p["same_as_prev"]]
              .groupby(["video_id", "run_id"])
              .agg(run_len=("dviews", "size"),
                   run_start=("prev_t", "min"),
                   run_end=("observed_at", "max"),
                   flat_views=("views", "first"))
              .reset_index())
    runs = runs[runs["run_len"] >= 2]  # >=2 identical steps -> >=3 identical readings

    # For each flat run, find the jump immediately after it: the next pair row
    # for that video with observed_at == run_end's next sample.
    p_idx = p.set_index(["video_id", "observed_at"])
    cliffs = []
    nxt = p.groupby("video_id").apply(lambda g: g, include_groups=False)  # no-op keep
    grouped = {vid: g.reset_index(drop=True) for vid, g in p.groupby("video_id")}
    for _, r in runs.iterrows():
        g = grouped[r["video_id"]]
        after = g[g["prev_t"] == r["run_end"]]
        if len(after):
            row = after.iloc[0]
            cliffs.append({
                "video_id": r["video_id"], "run_len_samples": int(r["run_len"]) + 1,
                "run_start": r["run_start"], "run_end": r["run_end"],
                "flat_views": r["flat_views"], "flat_duration_h":
                    (r["run_end"] - r["run_start"]).total_seconds() / 3600.0,
                "cliff_dviews": row["dviews"], "cliff_dt_h": row["dt_h"],
                "cliff_gap_straddle": bool(row["gap_straddle"]),
                "channel_id": row["channel_id"], "published_at": row["published_at"],
                "cliff_time": row["observed_at"],
            })
    stair = pd.DataFrame(cliffs)
    stair["rel_step"] = stair["cliff_dviews"] / stair["flat_views"].replace(0, np.nan)
    stair.to_csv(TAB / "staircase_runs.csv", index=False)

    print(f"\nflat runs (>=3 identical consecutive view readings): {len(runs):,}")
    print(f"  of which followed by an observed next sample (cliff measured): {len(stair):,}")
    if len(stair):
        clean_cliff = stair[~stair["cliff_gap_straddle"]]
        print(f"  cliffs NOT touching a flagged gap: {len(clean_cliff):,} "
              f"({len(clean_cliff)/len(stair):.1%})")
        print(f"  median flat duration: {stair['flat_duration_h'].median():.2f} h, "
              f"median cliff step: {stair['cliff_dviews'].median():.0f} views "
              f"({stair['rel_step'].median():.3%} relative)")
        step_summary = stair["cliff_dviews"].describe(percentiles=[.1, .25, .5, .75, .9, .99])
        step_summary.to_csv(TAB / "staircase_step_sizes.csv")
    return stair


def part3_cusum_ewma(ch):
    """Per-channel daily aggregate tracked-view total -> CUSUM & EWMA control charts.

    Blackout days are masked (day-over-day growth set to NaN), not imputed.
    """
    vs = load_video_stats_clean()[["video_id", "observed_at", "views"]]
    vids = dk.load("videos", columns=["id", "channel_id"])
    vs["day"] = vs["observed_at"].dt.floor("D")
    vsd = vs.merge(vids, left_on="video_id", right_on="id", how="left")

    day_min, day_max = vs["day"].min(), vs["day"].max()
    all_days = pd.date_range(day_min, day_max, freq="D", tz="UTC")
    blackout_days = (all_days >= BLACKOUT_START.floor("D")) & (all_days < BLACKOUT_END)

    channel_daily = {}
    feature_rows = []
    for cid, g in vsd.groupby("channel_id"):
        last_per_video_day = (g.sort_values("observed_at")
                                .groupby(["video_id", "day"])["views"].last()
                                .unstack("video_id"))
        last_per_video_day = last_per_video_day.reindex(all_days)
        last_per_video_day = last_per_video_day.ffill()
        total = last_per_video_day.sum(axis=1, min_count=1)
        channel_daily[cid] = total

        growth = total.diff()
        growth_pct = growth / total.shift(1)
        growth_pct = growth_pct.mask(blackout_days | np.roll(blackout_days, 1))

        gv = growth_pct.dropna()
        if len(gv) < MIN_N_CHANNEL:
            continue
        mu, sigma = float(gv.mean()), float(gv.std(ddof=1))
        if sigma == 0 or not np.isfinite(sigma):
            continue
        z = (growth_pct - mu) / sigma
        cusum_pos = np.zeros(len(z))
        cusum_neg = np.zeros(len(z))
        k = 0.5  # allowance, in sigma units (classic Page's CUSUM)
        zz = z.values
        for i in range(1, len(zz)):
            zi = zz[i] if np.isfinite(zz[i]) else 0.0
            cusum_pos[i] = max(0, cusum_pos[i - 1] + zi - k)
            cusum_neg[i] = min(0, cusum_neg[i - 1] + zi + k)
        h = 5.0  # decision interval, sigma units
        n_alarms = int(np.sum((cusum_pos > h) | (cusum_neg < -h)))
        feature_rows.append({"channel_id": cid, "n_days": len(gv), "mean_growth_pct": mu,
                             "sd_growth_pct": sigma, "n_cusum_alarms": n_alarms})

    feat = pd.DataFrame(feature_rows).merge(ch, left_on="channel_id", right_on="id", how="left")
    feat = feat.sort_values("n_cusum_alarms", ascending=False)
    feat.to_csv(TAB / "cusum_alarms_by_channel.csv", index=False)
    print(f"\nCUSUM: {len(feat)} channels with n>={MIN_N_CHANNEL} usable growth-days; "
          f"total alarm-days: {int(feat['n_cusum_alarms'].sum())}")
    return channel_daily, all_days, blackout_days, feat


def fig_ceiling_scatter(clean, by_ch, viol):
    f, ax = dk.fig(w=8.5, h=5.5)
    sample = clean.sample(min(60000, len(clean)), random_state=RNG_SEED)
    ax.scatter(sample["dt_h"], sample["rate"], s=3, alpha=0.12, color=dk.NEUTRAL,
               linewidths=0, label="non-gap growth pairs")
    if len(viol):
        ax.scatter(viol["dt_h"], viol["rate"], s=14, alpha=0.85, color=dk.CRITICAL,
                   linewidths=0, label="robust z>15 on log1p(rate), within its channel")
    ax.set_xscale("log")
    ax.set_yscale("log")
    ax.set_xlabel("dt between samples (hours, log)")
    ax.set_ylabel("views gained per hour (log)")
    ax.set_title("View-rate vs sampling interval — per-channel robust-ceiling violations")
    ax.legend(loc="upper right")
    f.tight_layout()
    dk.save(f, "b_jumps_ceiling_scatter", svg=True,
            title="Delta-views/Delta-t vs sampling interval, ceiling violations highlighted",
            tables=["video_stats", "videos"], script=SCRIPT, n=len(clean),
            date_range=DATE_RANGE, level="forensics", scope="B-monotonicity",
            note="Ceiling = per-channel median + 15 robust-sigma of log1p(views/hour) "
                 "(raw-scale MAD collapses on this heavy-tailed rate), gap-masked "
                 "pairs only, n>=30 channels.")


def fig_lagstep(stair):
    if not len(stair):
        return
    f, ax = dk.fig(w=8, h=5.5)
    ax.scatter(stair["flat_duration_h"], stair["cliff_dviews"], s=10, alpha=0.35,
               color=dk.SERIES[0], linewidths=0)
    ax.set_xscale("log")
    ax.set_yscale("symlog", linthresh=1)
    ax.set_xlabel("flat run duration before the cliff (hours, log)")
    ax.set_ylabel("step size at the cliff (views, symlog)")
    ax.axhline(0, color=dk.GRID, linewidth=0.8)
    ax.set_title("Staircase lag/step plot: flat-run duration vs the jump that ends it")
    f.tight_layout()
    dk.save(f, "b_staircase_lagstep", svg=True,
            title="Lag (flat duration) vs step size at staircase cliffs",
            tables=["video_stats"], script=SCRIPT, n=len(stair), date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity",
            note="A run = >=3 consecutive identical view readings for one video. "
                 "Most points cluster at small positive steps: a cached/batched public "
                 "counter, not an anomaly.")


def fig_cusum_smallmultiples(channel_daily, all_days, blackout_days, feat, ch):
    top = feat.nlargest(8, "n_cusum_alarms")["channel_id"].tolist()
    if len(top) < 8:
        top = (feat.sort_values("n_days", ascending=False)["channel_id"].tolist()[:8])
    f, axes = dk.grid_fig(2, 4, w=3.1, h=2.3, sharex=True)
    axes = axes.ravel()
    handles = ch.set_index("id")["handle"].to_dict()
    for ax, cid in zip(axes, top):
        total = channel_daily[cid]
        growth = total.diff()
        growth_pct = growth / total.shift(1)
        growth_pct = growth_pct.mask(blackout_days | np.roll(blackout_days, 1))
        gv = growth_pct.dropna()
        mu, sigma = gv.mean(), gv.std(ddof=1)
        if not np.isfinite(sigma) or sigma == 0:
            continue
        z = (growth_pct - mu) / sigma
        k, cp, cn = 0.5, 0.0, 0.0
        pos, neg = [], []
        for zi in z.values:
            zi = zi if np.isfinite(zi) else 0.0
            cp = max(0, cp + zi - k)
            cn = min(0, cn + zi + k)
            pos.append(cp)
            neg.append(cn)
        ax.plot(all_days, pos, color=dk.SERIES[1], linewidth=1.0, label="CUSUM+")
        ax.plot(all_days, neg, color=dk.SERIES[0], linewidth=1.0, label="CUSUM-")
        ax.axhline(5, color=dk.WARN, linewidth=0.6, linestyle="--")
        ax.axhline(-5, color=dk.WARN, linewidth=0.6, linestyle="--")
        ax.set_title(handles.get(cid, cid)[:18], fontsize=8)
        ax.tick_params(axis="x", labelrotation=45, labelsize=6)
        ax.tick_params(axis="y", labelsize=6)
    axes[0].legend(fontsize=6, loc="upper left")
    f.suptitle("CUSUM control charts, daily tracked-view growth (top-8 by alarm count)",
                color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.96))
    dk.save(f, "b_cusum_smallmultiples", svg=True,
            title="CUSUM control charts on per-channel daily view growth",
            tables=["video_stats", "videos"], script=SCRIPT,
            n=f"{len(feat)} channels", date_range=DATE_RANGE, level="forensics",
            scope="B-monotonicity",
            note="CUSUM on z-scored day-over-day %% growth of summed tracked views; "
                 "k=0.5 sigma allowance, decision interval h=5 sigma (Page's test). "
                 "Blackout week masked, not imputed.")


def fig_ewma(channel_daily, all_days, blackout_days, feat, ch):
    # single detailed example: the channel with the most CUSUM alarms.
    if not len(feat):
        return
    cid = feat.iloc[0]["channel_id"]
    handle = ch.set_index("id")["handle"].get(cid, cid)
    total = channel_daily[cid]
    growth_pct = total.diff() / total.shift(1)
    growth_pct = growth_pct.mask(blackout_days | np.roll(blackout_days, 1))
    lam = 0.2
    ewma = growth_pct.ewm(alpha=lam, adjust=False).mean()
    mu = growth_pct.dropna().mean()
    sigma = growth_pct.dropna().std(ddof=1)
    se = sigma * np.sqrt(lam / (2 - lam))

    f, ax = dk.fig(w=9, h=4.5)
    ax.plot(all_days, growth_pct * 100, color=dk.NEUTRAL, linewidth=0.7, alpha=0.6,
            label="daily %% growth")
    ax.plot(all_days, ewma * 100, color=dk.SERIES[0], linewidth=1.6, label="EWMA (lambda=0.2)")
    ax.axhline(mu * 100, color=dk.INK3, linewidth=0.8, linestyle=":")
    ax.fill_between(all_days, (mu - 3 * se) * 100, (mu + 3 * se) * 100,
                    color=dk.SERIES[0], alpha=0.12, label="+-3 sigma control band")
    ax.set_ylabel("day-over-day growth of summed tracked views (%)")
    ax.set_title(f"EWMA control chart — {handle} (most CUSUM alarms among tested channels)")
    ax.legend(loc="upper right", fontsize=7)
    f.tight_layout()
    dk.save(f, "b_ewma_control_chart", svg=True,
            title=f"EWMA control chart on {handle} daily tracked-view growth",
            tables=["video_stats", "videos"], script=SCRIPT, n=int(growth_pct.notna().sum()),
            date_range=DATE_RANGE, level="forensics", scope=str(handle),
            note="lambda=0.2, control band = process mean +-3 * EWMA standard error. "
                 "Blackout week masked (no daily sample), not imputed.")


def main():
    ch = dk.channel_map()[["id", "handle", "slug"]]
    pair = build_pairs()
    clean, by_ch, viol = part1_ceiling(pair, ch)
    fig_ceiling_scatter(clean, by_ch, viol)

    stair = part2_staircase(pair)
    fig_lagstep(stair)

    channel_daily, all_days, blackout_days, feat = part3_cusum_ewma(ch)
    fig_cusum_smallmultiples(channel_daily, all_days, blackout_days, feat, ch)
    fig_ewma(channel_daily, all_days, blackout_days, feat, ch)

    print("\ndone.")


if __name__ == "__main__":
    main()
