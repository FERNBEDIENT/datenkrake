"""Family E / task 2a, 2c, 2d, 2e, 2f -- comment corpus profile.

Covers everything in the comment-forensics task except duplicate text
(60_comment_duplicates.py) and the cross-channel commenter network figures
(60_comment_network.py).

IMPORTANT LIMIT stated up front and repeated in the report: `published_time_text`
is a relative string ("vor 3 Tagen") resolved at fetch time, not an absolute
timestamp. `first_seen_at` is when OUR poller first captured the comment, not
when it was posted. A burst in first_seen_at is a burst in polling, not
necessarily in posting; a concentration in the same published_time_text bucket
is only informative when the bucket is narrow (day/week) relative to the
video's age, and even then only pins the comment to a bucket, not a moment.

Writes:
  data/burst_candidates.csv           videos with a narrow-bucket concentration + wide poll spread
  data/author_channel_spread.csv      per-author distinct-channel count + comment count
  data/single_lifetime_by_channel.csv per-channel share of single-lifetime-comment authors
  data/comment_quality_summary.csv    like-count / emoji / short-text / hearted / creator rates
  data/posting_hour_fingerprint.csv   first_seen_at hour-of-day counts (collector artefact)
  figures/e_channel_overlap_expected.png   observed vs coupon-collector-expected channel reach
  figures/e_posting_hour_fingerprint.png   first_seen_at hour histogram, labelled as collector artefact
  figures/e_single_lifetime_share.png      per-channel single-lifetime-account share

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_comment_profile.py
"""
from __future__ import annotations

import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

MIN_N_BURST = 15          # min narrow-bucket comments on a video to test concentration
MIN_POLL_SPREAD_DAYS = 3  # min spread of first_seen_at to rule out single-fetch artefact
CONCENTRATION_FLAG = 0.5  # max single-bucket share to flag as a burst candidate

# Narrow relative-time buckets: unit spans <= 1 week, so "many comments in the
# same bucket" is at least somewhat informative. Year/month buckets are too
# wide (365d / 30d) to say anything about clustering.
NARROW_UNITS = {"Sekunde", "Sekunden", "Minute", "Minuten", "Stunde", "Stunden",
                 "Tag", "Tage", "Tagen", "Woche", "Wochen"}

TIME_RE = re.compile(r"vor (\d+) (\w+)")

EMOJI_RANGES = [
    (0x1F300, 0x1FAFF), (0x2600, 0x27BF), (0x2190, 0x21FF), (0x2B00, 0x2BFF),
    (0x1F1E6, 0x1F1FF), (0xFE0F, 0xFE0F), (0x200D, 0x200D), (0x2000, 0x206F),
]


def is_emoji_char(c):
    if c.isspace():
        return True
    cp = ord(c)
    for lo, hi in EMOJI_RANGES:
        if lo <= cp <= hi:
            return True
    return unicodedata.category(c) in ("So",)


def is_emoji_only(text):
    t = text.strip()
    if not t:
        return False
    return all(is_emoji_char(c) for c in t)


def parse_bucket(s):
    m = TIME_RE.match(s or "")
    if not m:
        return None
    n, unit = m.groups()
    return unit.rstrip(",")  # unit strings already singular/plural distinct


