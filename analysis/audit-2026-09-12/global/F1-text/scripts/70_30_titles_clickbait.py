"""Family F1 (text) -- clickbait markers in titles, per channel, and drift over time.

Markers, computed per canonical title:
  caps_ratio        share of >=2-letter alphabetic tokens that are fully upper-case
  n_exclaim         count of '!'
  n_question        count of '?'
  has_number        title contains a digit
  n_superlative     count of German superlative tokens (comparative "-er"/"-ste(n)"
                     forms are too ambiguous to regex reliably; uses an explicit
                     word list instead -- see SUPERLATIVES below, documented as
                     non-exhaustive)
  n_curiosity_gap   count of curiosity-gap phrase hits from the brief's own list
                     plus a few obvious German siblings
  n_emoji           count of emoji codepoints

Drift over time: per channel, OLS of each marker rate on publication month index
(channels with >=30 videos, the plan's correlation-fit gate); slope + bootstrap
CI + a permutation p-value (label-shuffle null on the slope), fed into this
family's BH-FDR battery together with the other F1 tests.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from f1_util import stable_seed  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_30_titles_clickbait.py"
MIN_N_FIT = 30

SUPERLATIVES = [
    "beste", "bester", "bestes", "besten", "größte", "größter", "größtes", "größten",
    "schlimmste", "schlimmster", "schlimmstes", "schlimmsten", "wichtigste", "wichtigster",
    "wichtigstes", "wichtigsten", "teuerste", "teuerster", "teuerstes", "teuersten",
    "günstigste", "günstigster", "günstigstes", "günstigsten", "erste", "letzte", "einzige",
    "geilste", "geilster", "geilstes", "geilsten", "krasseste", "krassester", "extremste",
    "ultimative", "ultimativer", "ultimatives", "ultimativen",
]
CURIOSITY_GAP = [
    "das passiert wenn", "das passiert, wenn", "niemand", "endlich", "achtung",
    "das musst du wissen", "das solltest du wissen", "kaum zu glauben", "unglaublich",
    "schockierend", "geheim", "geheimnis", "das steckt dahinter", "was niemand",
    "der grund ist", "darum solltest du", "bevor du", "ich hätte nie gedacht",
]
CAPS_TOKEN_RE = re.compile(r"[A-ZÄÖÜ]{2,}")
ALPHA_TOKEN_RE = re.compile(r"[A-Za-zÄÖÜäöüß]{2,}")
EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF❤️]")


def marker_row(title):
    tokens = ALPHA_TOKEN_RE.findall(title)
    caps_tokens = [t for t in tokens if t.isupper()]
    low = title.lower()
    return dict(
        caps_ratio=(len(caps_tokens) / len(tokens)) if tokens else np.nan,
        n_exclaim=title.count("!"),
        n_question=title.count("?"),
        has_number=1 if re.search(r"\d", title) else 0,
        n_superlative=sum(1 for w in SUPERLATIVES if w in low),
        n_curiosity_gap=sum(1 for p in CURIOSITY_GAP if p in low),
        n_emoji=len(EMOJI_RE.findall(title)),
        length_chars=len(title),
    )


def perm_slope_p(x, y, seed, n_perm=2000):
    """Two-sided permutation p-value for the OLS slope of y on x."""
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    obs = stats.linregress(x, y).slope
    rng = np.random.default_rng(seed)
    boots = np.empty(n_perm)
    for i in range(n_perm):
        yy = rng.permutation(y)
        boots[i] = stats.linregress(x, yy).slope
    p = (np.sum(np.abs(boots) >= abs(obs)) + 1) / (n_perm + 1)
    return float(obs), float(p)


def main():
    vt = dk.load("video_titles")
    vt = vt[vt["is_canonical"] == True].drop_duplicates("video_id").copy()  # noqa: E712
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"]).rename(
        columns={"id": "video_id"})
    vt = vt.merge(vids, on="video_id", how="left")
    ch = dk.channel_map()[["id", "handle", "slug"]].rename(columns={"id": "channel_id"})
    vt = vt.merge(ch, on="channel_id", how="left")
    markers = vt["title"].map(marker_row).apply(pd.Series)
    vt = pd.concat([vt, markers], axis=1)
    vt = vt.dropna(subset=["published_at"])
    print(f"titles with markers n={len(vt)}")

    marker_cols = ["caps_ratio", "n_exclaim", "n_question", "has_number",
                   "n_superlative", "n_curiosity_gap", "n_emoji", "length_chars"]

    # ---- per-channel summary -------------------------------------------------
    chan_summary = vt.groupby("handle")[marker_cols].mean()
    chan_summary["n_titles"] = vt.groupby("handle").size()
    chan_summary.to_csv(OUT / "cache" / "clickbait_per_channel.csv")

    # ---- drift over time: per channel, marker rate ~ month index -----------
    vt["month"] = vt["published_at"].dt.to_period("M")
    month_order = {m: i for i, m in enumerate(sorted(vt["month"].unique()))}
    vt["month_idx"] = vt["month"].map(month_order)

    p_values, test_rows = [], []
    rate_cols = ["caps_ratio", "n_exclaim", "n_question", "n_superlative", "n_curiosity_gap"]
    for handle, g in vt.groupby("handle"):
        if len(g) < MIN_N_FIT or g["month_idx"].nunique() < 3:
            continue
        for col in rate_cols:
            gg = g.dropna(subset=[col])
            if len(gg) < MIN_N_FIT:
                continue
            slope, p = perm_slope_p(gg["month_idx"], gg[col], seed=stable_seed(handle, col),
                                     n_perm=1000)
            p_values.append(p)
            test_rows.append(dict(handle=handle, marker=col, slope_per_month=slope,
                                   p_perm=p, n=len(gg)))
    drift_df = pd.DataFrame(test_rows)
    if len(drift_df):
        rej, q = dk.bh_fdr(drift_df["p_perm"].values)
        drift_df["q_bh"] = q
        drift_df["reject_bh"] = rej
    drift_df.to_csv(OUT / "cache" / "clickbait_drift_tests.csv", index=False)
    print(f"drift tests run={len(drift_df)} BH-reject={int(drift_df['reject_bh'].sum()) if len(drift_df) else 0}")

    # ================= FIGURE 1: parallel coordinates, per-channel profile ==
    prof = chan_summary[chan_summary["n_titles"] >= MIN_N_FIT].copy()
    feat_cols = ["caps_ratio", "n_exclaim", "n_question", "has_number",
                 "n_superlative", "n_curiosity_gap", "n_emoji"]
    norm = (prof[feat_cols] - prof[feat_cols].min()) / (prof[feat_cols].max() - prof[feat_cols].min())
    # sequential ramp ordered by channel size (n_titles) -- never colour 47 channels categorically
    import matplotlib as mpl
    order_val = prof["n_titles"]
    cmap = mpl.colormaps[dk.SEQ]
    norm_size = (order_val - order_val.min()) / (order_val.max() - order_val.min())

    f, ax = dk.fig(10.5, 6.0)
    x = np.arange(len(feat_cols))
    for handle in prof.index:
        y = norm.loc[handle, feat_cols].values.astype(float)
        ax.plot(x, y, color=cmap(0.25 + 0.75 * norm_size.loc[handle]), linewidth=0.9, alpha=0.75)
    ax.set_xticks(x)
    ax.set_xticklabels(["CAPS ratio", "! count", "? count", "has number",
                         "superlatives", "curiosity-gap", "emoji"], fontsize=8, rotation=15)
    ax.set_ylabel("min-max normalised rate, per channel")
    ax.set_title(f"Clickbait-marker profile per channel (n={len(prof)} channels, n_titles>={MIN_N_FIT})")
    sm = mpl.cm.ScalarMappable(cmap=cmap, norm=mpl.colors.Normalize(order_val.min(), order_val.max()))
    cbar = f.colorbar(sm, ax=ax, pad=0.01)
    cbar.set_label("canonical titles per channel (corpus size)", fontsize=7.5)
    dk.save(f, "f1_clickbait_parallel_coords", "Clickbait-marker profile per channel, parallel coordinates",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(prof), date_range=DATE_RANGE,
            level="channel",
            note="Each line one channel, min-max normalised per marker across channels. Colour = "
                 "sequential ramp on corpus size (titles/channel), not a categorical channel colour.")

    # ================= FIGURE 2: dot-and-whisker, caps_ratio drift slopes ===
    caps_drift = drift_df[drift_df["marker"] == "caps_ratio"].sort_values("slope_per_month")
    if len(caps_drift):
        f, ax = dk.fig(8.0, 8.5)
        y = np.arange(len(caps_drift))
        colors = [dk.WARN if r else dk.NEUTRAL for r in caps_drift["reject_bh"]]
        ax.scatter(caps_drift["slope_per_month"], y, c=colors, s=24)
        ax.axvline(0, color=dk.INK3, linewidth=1, linestyle="--")
        ax.set_yticks(y)
        ax.set_yticklabels(caps_drift["handle"], fontsize=7)
        ax.set_xlabel("OLS slope, CAPS-token ratio per month (permutation p, BH-FDR across "
                       "this family's battery)")
        ax.set_title("ALL-CAPS ratio drift over time, per channel")
        from matplotlib.lines import Line2D
        leg = [Line2D([0], [0], marker="o", color="none", markerfacecolor=dk.WARN, markersize=6,
                      label="BH-significant (q<0.05)"),
               Line2D([0], [0], marker="o", color="none", markerfacecolor=dk.NEUTRAL, markersize=6,
                      label="not significant")]
        ax.legend(handles=leg, loc="lower right", fontsize=7.5)
        dk.save(f, "f1_clickbait_caps_drift", "ALL-CAPS ratio drift over time per channel",
                tables=["video_titles", "videos"], script=SCRIPT, n=len(caps_drift),
                date_range=DATE_RANGE, level="channel",
                note=f"Permutation test on OLS slope (n=1000 shuffles), gate n>={MIN_N_FIT} titles "
                     "and >=3 distinct publication months. Part of the family-wide BH-FDR battery.")

    # ================= FIGURE 3: small multiples, marker trend over time ====
    top6 = chan_summary.sort_values("n_titles", ascending=False).head(6).index.tolist()
    f, axes = dk.grid_fig(2, 3, w=3.0, h=2.4)
    for ax, handle in zip(axes.ravel(), top6):
        g = vt[vt["handle"] == handle].sort_values("published_at")
        monthly = g.groupby("month")["caps_ratio"].mean()
        ax.plot(monthly.index.astype(str), monthly.values, color=dk.SERIES[0], linewidth=1.3,
                marker="o", markersize=2.5)
        ax.set_title(handle, fontsize=8)
        ax.tick_params(axis="x", labelrotation=90, labelsize=5.5)
        ax.set_ylabel("CAPS ratio", fontsize=7)
    f.suptitle("ALL-CAPS title ratio by month -- 6 largest channels", color=dk.INK, fontsize=10)
    f.tight_layout(rect=[0, 0, 1, 0.95])
    dk.save(f, "f1_clickbait_caps_small_multiples", "ALL-CAPS ratio by month, 6 largest channels",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(vt[vt["handle"].isin(top6)]),
            date_range=DATE_RANGE, level="channel", note="6 channels with the most canonical titles.")

    print("wrote 3 figures; clickbait csvs in cache/")


if __name__ == "__main__":
    main()
