"""D-causal 50_its_did.py -- PLAN.md S2-D.5/6: interrupted time series around
title edits (with a matched-control check on reverse causation), and a
difference-in-differences around the IFA-week upload spike (2026-09-03..09).

Part 1 -- title-edit ITS [observational+controls]
  Creators may edit a title *because* a video is underperforming -- the classic
  reverse-causation trap. We do not just report the before/after velocity
  change; for every edited video we draw a matched-control sample of
  never-edited videos at the *same relative age*, compute their velocity
  change over the same-length window with no edit involved, and report the
  edited video's *excess* change over that counterfactual, plus whether
  edited videos were already trailing their matched peers before the edit
  (the direct reverse-causation test).

Part 2 -- difference-in-differences [observational+controls]
  Upload volume jumps corpus-wide 2026-09-03..09 (10-20/day baseline -> up to
  98/day) -- consistent with IFA Berlin, the trade show this corpus's
  German smart-home/tech niche would cover. Channels that visibly ramped up
  uploads that week ("treated") vs channels that did not ("control") give a
  real, data-driven DiD design: did visible participation buy a differential
  audience bump, corpus-wide, right at a real calendar event?

Figures: d_its_matched_control.png, d_did_ifa_week.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/D-causal/scripts/50_its_did.py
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

SCRIPT = "global/D-causal/scripts/50_its_did.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SEED = 20260912
WIN_H = 72
MIN_SPAN_H = 8


# ------------------------------------------------------- fast windowed VPH

class VphIndex:
    """O(log n) views/hour lookups per video, built once from video_stats."""

    def __init__(self, vs: pd.DataFrame):
        vs = vs.dropna(subset=["observed_at", "views"]).sort_values(
            ["video_id", "observed_at"]).reset_index(drop=True)
        codes, uniq = pd.factorize(vs["video_id"], sort=True)
        self.uniq = uniq
        self.index = {v: i for i, v in enumerate(uniq)}
        self.bounds = np.searchsorted(codes, np.arange(len(uniq) + 1))
        self.t = vs["observed_at"].to_numpy("datetime64[ns]").view("int64")
        self.v = vs["views"].to_numpy(dtype=float)

    def vph(self, video_id, from_ts, to_ts, min_span_h=MIN_SPAN_H):
        i = self.index.get(video_id)
        if i is None:
            return None
        lo, hi = self.bounds[i], self.bounds[i + 1]
        if hi - lo < 2:
            return None
        t, v = self.t[lo:hi], self.v[lo:hi]
        f_ns = np.datetime64(pd.Timestamp(from_ts)).astype("datetime64[ns]").view("int64")
        to_ns = np.datetime64(pd.Timestamp(to_ts)).astype("datetime64[ns]").view("int64")
        l = np.searchsorted(t, f_ns, side="left")
        r = np.searchsorted(t, to_ns, side="right")
        if r - l < 2:
            return None
        span_h = (t[r - 1] - t[l]) / 3.6e12
        if span_h < min_span_h:
            return None
        return (v[r - 1] - v[l]) / span_h

    def before_after(self, video_id, ref_ts, win_h=WIN_H, min_span_h=MIN_SPAN_H):
        win = pd.Timedelta(hours=win_h)
        b = self.vph(video_id, pd.Timestamp(ref_ts) - win, ref_ts, min_span_h)
        a = self.vph(video_id, ref_ts, pd.Timestamp(ref_ts) + win, min_span_h)
        return b, a


# --------------------------------------------------------------- part 1: ITS

def run_its(vph: VphIndex, vids: pd.DataFrame):
    vt = dk.load("video_titles", columns=["video_id", "first_seen_at"])
    n_titles = vt.groupby("video_id").size()
    edited_ids = n_titles[n_titles > 1].index
    never_edited_ids = n_titles[n_titles == 1].index

    first_edit = (vt[vt["video_id"].isin(edited_ids)]
                  .sort_values(["video_id", "first_seen_at"])
                  .groupby("video_id").nth(1)  # the 2nd title row = the edit
                  .set_index("video_id")["first_seen_at"])

    pub = vids.set_index("id")["published_at"]
    never_edited_pub = pub.reindex(never_edited_ids).dropna()
    control_ids = never_edited_pub.index.to_numpy()
    control_pub = never_edited_pub.to_numpy()

    rng = np.random.default_rng(SEED)
    rows = []
    for vid, edit_ts in first_edit.items():
        if vid not in pub.index or pd.isna(pub[vid]):
            continue
        before, after = vph.before_after(vid, edit_ts)
        if before is None or after is None or before <= 0:
            continue
        age_days = (edit_ts - pub[vid]).total_seconds() / 86400.0
        if age_days < 0:
            continue
        # Matched controls: never-edited videos evaluated at the SAME relative
        # age (their own published_at + age_days), so "no edit happened" is
        # compared like-for-like against the video's own maturity, not
        # calendar time.
        cand_idx = rng.choice(len(control_ids), size=min(200, len(control_ids)), replace=False)
        c_before, c_after = [], []
        for ci in cand_idx:
            ref = control_pub[ci] + pd.Timedelta(days=age_days)
            if ref > pd.Timestamp(dk.EXPORT_TS) - pd.Timedelta(hours=WIN_H):
                continue
            cb, ca = vph.before_after(control_ids[ci], ref)
            if cb is not None and ca is not None and cb > 0:
                c_before.append(cb)
                c_after.append(ca)
            if len(c_before) >= 8:
                break
        row = dict(video_id=vid, edit_at=edit_ts, age_days_at_edit=age_days,
                   before_vph=before, after_vph=after, ratio=after / before,
                   n_matched_controls=len(c_before),
                   control_ratio_median=np.nan, control_before_median=np.nan,
                   excess_log_ratio=np.nan)
        # Every video with its OWN computable before/after window is kept (the
        # "raw ITS" set, no control); the matched-control excess is only filled
        # in -- and only used for the population CI -- when >=3 age-matched
        # never-edited videos also had a computable window at that same
        # relative age. Most edited videos fail this second, stricter
        # requirement (archive videos backfilled at onboarding often have no
        # coverage at the exact matched calendar moment), so the matched-control
        # N is much smaller than the raw N -- both are reported, not just the
        # larger one.
        if len(c_before) >= 3:
            c_before, c_after = np.array(c_before), np.array(c_after)
            ctrl_ratio_median = float(np.median(c_after / c_before))
            # A control whose views stayed flat for the whole "after" window (a
            # stale archive video that happened to get zero growth) gives a
            # ratio of 0 and log(0) = -inf. Treated the same as "no match found"
            # rather than letting one degenerate control poison the excess stat.
            if ctrl_ratio_median > 0 and after > 0:
                row["control_ratio_median"] = ctrl_ratio_median
                row["control_before_median"] = float(np.median(c_before))
                row["excess_log_ratio"] = float(np.log(after / before) - np.log(ctrl_ratio_median))
        rows.append(row)
    return pd.DataFrame(rows)


def bootstrap_mean(x, B=5000, seed=SEED):
    x = np.asarray(x, dtype=float)
    n = len(x)
    if n < 10:
        return None
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(B, n))
    means = x[idx].mean(axis=1)
    return dict(point=float(x.mean()), lo=float(np.percentile(means, 2.5)),
                hi=float(np.percentile(means, 97.5)), n=n)


def fig_its(its: pd.DataFrame):
    matched = its.dropna(subset=["excess_log_ratio"])
    if len(matched) < 10:
        print("d_its_matched_control: n too small -- skipped")
        return
    fig, axes = dk.grid_fig(1, 2, w=4.4, h=4.2)
    fig.subplots_adjust(top=0.82, bottom=0.14, wspace=0.45)
    ax = axes[0]
    lr_edit = np.log(matched["ratio"])
    lr_ctrl = np.log(matched["control_ratio_median"])
    parts = ax.violinplot([lr_ctrl, lr_edit], showextrema=False, showmedians=True)
    for pc, col in zip(parts["bodies"], dk.SERIES_ALLPAIRS[:2]):
        pc.set_facecolor(col)
        pc.set_alpha(0.55)
    parts["cmedians"].set_color(dk.INK)
    ax.axhline(0, color=dk.GRID, lw=1.0)
    ax.set_xticks([1, 2])
    ax.set_xticklabels(["matched controls\n(no edit)", "edited videos"])
    ax.set_ylabel("log(after-VPH / before-VPH), 72h windows")
    ax.set_title("Raw velocity ratio")

    ax2 = axes[1]
    excess = matched["excess_log_ratio"].to_numpy()
    boot = bootstrap_mean(excess)
    ax2.hist(excess, bins=max(8, len(matched) // 3), color=dk.SERIES_ALLPAIRS[0], alpha=0.85)
    ax2.axvline(0, color=dk.INK2, lw=1.2, ls="--", label="no excess vs. matched controls")
    if boot:
        ax2.axvline(boot["point"], color=dk.SERIES_ALLPAIRS[1], lw=1.4,
                    label=f"mean excess = {boot['point']:+.2f} "
                          f"[{boot['lo']:+.2f}, {boot['hi']:+.2f}]")
    ax2.set_xlabel("excess log-ratio vs. matched controls")
    ax2.set_ylabel("edited videos (n)")
    ax2.set_title("Excess vs. matched baseline")
    ax2.legend(fontsize=7)
    fig.suptitle(f"Title edits: reverse-causation check via matched controls "
                 f"(n={len(matched)} of {len(its)} edited videos with an own computable window)",
                 color=dk.INK, fontsize=10, x=0.02, y=0.98, ha="left")
    dk.save(fig, "d_its_matched_control",
            title="Interrupted time series around title edits vs. age-matched "
                  "never-edited controls",
            tables=["video_titles", "video_stats", "videos"], script=SCRIPT, n=len(matched),
            date_range=DATE_RANGE, level="global",
            note=f"Of 715 title-edited videos, {len(its)} have a computable own 72h "
                 f"before/after window and {len(matched)} of those also matched >=3 "
                 "age-matched never-edited controls -- most archive videos lack coverage at "
                 "the exact matched calendar moment. Cannot fully separate the two causal "
                 "directions (edit boosts the video vs. a declining video prompts an edit) "
                 "from observational data alone. [observational+controls]")


# --------------------------------------------------------------- part 2: DiD

def run_did(vids: pd.DataFrame):
    cf = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    pre_start, pre_end = pd.Timestamp("2026-08-27", tz="UTC"), pd.Timestamp("2026-09-03", tz="UTC")
    evt_start, evt_end = pd.Timestamp("2026-09-03", tz="UTC"), pd.Timestamp("2026-09-10", tz="UTC")
    event = vids[(vids["published_at"] >= evt_start) & (vids["published_at"] < evt_end)]
    ev_cnt = event.groupby("channel_id").size().rename("event_uploads")
    cf2 = cf.merge(ev_cnt, on="channel_id", how="left")
    cf2["event_uploads"] = cf2["event_uploads"].fillna(0)
    cf2["baseline_weekly"] = cf2["uploads_per_week"].clip(lower=0.1)
    cf2["ratio"] = cf2["event_uploads"] / cf2["baseline_weekly"]
    cf2["treated"] = cf2["ratio"] >= 2.0

    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vs = vs.dropna(subset=["observed_at", "views"])
    lo_bound = pre_start - pd.Timedelta(days=3)
    vs = vs[(vs["observed_at"] >= lo_bound) & (vs["observed_at"] < evt_end + pd.Timedelta(days=1))]
    vs = vs.merge(vids[["id", "channel_id"]], left_on="video_id", right_on="id", how="left")
    vs["day"] = vs["observed_at"].dt.floor("D")
    daily_last = (vs.sort_values(["video_id", "observed_at"])
                  .groupby(["video_id", "day"])["views"].last().reset_index())
    piv = daily_last.pivot(index="video_id", columns="day", values="views")
    full_days = pd.date_range(lo_bound.floor("D"), evt_end - pd.Timedelta(days=1), freq="D", tz="UTC")
    piv = piv.reindex(columns=full_days).ffill(axis=1)
    piv["channel_id"] = vids.set_index("id")["channel_id"].reindex(piv.index).to_numpy()
    chan_daily = piv.groupby("channel_id").sum(numeric_only=True)
    chan_incr = chan_daily.diff(axis=1)

    pre_days = pd.date_range(pre_start, pre_end - pd.Timedelta(days=1), freq="D", tz="UTC")
    evt_days = pd.date_range(evt_start, evt_end - pd.Timedelta(days=1), freq="D", tz="UTC")
    pre_days = [d for d in pre_days if d in chan_incr.columns]
    evt_days = [d for d in evt_days if d in chan_incr.columns]

    out = pd.DataFrame({
        "channel_id": chan_incr.index,
        "pre_mean_daily_views": chan_incr[pre_days].mean(axis=1).to_numpy(),
        "event_mean_daily_views": chan_incr[evt_days].mean(axis=1).to_numpy(),
    }).merge(cf2[["channel_id", "handle", "treated", "ratio", "event_uploads",
                  "uploads_per_week"]], on="channel_id", how="left")
    out["delta"] = out["event_mean_daily_views"] - out["pre_mean_daily_views"]
    out = out.dropna(subset=["pre_mean_daily_views", "event_mean_daily_views"])
    return out


def did_estimate(out, B=5000, seed=SEED):
    t = out.loc[out["treated"], "delta"].to_numpy()
    c = out.loc[~out["treated"], "delta"].to_numpy()
    point = float(t.mean() - c.mean())
    rng = np.random.default_rng(seed)
    reps = np.empty(B)
    for b in range(B):
        tb = t[rng.integers(0, len(t), len(t))]
        cb = c[rng.integers(0, len(c), len(c))]
        reps[b] = tb.mean() - cb.mean()
    lo, hi = np.percentile(reps, [2.5, 97.5])
    return dict(point=point, lo=float(lo), hi=float(hi), n_treated=len(t), n_control=len(c))


def fig_did(out, est):
    fig, ax = dk.fig(7.5, 5.0)
    for treated, label, color in [(True, "treated (ramped up uploads for the event)", dk.SERIES_ALLPAIRS[0]),
                                   (False, "control (normal cadence)", dk.NEUTRAL)]:
        sub = out[out["treated"] == treated]
        xs = np.random.default_rng(SEED).normal(0 if treated else 1, 0.05, size=len(sub))
        ax.scatter(xs, sub["delta"], color=color, alpha=0.8, s=26,
                   label=f"{label} (n={len(sub)})")
    ax.axhline(0, color=dk.GRID, lw=1.0)
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["treated", "control"])
    ax.set_ylabel("event-week minus pre-week mean daily channel views")
    ax.set_title(f"DiD around the Sept 3-9 upload spike: "
                 f"{est['point']:+,.0f} views/day [{est['lo']:+,.0f}, {est['hi']:+,.0f}]")
    ax.legend(fontsize=7.5, loc="upper right")
    dk.save(fig, "d_did_ifa_week",
            title="Difference-in-differences: channels that ramped up uploads during the "
                  "Sept 3-9 corpus-wide upload spike vs. channels that did not",
            tables=["video_stats", "videos"], script=SCRIPT,
            n=f"{est['n_treated']} treated / {est['n_control']} control channels",
            date_range="2026-08-27..2026-09-09", level="global",
            note="Treated = event-week uploads >=2x the channel's own baseline weekly rate "
                 "(12/47 channels); a corpus-wide upload jump this size and season is "
                 "consistent with IFA Berlin coverage but that attribution is not verified "
                 "against an external event calendar. [observational+controls]")


if __name__ == "__main__":
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vph = VphIndex(vs)

    its = run_its(vph, vids)
    its.to_csv(DATA / "50_its_title_edits.csv", index=False)
    matched = its.dropna(subset=["excess_log_ratio"])
    print(f"ITS: {len(its)} edited videos with a computable own before/after window "
          f"(raw set, no control) out of 715 total title-edited videos; "
          f"{len(matched)} of those also matched >=3 age-matched never-edited controls")
    if len(matched) >= 10:
        boot_excess = bootstrap_mean(matched["excess_log_ratio"])
        print(f"  mean excess log-ratio vs. matched controls = {boot_excess['point']:+.3f} "
              f"95% CI [{boot_excess['lo']:+.3f}, {boot_excess['hi']:+.3f}] (n={boot_excess['n']})")
        below = (matched["before_vph"] < matched["control_before_median"]).mean()
        print(f"  share of edited videos already below their matched controls' velocity "
              f"BEFORE the edit: {below:.0%} (reverse-causation diagnostic, n={len(matched)})")
    else:
        print(f"  n too small for the matched-control population estimate ({len(matched)} < 10)")
    raw_finite = its[its["ratio"] > 0]
    if len(raw_finite) >= 10:
        raw_boot = bootstrap_mean(np.log(raw_finite["ratio"]))
        print(f"  [no control] raw log-ratio across {len(raw_finite)}/{len(its)} edited videos "
              f"with an own window and after_vph>0 = {raw_boot['point']:+.3f} "
              f"95% CI [{raw_boot['lo']:+.3f}, {raw_boot['hi']:+.3f}]")
    fig_its(its)

    did_out = run_did(vids)
    did_out.to_csv(DATA / "50_did_ifa_week.csv", index=False)
    est = did_estimate(did_out)
    print(f"DiD: treated n={est['n_treated']}, control n={est['n_control']}; "
          f"estimate={est['point']:+,.0f} views/day/channel, "
          f"95% CI [{est['lo']:+,.0f}, {est['hi']:+,.0f}]")
    fig_did(did_out, est)
    print("done")
