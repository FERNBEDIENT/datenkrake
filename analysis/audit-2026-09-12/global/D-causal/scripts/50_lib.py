"""Shared helpers for the D-causal (correlation vs causation) family.

Not a standalone script -- imported by the other 50_*.py scripts in this folder.
"""
from __future__ import annotations

from itertools import combinations

import numpy as np
import pandas as pd
from scipy.stats import kendalltau, spearmanr, t as tdist

MIN_N = 30  # PLAN.md S1: per-channel / per-group correlation minimum

# The video-level battery used for the Spearman/Kendall matrices (PLAN S2-D.1).
# 14 variables -> C(14,2) = 91 pairs x 2 methods = 182 tests per cell.
BATTERY_VARS = [
    "views", "likes", "comment_count_fetched", "duration_s",
    "age_days_at_snapshot", "view_velocity_lifetime_per_day",
    "title_len_chars", "title_caps_ratio",
    "thumb_brightness", "thumb_colorfulness", "thumb_busyness", "thumb_faces",
    "thumb_text_coverage", "channel_subscribers",
]
BATTERY_PAIRS = list(combinations(BATTERY_VARS, 2))

GROUP_DIMS = ["grp_size", "grp_format", "grp_cadence", "grp_livestream",
              "grp_sponsor", "grp_cohort"]


def build_cells(df: pd.DataFrame, groups_long: pd.DataFrame, min_n: int = MIN_N):
    """(level, scope, subframe) cells: global, per a-priori group, per channel.

    Gated at n >= min_n, per PLAN.md S1. Channels/groups below the gate are
    simply absent from the cell list (the caller prints "n too small" once,
    not per cell).
    """
    cells = [("global", "", df)]
    skipped_groups, skipped_channels = [], []
    for dim in GROUP_DIMS:
        sub = groups_long[groups_long["dimension"] == dim]
        for g, gg in sub.groupby("group"):
            chans = gg["channel_id"].unique()
            gdf = df[df["channel_id"].isin(chans)]
            if len(gdf) >= min_n:
                cells.append(("group", f"{dim}={g}", gdf))
            else:
                skipped_groups.append((dim, g, len(gdf)))
    for chan_id, cdf in df.groupby("channel_id"):
        if len(cdf) >= min_n:
            handle = cdf["handle"].iloc[0] if "handle" in cdf.columns else chan_id
            cells.append(("channel", handle or chan_id, cdf))
        else:
            skipped_channels.append((chan_id, len(cdf)))
    return cells, skipped_groups, skipped_channels


def corr_battery(cells, pairs=BATTERY_PAIRS, min_n=MIN_N) -> pd.DataFrame:
    """Point-estimate Spearman + Kendall for every (cell, pair). Pairwise-complete."""
    rows = []
    for level, scope, d in cells:
        for x, y in pairs:
            xv = d[x].to_numpy(dtype=float)
            yv = d[y].to_numpy(dtype=float)
            mask = np.isfinite(xv) & np.isfinite(yv)
            n = int(mask.sum())
            if n < min_n:
                continue
            xv, yv = xv[mask], yv[mask]
            if np.all(xv == xv[0]) or np.all(yv == yv[0]):
                continue  # zero variance in this cell -- correlation undefined
            srho, sp = spearmanr(xv, yv)
            ktau, kp = kendalltau(xv, yv)
            rows.append(dict(level=level, scope=scope, method="spearman",
                              var1=x, var2=y, n=n, stat=float(srho), p=float(sp)))
            rows.append(dict(level=level, scope=scope, method="kendall",
                              var1=x, var2=y, n=n, stat=float(ktau), p=float(kp)))
    return pd.DataFrame(rows)


def boot_pair_ci(x, y, method="spearman", B=300, seed=0, min_n=MIN_N):
    """Percentile bootstrap CI for one pairwise Spearman/Kendall correlation."""
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    mask = np.isfinite(x) & np.isfinite(y)
    x, y = x[mask], y[mask]
    n = len(x)
    if n < min_n:
        return dict(point=np.nan, lo=np.nan, hi=np.nan, n=n)
    fn = spearmanr if method == "spearman" else kendalltau
    point = float(fn(x, y)[0])
    rng = np.random.default_rng(seed)
    reps = np.empty(B)
    for b in range(B):
        idx = rng.integers(0, n, n)
        reps[b] = fn(x[idx], y[idx])[0]
    lo, hi = np.nanpercentile(reps, [2.5, 97.5])
    return dict(point=point, lo=float(lo), hi=float(hi), n=n)


def _partial_r_from_ranks(ranks: np.ndarray, k: int, chan: np.ndarray | None,
                           idx: np.ndarray) -> float:
    """One partial-correlation evaluation: ranks[idx] -> (optionally FE-demean)
    -> OLS-residualise columns 0,1 against columns 2..2+k -> Pearson r of residuals.
    """
    R = ranks[idx]
    if chan is not None:
        g = chan[idx]
        dfR = pd.DataFrame(R)
        dfR["g"] = g
        R = dfR.groupby("g").transform(lambda s: s - s.mean()).to_numpy()
    x_, y_ = R[:, 0], R[:, 1]
    C = R[:, 2:2 + k]
    m = len(x_)
    X = np.column_stack([np.ones(m), C]) if k > 0 else np.ones((m, 1))
    bx, *_ = np.linalg.lstsq(X, x_, rcond=None)
    by, *_ = np.linalg.lstsq(X, y_, rcond=None)
    rx = x_ - X @ bx
    ry = y_ - X @ by
    denom = np.sqrt((rx ** 2).sum() * (ry ** 2).sum())
    return float((rx * ry).sum() / denom) if denom > 0 else np.nan


def partial_spearman(df: pd.DataFrame, x: str, y: str, controls: list[str],
                      fe_col: str | None = None, B: int = 500, seed: int = 0,
                      min_n: int = MIN_N):
    """Partial Spearman correlation of x,y controlling for `controls` (rank-OLS
    residualisation), optionally with channel fixed effects (demean-by-channel
    before residualising, i.e. the within estimator via Frisch-Waugh-Lovell).

    Returns dict(r, p, lo, hi, n). Bootstrap CI resamples rows and redoes the
    whole rank -> (FE-demean) -> OLS -> correlate pipeline each replicate.
    """
    cols = [x, y] + controls + ([fe_col] if fe_col else [])
    sub = df[cols].dropna().copy()
    n = len(sub)
    if n < min_n:
        return dict(r=np.nan, p=np.nan, lo=np.nan, hi=np.nan, n=n)
    ranks = sub[[x, y] + controls].rank().to_numpy(dtype=float)
    chan = sub[fe_col].to_numpy() if fe_col else None
    k = len(controls)
    idx0 = np.arange(n)
    point = _partial_r_from_ranks(ranks, k, chan, idx0)
    dof = n - 2 - k - (0 if fe_col is None else 0)  # FE dof cost ignored (conservative CI via bootstrap instead)
    if dof > 0 and np.isfinite(point) and abs(point) < 1:
        tstat = point * np.sqrt(dof) / np.sqrt(1 - point ** 2)
        p = float(2 * (1 - tdist.cdf(abs(tstat), dof)))
    else:
        p = np.nan
    rng = np.random.default_rng(seed)
    reps = np.empty(B)
    for b in range(B):
        idx = rng.integers(0, n, n)
        reps[b] = _partial_r_from_ranks(ranks, k, chan, idx)
    lo, hi = np.nanpercentile(reps, [2.5, 97.5])
    return dict(r=point, p=p, lo=float(lo), hi=float(hi), n=n)
