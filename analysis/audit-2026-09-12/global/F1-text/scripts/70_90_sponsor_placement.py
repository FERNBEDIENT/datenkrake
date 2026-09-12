"""Family F1 (text) -- sponsor-read placement from the timed transcript.

Sponsor-indicative phrases are searched in each video's full timed transcript
(segments joined into one string per video, so phrases split across two short
caption chunks -- e.g. "unterstuetzt" | "von" -- are still found; segment
boundaries are tracked so a match still maps back to a start time). The
earliest match per video is taken as "the sponsor read" (later repeats --
"link in der Beschreibung" at the outro -- would otherwise smear the
distribution). Position is normalised to the transcript's timed span
(0 = first captioned word, 1 = last).

Cross-check against `video_ad_segments`: **important caveat, not glossed
over** -- that table's sponsor-category rows carry a `source` field, and
568 of 840 sponsor rows have `source="transcript"` (i.e. they were *already*
derived by scanning the transcript for phrases, by the collector's own
pipeline). Comparing our phrase hits against those is circular and would
inflate the apparent agreement rate. Only the `source="sponsorblock"` rows
(272, from the crowd-sourced SponsorBlock database, independent of any
transcript scan) are used for the actual validation; the transcript-sourced
subset is reported separately, labelled as non-independent.
"""
from __future__ import annotations

import json
import re
import sys
from bisect import bisect_right
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1]
CACHE = OUT / "cache"
DATE_RANGE = "2026-05-25..2026-09-12"
SCRIPT = "global/F1-text/scripts/70_90_sponsor_placement.py"
MIN_N_FIT = 10  # sponsor mentions are rare; a looser gate than the general MIN_N_FIT=30

SPONSOR_PHRASES = [
    "werbung", "gesponsert", "sponsor", "unterstützt von", "unterstuetzt von",
    "dieses video wird unterstützt", "rabattcode", "gutscheincode", "affiliate",
    "promo code", "discount code", "danke an", "vielen dank an",
]
PHRASE_RE = re.compile("|".join(re.escape(p) for p in SPONSOR_PHRASES), re.I)


def find_first_hit(video_id, group):
    texts = group["text"].tolist()
    starts = group["start_s"].tolist()
    offsets, pos = [], 0
    joined_parts = []
    for t in texts:
        offsets.append(pos)
        joined_parts.append(t)
        pos += len(t) + 1
    joined = " ".join(joined_parts)
    m = PHRASE_RE.search(joined)
    if not m:
        return None
    seg_i = bisect_right(offsets, m.start()) - 1
    seg_i = max(0, min(seg_i, len(starts) - 1))
    return dict(video_id=video_id, phrase=m.group(0).lower(), hit_start_s=starts[seg_i])


