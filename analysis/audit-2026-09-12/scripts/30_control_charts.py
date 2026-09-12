"""Family C, part 4: CUSUM / EWMA control charts (PLAN.md Sec.2-C item 6).

Runs on the per-channel daily aggregate view-rate cached by 30_pipeline.py
(sum of gap-masked per-video daily increments -> already excludes the
blackout and the other 90 flagged collector-coverage windows).

Baseline per channel is robust (median / MAD), not the sample mean, so a
single viral day does not itself blow out the control limits used to detect
the NEXT shift.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_control_charts.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd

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
SCRIPT = "scripts/30_control_charts.py"

MIN_DAYS = 30   # gate: channel needs >=30 valid daily-agg days for a control chart
CUSUM_K_SIGMA = 0.5
CUSUM_H_SIGMA = 5.0
EWMA_LAMBDA = 0.2
EWMA_L = 3.0


def robust_baseline(x):
    med = np.nanmedian(x)
    mad = np.nanmedian(np.abs(x - med))
    sigma = 1.4826 * mad if mad > 0 else np.nanstd(x)
    return med, max(sigma, 1e-9)


def cusum(x, mu0, sigma, k_sigma=CUSUM_K_SIGMA, h_sigma=CUSUM_H_SIGMA):
    k = k_sigma * sigma
    h = h_sigma * sigma
    cplus = np.zeros(len(x))
    cminus = np.zeros(len(x))
    for i in range(1, len(x)):
        xi = x[i] if np.isfinite(x[i]) else mu0
        cplus[i] = max(0, cplus[i - 1] + (xi - mu0 - k))
        cminus[i] = min(0, cminus[i - 1] + (xi - mu0 + k))
    alarm = (cplus > h) | (cminus < -h)
    return cplus, cminus, alarm, h


def ewma(x, mu0, sigma, lam=EWMA_LAMBDA, L=EWMA_L):
    z = np.full(len(x), np.nan)
    z_prev = mu0
    for i in range(len(x)):
        xi = x[i] if np.isfinite(x[i]) else z_prev
        z_prev = lam * xi + (1 - lam) * z_prev
        z[i] = z_prev
    t = np.arange(1, len(x) + 1)
    width = L * sigma * np.sqrt(lam / (2 - lam) * (1 - (1 - lam) ** (2 * t)))
    ucl, lcl = mu0 + width, mu0 - width
    alarm = (z > ucl) | (z < lcl)
    return z, ucl, lcl, alarm


def run_channel(day_index, values):
    mu0, sigma = robust_baseline(values)
    cplus, cminus, cusum_alarm, h = cusum(values, mu0, sigma)
    z, ucl, lcl, ewma_alarm = ewma(values, mu0, sigma)
    return dict(mu0=mu0, sigma=sigma, cplus=cplus, cminus=cminus, cusum_alarm=cusum_alarm,
                cusum_h=h, ewma=z, ewma_ucl=ucl, ewma_lcl=lcl, ewma_alarm=ewma_alarm)


def fig_control_smallmultiples(chan_daily, ch_map):
    ch = ch_map[["id", "slug"]].rename(columns={"id": "channel_id"})
    summary_rows = []
    panels = []
    for cid, g in chan_daily.groupby("channel_id"):
        s = g.set_index("day")["views_added"].sort_index()
        idx = pd.date_range(s.index.min(), s.index.max(), freq="D", tz="UTC")
        s = s.reindex(idx)
        n_valid = int(s.notna().sum())
        if n_valid < MIN_DAYS:
            continue
        vals = s.values.astype(float)
        res = run_channel(idx.values, vals)
        n_alarms = int(res["ewma_alarm"].sum())
        summary_rows.append(dict(channel_id=cid, n_valid_days=n_valid,
                                  n_ewma_alarms=n_alarms,
                                  n_cusum_alarms=int(res["cusum_alarm"].sum())))
        panels.append((cid, idx, vals, res, n_alarms))

    if len(panels) < 4:
        print("control charts: n too small")
        return None, pd.DataFrame(summary_rows)

    panels.sort(key=lambda p: p[4], reverse=True)
    show = panels[:12]
    ncols = 4
    nrows = int(np.ceil(len(show) / ncols))
    f, axes = dk.grid_fig(nrows, ncols, w=2.8, h=2.1)
    for ax, (cid, idx, vals, res, n_alarms) in zip(axes.flat, show):
        slug = ch.loc[ch["channel_id"] == cid, "slug"]
        slug = slug.iloc[0] if len(slug) else cid
        t = np.arange(len(idx))
        ax.plot(t, vals, color=dk.NEUTRAL, lw=0.7, alpha=0.7)
        ax.plot(t, res["ewma"], color=dk.SERIES[0], lw=1.3)
        ax.fill_between(t, res["ewma_lcl"], res["ewma_ucl"], color=dk.SERIES[0], alpha=0.12, lw=0)
        alarm_idx = np.where(res["ewma_alarm"])[0]
        if len(alarm_idx):
            ax.scatter(t[alarm_idx], vals[alarm_idx], color=dk.WARN, s=10, zorder=5)
        ax.set_title(f"{slug} (EWMA alarms={n_alarms})", fontsize=6.5, color=dk.INK2)
        ax.tick_params(labelsize=5.2)
    for ax in axes.flat[len(show):]:
        ax.axis("off")
    f.suptitle("EWMA control chart, per-channel daily view-rate "
               "(grey=raw, blue=EWMA+control band, amber=out-of-control day)",
               color=dk.INK, fontsize=9.5, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.94])
    out = dk.save(f, "c_control_chart_ewma_smallmultiples",
                   title="EWMA control charts, 12 channels with the most flagged days",
                   tables=["video_stats", "videos"], script=SCRIPT,
                   n=f"{len(panels)} channels (gate >={MIN_DAYS} valid days), showing top 12",
                   date_range=c30.DATE_RANGE, level="global",
                   note=f"EWMA lambda={EWMA_LAMBDA}, L={EWMA_L}; CUSUM k={CUSUM_K_SIGMA}sigma, "
                        f"h={CUSUM_H_SIGMA}sigma; baseline = per-channel median/MAD.")
    return out, pd.DataFrame(summary_rows)


def main():
    if not (CACHE / "channel_daily_agg.parquet").exists():
        raise SystemExit("run 30_pipeline.py first (channel_daily_agg.parquet missing)")
    chan_daily = pd.read_parquet(CACHE / "channel_daily_agg.parquet")
    ch_map = dk.channel_map()
    _, summary = fig_control_smallmultiples(chan_daily, ch_map)
    summary = summary.merge(ch_map[["id", "slug"]].rename(columns={"id": "channel_id"}),
                             on="channel_id", how="left")
    summary.to_csv(CACHE / "control_chart_summary.csv", index=False)
    print(f"control charts done. {len(summary)} channels processed; "
          f"{int((summary['n_ewma_alarms'] > 0).sum())} with >=1 EWMA alarm day.")


if __name__ == "__main__":
    main()
