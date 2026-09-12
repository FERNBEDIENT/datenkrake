"""Batch 1 of 4: per-channel reports for 12 channels.

spielundzeug simon42 it-ion SteuerdeinLeben technikinside marctestet CTechMedia
tristanssmartesheim TheT_Flow smarterathome tech_sweety richardpolzer

Writes analysis/audit-2026-09-12/channels/<slug>/README.md for each, using the shared
`channel_pack` from ch_common.py (NOT edited here) for the eight mandatory figures and
the core numbers, plus this script's own additions:
  * a title length/caps/emoji/marker profile vs the 47-channel corpus (§5)
  * which flagged coverage gaps overlap the channel's tracked window (§6)
  * one extra figure (livestream vs. non-livestream median views) for the three
    channels the audit brief flagged as livestream-heavy: it-ion, technikinside,
    smarterathome
  * hand-written §7 anomaly narrative, grounded in the actual outlier tables and the
    recon numbers gathered while writing this script (see BATCH1_NOTES.md)

Re-run: .venv-analysis/Scripts/python.exe analysis/audit-2026-09-12/scripts/ch_batch1.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from ch_common import load_corpus, channel_pack, BLACKOUT, WINDOW  # noqa: E402

SCRIPT = "scripts/ch_batch1.py"
SLUGS = ["spielundzeug", "simon42", "it-ion", "SteuerdeinLeben", "technikinside",
         "marctestet", "CTechMedia", "tristanssmartesheim", "TheT_Flow",
         "smarterathome", "tech_sweety", "richardpolzer"]

OUT = dk.AUDIT / "channels"

GROUP_LABELS = {
    "grp_size": "size", "grp_format": "format", "grp_cadence": "cadence",
    "grp_livestream": "livestream intensity", "grp_sponsor": "sponsor disclosure",
    "grp_cohort": "onboarding cohort",
}

# ----------------------------------------------------------------- title profile

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF"
    "\U00002B00-\U00002BFF✀-➿️]"
)
CAPS_RE = re.compile(r"\b[A-ZÄÖÜ]{3,}\b")
EXCLAIM_RE = re.compile(r"!")
QUESTION_RE = re.compile(r"\?")
BRACKET_RE = re.compile(r"[\[\(]")
HASHTAG_RE = re.compile(r"#\w+")


def _canon_titles(corpus, ids):
    t = corpus.titles[corpus.titles["video_id"].isin(ids)]
    return (t.sort_values(["video_id", "observation_n"])
             .groupby("video_id", as_index=False).last()[["video_id", "title"]])


def title_profile(titles: pd.Series) -> dict:
    t = titles.dropna().astype(str)
    n = len(t)
    if n == 0:
        return {"n": 0}
    length = t.str.len().to_numpy(dtype=float)
    caps = t.apply(lambda s: bool(CAPS_RE.search(s))).to_numpy(dtype=float)
    emoji = t.apply(lambda s: bool(EMOJI_RE.search(s))).to_numpy(dtype=float)
    excl = t.apply(lambda s: bool(EXCLAIM_RE.search(s))).to_numpy(dtype=float)
    quest = t.apply(lambda s: bool(QUESTION_RE.search(s))).to_numpy(dtype=float)
    hashtag = t.apply(lambda s: bool(HASHTAG_RE.search(s))).to_numpy(dtype=float)
    return {
        "n": n,
        "length": dk.boot_ci(length, stat=np.mean),
        "caps": dk.boot_ci(caps, stat=np.mean),
        "emoji": dk.boot_ci(emoji, stat=np.mean),
        "excl": dk.boot_ci(excl, stat=np.mean),
        "quest": dk.boot_ci(quest, stat=np.mean),
        "hashtag": dk.boot_ci(hashtag, stat=np.mean),
    }


def corpus_title_profile(corpus) -> dict:
    canon = _canon_titles(corpus, set(corpus.vids["id"]))
    return title_profile(canon["title"])


def fmt_ci(triple, pct=False):
    if not isinstance(triple, tuple):
        return "n/a"
    m, lo, hi = triple
    if any(np.isnan(x) for x in (m, lo, hi)):
        return "n/a"
    if pct:
        return f"{m:.1%} (95% CI {lo:.1%}-{hi:.1%})"
    return f"{m:.1f} (95% CI {lo:.1f}-{hi:.1f})"


# ------------------------------------------------------------------ coverage gaps

def gaps_hitting(tracked_since, window_end, gaps):
    ov = gaps[(gaps["end"] > tracked_since) & (gaps["start"] < window_end)].copy()
    if not len(ov):
        return ov
    ov["clip_start"] = ov["start"].clip(lower=tracked_since)
    ov["clip_end"] = ov["end"].clip(upper=window_end)
    ov["clipped_hours"] = (ov["clip_end"] - ov["clip_start"]).dt.total_seconds() / 3600
    return ov


# ------------------------------------------------------------------ extra figure

def fig_livestream_split(slug, handle, corpus, script):
    cid = corpus.feats[corpus.feats["slug"] == slug]["channel_id"].iloc[0]
    g = corpus.vids[corpus.vids["channel_id"] == cid]
    d = (corpus.last.merge(g[["id", "was_livestream"]], left_on="video_id", right_on="id")
         .query("views > 0"))
    ls = d[d["was_livestream"] == True]["views"]
    nols = d[d["was_livestream"] == False]["views"]
    if len(ls) < 5 or len(nols) < 5:
        return None, (len(ls), len(nols))
    f, ax = dk.fig(6.4, 3.2)
    cats = ["livestream archives", "regular uploads"]
    meds = [ls.median(), nols.median()]
    shares_of_views = [ls.sum() / d["views"].sum(), nols.sum() / d["views"].sum()]
    bars = ax.barh(cats, meds, color=[dk.SERIES[0], dk.SERIES[1]])
    for b, sh, n in zip(bars, shares_of_views, [len(ls), len(nols)]):
        ax.annotate(f"median {b.get_width():,.0f} views | n={n} | {sh:.0%} of total view-sum",
                    (b.get_width(), b.get_y() + b.get_height() / 2), xytext=(6, 0),
                    textcoords="offset points", va="center", color=dk.INK2, fontsize=8)
    ax.set_xlabel("median views (latest observed, count)")
    ax.set_title(f"{handle} — livestream archives vs. regular uploads")
    f.suptitle(f"{handle}: does the livestream share drive the headline view numbers?",
               color=dk.INK, fontsize=9.5, x=0.01, ha="left")
    return dk.save(f, f"ch_{slug}_x_livestream_split",
                    title=f"{handle}: median views, livestream archives vs. regular uploads",
                    tables=["videos", "video_stats"], script=script, n=len(d),
                    date_range=WINDOW, level="channel", scope=handle,
                    note="was_livestream from videos; view-sum share uses each video's "
                         "latest observed views, not YouTube's own totals"), (len(ls), len(nols))


# ------------------------------------------------------------------ §7 narratives

# Hand-written per-channel anomaly sections. Each entry: (headline, confidence, text).
# Grounded in pack["outliers"] and the recon numbers computed while writing this
# script (see BATCH1_NOTES.md for the cross-channel version of the same checks).
ANOMALIES = {
    "spielundzeug": [
        ("Giveaway/milestone videos dominate the comment-rate outlier list",
         "high",
         "The single largest z-score in the channel (z=66.9) is „20.000 Abonnenten \U0001F389 "
         "VERLOSUNG“ (German for „subscriber giveaway/raffle“) with a comment rate of "
         "7.0% of views — roughly 40x the channel median. Giveaways structurally require a "
         "comment to enter, so a high comment rate here is the mechanic working as designed, "
         "not a sign of inflated engagement. Several of the next-highest cmt_rate outliers "
         "are subscriber-count milestones („Einhunderttausend × Danke“, „30.000 "
         "Abonnenten“, „5000 × Danke“) or direct asks for audience input "
         "(„Ich brauche deine Hilfe...“, Q&A videos) — a coherent, explainable cluster, "
         "not scattered noise."),
        ("Elevated likes-NULL rate for this channel specifically (14.2%)",
         "speculative",
         "14.2% of this channel's video_stats rows have a NULL likes value, well above most "
         "other channels in this batch (typically 4-12%) though below CTechMedia's 31%. Both "
         "spielundzeug and CTechMedia are in the first onboarding wave (cohort_20260525), "
         "which as a group shows both the highest cohort-level likes-NULL rate and the widest "
         "within-cohort spread (see BATCH1_NOTES.md) — consistent with `/next` fetch "
         "reliability having been worse early in the tracking history, but the size of the gap "
         "between two same-cohort channels means channel-specific factors (video mix, "
         "comments-disabled videos, poll timing) also matter. `api_calls` is empty so this "
         "cannot be confirmed against real request logs."),
    ],
    "simon42": [
        ("Engagement running well above the corpus median, consistent with a tight niche audience",
         "medium",
         "Median like rate 2.54% vs. the corpus median of 1.40% (1.8x), median comment rate "
         "0.31% vs. 0.13% (2.4x). simon42 is a dedicated Home Assistant channel with a highly "
         "specific, technically engaged audience; both medians sit comfortably above corpus "
         "without needing an inflated-engagement explanation. [observational+controls] would "
         "need to condition on topic niche, which is not directly coded, so this stays "
         "descriptive rather than causal."),
        ("A cluster of subscriber-milestone videos drives the top comment-rate outliers",
         "high",
         "„Großes 100k Special \U0001F389 – Ich kündige meinen Job?!“ (z=13.0), "
         "„50K Special bei simon42...“ (z=10.8), „Viel schneller als gedacht - Das 20K "
         "Abo Special...“ (z=9.2) — the same subscriber-milestone pattern seen on "
         "spielundzeug. These are real audience reactions to a personal announcement (the "
         "creator considering quitting his job), not an artefact."),
        ("Several videos show reply_rate exactly collapsing toward zero relative to the channel norm",
         "low",
         "„Home Assistant Update 2023.9...“ (z=-7.8), „DuckDNS: Lieber Finger weg!“ "
         "(z=-6.7) and others have unusually low reply-to-comment ratios. Without a timestamp "
         "on individual comments (only fetch coverage is available per video) it is not "
         "possible to tell whether these are simply younger threads the creator has not yet "
         "replied to, or a topic where the creator engages less. Flagged as an open question, "
         "not a finding."),
    ],
    "it-ion": [
        ("The single largest engagement outliers are all subscriber-giveaway videos with tiny view counts",
         "high",
         "The top eight comment-rate outliers (z from 80.8 down to 19.3) are all "
         "„X Abonnenten Giveaway“ / „Frohe Weihnachten - inkl. Giveaway“ posts with "
         "views between 153 and 1069 — small numbers by this channel's later standards. A "
         "giveaway that requires a comment to enter naturally produces a comment rate an order "
         "of magnitude above organic content; this is the clean, expected signature of that "
         "mechanic, not evidence of manipulation."),
        ("Livestreams are a minority of videos but not what drives the headline view numbers",
         "high",
         "72 of 615 videos (11.7%) are livestream archives. Per-video they actually out-view "
         "regular uploads on the median (27,764 vs. 10,575), but because there are so few of "
         "them they only account for ~20% of the channel's total view-sum. it-ion's headline "
         "median views (13,005) is not a livestream artefact — see "
         "`ch_it-ion_x_livestream_split.png`."),
        ("Outlier titles span the channel's whole 15+-year history",
         "medium",
         "Titles in the outlier table range from „GamesCom 2010“ and „iOS 4.2 steht zum "
         "Download bereit“ to 2026 solar/Proxmox content, meaning it-ion's archive is unusually "
         "long for this batch. The oldest, lowest-view videos are structurally the easiest to "
         "push into extreme ratio territory (a handful of comments against a three-digit view "
         "count), which is exactly the small-N ratio-inflation pattern the audit brief warns "
         "about — not a change in audience behaviour over time."),
    ],
    "SteuerdeinLeben": [
        ("Two „Gewinnspiel“ (giveaway) videos anchor the top of the comment-rate outlier list",
         "high",
         "„Weihnachtsgrüße mit Gewinnspiel!“ (z=85.3) and „Yeelight Filament WiFi "
         "Lampe getestet – 1000 Abo Gewinnspiel!“ (z=31.0) both have very low view counts "
         "(167 and 272) and a comment rate of 8.8-24.0% — the giveaway-requires-a-comment "
         "mechanic again, on videos too small for the ratio to be meaningful engagement "
         "evidence on its own."),
        ("Title style leans on emoji markers more than most channels in this batch",
         "medium",
         "A visibly higher share of outlier and non-outlier titles alike carry an emoji "
         "(\U0001F50D, \U0001F4A1, \U0001F3E0, \U0001FA84, \U0001F4C9) compared with e.g. it-ion or CTechMedia. "
         "See the title profile table in §5 for the bootstrapped share vs. the corpus."),
        ("Shorts make up 37.8% of the tracked catalogue, the highest share in this batch",
         "medium",
         "Combined with the highest upload cadence in the group after marctestet and TheT_Flow "
         "(2.74/week), this is consistent with a channel that publishes a steady Shorts stream "
         "alongside longer Home-Assistant tutorials rather than one dominated by either format."),
    ],
    "technikinside": [
        ("Livestream archives account for the majority of this channel's total view-sum",
         "high",
         "76 of 186 videos (40.9%) are livestream archives, but they carry a much higher median "
         "view count than regular uploads (22,498 vs. 6,076) and together account for ~65% of "
         "the channel's total observed view-sum despite being a minority of the video count. "
         "The channel's headline median (8,799) therefore sits well below the typical "
         "livestream and above the typical regular upload — reading it as „typical video "
         "performance“ without separating the two formats would be misleading. See "
         "`ch_technikinside_x_livestream_split.png`."),
        ("Rebrand and milestone videos drive the strongest comment-rate outliers",
         "high",
         "„JJCPictures wird zu technik inside - Darum habe ich meinen Namen geändert!“ "
         "(a channel-rename announcement, z=22.5 cmt_rate / z=8.0 like_rate) and „YouTube wird "
         "mein Job! (Mit 18.000 Abos)“ (z=17.4) are one-off identity/career announcements that "
         "plausibly draw real audience reaction rather than an artefact."),
        ("A cluster of Shorts/recent uploads lands at exactly zero reply rate",
         "low",
         "Seven videos, several tagged #smarthome/#shorts, share an identical z=-4.80 on "
         "reply_rate — the identical z across different videos is itself a sign that these "
         "have very few total comments, so 0 replies out of a small denominator produces the "
         "same ratio and the same robust-z repeatedly. This is a small-count artefact of the "
         "ratio, not a substantive finding about any one video."),
    ],
    "marctestet": [
        ("Comment-fetch coverage per video is far above the corpus norm, but the evidence points to real audience behaviour rather than a one-off aggressive crawl",
         "medium",
         "marctestet has a median of 46 fetched comment rows per video (mean 94) against a "
         "corpus-wide median of 6 (mean 35) — roughly 7-8x the typical channel. `comments_meta."
         "last_fetched_at` for this channel spans 2026-06-26 through 2026-09-12, i.e. the whole "
         "post-onboarding window rather than a single burst, which argues against „we just "
         "happened to crawl this channel once, very hard“. The channel's own median comment "
         "rate (0.76% of views) is also ~6x the corpus median (0.13%), roughly matching the "
         "elevated comment-count multiplier — if the effect were purely a fetch-depth "
         "artefact unrelated to actual comment volume, the rate and the raw count would not be "
         "expected to move together this closely. `api_calls` is empty, so a differential "
         "collector policy per channel cannot be ruled out directly; this stays a medium-"
         "confidence read, not a proven one. [observational+controls]"),
        ("Near-zero likes-NULL rate (0.09%)",
         "medium",
         "Only 0.09% of this channel's video_stats rows are missing a likes value, the lowest "
         "in this batch alongside tech_sweety (also cohort_20260619). Both late-onboarded "
         "channels sit far below the first-wave channels (spielundzeug 14.2%, CTechMedia "
         "31.0%). Consistent with the collector's `/next` fetch having become more reliable "
         "over the life of the project, though this is inferred from timestamps, not from "
         "`api_calls` (empty)."),
        ("Subscriber and giveaway specials again top the outlier list",
         "high",
         "„10000 Abo Spezial : Hintergrundinfos und eine Powerstation zu gewinnen.“ "
         "(z=22.0 cmt_rate, z=9.9 like_rate) and „Topdon TC001 Wärmebildkamera 7500 Abos "
         "spezial mit Verlosung.“ (z=9.7) both combine a subscriber milestone with a product "
         "giveaway — the same explainable pattern as other channels in this batch."),
    ],
    "CTechMedia": [
        ("The highest view-concentration (Gini 0.734) and likes-NULL rate (31.0%) in this batch",
         "medium",
         "673 tracked videos going back to a much older „CTechTV“ era (titles like „iOS 7 "
         "Downgrade“, „GamesCom“-era content) produce the most unequal view distribution "
         "of the twelve channels and the highest share of missing likes observations. Both "
         "point the same direction: this is the channel in this batch with the largest, "
         "oldest long-tail archive, where per-video sampling and `/next` success are least "
         "consistent."),
        ("Outlier table is almost entirely a small-view-count artefact, not an engagement signal",
         "high",
         "Every one of the top ~50 outliers by |z| has under a few hundred views (e.g. „CTech "
         "Snowboard Trip #08...“ at 43 views, cmt_rate z=42.3). With views this low, a "
         "handful of comments or likes swings the ratio enormously — exactly the "
         "„8 views, 2 likes = 25% like rate and means nothing“ pattern flagged in the audit "
         "brief. None of these should be read as evidence of unusual engagement."),
        ("Only one livestream in the whole tracked catalogue",
         "high",
         "1 of 673 videos (0.15%) is a livestream archive, the lowest livestream share in this "
         "batch — CTechMedia is a near-pure long-form upload channel."),
    ],
    "tristanssmartesheim": [
        ("A block of #homeassistant/#nodered Shorts land on an identical reply-rate outlier",
         "low",
         "17 different Shorts (mostly tutorial-style „Wie...?“ titles tagged #homeassistant "
         "#nodered) all carry the identical z=-3.57 on reply_rate. As with technikinside, an "
         "identical z across many videos indicates a shared small denominator (very few total "
         "comments per Short), not 17 independent findings."),
        ("Top comment-rate outlier is a genuine product review, not a giveaway",
         "medium",
         "„Batterie-Präsenzmelder mit Zonen für 30€ – taugt der Meross MS605?“ "
         "(z=11.8) has no giveaway or milestone framing in the title; unlike most other top "
         "outliers in this batch, this one plausibly reflects organic audience interest in a "
         "specific product question rather than a structural comment-driving mechanic."),
    ],
    "TheT_Flow": [
        ("The single most extreme like-rate outlier in this batch is a 5-view video with 2 likes",
         "high",
         "„Mit HOME ASSISTANT bei der WM ⚽ zum SIEG! \U0001F3C6“ has 5 observed views and a "
         "like rate of 40% (z=19.6) — almost certainly 2 likes on 5 views. This is the exact "
         "small-N ratio-inflation case the audit brief describes; it says nothing about the "
         "channel's real engagement and should not be read as one."),
        ("Emoji-heavy title style, worth reading against the §5 profile table",
         "low",
         "Titles in the outlier table alone carry ⚽\U0001F3C6\U0001F56F❤️\U0001F92F\U0001F689\U0001F9E0, "
         "more than any other channel's outlier table in this batch. See the bootstrapped "
         "emoji-share comparison in §5."),
        ("A cluster of Shorts collapse to reply_rate zero, the same artefact seen elsewhere",
         "low",
         "Nine videos share the identical z=-3.76 on reply_rate, several tagged #shorts — "
         "consistent with a small absolute comment count producing a repeatable, uninformative "
         "ratio rather than nine separate findings."),
    ],
    "smarterathome": [
        ("A livestreaming-first channel currently showing no recent activity",
         "medium",
         "66 of 82 tracked videos (80.5%) are livestream archives, and they account for ~67% "
         "of the channel's total view-sum despite regular uploads doing slightly worse on the "
         "median (3,454 vs. 5,274 for streams). `tier_counts` show zero videos in the hot or "
         "cool tiers — nothing has published recently enough to be polled at high frequency "
         "— consistent with the `cadence_dormant` group label and an `uploads_per_week` of "
         "0.0. [observational+controls] on „currently dormant“ since it rests on the tier "
         "assignment, which is itself a function of last-publish date."),
        ("No editorial edits of any kind, on any of the 82 videos",
         "high",
         "Zero videos have more than one recorded title, description or thumbnail, and zero "
         "are under YouTube A/B rotation. This is a real finding, not a gap: the channel's "
         "metadata has been completely static across the whole tracked window."),
    ],
    "tech_sweety": [
        ("Near-zero likes-NULL rate (0.05%), matching marctestet's same-cohort pattern",
         "medium",
         "Only 0.05% of video_stats rows for this channel are missing likes — the lowest in "
         "this batch. tech_sweety shares an onboarding cohort (cohort_20260619) with "
         "marctestet, which also has a near-zero rate (0.09%), while `comments_meta."
         "last_fetched_at` for tech_sweety only spans 2026-09-08 to 2026-09-11 (three days "
         "before the snapshot) — its comment table looks like a late, single fetch pass "
         "rather than sustained coverage, unlike marctestet's 11-week spread. Comment counts "
         "here (median 5 fetched rows/video) should be read as a thinner, more recent slice of "
         "coverage, not full history."),
        ("Outlier list is entirely Home Assistant tutorial content, no giveaway pattern",
         "medium",
         "Unlike most other channels in this batch, tech_sweety's top outliers („Home "
         "Assistant Starter Set von Solarmodule Gladbeck“, z=16.7; „Updates Geräte-Firmware "
         "in Raspberrymatic Add-on...“, z=9.4) are plain tutorial titles with no subscriber "
         "milestone or giveaway framing — all of them also sit at fewer than 400 views, so "
         "the same small-N caution applies even without a giveaway mechanic."),
    ],
    "richardpolzer": [
        ("Smallest channel in this batch by every measure; figures clear the mandatory gates, but N stays small",
         "medium",
         "27 tracked videos, 577 subscribers, 229 fetched comment rows in total. Every "
         "`ch_common` minimum-N gate (n≥10 for duration, n≥20 for cadence/engagement/"
         "outlier screens) is technically cleared, so no section below reads „n too small“ "
         "— but a channel this size means every ratio in §4 rests on a handful of absolute "
         "comments and likes. Read the figures as a rough shape, not a precise estimate."),
        ("No editorial edits recorded on any video",
         "high",
         "Zero videos have more than one title, description or thumbnail observation, and zero "
         "are under A/B rotation — the same static-metadata pattern as smarterathome."),
        ("Top outlier is a small-audience convention recap, not a giveaway",
         "low",
         "„Smart Home Highlights - IFA 2025“ (65 views, cmt_rate z=9.4, like_rate z=5.7) has "
         "no giveaway framing; at 65 views the ratio is still driven by very few absolute "
         "comments and likes, so this is presented as a curiosity, not a finding."),
    ],
}

# Extra §6 sentences beyond the formulaic coverage summary.
DATA_QUALITY_EXTRA = {
    "spielundzeug": ("This is the **largest channel in the whole corpus** by subscribers "
                      "(405,000) and by tracked videos (698), and it supplies a large share "
                      "of the pooled corpus-wide medians used as the reference line in every "
                      "other channel's §4 figure in this audit — comparisons against „the "
                      "corpus“ in other reports are partly comparisons against spielundzeug "
                      "itself."),
    "it-ion": "See the livestream/upload split figure below — requested explicitly for this channel.",
    "technikinside": "See the livestream/upload split figure below — requested explicitly for this channel.",
    "smarterathome": "See the livestream/upload split figure below — requested explicitly for this channel.",
    "marctestet": ("Comment-fetch coverage for this channel is unusually deep for its size; "
                   "see §7 for the full comparison against the corpus and against "
                   "tech_sweety, onboarded in the same wave."),
}

KURZFASSUNG = {
    "spielundzeug": (
        "Spiel und Zeug ist mit 405.000 Abonnenten und 698 erfassten Videos der mit Abstand "
        "größte Kanal in diesem Datensatz — andere Kanäle werden in diesem Projekt oft mit "
        "einem Korpus-Durchschnitt verglichen, zu dem dieser eine Kanal spürbar beiträgt. Die "
        "auffälligsten Ausreißer bei den Kommentarraten sind keine verdächtigen Signale, "
        "sondern Gewinnspiel- und Jubiläumsvideos („20.000 Abonnenten Verlosung“, "
        "„Einhunderttausend × Danke“) — wer an einer Verlosung teilnehmen will, muss "
        "kommentieren, das treibt die Rate mechanisch nach oben."
    ),
    "simon42": (
        "simon42 erreicht bei Likes und Kommentaren deutlich höhere Raten als der Durchschnitt "
        "aller 47 Kanäle (fast doppelt so hohe Like-Rate, mehr als doppelt so hohe Kommentar-"
        "Rate) — ein Hinweis auf ein sehr aktives, thematisch eng gebundenes Publikum rund um "
        "Home Assistant. Zugleich wurden 114 von 380 Videotiteln mindestens einmal geändert, "
        "der höchste Anteil an Titeländerungen in dieser Kanal-Gruppe."
    ),
    "it-ion": (
        "Bei IT-ION stammen die stärksten Ausreißer bei den Kommentarraten fast ausschließlich "
        "von „X Abonnenten Giveaway“-Videos mit sehr wenigen Aufrufen — ein Gewinnspiel "
        "verlangt einen Kommentar zur Teilnahme, das erklärt die extrem hohen Raten vollständig. "
        "Die 72 archivierten Livestreams des Kanals erzielen pro Video sogar mehr Aufrufe als "
        "reguläre Uploads, machen aber wegen ihrer geringen Zahl nur rund ein Fünftel aller "
        "Aufrufe aus — die typischen Kennzahlen des Kanals werden also nicht von den Streams "
        "verzerrt."
    ),
    "SteuerdeinLeben": (
        "Steuer dein Leben veröffentlicht besonders viele Shorts (38% aller Videos) in hoher "
        "Taktung. Die auffälligsten Kommentar-Ausreißer sind zwei Gewinnspiel-Videos mit sehr "
        "wenigen Aufrufen — auch hier gilt: eine Verlosung, die einen Kommentar zur Teilnahme "
        "voraussetzt, erklärt die extreme Rate von selbst."
    ),
    "technikinside": (
        "Bei technik inside sind 41% aller erfassten Videos archivierte Livestreams, die aber "
        "zusammen fast zwei Drittel aller Aufrufe des Kanals ausmachen — die typischen Werte "
        "des Kanals lassen sich also nicht einfach als „typisches Video“ lesen, ohne "
        "Livestreams und reguläre Uploads getrennt zu betrachten. Die stärksten Kommentar-"
        "Ausreißer sind ein Namenswechsel-Video und ein Karriere-Meilenstein — beides "
        "plausible, echte Publikumsreaktionen."
    ),
    "marctestet": (
        "Bei marctestet wurden pro Video deutlich mehr Kommentare erfasst als im übrigen "
        "Datensatz üblich (im Schnitt 46 statt 6 pro Video) — die Erfassungszeitpunkte "
        "verteilen sich über die gesamte Beobachtungsspanne des Kanals und nicht nur auf einen "
        "einzelnen Abruf, was eher für ein wirklich kommentarfreudiges Publikum spricht als für "
        "einen einmaligen, besonders intensiven Datenabruf. Ganz sicher lässt sich das ohne "
        "Protokolle der einzelnen Abrufe aber nicht sagen."
    ),
    "CTechMedia": (
        "CTech&Media hat mit 673 erfassten Videos das ungleichste Aufrufe-Muster in dieser "
        "Kanal-Gruppe: wenige Videos machen einen Großteil aller Aufrufe aus, viele ältere "
        "Videos aus der „CTechTV“-Ära haben nur wenige Dutzend bis wenige Hundert Aufrufe. "
        "Fast alle auffälligen Kommentar- und Like-Raten stammen aus genau diesen kleinen "
        "Videos — bei so wenigen Aufrufen kippt die Rate schon durch ein, zwei Kommentare "
        "extrem, das ist ein Rechenartefakt und kein echtes Engagement-Signal."
    ),
    "tristanssmartesheim": (
        "Bei Tristans Smartes Heim fällt eine Gruppe von 17 kurzen #homeassistant-Videos auf, "
        "die alle exakt dieselbe (sehr niedrige) Antwortrate auf Kommentare zeigen — das "
        "liegt daran, dass diese Videos insgesamt nur sehr wenige Kommentare haben, wodurch das "
        "Verhältnis leicht auf denselben Wert fällt. Der stärkste Kommentar-Ausreißer ist dagegen "
        "ein echtes Produkt-Video ohne Gewinnspiel-Anreiz."
    ),
    "TheT_Flow": (
        "Der auffälligste Ausreißer bei T-Flow Smart Home ist ein Video mit nur 5 gemessenen "
        "Aufrufen und vermutlich 2 Likes — das ergibt rechnerisch eine Like-Rate von 40%, "
        "sagt aber bei so wenigen Aufrufen nichts über echtes Publikumsinteresse aus."
    ),
    "smarterathome": (
        "SmarterAtHome ist vor allem ein Livestream-Kanal: 66 von 82 Videos sind archivierte "
        "Streams, die zusammen rund zwei Drittel aller Aufrufe ausmachen. Aktuell zeigt der "
        "Kanal keine neue Aktivität mehr — kein Video liegt in den am häufigsten abgefragten "
        "Zeitfenstern, und an keinem einzigen Titel, keiner Beschreibung und keinem Thumbnail "
        "wurde jemals etwas geändert."
    ),
    "tech_sweety": (
        "Tech_Sweety wurde spät in die Beobachtung aufgenommen; die Kommentardaten für den "
        "Kanal wirken wie ein einzelner, kürzlich erfolgter Abruf (alle Erfassungszeitpunkte "
        "liegen nur drei Tage auseinander) statt wie eine über Wochen gewachsene Abdeckung — "
        "die Kommentarzahlen sollten deshalb als dünnere, aktuellere Momentaufnahme gelesen "
        "werden, nicht als vollständige Historie."
    ),
    "richardpolzer": (
        "Richard Polzer ist mit 577 Abonnenten und 27 erfassten Videos der kleinste Kanal in "
        "dieser Gruppe. Die formalen Mindestgrößen für die Auswertung werden zwar knapp erfüllt, "
        "aber jede einzelne Rate in diesem Bericht beruht auf einer Handvoll Kommentare und "
        "Likes — die Zahlen zeigen eine grobe Richtung, keine präzise Schätzung. Auffällig: "
        "an keinem Video wurde bislang Titel, Beschreibung oder Thumbnail geändert."
    ),
}

LIVESTREAM_FIGURE_SLUGS = {"it-ion", "technikinside", "smarterathome"}


def render_markdown(slug, pack, tprof, cprof, gap_info, ls_fig) -> str:
    s = pack["stats"]
    handle = s["handle"]
    figs = pack["figures"]
    gates = pack["gates"]

    def img(key, caption):
        p = figs.get(key)
        if p is None:
            return f"_{gates.get(key, 'n too small')}_\n"
        return f"![{caption}](../../figures/{p.name})\n\n*{caption}*\n"

    lines = []
    lines.append(f"# {handle}\n")
    lines.append(f"`{slug}` — batch 1 of 4, Datenkrake audit 2026-09-12.\n")

    # ---------------------------------------------------------------- 1. Identity
    lines.append("## 1. Identity\n")
    g = s["groups"]
    lines.append("| field | value |")
    lines.append("|---|---|")
    lines.append(f"| Handle | `{handle}` |")
    lines.append(f"| Title (verbatim) | {s['title']} |")
    lines.append(f"| Channel id | `{s['channel_id']}` |")
    lines.append(f"| Tracked since | {s['tracked_since']:%Y-%m-%d %H:%M UTC} |")
    lines.append(f"| Onboarding cohort | `{s['cohort']}` |")
    for dim, label in GROUP_LABELS.items():
        lines.append(f"| Group: {label} (`{dim}`) | `{g[dim]}` |")
    lines.append(f"| Subscribers (latest observed) | {s['subscribers']:,.0f} |")
    lines.append(f"| Videos tracked | {s['videos']:,} |")
    lines.append(f"| Shorts | {s['shorts']:,} ({s['shorts_share']:.1%}) |")
    lines.append(f"| Livestream archives | {s['livestreams']:,} ({s['livestream_share']:.1%}) |")
    lines.append("")
    lines.append("**Two structural caveats that apply to every one of the 47 channels:** "
                 "`channels.country` and `channels.created_at` are 100% NULL, so no geography "
                 "or channel-age grouping is possible anywhere in this audit. Archive videos "
                 "were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* "
                 "started tracking the video, not when it was published — growth before "
                 "tracking began was never observed.\n")

    # ------------------------------------------------------------- 2. Corpus shape
    lines.append("## 2. Corpus shape\n")
    lines.append("### Publication timeline\n")
    lines.append(img("archive", f"{handle}: uploads per month over the full archive"))
    lines.append("")
    lines.append("### Duration distribution\n")
    dur_null = s["duration_null_rate"]
    dur_note = (f"This channel's `duration_s` NULL rate: {dur_null:.1%} "
                if isinstance(dur_null, float) and not np.isnan(dur_null) else "")
    lines.append(f"{dur_note}(corpus-wide NULL rate: 32.5%, n=15,131 usable).\n")
    lines.append(img("duration", f"{handle}: video-duration distribution"))
    lines.append("")
    lines.append("### View tail (CCDF + Lorenz)\n")
    gi = s["gini_views"]
    gi_txt = f"{gi:.3f}" if isinstance(gi, float) and not np.isnan(gi) else "n/a"
    lines.append(f"Gini coefficient of views across this channel's {s['n_videos_with_views']} "
                 f"videos with >0 observed views: **{gi_txt}**.\n")
    lines.append(img("viewtail", f"{handle}: view tail (CCDF) and Lorenz curve"))
    lines.append("")

    # --------------------------------------------------------- 3. Growth/dynamics
    lines.append("## 3. Growth and dynamics\n")
    lines.append("### View trajectories, most-sampled videos\n")
    lines.append("Picked by raw sample count (top 12), gap-masked around the 207h collector "
                 "blackout 2026-08-07..08-15.\n")
    lines.append(img("growth", f"{handle}: view trajectories of the most-sampled videos"))
    lines.append("")
    if figs.get("growth") is not None:
        lines.append("_Rendering note (`ch_common.fig_growth`, applies to every channel report, "
                     "not fixed here per the no-edit rule on shared scripts): in a 3-row grid "
                     "each row's panel title (`video_id  n=...`) sits close enough to the row "
                     "above's x-axis tick labels to visually overlap in the saved PNG. The "
                     "underlying data and axis scales are unaffected — only the video-id/n "
                     "label at the top of a lower-row panel and the numeric x-ticks directly "
                     "above it are momentarily hard to read together. Worth a subplot-spacing "
                     "fix in `ch_common.py` before the synthesis pass reuses these figures.\n")
    lines.append("### View-rate distribution and decay shape\n")
    lines.append(img("velocity", f"{handle}: view-rate distribution and decay shape"))
    lines.append("")
    lines.append("### Upload rhythm (weekday x hour, UTC)\n")
    lines.append(img("cadence", f"{handle}: publishing weekday x hour heatmap"))
    lines.append("")
    if slug in LIVESTREAM_FIGURE_SLUGS:
        lines.append("### Extra: livestream archives vs. regular uploads\n")
        lines.append("Added for this channel because the audit brief specifically asked whether "
                     "the livestream share drives the headline view numbers.\n")
        if ls_fig is not None:
            lines.append(f"![{handle}: livestream vs. upload median views]"
                         f"(../../figures/{ls_fig.name})\n")
            lines.append(f"*{handle}: median views, livestream archives vs. regular uploads*\n")
        else:
            lines.append("_n too small on one side of the split to plot._\n")

    # -------------------------------------------------------------- 4. Engagement
    lines.append("## 4. Engagement\n")
    lr = s["like_rate_median"]
    cr = s["cmt_rate_median"]
    clr = s["corpus_like_rate_median"]
    ccr = s["corpus_cmt_rate_median"]
    if isinstance(lr, float) and not np.isnan(lr):
        lines.append(f"This channel's median like rate: **{lr:.2%}** (corpus median {clr:.2%}). "
                     f"Median comment rate (our fetch coverage, not YouTube's counter): "
                     f"**{cr:.2%}** (corpus median {ccr:.2%}).\n")
    lines.append(img("engagement", f"{handle}: engagement ratios vs views"))
    lines.append("")
    lines.append("### Within-channel robust-z outliers (|z| ≥ 3.5)\n")
    out = pack["outliers"]
    for k, msg in gates.items():
        if k.startswith("outlier_"):
            lines.append(f"- `{k[8:]}`: {msg}")
    if len(out):
        shown = out.head(15)
        lines.append("")
        lines.append("| video_id | title | views | metric | value | z |")
        lines.append("|---|---|---:|---|---:|---:|")
        for _, row in shown.iterrows():
            title = str(row["title"]).replace("|", "\\|")
            lines.append(f"| `{row['video_id']}` | {title} | {row['views']:,.0f} | "
                         f"{row['metric']} | {row['value']:.4f} | {row['z']:.2f} |")
        if len(out) > 15:
            lines.append(f"\n_{len(out) - 15} further outlier rows not shown; see §7 for the "
                         f"interpretation of the strongest ones._")
    elif not any(k.startswith("outlier_") for k in gates):
        lines.append("\nNo video crossed |z| ≥ 3.5 on any of the three engagement ratios "
                     "within this channel.")
    lines.append("")

    # ----------------------------------------------------- 5. Editorial behaviour
    lines.append("## 5. Editorial behaviour\n")
    lines.append(img("edits", f"{handle}: title/description/thumbnail edit history"))
    lines.append("")
    ev, emt, eena, erwa, eab = (s["edit_videos"], s["edit_multi_title"],
                                s["edit_edited_not_ab"], s["edit_retitled_while_ab"],
                                s["edit_ab_rotated"])
    if emt == 0:
        lines.append(f"None of this channel's {ev} tracked videos have more than one recorded "
                     f"title — **no edits and no A/B rotation observed** on this channel.\n")
    else:
        lines.append(f"{emt} of {ev} videos have more than one recorded title: {eena} were "
                     f"re-titled outside any A/B rotation (a real creator edit), {erwa} were "
                     f"re-titled while YouTube was also rotating variants on that video (the "
                     f"two are counted separately since a rotation is YouTube serving bundles, "
                     f"not the creator editing anything). {eab} videos total show YouTube A/B "
                     f"variant rotation. {s['edit_multi_desc']} videos have more than one "
                     f"recorded description, {s['edit_multi_thumb']} more than one thumbnail.\n")
        lag_n = s["edit_n_title_changes_with_lag"]
        arch_excl = s["edit_archive_edits_lag_unobservable"]
        if lag_n > 0:
            lines.append(f"Publish→edit lag is measurable for {lag_n} title change(s) on "
                         f"videos published *after* tracking began (median "
                         f"{s['edit_median_lag_days']:.2f} days); {arch_excl} further edited "
                         f"archive videos are excluded from the lag statistic because our first "
                         f"title observation for them is the onboarding backfill, not the "
                         f"publication — their true edit lag is unobservable.\n")
        else:
            lines.append(f"Publish→edit lag could not be measured for any of this channel's "
                         f"title edits: all {arch_excl} took place on archive videos where our "
                         f"first title observation is the onboarding backfill rather than the "
                         f"publication, so the lag is unobservable, not zero.\n")

    lines.append("### Title profile vs. the 47-channel corpus\n")
    if tprof.get("n", 0) >= 10:
        lines.append("| metric | this channel (95% bootstrap CI) | corpus reference |")
        lines.append("|---|---|---|")
        lines.append(f"| title length (characters) | {fmt_ci(tprof['length'])} | "
                     f"{cprof['length'][0]:.1f} |")
        lines.append(f"| share with an ALL-CAPS word (≥3 letters) | "
                     f"{fmt_ci(tprof['caps'], pct=True)} | {cprof['caps'][0]:.1%} |")
        lines.append(f"| share with an emoji | {fmt_ci(tprof['emoji'], pct=True)} | "
                     f"{cprof['emoji'][0]:.1%} |")
        lines.append(f"| share with \"!\" | {fmt_ci(tprof['excl'], pct=True)} | "
                     f"{cprof['excl'][0]:.1%} |")
        lines.append(f"| share with \"?\" | {fmt_ci(tprof['quest'], pct=True)} | "
                     f"{cprof['quest'][0]:.1%} |")
        lines.append(f"| share with a #hashtag | {fmt_ci(tprof['hashtag'], pct=True)} | "
                     f"{cprof['hashtag'][0]:.1%} |")
        lines.append(f"\nn={tprof['n']} canonical titles. Caps/emoji/marker detection is "
                     f"regex-based (heuristic): ALL-CAPS requires a 3+ letter run "
                     f"(catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji "
                     f"detection covers the main Unicode emoji blocks but is not exhaustive.\n")
    else:
        lines.append(f"_n too small (n={tprof.get('n', 0)} titles)_\n")

    # ------------------------------------------------------ 6. Data quality
    lines.append("## 6. Data quality for this channel\n")
    lines.append(f"- Days with ≥1 sample: {s['days_with_samples']} of "
                 f"{s['days_in_window']} in this channel's tracked window "
                 f"({s['day_coverage']:.1%} day coverage).")
    lines.append(f"- Samples per video: {s['samples_per_video']:.1f} "
                 f"({s['stats_samples']:,} `video_stats` rows across {s['videos']} videos).")
    lines.append(f"- `likes` NULL rate: {s['likes_null_rate']:.1%} (`/next` fetch failures, "
                 f"not zero likes).")
    tc = s["tier_counts"]
    tc_txt = ", ".join(f"{k}={v}" for k, v in sorted(tc.items(), key=lambda kv: -kv[1]))
    lines.append(f"- Tier composition: {tc_txt}.")
    lines.append(f"- Comments fetched (our coverage, not YouTube's counter): "
                 f"{s['comments_fetched']:,} rows across the channel's videos; "
                 f"{s['comments_disabled']} videos have comments disabled.")
    ov = gap_info
    non_blackout = ov[~((ov["start"] == BLACKOUT[0]) & (ov["end"] == BLACKOUT[1]))] if len(ov) else ov
    blackout_hit = len(ov) and ((ov["start"] == BLACKOUT[0]) & (ov["end"] == BLACKOUT[1])).any()
    if blackout_hit:
        lines.append(f"- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 "
                     f"UTC) falls inside this channel's tracked window** and is masked out of "
                     f"the growth/velocity figures above.")
    else:
        lines.append("- This channel's tracked window does not overlap the 207-hour August "
                     "blackout (it was onboarded after it, or the window check found no "
                     "overlap).")
    if len(non_blackout):
        lines.append(f"- {len(non_blackout)} further flagged low-coverage run(s) from "
                     f"`coverage_gaps.csv` overlap this channel's window, totalling "
                     f"{non_blackout['clipped_hours'].sum():.0f}h (mostly the May/June "
                     f"collector ramp-up).")
    else:
        lines.append("- No other flagged low-coverage runs overlap this channel's window "
                     "besides the blackout noted above.")
    extra = DATA_QUALITY_EXTRA.get(slug)
    if extra:
        lines.append(f"\n{extra}\n")
    lines.append("")

    # -------------------------------------------------- 7. Anomalies
    lines.append("## 7. Anomalies and open questions\n")
    items = ANOMALIES.get(slug, [])
    if not items:
        lines.append("No anomaly survived the within-channel robust-z screen at |z|>3.5, and "
                     "nothing in the editorial-history or coverage figures stood out beyond "
                     "the corpus-wide patterns documented in BATCH1_NOTES.md.\n")
    else:
        for i, (head, conf, text) in enumerate(items, 1):
            lines.append(f"**{i}. {head}** — confidence: {conf}\n")
            lines.append(f"{text}\n")

    # -------------------------------------------------- 8. Kurzfassung
    lines.append("## 8. Kurzfassung (German)\n")
    lines.append(KURZFASSUNG.get(slug, "_(kein kiosk-taugliches Ergebnis für diesen Kanal)_"))
    lines.append("")

    return "\n".join(lines)


def main():
    corpus = load_corpus()
    cprof = corpus_title_profile(corpus)
    print(f"corpus title profile: n={cprof['n']}")

    for slug in SLUGS:
        print(f"--- {slug} ---")
        pack = channel_pack(slug, corpus, script=SCRIPT)
        s = pack["stats"]
        cid = corpus.feats[corpus.feats["slug"] == slug]["channel_id"].iloc[0]
        vids_ch = corpus.vids[corpus.vids["channel_id"] == cid]
        ids = set(vids_ch["id"])
        canon = _canon_titles(corpus, ids)
        tprof = title_profile(canon["title"])

        window_end = corpus.vs_small["observed_at"].max()
        ov = gaps_hitting(s["tracked_since"], window_end, corpus.gaps)

        ls_fig = None
        if slug in LIVESTREAM_FIGURE_SLUGS:
            ls_fig, counts = fig_livestream_split(slug, s["handle"], corpus, SCRIPT)

        md = render_markdown(slug, pack, tprof, cprof, ov, ls_fig)
        outdir = OUT / slug
        outdir.mkdir(parents=True, exist_ok=True)
        (outdir / "README.md").write_text(md, encoding="utf-8")
        print(f"wrote {outdir / 'README.md'} ({len(md)} chars)")


if __name__ == "__main__":
    main()