def main():
    segs = pd.read_parquet(CACHE / "transcript_segments.parquet")
    docs = pd.read_parquet(CACHE / "transcript_docs.parquet")
    ch = dk.channel_map()[["id", "handle"]].rename(columns={"id": "channel_id"})
    docs = docs.merge(ch, on="channel_id", how="left")

    hits = []
    for vid, g in segs.groupby("video_id", sort=False):
        h = find_first_hit(vid, g)
        if h is not None:
            hits.append(h)
    hit_df = pd.DataFrame(hits)
    print(f"videos with >=1 sponsor-phrase hit: {len(hit_df)} of {segs['video_id'].nunique()} "
          "with a transcript")

    hit_df = hit_df.merge(docs[["video_id", "handle", "transcript_span_s", "published_at"]],
                           on="video_id", how="left")
    hit_df = hit_df[hit_df["transcript_span_s"] > 0].copy()
    hit_df["pos_norm"] = (hit_df["hit_start_s"] / hit_df["transcript_span_s"]).clip(0, 1)
    hit_df.to_csv(CACHE / "sponsor_phrase_hits.csv", index=False)
    print(f"phrase frequency: {hit_df['phrase'].value_counts().to_dict()}")

    # ---- cross-check against video_ad_segments -----------------------------
    ads = dk.load("video_ad_segments")
    rows = []
    for r in ads.itertuples(index=False):
        try:
            arr = json.loads(r.segments)
        except (TypeError, json.JSONDecodeError):
            arr = []
        for s in arr:
            if s.get("category") == "sponsor":
                rows.append(dict(video_id=r.video_id, duration_ms=r.duration_ms,
                                  start_ms=s.get("startMs"), source=s.get("source")))
    ad_df = pd.DataFrame(rows)
    ad_df["pos_norm"] = ad_df["start_ms"] / ad_df["duration_ms"]
    print(f"video_ad_segments sponsor rows: {len(ad_df)}  by source: "
          f"{ad_df['source'].value_counts().to_dict()}")

    def agreement(sub_ad, label, tol=0.10):
        joint = hit_df.merge(sub_ad[["video_id", "pos_norm"]], on="video_id",
                              suffixes=("_transcript", "_ad"))
        if len(joint) == 0:
            print(f"{label}: no joint videos")
            return joint, np.nan
        diff = (joint["pos_norm_transcript"] - joint["pos_norm_ad"]).abs()
        agree = (diff <= tol).mean()
        print(f"{label}: joint n={len(joint)}, agreement(|diff|<={tol})={agree:.2%}, "
              f"median|diff|={diff.median():.3f}")
        return joint, agree

    joint_sb, agree_sb = agreement(ad_df[ad_df["source"] == "sponsorblock"],
                                    "INDEPENDENT check (source=sponsorblock)")
    joint_tr, agree_tr = agreement(ad_df[ad_df["source"] == "transcript"],
                                    "NON-independent check (source=transcript, circular)")
    joint_sb.to_csv(CACHE / "sponsor_crosscheck_sponsorblock.csv", index=False)

    # ================= FIGURE 1: position distribution per channel ==========
    chan_n = hit_df.groupby("handle").size()
    ok = chan_n[chan_n >= MIN_N_FIT].index
    order = hit_df[hit_df["handle"].isin(ok)].groupby("handle")["pos_norm"].median().sort_values().index
    f, ax = dk.fig(8.5, max(4.0, 0.32 * len(order) + 1.5))
    data = [hit_df.loc[hit_df["handle"] == h, "pos_norm"].values for h in order]
    bp = ax.boxplot(data, orientation="horizontal", positions=np.arange(len(order)), widths=0.6,
                     patch_artist=True, showfliers=True, flierprops=dict(markersize=2, alpha=0.5))
    for box in bp["boxes"]:
        box.set(facecolor=dk.SERIES[0], alpha=0.55, edgecolor=dk.INK2)
    for med in bp["medians"]:
        med.set(color=dk.WARN, linewidth=1.5)
    ax.set_yticks(np.arange(len(order)))
    ax.set_yticklabels([f"{h} (n={chan_n[h]})" for h in order], fontsize=6.5)
    ax.set_xlabel("normalised position of the sponsor-phrase mention (0=start, 1=end of transcript span)")
    ax.set_title(f"Sponsor-read position within the video, per channel (n>={MIN_N_FIT} hits)")
    dk.save(f, "f1_sponsor_position_per_channel", "Sponsor-read position within the video, per channel",
            tables=["transcripts"], script=SCRIPT, n=int(chan_n[ok].sum()), date_range=DATE_RANGE,
            level="channel", note=f"Gate n>={MIN_N_FIT} phrase hits/channel (loosened from the usual "
                                   "30 -- sponsor mentions are rare). Earliest phrase hit per video only.")

    # ================= FIGURE 2: global histogram + ad_segments overlay =====
    f, ax = dk.fig(8.0, 4.8)
    ax.hist(hit_df["pos_norm"], bins=40, color=dk.SERIES[0], alpha=0.8, label=(
        f"transcript phrase hits (n={len(hit_df)})"), density=True)
    ax.hist(ad_df.loc[ad_df["source"] == "sponsorblock", "pos_norm"].dropna(), bins=40,
            color=dk.SERIES[3], alpha=0.6, label=(
                f"video_ad_segments, source=sponsorblock (n={(ad_df['source']=='sponsorblock').sum()})"),
            density=True)
    ax.set_xlabel("normalised position in video (0=start, 1=end)")
    ax.set_ylabel("density")
    ax.set_title("Sponsor-read position: transcript-phrase method vs independent SponsorBlock data")
    ax.legend(fontsize=7.5)
    dk.save(f, "f1_sponsor_position_vs_sponsorblock", "Sponsor position: transcript method vs SponsorBlock",
            tables=["transcripts", "video_ad_segments"], script=SCRIPT,
            n=f"{len(hit_df)} transcript hits + {(ad_df['source']=='sponsorblock').sum()} sponsorblock rows",
            date_range=DATE_RANGE, level="global",
            note=f"Independent-source agreement (|pos diff|<=0.10, joint n={len(joint_sb)}): "
                 f"{agree_sb:.0%}. The video_ad_segments source=transcript subset (n={len(joint_tr)} "
                 f"joint, agreement {agree_tr:.0%}) is NOT an independent check -- those rows were "
                 "themselves produced by scanning the transcript, so high agreement there is expected "
                 "by construction, not validation.")

    print("wrote 2 figures")


if __name__ == "__main__":
    main()
