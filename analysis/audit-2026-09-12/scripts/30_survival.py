"""Family C, part 3: Kaplan-Meier time-to-N-views (PLAN.md Sec.2-C item 5).

Kaplan-Meier implemented directly in numpy (no lifelines, per AGENT_BRIEF.md /
PLAN.md deviations -- it is about 20 lines) with Greenwood-variance CIs.

Left-truncation: archive videos were backfilled at channel onboarding and were
already old (and often already past any sensible view threshold) when first
observed, so "time from publish to N views" is unobservable for them. This
script restricts to videos first observed within 2 days of publish (the
"live-tracked" cohort) -- the population for which the growth curve from ~0
views is actually in the data. That is a hard exclusion, not an
approximation, and it is the great majority of the corpus (see findings.md
for the excluded count).

Right-censoring: a live-tracked video that has not reached N views by its
last observed sample (or by the snapshot export time) is censored at that
time, not treated as a non-event / failure.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_survival.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import dk  # noqa: E402


def _load(name):
    spec = importlib.util.spec_from_file_location(name.replace(".py", ""), HERE / name)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


c30 = _load("30_common.py")
OUT, CACHE = c30.OUT, c30.CACHE
SCRIPT = "scripts/30_survival.py"
EXPORT_TS = pd.Timestamp(dk.EXPORT_TS)

LIVE_TRACKED_MAX_GAP_DAYS = 2.0   # first_seen_at - published_at
N_THRESHOLDS = [1_000, 10_000, 100_000]
MIN_N_GROUP = 15     # gate: KM curve per group needs >=15 videos
MIN_N_CHANNEL = 8    # gate: KM curve per channel needs >=8 videos


def build_live_tracked_cohort(v):
    v = v.copy()
    gap_days = (v["first_seen_at"] - v["published_at"]).dt.total_seconds() / 86400.0
    live = v[(gap_days >= -0.1) & (gap_days <= LIVE_TRACKED_MAX_GAP_DAYS)].copy()
    return live, len(v), len(live)


def event_times_for_threshold(live, vs_by_video, n_thresh):
    """For each live-tracked video: (time_days, event) for crossing n_thresh views.

    time is measured from published_at. event=True if observed to cross
    n_thresh within the tracked window; False (censored) otherwise, at the
    last observed sample time (gap-masked samples only).
    """
    rows = []
    for _, r in live.iterrows():
        g = vs_by_video.get(r["id"])
        if g is None or not len(g):
            continue
        g = g.sort_values("observed_at")
        keep = ~c30.in_any_gap(g["observed_at"])
        g = g[keep]
        if not len(g):
            continue
        crossed = g[g["views"] >= n_thresh]
        pub = r["published_at"]
        if len(crossed):
            t0 = crossed["observed_at"].iloc[0]
            # linear-interpolate between the sample before and the crossing sample,
            # for a less coarse event time than "whenever we happened to poll".
            before = g[g["observed_at"] < t0]
            if len(before) and before["views"].iloc[-1] < n_thresh:
                t_before, v_before = before["observed_at"].iloc[-1], before["views"].iloc[-1]
                v_after = crossed["views"].iloc[0]
                frac = (n_thresh - v_before) / (v_after - v_before) if v_after > v_before else 0.0
                t_event = t_before + frac * (t0 - t_before)
            else:
                t_event = t0
            t_days = (t_event - pub).total_seconds() / 86400.0
            rows.append((r["id"], r["channel_id"], max(t_days, 0.0), True))
        else:
            t_last = g["observed_at"].iloc[-1]
            t_days = (t_last - pub).total_seconds() / 86400.0
            rows.append((r["id"], r["channel_id"], max(t_days, 0.0), False))
    return pd.DataFrame(rows, columns=["video_id", "channel_id", "time_days", "event"])


def km_curve(time_days, event):
    """Kaplan-Meier estimator with Greenwood-variance CI. ~20 lines, per brief.

    Returns a DataFrame indexed by event time with survival S(t)=P(T>t),
    its Greenwood SE, and reach-probability 1-S(t) with a 95% CI.
    """
    t = np.asarray(time_days, float)
    e = np.asarray(event, bool)
    order = np.argsort(t)
    t, e = t[order], e[order]
    event_times = np.unique(t[e])
    S, var_sum = 1.0, 0.0
    out = []
    for et in event_times:
        at_risk = int(np.sum(t >= et))
        d = int(np.sum((t == et) & e))
        if at_risk == 0 or d == 0:
            continue
        S *= (1 - d / at_risk)
        if at_risk > d:
            var_sum += d / (at_risk * (at_risk - d))
        se = S * np.sqrt(var_sum)
        out.append((et, S, se, at_risk, d))
    df = pd.DataFrame(out, columns=["time_days", "survival", "se", "at_risk", "events"])
    if not len(df):
        return df
    df["reach_prob"] = 1 - df["survival"]
    df["reach_lo"] = np.clip(1 - np.minimum(df["survival"] + 1.96 * df["se"], 1), 0, 1)
    df["reach_hi"] = np.clip(1 - np.maximum(df["survival"] - 1.96 * df["se"], 0), 0, 1)
    return df


def plot_km(ax, df, label, color, n_total, n_events):
    if not len(df):
        return
    x = np.concatenate([[0], df["time_days"].values])
    y = np.concatenate([[0], df["reach_prob"].values])
    lo = np.concatenate([[0], df["reach_lo"].values])
    hi = np.concatenate([[0], df["reach_hi"].values])
    ax.step(x, y, where="post", color=color, lw=1.6,
            label=f"{label} (n={n_total}, events={n_events})")
    ax.fill_between(x, lo, hi, step="post", color=color, alpha=0.15, lw=0)


def fig_km_global(events_by_thresh):
    f, ax = dk.fig(8, 5.2)
    for i, (n_thresh, ev) in enumerate(events_by_thresh.items()):
        if len(ev) < MIN_N_GROUP:
            print(f"KM global N={n_thresh}: n too small")
            continue
        df = km_curve(ev["time_days"], ev["event"])
        plot_km(ax, df, f"{n_thresh:,} views", dk.SERIES[i], len(ev), int(ev["event"].sum()))
    ax.set_xlabel("days since publish")
    ax.set_ylabel("share of videos that reached N views")
    ax.set_ylim(0, 1)
    ax.set_xscale("symlog", linthresh=1)
    ax.set_xlim(0, None)
    ax.set_title("Kaplan-Meier: time to N views, live-tracked cohort "
                 "(shaded = Greenwood 95% CI)")
    ax.legend(loc="lower right")
    f.tight_layout()
    ns = {k: len(v) for k, v in events_by_thresh.items()}
    return dk.save(f, "c_km_global_time_to_n_views",
                    title="Kaplan-Meier time-to-N-views, global",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=str(ns), date_range=c30.DATE_RANGE, level="global",
                    note="restricted to the live-tracked cohort (first_seen_at within "
                         f"{LIVE_TRACKED_MAX_GAP_DAYS:.0f}d of publish); right-censored at "
                         "last gap-masked observation.")


def fig_km_by_group(ev1000, groups_wide):
    d = ev1000.merge(groups_wide[["channel_id", "grp_size"]], on="channel_id", how="left")
    f, ax = dk.fig(8, 5.2)
    order = ["size_under3k", "size_3k_10k", "size_10k_30k", "size_30k_100k", "size_over100k"]
    i = 0
    any_plotted = False
    for grp in order:
        g = d[d["grp_size"] == grp]
        if len(g) < MIN_N_GROUP:
            print(f"KM by grp_size {grp}: n too small ({len(g)})")
            continue
        df = km_curve(g["time_days"], g["event"])
        plot_km(ax, df, grp, dk.SERIES[i % len(dk.SERIES)], len(g), int(g["event"].sum()))
        i += 1
        any_plotted = True
    if not any_plotted:
        print("KM by grp_size: nothing met the gate")
        return None
    ax.set_xlabel("days since publish")
    ax.set_ylabel("share of videos that reached 1,000 views")
    ax.set_ylim(0, 1)
    ax.set_xscale("symlog", linthresh=1)
    ax.set_xlim(0, None)
    ax.set_title("Kaplan-Meier: time to 1,000 views by subscriber-size bracket "
                 "(shaded = Greenwood 95% CI)")
    ax.legend(loc="lower right", fontsize=7)
    f.tight_layout()
    return dk.save(f, "c_km_by_size_bracket",
                    title="Kaplan-Meier time-to-1000-views by channel size bracket",
                    tables=["video_stats", "videos", "channels"], script=SCRIPT,
                    n=f"{len(d)} videos across {i} brackets (gate >={MIN_N_GROUP}/bracket)",
                    date_range=c30.DATE_RANGE, level="group", scope="grp_size")


def fig_km_smallmultiples_channel(ev1000, ch_map):
    d = ev1000.merge(ch_map[["id", "slug"]].rename(columns={"id": "channel_id"}),
                      on="channel_id", how="left")
    counts = d.groupby("slug").size().sort_values(ascending=False)
    chans = counts[counts >= MIN_N_CHANNEL].index.tolist()
    if len(chans) < 4:
        print("KM per-channel small multiples: n too small")
        return None
    chans = chans[:12]
    ncols = 4
    nrows = int(np.ceil(len(chans) / ncols))
    f, axes = dk.grid_fig(nrows, ncols, w=2.5, h=2.1)
    for ax, slug in zip(axes.flat, chans):
        g = d[d["slug"] == slug]
        df = km_curve(g["time_days"], g["event"])
        x = np.concatenate([[0], df["time_days"].values]) if len(df) else np.array([0])
        y = np.concatenate([[0], df["reach_prob"].values]) if len(df) else np.array([0])
        ax.step(x, y, where="post", color=dk.SERIES[0], lw=1.3)
        ax.set_ylim(0, 1)
        ax.set_title(f"{slug} (n={len(g)})", fontsize=6.8, color=dk.INK2)
        ax.tick_params(labelsize=5.5)
    for ax in axes.flat[len(chans):]:
        ax.axis("off")
    f.suptitle("Kaplan-Meier, time to 1,000 views, per channel (small multiples)",
               color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.95])
    return dk.save(f, "c_km_smallmultiples_channel",
                    title="Kaplan-Meier time-to-1000-views per channel",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=f"{len(chans)} channels (gate >={MIN_N_CHANNEL} live-tracked videos)",
                    date_range=c30.DATE_RANGE, level="channel")


def main():
    v = c30.load_video_meta()
    live, n_total, n_live = build_live_tracked_cohort(v)
    print(f"live-tracked cohort: {n_live} / {n_total} videos "
          f"(first_seen_at within {LIVE_TRACKED_MAX_GAP_DAYS:.0f}d of publish)")
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"]).dropna(
        subset=["observed_at", "views"])
    vs_by_video = {vid: g for vid, g in vs.groupby("video_id", sort=False)}

    events_by_thresh = {}
    for n_thresh in N_THRESHOLDS:
        ev = event_times_for_threshold(live, vs_by_video, n_thresh)
        events_by_thresh[n_thresh] = ev
        ev.to_parquet(CACHE / f"km_events_{n_thresh}.parquet", index=False)
        print(f"  N={n_thresh}: {len(ev)} videos, {int(ev['event'].sum())} events "
              f"({ev['event'].mean():.1%} reached), {len(ev) - int(ev['event'].sum())} censored")

    fig_km_global(events_by_thresh)
    groups_wide = c30.load_groups_wide()
    fig_km_by_group(events_by_thresh[1_000], groups_wide)
    fig_km_smallmultiples_channel(events_by_thresh[1_000], dk.channel_map())
    print("survival analysis done.")


if __name__ == "__main__":
    main()
