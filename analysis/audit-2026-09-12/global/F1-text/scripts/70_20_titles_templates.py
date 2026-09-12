"""Family F1 (text) -- recurring title skeletons ("templates") per channel.

Two complementary methods, both heuristic (no ground-truth template labels
exist to validate precision/recall against -- see dead_ends.md):

1. Skeleton dedup: normalise each title (lowercase, digits -> '#', punctuation
   collapsed) and group by (channel, skeleton). A skeleton seen on >=2 distinct
   videos of the same channel is a literal recurring template -- e.g. a
   numbered series ("Home Assistant ABC #4", "... #5") collapses to one
   skeleton. Reported per channel with the verbatim (non-normalised) example
   titles that matched it.

2. Structural category flags: independent of repetition, every title is
   tagged with the surface patterns named in the brief -- numeric-prefix list,
   "X vs Y", question form, bracket/pipe suffix, colon-subtitle, #shorts tag.
   A title can match several; for the composition chart each title is assigned
   its single highest-priority category so the treemap partitions the corpus
   exactly once.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path
from collections import Counter

import numpy as np
import pandas as pd
import squarify

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_20_titles_templates.py"

# ---- structural category regexes (checked in priority order) --------------
RE_QUESTION = re.compile(r"\?\s*$")
RE_VS = re.compile(r"\b(vs\.?|gegen)\b", re.I)
RE_NUM_LIST = re.compile(
    r"(^\s*\d+\s*[.:)-]|\btop\s*\d+\b|\b\d+\s+(gadgets?|dinge|tipps?|gr[uü]nde|tools?|"
    r"apps?|fehler|sachen|tricks?|produkte|features?)\b)", re.I)
RE_BRACKET_SUFFIX = re.compile(r"[(\[][^()\[\]]{2,40}[)\]]\s*$")
RE_COLON_SUB = re.compile(r"\S:\s+\S")
RE_PIPE_TAG = re.compile(r"\s\|\s")
RE_HASHTAG_SHORTS = re.compile(r"#shorts\b", re.I)
RE_EPISODE_NO = re.compile(r"#\d+\b|\bfolge\s*\d+\b|\bteil\s*\d+\b", re.I)

CATEGORY_ORDER = [
    ("question", RE_QUESTION),
    ("vs_pattern", RE_VS),
    ("numeric_list", RE_NUM_LIST),
    ("hashtag_shorts", RE_HASHTAG_SHORTS),
    ("episode_number", RE_EPISODE_NO),
    ("bracket_suffix", RE_BRACKET_SUFFIX),
    ("colon_subtitle", RE_COLON_SUB),
    ("pipe_tag", RE_PIPE_TAG),
]


def categorize(title):
    for name, rx in CATEGORY_ORDER:
        if rx.search(title):
            return name
    return "other"


def skeleton(title):
    s = title.lower()
    s = re.sub(r"\d+", "#", s)
    s = re.sub(r"[\u00a0]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[!?.,;]+$", "", s)
    return s


def main():
    vt = dk.load("video_titles")
    vt = vt[vt["is_canonical"] == True].drop_duplicates("video_id").copy()  # noqa: E712
    vids = dk.load("videos", columns=["id", "channel_id"]).rename(columns={"id": "video_id"})
    vt = vt.merge(vids, on="video_id", how="left")
    ch = dk.channel_map()[["id", "handle", "slug"]].rename(columns={"id": "channel_id"})
    vt = vt.merge(ch, on="channel_id", how="left")
    vt["skeleton"] = vt["title"].map(skeleton)
    vt["category"] = vt["title"].map(categorize)
    print(f"canonical titles n={len(vt)}")

    # ---- 1. recurring skeletons per channel --------------------------------
    rows = []
    for cid, g in vt.groupby("channel_id", sort=False):
        counts = g["skeleton"].value_counts()
        recurring = counts[counts >= 2]
        for skel, cnt in recurring.items():
            examples = g.loc[g["skeleton"] == skel, "title"].head(4).tolist()
            rows.append(dict(channel_id=cid, handle=g["handle"].iloc[0],
                              skeleton=skel, n_videos=int(cnt),
                              examples=" || ".join(examples)))
    templ_df = pd.DataFrame(rows).sort_values(["handle", "n_videos"], ascending=[True, False])
    templ_df.to_csv(OUT / "cache" / "title_recurring_skeletons.csv", index=False)
    n_channels_with_templates = templ_df["channel_id"].nunique()
    print(f"recurring skeletons found: {len(templ_df)} across {n_channels_with_templates} channels")

    top_per_channel = (templ_df.sort_values(["handle", "n_videos"], ascending=[True, False])
                        .groupby("handle").head(3))
    top_per_channel.to_csv(OUT / "cache" / "title_top_templates_per_channel.csv", index=False)

    # ---- 2. structural category composition --------------------------------
    cat_counts = vt["category"].value_counts()
    cat_counts.to_csv(OUT / "cache" / "title_category_counts.csv")
    print(cat_counts.to_string())

    # per-channel category share (for the marimekko)
    chan_cat = (vt.groupby(["handle", "category"]).size().unstack(fill_value=0))
    chan_totals = chan_cat.sum(axis=1)
    chan_cat = chan_cat.loc[chan_totals.sort_values(ascending=False).index]
    chan_cat.to_csv(OUT / "cache" / "title_category_by_channel.csv")

    # ================= FIGURE 1: treemap of global category composition ====
    f, ax = dk.fig(9.5, 6.0)
    order = cat_counts.sort_values(ascending=False)
    ramp = matplotlib_colors_for(order.index.tolist())
    squarify.plot(sizes=order.values, label=[f"{k}\n{v}" for k, v in order.items()],
                  color=ramp, ax=ax, pad=True,
                  text_kwargs={"fontsize": 8, "color": dk.SURFACE})
    ax.set_axis_off()
    ax.set_title(f"Title structural-category composition (n={len(vt)} canonical titles, "
                 "1 category/title, priority order)")
    dk.save(f, "f1_title_category_treemap", "Title structural-category composition, treemap",
            tables=["video_titles", "videos"], script=SCRIPT, n=len(vt), date_range=DATE_RANGE,
            level="global",
            note="Categories checked in fixed priority order (question > vs > numeric-list > "
                 "#shorts > episode-# > bracket-suffix > colon-subtitle > pipe-tag > other); "
                 "a title matching several patterns is counted once under the highest-priority match.")

    # ================= FIGURE 2: marimekko, per-channel category share ======
    # width = channel's share of titles, height = within-channel category share.
    top_n = 20
    sub = chan_cat.head(top_n)
    totals = sub.sum(axis=1)
    widths = totals / totals.sum()
    shares = sub.div(totals, axis=0)
    cats_present = [c for c, _ in CATEGORY_ORDER if c in shares.columns] + \
                   (["other"] if "other" in shares.columns else [])
    colors = matplotlib_colors_for(cats_present)

    f, ax = dk.fig(11.5, 6.5)
    x = 0.0
    xt, xtl = [], []
    for handle, w in widths.items():
        y = 0.0
        for cat, col in zip(cats_present, colors):
            h = shares.loc[handle, cat] if cat in shares.columns else 0.0
            if h > 0:
                ax.bar(x + w / 2, h, width=w * 0.96, bottom=y, color=col, edgecolor=dk.SURFACE,
                       linewidth=0.4)
            y += h
        xt.append(x + w / 2)
        xtl.append(handle)
        x += w
    ax.set_xlim(0, x)
    ax.set_ylim(0, 1)
    ax.set_xticks(xt)
    ax.set_xticklabels(xtl, rotation=90, fontsize=6.5)
    ax.set_ylabel("share of channel's canonical titles")
    ax.set_xlabel(f"channel (bar width = share of the top-{top_n} channels' pooled titles)")
    ax.set_title(f"Title category mix, top {top_n} channels by title count (marimekko)")
    from matplotlib.patches import Patch
    handles = [Patch(facecolor=c, label=cat) for cat, c in zip(cats_present, colors)]
    ax.legend(handles=handles, loc="upper center", bbox_to_anchor=(0.5, -0.28), ncol=4, fontsize=7)
    f.tight_layout()
    dk.save(f, "f1_title_category_marimekko", "Title category mix per channel (marimekko)",
            tables=["video_titles", "videos"], script=SCRIPT, n=int(totals.sum()),
            date_range=DATE_RANGE, level="channel",
            note=f"Top {top_n} channels by canonical-title count; bar width = channel's share "
                 "of those pooled titles, bar segments = within-channel category shares.")

    print("wrote 2 figures; template/category csvs in cache/")


def matplotlib_colors_for(keys):
    """Deterministic colour per category key: dk.SERIES cycled, 'other' -> NEUTRAL."""
    out = []
    i = 0
    for k in keys:
        if k == "other":
            out.append(dk.NEUTRAL)
        else:
            out.append(dk.SERIES[i % len(dk.SERIES)])
            i += 1
    return out


if __name__ == "__main__":
    main()
