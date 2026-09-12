"""Family E / task 5 -- sponsor/ad presence vs. disclosure, reported as an OPEN
QUESTION per AGENT_BRIEF, never a verdict, never naming a channel as
undisclosed-sponsored.

video_ad_segments (785 rows: 419 distinct segment blobs, categories 'sponsor'
840x / 'interaction' 88x / 'selfpromo' 85x across all segments, source is
either 'sponsorblock' or our own transcript keyword pass) is cross-tabbed
against a description-text disclosure regex (werbung|anzeige|bezahlte
partnerschaft|sponsor|affiliate|provision|*) on video_descriptions, computed
per video in channel_features.csv (00_recon.py).

Alternative explanations that must accompany any gap (do not omit):
  * SponsorBlock crowd-source false positives, or a transcript keyword hit on
    a word like "Sponsor" used in a non-advertising sense (retelling a
    competition, a conference, a game-show reference, etc).
  * Self-promo (own product, own Patreon/Discord) miscategorised as 'sponsor'.
  * Disclosure spoken in the video's audio or shown as a YouTube "paid
    promotion" banner overlay -- neither is captured by this pipeline; a
    description-text regex is a lower bound on disclosure, not the full story.
  * German law (as of this audit's knowledge) allows disclosure inside the
    video itself, not only the description; a spoken "das ist heute gesponsert
    von..." satisfies it and this script cannot see it.
  * The segment may sit outside German law's labelling triggers entirely
    (unpaid product loan review, self-promo of the creator's own product).

Writes:
  data/sponsor_disclosure_summary.csv   base rates
  data/sponsor_disclosure_crosstab.csv  video-level cross-tab (has_sponsor x disclosed), channel-anonymised aggregate only in the figure
  figures/e_sponsor_disclosure_mosaic.png

Usage: .venv-analysis/Scripts/python analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_sponsor_disclosure.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import dk  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "data"
OUT.mkdir(parents=True, exist_ok=True)

DISCLOSURE_RE = r"werbung|anzeige|bezahlte partnerschaft|sponsor|affiliate|provision|\*"


def main():
    ads = dk.load("video_ad_segments")
    desc = dk.load("video_descriptions", columns=["video_id", "description"])
    vids = dk.load("videos", columns=["id", "channel_id"])
    date_range = f"{ads['captured_at'].min().date()}..{ads['captured_at'].max().date()}"

    def categories(s):
        try:
            arr = json.loads(s)
        except Exception:
            return []
        return [seg.get("category") for seg in arr]

    ads = ads.copy()
    ads["categories"] = ads["segments"].apply(categories)
    ads["has_sponsor_segment"] = ads["categories"].apply(lambda c: "sponsor" in c)
    ads["has_any_segment"] = ads["categories"].apply(lambda c: len(c) > 0)
    ads["n_sponsor_segments"] = ads["categories"].apply(lambda c: c.count("sponsor"))

    desc = desc.copy()
    desc["disclosed"] = desc["description"].fillna("").str.contains(
        DISCLOSURE_RE, case=False, regex=True)
    disc = desc.groupby("video_id", as_index=False)["disclosed"].max()

    df = ads.merge(disc, on="video_id", how="left").merge(
        vids, left_on="video_id", right_on="id", how="left")
    df["disclosed"] = df["disclosed"].fillna(False)

    n_checked = len(df)
    n_with_desc = df["video_id"].isin(desc["video_id"]).sum()
    n_sponsor = int(df["has_sponsor_segment"].sum())
    n_disclosed = int(df["disclosed"].sum())
    n_both = int((df["has_sponsor_segment"] & df["disclosed"]).sum())
    n_sponsor_not_disclosed = int((df["has_sponsor_segment"] & ~df["disclosed"]).sum())
    n_disclosed_not_sponsor = int((~df["has_sponsor_segment"] & df["disclosed"]).sum())
    n_neither = int((~df["has_sponsor_segment"] & ~df["disclosed"]).sum())

    summary = pd.DataFrame([{
        "n_videos_ad_checked": n_checked,
        "n_videos_with_description_row": int(n_with_desc),
        "n_with_sponsor_segment": n_sponsor,
        "sponsor_segment_rate": n_sponsor / n_checked,
        "n_with_description_disclosure_marker": n_disclosed,
        "description_disclosure_rate": n_disclosed / n_checked,
        "n_sponsor_AND_disclosed": n_both,
        "n_sponsor_NOT_disclosed": n_sponsor_not_disclosed,
        "n_disclosed_NOT_sponsor_segment": n_disclosed_not_sponsor,
        "n_neither": n_neither,
        "of_sponsor_segment_share_also_disclosed": (n_both / n_sponsor) if n_sponsor else np.nan,
    }])
    summary.to_csv(OUT / "sponsor_disclosure_summary.csv", index=False)
    print(summary.T.to_string())

    df[["video_id", "channel_id", "has_sponsor_segment", "n_sponsor_segments",
        "has_any_segment", "disclosed"]].to_csv(OUT / "sponsor_disclosure_crosstab.csv", index=False)

    # ============================================================= mosaic =====
    # 2x2 mosaic: sponsor-segment x description-disclosure, area = video count.
    # No channel is identified in this figure -- corpus-level only, per brief.
    cells = [
        ("sponsor segment\n+ description marker", n_both, dk.GOOD),
        ("sponsor segment\nno description marker", n_sponsor_not_disclosed, dk.WARN),
        ("description marker\nno sponsor segment", n_disclosed_not_sponsor, dk.SERIES[0]),
        ("neither detected", n_neither, dk.NEUTRAL),
    ]
    f, ax = dk.fig(8.5, 6)
    total = sum(c[1] for c in cells)
    y0 = 0.0
    for label, count, color in cells:
        h = count / total
        ax.add_patch(plt_rect(0, y0, 1, h, color))
        ax.text(0.5, y0 + h / 2, f"{label}\nn={count} ({count/total:.1%})",
                ha="center", va="center", color=dk.INK, fontsize=8.5)
        y0 += h
    ax.set_xlim(0, 1); ax.set_ylim(0, 1)
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(False)
    ax.set_title(f"Sponsor-segment detection vs. description-text disclosure marker (n={n_checked} videos)")
    f.tight_layout(rect=[0, 0.09, 1, 1])
    f.text(0.02, 0.035,
           "Open question, not a verdict -- see findings.md for alternative explanations\n"
           "(SponsorBlock false positives, self-promo miscategorised as sponsor, disclosure\n"
           "spoken in audio or a YouTube paid-promotion banner not captured here).",
           fontsize=6.5, color=dk.INK3)
    dk.save(f, "e_sponsor_disclosure_mosaic",
            "Sponsor-segment (SponsorBlock + transcript) presence vs. description-text "
            "disclosure marker, corpus-level mosaic -- reported as an open question, not a verdict",
            tables=["video_ad_segments", "video_descriptions"],
            script="forensics/E-anomaly/scripts/60_sponsor_disclosure.py",
            n=n_checked, date_range=date_range, level="forensics",
            note="No channel identified in this figure. 'Disclosure marker' is a description-text "
                 "regex; it cannot see disclosure spoken in the video's audio or a YouTube paid-"
                 "promotion banner overlay, so this is a lower bound, not a complete disclosure check.")
    print("wrote e_sponsor_disclosure_mosaic.png")


def plt_rect(x, y, w, h, color):
    import matplotlib.patches as mpatches
    return mpatches.Rectangle((x, y), w, h, facecolor=color, edgecolor=dk.SURFACE, linewidth=1.5)


if __name__ == "__main__":
    main()