def main():
    co = dk.load("comments", columns=["id", "video_id", "author_channel_id", "text",
                                       "like_count", "reply_count", "is_hearted",
                                       "author_is_creator", "author_is_verified",
                                       "published_time_text", "first_seen_at"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    ch = dk.channel_map()[["id", "handle"]]
    date_range = f"{co['first_seen_at'].min().date()}..{co['first_seen_at'].max().date()}"
    n_total = len(co)

    co = co.merge(vids, left_on="video_id", right_on="id", how="left", suffixes=("", "_v"))
    co = co.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))

    # =========================================================== 2a burst timing
    co["bucket_unit"] = co["published_time_text"].apply(parse_bucket)
    co["narrow"] = co["bucket_unit"].isin(NARROW_UNITS)
    narrow = co[co["narrow"]]
    rows = []
    for vid, g in narrow.groupby("video_id"):
        if len(g) < MIN_N_BURST:
            continue
        top = g["published_time_text"].value_counts()
        share = top.iloc[0] / len(g)
        spread_days = (g["first_seen_at"].max() - g["first_seen_at"].min()).days
        if share >= CONCENTRATION_FLAG and spread_days >= MIN_POLL_SPREAD_DAYS:
            rows.append({
                "video_id": vid, "handle": g["handle"].iloc[0],
                "n_narrow_bucket_comments": len(g),
                "top_bucket": top.index[0], "top_bucket_share": round(share, 3),
                "poll_spread_days": spread_days,
            })
    burst = pd.DataFrame(rows).sort_values("top_bucket_share", ascending=False)
    burst.to_csv(OUT / "burst_candidates.csv", index=False)
    print(f"burst candidates (narrow-bucket concentration >= {CONCENTRATION_FLAG}, "
          f"poll spread >= {MIN_POLL_SPREAD_DAYS}d, n>={MIN_N_BURST}): {len(burst)} videos")
    print(f"  (of {narrow['video_id'].nunique()} videos with >=1 narrow-bucket comment)")

    # ================================================== 2c cross-channel authors
    per_author = (co.groupby("author_channel_id")
                    .agg(n_comments=("id", "size"), n_channels=("channel_id", "nunique"))
                    .reset_index())
    per_author.to_csv(OUT / "author_channel_spread.csv", index=False)

    n_channels_total = co["channel_id"].nunique()
    chan_share = (co.groupby("channel_id").size() / len(co))

    # Coupon-collector expectation: an author leaving k comments distributed
    # across channels proportional to each channel's share of total comment
    # volume (the "engaged niche viewer picks videos roughly like everyone
    # else does" null) reaches E[distinct] = C - sum_c (1-p_c)^k channels.
    p = chan_share.to_numpy()
    ks = np.arange(1, per_author["n_comments"].max() + 1)
    expected_by_k = np.array([n_channels_total - np.sum((1 - p) ** k) for k in ks])
    exp_map = dict(zip(ks, expected_by_k))
    per_author["expected_channels_null"] = per_author["n_comments"].map(exp_map)
    per_author["excess_channels"] = per_author["n_channels"] - per_author["expected_channels_null"]

    tail = per_author[per_author["n_channels"] >= 20].sort_values("n_channels", ascending=False)
    tail.to_csv(OUT / "author_channel_spread_tail.csv", index=False)
    print(f"distinct commenting authors: {len(per_author)}")
    print(f"authors active on >=20 of {n_channels_total} channels: {len(tail)}")
    print(f"  median excess over coupon-collector null for that tail: "
          f"{tail['excess_channels'].median():.2f} channels" if len(tail) else "  (none)")

    # ================================================ 2d single-lifetime accounts
    single_lifetime_authors = set(per_author.loc[per_author["n_comments"] == 1, "author_channel_id"])
    co["author_is_single_lifetime"] = co["author_channel_id"].isin(single_lifetime_authors)
    by_channel = (co.groupby("handle")
                    .agg(n_comments=("id", "size"),
                         n_distinct_authors=("author_channel_id", "nunique"),
                         single_lifetime_comments=("author_is_single_lifetime", "sum"))
                    .reset_index())
    by_channel["single_lifetime_share_of_comments"] = (
        by_channel["single_lifetime_comments"] / by_channel["n_comments"])
    by_channel.sort_values("single_lifetime_share_of_comments", ascending=False, inplace=True)
    by_channel.to_csv(OUT / "single_lifetime_by_channel.csv", index=False)
    overall_share = len(single_lifetime_authors) / per_author["author_channel_id"].nunique()
    print(f"single-lifetime-comment accounts: {len(single_lifetime_authors)} / "
          f"{len(per_author)} authors ({overall_share:.1%})")

    # ===================================================== 2e quality / distribution
    text_nz = co["text"].fillna("")
    stripped = text_nz.str.strip()
    is_emoji = stripped.apply(is_emoji_only)
    very_short = stripped.str.len() <= 3
    summary = pd.DataFrame([{
        "n_comments": n_total,
        "like_count_zero_share": float((co["like_count"] == 0).mean()),
        "like_count_median": float(co["like_count"].median()),
        "like_count_p90": float(co["like_count"].quantile(0.9)),
        "like_count_p99": float(co["like_count"].quantile(0.99)),
        "like_count_max": int(co["like_count"].max()),
        "emoji_only_share": float(is_emoji.mean()),
        "very_short_le3_chars_share": float(very_short.mean()),
        "is_hearted_share": float(co["is_hearted"].mean()),
        "author_is_creator_share": float(co["author_is_creator"].mean()),
        "author_is_verified_share": float(co["author_is_verified"].mean()),
    }])
    summary.to_csv(OUT / "comment_quality_summary.csv", index=False)
    print(summary.T.to_string())

    # ============================================================ 2f posting hour
    # first_seen_at hour-of-day = OUR fetch schedule (poller runs on tiered
    # cadence: hot 5min / warm 1h / cool 6h / cold 24h), NOT when the comment
    # was posted. Reported as a collector artefact, not automation evidence.
    hour_counts = co["first_seen_at"].dt.hour.value_counts().sort_index()
    hour_counts.rename_axis("hour_utc").reset_index(name="n_comments_first_seen").to_csv(
        OUT / "posting_hour_fingerprint.csv", index=False)
    cv = hour_counts.std() / hour_counts.mean()
    print(f"first_seen_at hour-of-day coefficient of variation: {cv:.3f} "
          "(this measures OUR polling rhythm, not viewer posting behaviour)")

    # =============================================================== figures ====
    f, ax = dk.fig(8, 5)
    ax.plot(ks[ks <= 60], expected_by_k[ks <= 60], color=dk.NEUTRAL, linewidth=1.5,
            label="expected (coupon-collector null,\nvolume-weighted random channel choice)")
    obs = per_author[per_author["n_comments"] <= 60]
    med_obs = obs.groupby("n_comments")["n_channels"].median()
    ax.scatter(med_obs.index, med_obs.values, s=10, color=dk.SERIES[0], zorder=5,
               label="observed (median channels per author, by comment count)")
    ax.set_xlabel("comments left by author (corpus-wide)")
    ax.set_ylabel(f"distinct channels commented on (of {n_channels_total})")
    ax.set_title("Cross-channel commenter reach vs. a volume-weighted random-choice null")
    ax.legend(loc="upper left")
    f.tight_layout()
    dk.save(f, "e_channel_overlap_expected",
            "Observed vs. expected distinct-channel reach per commenting author "
            "(null: comments distributed across channels proportional to channel comment volume)",
            tables=["comments", "videos"], script="forensics/E-anomaly/scripts/60_comment_profile.py",
            n=len(per_author), date_range=date_range, level="forensics",
            note="Null model is a coupon-collector expectation, not a claim about how real "
                 "viewers browse; it is the innocent-explanation baseline for the brief's "
                 "'engaged niche viewer' hypothesis.")

    f, ax = dk.fig(9, 4.5)
    ax.bar(hour_counts.index, hour_counts.values, color=dk.SERIES[0], width=0.8)
    ax.set_xlabel("hour of day, UTC (first_seen_at -- OUR fetch time)")
    ax.set_ylabel("comment rows first seen")
    ax.set_title("Comment first_seen_at by hour-of-day -- collector fetch rhythm, not posting time")
    ax.set_xticks(range(0, 24, 2))
    f.tight_layout()
    dk.save(f, "e_posting_hour_fingerprint",
            "Comment first_seen_at hour-of-day histogram -- this is our poller's schedule, "
            "not when comments were actually posted (published_time_text has no exact time)",
            tables=["comments"], script="forensics/E-anomaly/scripts/60_comment_profile.py",
            n=n_total, date_range=date_range, level="forensics",
            note="Labelled explicitly: this is a collector artefact (tiered poll cadence), "
                 "not evidence about commenter behaviour or automation.")

    top15 = by_channel.head(15)
    f, ax = dk.fig(9, 5.5)
    order = top15.sort_values("single_lifetime_share_of_comments")
    ax.barh(order["handle"], order["single_lifetime_share_of_comments"], color=dk.SERIES[0])
    ax.set_xlabel("share of comments from single-lifetime-comment accounts")
    ax.set_title("Highest single-lifetime-account comment share, by channel (top 15)")
    f.tight_layout()
    dk.save(f, "e_single_lifetime_share",
            "Per-channel share of comments from accounts with exactly one comment in the "
            "entire tracked corpus (top 15 channels by that share)",
            tables=["comments"], script="forensics/E-anomaly/scripts/60_comment_profile.py",
            n=int(by_channel['n_comments'].sum()), date_range=date_range, level="forensics",
            note="A high share is the expected baseline for drive-by commenting on YouTube; "
                 "not itself anomalous. See findings.md for channels far outside the corpus band.")
    print("wrote e_channel_overlap_expected.png, e_posting_hour_fingerprint.png, e_single_lifetime_share.png")


if __name__ == "__main__":
    main()
