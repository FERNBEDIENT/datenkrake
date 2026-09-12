"""Recon pass: table inventory, freshness/coverage report, channel group definitions.

Runs first; everything downstream reads its outputs. Writes:

  data-snapshot/table_inventory.csv    per table: rows, time range, null rates, cardinality
  data-snapshot/column_stats.csv       per column: null rate, distinct count, min/max
  data-snapshot/channel_groups.csv     the a-priori channel groupings (§5.1)
  data-snapshot/channel_features.csv   the standardised feature vector for §5.2 clustering
  data-snapshot/coverage_daily.csv     per channel per day: stats samples, videos polled
  data-snapshot/coverage_gaps.csv      detected collector outages (corpus-wide)

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/00_recon.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "data-snapshot"
OUT.mkdir(parents=True, exist_ok=True)

TABLES = [
    "channels", "videos", "video_stats", "channel_stats", "video_titles",
    "video_descriptions", "thumbnails", "video_variants", "transcripts",
    "analysis_video", "video_heatmap", "video_ad_segments", "video_storyboard",
    "video_music", "channel_posts", "analysis_channel", "comments",
    "analysis_llm_video", "analysis_llm_sponsor", "analysis_comments_video",
    "analysis_comments_channel", "analysis_network", "thumbnail_features",
    "comments_meta", "sponsor_quiz_config", "api_calls", "kiosk_players",
    "kiosk_scores", "kiosk_seen", "kiosk_balances",
    "channel_stats_purged_20260619",
]

# The column each table is "dated" by, for the freshness report.
DATE_COL = {
    "channels": "inserted_at", "videos": "first_seen_at", "video_stats": "observed_at",
    "channel_stats": "observed_at", "video_titles": "first_seen_at",
    "video_descriptions": "first_seen_at", "thumbnails": "first_seen_at",
    "video_variants": "first_seen_at", "transcripts": "fetched_at",
    "analysis_video": "generated_at", "video_heatmap": "captured_at",
    "video_ad_segments": "captured_at", "video_storyboard": "captured_at",
    "video_music": "captured_at", "channel_posts": "first_seen_at",
    "analysis_channel": "generated_at", "comments": "first_seen_at",
    "analysis_llm_video": "generated_at", "analysis_llm_sponsor": "generated_at",
    "analysis_comments_video": "generated_at", "analysis_comments_channel": "generated_at",
    "analysis_network": "generated_at", "thumbnail_features": "generated_at",
    "comments_meta": "last_fetched_at", "sponsor_quiz_config": "updated_at",
    "api_calls": "observed_at", "kiosk_players": "created_at",
    "kiosk_scores": "played_at", "kiosk_seen": "seen_at", "kiosk_balances": "updated_at",
    "channel_stats_purged_20260619": "observed_at",
}


def inventory():
    """Per-table and per-column inventory."""
    inv_rows, col_rows = [], []
    for t in TABLES:
        df = dk.load(t)
        dc = DATE_COL.get(t)
        lo = hi = ""
        if dc and dc in df.columns and len(df):
            lo = str(pd.to_datetime(df[dc], utc=True, errors="coerce").min())
            hi = str(pd.to_datetime(df[dc], utc=True, errors="coerce").max())
        inv_rows.append({
            "table": t, "rows": len(df), "cols": df.shape[1],
            "date_column": dc or "", "date_min": lo, "date_max": hi,
            "csv_gz_bytes": dk._csv_path(t).stat().st_size,
        })
        for c in df.columns:
            s = df[c]
            nn = int(s.notna().sum())
            r = {"table": t, "column": c, "dtype": str(s.dtype), "rows": len(s),
                 "non_null": nn,
                 "null_rate": (1 - nn / len(s)) if len(s) else np.nan,
                 "distinct": int(s.nunique(dropna=True)) if len(s) else 0,
                 "min": "", "max": ""}
            if len(s) and nn:
                if pd.api.types.is_numeric_dtype(s) or pd.api.types.is_datetime64_any_dtype(s):
                    r["min"], r["max"] = str(s.min()), str(s.max())
                elif str(s.dtype) in ("string", "object"):
                    ln = s.dropna().astype(str).str.len()
                    r["min"], r["max"] = f"len{ln.min()}", f"len{ln.max()}"
            col_rows.append(r)
        del df
    pd.DataFrame(inv_rows).to_csv(OUT / "table_inventory.csv", index=False)
    pd.DataFrame(col_rows).to_csv(OUT / "column_stats.csv", index=False)
    print(f"inventory: {len(inv_rows)} tables, {len(col_rows)} columns")
    return pd.DataFrame(inv_rows)


def coverage():
    """Collector coverage per channel per day, plus corpus-wide outage detection.

    api_calls is empty (the table exists in the schema but no code ever writes to
    it), so collector health has to be reconstructed from the observation
    timestamps themselves. The proxies used here:
      * video_stats samples per hour   -> the poller's actual throughput
      * distinct videos sampled per day per channel -> per-channel coverage
      * likes null-rate per hour       -> /next endpoint failures (poll-stats logs
                                          a null like count when /next throws)
    """
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    ch = dk.channel_map()[["id", "slug", "handle"]]

    vs["day"] = vs["observed_at"].dt.floor("D")
    vs["hour"] = vs["observed_at"].dt.floor("h")

    # Corpus-wide hourly sample count -> outage detection.
    hourly = (vs.groupby("hour")
                .agg(samples=("video_id", "size"),
                     videos=("video_id", "nunique"),
                     likes_null=("likes", lambda s: float(s.isna().mean())))
                .reset_index())
    full = pd.DataFrame({"hour": pd.date_range(hourly["hour"].min(),
                                              hourly["hour"].max(), freq="h", tz="UTC")})
    hourly = full.merge(hourly, on="hour", how="left")
    hourly[["samples", "videos"]] = hourly[["samples", "videos"]].fillna(0).astype(int)
    hourly.to_csv(OUT / "coverage_hourly.csv", index=False)

    # An outage hour: fewer than 20% of the median hourly sample count. The
    # threshold is deliberately loose -- it is a screen for "mark this as
    # possibly-our-fault", not a claim about the cause.
    med = hourly.loc[hourly["samples"] > 0, "samples"].median()
    hourly["outage"] = hourly["samples"] < 0.2 * med
    runs, cur = [], None
    for _, r in hourly.iterrows():
        if r["outage"]:
            cur = cur or {"start": r["hour"], "hours": 0, "samples": 0}
            cur["hours"] += 1
            cur["samples"] += int(r["samples"])
            cur["end"] = r["hour"]
        elif cur:
            runs.append(cur)
            cur = None
    if cur:
        runs.append(cur)
    gaps = pd.DataFrame(runs)
    if len(gaps):
        gaps["median_hourly_samples_baseline"] = med
        gaps = gaps[["start", "end", "hours", "samples", "median_hourly_samples_baseline"]]
    gaps.to_csv(OUT / "coverage_gaps.csv", index=False)

    # Per channel per day.
    vsd = vs.merge(vids, left_on="video_id", right_on="id", how="left")
    daily = (vsd.groupby(["channel_id", "day"])
                .agg(samples=("video_id", "size"), videos_sampled=("video_id", "nunique"))
                .reset_index()
                .merge(ch, left_on="channel_id", right_on="id", how="left")
                .drop(columns=["id"]))
    daily.to_csv(OUT / "coverage_daily.csv", index=False)
    print(f"coverage: {len(hourly)} hours, {int(hourly['outage'].sum())} flagged outage hours "
          f"in {len(gaps)} runs; baseline median {med:.0f} samples/h")
    return hourly, gaps


def channel_features():
    """Per-channel feature table -> a-priori groups + the clustering feature vector."""
    ch = dk.channel_map()
    vids = dk.load("videos")
    cs = dk.load("channel_stats")
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    cm = dk.load("comments_meta")
    ads = dk.load("video_ad_segments")
    desc = dk.load("video_descriptions", columns=["video_id", "description"])

    # Latest view/like per video, from the last sample we hold.
    last = (vs.sort_values("observed_at").groupby("video_id", as_index=False)
              .agg(views=("views", "last"), likes=("likes", "last"),
                   n_samples=("video_id", "size"),
                   first_obs=("observed_at", "min"), last_obs=("observed_at", "max")))
    v = vids.merge(last, left_on="id", right_on="video_id", how="left")

    # Sponsor load: share of a channel's videos with a SponsorBlock/transcript-derived
    # sponsor segment, among the videos that were actually checked (a row exists).
    ads = ads.copy()
    ads["n_seg"] = ads["segments"].apply(
        lambda s: 0 if not isinstance(s, str) else s.count('"category"') + s.count('"source"'))
    ads["has_sponsor"] = ads["segments"].astype(str).str.contains("sponsor", case=False)
    v = v.merge(ads[["video_id", "has_sponsor"]], on="video_id", how="left")

    # Disclosure markers in the description text (German + English conventions).
    desc = desc.copy()
    desc["disclosed"] = desc["description"].fillna("").str.contains(
        r"werbung|anzeige|bezahlte partnerschaft|sponsor|affiliate|provision|\*",
        case=False, regex=True)
    disc = desc.groupby("video_id", as_index=False)["disclosed"].max()
    v = v.merge(disc, on="video_id", how="left")

    latest_cs = (cs.sort_values("observed_at").groupby("channel_id", as_index=False)
                   .agg(subscribers=("subscribers", "last"),
                        total_views=("total_views", "last"),
                        video_count=("video_count", "last")))

    win_lo = vs["observed_at"].min()
    win_hi = vs["observed_at"].max()
    win_days = (win_hi - win_lo).total_seconds() / 86400.0

    rows = []
    for _, c in ch.iterrows():
        g = v[v["channel_id"] == c["id"]]
        if not len(g):
            continue
        pub = g["published_at"].dropna()
        # Uploads inside the observation window -> cadence we actually measured.
        in_win = pub[pub >= win_lo]
        dur = g["duration_s"].dropna()
        views = g["views"].dropna()
        likes_ok = g.dropna(subset=["views", "likes"])
        checked = g["has_sponsor"].notna().sum()
        rows.append({
            "channel_id": c["id"], "handle": c["handle"], "slug": c["slug"],
            "title": c["title"],
            "tracked_since": c["inserted_at"],
            "videos": len(g),
            "shorts": int(g["is_short"].fillna(False).sum()),
            "shorts_share": float(g["is_short"].fillna(False).mean()),
            "livestreams": int(g["was_livestream"].fillna(False).sum()),
            "livestream_share": float(g["was_livestream"].fillna(False).mean()),
            "uploads_in_window": int(len(in_win)),
            "uploads_per_week": float(len(in_win) / win_days * 7) if win_days else np.nan,
            "first_publish": pub.min() if len(pub) else pd.NaT,
            "last_publish": pub.max() if len(pub) else pd.NaT,
            "archive_span_days": float((pub.max() - pub.min()).days) if len(pub) > 1 else np.nan,
            "median_duration_s": float(dur.median()) if len(dur) else np.nan,
            "p90_duration_s": float(dur.quantile(0.9)) if len(dur) else np.nan,
            "median_views": float(views.median()) if len(views) else np.nan,
            "total_views_tracked": float(views.sum()) if len(views) else np.nan,
            "like_rate_median": float((likes_ok["likes"] / likes_ok["views"]).median())
                                if len(likes_ok) else np.nan,
            "comments_fetched": float(cm[cm["video_id"].isin(g["id"])]["total_fetched"].sum()),
            "comments_disabled_share": float(
                cm[cm["video_id"].isin(g["id"])]["comments_disabled"].mean())
                if len(cm[cm["video_id"].isin(g["id"])]) else np.nan,
            "ad_checked_videos": int(checked),
            "sponsor_share_of_checked": float(g["has_sponsor"].mean(skipna=True))
                                        if checked else np.nan,
            "disclosure_share": float(g["disclosed"].mean(skipna=True))
                                if g["disclosed"].notna().any() else np.nan,
            "stats_samples": float(g["n_samples"].sum()),
            "samples_per_video": float(g["n_samples"].mean()),
        })
    f = pd.DataFrame(rows).merge(latest_cs, on="channel_id", how="left")

    # ---- a-priori groups (§5.1). Each is a defensible partition, not a cluster. ----
    f["grp_size"] = pd.cut(
        f["subscribers"],
        [-1, 3_000, 10_000, 30_000, 100_000, np.inf],
        labels=["size_under3k", "size_3k_10k", "size_10k_30k", "size_30k_100k",
                "size_over100k"]).astype(str)
    f["grp_format"] = np.where(f["shorts_share"] >= 0.5, "format_shorts_heavy",
                        np.where(f["shorts_share"] >= 0.15, "format_mixed",
                                 "format_longform"))
    f["grp_cadence"] = pd.cut(
        f["uploads_per_week"], [-1, 0.5, 2, 6, np.inf],
        labels=["cadence_dormant", "cadence_weekly", "cadence_frequent",
                "cadence_firehose"]).astype(str)
    f["grp_livestream"] = np.where(f["livestream_share"] >= 0.25, "stream_heavy",
                            np.where(f["livestream_share"] >= 0.05, "stream_some",
                                     "stream_rare"))
    f["grp_sponsor"] = np.where(f["sponsor_share_of_checked"].isna(), "sponsor_unknown",
                         np.where(f["sponsor_share_of_checked"] >= 0.5, "sponsor_heavy",
                          np.where(f["sponsor_share_of_checked"] >= 0.15, "sponsor_some",
                                   "sponsor_light")))
    # Onboarding cohort: channels entered tracking in discrete waves, so any
    # "change over time" result has to be read against this confounder.
    f["grp_cohort"] = "cohort_" + f["tracked_since"].dt.strftime("%Y%m%d")

    f.to_csv(OUT / "channel_features.csv", index=False)

    long = []
    for col in ["grp_size", "grp_format", "grp_cadence", "grp_livestream",
                "grp_sponsor", "grp_cohort"]:
        for _, r in f.iterrows():
            long.append({"channel_id": r["channel_id"], "handle": r["handle"],
                         "slug": r["slug"], "dimension": col, "group": r[col]})
    pd.DataFrame(long).to_csv(OUT / "channel_groups.csv", index=False)
    print(f"channel features: {len(f)} channels; groups per dimension:")
    for col in ["grp_size", "grp_format", "grp_cadence", "grp_livestream",
                "grp_sponsor", "grp_cohort"]:
        print("  ", col, dict(f[col].value_counts()))
    return f


if __name__ == "__main__":
    inv = inventory()
    hourly, gaps = coverage()
    feats = channel_features()
    print("\nwrote:", *[p.name for p in sorted(OUT.glob("*.csv"))])
