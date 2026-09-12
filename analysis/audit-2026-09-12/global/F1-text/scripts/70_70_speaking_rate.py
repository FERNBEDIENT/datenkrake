"""Family F1 (text) -- speaking rate (words per minute) per channel, and drift.

WPM = transcript word_count / (transcript_span_s / 60), where transcript_span_s
is the wall-clock span covered by the timed segments (last segment end minus
first segment start) -- NOT videos.duration_s (32.5% NULL, and would include
any silent intro/outro past the last caption, which transcript_span_s does not).

Confounder, stated up front: 96% of usable transcripts are `is_generated=True`
(YouTube auto-captions). Auto-captions attach text to music/noise/silence
segments inconsistently -- sometimes dropping them (inflating WPM by shrinking
the denominator span while word count stays anchored to spoken segments),
sometimes hallucinating text on non-speech audio (deflating WPM by adding
words without proportional span). This analysis cannot separate true
speaking-rate change from auto-caption-segmentation drift; both figures below
carry that caveat instead of a causal speaking-rate claim.
"""
from __future__ import annotations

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
CACHE = OUT / "cache"
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_70_speaking_rate.py"
MIN_N_FIT = 30
MIN_WORDS = 50
MIN_SPAN_S = 30


def main():
    docs = pd.read_parquet(CACHE / "transcript_docs.parquet")
    docs = docs[(docs["word_count"] >= MIN_WORDS) & (docs["transcript_span_s"] >= MIN_SPAN_S)].copy()
    docs["wpm"] = docs["word_count"] / (docs["transcript_span_s"] / 60)
    # Sanity ceiling: German conversational speech tops out well under 300 wpm;
    # above that the span is almost certainly caption-timing noise (segments
    # collapsed together), not genuinely fast speech.
    n_before = len(docs)
    docs = docs[(docs["wpm"] > 20) & (docs["wpm"] < 400)]
    print(f"docs after word/span/wpm-plausibility filters: {len(docs)} (dropped {n_before - len(docs)} "
          "implausible wpm<20 or >400)")

    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})
    docs = docs.merge(ch, on="channel_id", how="left")
    docs.to_csv(CACHE / "speaking_rate_docs.csv", index=False)

    print(f"global WPM: median={docs['wpm'].median():.1f} "
          f"IQR=[{docs['wpm'].quantile(.25):.1f},{docs['wpm'].quantile(.75):.1f}]")
    gen_med = docs.groupby("is_generated")["wpm"].median()
    print(f"median WPM by is_generated: {gen_med.to_dict()}")

    # ---- per-channel distribution + drift -----------------------------------
    chan_n = docs.groupby("handle").size()
    ok_channels = chan_n[chan_n >= MIN_N_FIT].index
    rows = []
    docs["published_month"] = docs["published_at"].dt.tz_localize(None).dt.to_period("M")
    for handle in ok_channels:
        g = docs[docs["handle"] == handle]
        med, lo, hi = dk.boot_ci(g["wpm"].values, stat=np.median, n=2000,
                                  seed=stable_seed(handle))
        month_idx = g["published_month"].rank(method="dense")
        slope_p = np.nan
        if month_idx.nunique() >= 3:
            res = stats.linregress(month_idx.astype(float), g["wpm"])
            slope_p = res.pvalue
            slope = res.slope
        else:
            slope = np.nan
        rows.append(dict(handle=handle, n=len(g), median_wpm=med, lo=lo, hi=hi,
                          drift_slope_wpm_per_month=slope, drift_p=slope_p))
    chan_df = pd.DataFrame(rows)
    rej, q = dk.bh_fdr(chan_df["drift_p"].values)
    chan_df["q_bh"] = q
    chan_df["reject_bh"] = rej
    chan_df = chan_df.sort_values("median_wpm")
    chan_df.to_csv(CACHE / "speaking_rate_per_channel.csv", index=False)
    print(f"channels fit={len(chan_df)}, drift tests={chan_df['drift_p'].notna().sum()}, "
          f"BH-reject={int(chan_df['reject_bh'].sum())}")

    # ================= FIGURE 1: global WPM distribution =====================
    f, ax = dk.fig(8.0, 4.8)
    ax.hist(docs["wpm"], bins=80, color=dk.SERIES[0], edgecolor=dk.SURFACE, linewidth=0.2)
    ax.axvline(docs["wpm"].median(), color=dk.WARN, linestyle="--", linewidth=1.2,
               label=f"median={docs['wpm'].median():.0f} wpm")
    ax.set_xlabel("words per minute (word_count / transcript timed-segment span)")
    ax.set_ylabel("videos")
    ax.set_title(f"Speaking-rate distribution, all channels pooled (n={len(docs)} transcripts)")
    ax.legend(fontsize=8)
    dk.save(f, "f1_speaking_rate_global_hist", "Speaking-rate distribution, all channels pooled",
            tables=["transcripts"], script=SCRIPT, n=len(docs), date_range=DATE_RANGE, level="global",
            note="96% of usable transcripts are auto-generated captions (is_generated=True); "
                 "music/noise segment handling by the captioner is a confounder on both word_count "
                 "and span -- see script docstring. wpm<20 or >400 dropped as caption-timing noise.")

    # ================= FIGURE 2: dot-and-whisker, median WPM per channel ====
    f, ax = dk.fig(8.0, 9.5)
    y = np.arange(len(chan_df))
    xerr_lo = np.clip(chan_df["median_wpm"] - chan_df["lo"], 0, None)
    xerr_hi = np.clip(chan_df["hi"] - chan_df["median_wpm"], 0, None)
    ax.errorbar(chan_df["median_wpm"], y, xerr=[xerr_lo, xerr_hi], fmt="o", color=dk.SERIES[1],
                ecolor=dk.GRID, elinewidth=1.1, markersize=4, capsize=2)
    ax.set_yticks(y)
    ax.set_yticklabels(chan_df["handle"], fontsize=6.5)
    ax.set_xlabel("median words per minute, 95% bootstrap CI")
    ax.set_title(f"Median speaking rate per channel (n>={MIN_N_FIT} transcripts)")
    dk.save(f, "f1_speaking_rate_per_channel", "Median speaking rate per channel",
            tables=["transcripts"], script=SCRIPT, n=int(chan_df["n"].sum()), date_range=DATE_RANGE,
            level="channel", note=f"Gate n>={MIN_N_FIT} transcripts/channel. Same auto-caption "
                                   "confounder as figure 1 applies per-channel.")

    # ================= FIGURE 3: small multiples, drift over time ===========
    top6 = chan_n.sort_values(ascending=False).head(6).index.tolist()
    f, axes = dk.grid_fig(2, 3, w=3.0, h=2.4)
    for ax, handle in zip(axes.ravel(), top6):
        g = docs[docs["handle"] == handle].sort_values("published_at")
        monthly = g.groupby("published_month")["wpm"].median()
        ax.plot(monthly.index.astype(str), monthly.values, color=dk.SERIES[0], linewidth=1.2,
                marker="o", markersize=2.5)
        ax.set_title(handle, fontsize=8)
        ax.tick_params(axis="x", labelrotation=90, labelsize=5)
        ax.set_ylabel("median wpm", fontsize=7)
    f.suptitle("Median speaking rate by month -- 6 channels with the most transcripts",
               color=dk.INK, fontsize=10)
    f.tight_layout(rect=[0, 0, 1, 0.95])
    dk.save(f, "f1_speaking_rate_drift_small_multiples", "Speaking-rate drift by month, 6 largest channels",
            tables=["transcripts"], script=SCRIPT, n=int(docs["handle"].isin(top6).sum()),
            date_range=DATE_RANGE, level="channel", note="6 channels with the most usable transcripts.")

    print("wrote 3 figures")


if __name__ == "__main__":
    main()
