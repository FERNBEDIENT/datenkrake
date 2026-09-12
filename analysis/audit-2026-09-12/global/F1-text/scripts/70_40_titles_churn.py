"""Family F1 (text) -- linguistic side of title churn (rewritten titles).

`video_titles` carries the full observation history: every distinct title text
seen for a video, each with first_seen_at/last_seen_at. A video with >1 distinct
title row has EITHER (a) had its title edited over time, or (b) been swept up
in an A/B thumbnail+title rotation bundle (`video_variants`, whose `title_id`
foreign key points back into `video_titles`). Family B (`20_monotonicity.py`)
does the *edit-lag* timing analysis; this script does the *linguistic* side:
for genuine edits (not explainable by A/B membership), how does the edited
title differ from the original -- length, ALL-CAPS ratio, emoji, clickbait
marker count -- paired before/after with bootstrap CIs and a Wilcoxon test.

Classification: a video's title-history rows are "AB rotation only" if every
one of its distinct title_ids also appears in `video_variants.title_id`
(i.e. every version was captured as part of a rotation bundle, never
independently as a standalone rewrite). Anything else -- at least one title
row never seen in a variant bundle -- is treated as a genuine edit: the
original is the earliest `first_seen_at` row, the edited version is the
latest distinct title by `first_seen_at`.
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
SCRIPT = "global/F1-text/scripts/70_40_titles_churn.py"

CAPS_TOKEN_RE = re.compile(r"[A-ZÄÖÜ]{2,}")
ALPHA_TOKEN_RE = re.compile(r"[A-Za-zÄÖÜäöüß]{2,}")
EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF]")
SUPERLATIVES_CURIOSITY = [  # same combined list used in 70_30, for the marker-count feature
    "beste", "bester", "bestes", "besten", "größte", "größten", "wichtigste", "wichtigsten",
    "ultimative", "ultimativer", "ultimatives", "niemand", "endlich", "achtung", "geheim",
    "unglaublich", "schockierend",
]


def feats(title):
    tokens = ALPHA_TOKEN_RE.findall(title)
    caps = [t for t in tokens if t.isupper()]
    low = title.lower()
    return dict(
        length_chars=len(title),
        length_words=len(title.split()),
        caps_ratio=(len(caps) / len(tokens)) if tokens else 0.0,
        n_emoji=len(EMOJI_RE.findall(title)),
        n_marker=sum(1 for w in SUPERLATIVES_CURIOSITY if w in low) + title.count("!"),
    )


def main():
    vt = dk.load("video_titles")
    vv = dk.load("video_variants")
    vids = dk.load("videos", columns=["id", "channel_id"]).rename(columns={"id": "video_id"})
    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})

    variant_title_ids = set(vv["title_id"].dropna().astype(int))
    per_video = vt.groupby("video_id")
    n_distinct = per_video["title"].nunique()
    churn_candidates = n_distinct[n_distinct > 1].index
    print(f"videos with >1 distinct canonical/non-canonical title text: {len(churn_candidates)} "
          f"of {vt['video_id'].nunique()} videos with a title row")

    ab_only, true_edit_rows = 0, []
    for vid in churn_candidates:
        g = vt[vt["video_id"] == vid].sort_values("first_seen_at")
        ids = set(g["id"].astype(int))
        if ids <= variant_title_ids:
            ab_only += 1
            continue
        orig = g.iloc[0]
        # de-dup: last distinct title text by first_seen_at (edited/current version)
        last_distinct = g[g["title"] != orig["title"]].iloc[-1]
        true_edit_rows.append(dict(
            video_id=vid,
            title_before=orig["title"], title_after=last_distinct["title"],
            lag_h=(last_distinct["first_seen_at"] - orig["first_seen_at"]).total_seconds() / 3600,
        ))
    print(f"AB-rotation-only (excluded): {ab_only}")
    print(f"genuine title edits (linguistic analysis n): {len(true_edit_rows)}")

    edits = pd.DataFrame(true_edit_rows)
    edits = edits.merge(vids, on="video_id", how="left")
    edits = edits.merge(ch, on="channel_id", how="left")

    before = edits["title_before"].map(feats).apply(pd.Series).add_suffix("_before")
    after = edits["title_after"].map(feats).apply(pd.Series).add_suffix("_after")
    edits = pd.concat([edits, before, after], axis=1)
    edits.to_csv(OUT / "cache" / "title_edits_linguistic.csv", index=False)

    # ---- paired before/after tests, bootstrap CI + Wilcoxon ---------------
    pairs = [("length_chars", "length"), ("length_words", "word count"),
             ("caps_ratio", "CAPS ratio"), ("n_emoji", "emoji count"), ("n_marker", "marker count")]
    p_values, summary_rows = [], []
    for col, label in pairs:
        b, a = edits[f"{col}_before"].values, edits[f"{col}_after"].values
        diff = a - b
        pt, lo, hi = dk.boot_ci(diff, stat=np.mean, n=3000, seed=stable_seed(col))
        try:
            wstat, wp = stats.wilcoxon(a, b)
        except ValueError:
            wp = np.nan
        p_values.append(wp)
        summary_rows.append(dict(feature=label, mean_before=float(np.mean(b)),
                                  mean_after=float(np.mean(a)), mean_diff=pt,
                                  ci_lo=lo, ci_hi=hi, wilcoxon_p=wp, n=len(edits)))
    summary = pd.DataFrame(summary_rows)
    rej, q = dk.bh_fdr(summary["wilcoxon_p"].values)
    summary["q_bh"] = q
    summary["reject_bh"] = rej
    summary.to_csv(OUT / "cache" / "title_edits_before_after_summary.csv", index=False)
    print(summary.to_string(index=False))

    # ================= FIGURE: dot-and-whisker, paired diff w/ CI ==========
    # Mixed units (chars, words, ratio, counts) aren't comparable on one axis,
    # so each feature gets its own small panel instead of one shared x-axis.
    f, axes = dk.grid_fig(1, 5, w=2.1, h=4.6)
    for ax, (_, row) in zip(axes.ravel(), summary.iterrows()):
        ax.errorbar([row["mean_diff"]], [0], xerr=[[row["mean_diff"] - row["ci_lo"]],
                                                     [row["ci_hi"] - row["mean_diff"]]],
                    fmt="o", color=dk.WARN if row["reject_bh"] else dk.NEUTRAL, capsize=3, markersize=6)
        ax.axvline(0, color=dk.INK3, linewidth=1, linestyle="--")
        ax.set_yticks([])
        ax.set_title(row["feature"], fontsize=8)
        ax.set_xlabel("after - before", fontsize=7)
    f.suptitle(f"Title edits: after-vs-before difference, 95% bootstrap CI (n={len(edits)} genuine "
               "edits, A/B-rotation-only videos excluded)", color=dk.INK, fontsize=9.5)
    f.tight_layout(rect=[0, 0.06, 1, 0.90])
    dk.save(f, "f1_title_edit_before_after", "Title edits: linguistic change, before vs after",
            tables=["video_titles", "video_variants"], script=SCRIPT, n=len(edits), date_range=DATE_RANGE,
            level="global",
            note=f"{ab_only} videos with multiple title rows were classified as A/B-rotation-only "
                 "(all title versions also seen in video_variants) and excluded -- Family B covers "
                 "those. Orange = BH-significant (q<0.05) within this family's test battery.")

    # ================= FIGURE: churn rate per channel (lollipop) ===========
    chan_titles = vt.merge(vids, on="video_id", how="left").merge(ch, on="channel_id", how="left")
    chan_n = chan_titles.groupby("handle")["video_id"].nunique()
    edit_by_chan = edits.groupby("handle").size()
    churn_rate = (edit_by_chan / chan_n).dropna().sort_values(ascending=False)
    churn_rate = churn_rate[chan_n.reindex(churn_rate.index) >= 30]
    f, ax = dk.fig(8.0, 9.5)
    y = np.arange(len(churn_rate))
    ax.hlines(y, 0, churn_rate.values, color=dk.GRID, linewidth=1)
    ax.scatter(churn_rate.values, y, color=dk.SERIES[3], s=22, zorder=3)
    ax.set_yticks(y)
    ax.set_yticklabels(churn_rate.index, fontsize=6.5)
    ax.set_xlabel("share of videos with a genuine (non-AB) title edit")
    ax.set_title("Title-edit rate per channel (lollipop)")
    dk.save(f, "f1_title_edit_rate_per_channel", "Title-edit rate per channel",
            tables=["video_titles", "video_variants", "videos"], script=SCRIPT,
            n=int(chan_n[chan_n >= 30].sum()), date_range=DATE_RANGE, level="channel",
            note="Gate n>=30 videos/channel with a title row. Denominator = videos with any "
                 "title_row; numerator = genuine (non-AB) edits only.")

    print("wrote 2 figures")


if __name__ == "__main__":
    main()
