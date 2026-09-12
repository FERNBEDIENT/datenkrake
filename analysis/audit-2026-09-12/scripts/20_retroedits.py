"""Family B / item 4: retro-edit history from video_titles / video_descriptions /
thumbnails.

These are append-on-change history tables: a new row appears only when the
observed value differs from the previous one, and `first_seen_at` is when
that value FIRST appeared (not necessarily when the creator made the edit --
polling cadence lags it by up to one tier interval).

`video_variants` records YouTube *rotating* A/B title/thumbnail bundles
(project convention) -- that is a platform Ausspielung mechanism, not the
creator editing the video. This script explicitly separates:
  * a "clean edit": the new canonical title / thumbnail was never a member
    of any video_variants bundle for that video.
  * a "rotation-linked change": the new value WAS a bundle member at some
    point -- ambiguous, could be the platform simply making a rotated
    variant the new default.

Writes:
  tables/title_edits.csv, tables/description_edits.csv, tables/thumbnail_edits.csv
  tables/retroedit_summary_by_channel.csv
  figures/b_edit_lag_ecdf.png
  figures/b_thumbnail_hamming_lagstep.png
  figures/b_edits_per_video_hist.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_retroedits.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "forensics" / "B-monotonicity"
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)
SCRIPT = "scripts/20_retroedits.py"
DATE_RANGE = "2026-05-25..2026-09-12"


def hamming64(hexcol):
    """bytea exported as '\\x' + 16 hex chars (64 bits) -> int array."""
    return hexcol.str.slice(2).apply(lambda h: int(h, 16) if isinstance(h, str) and h else np.nan)


def popcount(a):
    return np.array([bin(int(x)).count("1") if pd.notna(x) else np.nan for x in a])


def title_edits(vids, vv, ch):
    vt = dk.load("video_titles")
    vt = vt.sort_values(["video_id", "first_seen_at"])
    canon = vt[vt["is_canonical"].fillna(False)].copy()
    # collapse accidental consecutive-identical-text rows (is_canonical flips
    # off/on around the same text should not double count as an edit)
    canon["prev_title"] = canon.groupby("video_id")["title"].shift(1)
    canon["is_change"] = canon["prev_title"].notna() & (canon["title"] != canon["prev_title"])
    changes = canon[canon["is_change"]].copy()

    variant_title_ids = set(vv["title_id"].dropna().astype("int64"))
    changes["rotation_linked"] = changes["id"].isin(variant_title_ids)

    changes = changes.merge(vids[["id", "channel_id", "published_at"]],
                             left_on="video_id", right_on="id", how="left",
                             suffixes=("", "_v"))
    changes["lag_h_since_publish"] = (
        (changes["first_seen_at"] - changes["published_at"]).dt.total_seconds() / 3600.0)
    changes = changes.merge(ch, left_on="channel_id", right_on="id", how="left",
                             suffixes=("", "_ch"))
    keep = ["video_id", "channel_id", "handle", "title", "prev_title", "first_seen_at",
            "published_at", "lag_h_since_publish", "rotation_linked"]
    changes[keep].to_csv(TAB / "title_edits.csv", index=False)

    n_edited_videos = changes["video_id"].nunique()
    n_clean = int((~changes["rotation_linked"]).sum())
    n_rot = int(changes["rotation_linked"].sum())
    print(f"TITLES: {len(changes)} canonical-title-change events on {n_edited_videos} "
          f"videos (of {vt['video_id'].nunique()} videos with any title row)")
    print(f"  clean edits (not a known video_variants bundle member): {n_clean} "
          f"({n_clean/len(changes):.1%})")
    print(f"  rotation-linked (new canonical title was once an A/B bundle member): "
          f"{n_rot} ({n_rot/len(changes):.1%})")
    clean = changes[~changes["rotation_linked"]]
    print(f"  clean-edit lag since publish: median {clean['lag_h_since_publish'].median():.1f} h, "
          f"p90 {clean['lag_h_since_publish'].quantile(.9):.1f} h")
    per_video = changes.groupby("video_id").size()
    print(f"  distinct canonical titles per edited video: median {per_video.median():.0f}, "
          f"max {per_video.max()}")
    return changes


def description_edits(vids, ch):
    vd = dk.load("video_descriptions")
    vd = vd.sort_values(["video_id", "first_seen_at"])
    vd["n_seen"] = vd.groupby("video_id")["video_id"].transform("size")
    edits = vd[vd["n_seen"] > 1].copy()
    edits["is_first"] = ~edits.duplicated("video_id", keep="first")
    edits = edits[~edits["is_first"]]  # every row after the first = an edit event

    edits = edits.merge(vids[["id", "channel_id", "published_at"]],
                         left_on="video_id", right_on="id", how="left", suffixes=("", "_v"))
    edits["lag_h_since_publish"] = (
        (edits["first_seen_at"] - edits["published_at"]).dt.total_seconds() / 3600.0)
    edits = edits.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    keep = ["video_id", "channel_id", "handle", "first_seen_at", "published_at",
            "lag_h_since_publish"]
    edits[keep].to_csv(TAB / "description_edits.csv", index=False)

    n_edited_videos = edits["video_id"].nunique()
    print(f"\nDESCRIPTIONS: {len(edits)} edit events on {n_edited_videos} videos "
          f"(of {vd['video_id'].nunique()} videos with a description row)")
    print(f"  lag since publish: median {edits['lag_h_since_publish'].median():.1f} h, "
          f"p90 {edits['lag_h_since_publish'].quantile(.9):.1f} h")
    per_video = vd.groupby("video_id").size()
    print(f"  distinct descriptions per video (all videos): median {per_video.median():.0f}, "
          f"max {per_video.max()}")
    return edits


def thumbnail_edits(vids, vv, ch):
    th = dk.load("thumbnails")
    th = th.sort_values(["video_id", "first_seen_at"])
    th["phash_int"] = hamming64(th["phash"])
    th["prev_phash_int"] = th.groupby("video_id")["phash_int"].shift(1)
    th["prev_t"] = th.groupby("video_id")["first_seen_at"].shift(1)
    swaps = th.dropna(subset=["prev_phash_int"]).copy()
    swaps["xor"] = swaps["phash_int"].astype("int64") ^ swaps["prev_phash_int"].astype("int64")
    swaps["hamming"] = popcount(swaps["xor"].values)
    swaps["lag_h_since_prev"] = (
        (swaps["first_seen_at"] - swaps["prev_t"]).dt.total_seconds() / 3600.0)

    variant_thumb_ids = set(vv["thumbnail_id"].dropna().astype("int64"))
    swaps["rotation_linked"] = swaps["id"].isin(variant_thumb_ids)

    swaps = swaps.merge(vids[["id", "channel_id", "published_at"]],
                         left_on="video_id", right_on="id", how="left", suffixes=("", "_v"))
    swaps["lag_h_since_publish"] = (
        (swaps["first_seen_at"] - swaps["published_at"]).dt.total_seconds() / 3600.0)
    swaps = swaps.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    keep = ["video_id", "channel_id", "handle", "first_seen_at", "prev_t",
            "lag_h_since_prev", "lag_h_since_publish", "hamming", "rotation_linked",
            "published_at"]
    swaps[keep].to_csv(TAB / "thumbnail_edits.csv", index=False)

    near_dup = swaps["hamming"] <= 4   # <=4/64 bits flipped: re-encode / near-identical
    real_redesign = swaps["hamming"] > 12  # >12/64 (~19%): a visually different image
    n_edited_videos = swaps["video_id"].nunique()
    print(f"\nTHUMBNAILS: {len(swaps)} swap events on {n_edited_videos} videos "
          f"(of {th['video_id'].nunique()} videos with a thumbnail row)")
    print(f"  rotation-linked (new thumbnail was an A/B bundle member): "
          f"{int(swaps['rotation_linked'].sum())} ({swaps['rotation_linked'].mean():.1%})")
    print(f"  near-duplicate re-encode (Hamming<=4/64 bits): {int(near_dup.sum())} "
          f"({near_dup.mean():.1%})")
    print(f"  real redesign (Hamming>12/64 bits): {int(real_redesign.sum())} "
          f"({real_redesign.mean():.1%})")
    print(f"  Hamming distance distribution: "
          f"{swaps['hamming'].describe(percentiles=[.25,.5,.75,.9]).to_dict()}")
    return swaps


def fig_edit_lag_ecdf(title_ch, desc_ed, thumb_sw):
    f, ax = dk.fig(w=8, h=5.5)
    series = [
        ("title (clean edits)", title_ch.loc[~title_ch["rotation_linked"],
                                              "lag_h_since_publish"], dk.SERIES[0]),
        ("description", desc_ed["lag_h_since_publish"], dk.SERIES[1]),
        ("thumbnail (clean, Hamming>12)", thumb_sw.loc[
            (~thumb_sw["rotation_linked"]) & (thumb_sw["hamming"] > 12),
            "lag_h_since_publish"], dk.SERIES[2]),
    ]
    for label, s, color in series:
        s = s.dropna()
        s = s[s >= 0]
        if len(s) < 5:
            continue
        xs = np.sort(s.values)
        ys = np.arange(1, len(xs) + 1) / len(xs)
        ax.step(xs, ys, where="post", color=color, linewidth=1.6, label=f"{label} (n={len(xs)})")
    ax.set_xscale("log")
    ax.set_xlabel("hours since publish (log)")
    ax.set_ylabel("cumulative share of edit events (ECDF)")
    ax.set_title("Edit lag: publish -> first-seen edited value")
    ax.legend(loc="lower right", fontsize=7)
    ax.axvline(24, color=dk.GRID, linewidth=0.7, linestyle=":")
    ax.text(24, 0.02, " 24h", fontsize=6, color=dk.INK3)
    f.tight_layout()
    dk.save(f, "b_edit_lag_ecdf", svg=True,
            title="ECDF of edit lag since publish, by field",
            tables=["video_titles", "video_descriptions", "thumbnails", "videos"],
            script=SCRIPT, n=f"{len(title_ch)}+{len(desc_ed)}+{len(thumb_sw)} events",
            date_range=DATE_RANGE, level="forensics", scope="B-monotonicity",
            note="Title/thumbnail series restricted to non-rotation-linked (clean) "
                 "edits; rotation-linked changes are a platform Ausspielung effect, "
                 "not a creator edit, and are excluded here.")


def fig_thumbnail_lagstep(thumb_sw):
    clean = thumb_sw[~thumb_sw["rotation_linked"]].dropna(subset=["lag_h_since_prev"])
    clean = clean[clean["lag_h_since_prev"] > 0]
    f, ax = dk.fig(w=8, h=5.5)
    ax.scatter(clean["lag_h_since_prev"], clean["hamming"], s=12, alpha=0.4,
               color=dk.SERIES[0], linewidths=0)
    ax.axhline(4, color=dk.GOOD, linewidth=0.8, linestyle="--", label="Hamming=4 (re-encode cutoff)")
    ax.axhline(12, color=dk.WARN, linewidth=0.8, linestyle="--", label="Hamming=12 (redesign cutoff)")
    ax.set_xscale("log")
    ax.set_xlabel("time since the previous thumbnail reading (hours, log)")
    ax.set_ylabel("Hamming distance between successive phash (bits of 64)")
    ax.set_title("Thumbnail swaps: lag vs visual-change magnitude (clean, non-rotation swaps)")
    ax.legend(loc="upper right", fontsize=7)
    f.tight_layout()
    dk.save(f, "b_thumbnail_hamming_lagstep", svg=True,
            title="Lag vs Hamming-distance step size at thumbnail swaps",
            tables=["thumbnails", "video_variants"], script=SCRIPT, n=len(clean),
            date_range=DATE_RANGE, level="forensics", scope="B-monotonicity",
            note="phash is a 64-bit perceptual hash; a small Hamming distance after a "
                 "swap is a re-encode/near-duplicate, a large one a real redesign.")


def fig_edits_per_video(title_changes, desc_edits):
    per_v_title = title_changes.groupby("video_id").size()
    per_v_desc = desc_edits.groupby("video_id").size() + 1  # +1: the edited-from baseline
    f, axes = dk.grid_fig(1, 2, w=4.2, h=4.2)
    for ax, s, label, color in [
        (axes[0], per_v_title, "distinct canonical titles / video (edited videos only)", dk.SERIES[0]),
        (axes[1], per_v_desc, "distinct descriptions / video (edited videos only)", dk.SERIES[1]),
    ]:
        vals = s.values
        bins = np.arange(1.5, min(vals.max(), 12) + 1.5, 1)
        ax.hist(np.clip(vals, 0, 12), bins=bins, color=color, edgecolor=dk.PANEL)
        ax.set_xlabel(label, fontsize=8)
        ax.set_ylabel("videos")
    f.suptitle("How many times is a title / description rewritten, among videos that "
                "are ever edited", color=dk.INK, fontsize=9.5, x=0.02, ha="left")
    f.tight_layout(rect=(0, 0, 1, 0.94))
    dk.save(f, "b_edits_per_video_hist", svg=True,
            title="Distinct title / description count per edited video",
            tables=["video_titles", "video_descriptions"], script=SCRIPT,
            n=f"{per_v_title.shape[0]}+{per_v_desc.shape[0]} videos", date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity")


def by_channel_summary(title_changes, desc_edits, thumb_sw, ch):
    t = title_changes.loc[~title_changes["rotation_linked"]].groupby("handle").size().rename("title_edits")
    d = desc_edits.groupby("handle").size().rename("description_edits")
    h = thumb_sw.loc[~thumb_sw["rotation_linked"]].groupby("handle").size().rename("thumbnail_edits")
    out = pd.concat([t, d, h], axis=1).fillna(0).astype(int).reset_index()
    out = out.sort_values("title_edits", ascending=False)
    out.to_csv(TAB / "retroedit_summary_by_channel.csv", index=False)
    return out


def main():
    ch = dk.channel_map()[["id", "handle", "slug"]]
    vids = dk.load("videos", columns=["id", "channel_id", "published_at"])
    vv = dk.load("video_variants", columns=["video_id", "title_id", "thumbnail_id"])

    title_changes = title_edits(vids, vv, ch)
    desc_ed = description_edits(vids, ch)
    thumb_sw = thumbnail_edits(vids, vv, ch)

    fig_edit_lag_ecdf(title_changes, desc_ed, thumb_sw)
    fig_thumbnail_lagstep(thumb_sw)
    fig_edits_per_video(title_changes, desc_ed)
    by_channel_summary(title_changes, desc_ed, thumb_sw, ch)

    print("\ndone.")


if __name__ == "__main__":
    main()
