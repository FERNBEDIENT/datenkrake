"""Family E / task 1 -- engagement-ratio outliers.

likes/views, comments/views (comments = OUR fetch coverage via comments_meta,
NOT YouTube's counter -- video_stats.comments is 100% NULL by design),
replies/comments (comments table reply_level). Robust z computed WITHIN channel
and WITHIN size bracket (grp_size), never globally, per AGENT_BRIEF.

Writes:
  forensics/E-anomaly/data/engagement_ratios.csv       one row per video, all ratios + both z's
  forensics/E-anomaly/data/engagement_outliers.csv      flagged rows, |z_channel| or |z_bracket| >= Z_FLAG
  figures/e_engagement_raincloud_likes.png
  figures/e_engagement_raincloud_comments.png

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_engagement_outliers.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

MIN_VIEWS = 100          # below this, ratios are dominated by small-N noise. Also
                         # covers the "?? '0'" collector bug (poll-stats.ts:18
                         # writes views=0 when /player has no viewCount, instead
                         # of NULL -- credited to the cross-check pass, see
                         # forensics/zero-views-bug/): 94 videos are permanently
                         # stuck at views=0 with a nonzero like count, which
                         # would otherwise divide by zero / produce an
                         # impossible >1 ratio. MIN_VIEWS=100 excludes all of
                         # them along with genuine small-N noise.
MIN_N_CHANNEL = 30       # PLAN §1 gate: per-channel stat needs n>=30 videos
Z_FLAG = 5.0             # robust-z threshold to call something an "outlier"
RNG_SEED = 0


def main():
    vids = dk.load("videos", columns=["id", "channel_id", "published_at", "is_short",
                                       "was_livestream"])
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    cm = dk.load("comments_meta", columns=["video_id", "total_fetched", "comments_disabled"])
    co = dk.load("comments", columns=["video_id", "reply_level"])
    feat = pd.read_csv(dk.AUDIT / "data-snapshot" / "channel_features.csv")
    ch = dk.channel_map()[["id", "handle", "slug"]]

    date_range = f"{vs['observed_at'].min().date()}..{vs['observed_at'].max().date()}"

    # Last known cumulative views/likes per video (monotonic counters -> last
    # observed value is fine, no gap-masking needed for a point-in-time count).
    last = (vs.sort_values("observed_at")
              .groupby("video_id", as_index=False)
              .agg(views=("views", "last"), likes=("likes", "last"),
                   n_stat_samples=("video_id", "size")))

    top = co[co["reply_level"] == 0].groupby("video_id").size().rename("comments_top")
    rep = co[co["reply_level"] == 1].groupby("video_id").size().rename("comments_replies")

    df = (vids.merge(last, left_on="id", right_on="video_id", how="left")
              .merge(cm[["video_id", "total_fetched", "comments_disabled"]],
                     on="video_id", how="left")
              .merge(top, on="video_id", how="left")
              .merge(rep, on="video_id", how="left")
              .merge(feat[["channel_id", "grp_size"]], on="channel_id", how="left")
              .merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch")))
    df["comments_top"] = df["comments_top"].fillna(0)
    df["comments_replies"] = df["comments_replies"].fillna(0)
    df["total_fetched"] = df["total_fetched"].fillna(0)

    n_before = len(df)
    df = df[df["views"] >= MIN_VIEWS].copy()
    n_after = len(df)

    df["ratio_likes_views"] = df["likes"] / df["views"]
    df["ratio_comments_views"] = df["total_fetched"] / df["views"]
    # replies/comments only defined where we actually fetched top-level comments
    # replies/comments is noise-dominated below a handful of top-level comments
    # (e.g. 1 comment + 3 replies = ratio 3.0); gate it separately from the
    # views>=100 filter that protects the other two ratios.
    MIN_COMMENTS_TOP = 10
    df["ratio_replies_comments"] = np.where(
        df["comments_top"] >= MIN_COMMENTS_TOP, df["comments_replies"] / df["comments_top"], np.nan)

    ratio_cols = ["ratio_likes_views", "ratio_comments_views", "ratio_replies_comments"]

    # ---- robust z within channel, gated at n>=30 ----
    ch_counts = df.groupby("channel_id")["id"].transform("size")
    for col in ratio_cols:
        z = np.full(len(df), np.nan)
        for cid, idx in df.groupby("channel_id").groups.items():
            pos = df.index.get_indexer(idx)
            if len(idx) < MIN_N_CHANNEL:
                continue
            z[pos] = dk.robust_z(df.loc[idx, col].to_numpy())
        df[col + "_z_channel"] = z
    df["channel_n"] = ch_counts

    # ---- robust z within size bracket ----
    for col in ratio_cols:
        z = np.full(len(df), np.nan)
        for grp, idx in df.groupby("grp_size").groups.items():
            pos = df.index.get_indexer(idx)
            z[pos] = dk.robust_z(df.loc[idx, col].to_numpy())
        df[col + "_z_bracket"] = z

    # BH-FDR over the channel-level z-score battery (the one screen in this
    # family shaped like a classical per-observation test). p from a two-sided
    # normal tail on the robust z is an approximation -- engagement ratios are
    # heavy-tailed, not Gaussian, so these p-values understate true tail mass;
    # treated as a ranking/count device, not a calibrated significance claim.
    from scipy import stats
    n_tests = 0
    for col in ratio_cols:
        zcol = col + "_z_channel"
        p = 2 * stats.norm.sf(df[zcol].abs())
        rej, q = dk.bh_fdr(p)
        df[col + "_p_channel"] = p
        df[col + "_q_channel"] = q
        n_tests += int(df[zcol].notna().sum())
    print(f"BH-FDR test battery (channel-level z, 3 ratios): {n_tests} tests")
    for col in ratio_cols:
        sig = (df[col + "_q_channel"] <= 0.05).sum()
        print(f"  {col}: {sig} significant at q<=0.05 (of {df[col+'_z_channel'].notna().sum()} tested)")

    keep = ["id", "handle", "channel_id", "grp_size", "channel_n", "views", "likes",
            "total_fetched", "comments_top", "comments_replies", "comments_disabled"] + \
        ratio_cols + [c + "_z_channel" for c in ratio_cols] + [c + "_z_bracket" for c in ratio_cols] + \
        [c + "_q_channel" for c in ratio_cols]
    df[keep].to_csv(OUT / "engagement_ratios.csv", index=False)

    flag_mask = pd.Series(False, index=df.index)
    for col in ratio_cols:
        flag_mask |= df[col + "_z_channel"].abs() >= Z_FLAG
        flag_mask |= df[col + "_z_bracket"].abs() >= Z_FLAG
    outliers = df.loc[flag_mask, keep].copy()
    outliers.to_csv(OUT / "engagement_outliers.csv", index=False)

    print(f"engagement_ratios: {n_before} videos -> {n_after} with views>={MIN_VIEWS}")
    print(f"flagged outliers (|z|>={Z_FLAG}, channel or bracket): {len(outliers)}")
    print(f"channels with n>={MIN_N_CHANNEL} (channel-level z computed): "
          f"{(df.groupby('channel_id').size() >= MIN_N_CHANNEL).sum()} / {df['channel_id'].nunique()}")

    # ------------------------------------------------------------ figures ----
    # top-15 channels by tracked-video count with views>=MIN_VIEWS, for a
    # readable raincloud panel. Full 47-channel table lives in the CSV above --
    # PLAN forbids colour-coding 47 channels, and 47 x-positions with labels is
    # unreadable regardless of colour, so this is a top-k readability cut, not
    # a colour cut.
    top_channels = (df.groupby("handle").size().sort_values(ascending=False).head(15).index.tolist())

    def raincloud(col, name, title, pct_fmt=True):
        sub = df[df["handle"].isin(top_channels) & df[col].notna() & np.isfinite(df[col])]
        order = (sub.groupby("handle")[col].median().sort_values(ascending=False).index.tolist())
        rng = np.random.default_rng(RNG_SEED)
        f, ax = dk.fig(10, 7)
        for i, h in enumerate(order):
            vals = sub.loc[sub["handle"] == h, col].to_numpy()
            vals = vals[np.isfinite(vals)]
            if len(vals) < 5:
                continue
            # "cloud": half-violin via a vertical KDE-free histogram silhouette
            q = np.percentile(vals, [1, 99])
            clipped = np.clip(vals, q[0], q[1])
            hist, edges = np.histogram(clipped, bins=24)
            hist = hist / max(hist.max(), 1) * 0.38
            centers = (edges[:-1] + edges[1:]) / 2
            ax.fill_betweenx(centers, i + 0.02, i + 0.02 + hist, color=dk.SERIES[0],
                              alpha=0.55, linewidth=0)
            # "rain": beeswarm-ish jittered points to the left
            jitter = rng.uniform(-0.32, -0.05, size=len(vals))
            ax.scatter(i + jitter, vals, s=3, color=dk.NEUTRAL, alpha=0.25, linewidths=0)
            # box summary
            med = np.median(vals)
            ax.plot([i - 0.02, i - 0.02], [np.percentile(vals, 25), np.percentile(vals, 75)],
                    color=dk.INK, linewidth=2)
            ax.scatter([i - 0.02], [med], color=dk.INK, s=14, zorder=5)
        ax.set_xticks(range(len(order)))
        ax.set_xticklabels(order, rotation=60, ha="right", fontsize=7)
        ax.set_ylabel(name)
        if pct_fmt:
            ax.set_ylim(0, np.nanpercentile(sub[col], 99.5))
        ax.set_title(title)
        f.tight_layout()
        return f

    f1 = raincloud("ratio_likes_views", "likes / views", "Engagement ratio: likes per view, by channel (top 15 by video count)")
    dk.save(f1, "e_engagement_raincloud_likes", "Likes-per-view distribution by channel (raincloud: half-violin + jittered points + median/IQR)",
            tables=["video_stats", "videos"], script="forensics/E-anomaly/scripts/60_engagement_outliers.py",
            n=len(df[df['handle'].isin(top_channels)]), date_range=date_range, level="forensics",
            scope="top-15 channels by video count",
            note=f"views>={MIN_VIEWS} filter applied to suppress small-N ratio noise. "
                 "y-axis clipped at 99th pct per channel for readability; outlier table is exact.")

    f2 = raincloud("ratio_comments_views", "fetched comments / views",
                    "Comment-fetch coverage per view, by channel (top 15 by video count)")
    dk.save(f2, "e_engagement_raincloud_comments",
            "Comments-per-view ratio by channel -- numerator is OUR comments_meta.total_fetched "
            "(fetch coverage), not YouTube's comment counter",
            tables=["comments_meta", "video_stats", "videos"],
            script="forensics/E-anomaly/scripts/60_engagement_outliers.py",
            n=len(df[df['handle'].isin(top_channels)]), date_range=date_range, level="forensics",
            scope="top-15 channels by video count",
            note=f"views>={MIN_VIEWS} filter applied. Numerator is our fetch coverage, not a YouTube-reported count.")

    print("wrote e_engagement_raincloud_likes.png, e_engagement_raincloud_comments.png")


if __name__ == "__main__":
    main()
