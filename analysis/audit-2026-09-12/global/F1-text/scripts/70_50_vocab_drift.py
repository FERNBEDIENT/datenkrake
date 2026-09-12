"""Family F1 (text) -- title vocabulary drift over time.

Two scales:
1. Per-channel quarterly vocabulary turnover: split each channel's canonical
   titles into calendar quarters by `published_at`, compute the word-type set
   per quarter, and report Jaccard turnover between consecutive quarters
   (channels with >=2 quarters each holding >=10 titles).
2. Corpus-wide term rise/fall: monthly share of titles mentioning one of 8
   smart-home ecosystem/AI terms (word-boundary, case-insensitive), rendered
   as a streamgraph (matplotlib `stackplot(..., baseline="wiggle")` -- a true
   ThemeRiver silhouette, ordered by each term's total footprint so the
   biggest bands sit in the middle).

Terms picked from the brief's own list (Matter, Thread, Zigbee, KI/AI, Homey,
Home Assistant) plus two more corpus-relevant ecosystem names (Fritzbox,
Shelly) so the streamgraph has enough bands to be informative without
crowding -- capped at 8 to match `dk.SERIES` length (never more hues than
that in one categorical figure).
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from f1_util import stable_seed  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_50_vocab_drift.py"
TOK_RE = re.compile(r"[a-zA-ZäöüßÄÖÜ0-9]+")

TERMS = {
    "Matter": r"\bmatter\b",
    "Thread": r"\bthread\b",
    "Zigbee": r"\bzigbee\b",
    "KI/AI": r"\b(ki|ai)\b",
    "Homey": r"\bhomey\b",
    "Home Assistant": r"\bhome\s*assistant\b",
    "Fritzbox": r"\bfritz\s*!?box\b",
    "Shelly": r"\bshelly\b",
}


def main():
    vt = dk.load("video_titles")
    vt = vt[vt["is_canonical"] == True].drop_duplicates("video_id").copy()  # noqa: E712
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"]).rename(
        columns={"id": "video_id"})
    vt = vt.merge(vids, on="video_id", how="left").dropna(subset=["published_at"])
    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})
    vt = vt.merge(ch, on="channel_id", how="left")
    vt["tokens"] = vt["title"].str.lower().map(TOK_RE.findall)
    vt = vt.sort_values("published_at")

    # ---- 1. per-channel quarterly turnover ---------------------------------
    vt["quarter"] = vt["published_at"].dt.to_period("Q")
    rows = []
    for handle, g in vt.groupby("handle"):
        qv = g.groupby("quarter").agg(tokens=("tokens", lambda s: set(t for tl in s for t in tl)),
                                       n=("tokens", "size"))
        qv = qv[qv["n"] >= 10]
        if len(qv) < 2:
            continue
        quarters = qv.index.tolist()
        for i in range(1, len(quarters)):
            a, b = qv.loc[quarters[i - 1], "tokens"], qv.loc[quarters[i], "tokens"]
            union = a | b
            jacc = len(a & b) / len(union) if union else np.nan
            turnover = 1 - jacc
            rows.append(dict(handle=handle, q_from=str(quarters[i - 1]), q_to=str(quarters[i]),
                              n_from=int(qv.loc[quarters[i - 1], "n"]), n_to=int(qv.loc[quarters[i], "n"]),
                              jaccard=jacc, turnover=turnover))
    turn_df = pd.DataFrame(rows)
    turn_df.to_csv(OUT / "cache" / "title_vocab_quarterly_turnover.csv", index=False)
    print(f"quarterly turnover pairs n={len(turn_df)} across {turn_df['handle'].nunique()} channels")
    if len(turn_df):
        print(f"median turnover={turn_df['turnover'].median():.3f} "
              f"(1 - Jaccard(vocab_q, vocab_q+1))")

    # ================= FIGURE 1: dot-and-whisker, median turnover/channel ===
    med = turn_df.groupby("handle")["turnover"].agg(["median", "count"])
    med = med[med["count"] >= 2].sort_values("median")
    lo_hi = turn_df.groupby("handle")["turnover"].apply(
        lambda s: dk.boot_ci(s.values, stat=np.mean, n=2000, seed=stable_seed(s.name)))
    med = med.join(pd.DataFrame(lo_hi.tolist(), index=lo_hi.index, columns=["mean", "lo", "hi"]))
    f, ax = dk.fig(8.0, 9.5)
    y = np.arange(len(med))
    xerr_lo = np.clip(med["mean"] - med["lo"], 0, None)
    xerr_hi = np.clip(med["hi"] - med["mean"], 0, None)
    ax.errorbar(med["mean"], y, xerr=[xerr_lo, xerr_hi], fmt="o", color=dk.SERIES[4],
                ecolor=dk.GRID, elinewidth=1.1, markersize=4, capsize=2)
    ax.set_yticks(y)
    ax.set_yticklabels(med.index, fontsize=6.5)
    ax.set_xlabel("mean quarter-to-quarter title-vocabulary turnover (1 - Jaccard), 95% bootstrap CI")
    ax.set_title("Title vocabulary turnover per channel, quarter over quarter")
    dk.save(f, "f1_vocab_turnover_per_channel", "Title vocabulary turnover per channel",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(turn_df), date_range=DATE_RANGE,
            level="channel", note="Gate: quarters with >=10 canonical titles; channels with "
                                   ">=2 qualifying consecutive-quarter pairs.")

    # ---- 2. corpus-wide term share by month --------------------------------
    vt["month"] = vt["published_at"].dt.to_period("M")
    months = sorted(vt["month"].unique())
    low_titles = vt["title"].str.lower()
    term_share = pd.DataFrame(index=months)
    for term, pat in TERMS.items():
        hit = low_titles.str.contains(pat, regex=True, na=False)
        term_share[term] = hit.groupby(vt["month"]).mean().reindex(months).fillna(0.0)
    n_per_month = vt.groupby("month").size().reindex(months)
    term_share.to_csv(OUT / "cache" / "title_term_share_by_month.csv")

    # order bands by total footprint so the largest sit toward the middle
    # (matplotlib stackplot draws bottom->top in the given column order; with
    # baseline="wiggle" the visual "middle" isn't literal, so order by total
    # magnitude descending is the closest a priori control we have).
    order = term_share.sum().sort_values(ascending=False).index.tolist()
    x = np.arange(len(months))
    ys = [term_share[t].values for t in order]
    colors = [dk.SERIES[i % len(dk.SERIES)] for i in range(len(order))]

    f, ax = dk.fig(11.0, 6.0)
    ax.stackplot(x, *ys, labels=order, colors=colors, baseline="wiggle", linewidth=0.3,
                 edgecolor=dk.SURFACE)
    step = max(1, len(months) // 14)
    ax.set_xticks(x[::step])
    ax.set_xticklabels([str(m) for m in months[::step]], rotation=45, ha="right", fontsize=7)
    ax.set_yticks([])
    ax.set_ylabel("term share of that month's titles (streamgraph, wiggle baseline)")
    ax.set_title("Ecosystem/AI term share of titles over publication time (streamgraph)")
    ax.legend(loc="upper left", ncol=4, fontsize=7.5, bbox_to_anchor=(0.0, -0.18))
    f.tight_layout()
    dk.save(f, "f1_term_streamgraph", "Ecosystem/AI term share over time, streamgraph",
            tables=["video_titles", "videos"], script=SCRIPT, n=int(n_per_month.sum()),
            date_range=DATE_RANGE, level="global",
            note="Word-boundary, case-insensitive match on canonical titles; a title mentioning "
                 "several terms counts toward each. Bands ordered by total footprint (largest "
                 "first), not literally centred -- 'wiggle' baseline minimises total band slope. "
                 "Pre-2019 months have very few archive-backfilled titles (sometimes n=1), so "
                 "those spikes are single-video 0%/100% noise, not a trend -- read the signal "
                 "from ~2020 onward, where monthly n is large enough for the share to be stable.")

    # ================= FIGURE 3: small multiples, individual term lines =====
    f, axes = dk.grid_fig(2, 4, w=2.8, h=2.2)
    for ax, term in zip(axes.ravel(), order):
        ax.plot(x, term_share[term].values, color=dk.SERIES[0], linewidth=1.2)
        ax.set_title(term, fontsize=8)
        ax.set_xticks(x[::max(1, len(months)//4)])
        ax.set_xticklabels([str(months[i])[:7] for i in range(0, len(months), max(1, len(months)//4))],
                            fontsize=5.5, rotation=45, ha="right")
        ax.set_ylabel("share", fontsize=7)
    f.suptitle("Term share of titles by month, per term", color=dk.INK, fontsize=10)
    f.tight_layout(rect=[0, 0, 1, 0.94])
    dk.save(f, "f1_term_share_small_multiples", "Term share of titles by month, per term",
            tables=["video_titles", "videos"], script=SCRIPT, n=int(n_per_month.sum()),
            date_range=DATE_RANGE, level="global", note="Same data as the streamgraph, one panel per term.")

    print("wrote 3 figures")


if __name__ == "__main__":
    main()
