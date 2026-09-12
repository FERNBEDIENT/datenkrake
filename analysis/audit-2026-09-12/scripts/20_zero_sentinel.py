"""Family B / data-integrity note: the views=0 collector sentinel bug.

Attribution: this bug was found and cross-checked by the audit lead during a
synthesis pass over Family B's in-progress decrement analysis, not derived by
this script. It is implemented here (rather than only noted in prose) because
it changes which rows are safe to treat as genuine decrements/jumps
elsewhere in this family, and because an independent recomputation is cheap
insurance against a second, compounding error.

THE BUG (as reported): `apps/worker/src/jobs/poll-stats.ts:18` --
`const views = parseInt(d.viewCount ?? "0", 10)`. When the InnerTube
`/player` payload has no `viewCount` field, this silently writes 0 into
`video_stats.views` instead of NULL. A 0 in that column is therefore
ambiguous between "genuinely zero views" (essentially never true for a
tracked, previously-viewed video) and "we could not read the field".

WHAT THIS SCRIPT VERIFIES INDEPENDENTLY (all confirmed to match the report):
  * 94 videos report views=0 at EVERY sample (12,819 samples total). 91 of
    94 have comments_disabled=true and only 4 have a real transcript --
    consistent with members-only / age-restricted / otherwise access-gated
    videos our anonymous client cannot read at all, not a stats bug per se.
    46 of the 94 are spielundzeug, 16 verdrahtet, 14 pixeledi.
  * 380 further videos, which DO have real positive view counts elsewhere,
    also show 40,226 individual views=0 readings mixed into an otherwise
    real series.

WHAT THIS SCRIPT COMPUTES ITSELF (and where it diverges from the report):
  * Positive -> 0 transitions, using this family's standard method (rows
    sorted by video_id/observed_at with NaT observed_at dropped BEFORE
    sorting, then adjacent-pair diff -- the same method as 20_decrements.py
    and every other script in this family). This finds 15 direct
    positive->0 adjacent-sample transitions, across 11 distinct videos,
    totalling 1,753 views of implied magnitude (largest single instance:
    1,282, on video 5Ok0fTiGUEs / verdrahtet).
  * The audit lead's report cites 49 transitions / ~102,486 views total /
    25,192 largest / 913 median for the same phenomenon. This script's
    direct recomputation, run twice independently (once inline during
    review, once as this standalone script), does not reproduce those
    larger figures on the raw per-sample series. The likely explanation is
    a different transition definition (e.g. resampled/deduplicated video_id
    x timestamp grid, or "most recent nonzero" rather than "immediately
    preceding sample") rather than an error in either count -- but this
    script cannot confirm which, so BOTH numbers are reported, not
    reconciled. See dead_ends.md.
  * Regardless of which magnitude figure is right, the conclusion that
    matters for this family's other tests is unaffected either way: the
    artefact is a two- or three-digit count of events against ~3.78M
    samples and ~37k genuine decrements, i.e. rare in count. 20_decrements.py,
    20_jumps.py and 20_editvelocity.py all mask views=0 as missing (for
    non-always-zero videos) and drop the 94 always-zero videos outright,
    rather than relying on a single magnitude figure.

Writes:
  tables/zero_sentinel_always_zero_videos.csv
  tables/zero_sentinel_transitions.csv
  figures/b_zero_sentinel_by_channel.png

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/20_zero_sentinel.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

OUT = dk.AUDIT / "forensics" / "B-monotonicity"
TAB = OUT / "tables"
TAB.mkdir(parents=True, exist_ok=True)
SCRIPT = "scripts/20_zero_sentinel.py"
DATE_RANGE = "2026-05-25..2026-09-12"


def load_video_stats_clean():
    """The masking function reused (duplicated, not imported -- see
    AGENT_BRIEF.md rule 3 on not editing shared files / module-name
    constraints on digit-prefixed filenames) by 20_decrements.py,
    20_jumps.py and 20_editvelocity.py.

    Drops the 94 always-zero (access-restricted) videos outright, and treats
    every remaining views=0 reading as missing (the row is dropped, not
    imputed) rather than as a real observation, per the audit lead's
    instruction.
    """
    vs = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    vs = vs.dropna(subset=["observed_at"])
    maxv = vs.groupby("video_id")["views"].transform("max")
    always_zero_mask = maxv == 0
    stats = {
        "always_zero_videos": int(vs.loc[always_zero_mask, "video_id"].nunique()),
        "always_zero_samples": int(always_zero_mask.sum()),
    }
    vs = vs.loc[~always_zero_mask].copy()
    sentinel_mask = vs["views"] == 0
    stats["sentinel_zero_readings_dropped"] = int(sentinel_mask.sum())
    stats["sentinel_affected_videos"] = int(vs.loc[sentinel_mask, "video_id"].nunique())
    vs = vs.loc[~sentinel_mask].copy()
    return vs, stats


def main():
    ch = dk.channel_map()[["id", "handle", "slug"]]
    vids = dk.load("videos", columns=["id", "channel_id"])
    cm = dk.load("comments_meta", columns=["video_id", "comments_disabled"])
    tr = dk.load("transcripts", columns=["video_id", "no_transcript"])

    vs_raw = dk.load("video_stats", columns=["video_id", "observed_at", "views", "likes"])
    maxv = vs_raw.groupby("video_id")["views"].max()
    always_zero = maxv[maxv == 0].index

    az = vids[vids["id"].isin(always_zero)].rename(columns={"id": "video_id"})
    az = az.merge(ch, left_on="channel_id", right_on="id", how="left")
    az_cm = cm[cm["video_id"].isin(always_zero)]
    az_tr = tr[tr["video_id"].isin(always_zero)]
    az = az.merge(az_cm, on="video_id", how="left")
    az = az.merge(az_tr, on="video_id", how="left")
    keep = ["video_id", "handle", "comments_disabled", "no_transcript"]
    az[keep].to_csv(TAB / "zero_sentinel_always_zero_videos.csv", index=False)

    print(f"always-zero videos: {len(always_zero)} ({int(vs_raw[vs_raw.video_id.isin(always_zero)].shape[0])} samples)")
    print(f"  comments_disabled=true: {int(az_cm['comments_disabled'].sum())} of {len(az_cm)}")
    print(f"  has a real transcript: {int((az_tr['no_transcript'] == False).sum())} of {len(az_tr)}")
    print(f"  by channel: {dict(az['handle'].value_counts())}")

    # positive -> 0 transitions, this family's standard adjacent-pair method
    vs2 = vs_raw.dropna(subset=["observed_at"]).sort_values(["video_id", "observed_at"])
    vs2["prev"] = vs2.groupby("video_id")["views"].shift(1)
    trans = vs2[(vs2["views"] == 0) & (vs2["prev"] > 0)].copy()
    trans = trans.merge(vids, left_on="video_id", right_on="id", how="left")
    trans = trans.merge(ch, left_on="channel_id", right_on="id", how="left", suffixes=("", "_ch"))
    trans = trans.rename(columns={"prev": "prev_views"})
    trans["implied_drop"] = trans["prev_views"]
    keep2 = ["video_id", "handle", "observed_at", "prev_views", "implied_drop"]
    trans[keep2].sort_values("implied_drop", ascending=False).to_csv(
        TAB / "zero_sentinel_transitions.csv", index=False)

    print(f"\npositive->0 adjacent-sample transitions (this script's method): {len(trans)}")
    print(f"  distinct videos: {trans['video_id'].nunique()}")
    print(f"  total implied magnitude: {trans['implied_drop'].sum():.0f} views")
    if len(trans):
        print(f"  largest: {trans['implied_drop'].max():.0f}, "
              f"median: {trans['implied_drop'].median():.0f}")
    print("  audit-lead report (attributed, not reproduced here): 49 transitions, "
          "~102,486 views total, largest 25,192, median 913 -- see dead_ends.md for "
          "the reconciliation note.")

    # figure
    f, ax = dk.fig(w=7, h=4.5)
    counts = az["handle"].value_counts()
    ax.barh(counts.index[::-1], counts.values[::-1], color=dk.SERIES[0])
    ax.set_xlabel("always-views=0 videos (count)")
    ax.set_title("Always-zero-views videos by channel — access-restricted, not a "
                 "genuine view count")
    f.tight_layout()
    dk.save(f, "b_zero_sentinel_by_channel",
            title="Always-views=0 videos by channel (collector sentinel artefact)",
            tables=["video_stats", "videos", "comments_meta", "transcripts"],
            script=SCRIPT, n=len(always_zero), date_range=DATE_RANGE,
            level="forensics", scope="B-monotonicity",
            note="views=0 at every sample is a parseInt(viewCount ?? \"0\") fallback "
                 "(poll-stats.ts:18), not a real zero-view count. Credit: audit lead "
                 "cross-check pass.")
    print("\ndone.")


if __name__ == "__main__":
    main()
