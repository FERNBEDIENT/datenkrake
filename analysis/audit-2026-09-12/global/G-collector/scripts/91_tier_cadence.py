"""Family G / Part 1 item 3: tier-cadence conformance, and the sample-budget waterfall.

"videos.tier implies a target interval (hot 5 min, warm 1 h, cool 6 h, cold 24 h)."
We use the STORED videos.tier column (not an age-reconstructed one): that column is
literally what apps/worker/src/scheduler.ts reads in its SQL CASE expression to decide
each video's next-poll deadline, so it is the correct denominator for "did the poller
hit its own target" -- even though (see the staleness panel below) the stored value
itself is frequently wrong relative to the video's actual age, which is a separate,
also-reported finding.

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/G-collector/scripts/91_tier_cadence.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

FAM = Path(__file__).resolve().parents[1]
OUT = FAM / "data"
OUT.mkdir(parents=True, exist_ok=True)
SCRIPT = "global/G-collector/scripts/91_tier_cadence.py"
DATE_RANGE = "2026-05-25..2026-09-12"

TARGET_S = {"hot": 5 * 60, "warm": 60 * 60, "cool": 6 * 60 * 60, "cold": 24 * 60 * 60}
TIER_ORDER = ["hot", "warm", "cool", "cold"]

# ------------------------------------------------------------------- load + mask

vs = dk.load("video_stats", columns=["video_id", "observed_at"])
vids = dk.load("videos", columns=["id", "channel_id", "tier", "published_at"])

is_gap = pd.read_csv(FAM / "data" / "is_gap_hourly.csv", parse_dates=["hour"])
is_gap["hour"] = pd.to_datetime(is_gap["hour"], utc=True)
is_gap = is_gap.sort_values("hour").reset_index(drop=True)
hour0 = is_gap["hour"].iloc[0]
n_hours = len(is_gap)
gap_flag = is_gap["is_gap"].to_numpy()
gap_cum = np.concatenate([[0], np.cumsum(gap_flag)])  # gap_cum[i] = gaps in hours[0:i)

vs = vs.sort_values(["video_id", "observed_at"]).reset_index(drop=True)
vs["prev"] = vs.groupby("video_id")["observed_at"].shift(1)
vs = vs.dropna(subset=["prev"])
vs["gap_s"] = (vs["observed_at"] - vs["prev"]).dt.total_seconds()
vs = vs[vs["gap_s"] > 0]

hidx_start = ((vs["prev"] - hour0).dt.total_seconds() // 3600).astype(int).clip(0, n_hours - 1)
hidx_end = ((vs["observed_at"] - hour0).dt.total_seconds() // 3600).astype(int).clip(0, n_hours - 1)
# any flagged gap hour strictly between the two samples invalidates the interval
# (it is not a real inter-sample interval, it is "the poller was down").
gaps_between = gap_cum[hidx_end.to_numpy() + 1] - gap_cum[hidx_start.to_numpy()]
vs["masked"] = gaps_between > 0
n_total = len(vs)
vs = vs[~vs["masked"]]
n_kept = len(vs)
print(f"inter-sample intervals: {n_total} total, {n_kept} kept after masking flagged gap hours "
      f"({(1 - n_kept / n_total) * 100:.2f}% dropped)")

vs = vs.merge(vids, left_on="video_id", right_on="id", how="left")
vs = vs[vs["tier"].isin(TIER_ORDER)]

# ------------------------------------------------------------------ step-ECDF

f, ax = dk.fig(w=8.5, h=5.5)
summary_rows = []
for i, tier in enumerate(TIER_ORDER):
    g = vs.loc[vs["tier"] == tier, "gap_s"] / 60.0  # minutes
    if len(g) < 40:
        print(f"{tier}: n too small ({len(g)})")
        continue
    x = np.sort(g.to_numpy())
    y = np.arange(1, len(x) + 1) / len(x)
    ax.step(x, y, where="post", color=dk.SERIES[i], label=f"{tier} (target {TARGET_S[tier]/60:.0f} min)", linewidth=1.3)
    ax.axvline(TARGET_S[tier] / 60, color=dk.SERIES[i], linewidth=0.8, linestyle=":", alpha=0.8)
    med = float(np.median(x))
    p90 = float(np.percentile(x, 90))
    # boot_ci resamples at the input's own size; subsample first so a multi-million-row
    # tier (hot/warm) doesn't blow up memory -- 20k points is ample for a median CI.
    x_for_ci = x if len(x) <= 20_000 else np.random.default_rng(0).choice(x, 20_000, replace=False)
    boot = dk.boot_ci(x_for_ci, stat=np.median, seed=0)
    summary_rows.append({
        "tier": tier, "n_intervals": len(x), "target_min": TARGET_S[tier] / 60,
        "median_min": med, "median_ci_lo": boot[1], "median_ci_hi": boot[2],
        "p90_min": p90, "overshoot_ratio_median": med / (TARGET_S[tier] / 60),
        "share_within_2x_target": float(np.mean(x <= 2 * TARGET_S[tier] / 60)),
    })
ax.set_xscale("log")
ax.set_xlabel("inter-sample interval, minutes (log scale)")
ax.set_ylabel("cumulative share of intervals")
ax.set_title("Tier-cadence conformance: inter-sample interval ECDF vs target, gap-masked")
ax.legend(loc="lower right", fontsize=7)
f.tight_layout()
dk.save(f, "g_tier_cadence_ecdf",
        title="Inter-sample interval ECDF per tier vs its target cadence (gap-masked)",
        tables=["video_stats", "videos"], script=SCRIPT, n=int(vs.shape[0]),
        date_range=DATE_RANGE, level="global", scope="collector",
        note="dotted vline = each tier's target interval; x on log scale. Uses videos.tier "
             "(the value the scheduler itself reads), not an age-reconstructed tier.")

summary = pd.DataFrame(summary_rows)
summary.to_csv(OUT / "tier_cadence_summary.csv", index=False)
print(summary.to_string(index=False))

# ----------------------------------------------------------------- waterfall

by_tier_counts = vids["tier"].value_counts().reindex(TIER_ORDER).fillna(0)
vs_all = dk.load("video_stats", columns=["video_id"])
vs_all = vs_all.merge(vids[["id", "tier"]], left_on="video_id", right_on="id", how="left")
budget = vs_all["tier"].value_counts().reindex(TIER_ORDER).fillna(0).astype(int)
total = int(budget.sum())

f, ax = dk.fig(w=8, h=5)
cum = 0
xs = list(range(len(TIER_ORDER) + 1))
labels = [t.capitalize() for t in TIER_ORDER] + ["Total"]
colors = [dk.SERIES[i] for i in range(len(TIER_ORDER))] + [dk.NEUTRAL]
for i, tier in enumerate(TIER_ORDER):
    v = int(budget[tier])
    ax.bar(i, v, bottom=cum, color=colors[i], width=0.6)
    ax.text(i, cum + v / 2, f"{v:,}\n({v/total*100:.0f}%)", ha="center", va="center",
            fontsize=7, color=dk.INK)
    cum += v
ax.bar(len(TIER_ORDER), total, color=dk.NEUTRAL, width=0.6)
ax.text(len(TIER_ORDER), total / 2, f"{total:,}", ha="center", va="center", fontsize=7, color=dk.INK)
ax.set_xticks(xs)
ax.set_xticklabels(labels)
ax.set_ylabel("video_stats rows (all-time, this table's lifetime)")
ax.set_title("Where the video_stats sample budget goes, by videos.tier")
f.tight_layout()
dk.save(f, "g_tier_sample_waterfall",
        title="video_stats sample-count waterfall by tier (current videos.tier)",
        tables=["video_stats", "videos"], script=SCRIPT, n=total, date_range=DATE_RANGE,
        level="global", scope="collector",
        note="Rows attributed to a video's CURRENT tier, not the tier it had when each sample "
             "was taken (tier history is not stored) -- see g_tier_staleness for why that matters.")

# --------------------------------------------------------- tier staleness panel

# tierFromPublishedTimeText (apps/worker/src/jobs/discover-channel.ts) sets tier once
# from the relative-time text at insertion/rediscovery time, using the same
# hot<=48h / warm<=30d / cool<=180d / cold thresholds. A video's tier is only ever
# refreshed if it reappears in a later discover-channel listing pass; once a video
# ages out of that listing (older catalogue items), its tier is frozen. So the
# CURRENT stored tier under- or over-states a video's true age-implied tier for
# anything that was not recently rediscovered.
SNAP_END = pd.Timestamp(dk.EXPORT_TS)
age_days = (SNAP_END - vids["published_at"]).dt.total_seconds() / 86400.0
implied = np.select(
    [age_days <= 2, age_days <= 30, age_days <= 180],
    ["hot", "warm", "cool"], default="cold")
vids2 = vids.copy()
vids2["implied_tier"] = implied
vids2["age_days"] = age_days
cross = pd.crosstab(vids2["implied_tier"], vids2["tier"])
cross = cross.reindex(index=TIER_ORDER, columns=TIER_ORDER, fill_value=0)
cross.to_csv(OUT / "tier_staleness_crosstab.csv")
stale_warm = int(cross.loc[["cool", "cold"], "warm"].sum())
n_warm = int(vids2["tier"].eq("warm").sum())
print(f"\ntier staleness: {stale_warm}/{n_warm} ({stale_warm/n_warm*100:.0f}%) of stored-'warm' videos "
      f"are actually >30 days old by published_at (implied cool/cold) -- frozen at 'warm' "
      f"(1h polling) since they last appeared in a discover-channel listing pass.")

order_rank = {t: i for i, t in enumerate(TIER_ORDER)}
vids2["implied_rank"] = vids2["implied_tier"].map(order_rank)
vids2["stored_rank"] = vids2["tier"].map(order_rank)
vids2["over_tiered"] = vids2["stored_rank"] < vids2["implied_rank"]  # polled MORE often than age warrants

f, ax = dk.fig(w=8, h=5)
bottom = np.zeros(len(TIER_ORDER))
cats = ["age-conformant\n(stored == implied)", "over-tiered\n(polled more often than age warrants)",
        "under-tiered\n(polled less often than age warrants)"]
mat = np.zeros((3, len(TIER_ORDER)))
for j, tier in enumerate(TIER_ORDER):
    sub = vids2[vids2["tier"] == tier]
    mat[0, j] = (sub["stored_rank"] == sub["implied_rank"]).sum()
    mat[1, j] = (sub["stored_rank"] < sub["implied_rank"]).sum()
    mat[2, j] = (sub["stored_rank"] > sub["implied_rank"]).sum()
colors3 = [dk.GOOD, dk.SERIOUS, dk.WARN]
for k in range(3):
    ax.bar(TIER_ORDER, mat[k], bottom=bottom, color=colors3[k], label=cats[k])
    bottom += mat[k]
ax.set_ylabel("videos (stored tier)")
ax.set_title("Stored videos.tier vs age-implied tier: how much is stale")
ax.legend(fontsize=7, loc="upper right")
f.tight_layout()
dk.save(f, "g_tier_staleness",
        title="Stored tier vs age-implied tier per video, by stored tier",
        tables=["videos"], script=SCRIPT, n=int(len(vids2)), date_range=DATE_RANGE,
        level="global", scope="collector",
        note=f"{stale_warm}/{n_warm} ({stale_warm/n_warm*100:.0f}%) of stored-warm videos are "
             "implied cool/cold by published_at age; tier only refreshes on rediscovery "
             "(discover-channel.ts), so old catalogue videos freeze at whatever tier they last had.")

print("\nwrote tier-cadence ECDF, sample-budget waterfall, tier-staleness figures")
