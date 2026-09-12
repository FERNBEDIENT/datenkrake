"""Family C, part 2: periodicity (PLAN.md Sec.2-C item 4).

Upload cadence per channel, weekday x hour publishing structure, ACF of the
corpus daily-aggregate view-rate, and a Lomb-Scargle periodogram per channel
checked for a 7-day peak. Reuses the gap-masked per-video daily grids cached
by 30_pipeline.py (run that first).

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_periodicity.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy.signal import lombscargle
from statsmodels.tsa.stattools import acf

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
SCRIPT = "scripts/30_periodicity.py"
WIN_LO = pd.Timestamp("2026-05-25 20:06:00", tz="UTC")
WIN_HI = pd.Timestamp("2026-09-12 13:44:47", tz="UTC")
MIN_UPLOADS_CADENCE = 5   # gate: channel needs >=5 in-window uploads for a cadence estimate
MIN_DAYS_PERIODOGRAM = 60  # gate: channel needs >=60 valid daily-agg points for Lomb-Scargle


def cadence_table(v):
    """Median/IQR days-between-uploads per channel, in-window uploads only."""
    vv = v[(v["published_at"] >= WIN_LO) & (v["published_at"] <= WIN_HI)].copy()
    rows = []
    for slug, g in vv.groupby("slug"):
        pub = g["published_at"].sort_values()
        if len(pub) < MIN_UPLOADS_CADENCE:
            continue
        gaps = pub.diff().dropna().dt.total_seconds() / 86400.0
        rows.append(dict(slug=slug, n_uploads=len(pub),
                          median_gap_days=float(gaps.median()),
                          p25_gap_days=float(gaps.quantile(.25)),
                          p75_gap_days=float(gaps.quantile(.75))))
    return pd.DataFrame(rows)


def fig_cadence(cad):
    if len(cad) < 3:
        print("cadence: n too small")
        return None
    d = cad.sort_values("median_gap_days")
    f, ax = dk.fig(8, 0.28 * len(d) + 1.2)
    y = np.arange(len(d))
    ax.hlines(y, d["p25_gap_days"], d["p75_gap_days"], color=dk.NEUTRAL, lw=2)
    ax.scatter(d["median_gap_days"], y, color=dk.SERIES[0], s=22, zorder=5)
    ax.set_yticks(y)
    ax.set_yticklabels([f"{s}  (n={n})" for s, n in zip(d["slug"], d["n_uploads"])], fontsize=6.5)
    ax.set_xlabel("days between uploads (dot = median, bar = IQR)")
    ax.set_xscale("log")
    ax.set_title("Upload cadence per channel, in-window uploads only "
                 f"(gate: >={MIN_UPLOADS_CADENCE} uploads)")
    f.tight_layout()
    return dk.save(f, "c_cadence_dot_whisker",
                    title="Upload cadence per channel (median + IQR days between uploads)",
                    tables=["videos", "channels"], script=SCRIPT,
                    n=f"{len(d)} channels, window {WIN_LO.date()}..{WIN_HI.date()}",
                    date_range=c30.DATE_RANGE, level="global")


def fig_weekday_hour_heatmap(v):
    vv = v[(v["published_at"] >= WIN_LO) & (v["published_at"] <= WIN_HI)].copy()
    if len(vv) < 50:
        print("weekday/hour heatmap: n too small")
        return None
    vv["dow"] = vv["published_at"].dt.dayofweek  # 0=Mon
    vv["hour"] = vv["published_at"].dt.hour
    mat = np.zeros((7, 24))
    for d, h in zip(vv["dow"], vv["hour"]):
        mat[d, h] += 1
    f, ax = dk.fig(9, 3.6)
    im = ax.imshow(mat, aspect="auto", cmap=dk.SEQ, origin="upper")
    ax.set_yticks(range(7))
    ax.set_yticklabels(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    ax.set_xticks(range(0, 24, 2))
    ax.set_xlabel("publish hour (UTC)")
    ax.set_title(f"Upload timing: weekday x hour-of-day, in-window uploads (N={len(vv)})")
    cb = f.colorbar(im, ax=ax)
    cb.set_label("uploads")
    f.tight_layout()
    return dk.save(f, "c_weekday_hour_heatmap",
                    title="Upload weekday x hour-of-day structure",
                    tables=["videos"], script=SCRIPT, n=len(vv),
                    date_range=c30.DATE_RANGE, level="global",
                    note="published_at clock hour is stored in UTC, not channel-local time.")


def fig_polar_upload_rhythm(v):
    vv = v[(v["published_at"] >= WIN_LO) & (v["published_at"] <= WIN_HI)].copy()
    if len(vv) < 50:
        print("polar rhythm: n too small")
        return None
    hours = vv["published_at"].dt.hour.values
    counts = np.bincount(hours, minlength=24).astype(float)
    theta = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    width = 2 * np.pi / 24 * 0.9
    f = plt.figure(figsize=(6.2, 6.2))
    ax = f.add_subplot(projection="polar")
    ax.set_facecolor(dk.PANEL)
    bars = ax.bar(theta, counts, width=width, color=dk.SERIES[0], edgecolor=dk.SURFACE, linewidth=0.5)
    ax.set_theta_zero_location("N")
    ax.set_theta_direction(-1)
    ax.set_xticks(theta)
    ax.set_xticklabels([f"{h:02d}" for h in range(24)], fontsize=6.5)
    ax.set_yticklabels([])
    ax.set_title(f"Upload rhythm by hour of day, UTC (N={len(vv)} in-window uploads)", pad=20)
    f.tight_layout()
    return dk.save(f, "c_polar_upload_rhythm",
                    title="Polar plot: upload rhythm by hour of day (UTC)",
                    tables=["videos"], script=SCRIPT, n=len(vv),
                    date_range=c30.DATE_RANGE, level="global",
                    note="clock hour stored in UTC (CEST is UTC+2), not necessarily upload intent local time.")


def corpus_daily_series(chan_daily):
    d = chan_daily.groupby("day")["views_added"].sum().sort_index()
    idx = pd.date_range(d.index.min(), d.index.max(), freq="D", tz="UTC")
    d = d.reindex(idx)
    return d


def fig_acf_periodogram_corpus(chan_daily):
    d = corpus_daily_series(chan_daily)
    y = d.values.astype(float)
    ok = np.isfinite(y)
    if ok.sum() < 40:
        print("corpus ACF/periodogram: n too small")
        return None
    y_filled = pd.Series(y).interpolate(limit_direction="both").values
    a = acf(y_filled, nlags=30, fft=True)
    ci = 1.96 / np.sqrt(ok.sum())

    t = np.arange(len(y))[ok].astype(float)
    yv = (y[ok] - np.nanmean(y[ok]))
    periods = np.linspace(2, 30, 400)
    freqs = 2 * np.pi / periods
    power = lombscargle(t, yv, freqs, normalize=True)

    f, axes = plt.subplots(1, 2, figsize=(11, 4.2))
    ax1, ax2 = axes
    ax1.bar(np.arange(len(a)), a, color=dk.SERIES[0], width=0.6)
    ax1.axhline(ci, color=dk.INK3, lw=0.8, ls="--")
    ax1.axhline(-ci, color=dk.INK3, lw=0.8, ls="--")
    ax1.axvline(7, color=dk.WARN, lw=0.8, alpha=0.6)
    ax1.set_xlabel("lag (days)")
    ax1.set_ylabel("autocorrelation")
    ax1.set_title("ACF, corpus daily view-rate")

    ax2.plot(periods, power, color=dk.SERIES[0], lw=1.3)
    ax2.axvline(7, color=dk.WARN, lw=0.8, alpha=0.6)
    ax2.set_xlabel("period (days)")
    ax2.set_ylabel("Lomb-Scargle power (normalised)")
    ax2.set_title("Periodogram, corpus daily view-rate")
    f.suptitle("Weekly periodicity check, corpus-wide aggregate "
               "(amber line = 7-day period)", color=dk.INK, fontsize=10, x=0.02, ha="left")
    f.tight_layout(rect=[0, 0, 1, 0.93])
    p7 = float(power[np.argmin(np.abs(periods - 7))])
    return dk.save(f, "c_acf_periodogram_corpus",
                    title="ACF and Lomb-Scargle periodogram of the corpus daily view-rate",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=f"{int(ok.sum())} valid days of {len(y)}",
                    date_range=c30.DATE_RANGE, level="global",
                    note=f"ACF(lag=7)={a[7]:.3f} (95% band +-{ci:.3f}); "
                         f"Lomb-Scargle power at 7d={p7:.3f}")


def per_channel_periodogram(chan_daily, ch_map):
    rows = []
    for cid, g in chan_daily.groupby("channel_id"):
        s = g.set_index("day")["views_added"].sort_index()
        idx = pd.date_range(s.index.min(), s.index.max(), freq="D", tz="UTC")
        s = s.reindex(idx)
        ok = s.notna().values
        if ok.sum() < MIN_DAYS_PERIODOGRAM:
            continue
        t = np.arange(len(s))[ok].astype(float)
        y = s.values[ok].astype(float)
        y = y - y.mean()
        if np.allclose(y, 0):
            continue
        periods = np.linspace(2, 30, 300)
        freqs = 2 * np.pi / periods
        power = lombscargle(t, y, freqs, normalize=True)
        p7 = float(power[np.argmin(np.abs(periods - 7))])
        rows.append(dict(channel_id=cid, n_valid_days=int(ok.sum()),
                          power_at_7d=p7, power_median=float(np.median(power)),
                          power_max=float(power.max()),
                          period_at_max=float(periods[np.argmax(power)])))
    d = pd.DataFrame(rows).merge(ch_map[["id", "slug"]].rename(columns={"id": "channel_id"}),
                                  on="channel_id", how="left")
    return d


def fig_periodogram_7d_strength(perchan):
    if len(perchan) < 3:
        print("per-channel 7d strength: n too small")
        return None
    d = perchan.copy()
    d["excess_7d"] = d["power_at_7d"] - d["power_median"]
    d = d.sort_values("excess_7d", ascending=False)
    f, ax = dk.fig(8.5, 0.26 * len(d) + 1.2)
    y = np.arange(len(d))
    colors = [dk.SERIES[0] if x > 0 else dk.NEUTRAL for x in d["excess_7d"]]
    ax.barh(y, d["excess_7d"], color=colors)
    ax.set_yticks(y)
    ax.set_yticklabels([f"{s} (n={n}d)" for s, n in zip(d["slug"], d["n_valid_days"])], fontsize=6)
    ax.axvline(0, color=dk.INK3, lw=0.8)
    ax.set_xlabel("Lomb-Scargle power at 7-day period minus that channel's median power across 2-30d")
    ax.set_title(f"7-day upload/view periodicity strength per channel "
                 f"(gate: >={MIN_DAYS_PERIODOGRAM} valid daily-agg days)")
    f.tight_layout()
    return dk.save(f, "c_periodogram_7d_strength_by_channel",
                    title="Per-channel strength of the 7-day periodicity peak",
                    tables=["video_stats", "videos"], script=SCRIPT,
                    n=f"{len(d)} channels", date_range=c30.DATE_RANGE, level="global")


def main():
    if not (CACHE / "channel_daily_agg.parquet").exists():
        raise SystemExit("run 30_pipeline.py first (channel_daily_agg.parquet missing)")
    chan_daily = pd.read_parquet(CACHE / "channel_daily_agg.parquet")
    v = c30.load_video_meta()
    ch_map = dk.channel_map()

    cad = cadence_table(v)
    cad.to_csv(OUT / "cache" / "cadence_per_channel.csv", index=False)
    fig_cadence(cad)
    fig_weekday_hour_heatmap(v)
    fig_polar_upload_rhythm(v)
    fig_acf_periodogram_corpus(chan_daily)
    perchan = per_channel_periodogram(chan_daily, ch_map)
    perchan.to_csv(OUT / "cache" / "periodogram_per_channel.csv", index=False)
    fig_periodogram_7d_strength(perchan)
    print("periodicity done.", len(cad), "channels with cadence,",
          len(perchan), "channels with periodogram")


if __name__ == "__main__":
    main()
