"""Shared library for family C (time series / dynamics), script prefix 30_.

Not runnable on its own -- imported by the other 30_*.py scripts. Centralises:

  * the gap-mask (coverage_gaps.csv, incl. the 207h blackout) used by every
    velocity / changepoint / decay test in this family,
  * the "common grid" that resolves the tiering confounder (hot 5min / warm 1h /
    cool 6h / cold 24h sampling density scales with video age),
  * the Savitzky-Golay velocity/acceleration pass,
  * the exponential-vs-power-law decay fit,
  * the PELT/BinSeg changepoint pass on the gap-masked daily grid.

Design decision, stated up front because it is load-bearing for every figure in
this family: the common grid is DAILY and the SAME for every video, not a
per-video adaptive grid. A per-video grid derived from that video's own median
sampling interval would still be internally confounded, because a single video
migrates hot -> warm -> cool -> cold as it ages, so its own sampling density
changes within its own lifetime. Collapsing every video to one calendar-day
grid (last observed cumulative value per day) removes that confound at the
cost of throwing away sub-day structure in the first 24-48h of a video's life
(the hot-tier window). That tradeoff is accepted for every population-level
claim in this family (velocity/accel distributions, decay half-life,
changepoints). Where a figure needs sub-day resolution (recurrence plot, lag
plot, one showcase phase-space trajectory) it is built from a single
hand-picked video's native-resolution series and is explicitly labelled an
individual example, not a population claim.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.signal import savgol_filter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "global" / "C-dynamics"
CACHE = OUT / "cache"
CACHE.mkdir(parents=True, exist_ok=True)

DATE_RANGE = "2026-05-25..2026-09-12"
SEED = 20260912

# ------------------------------------------------------------- gap windows

_gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv",
                     parse_dates=["start", "end"]).sort_values("start")
GAP_WINDOWS = list(zip(_gaps["start"], _gaps["end"]))
BLACKOUT_START = pd.Timestamp("2026-08-07 00:00:00", tz="UTC")
BLACKOUT_END = pd.Timestamp("2026-08-15 14:00:00", tz="UTC")
N_GAP_WINDOWS = len(GAP_WINDOWS)

_GAP_STARTS_NS = _gaps["start"].values.astype("datetime64[ns]").astype("int64")
_GAP_ENDS_NS = _gaps["end"].values.astype("datetime64[ns]").astype("int64")


def in_any_gap(times):
    """Vectorised: is each timestamp inside a flagged coverage-gap window?

    Sample-level masking (not day-level): a day is only lost if it ends up
    with zero surviving samples, not merely because one short outage touched
    some hour of it. Windows are non-overlapping and sorted by construction
    (00_recon.py builds them by scanning consecutive low-coverage hours), so
    a searchsorted binary search finds the one candidate window per sample.
    """
    t = pd.DatetimeIndex(times).values.astype("datetime64[ns]").astype("int64")
    idx = np.searchsorted(_GAP_STARTS_NS, t, side="right") - 1
    idx = np.clip(idx, 0, len(_GAP_STARTS_NS) - 1)
    return (idx >= 0) & (t >= _GAP_STARTS_NS[idx]) & (t <= _GAP_ENDS_NS[idx])


# ------------------------------------------------------------- daily grid

def daily_series(g, mask_gaps=True, interp_limit=3):
    """One video's video_stats rows -> a daily grid of cumulative views.

    g: DataFrame with columns observed_at (tz-aware), views, sorted or not.
    Returns (day_index, filled_views, valid_mask) where filled_views is NaN
    outside `valid_mask`. Masking is done at the SAMPLE level: samples inside
    a flagged coverage-gap window (if mask_gaps) are dropped before the
    per-day last-value aggregation, so a short outage only removes a day if
    it happens to be that day's only samples -- it does not blank the whole
    calendar day around a 1h flag. A day with no surviving real observation
    within `interp_limit` days of one stays NaN (not bridged).
    """
    g = g.sort_values("observed_at").drop_duplicates("observed_at", keep="last")
    if mask_gaps and len(g):
        g = g[~in_any_gap(g["observed_at"])]
    if len(g) < 2:
        day = g["observed_at"].dt.floor("D") if len(g) else pd.DatetimeIndex([], tz="UTC")
        return pd.DatetimeIndex(day), np.full(len(g), np.nan), np.zeros(len(g), bool)
    day = g["observed_at"].dt.floor("D")
    daily_raw = g.groupby(day)["views"].last()
    idx = pd.date_range(daily_raw.index.min(), daily_raw.index.max(), freq="D", tz="UTC")
    daily = daily_raw.reindex(idx)
    filled = daily.interpolate(method="linear", limit=interp_limit, limit_area="inside")
    valid = filled.notna().values
    return idx, filled.values.astype(float), valid


def longest_run(valid):
    """(start, end) [inclusive, exclusive) of the longest contiguous True run."""
    best = (0, 0)
    i = 0
    n = len(valid)
    while i < n:
        if not valid[i]:
            i += 1
            continue
        j = i
        while j < n and valid[j]:
            j += 1
        if j - i > best[1] - best[0]:
            best = (i, j)
        i = j
    return best


def sg_velocity_accel(values, valid, min_run=15, max_window=21):
    """Savitzky-Golay dViews/dt and d2Views/dt2 on each contiguous valid run.

    Units: views/day and views/day^2 (grid step = 1 day by construction).
    Runs shorter than `min_run` are left NaN -- that is the velocity/accel
    minimum-N gate for this family, stated once here.
    """
    n = len(values)
    vel = np.full(n, np.nan)
    acc = np.full(n, np.nan)
    i = 0
    while i < n:
        if not valid[i]:
            i += 1
            continue
        j = i
        while j < n and valid[j]:
            j += 1
        L = j - i
        if L >= min_run:
            w = min(max_window, L if L % 2 == 1 else L - 1)
            w = max(w, 5)
            seg = values[i:j]
            vel[i:j] = savgol_filter(seg, w, 2, deriv=1, delta=1.0)
            acc[i:j] = savgol_filter(seg, w, 2, deriv=2, delta=1.0)
        i = j
    return vel, acc


# ------------------------------------------------------------- decay fits

def decay_fit(t, y):
    """Exponential vs power-law fit of a positive decaying tail.

    t: days since peak (>0, strictly increasing). y: smoothed view-rate (>0).
    Returns dict with tau/half-life for the exponential fit, exponent for the
    power-law fit, both AICs, and the empirical (model-free) half-life: the
    first t at which y <= 0.5 * y[0] (linear interpolation between samples).
    None where the tail is too short or non-decaying (gate: len(t) >= 10).
    """
    t = np.asarray(t, float)
    y = np.asarray(y, float)
    ok = np.isfinite(t) & np.isfinite(y) & (y > 0) & (t > 0)
    t, y = t[ok], y[ok]
    if len(t) < 10:
        return None
    logy = np.log(y)
    n = len(t)

    # exponential: log y = b0 + b1 t
    Xe = np.column_stack([np.ones(n), t])
    be, rese, *_ = np.linalg.lstsq(Xe, logy, rcond=None)
    fit_e = Xe @ be
    rss_e = float(np.sum((logy - fit_e) ** 2))
    aic_e = n * np.log(max(rss_e, 1e-12) / n) + 2 * 2

    # power law: log y = c0 + c1 log t
    logt = np.log(t)
    Xp = np.column_stack([np.ones(n), logt])
    cp, resp, *_ = np.linalg.lstsq(Xp, logy, rcond=None)
    fit_p = Xp @ cp
    rss_p = float(np.sum((logy - fit_p) ** 2))
    aic_p = n * np.log(max(rss_p, 1e-12) / n) + 2 * 2

    tau = -1.0 / be[1] if be[1] < 0 else np.nan
    half_life_exp = tau * np.log(2) if np.isfinite(tau) and tau > 0 else np.nan
    power_exponent = cp[1]

    # empirical, model-free half-life
    target = 0.5 * y[0]
    half_life_emp = np.nan
    below = np.where(y <= target)[0]
    if len(below):
        k = below[0]
        if k == 0:
            half_life_emp = t[0]
        else:
            t0, t1, y0, y1 = t[k - 1], t[k], y[k - 1], y[k]
            half_life_emp = t0 + (target - y0) * (t1 - t0) / (y1 - y0) if y1 != y0 else t1

    return dict(n_tail=n, aic_exp=aic_e, aic_power=aic_p,
                better="exponential" if aic_e < aic_p else "power_law",
                delta_aic=abs(aic_e - aic_p),
                half_life_exp_days=half_life_exp, power_exponent=float(power_exponent),
                half_life_empirical_days=half_life_emp)


# ------------------------------------------------------------- changepoints

def pelt_binseg(y, pen_mult=3.0, min_size=3):
    """PELT (primary) and BinSeg (robustness check) breakpoints on 1-D y.

    y should already be a stabilised (log1p, z-scored) series. Returns
    (pelt_idx, binseg_idx), each a sorted list of breakpoint indices (end of
    segment convention, ruptures style, last index = len(y) is dropped).
    """
    import ruptures as rpt
    n = len(y)
    if n < 2 * min_size:
        return [], []
    pen = pen_mult * np.log(n)
    pelt = rpt.Pelt(model="rbf", min_size=min_size, jump=1).fit(y)
    p_bkps = [b for b in pelt.predict(pen=pen) if b < n]
    bs = rpt.Binseg(model="l2", min_size=min_size, jump=1).fit(y)
    b_bkps = [b for b in bs.predict(pen=pen) if b < n]
    return p_bkps, b_bkps


def stabilise(x):
    """log1p + z-score of a non-negative-ish series, NaNs preserved."""
    x = np.asarray(x, float)
    lx = np.log1p(np.clip(x, a_min=-0.999999, a_max=None))
    mu, sd = np.nanmean(lx), np.nanstd(lx)
    if not np.isfinite(sd) or sd == 0:
        return lx - mu
    return (lx - mu) / sd


# ------------------------------------------------------------- misc helpers

def load_video_meta():
    v = dk.load("videos")
    ch = dk.channel_map()[["id", "slug", "handle", "title"]].rename(
        columns={"id": "channel_id", "title": "channel_title"})
    v = v.merge(ch, on="channel_id", how="left")
    return v


def load_groups_wide():
    """channel_groups.csv long -> wide, one row per channel."""
    g = dk.groups()
    return g.pivot_table(index=["channel_id", "slug", "handle"],
                          columns="dimension", values="group", aggfunc="first").reset_index()
