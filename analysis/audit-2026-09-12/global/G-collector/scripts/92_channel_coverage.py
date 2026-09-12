"""Family G / Part 1 item 2: per-channel collector coverage.

Small multiples (horizon-style area per channel, ordered by onboarding cohort) of
daily video_stats sample density since each channel's own tracked_since, plus the
day-coverage-fraction / samples-per-video summary and the three BH-FDR-corrected
tests relating coverage to channel size, cadence and onboarding order.

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/G-collector/scripts/92_channel_coverage.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats as sstats

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

FAM = Path(__file__).resolve().parents[1]
OUT = FAM / "data"
OUT.mkdir(parents=True, exist_ok=True)
SCRIPT = "global/G-collector/scripts/92_channel_coverage.py"
DATE_RANGE = "2026-05-25..2026-09-12"
SNAP_END = pd.Timestamp(dk.EXPORT_TS)

feat = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv",
                    parse_dates=["tracked_since"])
daily = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_daily.csv", parse_dates=["day"])
daily["day"] = pd.to_datetime(daily["day"], utc=True)
feat["tracked_since"] = pd.to_datetime(feat["tracked_since"], utc=True)
feat = feat.sort_values("tracked_since").reset_index(drop=True)

# -------------------------------------------------------- coverage-fraction summary

rows = []
for _, c in feat.iterrows():
    g = daily[daily["channel_id"] == c["channel_id"]]
    since = c["tracked_since"].floor("D")
    total_days = max((SNAP_END.floor("D") - since).days, 1)
    days_present = g["day"].nunique()
    rows.append({
        "channel_id": c["channel_id"], "handle": c["handle"], "slug": c["slug"],
        "tracked_since": c["tracked_since"], "total_days_tracked": total_days,
        "days_with_any_sample": days_present,
        "coverage_fraction": days_present / total_days,
        "videos": c["videos"], "uploads_per_week": c["uploads_per_week"],
        "stats_samples": c["stats_samples"], "samples_per_video": c["samples_per_video"],
        "grp_cohort": c["grp_cohort"],
    })
cov = pd.DataFrame(rows)
cov.to_csv(OUT / "channel_coverage_summary.csv", index=False)

med_cov = cov["coverage_fraction"].median()
q1 = cov["coverage_fraction"].quantile(0.25)
under = cov[cov["coverage_fraction"] < q1].sort_values("coverage_fraction")
print(f"coverage_fraction: median={med_cov:.3f}, Q1={q1:.3f}; "
      f"{len(under)} channels below Q1:")
print(under[["handle", "coverage_fraction", "videos", "uploads_per_week",
             "samples_per_video", "grp_cohort"]].to_string(index=False))

# ------------------------------------------------------- small-multiples coverage

n = len(feat)
ncols = 8
nrows = int(np.ceil(n / ncols))
f, axes = dk.grid_fig(nrows, ncols, w=1.55, h=1.05, sharey=False)
axes = axes.reshape(-1)
window_days = int((SNAP_END - feat["tracked_since"].min()).days) + 1
for i, (_, c) in enumerate(feat.iterrows()):
    ax = axes[i]
    g = daily[daily["channel_id"] == c["channel_id"]].sort_values("day")
    since = c["tracked_since"].floor("D")
    idx = pd.date_range(since, SNAP_END.floor("D"), freq="D")
    s = g.set_index("day")["samples"].reindex(idx, fill_value=0)
    day_offset = (idx - since).days
    ax.fill_between(day_offset, np.log1p(s.to_numpy()), color=dk.SERIES[0], alpha=0.85, linewidth=0)
    ax.set_xlim(0, window_days)
    ax.set_yticks([])
    ax.set_xticks([])
    cf = c["videos"]
    ax.set_title(c["handle"][:14], fontsize=5.8, color=dk.INK2, pad=1.5)
    for spine in ax.spines.values():
        spine.set_visible(False)
for j in range(n, len(axes)):
    axes[j].axis("off")
f.suptitle("Per-channel daily video_stats coverage since onboarding (log1p samples/day), "
           "ordered by cohort", fontsize=9, color=dk.INK, y=1.005)
f.tight_layout()
dk.save(f, "g_channel_coverage_smallmult",
        title="Per-channel daily coverage since onboarding, small multiples (horizon-style)",
        tables=["video_stats", "videos", "channels"], script=SCRIPT, n=int(daily["samples"].sum()),
        date_range=DATE_RANGE, level="global", scope="collector",
        note="47 panels, one per channel, x=days since that channel's own tracked_since; "
             "fill height = log1p(daily video_stats sample count). Ordered left-to-right, "
             "top-to-bottom by onboarding cohort (grp_cohort).")

# ------------------------------------------------------------------- coverage-fraction bar

cov_sorted = cov.sort_values("coverage_fraction")
f, ax = dk.fig(w=9, h=8)
colors = np.where(cov_sorted["coverage_fraction"] < q1, dk.WARN, dk.SERIES[0])
ax.barh(cov_sorted["handle"], cov_sorted["coverage_fraction"], color=colors)
ax.axvline(med_cov, color=dk.INK3, linewidth=0.8, linestyle=":", label="corpus median")
ax.axvline(q1, color=dk.WARN, linewidth=0.8, linestyle="--", label="Q1 (under-covered threshold)")
ax.set_xlabel("share of tracked days with >=1 video_stats sample")
ax.set_title("Per-channel day-coverage fraction since onboarding")
ax.legend(fontsize=7)
ax.tick_params(axis="y", labelsize=6)
f.tight_layout()
dk.save(f, "g_channel_coverage_fraction",
        title="Per-channel share of tracked days with at least one video_stats sample",
        tables=["video_stats", "channels"], script=SCRIPT, n=len(cov), date_range=DATE_RANGE,
        level="global", scope="collector",
        note="orange bars = below Q1 across the 47 channels (under-covered)")

# ----------------------------------------------------------------------- tests

tests = []
rho1, p1 = sstats.spearmanr(cov["coverage_fraction"], cov["videos"])
tests.append(("coverage_fraction vs videos (catalogue size)", rho1, p1, len(cov)))
rho2, p2 = sstats.spearmanr(cov["coverage_fraction"], cov["uploads_per_week"])
tests.append(("coverage_fraction vs uploads_per_week (cadence)", rho2, p2, len(cov)))
onboard_rank = cov["tracked_since"].rank(method="dense")
rho3, p3 = sstats.spearmanr(cov["coverage_fraction"], onboard_rank)
tests.append(("coverage_fraction vs onboarding order", rho3, p3, len(cov)))

battery = pd.DataFrame(tests, columns=["test", "rho", "p", "n"])
prior = pd.DataFrame([{
    "test": "hourly samples/h vs likes_null_rate (non-gap hours)", "rho": np.nan, "p": np.nan, "n": np.nan,
}])
# pull in script 90's test if it wrote one
prior_path = OUT / "test_battery_90.csv"
if prior_path.exists():
    battery = pd.concat([pd.read_csv(prior_path), battery], ignore_index=True)
rej, q = dk.bh_fdr(battery["p"].to_numpy())
battery["bh_reject_q05"] = rej
battery["q_value"] = q
battery.to_csv(OUT / "test_battery.csv", index=False)
print(f"\nBH-FDR test battery ({len(battery)} tests):")
print(battery.to_string(index=False))

f, ax = dk.fig(w=7, h=5)
ax.scatter(cov["uploads_per_week"], cov["coverage_fraction"], s=[max(v / 40, 6) for v in cov["videos"]],
           color=dk.SERIES[0], alpha=0.7, edgecolors="none")
ax.set_xlabel("uploads/week (in observation window)")
ax.set_ylabel("day-coverage fraction")
ax.set_title(f"Coverage fraction vs upload cadence (Spearman rho={rho2:.2f}, "
             f"q={battery.loc[battery['test'].str.contains('cadence'), 'q_value'].iloc[0]:.3f})")
f.tight_layout()
dk.save(f, "g_coverage_vs_cadence",
        title="Per-channel coverage fraction vs upload cadence, bubble size = video count",
        tables=["video_stats", "videos", "channels"], script=SCRIPT, n=len(cov),
        date_range=DATE_RANGE, level="global", scope="collector",
        note=f"Spearman rho={rho2:.3f}, p={p2:.4g}; BH-FDR q reported in the title. "
             "[observational+controls] no adjustment for channel size beyond bubble display.")

print("\nwrote channel coverage small-multiples, fraction bar, cadence scatter")
