"""D-causal 50_features.py: the video-level feature table the rest of family D
(and anyone else who wants it) runs correlations against.

Grain: one row per video (n=22,410). Every feature is documented in
../README.md under "Feature table columns" -- keep the two in sync.

Writes: ../video_features.parquet

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/global/D-causal/scripts/50_features.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AUDIT_SCRIPTS = Path(__file__).resolve().parents[3] / "scripts"
sys.path.insert(0, str(AUDIT_SCRIPTS))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1]  # .../global/D-causal
SNAPSHOT_TS = pd.Timestamp(dk.EXPORT_TS)

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF"
    "\U00002190-\U000021FF\U00002B00-\U00002BFF\U0001F900-\U0001F9FF]"
)


def title_features(title: str) -> dict:
    if not isinstance(title, str) or not title:
        return dict(title_len_chars=np.nan, title_len_words=np.nan,
                     title_caps_ratio=np.nan, title_has_emoji=np.nan,
                     title_has_question=np.nan, title_has_exclaim=np.nan,
                     title_has_number=np.nan)
    letters = [c for c in title if c.isalpha()]
    caps = sum(1 for c in letters if c.isupper())
    return dict(
        title_len_chars=len(title),
        title_len_words=len(title.split()),
        title_caps_ratio=(caps / len(letters)) if letters else np.nan,
        title_has_emoji=bool(EMOJI_RE.search(title)),
        title_has_question=("?" in title),
        title_has_exclaim=("!" in title),
        title_has_number=bool(re.search(r"\d", title)),
    )


def transcript_stats(seg_json: str) -> tuple[float, float, float]:
    """(words, span_seconds, speaking_rate_wpm) from a transcripts.segments jsonb string."""
    try:
        segs = json.loads(seg_json)
    except Exception:
        return (np.nan, np.nan, np.nan)
    if not isinstance(segs, list) or not segs:
        return (np.nan, np.nan, np.nan)
    words = 0
    starts, ends = [], []
    for seg in segs:
        if not isinstance(seg, dict):
            continue
        words += len(str(seg.get("text", "")).split())
        st = seg.get("start")
        du = seg.get("duration")
        if isinstance(st, (int, float)):
            starts.append(st)
            if isinstance(du, (int, float)):
                ends.append(st + du)
    if not starts:
        return (float(words), np.nan, np.nan)
    span = (max(ends) if ends else max(starts)) - min(starts)
    rate = (words / (span / 60.0)) if span and span > 0 else np.nan
    return (float(words), float(span), rate)


def has_sponsor_segment(seg_json: str):
    try:
        segs = json.loads(seg_json)
    except Exception:
        return np.nan
    if not isinstance(segs, list):
        return np.nan
    return any(str(x.get("category", "")).lower() == "sponsor" for x in segs if isinstance(x, dict))


def build():
    ch = dk.channel_map()[["id", "slug", "handle"]].rename(columns={"id": "channel_id"})
    cfeat = pd.read_csv(OUT.parent.parent / "data-snapshot" / "channel_features.csv")
    cfeat = cfeat[["channel_id", "subscribers", "grp_size", "grp_format", "grp_cadence",
                   "grp_livestream", "grp_sponsor", "grp_cohort"]].rename(
        columns={"subscribers": "channel_subscribers"})

    vids = dk.load("videos")

    # ---- latest views/likes + sampling density + recent (48h) velocity ----
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    # dk.load previously mis-parsed timestamps whose fractional seconds Postgres COPY
    # had trimmed to a bare integer second (e.g. "...11+00" vs "...11.83+00"), coercing
    # them to NaT -- fixed 2026-09-12 in dk.py (format="ISO8601"). observed_at is now
    # fully populated; this dropna is a no-op safety net, kept in case of future gaps.
    vs = vs.dropna(subset=["observed_at"])
    vs = vs.sort_values(["video_id", "observed_at"])
    latest = vs.groupby("video_id", as_index=False).agg(
        views=("views", "last"), likes=("likes", "last"),
        n_stats_samples=("video_id", "size"),
        first_obs=("observed_at", "min"), last_obs=("observed_at", "max"))

    vs_views = vs.dropna(subset=["views"])[["video_id", "observed_at", "views"]]
    target = latest[["video_id", "last_obs"]].copy()
    target["target_time"] = target["last_obs"] - pd.Timedelta(hours=48)
    target = target.sort_values("target_time")
    donor = vs_views.rename(columns={"observed_at": "target_time", "views": "views_48h_ago"})
    donor = donor.sort_values("target_time")
    asof = pd.merge_asof(target, donor, on="target_time", by="video_id",
                          direction="backward", tolerance=pd.Timedelta(hours=96))
    latest = latest.merge(asof[["video_id", "views_48h_ago"]], on="video_id", how="left")
    delta = latest["views"] - latest["views_48h_ago"]
    latest["view_velocity_recent_per_day"] = np.where(delta >= 0, delta / 2.0, np.nan)

    v = vids.merge(latest, left_on="id", right_on="video_id", how="left", suffixes=("", "_vs"))
    v["age_days_at_snapshot"] = (SNAPSHOT_TS - v["published_at"]).dt.total_seconds() / 86400.0
    age_floor = v["age_days_at_snapshot"].clip(lower=1 / 24.0)
    v["view_velocity_lifetime_per_day"] = v["views"] / age_floor
    v["publish_hour_utc"] = v["published_at"].dt.hour
    v["publish_weekday"] = v["published_at"].dt.dayofweek  # 0=Mon

    # ---- titles: canonical (or most-recent) title + edit count ----
    vt = dk.load("video_titles")
    n_titles = vt.groupby("video_id").size().rename("n_titles")
    canon = (vt[vt["is_canonical"].fillna(False)]
             .sort_values("last_seen_at").groupby("video_id").last()["title"])
    fallback = vt.sort_values("last_seen_at").groupby("video_id").last()["title"]
    title_map = canon.combine_first(fallback).rename("canonical_title")
    v = v.merge(title_map, left_on="id", right_index=True, how="left")
    v = v.merge(n_titles, left_on="id", right_index=True, how="left")
    v["n_titles"] = v["n_titles"].fillna(0).astype(int)
    v["title_was_edited"] = v["n_titles"] > 1
    tfeat = pd.DataFrame([title_features(t) for t in v["canonical_title"]], index=v.index)
    v = pd.concat([v, tfeat], axis=1)

    # ---- thumbnail_features (one row per video, jsonb `data`) ----
    tf = dk.load("thumbnail_features")
    records = tf["data"].apply(json.loads)
    tf_feat = pd.json_normalize(records)
    tf_feat.insert(0, "video_id", tf["video_id"].to_numpy())
    keep = {"brightness": "thumb_brightness", "contrast": "thumb_contrast",
            "saturation": "thumb_saturation", "colorfulness": "thumb_colorfulness",
            "busyness": "thumb_busyness", "warmRatio": "thumb_warm_ratio",
            "faces": "thumb_faces", "biggestFaceFrac": "thumb_biggest_face_frac",
            "textCoverage": "thumb_text_coverage"}
    for src, dst in keep.items():
        if src not in tf_feat.columns:
            tf_feat[src] = np.nan
    tf_feat = tf_feat[["video_id"] + list(keep.keys())].rename(columns=keep)
    v = v.merge(tf_feat, left_on="id", right_on="video_id", how="left", suffixes=("", "_tf"))

    # ---- comments: OUR fetch coverage, not YouTube's public counter ----
    com = dk.load("comments", columns=["video_id"])
    ccount = com.groupby("video_id").size().rename("comment_count_fetched")
    v = v.merge(ccount, left_on="id", right_index=True, how="left")
    v["comment_count_fetched"] = v["comment_count_fetched"].fillna(0).astype(int)
    cm = dk.load("comments_meta")
    v = v.merge(cm[["video_id", "comments_disabled"]], left_on="id", right_on="video_id",
                how="left", suffixes=("", "_cm"))

    # ---- sponsor presence (video_ad_segments; only "checked" videos have a row) ----
    ads = dk.load("video_ad_segments")
    ads["sponsor_present"] = ads["segments"].apply(has_sponsor_segment)
    v = v.merge(ads[["video_id", "sponsor_present"]], left_on="id", right_on="video_id",
                how="left", suffixes=("", "_ads"))
    v["sponsor_checked"] = v["id"].isin(ads["video_id"])

    # ---- transcripts: length + speaking rate ----
    tr = dk.load("transcripts")
    tr = tr[~tr["no_transcript"].fillna(False)]
    stats = tr["segments"].apply(transcript_stats)
    tr = tr.assign(
        transcript_words=[s[0] for s in stats],
        transcript_span_s=[s[1] for s in stats],
        transcript_speaking_rate_wpm=[s[2] for s in stats],
    )
    v = v.merge(
        tr[["video_id", "transcript_words", "transcript_span_s",
            "transcript_speaking_rate_wpm", "is_generated"]]
        .rename(columns={"is_generated": "transcript_is_auto_generated"}),
        left_on="id", right_on="video_id", how="left", suffixes=("", "_tr"))
    v["transcript_available"] = v["transcript_words"].notna()

    # ---- channel-level joins ----
    v = v.merge(ch, on="channel_id", how="left")
    v = v.merge(cfeat, on="channel_id", how="left")

    # ---- final column set ----
    out_cols = [
        "id", "channel_id", "slug", "handle",
        "views", "likes", "n_stats_samples", "first_obs", "last_obs",
        "view_velocity_lifetime_per_day", "view_velocity_recent_per_day",
        "age_days_at_snapshot", "published_at", "duration_s", "is_short",
        "was_livestream", "tier", "publish_hour_utc", "publish_weekday",
        "n_titles", "title_was_edited", "canonical_title",
        "title_len_chars", "title_len_words", "title_caps_ratio",
        "title_has_emoji", "title_has_question", "title_has_exclaim", "title_has_number",
        "thumb_brightness", "thumb_contrast", "thumb_saturation", "thumb_colorfulness",
        "thumb_busyness", "thumb_warm_ratio", "thumb_faces", "thumb_biggest_face_frac",
        "thumb_text_coverage",
        "comment_count_fetched", "comments_disabled",
        "sponsor_checked", "sponsor_present",
        "transcript_available", "transcript_words", "transcript_span_s",
        "transcript_speaking_rate_wpm", "transcript_is_auto_generated",
        "channel_subscribers", "grp_size", "grp_format", "grp_cadence",
        "grp_livestream", "grp_sponsor", "grp_cohort",
    ]
    final = v[out_cols].copy()
    final = final.rename(columns={"id": "video_id"})

    final.to_parquet(OUT / "video_features.parquet", index=False)
    print(f"video_features: {len(final)} rows, {final.shape[1]} columns "
          f"-> {OUT / 'video_features.parquet'}")
    print(final.dtypes)
    return final


if __name__ == "__main__":
    build()
