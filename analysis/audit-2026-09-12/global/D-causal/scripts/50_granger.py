"""D-causal 50_granger.py -- PLAN.md S2-D.7: Granger causality on cross-channel
daily view series. [speculative] throughout: Granger causality is predictive
precedence ("does channel A's past help predict channel B's future, beyond B's
own past"), not causation -- and with 47 channels sharing one German
smart-home/tech niche over a 110-day window, a shared external driver
(a product launch, a trade show, a platform-wide change) will show up as
"Granger causality" between channels that never interact at all. Findings here
are flagged speculative unless something is extraordinary.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/D-causal/scripts/50_granger.py
"""
from __future__ import annotations

import sys
import warnings
from itertools import permutations
from pathlib import Path

import numpy as np
import pandas as pd
from statsmodels.tsa.stattools import adfuller, grangercausalitytests, kpss

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
DATA = OUT / "data"
DATA.mkdir(parents=True, exist_ok=True)
AUDIT_SCRIPTS = OUT.parent.parent / "scripts"
sys.path.insert(0, str(AUDIT_SCRIPTS))
import dk  # noqa: E402

SCRIPT = "global/D-causal/scripts/50_granger.py"

# Common window: all 47 channels are onboarded by 2026-06-28; the last onboarding
# wave's first full day is 2026-06-29. The 207h collector blackout is excised.
WIN_START = pd.Timestamp("2026-06-29", tz="UTC")
WIN_END = pd.Timestamp("2026-09-12", tz="UTC")  # exclusive of the partial last day
BLACKOUT_START = pd.Timestamp("2026-08-07", tz="UTC")
BLACKOUT_END = pd.Timestamp("2026-08-16", tz="UTC")
MAXLAG = 2  # fixed a priori (days) to avoid a second layer of multiple-comparison inflation


def build_daily_series():
    vids = dk.load("videos", columns=["id", "channel_id"])
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
    vs = vs.dropna(subset=["observed_at", "views"])
    vs = vs[(vs["observed_at"] >= WIN_START - pd.Timedelta(days=1)) &
            (vs["observed_at"] < WIN_END)]
    vs = vs.merge(vids, left_on="video_id", right_on="id", how="left")
    vs["day"] = vs["observed_at"].dt.floor("D")
    daily_last = (vs.sort_values(["video_id", "observed_at"])
                  .groupby(["video_id", "day"])["views"].last().reset_index())
    piv = daily_last.pivot(index="video_id", columns="day", values="views")
    all_days = pd.date_range(WIN_START - pd.Timedelta(days=1), WIN_END - pd.Timedelta(days=1),
                              freq="D", tz="UTC")
    piv = piv.reindex(columns=all_days).ffill(axis=1)
    piv["channel_id"] = vids.set_index("id")["channel_id"].reindex(piv.index).to_numpy()
    chan_daily = piv.groupby("channel_id").sum(numeric_only=True)
    chan_incr = chan_daily.diff(axis=1).iloc[:, 1:]  # drop the seed day used only for ffill/diff

    keep_days = [d for d in chan_incr.columns if not (BLACKOUT_START <= d < BLACKOUT_END)]
    chan_incr = chan_incr[keep_days]
    return chan_incr


def stationarity_report(chan_incr: pd.DataFrame):
    rows = []
    for cid, series in chan_incr.iterrows():
        x = series.to_numpy(dtype=float)
        x = x[np.isfinite(x)]
        if len(x) < 20:
            rows.append(dict(channel_id=cid, n=len(x), adf_p=np.nan, kpss_p=np.nan,
                              stationary=None))
            continue
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            adf_p = adfuller(x, autolag="AIC")[1]
            try:
                kpss_p = kpss(x, regression="c", nlags="auto")[1]
            except Exception:
                kpss_p = np.nan
        # ADF rejects unit root (p<0.05) AND KPSS fails to reject stationarity
        # (p>0.05) => consistent evidence of stationarity.
        stat = bool(adf_p < 0.05 and (np.isnan(kpss_p) or kpss_p > 0.05))
        rows.append(dict(channel_id=cid, n=len(x), adf_p=adf_p, kpss_p=kpss_p, stationary=stat))
    return pd.DataFrame(rows)


