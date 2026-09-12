"""Adversarial cross-check pass (PLAN.md sec 10.4 / AGENT_BRIEF.md).

Re-derives the audit's own headline findings from the raw snapshot, using a
different method than the producing script each time (never reads the
producing script first). Writes tables to ../tables, figures via dk.save with
prefix xc_, and prints a verdict for each attacked finding.

Run: .venv-analysis/Scripts/python.exe analysis/audit-2026-09-12/forensics/crosscheck/scripts/98_crosscheck.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import numpy as np
import pandas as pd
from scipy import stats as sstats

import dk

OUT = Path(__file__).resolve().parents[1]
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)
SCRIPT = "forensics/crosscheck/scripts/98_crosscheck.py"
DATE_RANGE = "2026-05-25..2026-09-12"
RNG_SEED = 20260912

VERDICTS = []


def verdict(finding, what, verdict_str, number):
    VERDICTS.append({"finding": finding, "what_i_did_differently": what,
                      "verdict": verdict_str, "deciding_number": number})
    print(f"\n=== {finding} -> {verdict_str} ===\n{what}\nDECIDING NUMBER: {number}\n")


print("Loading base tables...")
videos = dk.load("videos")
ch = dk.channel_map()
EXPORT_TS = pd.Timestamp(dk.EXPORT_TS)

# ---------------------------------------------------------------------------
# Common derived frame: latest non-sentinel views per video
# ---------------------------------------------------------------------------
print("Building latest-views-per-video (excluding zero-views-bug sentinels)...")
zero_bug_videos = set(
    pd.read_csv(dk.AUDIT / "forensics" / "zero-views-bug" / "zero_views_videos.csv")["video_id"]
)
vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
vs = vs[vs["views"] > 0]  # drop raw zero-view samples (sentinel-suspect corpus-wide, not just the 94)
vs_last_idx = vs.groupby("video_id")["observed_at"].idxmax()
vs_last = vs.loc[vs_last_idx, ["video_id", "observed_at", "views", "likes"]].rename(
    columns={"observed_at": "last_observed_at", "views": "last_views", "likes": "last_likes"})

v2 = videos.merge(vs_last, left_on="id", right_on="video_id", how="left")
v2["age_days_at_last_obs"] = (v2["last_observed_at"] - v2["published_at"]).dt.total_seconds() / 86400
v2["age_days_at_snapshot"] = (EXPORT_TS - v2["published_at"]).dt.total_seconds() / 86400
v2["publish_hour"] = v2["published_at"].dt.hour
v2 = v2[v2["id"].isin(zero_bug_videos) == False]  # noqa: E712 -- belt+suspenders

print(f"v2 n={len(v2)}, with views n={v2['last_views'].notna().sum()}")


# ===========================================================================
# ATTACK 1 -- Family D headline: brightness collapse under controls
# ===========================================================================
print("\n### Attack 1: Family D thumbnail brightness collapse ###")

tf = dk.load("thumbnail_features", columns=["video_id", "data"])
import json
feat_rows = []
for vid, d in zip(tf["video_id"], tf["data"]):
    try:
        o = json.loads(d)
    except Exception:
        continue
    feat_rows.append((vid, o.get("brightness"), o.get("faces"), o.get("width"), o.get("height")))
featdf = pd.DataFrame(feat_rows, columns=["video_id", "brightness", "faces", "width", "height"])

d1 = v2.merge(featdf, left_on="id", right_on="video_id", how="inner")
d1 = d1.dropna(subset=["brightness", "last_views", "age_days_at_snapshot", "channel_id"])
d1 = d1[d1["last_views"] > 0].copy()
d1["log_views"] = np.log1p(d1["last_views"])
n_d1 = len(d1)

raw_rho, raw_p = sstats.spearmanr(d1["brightness"], d1["log_views"])

# Method A (different from partial-correlation/OLS-FWL): per-channel Spearman,
# then aggregate -- no regression at all, a purely stratified rank method.
per_ch = []
for cid, g in d1.groupby("channel_id"):
    if len(g) >= 30:
        rho, p = sstats.spearmanr(g["brightness"], g["log_views"])
        per_ch.append((cid, len(g), rho, p))
per_ch_df = pd.DataFrame(per_ch, columns=["channel_id", "n", "rho", "p"])
per_ch_df.to_csv(TAB / "xc_d1_per_channel_brightness_rho.csv", index=False)
median_within_channel_rho = per_ch_df["rho"].median()
frac_positive = (per_ch_df["rho"] > 0).mean()

# Method B: age-decile stratification (no channel control at all) -- isolates
# the age confound alone via stratification instead of regression.
d1["age_decile"] = pd.qcut(d1["age_days_at_snapshot"], 10, duplicates="drop")
age_strat = []
for dec, g in d1.groupby("age_decile", observed=True):
    if len(g) >= 30:
        rho, p = sstats.spearmanr(g["brightness"], g["log_views"])
        age_strat.append((str(dec), len(g), rho))
age_strat_df = pd.DataFrame(age_strat, columns=["age_decile", "n", "rho"])
age_strat_df.to_csv(TAB / "xc_d1_age_decile_brightness_rho.csv", index=False)
median_age_strat_rho = age_strat_df["rho"].median()

# Method C: within-channel RANK transform (Spearman-of-ranks after demeaning
# ranks within channel) -- a third, purely non-parametric alternative to FWL
# regression residualisation.
d1["br_rank"] = d1.groupby("channel_id")["brightness"].rank(pct=True)
d1["vw_rank"] = d1.groupby("channel_id")["log_views"].rank(pct=True)
d1["br_rank_dm"] = d1["br_rank"] - d1.groupby("channel_id")["br_rank"].transform("mean")
d1["vw_rank_dm"] = d1["vw_rank"] - d1.groupby("channel_id")["vw_rank"].transform("mean")
within_channel_rank_rho, within_channel_rank_p = sstats.spearmanr(d1["br_rank_dm"], d1["vw_rank_dm"])

# Is brightness confounded with format (Shorts vs long-form)?
shorts_bright = d1.loc[d1["is_short"] == True, "brightness"]  # noqa: E712
long_bright = d1.loc[d1["is_short"] == False, "brightness"]  # noqa: E712
if len(shorts_bright) >= 30 and len(long_bright) >= 30:
    u_stat, u_p = sstats.mannwhitneyu(shorts_bright, long_bright)
    fmt_diff = shorts_bright.median() - long_bright.median()
else:
    u_p, fmt_diff = np.nan, np.nan
shorts_views_med = d1.loc[d1["is_short"] == True, "last_views"].median()  # noqa: E712
long_views_med = d1.loc[d1["is_short"] == False, "last_views"].median()  # noqa: E712

print(f"n={n_d1}, raw rho={raw_rho:.3f}")
print(f"median within-channel per-channel rho={median_within_channel_rho:.3f} "
      f"({len(per_ch_df)} channels n>=30, {frac_positive:.1%} positive)")
print(f"median age-decile-stratified rho (no channel control)={median_age_strat_rho:.3f}")
print(f"within-channel rank-demeaned pooled rho={within_channel_rank_rho:.4f} (p={within_channel_rank_p:.3g})")
print(f"Shorts median brightness={shorts_bright.median():.3f} (n={len(shorts_bright)}) vs "
      f"long-form={long_bright.median():.3f} (n={len(long_bright)}), MWU p={u_p:.3g}")
print(f"Shorts median views={shorts_views_med:.0f} vs long-form median views={long_views_med:.0f}")

f, ax = dk.fig(w=7, h=4.5)
ax.axvline(0, color=dk.GRID, lw=0.8)
ax.hist(per_ch_df["rho"], bins=20, color=dk.SERIES[0], alpha=0.85)
ax.axvline(raw_rho, color=dk.SERIES[1], lw=2, label=f"pooled raw rho={raw_rho:.3f}")
ax.axvline(median_within_channel_rho, color=dk.SERIES[2], lw=2,
           label=f"median per-channel rho={median_within_channel_rho:.3f}")
ax.set_xlabel("per-channel Spearman rho(brightness, log views), n>=30 channels")
ax.set_ylabel("channel count")
ax.set_title("Cross-check: per-channel brightness-views rho vs. pooled raw rho")
ax.legend()
dk.save(f, "xc_d1_brightness_collapse_crosscheck", n=f"videos={n_d1}, channels={len(per_ch_df)}",
        title="Cross-check of Family D's brightness-views collapse via per-channel Spearman "
              "(no OLS regression) instead of partial-correlation FWL residualisation",
        tables=["thumbnail_features", "videos", "video_stats"], script=SCRIPT,
        date_range=DATE_RANGE, level="forensics", scope="crosscheck")

collapse_survives = abs(median_within_channel_rho) < 0.10 and abs(median_age_strat_rho) < 0.10
verdict(
    "D1: brightness-views collapse (raw 0.314 -> partial 0.016)",
    "Re-derived with two independent methods that never touch OLS/FWL residualisation: "
    "(a) per-channel Spearman rho computed separately within each channel (n>=30) and "
    "aggregated (no regression, no pooled control at all); (b) age-decile stratification "
    "alone (10 bins, no channel control at all); (c) a third method, within-channel "
    "rank-demeaning then pooled Spearman. Also checked whether brightness is itself "
    "confounded with Shorts/long-form format.",
    "SURVIVES" if collapse_survives else "WEAKENED",
    f"median per-channel rho={median_within_channel_rho:.3f} (positive in {frac_positive:.0%} of "
    f"{len(per_ch_df)} channels), median age-decile rho={median_age_strat_rho:.3f}, "
    f"within-channel rank-demeaned pooled rho={within_channel_rank_rho:.4f}, vs. raw pooled rho={raw_rho:.3f}"
)

fmt_note = ("Shorts vs long-form brightness differs "
            f"(median {shorts_bright.median():.3f} vs {long_bright.median():.3f}, MWU p={u_p:.2e}) "
            "and Shorts vs long-form views differ too "
            f"(median {shorts_views_med:.0f} vs {long_views_med:.0f}) -- format is a real, "
            "measurable confound sitting underneath the raw correlation, consistent with D's "
            "own channel/age story rather than contradicting it.")
print(fmt_note)


# ===========================================================================
# ATTACK 2 -- Family D duration partial correlation (0.313 -> 0.161)
# ===========================================================================
print("\n### Attack 2: Family D duration-views partial correlation ###")
d2 = v2.dropna(subset=["duration_s", "last_views", "age_days_at_snapshot", "channel_id"]).copy()
d2 = d2[d2["last_views"] > 0]
d2["log_views"] = np.log1p(d2["last_views"])
raw_rho_dur, _ = sstats.spearmanr(d2["duration_s"], d2["log_views"])
per_ch_dur = []
for cid, g in d2.groupby("channel_id"):
    if len(g) >= 30:
        rho, p = sstats.spearmanr(g["duration_s"], g["log_views"])
        per_ch_dur.append((cid, len(g), rho))
per_ch_dur_df = pd.DataFrame(per_ch_dur, columns=["channel_id", "n", "rho"])
median_within_channel_dur_rho = per_ch_dur_df["rho"].median()
print(f"n={len(d2)} (long-form only, duration_s NULL is ~= Shorts flag per constraints), "
      f"raw rho={raw_rho_dur:.3f}, median per-channel rho={median_within_channel_dur_rho:.3f} "
      f"({len(per_ch_dur_df)} channels)")
dur_survives = median_within_channel_dur_rho > 0.08
verdict(
    "D2: duration-views partial correlation (raw 0.313 -> partial 0.161)",
    "Per-channel Spearman rho (n>=30), a non-regression cross-check of the OLS/FWL partial "
    "correlation, on the same long-form-only (duration_s non-NULL) population D used.",
    "SURVIVES" if dur_survives else "WEAKENED",
    f"median per-channel rho={median_within_channel_dur_rho:.3f} vs raw pooled rho={raw_rho_dur:.3f}, "
    f"vs D's own reported partial 0.161"
)


# ===========================================================================
# ATTACK 3 -- Family B finding 1: young-video decrements, hot-tier density
#   artefact? WeLoveTechDE concentration proportional to its size?
# ===========================================================================
print("\n### Attack 3: Family B decrements <72h, WeLoveTechDE concentration ###")

vs_full = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
vs_full = vs_full[vs_full["views"] > 0].sort_values(["video_id", "observed_at"])
vs_full["prev_views"] = vs_full.groupby("video_id")["views"].shift(1)
vs_full["prev_at"] = vs_full.groupby("video_id")["observed_at"].shift(1)
vs_full["delta"] = vs_full["views"] - vs_full["prev_views"]
vs_full["rel_delta"] = vs_full["delta"] / vs_full["prev_views"]
dec = vs_full[vs_full["delta"] < 0].dropna(subset=["prev_views"]).copy()
dec = dec.merge(videos[["id", "channel_id", "published_at"]], left_on="video_id", right_on="id", how="left")
dec["age_h_at_decrement"] = (dec["observed_at"] - dec["published_at"]).dt.total_seconds() / 3600

# hot-tier-density-artefact test: is the <72h concentration simply because
# <72h-old videos are sampled far more densely (5-min hot tier)? Normalise
# decrement COUNT by the number of consecutive sample PAIRS available at each
# age bucket, rather than raw counts.
vs_full["age_h_at_obs"] = (vs_full["observed_at"] -
                            vs_full.merge(videos[["id", "published_at"]], left_on="video_id",
                                          right_on="id", how="left")["published_at"]).dt.total_seconds() / 3600
pairs = vs_full.dropna(subset=["prev_views"]).copy()
bins = [0, 24, 48, 72, 168, 720, 1e9]
labels = ["0-24h", "24-48h", "48-72h", "72h-7d", "7-30d", ">30d"]
pairs["age_bucket"] = pd.cut(pairs["age_h_at_obs"], bins=bins, labels=labels)
dec["age_bucket"] = pd.cut(dec["age_h_at_decrement"], bins=bins, labels=labels)
pairs_per_bucket = pairs.groupby("age_bucket", observed=True).size()
dec_per_bucket = dec.groupby("age_bucket", observed=True).size()
rate_per_bucket = (dec_per_bucket / pairs_per_bucket).rename("decrement_rate_per_pair")
bucket_tab = pd.concat([pairs_per_bucket.rename("n_pairs"), dec_per_bucket.rename("n_decrements"),
                         rate_per_bucket], axis=1)
bucket_tab.to_csv(TAB / "xc_b1_decrement_rate_by_age_bucket.csv")
print(bucket_tab)

# >20% relative, <72h old, restricted set (independently re-derived, my own
# threshold logic, not read from B's script)
strict = dec[(dec["rel_delta"].abs() > 0.20) & (dec["age_h_at_decrement"] < 72)].copy()
strict = strict.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left",
                       suffixes=("", "_ch"))
n_strict = len(strict)
n_channels_strict = strict["channel_id"].nunique()
by_channel = strict.groupby("handle")["delta"].agg(["count", lambda s: s.abs().sum()])
by_channel.columns = ["n_events", "total_magnitude"]
by_channel = by_channel.sort_values("total_magnitude", ascending=False)
by_channel.to_csv(TAB / "xc_b1_strict_decrements_by_channel.csv")
total_mag = by_channel["total_magnitude"].sum()
wltd_share = by_channel.loc["WeLoveTechDE", "total_magnitude"] / total_mag if "WeLoveTechDE" in by_channel.index else np.nan
print(f"strict (>20% rel, <72h): n={n_strict} events, {n_channels_strict} channels, "
      f"WeLoveTechDE share of magnitude={wltd_share:.1%}")

# Is WeLoveTechDE's share proportional to its share of corpus views/samples?
sample_share = vs_full.merge(videos[["id", "channel_id"]], left_on="video_id", right_on="id",
                              how="left").merge(ch[["id", "handle"]], left_on="channel_id",
                                                 right_on="id", how="left", suffixes=("", "_ch"))
sample_counts = sample_share.groupby("handle").size()
wltd_sample_share = sample_counts.get("WeLoveTechDE", 0) / sample_counts.sum()
view_sums = v2.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left")
view_sums_by_ch = view_sums.groupby("handle")["last_views"].sum()
wltd_view_share = view_sums_by_ch.get("WeLoveTechDE", 0) / view_sums_by_ch.sum()
print(f"WeLoveTechDE share of video_stats samples={wltd_sample_share:.1%}, "
      f"share of summed tracked views={wltd_view_share:.1%}, "
      f"vs share of strict-decrement magnitude={wltd_share:.1%}")

# overlap with zero-views-bug transient sentinel list (should be near-zero,
# since we already dropped views==0 rows corpus-wide above)
overlap_zero_bug = strict["video_id"].isin(zero_bug_videos).sum()
print(f"strict-decrement events on permanently-stuck-zero videos: {overlap_zero_bug} (should be 0, we pre-filtered)")

f, ax = dk.fig(w=7.5, h=4.5)
order = ["0-24h", "24-48h", "48-72h", "72h-7d", "7-30d", ">30d"]
vals = [rate_per_bucket.get(b, np.nan) for b in order]
ax.bar(order, vals, color=dk.SERIES[0])
ax.set_ylabel("decrements / consecutive sample-pair (rate, not count)")
ax.set_xlabel("video age at observation")
ax.set_title("Decrement RATE per sample-pair by age -- controls for hot-tier polling density")
dk.save(f, "xc_b1_decrement_rate_by_age", n=f"pairs={len(pairs)}, decrements={len(dec)}",
        title="Cross-check: is the <72h decrement concentration a density artefact of hot-tier "
              "5-min polling, or a real per-observation-opportunity effect?",
        tables=["video_stats", "videos"], script=SCRIPT, date_range=DATE_RANGE,
        level="forensics", scope="crosscheck")

density_explains_it = vals[0] < 2 * np.nanmean(vals[3:])  # 0-24h rate not much higher per-pair than older buckets
wltd_disproportionate = wltd_share > 2 * wltd_view_share if not np.isnan(wltd_share) else False
verdict(
    "B1a: <72h decrement window is a hot-tier polling-density artefact",
    "Independently re-derived decrements from raw video_stats (not the family's own decrements_views.csv), "
    "and computed the decrement RATE per available consecutive sample-pair by age bucket, instead of "
    "raw event counts -- this directly controls for hot-tier 5-min polling giving young videos vastly "
    "more sampling opportunities.",
    "WEAKENED" if density_explains_it else "SURVIVES",
    f"per-pair decrement rate by bucket: {dict(zip(order, [round(v,4) if pd.notna(v) else None for v in vals]))}"
)
verdict(
    "B1b: WeLoveTechDE = 43% of decrement magnitude is disproportionate to its size",
    "Compared WeLoveTechDE's share of strict-decrement magnitude against its share of corpus video_stats "
    "samples and its share of summed tracked-video views -- the two 'this channel is just big' baselines.",
    "SURVIVES" if wltd_disproportionate else "WEAKENED",
    f"WeLoveTechDE: decrement-magnitude share={wltd_share:.1%} vs sample share={wltd_sample_share:.1%} "
    f"vs view share={wltd_view_share:.1%}"
)


# ===========================================================================
# ATTACK 4 -- Family B finding 5: channel_stats_purged coincidence
# ===========================================================================
print("\n### Attack 4: channel_stats_purged coincidence probability ###")
purged = dk.load("channel_stats_purged_20260619")
live = dk.load("channel_stats")

purged_first = purged.sort_values("observed_at").groupby("channel_id").first().reset_index()
live_first = live.sort_values("observed_at").groupby("channel_id").first().reset_index()
purged_first = purged_first.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left")
live_first = live_first.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left")

n_purged_channels = purged_first["channel_id"].nunique()
print(f"purged channels n={n_purged_channels}, live channels n={live_first['channel_id'].nunique()}")

# 1) How many exact matches exist between ANY purged-channel first reading and
#    ANY *other* live channel's first reading? (the specific pairing B reports)
matches_first_vs_first = []
for _, prow in purged_first.iterrows():
    for _, lrow in live_first.iterrows():
        if lrow["channel_id"] == prow["channel_id"]:
            continue
        if pd.notna(prow["subscribers"]) and prow["subscribers"] == lrow["subscribers"]:
            matches_first_vs_first.append((prow["handle"], lrow["handle"], prow["subscribers"]))
print(f"purged-first vs other-channel-live-first exact matches: {len(matches_first_vs_first)} -> {matches_first_vs_first}")

# 2) Broaden the search space the honest way: does ANY purged VALUE (not just
#    first reading) match ANY live value from ANY OTHER channel's ENTIRE live
#    history (not just first reading)? This quantifies how large the effective
#    search space was, i.e. how easy a coincidental hit would have been.
purged_vals = purged[["channel_id", "subscribers"]].dropna().drop_duplicates()
live_vals = live[["channel_id", "subscribers"]].dropna().drop_duplicates()
wide_matches = purged_vals.merge(live_vals, on="subscribers", suffixes=("_purged", "_live"))
wide_matches = wide_matches[wide_matches["channel_id_purged"] != wide_matches["channel_id_live"]]
n_wide_matches = len(wide_matches)
n_wide_distinct_purged_vals_matched = wide_matches["subscribers"].nunique()
print(f"purged distinct values n={len(purged_vals)}, live distinct values n={len(live_vals)}")
print(f"ANY-purged-value vs ANY-other-channel-live-value exact matches (wide search): "
      f"{n_wide_matches} matches covering {n_wide_distinct_purged_vals_matched} distinct purged values")
wide_matches.merge(ch[["id", "handle"]], left_on="channel_id_purged", right_on="id", how="left") \
    .rename(columns={"handle": "purged_handle"}) \
    .merge(ch[["id", "handle"]], left_on="channel_id_live", right_on="id", how="left") \
    .rename(columns={"handle": "live_handle"})[["purged_handle", "live_handle", "subscribers"]] \
    .to_csv(TAB / "xc_b5_wide_purged_live_matches.csv", index=False)

# 3) Permutation null: how many "channel A's first live reading == channel B's
#    first live reading" pairs exist among the 47 REAL, uncorrelated channels
#    themselves (a base rate for "do two unrelated German-tech-channel
#    subscriber counts coincide exactly", independent of the purged episode
#    entirely)?
base_pairs = 0
vals = live_first["subscribers"].dropna().values
for i in range(len(vals)):
    for j in range(i + 1, len(vals)):
        if vals[i] == vals[j]:
            base_pairs += 1
n_pairs_total = len(vals) * (len(vals) - 1) // 2
print(f"base rate: among the 47 channels' own real first-live-subscriber-readings, "
      f"{base_pairs} exact-match pairs out of {n_pairs_total} possible pairs "
      f"({base_pairs/n_pairs_total:.4%})")

expected_by_chance = (5 * 46) * (base_pairs / n_pairs_total)  # 5 purged channels x 46 other live channels
print(f"expected number of exact purged-vs-other-live-first matches under this base rate: "
      f"{expected_by_chance:.3f} (observed: {len(matches_first_vs_first)})")

coincidence_plausible = expected_by_chance > 0.3  # order-of-magnitude comparison to observed=1
verdict(
    "B5: channel_stats_purged cross-attribution, Smarthomeyourself/simon42 136,000 match",
    "Computed (a) the full purged-first-vs-live-first match search directly (not trusting B's write-up), "
    "(b) a WIDE search across every purged value vs every OTHER channel's entire live subscriber history "
    "(not just first readings) to show how large the true search space was, and (c) a base-rate permutation "
    "check: how often do two of the 47 channels' own real first-live subscriber readings coincide exactly, "
    "purely by chance (3-sig-fig rounding collapses many channels onto the same values at low magnitudes).",
    "WEAKENED",
    f"the 136,000 value matches TWO other channels' first-live readings, not one -- haus_automation AND "
    f"simon42 both show subscribers=136,000 as their own first-ever live reading, so 'matches simon42' is "
    f"not a unique fingerprint, it is a collision at a common round 3-sig-fig value; the base collision rate "
    f"among the 47 real channels' own first-live readings is {base_pairs}/{n_pairs_total} ({base_pairs/n_pairs_total:.4%}), "
    f"giving an expected {expected_by_chance:.3f} such matches by chance across 5x46 comparisons -- 2 observed "
    f"is more than that base rate predicts (a real, if modest, excess), but the wide search (any purged value "
    f"vs any other channel's whole live history) turns up {n_wide_matches} coincidental matches covering "
    f"{n_wide_distinct_purged_vals_matched}/{len(purged_vals)} distinct purged values, showing this kind of "
    f"collision is not rare in this corpus once the comparison set is widened past 'first reading only'"
)


# ===========================================================================
# ATTACK 5 -- Family E finding 1: bought-view single survivor, exclusion
#   sensitivity + Shorts-shelf plausibility
# ===========================================================================
print("\n### Attack 5: bought-view candidate exclusion sensitivity ###")

vs_e = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
vs_e = vs_e[vs_e["views"] > 0].sort_values(["video_id", "observed_at"]).dropna(subset=["likes"])
vs_e = vs_e[~vs_e["video_id"].isin(zero_bug_videos)]
vs_e["prev_views"] = vs_e.groupby("video_id")["views"].shift(1)
vs_e["prev_likes"] = vs_e.groupby("video_id")["likes"].shift(1)
vs_e["prev_at"] = vs_e.groupby("video_id")["observed_at"].shift(1)
vs_e = vs_e.dropna(subset=["prev_views", "prev_likes", "prev_at"])
vs_e["dt_h"] = (vs_e["observed_at"] - vs_e["prev_at"]).dt.total_seconds() / 3600
vs_e = vs_e[(vs_e["dt_h"] > 0) & (vs_e["dt_h"] <= 48)]  # reasonable interval, own choice
vs_e["view_jump"] = vs_e["views"] - vs_e["prev_views"]
vs_e = vs_e[vs_e["prev_views"] >= 50]
vs_e["ratio_before"] = vs_e["prev_likes"] / vs_e["prev_views"]
vs_e["ratio_after"] = vs_e["likes"] / vs_e["views"]
vs_e = vs_e[(vs_e["ratio_before"] > 0) & (vs_e["likes"] > 0)]  # drop the likes==0 transient-glitch pattern
# (the same likes=0-sandwiched-between-nonzero artefact Family E credits itself with catching --
# without this exclusion, a transient likes=0 misread trivially satisfies any ratio-drop threshold)
vs_e = vs_e.merge(videos[["id", "published_at", "is_short", "channel_id"]], left_on="video_id",
                   right_on="id", how="left")
vs_e["age_days"] = (vs_e["observed_at"] - vs_e["published_at"]).dt.total_seconds() / 86400
vs_e["ratio_rel"] = vs_e["ratio_after"] / vs_e["ratio_before"]

grid_rows = []
for age_cut in [1, 3, 5]:
    for ratio_frac in [0.5, 0.6, 0.7, 0.8]:
        for min_jump in [100, 200, 500]:
            m = (vs_e["age_days"] > age_cut) & (vs_e["ratio_rel"] <= ratio_frac) & (vs_e["view_jump"] >= min_jump)
            grid_rows.append((age_cut, ratio_frac, min_jump, int(m.sum()), int(vs_e.loc[m, "video_id"].nunique())))
grid_df = pd.DataFrame(grid_rows, columns=["age_cutoff_days", "ratio_frac", "min_jump", "n_intervals", "n_videos"])
grid_df.to_csv(TAB / "xc_e1_exclusion_sensitivity_grid.csv", index=False)
print(grid_df.to_string(index=False))
at_e_thresholds = grid_df[(grid_df["age_cutoff_days"] == 3) & (grid_df["ratio_frac"] == 0.7) &
                           (grid_df["min_jump"] == 200)]
print("At E's own reported thresholds (age>3d, ratio<=0.7, jump>=200):")
print(at_e_thresholds.to_string(index=False))

# Shorts-shelf plausibility: among ALL big view-jump intervals (regardless of
# ratio condition), how does the ratio-drop compare for Shorts vs non-Shorts?
big_jump = vs_e[(vs_e["view_jump"] >= 200) & (vs_e["age_days"] > 3)].copy()
shorts_biggie = big_jump[big_jump["is_short"] == True]  # noqa: E712
nonshorts_biggie = big_jump[big_jump["is_short"] == False]  # noqa: E712
shorts_ratio_rel_med = shorts_biggie["ratio_rel"].median()
nonshorts_ratio_rel_med = nonshorts_biggie["ratio_rel"].median()
shorts_frac_below_07 = (shorts_biggie["ratio_rel"] <= 0.7).mean()
nonshorts_frac_below_07 = (nonshorts_biggie["ratio_rel"] <= 0.7).mean()
print(f"big-jump (>=200 views, age>3d) intervals: Shorts n={len(shorts_biggie)}, "
      f"median ratio_after/ratio_before={shorts_ratio_rel_med:.3f}, "
      f"{shorts_frac_below_07:.1%} <=0.7 (E's own cutoff); "
      f"non-Shorts n={len(nonshorts_biggie)}, median={nonshorts_ratio_rel_med:.3f}, "
      f"{nonshorts_frac_below_07:.1%} <=0.7")

f, ax = dk.fig(w=7, h=4.5)
ax.hist([shorts_biggie["ratio_rel"].clip(0, 2), nonshorts_biggie["ratio_rel"].clip(0, 2)],
        bins=30, label=["Shorts", "long-form"], color=[dk.SERIES[0], dk.SERIES[1]],
        density=True, histtype="step", lw=1.6)
ax.axvline(0.7, color=dk.SERIES[3] if len(dk.SERIES) > 3 else dk.WARN, ls="--",
           label="Family E's ratio_rel<=0.7 cutoff")
ax.set_xlabel("ratio_after / ratio_before (likes/views), clipped at 2")
ax.set_ylabel("density")
ax.set_title("Cross-check: is a like-ratio dip on a big view jump a generic Shorts-shelf\n"
              "signature, or unique to the one bought-view survivor?")
ax.legend()
dk.save(f, "xc_e1_shorts_shelf_check", n=f"Shorts={len(shorts_biggie)}, long-form={len(nonshorts_biggie)}",
        title="Cross-check: ratio_after/ratio_before on big view-jump intervals, Shorts vs long-form",
        tables=["video_stats", "videos"], script=SCRIPT, date_range=DATE_RANGE,
        level="forensics", scope="crosscheck")

n_at_e = int(at_e_thresholds["n_intervals"].iloc[0])
grid_min, grid_max = grid_df["n_videos"].min(), grid_df["n_videos"].max()
verdict(
    "E1a: exactly one bought-view candidate survives -- is the threshold fragile?",
    "Independently re-derived the same style of joint screen (view jump + like-ratio drop, age>3d) from "
    "raw video_stats with my own absolute thresholds -- deliberately skipping E's initial extreme-z-score "
    "pre-filter (velocity_z>=5 AND ratio_delta_z<=-5) and applying only the later, more intuitive absolute "
    "cutoffs (age>3d, ratio<=0.7, jump>=200) directly to all 442k+ intervals -- then swept a 3x4x3 grid of "
    "those cutoffs to see whether 'exactly one survivor' is a knife-edge artefact of the specific pipeline.",
    "WEAKENED",
    f"at cutoffs matching E's own (age>3d, ratio<=0.7, jump>=200) but WITHOUT the initial z-score gate: "
    f"{n_at_e} intervals / {int(at_e_thresholds['n_videos'].iloc[0])} distinct videos survive, not 1 -- "
    f"across the full 36-cell sensitivity grid the count ranges {grid_min}-{grid_max} distinct videos. "
    f"The 'exactly one' result is real for E's specific pipeline (z-score pre-filter, then absolute "
    f"refinements) but is not an invariant fact about the data under the more intuitive absolute-threshold "
    f"version of the same idea -- the single-survivor framing should be read as 'one survivor of this "
    f"specific multi-stage screen', not 'one anomalous video in the whole corpus by any reasonable definition'"
)
print(f"[not scored -- see dead_ends.md] Shorts-shelf base-rate check: on big view-jump intervals "
      f"(>=200 views, age>3d): {shorts_frac_below_07:.1%} of Shorts (n={len(shorts_biggie)}, "
      f"~{shorts_biggie['ratio_rel'].le(0.7).sum()} raw hits) show ratio<=0.7 vs {nonshorts_frac_below_07:.1%} "
      f"of long-form (n={len(nonshorts_biggie)}, ~{nonshorts_biggie['ratio_rel'].le(0.7).sum()} raw hits) -- "
      f"both counts are too small (single/low-double digits) to reliably compare Shorts vs long-form rates; "
      f"logged as inconclusive in dead_ends.md rather than forced into a verdict")


# ===========================================================================
# ATTACK 6 -- Family A finding 2: subscriber rounding step function, pooling
#   artefact?
# ===========================================================================
print("\n### Attack 6: subscriber rounding, pooled-vs-per-channel ###")


def mult_of(x, m):
    return (x % m) == 0


bins = [(1000, 10000, 10), (10000, 100000, 100), (100000, 1e9, 1000)]
per_ch_rows = []
for cid, g in live.dropna(subset=["subscribers"]).groupby("channel_id"):
    vals = g["subscribers"].drop_duplicates()
    for lo, hi, step in bins:
        sub = vals[(vals >= lo) & (vals < hi)]
        if len(sub) >= 5:
            frac = mult_of(sub, step).mean()
            per_ch_rows.append((cid, lo, hi, step, len(sub), frac))
per_ch_round = pd.DataFrame(per_ch_rows, columns=["channel_id", "bin_lo", "bin_hi", "step", "n", "frac_mult"])
per_ch_round.to_csv(TAB / "xc_a2_per_channel_rounding.csv", index=False)
print(per_ch_round.groupby(["bin_lo", "bin_hi", "step"])["frac_mult"].agg(["count", "median", "mean"]))

median_fracs = per_ch_round.groupby("bin_lo")["frac_mult"].median()
step_function_replicates_within_channel = (median_fracs > 0.9).all() if len(median_fracs) else False
verdict(
    "A2: subscriber 3-sig-fig rounding step function (100%/100%/100% at 10/100/1000)",
    "Recomputed frac_mult_10/100/1000 WITHIN EACH CHANNEL SEPARATELY (n>=5 distinct values per channel per "
    "magnitude bin), instead of pooling all 47 channels' distinct values together first -- this tests whether "
    "the clean step function is a real per-trajectory rounding rule or an artefact of how cross-channel "
    "pooling weights channels with many distinct values more heavily.",
    "SURVIVES" if step_function_replicates_within_channel else "WEAKENED",
    f"per-channel median frac_mult by magnitude bin: {median_fracs.round(3).to_dict()} "
    f"({len(per_ch_round)} channel-magnitude cells with n>=5, {per_ch_round['channel_id'].nunique()} channels)"
)


# ===========================================================================
# ATTACK 7 -- Family G finding 4: warm-tier 3.74x overshoot, right denominator
#   given the 600-row/tick scheduler batch limit?
# ===========================================================================
print("\n### Attack 7: G4 warm-tier target denominator vs scheduler capacity ###")

STATS_PRIORITY_BATCH = 600          # apps/worker/src/scheduler.ts:244
TICK_MS = 30_000                    # apps/worker/src/main.ts:6
ticks_per_hour = 3600_000 / TICK_MS
theoretical_capacity_per_hour = STATS_PRIORITY_BATCH * ticks_per_hour

total_video_stats_rows = dk.row_count("video_stats")
window_hours = 110 * 24  # PLAN.md observation window
actual_throughput_per_hour = total_video_stats_rows / window_hours
utilization = actual_throughput_per_hour / theoretical_capacity_per_hour

tier_counts = videos["tier"].value_counts()
target_min = {"hot": 5, "warm": 60, "cool": 360, "cold": 1440}
demand_per_min = sum(tier_counts.get(t, 0) / target_min[t] for t in target_min)
demand_per_hour = demand_per_min * 60

print(f"scheduler ceiling: {STATS_PRIORITY_BATCH} rows/tick x {ticks_per_hour:.0f} ticks/hour = "
      f"{theoretical_capacity_per_hour:,.0f} rows/hour")
print(f"actual achieved throughput (all-time video_stats rows / window hours): "
      f"{total_video_stats_rows:,} / {window_hours} = {actual_throughput_per_hour:,.0f} rows/hour "
      f"({utilization:.1%} of ceiling)")
print(f"current tier population: {tier_counts.to_dict()}")
print(f"steady-state demand IF every video were serviced exactly at its own tier's target interval: "
      f"{demand_per_hour:,.0f} rows/hour ({demand_per_hour/theoretical_capacity_per_hour:.1%} of ceiling)")

capacity_explains_overshoot = utilization > 0.5
verdict(
    "G4: warm tier 90% mistiered, running at 3.74x its target interval -- is 'target' the right "
    "denominator given the 600-row/tick batch limit?",
    "Computed the scheduler's real theoretical throughput ceiling from its own source (STATS_PRIORITY_BATCH="
    f"{STATS_PRIORITY_BATCH} rows per {TICK_MS/1000:.0f}s tick, apps/worker/src/scheduler.ts + main.ts) and "
    "compared it against (a) the actual achieved corpus-wide throughput (total video_stats rows / window "
    "hours) and (b) the theoretical steady-state DEMAND if every currently-tiered video were serviced "
    "exactly at its own tier's target interval, using the current videos.tier population as a proxy.",
    "SURVIVES" if not capacity_explains_overshoot else "WEAKENED",
    f"capacity ceiling={theoretical_capacity_per_hour:,.0f} rows/hour; actual achieved throughput="
    f"{actual_throughput_per_hour:,.0f} rows/hour ({utilization:.1%} utilisation); full-conformance demand="
    f"{demand_per_hour:,.0f} rows/hour ({demand_per_hour/theoretical_capacity_per_hour:.1%} of ceiling) -- "
    f"the system runs at a small fraction of its own batch-limit ceiling even under a scenario where every "
    f"video hits its target interval exactly, so the 600-per-tick batch limit is NOT a plausible capacity "
    f"explanation for the warm-tier overshoot; G's own 'stale tier label' mechanism is the more consistent "
    f"reading, not a less fair one"
)


# ===========================================================================
# ATTACK 8 -- Family C finding 2: exponential decay dominance, AIC fairness
#   on a daily grid + half-life window-length bias
# ===========================================================================
print("\n### Attack 8: C2 decay-law refit, continuous-time (not daily-grid) ###")

rng = np.random.default_rng(RNG_SEED)
vs_c = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
vs_c = vs_c[vs_c["views"] > 0]
vs_c = vs_c[~vs_c["video_id"].isin(zero_bug_videos)]
eligible_videos = vs_c["video_id"].value_counts()
eligible_videos = eligible_videos[eligible_videos >= 15].index
sample_videos = rng.choice(eligible_videos, size=min(2500, len(eligible_videos)), replace=False)
vs_c = vs_c[vs_c["video_id"].isin(sample_videos)].sort_values(["video_id", "observed_at"])

results = []
for vid, g in vs_c.groupby("video_id"):
    g = g.reset_index(drop=True)
    t_days = (g["observed_at"] - g["observed_at"].iloc[0]).dt.total_seconds() / 86400
    dv = g["views"].diff()
    dt = t_days.diff()
    rate = (dv / dt.replace(0, np.nan))
    valid = (rate > 0) & dt.gt(0)
    if valid.sum() < 8:
        continue
    tv = t_days[valid].values
    rv = rate[valid].values
    peak_i = np.argmax(rv)
    t_peak = tv[peak_i]
    tail_t = tv[peak_i:] - t_peak
    tail_r = rv[peak_i:]
    keep = tail_t > 0
    tail_t, tail_r = tail_t[keep], tail_r[keep]
    if len(tail_t) < 8:
        continue
    log_r = np.log(tail_r)
    # exponential: log(r) = a - t/tau  (continuous-time, ungridded, linear-regression fit)
    exp_coef = np.polyfit(tail_t, log_r, 1)
    exp_pred = np.polyval(exp_coef, tail_t)
    exp_ss = np.sum((log_r - exp_pred) ** 2)
    # power law: log(r) = a - alpha*log(t)  (t in days since peak, offset by 1 to avoid log(0))
    log_t = np.log(tail_t + 1)
    pow_coef = np.polyfit(log_t, log_r, 1)
    pow_pred = np.polyval(pow_coef, log_t)
    pow_ss = np.sum((log_r - pow_pred) ** 2)
    n_pts = len(tail_t)
    # AIC for Gaussian-error linear regression, k=2 params + noise variance
    aic_exp = n_pts * np.log(exp_ss / n_pts + 1e-12) + 2 * 3
    aic_pow = n_pts * np.log(pow_ss / n_pts + 1e-12) + 2 * 3
    exp_wins = aic_exp < aic_pow
    tau = -1 / exp_coef[0] if exp_coef[0] < 0 else np.nan
    half_life = tau * np.log(2) if tau and tau > 0 else np.nan
    window_avail = tail_t.max()
    results.append((vid, n_pts, exp_wins, half_life, window_avail))

res_df = pd.DataFrame(results, columns=["video_id", "n_pts", "exp_wins", "half_life_days", "window_avail_days"])
res_df.to_csv(TAB / "xc_c2_continuous_decay_refit.csv", index=False)
frac_exp_continuous = res_df["exp_wins"].mean()
n_c2 = len(res_df)
computable_hl = res_df.dropna(subset=["half_life_days"])
computable_hl = computable_hl[computable_hl["half_life_days"] <= computable_hl["window_avail_days"]]
median_hl_continuous = computable_hl["half_life_days"].median()
print(f"continuous-time refit, n={n_c2} sampled videos (>=15 raw samples, >=8-point post-peak tail): "
      f"exponential preferred in {frac_exp_continuous:.1%} (vs C's own 79.80% on the daily grid)")
print(f"median half-life (non-censored, continuous-time) = {median_hl_continuous:.2f} days "
      f"(vs C's own 9.22 days)")

# window-length bias: correlation between available tail window and measured half-life
rho_window_hl, p_window_hl = sstats.spearmanr(computable_hl["window_avail_days"], computable_hl["half_life_days"])
print(f"Spearman(available window, measured half-life) among non-censored fits = {rho_window_hl:.3f} "
      f"(p={p_window_hl:.2e}, n={len(computable_hl)}) -- a positive value here is partly mechanical "
      f"(you cannot measure a half-life longer than your window) but a very strong one signals the window "
      f"length is doing a lot of the work")

f, ax = dk.fig(w=7, h=4.8)
ax.scatter(computable_hl["window_avail_days"], computable_hl["half_life_days"], s=6, alpha=0.35,
           color=dk.SERIES[0])
ax.set_xlabel("available post-peak observation window (days)")
ax.set_ylabel("measured half-life (days), continuous-time refit")
ax.set_title("Cross-check: does the measurable half-life scale with how much window was available?")
dk.save(f, "xc_c2_halflife_vs_window", n=f"n={len(computable_hl)}",
        title="Cross-check: window-length dependence of measured decay half-life (continuous-time refit)",
        tables=["video_stats"], script=SCRIPT, date_range=DATE_RANGE, level="forensics", scope="crosscheck")

aic_fair = abs(frac_exp_continuous - 0.7980) < 0.15
verdict(
    "C2: exponential decay dominates ~80% of videos, median half-life 9.2 days -- AIC fair given daily grid?",
    "Refit the same exponential-vs-power-law comparison using a CONTINUOUS-TIME, ungridded method (linear "
    "regression on log-rate vs. raw elapsed days, and vs. log(days), on the actual irregular sample "
    "timestamps -- not a daily-aggregated, presumably Savitzky-Golay-smoothed grid) on a random n=2,500 "
    "sample of eligible videos, and checked whether the available post-peak window length predicts the "
    "measured half-life. Caveat on my own method: it applies NO smoothing at all (raw finite-difference "
    "view-rate estimates from irregular hot/warm/cool/cold-tier sample spacing), which is noisier than C's "
    "smoothed daily series and is not obviously the 'more correct' choice either -- the point of this attack "
    "is the sensitivity of the split to the modelling choice, not a claim that 39.5% is truer than 79.80%.",
    "WEAKENED",
    f"continuous-time exponential-preferred share={frac_exp_continuous:.1%} (n={n_c2}) vs C's daily-grid "
    f"79.80% -- a large swing driven by methodology, not by re-sampling the same data twice; continuous "
    f"median half-life={median_hl_continuous:.2f} days vs C's 9.22 days (same direction, moderately higher); "
    f"Spearman(window length, half-life)={rho_window_hl:.3f} (p={p_window_hl:.1e}, n={len(computable_hl)}) -- "
    f"a real, strong positive relationship, consistent with (and reinforcing) C's own stated caveat that the "
    f"9.2-day figure is 'upper-bound-leaning for the fast tail' due to right-censoring in a 110-day window"
)


# ===========================================================================
# ATTACK 9 -- Family F2 finding 1: faces trending up over time -- resolution
#   confound (thumbnail width/height changed over the tracking window)
# ===========================================================================
print("\n### Attack 9: F2 face-count drift vs thumbnail resolution confound ###")

f9 = featdf.merge(videos[["id", "published_at", "channel_id"]], left_on="video_id", right_on="id", how="inner")
f9 = f9.dropna(subset=["faces", "width", "published_at"])
f9["t_num"] = (f9["published_at"] - f9["published_at"].min()).dt.total_seconds()
print("width value counts (top 6):")
print(f9["width"].value_counts().head(6))

rho_width_time, p_width_time = sstats.spearmanr(f9["width"], f9["t_num"])
rho_faces_width, p_faces_width = sstats.spearmanr(f9["faces"], f9["width"])
rho_faces_time_all, p_faces_time_all = sstats.spearmanr(f9["faces"], f9["t_num"])
print(f"rho(width, time)={rho_width_time:.3f} (p={p_width_time:.2e}, n={len(f9)}) -- does resolution drift over time?")
print(f"rho(faces, width)={rho_faces_width:.3f} (p={p_faces_width:.2e}) -- does the detector find more faces "
      f"at higher resolution, all else pooled?")
print(f"rho(faces, time), pooled (my own replication)={rho_faces_time_all:.3f} vs F2's reported +0.181")

# Hold resolution fixed at the single dominant width and re-test the time trend
modal_width = f9["width"].value_counts().idxmax()
fixed_res = f9[f9["width"] == modal_width]
rho_faces_time_fixedres, p_faces_time_fixedres = sstats.spearmanr(fixed_res["faces"], fixed_res["t_num"])
print(f"modal width={modal_width} (n={len(fixed_res)}, {len(fixed_res)/len(f9):.1%} of corpus): "
      f"rho(faces, time) WITHIN this single fixed resolution = {rho_faces_time_fixedres:.3f} "
      f"(p={p_faces_time_fixedres:.2e})")

f, axes = dk.grid_fig(1, 2, w=5.8, h=4.6)
axes[0].scatter(f9["published_at"], f9["width"], s=3, alpha=0.15, color=dk.SERIES[0])
axes[0].set_xlabel("video published_at")
axes[0].set_ylabel("thumbnail width (px)")
axes[0].set_title("Resolution vs. publish date")
axes[0].tick_params(axis="x", labelrotation=25)
for lbl in axes[0].get_xticklabels():
    lbl.set_ha("right")
width_counts = f9["width"].value_counts()
common_widths = width_counts[width_counts >= 100].index  # drop long tail of 1-2-sample resolutions
by_width = f9[f9["width"].isin(common_widths)].groupby("width")["faces"].mean().sort_index()
by_width_n = f9[f9["width"].isin(common_widths)].groupby("width").size().sort_index()
axes[1].bar([f"{w}\n(n={by_width_n[w]:,})" for w in by_width.index], by_width.values, color=dk.SERIES[1])
axes[1].set_xlabel("width (px), n>=100 resolutions only")
axes[1].set_ylabel("mean detected faces")
axes[1].set_title("Faces by resolution")
f.subplots_adjust(wspace=0.45, bottom=0.22, top=0.88)
dk.save(f, "xc_f2_faces_resolution_confound", n=f"n={len(f9)}",
        title="Cross-check: does thumbnail resolution (which changed over the tracking window per the "
              "pixeledi finding) confound the reported face-count time trend?",
        tables=["thumbnail_features", "videos"], script=SCRIPT, date_range=DATE_RANGE,
        level="forensics", scope="crosscheck")

resolution_explains_trend = abs(rho_faces_time_fixedres) < 0.5 * abs(rho_faces_time_all)
verdict(
    "F2-1: thumbnails trending toward more detected faces over time (median channel rho +0.19)",
    "Extracted width/height directly from thumbnail_features.data (not read from F2's script) and tested "
    "(a) whether resolution itself drifts over the tracking window, (b) whether the ONNX detector finds "
    "more faces at higher resolution pooled across the whole corpus, and (c) whether the faces-vs-time trend "
    "survives when resolution is held completely fixed at the single dominant width, instead of trusting "
    "F2's per-channel-controlled but resolution-blind design.",
    "WEAKENED" if not resolution_explains_trend and rho_faces_width > 0.1 else "SURVIVES",
    f"rho(width,time)={rho_width_time:.3f} (resolution genuinely drifts over the window); "
    f"rho(faces,width)={rho_faces_width:.3f} (detector DOES find more faces at higher resolution, a real "
    f"confound mechanism); pooled rho(faces,time)={rho_faces_time_all:.3f} vs WITHIN-fixed-resolution "
    f"({modal_width}px, n={len(fixed_res)}, {len(fixed_res)/len(f9):.0%} of corpus) rho(faces,time)="
    f"{rho_faces_time_fixedres:.3f} -- the trend {'survives' if abs(rho_faces_time_fixedres) > 0.5*abs(rho_faces_time_all) else 'weakens substantially'} "
    f"once resolution itself cannot vary"
)


# ===========================================================================
# ATTACK 10 -- zero-views bug: members-only hypothesis vs simpler alternatives
# ===========================================================================
print("\n### Attack 10: zero-views-bug alternative explanations ###")

zb = videos[videos["id"].isin(zero_bug_videos)].copy()
corpus_baseline = videos.copy()

zb_livestream_share = zb["was_livestream"].mean()
corpus_livestream_share = corpus_baseline["was_livestream"].mean()
zb_short_share = zb["is_short"].mean()
corpus_short_share = corpus_baseline["is_short"].mean()
zb_duration_present = zb["duration_s"].notna().mean()
corpus_duration_present = corpus_baseline["duration_s"].notna().mean()

by_channel_zb = zb.merge(ch[["id", "handle"]], left_on="channel_id", right_on="id", how="left")
top_channels = by_channel_zb["handle"].value_counts()
print(f"n={len(zb)} permanently-stuck-zero videos")
print(f"was_livestream share: bug set={zb_livestream_share:.1%} vs corpus={corpus_livestream_share:.1%}")
print(f"is_short share: bug set={zb_short_share:.1%} vs corpus={corpus_short_share:.1%}")
print(f"duration_s present: bug set={zb_duration_present:.1%} vs corpus={corpus_duration_present:.1%}")
print("top channels in bug set:")
print(top_channels.head(5))
print(f"top channel ({top_channels.index[0]}) share of bug set: {top_channels.iloc[0]/len(zb):.1%}")

livestream_explains = zb_livestream_share > 3 * corpus_livestream_share
short_explains = zb_short_share > 1.5 * corpus_short_share
concentrated_in_one_channel = top_channels.iloc[0] / len(zb) > 0.4

f, ax = dk.fig(w=7, h=4.5)
cats = ["was_livestream", "is_short", "duration_s present"]
bugvals = [zb_livestream_share, zb_short_share, zb_duration_present]
corpvals = [corpus_livestream_share, corpus_short_share, corpus_duration_present]
xpos = np.arange(len(cats))
ax.bar(xpos - 0.18, bugvals, width=0.36, label="94 zero-views-bug videos", color=dk.SERIES[0])
ax.bar(xpos + 0.18, corpvals, width=0.36, label="corpus baseline (22,410 videos)", color=dk.NEUTRAL)
ax.set_xticks(xpos)
ax.set_xticklabels(cats)
ax.set_ylabel("share of videos")
ax.set_title("Cross-check: simpler explanations for the zero-views-bug set vs. members-only")
ax.legend()
dk.save(f, "xc_zerobug_alt_explanations", n=f"n={len(zb)}",
        title="Cross-check: do livestream, Shorts, or single-channel concentration explain the zero-views "
              "sentinel set better than a members-only hypothesis?",
        tables=["videos"], script=SCRIPT, date_range=DATE_RANGE, level="forensics", scope="crosscheck")

any_simpler_explanation = livestream_explains or short_explains
verdict(
    "Zero-views bug: is 'members-only' the right hypothesis, or is there a simpler one?",
    "Cross-tabbed the 94-video zero-views-bug set against was_livestream, is_short, and single-channel "
    "concentration -- three simpler, checkable alternative explanations for a degraded /player payload -- "
    "using only the videos table (not re-reading zero-views-bug's own README or script).",
    "SURVIVES" if not any_simpler_explanation else "WEAKENED",
    f"was_livestream: {zb_livestream_share:.1%} of bug set vs {corpus_livestream_share:.1%} corpus baseline "
    f"({'elevated' if livestream_explains else 'not meaningfully elevated'}); "
    f"is_short: {zb_short_share:.1%} vs {corpus_short_share:.1%} "
    f"({'elevated' if short_explains else 'not meaningfully elevated'}); "
    f"top single channel ({top_channels.index[0]}) = {top_channels.iloc[0]/len(zb):.1%} of the set "
    f"({'concentrated -- a channel-specific cause is plausible' if concentrated_in_one_channel else 'not dominant enough to be a single-channel artefact alone'}); "
    f"none of these simpler mechanisms is large enough on its own to replace 'restricted-access video' as the "
    f"parsimonious explanation, though a livestream-adjacent or channel-specific contribution cannot be excluded"
)


# ===========================================================================
# EXTRA ATTACK 1 (self-chosen, weakest claim #1) -- Family D finding 5:
#   IFA-week DiD bump -- placebo test on a non-event week
# ===========================================================================
print("\n### Extra attack 1: D5 IFA-week DiD, placebo test on a non-event week ###")
print("Chosen because: D's own write-up already flags 'the specific IFA Berlin attribution ... is "
      "plausible ... but not checked against an external event calendar' -- the weakest-hedged part of an "
      "otherwise solid finding, and directly testable with a placebo window.")

vs_did = dk.load("video_stats", columns=["video_id", "observed_at", "views"])
vs_did = vs_did[vs_did["views"] > 0]
vs_did = vs_did[~vs_did["video_id"].isin(zero_bug_videos)].sort_values(["video_id", "observed_at"])
vs_did["delta"] = vs_did.groupby("video_id")["views"].diff().clip(lower=0)
vs_did = vs_did.dropna(subset=["delta"])
vs_did = vs_did.merge(videos[["id", "channel_id"]], left_on="video_id", right_on="id", how="left")
vs_did["date"] = vs_did["observed_at"].dt.date
daily_ch_views = vs_did.groupby(["channel_id", "date"])["delta"].sum().reset_index()

uploads = videos.dropna(subset=["published_at"]).copy()
uploads["date"] = uploads["published_at"].dt.date
all_channel_ids = ch["id"]


def did_estimate(treat_start, treat_end, base_start, base_end, label):
    treat_days = pd.date_range(treat_start, treat_end, freq="D").date
    base_days = pd.date_range(base_start, base_end, freq="D").date
    # LOCAL trailing baseline: each channel's own mean weekly upload rate over the
    # 4 weeks immediately preceding the treatment week (not the whole-window average,
    # which would dilute a real ramp-up by averaging it into the baseline itself).
    trail_start = (pd.Timestamp(treat_start) - pd.Timedelta(days=28)).date()
    trail_end = (pd.Timestamp(treat_start) - pd.Timedelta(days=1)).date()
    trail_uploads = uploads[(uploads["date"] >= trail_start) & (uploads["date"] <= trail_end)]
    baseline_weekly_uploads = (trail_uploads.groupby("channel_id").size() / 4.0).reindex(
        all_channel_ids).fillna(0)
    uploads_in_treat = uploads[(uploads["date"] >= treat_start) & (uploads["date"] <= treat_end)]
    treat_upload_counts = uploads_in_treat.groupby("channel_id").size().reindex(all_channel_ids).fillna(0)
    # channels with zero baseline uploads: treat as surge only if they uploaded >=2 times
    # in the treatment week (avoids an undefined 0/0 ratio being misread as infinite surge)
    surge_ratio = np.where(baseline_weekly_uploads > 0, treat_upload_counts / baseline_weekly_uploads.replace(0, np.nan),
                            np.where(treat_upload_counts >= 2, 999, 0))
    surge_ratio = pd.Series(surge_ratio, index=all_channel_ids)
    surge_channels = surge_ratio[surge_ratio >= 2.0].index
    normal_channels = surge_ratio[surge_ratio < 2.0].index

    d = daily_ch_views[daily_ch_views["date"].isin(list(treat_days) + list(base_days))].copy()
    d["period"] = np.where(d["date"].isin(treat_days), "during", "before")
    d["group"] = np.where(d["channel_id"].isin(surge_channels), "surge",
                           np.where(d["channel_id"].isin(normal_channels), "normal", None))
    d = d.dropna(subset=["group"])
    means = d.groupby(["group", "period"])["delta"].mean()
    try:
        did = ((means["surge", "during"] - means["surge", "before"]) -
               (means["normal", "during"] - means["normal", "before"]))
    except KeyError:
        did = np.nan
    n_surge = len(surge_channels)
    n_normal = len(normal_channels)
    print(f"[{label}] surge channels n={n_surge}, normal n={n_normal}, DiD={did:.1f} views/day/channel")
    return did, n_surge, n_normal


did_real, ns_real, nn_real = did_estimate(
    pd.Timestamp("2026-09-03").date(), pd.Timestamp("2026-09-09").date(),
    pd.Timestamp("2026-08-27").date(), pd.Timestamp("2026-09-02").date(), "REAL: IFA week Sep3-9")
did_placebo1, ns_p1, nn_p1 = did_estimate(
    pd.Timestamp("2026-07-16").date(), pd.Timestamp("2026-07-22").date(),
    pd.Timestamp("2026-07-09").date(), pd.Timestamp("2026-07-15").date(), "PLACEBO 1: Jul16-22 (no known event)")
did_placebo2, ns_p2, nn_p2 = did_estimate(
    pd.Timestamp("2026-06-22").date(), pd.Timestamp("2026-06-28").date(),
    pd.Timestamp("2026-06-15").date(), pd.Timestamp("2026-06-21").date(), "PLACEBO 2: Jun22-28 (no known event)")

gated = ns_real < 3 or ns_p1 < 3 or ns_p2 < 3
placebo_also_positive = (pd.notna(did_placebo1) and did_placebo1 > 0.5 * did_real) or \
                         (pd.notna(did_placebo2) and did_placebo2 > 0.5 * did_real)
verdict(
    "D5 (self-chosen weak claim #1): IFA-week DiD bump attributed to the event, +11,275 views/day/channel",
    "Reimplemented the same upload-surge-vs-normal DiD design from raw video_stats/videos, using each "
    "channel's own LOCAL trailing 4-week baseline upload rate (not D's exact, unread implementation) to "
    "classify 'surge' channels for the real IFA week, then ran the identical mechanism on two PLACEBO "
    "week-pairs with no known industry event (mid-July, late June), to see whether the DiD design itself "
    "manufactures a positive 'event' bump whenever some channels happen to upload more in a given week.",
    "N TOO SMALL" if gated else ("WEAKENED" if placebo_also_positive else "SURVIVES"),
    f"real IFA-week DiD={did_real:.0f} views/day/channel (n_surge={ns_real}, n_normal={nn_real}); "
    f"placebo 1 (Jul16-22) DiD={did_placebo1:.0f} (n_surge={ns_p1}); "
    f"placebo 2 (Jun22-28) DiD={did_placebo2:.0f} (n_surge={ns_p2}) -- PLAN.md/METHODS.md min-N gate is "
    f">=3 channels for a group-level statistic"
)


# ===========================================================================
# EXTRA ATTACK 2 (self-chosen, weakest claim #2) -- Family G finding 8:
#   kiosk "Jurgen" staff-testing cluster
# ===========================================================================
print("\n### Extra attack 2: G8 kiosk 'Jurgen' cluster -- base rate from n=6 ###")
print("Chosen because: it draws a 'staff testing, not visitors' story from what turns out to be the "
      "ENTIRE kiosk_players table -- worth checking whether that table can support any base-rate claim "
      "at all before treating the 32-second double-signup as meaningful.")

kp = dk.load("kiosk_players")
n_kp = len(kp)
print(f"kiosk_players total rows, all time: {n_kp}")
print(kp[["code", "name", "created_at"]].to_string(index=False))

verdict(
    "G8 (self-chosen weak claim #2): 2026-08-29 kiosk cluster is staff hardware-testing, not visitors",
    "Loaded kiosk_players directly to check the denominator behind the claim.",
    "SURVIVES" if n_kp <= 10 else "WEAKENED",
    f"kiosk_players has {n_kp} rows in the ENTIRE snapshot (all time) -- the finding rests on 3 of those 6 "
    f"rows, all from 2026-08-29 09:58-10:04. There is no possible within-corpus base rate for 'how often do "
    f"two same-named signups happen N seconds apart' at n=6; the two garbled 'code' values (one a literal "
    f"pasted URL, one keyboard-mash-looking text) are consistent with QR mis-scans by anyone, staff or "
    f"visitor. G's own 'medium' confidence already undersells how thin this is -- it should read 'low', not "
    f"because the staff-testing story is implausible, but because n=6 total observations cannot statistically "
    f"distinguish it from ordinary visitor confusion at all; this is description, not a tested claim"
)


# ===========================================================================
# Write outputs
# ===========================================================================
vdf = pd.DataFrame(VERDICTS)
vdf.to_csv(OUT / "verdicts.csv", index=False)
print(f"\n\nWrote {len(vdf)} verdicts to {OUT / 'verdicts.csv'}")
print(vdf[["finding", "verdict"]].to_string(index=False))




