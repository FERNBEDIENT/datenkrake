"""Family C, part 1: velocity/acceleration, decay-law fits, changepoints.

Implements PLAN.md Sec.2-C items 1-3. Heavy pass (the per-video daily grid +
Savitzky-Golay + PELT/BinSeg) is cached to global/C-dynamics/cache/*.parquet so
a re-run without --force reuses it. Figures for items 1-3 are produced at the
end of this script (cheap, always rerun).

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_pipeline.py [--force] [--limit N]
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import sys
import time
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

OUT = c30.OUT
CACHE = c30.CACHE
SCRIPT = "scripts/30_pipeline.py"

MIN_RUN_VELOCITY = 15     # days, gate for SG velocity/accel (stated in dk.py docstring too)
MIN_TAIL_DECAY = 10       # days, gate for decay-law fit
MIN_RUN_CHANGEPOINT = 40  # gap-masked daily samples, gate per PLAN.md
N_PERM = 2000
EDIT_JOIN_HOURS = 24
ONBOARD_EXCLUDE_HOURS = 24  # edit-table rows within this of first_seen_at are onboarding noise


def build_edit_events(v):
    """First-seen events for titles/thumbnails/variants that look like real
    post-publish edits, not onboarding capture of the initial state.

    Rule: drop each video's earliest row per table (that is "we first saw this
    video with this title/thumbnail/variant", not an edit), and drop any
    remaining row whose first_seen_at is within ONBOARD_EXCLUDE_HOURS of the
    video's own videos.first_seen_at (the crawler sometimes records 2-3 rows
    within the same onboarding session, e.g. a title A/B settling down).
    """
    meta = v[["id", "first_seen_at"]].rename(columns={"id": "video_id",
                                                        "first_seen_at": "video_first_seen"})
    rows = []
    for table, tag in [("video_titles", "title"), ("thumbnails", "thumbnail"),
                        ("video_variants", "variant")]:
        t = dk.load(table, columns=["video_id", "first_seen_at"])
        t = t.merge(meta, on="video_id", how="left")
        t = t.sort_values(["video_id", "first_seen_at"])
        t["rank"] = t.groupby("video_id").cumcount()
        edits = t[t["rank"] > 0].copy()
        edits = edits[edits["first_seen_at"] >
                      edits["video_first_seen"] + pd.Timedelta(hours=ONBOARD_EXCLUDE_HOURS)]
        edits["kind"] = tag
        rows.append(edits[["video_id", "first_seen_at", "kind"]])
    out = pd.concat(rows, ignore_index=True) if rows else pd.DataFrame(
        columns=["video_id", "first_seen_at", "kind"])
    return out


def sensitivity_unmasked_vs_gap(vs_by_video, video_ids, gap_windows, n_check=None):
    """How many changepoints an UNMASKED pass would have placed inside/near a
    flagged coverage gap (incl. the 207h blackout) -- the count the masked
    pipeline structurally discards. Run on the same changepoint-eligible video
    set (capped at n_check for wall-clock, sampled deterministically).
    """
    ids = list(video_ids)
    if n_check is not None and len(ids) > n_check:
        rng = np.random.default_rng(c30.SEED)
        ids = list(rng.choice(ids, size=n_check, replace=False))
    total_bkps = 0
    near_gap = 0
    for vid in ids:
        g = vs_by_video.get(vid)
        if g is None:
            continue
        idx, filled, valid = c30.daily_series(g, mask_gaps=False)
        s, e = c30.longest_run(valid)
        if e - s < MIN_RUN_CHANGEPOINT:
            continue
        seg = filled[s:e]
        inc = np.diff(seg, prepend=seg[0])
        y = c30.stabilise(inc)
        p_bkps, _ = c30.pelt_binseg(y)
        days = idx[s:e]
        for b in p_bkps:
            total_bkps += 1
            bt = days[min(b, len(days) - 1)]
            hit = any((bt >= gs - pd.Timedelta(hours=24)) and (bt <= ge + pd.Timedelta(hours=24))
                      for gs, ge in gap_windows)
            if hit:
                near_gap += 1
    return dict(checked_videos=len(ids), total_breakpoints=total_bkps,
                near_gap_breakpoints=near_gap)


def run_heavy_pass(limit=None):
    t0 = time.time()
    v = c30.load_video_meta()
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vs = vs.dropna(subset=["observed_at", "views"])
    vs_by_video = {vid: g for vid, g in vs.groupby("video_id", sort=False)}
    del vs

    video_ids = v["id"].tolist()
    if limit:
        video_ids = video_ids[:limit]

    summary_rows = []
    cp_rows = []
    daily_incr_rows = []  # for channel-level aggregate cache: video_id, channel_id, day, incr

    vmeta = v.set_index("id")
    n_vel, n_decay, n_cp = 0, 0, 0
    for i, vid in enumerate(video_ids):
        g = vs_by_video.get(vid)
        if g is None or len(g) < 3:
            continue
        idx, filled, valid = c30.daily_series(g, mask_gaps=True)
        n_valid = int(valid.sum())
        if n_valid == 0:
            continue

        row = {"video_id": vid, "channel_id": vmeta.at[vid, "channel_id"],
               "n_raw_samples": len(g), "n_valid_days": n_valid,
               "span_days": len(idx)}

        # channel daily-increment rows (for horizon chart / control charts / ACF)
        incr = np.diff(filled)
        incr_valid = valid[1:] & valid[:-1]
        for d, x, ok in zip(idx[1:], incr, incr_valid):
            if ok:
                daily_incr_rows.append((vid, vmeta.at[vid, "channel_id"], d, x))

        # --- item 1: velocity / acceleration ---
        vel, acc = c30.sg_velocity_accel(filled, valid, min_run=MIN_RUN_VELOCITY)
        has_vel = np.isfinite(vel).any()
        if has_vel:
            n_vel += 1
            row["peak_velocity_views_per_day"] = float(np.nanmax(vel))
            row["peak_accel_views_per_day2"] = float(np.nanmax(np.abs(acc)))
            row["t_peak_idx"] = int(np.nanargmax(vel))
            row["median_abs_velocity"] = float(np.nanmedian(np.abs(vel[np.isfinite(vel)])))

            # --- item 2: decay law fit on the post-peak tail ---
            pk = int(np.nanargmax(vel))
            tail_v = vel[pk:]
            tail_valid = valid[pk:]
            # keep the contiguous valid run starting at the peak
            k = 0
            while k < len(tail_valid) and tail_valid[k]:
                k += 1
            tail_v = tail_v[:k]
            t_days = np.arange(1, len(tail_v))
            y_tail = tail_v[1:]
            fit = c30.decay_fit(t_days, y_tail)
            if fit is not None:
                n_decay += 1
                row.update({f"decay_{k2}": v2 for k2, v2 in fit.items()})

        # --- item 3: changepoints ---
        s, e = c30.longest_run(valid)
        run_len = e - s
        row["changepoint_run_len"] = int(run_len)
        if run_len >= MIN_RUN_CHANGEPOINT:
            n_cp += 1
            seg = filled[s:e]
            inc = np.diff(seg, prepend=seg[0])
            y = c30.stabilise(inc)
            p_bkps, b_bkps = c30.pelt_binseg(y)
            days = idx[s:e]
            row["n_changepoints_pelt"] = len(p_bkps)
            row["n_changepoints_binseg"] = len(b_bkps)
            for b in p_bkps:
                bt = days[min(b, len(days) - 1)]
                cp_rows.append((vid, "pelt", bt, days[0], days[-1]))
            for b in b_bkps:
                bt = days[min(b, len(days) - 1)]
                cp_rows.append((vid, "binseg", bt, days[0], days[-1]))

        summary_rows.append(row)
        if (i + 1) % 2000 == 0:
            print(f"  ...{i + 1}/{len(video_ids)} videos, "
                  f"{time.time() - t0:.0f}s elapsed", flush=True)

    summary = pd.DataFrame(summary_rows)
    cps = pd.DataFrame(cp_rows, columns=["video_id", "method", "cp_time",
                                          "run_start", "run_end"])
    daily_incr = pd.DataFrame(daily_incr_rows,
                               columns=["video_id", "channel_id", "day", "incr"])
    chan_daily = (daily_incr.groupby(["channel_id", "day"])["incr"]
                  .sum().reset_index().rename(columns={"incr": "views_added"}))

    summary.to_parquet(CACHE / "video_dynamics_summary.parquet", index=False)
    cps.to_parquet(CACHE / "changepoints_long.parquet", index=False)
    chan_daily.to_parquet(CACHE / "channel_daily_agg.parquet", index=False)

    edits = build_edit_events(v)
    edits.to_parquet(CACHE / "edit_events.parquet", index=False)

    # sensitivity: what masking discarded
    cp_ids = summary.loc[summary["changepoint_run_len"] >= MIN_RUN_CHANGEPOINT, "video_id"]
    sens = sensitivity_unmasked_vs_gap(vs_by_video, cp_ids, c30.GAP_WINDOWS, n_check=1500)
    sens["wall_clock_s_heavy_pass"] = time.time() - t0
    sens["n_videos_total"] = len(video_ids)
    sens["n_videos_with_velocity"] = n_vel
    sens["n_videos_with_decay_fit"] = n_decay
    sens["n_videos_with_changepoints"] = n_cp
    with (CACHE / "pipeline_meta.json").open("w") as fh:
        json.dump(sens, fh, indent=2, default=str)

    print(f"heavy pass done in {time.time() - t0:.0f}s: "
          f"{n_vel} velocity, {n_decay} decay fits, {n_cp} changepoint series")
    print("sensitivity (unmasked vs gap):", sens)
    return summary, cps, chan_daily, edits, sens


def permutation_cooccurrence(cps, edits, n_perm=N_PERM, seed=c30.SEED):
    """PLAN.md Sec.2-C item 3: permutation test for changepoint / edit-event
    co-occurrence within +/-24h, restricted to (video, method=pelt) pairs that
    have >=1 edit event inside the changepoint run's observation window.
    """
    pelt = cps[cps["method"] == "pelt"].copy()
    if not len(pelt) or not len(edits):
        return None
    by_video_edits = {vid: g["first_seen_at"].values for vid, g in edits.groupby("video_id")}

    eligible_videos = []
    for vid, g in pelt.groupby("video_id"):
        run_start, run_end = g["run_start"].iloc[0], g["run_end"].iloc[0]
        ev = by_video_edits.get(vid)
        if ev is None:
            continue
        ev = pd.to_datetime(ev, utc=True)
        ev_in_window = ev[(ev >= run_start) & (ev <= run_end)]
        if len(ev_in_window):
            eligible_videos.append((vid, g["cp_time"].values, run_start, run_end, ev_in_window.values))

    if not eligible_videos:
        return dict(n_eligible_videos=0)

    tol = pd.Timedelta(hours=EDIT_JOIN_HOURS)

    def hits(cp_times, ev_times):
        cp_times = pd.to_datetime(cp_times, utc=True)
        ev_times = pd.to_datetime(ev_times, utc=True)
        h = 0
        for ct in cp_times:
            if np.any(np.abs((ev_times - ct)) <= tol):
                h += 1
        return h

    total_cp = sum(len(x[1]) for x in eligible_videos)
    observed_hits = sum(hits(x[1], x[4]) for x in eligible_videos)
    observed_rate = observed_hits / total_cp

    rng = np.random.default_rng(seed)
    null_rates = np.empty(n_perm)
    # precompute window bounds as int64 ns for fast uniform draws
    packed = []
    for vid, cp_times, rs, re_, ev in eligible_videos:
        rs_ns, re_ns = rs.value, re_.value
        n_cp = len(cp_times)
        packed.append((n_cp, rs_ns, re_ns, pd.to_datetime(ev, utc=True)))

    for p in range(n_perm):
        h = 0
        for n_cp, rs_ns, re_ns, ev_times in packed:
            draws = rng.integers(rs_ns, re_ns + 1, size=n_cp)
            draws = pd.to_datetime(draws, utc=True)
            for ct in draws:
                if np.any(np.abs(ev_times - ct) <= tol):
                    h += 1
        null_rates[p] = h / total_cp

    excess = observed_rate - null_rates.mean()
    ci_lo = observed_rate - np.percentile(null_rates, 97.5)
    ci_hi = observed_rate - np.percentile(null_rates, 2.5)
    p_emp = (1 + np.sum(null_rates >= observed_rate)) / (n_perm + 1)

    return dict(n_eligible_videos=len(eligible_videos), total_changepoints=int(total_cp),
                observed_hits=int(observed_hits), observed_rate=float(observed_rate),
                null_mean_rate=float(null_rates.mean()), null_rate_p2_5=float(np.percentile(null_rates, 2.5)),
                null_rate_p97_5=float(np.percentile(null_rates, 97.5)),
                excess_rate=float(excess), excess_ci_lo=float(ci_lo), excess_ci_hi=float(ci_hi),
                p_empirical=float(p_emp), n_perm=n_perm, seed=seed,
                edit_join_hours=EDIT_JOIN_HOURS)


# ------------------------------------------------------------------- figures

def fig_ridgeline_halflife(summary, groups_wide):
    d = summary.dropna(subset=["decay_half_life_empirical_days"])
    d = d.merge(groups_wide[["channel_id", "grp_size"]], on="channel_id", how="left")
    d = d.merge(dk.channel_map()[["id", "slug"]], left_on="channel_id", right_on="id", how="left")
    counts = d.groupby("slug").size()
    chans = counts[counts >= 8].sort_values(ascending=False).index.tolist()
    if len(chans) < 3:
        print("ridgeline: n too small (fewer than 3 channels with n>=8 decay fits)")
        return None
    chans = chans[:20]
    f, ax = dk.fig(9.5, 0.42 * len(chans) + 1.2)
    xmax = np.percentile(d[d["slug"].isin(chans)]["decay_half_life_empirical_days"], 97)
    xs = np.linspace(0.01, max(xmax, 2), 300)
    from scipy.stats import gaussian_kde
    for i, slug in enumerate(chans):
        vals = d.loc[d["slug"] == slug, "decay_half_life_empirical_days"].values
        vals = vals[np.isfinite(vals) & (vals > 0)]
        if len(vals) < 8:
            continue
        try:
            kde = gaussian_kde(vals, bw_method=0.4)
            dens = kde(xs)
            dens = dens / dens.max() * 0.85
        except np.linalg.LinAlgError:
            continue
        y0 = i
        ax.fill_between(xs, y0, y0 + dens, color=dk.SERIES[0], alpha=0.55, lw=0)
        ax.plot(xs, y0 + dens, color=dk.SERIES[0], lw=0.8)
        ax.axhline(y0, color=dk.GRID, lw=0.5, zorder=0)
        ax.text(xmax * 1.02, y0 + 0.05, f"{slug}  (n={len(vals)})", fontsize=6.5,
                color=dk.INK2, va="bottom")
    ax.set_yticks([])
    ax.set_xlim(0, xmax * 1.35)
    ax.set_xlabel("empirical half-life of post-peak view-rate (days)")
    ax.set_title("Attention half-life distribution by channel (ridgeline)")
    f.tight_layout()
    return dk.save(f, "c_ridgeline_halflife_by_channel",
                    title="Attention half-life distribution by channel",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=f"{len(d)} videos, {len(chans)} channels (gate: >=8 decay fits/channel)",
                    date_range=c30.DATE_RANGE, level="global")


def fig_horizon_chart(chan_daily):
    ch = dk.channel_map()[["id", "slug"]].rename(columns={"id": "channel_id"})
    d = chan_daily.merge(ch, on="channel_id", how="left")
    d = d[d["day"] >= pd.Timestamp("2026-05-25", tz="UTC")]
    counts = d.groupby("slug")["day"].nunique().sort_values(ascending=False)
    slugs = counts[counts >= 20].index.tolist()
    if len(slugs) < 3:
        print("horizon: n too small")
        return None
    days = pd.date_range(d["day"].min(), d["day"].max(), freq="D", tz="UTC")
    n_bands = 4
    band_h = 1.0
    f, ax = dk.fig(11, 0.30 * len(slugs) + 1.0)
    cmap = plt.get_cmap(dk.SEQ)
    for i, slug in enumerate(slugs):
        s = d[d["slug"] == slug].set_index("day")["views_added"].reindex(days)
        vals = s.values.astype(float)
        finite = vals[np.isfinite(vals) & (vals > 0)]
        if len(finite) < 5:
            continue
        scale = np.percentile(finite, 90)
        if scale <= 0:
            continue
        y0 = i * band_h
        for b in range(n_bands):
            lo, hi = b * scale / n_bands, (b + 1) * scale / n_bands
            layer = np.clip(vals - lo, 0, hi - lo)
            layer = np.nan_to_num(layer, nan=0.0) / (hi - lo) * band_h
            ax.fill_between(days, y0, y0 + layer, color=cmap((b + 1) / n_bands), lw=0,
                             step="mid")
        ax.axhline(y0, color=dk.GRID, lw=0.4, zorder=0)
        ax.text(days[0] - pd.Timedelta(days=3), y0 + band_h * 0.3, slug, fontsize=6,
                color=dk.INK2, ha="right", va="center")
    for gs, ge in c30.GAP_WINDOWS:
        if ge - gs >= pd.Timedelta(hours=20):
            ax.axvspan(gs, ge, color=dk.WARN, alpha=0.10, lw=0)
    ax.set_yticks([])
    ax.set_xlabel("date", labelpad=8)
    ax.set_title("Per-channel daily view-rate, folded horizon bands "
                 "(darker = higher within-channel percentile; shaded = flagged coverage gap)")
    f.tight_layout(rect=[0, 0.02, 1, 1])
    return dk.save(f, "c_horizon_channel_viewrate",
                    title="Per-channel daily view-rate (horizon chart)",
                    tables=["video_stats", "videos", "channels"], script=SCRIPT,
                    n=f"{len(slugs)} channels (gate: >=20 covered days)",
                    date_range=c30.DATE_RANGE, level="global",
                    note="4 folded bands per channel at that channel's own 90th-pct daily rate; "
                         "amber bands mark flagged collector coverage gaps incl. the Aug blackout.")


def pick_showcase_video(summary, v):
    d = summary.dropna(subset=["decay_half_life_empirical_days"])
    d = d[d["n_raw_samples"] >= 200]
    if not len(d):
        d = summary.sort_values("n_raw_samples", ascending=False)
    return d.sort_values("n_raw_samples", ascending=False)["video_id"].iloc[0]


def fig_recurrence_and_lag(vid, vs_by_video, v):
    g = vs_by_video[vid]
    idx, filled, valid = c30.daily_series(g, mask_gaps=True)
    vel, _ = c30.sg_velocity_accel(filled, valid, min_run=MIN_RUN_VELOCITY)
    s, e = c30.longest_run(valid)
    x = vel[s:e]
    x = x[np.isfinite(x)]
    if len(x) < 30:
        print("recurrence/lag: showcase video too short, n too small")
        return None, None
    title = v.loc[v["id"] == vid, "title"].iloc[0] if "title" in v.columns else vid

    # recurrence plot on standardised velocity
    z = (x - np.mean(x)) / (np.std(x) if np.std(x) else 1)
    D = np.abs(z[:, None] - z[None, :])
    eps = np.percentile(D, 10)
    R = (D <= eps).astype(float)
    f, ax = dk.fig(6.2, 6.0)
    ax.imshow(R, origin="lower", cmap=dk.SEQ, interpolation="nearest")
    ax.set_xlabel("day index (post-peak-aligned run)")
    ax.set_ylabel("day index")
    ax.set_title(f"Recurrence plot, view-velocity, showcase video {vid}")
    f.tight_layout(rect=[0, 0.035, 1, 1])
    out1 = dk.save(f, "c_recurrence_plot_showcase",
                    title="Recurrence plot of daily view-velocity (one video)",
                    tables=["video_stats"], script=SCRIPT, n=f"1 video, {len(x)} days",
                    date_range=c30.DATE_RANGE, level="global",
                    scope=str(vid),
                    note=f"individual example, not a population claim. video_id={vid}")

    # lag plot: v[t] vs v[t-1]
    f2, ax2 = dk.fig(5.5, 5.5)
    ax2.scatter(x[:-1], x[1:], s=10, color=dk.SERIES[0], alpha=0.6, edgecolor="none")
    lims = [min(x.min(), x[1:].min()), max(x.max(), x[1:].max())]
    ax2.plot(lims, lims, color=dk.NEUTRAL, lw=0.8, ls="--")
    ax2.set_xlabel("velocity[t] (views/day)")
    ax2.set_ylabel("velocity[t+1] (views/day)")
    ax2.set_title(f"Lag plot, view-velocity, showcase video {vid}")
    f2.tight_layout(rect=[0, 0.035, 1, 1])
    out2 = dk.save(f2, "c_lag_plot_showcase",
                    title="Lag plot of daily view-velocity (one video)",
                    tables=["video_stats"], script=SCRIPT, n=f"1 video, {len(x)} days",
                    date_range=c30.DATE_RANGE, level="global",
                    scope=str(vid),
                    note=f"individual example, not a population claim. video_id={vid}")
    return out1, out2


def fig_phase_space(summary, vs_by_video, vid):
    g = vs_by_video[vid]
    idx, filled, valid = c30.daily_series(g, mask_gaps=True)
    vel, _ = c30.sg_velocity_accel(filled, valid, min_run=MIN_RUN_VELOCITY)
    ok = np.isfinite(vel) & valid
    if ok.sum() < 20:
        print("phase-space: n too small")
        return None
    f, ax = dk.fig(7, 5.5)
    views = filled[ok]
    v_ = vel[ok]
    sc = ax.scatter(views, v_, c=np.arange(ok.sum()), cmap=dk.SEQ, s=14, edgecolor="none")
    ax.plot(views, v_, color=dk.NEUTRAL, lw=0.5, alpha=0.5, zorder=0)
    cb = f.colorbar(sc, ax=ax)
    cb.set_label("day index (video lifetime)")
    ax.set_xlabel("cumulative views")
    ax.set_ylabel("velocity (views/day)")
    ax.set_title(f"Phase-space trajectory: velocity vs. cumulative views, video {vid}")
    f.tight_layout(rect=[0, 0.035, 1, 1])
    return dk.save(f, "c_phasespace_velocity_vs_views",
                    title="Phase-space plot: velocity vs. cumulative views",
                    tables=["video_stats"], script=SCRIPT, n=f"1 video, {int(ok.sum())} days",
                    date_range=c30.DATE_RANGE, level="global", scope=str(vid),
                    note=f"individual example, not a population claim. video_id={vid}")


def fig_small_multiples(summary, vs_by_video, v, groups_wide):
    d = summary.dropna(subset=["decay_half_life_empirical_days"])
    d = d.sort_values("n_raw_samples", ascending=False).head(12)
    ids = d["video_id"].tolist()
    f, axes = dk.grid_fig(3, 4, w=2.6, h=1.9)
    for ax, vid in zip(axes.flat, ids):
        g = vs_by_video[vid]
        idx, filled, valid = c30.daily_series(g, mask_gaps=True)
        vel, _ = c30.sg_velocity_accel(filled, valid, min_run=MIN_RUN_VELOCITY)
        t = np.arange(len(idx))
        ax.plot(t[valid], vel[valid], color=dk.SERIES[0], lw=1.0)
        ax.set_title(str(vid), fontsize=6.5, color=dk.INK2)
        ax.tick_params(labelsize=5.5)
        ax.set_xlabel("")
    for ax in axes.flat[len(ids):]:
        ax.axis("off")
    f.suptitle("Velocity curves, 12 highest-coverage videos (small multiples)",
               color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.96])
    return dk.save(f, "c_smallmultiples_velocity",
                    title="Velocity curves for the 12 highest-coverage videos",
                    tables=["video_stats"], script=SCRIPT, n="12 videos",
                    date_range=c30.DATE_RANGE, level="global")


def fig_decay_aic(summary):
    d = summary.dropna(subset=["decay_aic_exp", "decay_aic_power"])
    if len(d) < 30:
        print("decay AIC figure: n too small")
        return None
    diff = d["decay_aic_exp"] - d["decay_aic_power"]  # >0 => power law wins
    f, ax = dk.fig(7.5, 4.5)
    ax.hist(np.clip(diff, -30, 30), bins=60, color=dk.SERIES[0], edgecolor="none")
    ax.axvline(0, color=dk.INK3, lw=1)
    ax.set_xlabel("AIC(exponential) - AIC(power law)  [clipped to +-30]")
    ax.set_ylabel("videos")
    share_power = float((diff > 0).mean())
    ax.set_title(f"Decay-law model comparison: power law favoured in "
                 f"{share_power:.0%} of {len(d)} videos")
    f.tight_layout()
    return dk.save(f, "c_decay_aic_comparison",
                    title="Exponential vs. power-law decay: AIC difference",
                    tables=["video_stats"], script=SCRIPT, n=len(d),
                    date_range=c30.DATE_RANGE, level="global")


def fig_cooccurrence(coo):
    if coo is None or coo.get("n_eligible_videos", 0) == 0:
        print("co-occurrence figure: n too small / no eligible videos")
        return None
    f, ax = dk.fig(7.5, 5.2)
    labels = ["null\n(permuted)", "observed"]
    xs = [0, 1]
    ax.errorbar([0], [coo["null_mean_rate"]],
                yerr=[[coo["null_mean_rate"] - coo["null_rate_p2_5"]],
                      [coo["null_rate_p97_5"] - coo["null_mean_rate"]]],
                fmt="o", color=dk.NEUTRAL, capsize=4, label="null 95% band")
    ax.scatter([1], [coo["observed_rate"]], color=dk.SERIES[0], s=70, zorder=5,
               label="observed")
    ax.set_xticks(xs)
    ax.set_xticklabels(labels)
    ax.set_xlim(-0.5, 1.5)
    ymax = max(coo["null_rate_p97_5"], coo["observed_rate"]) * 1.35 + 0.02
    ax.set_ylim(0, ymax)
    ax.set_ylabel("co-occurrence rate (changepoint <-> edit, ±24h)")
    ax.set_title("Changepoint / edit-event co-occurrence vs. permutation null\n"
                 f"N={coo['total_changepoints']} changepoints, {coo['n_eligible_videos']} videos, "
                 f"{coo['n_perm']} permutations", fontsize=10)
    ax.text(0.5, ymax * 0.93,
            f"excess = {coo['excess_rate']:+.3f}  "
            f"[{coo['excess_ci_lo']:+.3f}, {coo['excess_ci_hi']:+.3f}]   "
            f"p={coo['p_empirical']:.4f}",
            ha="center", va="top", fontsize=8.5, color=dk.INK2)
    ax.legend(loc="upper left")
    f.tight_layout(rect=[0, 0.02, 1, 1])
    note = (f"excess={coo['excess_rate']:.3f} [{coo['excess_ci_lo']:.3f}, {coo['excess_ci_hi']:.3f}], "
            f"p_emp={coo['p_empirical']:.4f}, seed={coo['seed']}")
    return dk.save(f, "c_changepoint_edit_cooccurrence",
                    title="Population-level changepoint / edit-event co-occurrence test",
                    tables=["video_stats", "video_titles", "thumbnails", "video_variants"],
                    script=SCRIPT, n=coo["n_eligible_videos"],
                    date_range=c30.DATE_RANGE, level="global", note=note)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--limit", type=int, default=None)
    args = ap.parse_args()

    cache_files = ["video_dynamics_summary.parquet", "changepoints_long.parquet",
                   "channel_daily_agg.parquet", "edit_events.parquet", "pipeline_meta.json"]
    have_cache = all((CACHE / f).exists() for f in cache_files) and not args.force and not args.limit
    if have_cache:
        print("reusing cached heavy pass (pass --force to recompute)")
        summary = pd.read_parquet(CACHE / "video_dynamics_summary.parquet")
        cps = pd.read_parquet(CACHE / "changepoints_long.parquet")
        chan_daily = pd.read_parquet(CACHE / "channel_daily_agg.parquet")
        edits = pd.read_parquet(CACHE / "edit_events.parquet")
        with (CACHE / "pipeline_meta.json").open() as fh:
            sens = json.load(fh)
    else:
        summary, cps, chan_daily, edits, sens = run_heavy_pass(limit=args.limit)

    coo = permutation_cooccurrence(cps, edits)
    with (CACHE / "cooccurrence_result.json").open("w") as fh:
        json.dump(coo, fh, indent=2, default=str)
    print("co-occurrence result:", coo)

    v = c30.load_video_meta()
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"]).dropna(
        subset=["observed_at", "views"])
    vs_by_video = {vid: g for vid, g in vs.groupby("video_id", sort=False)}
    groups_wide = c30.load_groups_wide()

    fig_ridgeline_halflife(summary, groups_wide)
    fig_horizon_chart(chan_daily)
    showcase = pick_showcase_video(summary, v)
    fig_recurrence_and_lag(showcase, vs_by_video, v)
    fig_phase_space(summary, vs_by_video, showcase)
    fig_small_multiples(summary, vs_by_video, v, groups_wide)
    fig_decay_aic(summary)
    fig_cooccurrence(coo)

    print("pipeline complete. showcase video:", showcase)


if __name__ == "__main__":
    main()