def run_granger(chan_incr: pd.DataFrame, maxlag=MAXLAG):
    channels = list(chan_incr.index)
    rows = []
    for a, b in permutations(channels, 2):
        xa = chan_incr.loc[a].to_numpy(dtype=float)
        xb = chan_incr.loc[b].to_numpy(dtype=float)
        mask = np.isfinite(xa) & np.isfinite(xb)
        if mask.sum() < 20:
            continue
        data = np.column_stack([xb[mask], xa[mask]])  # [effect, cause] per statsmodels convention
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                res = grangercausalitytests(data, maxlag=[maxlag])
            p = res[maxlag][0]["ssr_ftest"][1]
        except Exception:
            continue
        rows.append(dict(cause=a, effect=b, lag=maxlag, p=float(p)))
    return pd.DataFrame(rows)


def fig_top_out_links(g: pd.DataFrame, ch_map):
    sig = g[g["reject_fdr"]]
    counts = sig.groupby("cause").size().sort_values(ascending=False)
    counts.index = [ch_map.get(c, c) for c in counts.index]
    if counts.empty:
        print("d_granger_out_links: no BH-FDR-significant pairs -- skipped")
        return
    top = counts.head(20)
    fig, ax = dk.fig(7.5, max(3.5, 0.28 * len(top) + 1.0))
    ax.barh(range(len(top)), top.to_numpy(), color=dk.NEUTRAL)
    ax.set_yticks(range(len(top)))
    ax.set_yticklabels(top.index, fontsize=7.5)
    ax.invert_yaxis()
    ax.set_xlabel(f"channels this one Granger-precedes (of 46 possible), q<=0.05, lag={MAXLAG}d")
    ax.set_title(f"Most frequent 'leading' channels in the pairwise Granger screen "
                 f"({int(sig.shape[0])} of {len(g)} pairs significant after BH-FDR)")
    dk.save(fig, "d_granger_out_links",
            title="Channels most often 'Granger-precedes' another channel's daily view "
                  "series, BH-FDR-significant pairs at lag=2 days",
            tables=["video_stats", "videos"], script=SCRIPT, n=f"{len(g)} pairs tested",
            date_range="2026-06-29..2026-09-12 (blackout excised)", level="global",
            note="Granger causality is predictive precedence, not causation. With 47 "
                 "channels sharing one niche over 110 days, a shared external driver "
                 "produces exactly this pattern without any channel influencing another. "
                 "[speculative]")


if __name__ == "__main__":
    chan_incr = build_daily_series()
    chan_incr.to_csv(DATA / "50_granger_daily_series.csv")
    print(f"daily series: {chan_incr.shape[0]} channels x {chan_incr.shape[1]} days "
          f"({chan_incr.columns.min().date()}..{chan_incr.columns.max().date()}, "
          "blackout excised)")

    stat = stationarity_report(chan_incr)
    stat.to_csv(DATA / "50_granger_stationarity.csv", index=False)
    n_stat = int(stat["stationary"].sum(skipna=True))
    print(f"stationarity (ADF+KPSS on daily view increments): {n_stat}/{len(stat)} channels "
          "test as stationary at the first difference; series used as-is for Granger "
          "(daily increments, not cumulative views, which is already a first difference "
          "of the raw view-count series)")

    g = run_granger(chan_incr)
    rej, q = dk.bh_fdr(g["p"].to_numpy())
    g["q_fdr"] = q
    g["reject_fdr"] = rej
    g.to_csv(DATA / "50_granger_pairs.csv", index=False)
    n_sig = int(g["reject_fdr"].sum())
    print(f"Granger: {len(g)} directed pairs tested (47x46), lag={MAXLAG}d fixed a priori; "
          f"{n_sig} survive BH-FDR q<=0.05 ({n_sig/len(g):.1%})")

    ch_map = dk.channel_map().set_index("id")["handle"].to_dict()
    fig_top_out_links(g, ch_map)
    print("done")
