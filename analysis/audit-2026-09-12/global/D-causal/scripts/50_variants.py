"""D-causal 50_variants.py -- PLAN.md S2-D.3: video_variants A/B uplift.

The genuine natural experiment in this schema: YouTube's "Test & Compare" deals
competing title+thumbnail bundles to anonymous clients at random, and our
anonymous poller logs every bundle it is served in `video_variants`. This
reconstructs the same test set apps/api/src/ab-tests.ts builds for the kiosk
"A/B-Tests" page, then does three things ab-tests.ts does not:
  1. a population-level pooled uplift estimate across every decided test, with
     a bootstrap CI (ab-tests.ts reports one before/after number per video,
     with no CI and no significance test);
  2. an explicit significance read on "did the surviving bundle's velocity
     really change, or is this noise" at the population level;
  3. everything phrased as an audience effect (clicks/watch time), never as
     the platform choosing a winner -- see the house rule in AGENT_BRIEF.md.

[quasi-experimental] throughout: assignment (which bundle a given poll saw) is
randomised by YouTube, not by us, but we do not control it and only observe
what survived.

Figure: d_ab_uplift_per_test.png -- dot-and-whisker of the pre/post-collapse
velocity change for every decided test with a computable window.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/D-causal/scripts/50_variants.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
DATA = OUT / "data"
DATA.mkdir(parents=True, exist_ok=True)
AUDIT_SCRIPTS = OUT.parent.parent / "scripts"
sys.path.insert(0, str(AUDIT_SCRIPTS))
import dk  # noqa: E402

SCRIPT = "global/D-causal/scripts/50_variants.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = 20260912

# Mirrors apps/api/src/ab-tests.ts's constants exactly.
MIN_OBSERVATIONS = 6
MAX_VARIANT_ROWS = 12
RUNNING_WINDOW_H = 48
COLLAPSE_MARGIN_H = 24
VELOCITY_WINDOW_H = 72
VELOCITY_MIN_SPAN_H = 8
OVERLAP_MIN = pd.Timedelta(minutes=30)


def window_vph(series: pd.DataFrame, from_ts, to_ts, min_span_h) -> float | None:
    """views/hour between the first and last sample inside [from_ts, to_ts].
    Direct port of windowVph() in ab-tests.ts."""
    win = series[(series["observed_at"] >= from_ts) & (series["observed_at"] <= to_ts)]
    if len(win) < 2:
        return None
    first, last = win.iloc[0], win.iloc[-1]
    span_h = (last["observed_at"] - first["observed_at"]).total_seconds() / 3600.0
    if span_h < min_span_h:
        return None
    return (last["views"] - first["views"]) / span_h


def build_tests():
    vv = dk.load("video_variants")
    vt = dk.load("video_titles", columns=["id", "video_id", "title"]).rename(
        columns={"id": "title_id"})
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    ch = dk.channel_map()[["id", "slug", "handle", "title"]].rename(
        columns={"title": "channel_title"})

    g = vv.groupby("video_id").agg(n_distinct_thumb=("thumbnail_id", "nunique"),
                                    n_rows=("thumbnail_id", "size"),
                                    obs_sum=("observation_n", "sum"))
    eligible = g[(g["n_distinct_thumb"] >= 2) & (g["n_rows"] <= MAX_VARIANT_ROWS) &
                 (g["obs_sum"] >= MIN_OBSERVATIONS)].index
    vve = vv[vv["video_id"].isin(eligible)]

    byvar = vve.groupby(["video_id", "thumbnail_id"]).agg(
        observation_n=("observation_n", "sum"),
        first_seen_at=("first_seen_at", "min"),
        last_seen_at=("last_seen_at", "max"),
    ).reset_index()
    rep_title = (vve.sort_values("observation_n", ascending=False)
                 .drop_duplicates(["video_id", "thumbnail_id"])[
                     ["video_id", "thumbnail_id", "title_id"]])
    byvar = byvar.merge(rep_title, on=["video_id", "thumbnail_id"], how="left")
    byvar = byvar.merge(vt[["title_id", "title"]], on="title_id", how="left")

    now = pd.Timestamp(dk.EXPORT_TS)
    tests = []
    for vid, grp in byvar.groupby("video_id"):
        variants = grp.to_dict("records")
        if len(variants) < 2:
            continue
        rotated = any(
            (min(a["last_seen_at"], b["last_seen_at"]) -
             max(a["first_seen_at"], b["first_seen_at"])) >= OVERLAP_MIN
            for i, a in enumerate(variants) for b in variants[i + 1:]
        )
        if not rotated:
            continue
        last_seens = sorted((v["last_seen_at"] for v in variants), reverse=True)
        last_obs, runner_up_last = last_seens[0], last_seens[1]
        test_start = min(v["first_seen_at"] for v in variants)
        total_obs = sum(v["observation_n"] for v in variants)
        if now - runner_up_last < pd.Timedelta(hours=RUNNING_WINDOW_H):
            status, test_end = "running", last_obs
            winner = max(variants, key=lambda v: v["observation_n"])
        elif (last_obs - runner_up_last) > pd.Timedelta(hours=COLLAPSE_MARGIN_H):
            status, test_end = "decided", runner_up_last
            winner = max(variants, key=lambda v: v["last_seen_at"])
        else:
            status, test_end = "faded", last_obs
            winner = max(variants, key=lambda v: v["observation_n"])
        tests.append(dict(video_id=vid, status=status, test_start=test_start,
                           test_end=test_end, n_variants=len(variants),
                           total_observations=total_obs,
                           winner_thumbnail_id=winner["thumbnail_id"],
                           winner_title=winner["title"],
                           winner_share=winner["observation_n"] / total_obs))
    tdf = pd.DataFrame(tests).merge(vids, left_on="video_id", right_on="id", how="left")
    tdf = tdf.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    return tdf


def compute_velocity(tdf):
    decided = tdf[tdf["status"] == "decided"].copy()
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vs = vs.dropna(subset=["observed_at", "views"]).sort_values(["video_id", "observed_at"])
    win = pd.Timedelta(hours=VELOCITY_WINDOW_H)
    rows = []
    for _, t in decided.iterrows():
        s = vs[vs["video_id"] == t["video_id"]]
        if len(s) < 4:
            continue
        before = window_vph(s, t["test_end"] - win, t["test_end"], VELOCITY_MIN_SPAN_H)
        after = window_vph(s, t["test_end"], t["test_end"] + win, VELOCITY_MIN_SPAN_H)
        if before is None or after is None or before <= 0:
            continue
        rows.append(dict(video_id=t["video_id"], handle=t["handle"],
                          winner_title=t["winner_title"], before_vph=before,
                          after_vph=after, uplift_pct=(after - before) / before * 100,
                          winner_share=t["winner_share"],
                          total_observations=t["total_observations"]))
    return pd.DataFrame(rows)


def bootstrap_pooled(vel, B=5000, seed=SEED):
    x = vel["uplift_pct"].to_numpy()
    n = len(x)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(B, n))
    means = x[idx].mean(axis=1)
    medians = np.median(x[idx], axis=1)
    pos_share = (x[idx] > 0).mean(axis=1)
    def ci(a):
        return float(np.mean(a)), float(np.percentile(a, 2.5)), float(np.percentile(a, 97.5))
    return dict(mean=ci(means), median=ci(medians), pos_share=ci(pos_share), n=n,
                point_mean=float(np.mean(x)), point_median=float(np.median(x)),
                point_pos_share=float(np.mean(x > 0)))


def fig_ab_uplift(vel):
    if vel.empty:
        print("d_ab_uplift_per_test: no decided tests with a computable window -- skipped")
        return
    x = vel["uplift_pct"].clip(-100, 200)  # a handful of >200% outliers would flatten the histogram
    fig, ax = dk.fig(7.5, 5.0)
    ax.hist(x, bins=30, color=dk.SERIES_ALLPAIRS[0], alpha=0.85)
    ax.axvline(0, color=dk.INK2, lw=1.2, ls="--", label="no change")
    med = float(vel["uplift_pct"].median())
    ax.axvline(med, color=dk.SERIES_ALLPAIRS[1], lw=1.6,
               label=f"median = {med:+.0f}%")
    ax.set_xlabel("view-rate change after the rotation collapsed (%, views/hour, clipped to [-100,200])")
    ax.set_ylabel("decided tests (n)")
    ax.set_title(f"Per-test velocity change around {len(vel)} decided A/B collapses "
                 "(surviving bundle vs. the mixed-rotation baseline)")
    ax.legend(fontsize=8)
    dk.save(fig, "d_ab_uplift_per_test",
            title="View-rate change (views/hour) before vs. after each decided "
                  "video_variants rotation collapsed to one surviving bundle",
            tables=["video_variants", "video_stats", "video_titles"], script=SCRIPT,
            n=len(vel), date_range=DATE_RANGE, level="global",
            note="The audience decided which bundle kept getting served (clicks/watch "
                 "time) -- YouTube's Ausspielung only followed that signal. "
                 "[quasi-experimental]")


if __name__ == "__main__":
    tdf = build_tests()
    tdf.to_csv(DATA / "50_ab_tests.csv", index=False)
    counts = tdf["status"].value_counts()
    print(f"A/B test set: {len(tdf)} rotating-variant tests "
          f"({', '.join(f'{k}={v}' for k, v in counts.items())})")

    vel = compute_velocity(tdf)
    vel.to_csv(DATA / "50_ab_velocity.csv", index=False)
    print(f"decided tests with a computable before/after velocity window: {len(vel)} "
          f"(of {int(counts.get('decided', 0))} decided)")

    if len(vel) >= 5:
        boot = bootstrap_pooled(vel)
        print(f"pooled uplift (n={boot['n']} tests, B=5000 bootstrap over tests):")
        print(f"  mean uplift   = {boot['point_mean']:+.1f}%  "
              f"95% CI [{boot['mean'][1]:+.1f}, {boot['mean'][2]:+.1f}]")
        print(f"  median uplift = {boot['point_median']:+.1f}%  "
              f"95% CI [{boot['median'][1]:+.1f}, {boot['median'][2]:+.1f}]")
        print(f"  share of tests with a positive uplift = {boot['point_pos_share']:.0%}  "
              f"95% CI [{boot['pos_share'][1]:.0%}, {boot['pos_share'][2]:.0%}]")
        pd.DataFrame([boot]).to_csv(DATA / "50_ab_pooled_uplift.csv", index=False)
    else:
        print(f"n too small for a pooled bootstrap ({len(vel)} < 5 decided tests "
              "with a computable window)")

    fig_ab_uplift(vel)
    print("done")
