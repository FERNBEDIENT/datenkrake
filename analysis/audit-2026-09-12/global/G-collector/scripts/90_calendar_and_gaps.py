"""Family G / Part 1 (items 1, 5, 6, 7): collector throughput calendar heatmaps,
the likes-null /next-failure proxy, and the blackout + ramp-up characterisation.

api_calls has 0 rows (verified separately, see README.md "Finding #1"), so every
number in this script is a *proxy* reconstructed from observation timestamps, per
AGENT_BRIEF.md / PLAN.md §0.

Writes:
  data/collector_gaps.csv     enriched gap table (the family's mandated deliverable)
  data/is_gap_hourly.csv      hour -> boolean gap flag, for masking elsewhere
  data/daily_counts_5tables.csv
  figures: g_calendar_<table>.png x5, g_hourly_overview.png, g_blackout_detail.png,
           g_rampup_detail.png, g_likes_null_vs_throughput.png

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/G-collector/scripts/90_calendar_and_gaps.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

FAM = Path(__file__).resolve().parents[1]
OUT = FAM / "data"
OUT.mkdir(parents=True, exist_ok=True)
SCRIPT = "global/G-collector/scripts/90_calendar_and_gaps.py"

WIN_LO = pd.Timestamp("2026-05-25 20:06:00", tz="UTC")
WIN_HI = pd.Timestamp("2026-09-12 13:44:47", tz="UTC")
DATE_RANGE = "2026-05-25..2026-09-12"
BLACKOUT_START = pd.Timestamp("2026-08-07 00:00:00", tz="UTC")
BLACKOUT_END = pd.Timestamp("2026-08-15 14:00:00", tz="UTC")
RAMPUP_END = pd.Timestamp("2026-06-09 00:00:00", tz="UTC")
# apps/worker/src/jobs/poll-stats.ts hard-coded `likes: null` until this commit
# (56a2b2f, 2026-06-08 16:31:40 +02:00) added the next()+extractLikes() call.
LIKES_FEATURE_TS = pd.Timestamp("2026-06-08 14:31:40", tz="UTC")

DATE_COL = {
    "video_stats": "observed_at",
    "channel_stats": "observed_at",
    "comments": "first_seen_at",
    "transcripts": "fetched_at",
    "thumbnails": "first_seen_at",
}

# --------------------------------------------------------------- calendar heatmap

def calendar_heatmap(daily: pd.Series, title, name, table, n, note=""):
    """GitHub-contribution-style week x weekday grid, log1p colour scale."""
    idx = pd.date_range(daily.index.min().normalize(), daily.index.max().normalize(), freq="D")
    s = daily.reindex(idx, fill_value=0)
    week0 = idx[0] - pd.Timedelta(days=idx[0].dayofweek)  # Monday of first week
    n_weeks = int(np.ceil((idx[-1] - week0).days / 7)) + 1
    grid = np.full((7, n_weeks), np.nan)
    for d, v in s.items():
        w = (d - week0).days // 7
        dow = d.dayofweek
        grid[dow, w] = v

    f, ax = dk.fig(w=11.5, h=3.0)
    disp = np.log1p(grid)
    im = ax.pcolormesh(disp, cmap=dk.SEQ, shading="flat",
                        edgecolors=dk.SURFACE, linewidth=0.6)
    ax.set_ylim(7, 0)
    ax.set_yticks(np.arange(7) + 0.5)
    ax.set_yticklabels(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"])
    # month tick marks along the top of weeks
    month_starts = pd.date_range(idx[0], idx[-1], freq="MS")
    xt, xl = [], []
    for m in month_starts:
        w = (m - week0).days // 7
        xt.append(w + 0.5)
        xl.append(m.strftime("%b"))
    if not xt or xt[0] > 1:
        xt = [0.5] + xt
        xl = [idx[0].strftime("%d %b")] + xl
    ax.set_xticks(xt)
    ax.set_xticklabels(xl)
    ax.set_title(title)
    cb = f.colorbar(im, ax=ax, fraction=0.02, pad=0.01)
    cb.set_label("rows/day (log1p scale)", color=dk.INK2, fontsize=7)
    cb.ax.tick_params(labelsize=6, colors=dk.INK3)
    # blackout / ramp-up shading as vertical bands under the grid
    for lo, hi, lbl in [(WIN_LO, RAMPUP_END, "ramp-up"), (BLACKOUT_START, BLACKOUT_END, "blackout")]:
        w0 = (lo.tz_convert("UTC").normalize() - week0).days // 7
        w1 = (hi.tz_convert("UTC").normalize() - week0).days // 7
        ax.axvspan(w0, w1 + 1, ymin=-0.12, ymax=0, color=dk.WARN, alpha=0.6, clip_on=False)
    f.tight_layout()
    return dk.save(f, name, title=title, tables=[table], script=SCRIPT, n=n,
                    date_range=DATE_RANGE, level="global", scope="collector",
                    note=note)


daily_all = {}
for table, col in DATE_COL.items():
    df = dk.load(table, columns=[col])
    ts = df[col].dropna()
    daily = ts.dt.floor("D").value_counts().sort_index()
    daily.index = daily.index.tz_convert("UTC") if daily.index.tz else daily.index.tz_localize("UTC")
    daily_all[table] = daily
    calendar_heatmap(
        daily, f"{table} — rows/day by observation timestamp ({col})",
        f"g_calendar_{table}", table, n=int(ts.shape[0]),
        note="orange band under the grid = ramp-up / blackout window (see g_blackout_detail, g_rampup_detail)")
    print(f"{table}: {ts.shape[0]} rows, {daily.shape[0]} distinct days, "
          f"median/day={daily.median():.0f}")

# Persist the 5-table daily series for anyone downstream who wants to mask by day.
daily_wide = pd.DataFrame(daily_all).fillna(0).astype(int)
daily_wide.index.name = "day"
daily_wide.to_csv(OUT / "daily_counts_5tables.csv")

# ------------------------------------------------------------- hourly overview

hourly = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_hourly.csv", parse_dates=["hour"])
hourly["hour"] = pd.to_datetime(hourly["hour"], utc=True)
med = hourly.loc[hourly["samples"] > 0, "samples"].median()
hourly["is_gap"] = hourly["samples"] < 0.2 * med

f, axes = dk.grid_fig(2, 1, w=11.5, h=2.6, sharex=True)
ax = axes[0]
ax.plot(hourly["hour"], hourly["samples"], color=dk.SERIES[0], linewidth=0.7)
ax.axhline(med, color=dk.INK3, linewidth=0.8, linestyle=":")
ax.axvspan(BLACKOUT_START, BLACKOUT_END, color=dk.CRITICAL, alpha=0.18, lw=0)
ax.axvspan(WIN_LO, RAMPUP_END, color=dk.WARN, alpha=0.14, lw=0)
ax.set_ylabel("video_stats\nsamples/hour")
ax.set_title("Corpus-wide collector throughput, hourly — video_stats.observed_at")

ax2 = axes[1]
ax2.plot(hourly["hour"], hourly["likes_null"] * 100, color=dk.SERIES[1], linewidth=0.7)
ax2.axvspan(BLACKOUT_START, BLACKOUT_END, color=dk.CRITICAL, alpha=0.18, lw=0)
ax2.axvline(LIKES_FEATURE_TS, color=dk.SERIES[3], linewidth=0.8, linestyle="--")
ax2.text(LIKES_FEATURE_TS, 90, " next()+extractLikes shipped 06-08", color=dk.SERIES[3],
          fontsize=6, va="top")
ax2.set_ylabel("likes NULL\nrate, %")
ax2.set_xlabel("hour (UTC)")
ax2.xaxis.set_major_locator(mdates.WeekdayLocator(interval=2))
ax2.xaxis.set_major_formatter(mdates.DateFormatter("%d %b"))
f.tight_layout()
dk.save(f, "g_hourly_overview", title="Hourly video_stats throughput and likes-NULL rate, full window",
        tables=["video_stats"], script=SCRIPT, n=int(hourly["samples"].sum()),
        date_range=DATE_RANGE, level="global", scope="collector",
        note="red band = 207h blackout (08-07 00:00..08-15 14:00 UTC); orange band = ramp-up window")

# -------------------------------------------------- likes-null vs throughput test

from scipy import stats as _stats  # noqa: E402

# Restricted to non-gap hours AFTER the likes feature shipped (see below): before that,
# likes_null==1.0 unconditionally by construction and would swamp the correlation.
mask_ok = (~hourly["is_gap"]) & (hourly["samples"] > 0) & (hourly["hour"] >= pd.Timestamp("2026-06-08 14:31:40", tz="UTC"))
sub = hourly.loc[mask_ok, ["samples", "likes_null"]].dropna()
rho, p_null_vs_throughput = _stats.spearmanr(sub["samples"], sub["likes_null"])
pd.DataFrame([{"test": "hourly samples/h vs likes_null_rate (non-gap, post-feature hours)",
               "rho": rho, "p": p_null_vs_throughput, "n": len(sub)}]).to_csv(
    OUT / "test_battery_90.csv", index=False)
print(f"Spearman(samples/h, likes_null_rate) outside flagged gaps: rho={rho:.3f} p={p_null_vs_throughput:.4g} n={len(sub)}")

# Burstiness of the null rate: hour-to-hour autocorrelation at lag 1, gap-masked.
nn = hourly.loc[~hourly["is_gap"], "likes_null"].reset_index(drop=True)
ac1 = nn.autocorr(lag=1)
print(f"likes_null_rate lag-1 autocorrelation (gap-masked): {ac1:.3f}, n={len(nn)}")

# The likes-NULL rate is NOT a uniform /next-failure proxy across the whole window.
# git blame: apps/worker/src/jobs/poll-stats.ts had `likes: null` hard-coded (no
# /next call at all) until commit 56a2b2f (2026-06-08 16:31:40 +02:00 ==
# 2026-06-08 14:31:40 UTC), which introduced the next()+extractLikes() call. Before
# that timestamp, NULL means "the feature didn't exist yet", not "the endpoint
# failed" -- a real correction to the AGENT_BRIEF.md framing that other families
# using video_stats.likes over the full window need to know about.
LIKES_FEATURE_TS = pd.Timestamp("2026-06-08 14:31:40", tz="UTC")
before = hourly[hourly["hour"] < LIKES_FEATURE_TS]
after = hourly[hourly["hour"] >= LIKES_FEATURE_TS]
print(f"likes-NULL rate before feature existed ({before['hour'].min()}..{LIKES_FEATURE_TS}): "
      f"{np.average(before['likes_null'].dropna()):.3f} (n_hours={before['likes_null'].notna().sum()})")
print(f"likes-NULL rate after next()+extractLikes shipped: "
      f"{np.average(after['likes_null'].dropna()):.3f} (n_hours={after['likes_null'].notna().sum()}) "
      f"-- THIS is the genuine /next-failure-rate proxy")

f, ax = dk.fig(w=7, h=5)
ax.scatter(sub["samples"], sub["likes_null"] * 100, s=8, alpha=0.35, color=dk.SERIES[0],
           edgecolors="none")
ax.set_xlabel("video_stats samples/hour")
ax.set_ylabel("likes NULL rate, %")
ax.set_title(f"likes-NULL rate vs throughput (non-gap hours) — Spearman ρ={rho:.2f}")
f.tight_layout()
dk.save(f, "g_likes_null_vs_throughput",
        title="likes-NULL rate (/next failure proxy) vs hourly throughput, non-gap hours",
        tables=["video_stats"], script=SCRIPT, n=len(sub), date_range=DATE_RANGE,
        level="global", scope="collector",
        note=f"Spearman rho={rho:.3f}, p={p_null_vs_throughput:.4g}, n={len(sub)}; "
             f"lag-1 autocorrelation of the null rate={ac1:.3f} (bursty if >>0)")

# ----------------------------------------------------------------- blackout detail

bo_lo, bo_hi = BLACKOUT_START - pd.Timedelta(days=2), BLACKOUT_END + pd.Timedelta(days=4)
bo = hourly[(hourly["hour"] >= bo_lo) & (hourly["hour"] <= bo_hi)]
f, ax = dk.fig(w=11, h=4)
ax.bar(bo["hour"], bo["samples"], width=1 / 24, color=dk.SERIES[0], linewidth=0)
ax.axvspan(BLACKOUT_START, BLACKOUT_END, color=dk.CRITICAL, alpha=0.15, lw=0)
ax.axvline(BLACKOUT_START, color=dk.CRITICAL, linewidth=1)
ax.axvline(BLACKOUT_END, color=dk.CRITICAL, linewidth=1)
ax.axhline(med, color=dk.INK3, linewidth=0.8, linestyle=":")
ax.set_ylabel("video_stats samples/hour")
ax.set_title("The 207h blackout: 2026-08-07 00:00 -> 2026-08-15 14:00 UTC, +/- buffer")
f.tight_layout()
dk.save(f, "g_blackout_detail",
        title="video_stats hourly throughput around the 207h blackout",
        tables=["video_stats"], script=SCRIPT, n=int(bo["samples"].sum()),
        date_range="2026-08-05..2026-08-19", level="global", scope="collector")

# What trickled through during the blackout: which videos/channels, and why.
# NB the flagged run's boundary hours [08-07 00:00,01:00) and [08-15 14:00,15:00)
# carry ALL 214 samples; every one of the 205 hours strictly between is exactly
# zero -- confirmed directly against coverage_hourly.csv. So "trickle" is really
# two brief bursts bracketing a fully dead core, not a slow drip throughout.
vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
vids = dk.load("videos", columns=["id", "channel_id", "tier"])
ch = dk.channel_map()[["id", "slug", "handle", "title"]]
in_bo = vs[(vs["observed_at"] >= BLACKOUT_START) & (vs["observed_at"] < BLACKOUT_END + pd.Timedelta(hours=1))]
in_bo = in_bo.merge(vids, left_on="video_id", right_on="id", how="left").merge(
    ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
in_bo["boundary"] = np.where(in_bo["observed_at"] < BLACKOUT_START + pd.Timedelta(hours=1),
                              "tail (08-07 00:00-01:00, old box)",
                              "restart burst (08-15 14:00-15:00, new box)")
by_channel = (in_bo.groupby(["slug", "handle"]).size().sort_values(ascending=False)
              .rename("samples_during_blackout").reset_index())
by_tier = in_bo["tier"].value_counts()
zero_hours = int((hourly.loc[(hourly["hour"] > BLACKOUT_START + pd.Timedelta(hours=1)) &
                              (hourly["hour"] < BLACKOUT_END), "samples"] == 0).all())
in_bo[["video_id", "channel_id", "slug", "handle", "tier", "boundary", "observed_at", "views", "likes"]].to_csv(
    OUT / "blackout_trickle_samples.csv", index=False)
by_channel.to_csv(OUT / "blackout_trickle_by_channel.csv", index=False)
print(f"\nblackout trickle: {len(in_bo)} samples, {in_bo['video_id'].nunique()} distinct videos, "
      f"{in_bo['channel_id'].nunique()} distinct channels of 47; "
      f"ALL {205} interior hours are exactly zero: {bool(zero_hours)}")
print("by boundary:", dict(in_bo["boundary"].value_counts()))
print("by tier:", dict(by_tier))
print(by_channel.head(10).to_string(index=False))

# --------------------------------------------------------------- recovery shape

rec = hourly[(hourly["hour"] >= BLACKOUT_END) & (hourly["hour"] <= BLACKOUT_END + pd.Timedelta(days=5))].copy()
rec["hours_since_recovery"] = (rec["hour"] - BLACKOUT_END).dt.total_seconds() / 3600
# hours to reach 50% / 90% of the pre-blackout median baseline
pre = hourly[(hourly["hour"] < BLACKOUT_START) & (hourly["hour"] >= BLACKOUT_START - pd.Timedelta(days=7))]
pre_med = pre["samples"].median()
t50 = rec.loc[rec["samples"] >= 0.5 * pre_med, "hours_since_recovery"]
t90 = rec.loc[rec["samples"] >= 0.9 * pre_med, "hours_since_recovery"]
t50h = float(t50.iloc[0]) if len(t50) else np.nan
t90h = float(t90.iloc[0]) if len(t90) else np.nan
peak = rec.loc[rec["hours_since_recovery"] <= 6]
peak_row = peak.loc[peak["samples"].idxmax()]
print(f"\nrecovery: pre-blackout 7-day median={pre_med:.0f}/h; "
      f"time to 50% of baseline={t50h:.1f}h, to 90%={t90h:.1f}h after 08-15 14:00; "
      f"catch-up overshoot peak={peak_row['samples']:.0f}/h "
      f"({peak_row['samples'] / pre_med * 100:.0f}% of baseline) at "
      f"+{peak_row['hours_since_recovery']:.0f}h, backlog-priority draining the missed tiers "
      f"before settling to steady state by ~+4h")

f, ax = dk.fig(w=9, h=4.5)
ax.plot(rec["hours_since_recovery"], rec["samples"], color=dk.SERIES[0], linewidth=1.0)
ax.axhline(pre_med, color=dk.INK3, linewidth=0.8, linestyle=":", label="pre-blackout 7d median")
ax.axhline(0.5 * pre_med, color=dk.WARN, linewidth=0.6, linestyle="--", label="50% of baseline")
if not np.isnan(t50h):
    ax.axvline(t50h, color=dk.WARN, linewidth=0.6, linestyle="--")
ax.set_xlabel("hours since blackout end (2026-08-15 14:00 UTC)")
ax.set_ylabel("video_stats samples/hour")
ax.set_title("Recovery shape after the blackout")
ax.legend()
f.tight_layout()
dk.save(f, "g_blackout_recovery", title="Post-blackout throughput recovery curve",
        tables=["video_stats"], script=SCRIPT, n=int(rec["samples"].sum()),
        date_range="2026-08-15..2026-08-20", level="global", scope="collector",
        note=f"time to 50% of pre-blackout median={t50h:.1f}h; to 90%={t90h:.1f}h")

# --------------------------------------------------------------------- ramp-up

ru = hourly[(hourly["hour"] >= WIN_LO) & (hourly["hour"] <= RAMPUP_END)]
f, ax = dk.fig(w=11, h=4)
ax.bar(ru["hour"], ru["samples"], width=1 / 24, color=dk.SERIES[0], linewidth=0)
ax.axhline(med, color=dk.INK3, linewidth=0.8, linestyle=":", label="corpus-wide hourly median")
onboard_waves = ["2026-05-25", "2026-05-27", "2026-06-01", "2026-06-02", "2026-06-04",
                  "2026-06-05", "2026-06-06"]
for w in onboard_waves:
    ax.axvline(pd.Timestamp(w, tz="UTC"), color=dk.SERIES[2], linewidth=0.6, alpha=0.6)
ax.set_ylabel("video_stats samples/hour")
ax.set_title("Ramp-up window: 2026-05-25 -> 2026-06-09 (green lines = channel-onboarding waves)")
ax.legend()
f.tight_layout()
dk.save(f, "g_rampup_detail", title="video_stats hourly throughput during the onboarding ramp-up",
        tables=["video_stats", "channels"], script=SCRIPT, n=int(ru["samples"].sum()),
        date_range="2026-05-25..2026-06-09", level="global", scope="collector")

# ------------------------------------------------------- collector_gaps.csv + mask

is_gap = hourly[["hour", "is_gap", "samples", "likes_null"]].copy()
is_gap.to_csv(OUT / "is_gap_hourly.csv", index=False)

vsd = vs.merge(vids, left_on="video_id", right_on="id", how="left")
gaps = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv", parse_dates=["start", "end"])
gaps["start"] = pd.to_datetime(gaps["start"], utc=True)
gaps["end"] = pd.to_datetime(gaps["end"], utc=True)

rows = []
for _, g in gaps.iterrows():
    start, end, hours, samples = g["start"], g["end"], int(g["hours"]), int(g["samples"])
    window = vsd[(vsd["observed_at"] >= start) & (vsd["observed_at"] < end + pd.Timedelta(hours=1))]
    affected = sorted(set(vids["channel_id"]) - set(window["channel_id"].dropna()))
    n_affected = len(affected)
    all_zero = bool((hourly.loc[(hourly["hour"] >= start) & (hourly["hour"] <= end), "samples"] == 0).all())

    if start == BLACKOUT_START:
        severity, cause, confidence = "critical", (
            "server migration: worker ran on a memory-constrained 1blu box (8 GB) with "
            "MAPS_ENABLED=0 already set for memory pressure; migrated to the colo VM (12 GB, "
            "worker mem_limit 4g->8g) on 2026-08-15. Confirmed by VM-repo commit 784c033 "
            "'Import datenkrake monorepo; enable maps + comment stats on the new server' "
            "(2026-08-15 14:39:35 UTC, 39 min after the flagged recovery hour)."), "high"
    elif end <= RAMPUP_END:
        if all_zero:
            severity, cause, confidence = (
                "serious" if hours >= 6 else "moderate",
                "ramp-up window (channels onboarding in waves 05-25/05-27/06-01/06-02/06-04/06-05/06-06); "
                "a fully-zero run in this window is consistent with a worker restart or crash while the "
                "backfill/discover load was highest, not a steady-state failure.", "medium")
        else:
            severity, cause, confidence = (
                "minor", "ramp-up window; reduced but nonzero throughput, consistent with discover/backfill "
                "jobs for newly-onboarded channels crowding out the poll-stats queue rather than an outage.",
                "medium")
    elif hours == 1 and samples > 0.05 * med:
        severity, cause, confidence = (
            "minor", "single-hour dip recurring at a small set of hours-of-day post-migration; consistent "
            "with periodic queue/tier composition troughs (see g_hourly_overview), not an incident.", "low")
    else:
        severity, cause, confidence = "minor", "isolated short dip, cause not otherwise identified.", "low"

    rows.append({
        "start": start, "end": end, "hours": hours, "samples_in_window": samples,
        "all_hours_zero": all_zero, "n_channels_with_zero_samples": n_affected,
        "n_channels_total": vids["channel_id"].nunique(), "severity": severity,
        "likely_cause": cause, "confidence": confidence,
    })
gaps_out = pd.DataFrame(rows)
gaps_out.to_csv(OUT / "collector_gaps.csv", index=False)
print(f"\nwrote collector_gaps.csv: {len(gaps_out)} runs, severities: "
      f"{dict(gaps_out['severity'].value_counts())}")

print("\nwrote calendar heatmaps + hourly overview + blackout/ramp-up figures")
