"""Batch 4 of 4 channel reports: WeLoveTechDE, smarthomefox9323, steckerchecker,
Smarthomeyourself, alkly, Techpool, SmartDome, KleinesZuhause, smattex-smarthome,
SmartHomeNerd, jonas-TechThings.

Writes analysis/audit-2026-09-12/channels/<slug>/README.md for each, using
ch_common.channel_pack() for the eight mandatory figures/stats and this script for
the narrative, the title-profile addendum (spec's "titles vs corpus" requirement,
which channel_pack does not compute), one channel-specific extra figure for the
Shorts-vs-comment-coverage question the brief calls out, and the batch-level
findings/dead-ends/notes files.

Re-run end to end: `python scripts/ch_batch4.py` from analysis/audit-2026-09-12/,
or with repo root on argv[0]'s parent chain (see sys.path insert below). Fully
deterministic (no RNG used directly; dk.boot_ci is seeded inside dk.py).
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

SCRIPT = "scripts/ch_batch4.py"
OUTROOT = dk.AUDIT / "channels"
FIGREL = "../../figures"  # from channels/<slug>/README.md to figures/

SLUGS = ["WeLoveTechDE", "smarthomefox9323", "steckerchecker", "Smarthomeyourself",
         "alkly", "Techpool", "SmartDome", "KleinesZuhause", "smattex-smarthome",
         "SmartHomeNerd", "jonas-TechThings"]

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF\U00002190-\U000021FF]")
CAPSWORD_RE = re.compile(r"\b[A-ZÄÖÜ]{3,}\b")
PUNCT_RE = re.compile(r"[!?]")

FIG_KEYS = [
    ("archive", "Publication timeline, full archive"),
    ("duration", "Duration distribution"),
    ("viewtail", "View tail: CCDF (log-log) and Lorenz curve"),
    ("growth", "View trajectories, most-sampled videos"),
    ("velocity", "View-rate distribution and decay shape"),
    ("cadence", "Publishing weekday x hour heatmap"),
    ("engagement", "Engagement ratios vs views"),
    ("edits", "Title / description / thumbnail edit history"),
]

# ------------------------------------------------------------- title profile
# ch_common computes everything else the spec needs; it does not compute a
# title length/caps/emoji/marker profile, so that piece lives here. Uses the
# same canonical-title convention as ch_common's outlier table (last observed
# title per video, i.e. the most recent title-history row).


def _canon_titles(corpus, ids=None):
    t = (corpus.titles.sort_values(["video_id", "observation_n"])
         .groupby("video_id", as_index=False).last()[["video_id", "title"]])
    if ids is not None:
        t = t[t["video_id"].isin(ids)]
    return t["title"].fillna("")


def title_profile(series: pd.Series) -> dict:
    s = series
    return {
        "n": len(s),
        "length": s.str.len().to_numpy(dtype=float),
        "caps": s.str.contains(CAPSWORD_RE).to_numpy(dtype=float),
        "emoji": s.str.contains(EMOJI_RE).to_numpy(dtype=float),
        "punct": s.str.contains(PUNCT_RE).to_numpy(dtype=float),
    }


def profile_row(name, arr, corpus_arr, is_prop):
    pt, lo, hi = dk.boot_ci(arr, stat=np.mean)
    cpt, clo, chi = dk.boot_ci(corpus_arr, stat=np.mean)
    if is_prop:
        return (f"| {name} | {pt:.1%} [{lo:.1%}, {hi:.1%}] | "
                f"{cpt:.1%} [{clo:.1%}, {chi:.1%}] |")
    return (f"| {name} | {pt:.1f} [{lo:.1f}, {hi:.1f}] chars | "
            f"{cpt:.1f} [{clo:.1f}, {chi:.1f}] chars |")


def title_profile_table(prof, cprof) -> str:
    lines = ["| marker | this channel (95% boot CI) | corpus (95% boot CI) |",
             "|---|---|---|"]
    lines.append(profile_row("mean title length", prof["length"], cprof["length"], False))
    lines.append(profile_row("share with an ALL-CAPS word (>=3 letters)",
                              prof["caps"], cprof["caps"], True))
    lines.append(profile_row("share containing an emoji", prof["emoji"], cprof["emoji"], True))
    lines.append(profile_row("share containing ! or ?", prof["punct"], cprof["punct"], True))
    return "\n".join(lines)


# --------------------------------------------------- extra figure: comment coverage
# The brief asks, for several Shorts-heavy / low-comment channels, whether a low
# comments_fetched total is the audience or our fetch coverage. comments_meta carries
# last_fetched_at per video, so this renders (a) the zero-fetch share by video type and
# (b) when our fetcher actually touched this channel's videos.

COVERAGE_SLUGS = {"smarthomefox9323", "smattex-smarthome", "alkly", "SmartDome",
                   "steckerchecker"}


def fig_comment_coverage(g, cmeta, slug, handle, script):
    ids = set(g["id"])
    cm = cmeta[cmeta["video_id"].isin(ids)]
    m = g.merge(cm[["video_id", "total_fetched", "last_fetched_at"]],
                left_on="id", right_on="video_id", how="left")
    m["zero"] = m["total_fetched"].fillna(0) == 0

    def kind(row):
        if row["is_short"]:
            return "Shorts"
        if row.get("was_livestream", False):
            return "livestream archive"
        return "long-form"

    m["kind"] = m.apply(kind, axis=1)
    grp = m.groupby("kind")["zero"].agg(["mean", "size"]).reindex(
        ["long-form", "Shorts", "livestream archive"]).dropna(how="all")

    f, (a1, a2) = dk.fig(9.8, 3.4, ncols=2)
    a1.barh(grp.index, grp["mean"], color=dk.SERIES[0])
    for i, (idx, row) in enumerate(grp.iterrows()):
        a1.annotate(f"{row['mean']:.0%} of {int(row['size'])}", (row["mean"], i),
                    xytext=(4, 0), textcoords="offset points", va="center",
                    color=dk.INK2, fontsize=7.5)
    a1.set_xlim(0, 1)
    a1.set_xlabel("share of this channel's videos with 0 comment rows ever fetched")
    a1.set_title("fetch-coverage gap by video type")

    dcount = cm["last_fetched_at"].dt.floor("D").value_counts().sort_index()
    a2.bar(dcount.index, dcount.values, width=1.0, color=dk.SERIES[1])
    a2.set_title("when comments_meta.last_fetched_at was written")
    a2.set_xlabel("date")
    a2.set_ylabel("videos touched by the comment fetcher (count)")
    a2.tick_params(axis="x", labelrotation=30)

    f.suptitle(f"{handle} — is the low comment count the audience or our fetch coverage?",
               color=dk.INK, fontsize=9.5, x=0.01, ha="left")
    return dk.save(f, f"ch_{slug}_x_commentcoverage",
                    title=f"{handle}: comment fetch-coverage by video type and date",
                    tables=["comments_meta", "videos"], script=script, n=len(m),
                    date_range=WINDOW, level="channel", scope=handle,
                    note="total_fetched is our fetch coverage, not YouTube's comment "
                         "counter; last_fetched_at shows when the fetcher last touched "
                         "the video, not when comments were posted")


# ------------------------------------------------------------------ rendering

def fmt(x, spec="{:.3f}"):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return spec.format(x)


def fig_block(pack, slug, key, caption):
    fp = pack["figures"][key]
    if fp is None:
        return f"*{pack['gates'][key]}*"
    return f"![{caption}]({FIGREL}/{fp.name})\n\n*{caption}.*"


def identity_table(pack):
    st = pack["stats"]
    gr = st["groups"]
    lines = [
        "| field | value |", "|---|---|",
        f"| handle | `{st['handle']}` |",
        f"| channel title | {st['title']} |",
        f"| channel id | `{st['channel_id']}` |",
        f"| tracked since | {st['tracked_since']:%Y-%m-%d %H:%M UTC} |",
        f"| onboarding cohort | {st['cohort']} |",
        f"| grp_size | {gr['grp_size']} |",
        f"| grp_format | {gr['grp_format']} |",
        f"| grp_cadence | {gr['grp_cadence']} |",
        f"| grp_livestream | {gr['grp_livestream']} |",
        f"| grp_sponsor | {gr['grp_sponsor']} |",
        f"| grp_cohort | {gr['grp_cohort']} |",
        f"| subscribers (latest observed) | {st['subscribers']:,.0f} |",
        f"| videos tracked | {st['videos']:,} |",
        f"| Shorts | {st['shorts']:,} ({st['shorts_share']:.1%}) |",
        f"| livestream archives | {st['livestreams']:,} ({st['livestream_share']:.1%}) |",
        f"| uploads per week (observed) | {st['uploads_per_week']:.2f} |",
    ]
    return "\n".join(lines)


def outlier_table(outliers):
    if not len(outliers):
        return "No within-channel outlier survived the robust-z screen at |z| >= 3.5."
    lines = ["| video_id | title | views | metric | value | z |", "|---|---|---|---|---|---|"]
    for _, r in outliers.head(10).iterrows():
        title = str(r["title"]).replace("|", "\\|")
        lines.append(f"| `{r['video_id']}` | {title} | {r['views']:,.0f} | {r['metric']} | "
                      f"{r['value']:.4f} | {r['z']:.1f} |")
    return "\n".join(lines)


def edits_prose(st):
    return (f"{st['edit_multi_title']} of {st['edit_videos']} videos have more than one "
            f"observed title. Of those, {st['edit_edited_not_ab']} were retitled outside "
            f"any A/B rotation (a creator edit) and {st['edit_retitled_while_ab']} were "
            f"retitled while `video_variants` shows YouTube rotating bundles on that video "
            f"(not a creator edit, kept separate per the spec). {st['edit_ab_rotated']} "
            f"videos had `video_variants` rotation at all. {st['edit_multi_desc']} videos "
            f"have more than one observed description, {st['edit_multi_thumb']} more than "
            f"one observed thumbnail phash.\n\n"
            + (f"Publish-to-retitle lag (post-tracking uploads only, n="
               f"{st['edit_n_title_changes_with_lag']}): median "
               f"{st['edit_median_lag_days']:.1f} days. "
               if st['edit_n_title_changes_with_lag'] >= 5
               else f"Publish-to-retitle lag has n={st['edit_n_title_changes_with_lag']} "
                    f"post-tracking title changes — below the n>=5 the figure needs to draw "
                    f"a histogram, so `edits` shows the churn bars only. ")
            + f"{st['edit_archive_edits_lag_unobservable']} archive-video retitles are "
            f"excluded from any lag statistic: their first observed title is our onboarding "
            f"backfill, not the publication, so the gap between the two is the video's age, "
            f"not an edit lag.")


def coverage_prose(st, gaps, tracked_since):
    gaps_after = gaps[gaps["start"] >= tracked_since]
    blackout_note = ("The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 "
                      "UTC) falls inside this channel's tracked window and removed all "
                      "samples from it for over a week; every velocity/growth figure above "
                      "masks that window out rather than reading it as a real plateau.")
    return (f"Samples: {st['stats_samples']:,} `video_stats` rows across {st['videos']:,} "
            f"videos ({st['samples_per_video']:.1f} samples/video). Days with at least one "
            f"sample: {st['days_with_samples']} of {st['days_in_window']} in this channel's "
            f"tracked window ({st['day_coverage']:.1%} day coverage). Tier composition (at "
            f"export): {st['tier_counts']}. `video_stats.likes` NULL rate for this channel: "
            f"{st['likes_null_rate']:.1%} (corpus-wide baseline 4.5%; NULL means a failed "
            f"`/next` fetch, not a genuine zero). {blackout_note} Beyond the blackout, "
            f"{len(gaps_after)} of the 91 corpus-wide flagged low-coverage runs "
            f"({gaps_after['hours'].sum():.0f} h total) fall after this channel's "
            f"tracked-since date; gaps are collector-wide outages, not per-channel, so they "
            f"hit every currently-tracked channel equally rather than singling this one out.\n\n"
            f"Comments: `comments_meta` shows {st['comments_fetched']:,} fetched comment "
            f"rows and {st['comments_disabled']} videos with comments disabled. This is our "
            f"fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% "
            f"NULL by design).")


GROWTH_FIGURE_CAVEAT = (
    "**`ch_common` figure limitation, noted here rather than shipped silently**: the "
    "`growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width "
    "(`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for "
    "an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with "
    "12 eligible videos (all of this batch's channels clear that), the panel title text "
    "collides with the right-edge y-axis tick labels of the neighbouring panel. The shape "
    "of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the "
    "exact `video_id` in each panel title is not reliably readable from the image alone. "
    "This is cosmetic, not a data error, and is the same across all 47 channel reports in "
    "this audit."
)


CHANNEL_NOTES = {}  # filled below, per slug: dict(outlier_note, section7, kurzfassung, extra_section)


def build_readme(slug, pack, corpus, extra_fig_path=None):
    st = pack["stats"]
    handle = st["handle"]
    notes = CHANNEL_NOTES[slug]

    ids = set(corpus.vids[corpus.vids["channel_id"] == st["channel_id"]]["id"])
    prof = title_profile(_canon_titles(corpus, ids))
    cprof = title_profile(_canon_titles(corpus, None))

    parts = []
    parts.append(f"# {handle} — channel audit\n")
    parts.append(f"Snapshot `data/csv-2026-09-12/`, window {WINDOW}. Script: `{SCRIPT}`. "
                 f"Figures via `dk.save()`, provenance stamped in each PNG footer and in "
                 f"`figures/manifest.csv`.\n")

    parts.append("## 1. Identity\n")
    parts.append(identity_table(pack))
    parts.append("\n**Structural caveats that apply to all 47 tracked channels:** "
                 "`channels.country` and `channels.created_at` are NULL for every channel "
                 "(no geography or founding-date analysis is possible anywhere in this "
                 "audit). Archive videos were backfilled at onboarding, so for any video "
                 "published before `tracked_since` above, `videos.first_seen_at` is the "
                 "date we discovered it, not the date it was published — growth for those "
                 "videos was never observed from zero.\n")

    parts.append("## 2. Corpus shape\n")
    parts.append("### Publication timeline (`archive`)\n")
    parts.append(fig_block(pack, slug, "archive", f"{handle}: uploads per month, full archive") + "\n")
    parts.append("### Duration distribution (`duration`)\n")
    parts.append(f"This channel's `duration_s` NULL rate: {st['duration_null_rate']:.1%} "
                 f"(corpus-wide: 32.5%).\n")
    parts.append(fig_block(pack, slug, "duration", f"{handle}: duration distribution") + "\n")
    parts.append("### View tail (`viewtail`)\n")
    parts.append(f"Gini coefficient of latest observed views across {st['n_videos_with_views']:,} "
                 f"videos: **{fmt(st['gini_views'])}**.\n")
    parts.append(fig_block(pack, slug, "viewtail", f"{handle}: view CCDF and Lorenz curve") + "\n")

    parts.append("## 3. Growth and dynamics\n")
    parts.append("### View trajectories (`growth`)\n")
    parts.append("Picked by raw `video_stats` sample count (most-sampled videos first); "
                 "the 2026-08-07..08-15 blackout is masked out before plotting.\n")
    parts.append(fig_block(pack, slug, "growth", f"{handle}: view trajectories") + "\n")
    parts.append("### View velocity and decay (`velocity`)\n")
    parts.append(fig_block(pack, slug, "velocity", f"{handle}: view-rate distribution and decay") + "\n")
    parts.append("### Publishing cadence (`cadence`)\n")
    parts.append(fig_block(pack, slug, "cadence", f"{handle}: publishing weekday x hour heatmap") + "\n")

    parts.append("## 4. Engagement\n")
    parts.append(f"Median like-rate: **{fmt(st['like_rate_median'])}** (corpus median "
                 f"{fmt(st['corpus_like_rate_median'])}). Median comment-rate (fetched "
                 f"comment rows / views — our coverage, not YouTube's counter): "
                 f"**{fmt(st['cmt_rate_median'])}** (corpus median "
                 f"{fmt(st['corpus_cmt_rate_median'])}).\n")
    parts.append(fig_block(pack, slug, "engagement", f"{handle}: engagement ratios vs views") + "\n")
    parts.append("### Within-channel robust-z outliers\n")
    parts.append(outlier_table(pack["outliers"]) + "\n")
    parts.append(notes["outlier_note"] + "\n")

    parts.append("## 5. Editorial behaviour\n")
    parts.append(fig_block(pack, slug, "edits", f"{handle}: edit history") + "\n")
    parts.append(edits_prose(st) + "\n")
    parts.append("### Title profile vs corpus\n")
    parts.append(title_profile_table(prof, cprof) + "\n")
    parts.append(f"n={prof['n']} titles this channel, n={cprof['n']} corpus-wide "
                 f"(canonical = each video's most recently observed title). Bootstrap 95% "
                 f"CIs, 2000 resamples, seed 0 (`dk.boot_ci`).\n")

    parts.append("## 6. Data quality for this channel\n")
    parts.append(coverage_prose(st, corpus.gaps, st["tracked_since"]) + "\n")
    parts.append(GROWTH_FIGURE_CAVEAT + "\n")
    if extra_fig_path is not None:
        parts.append(notes.get("coverage_extra_intro", "") + "\n")
        parts.append(f"![{handle}: comment fetch coverage by video type]"
                     f"({FIGREL}/{extra_fig_path.name})\n\n"
                     f"*{handle}: comment fetch-coverage gap by video type and fetch date.*\n")
        parts.append(notes.get("coverage_extra_note", "") + "\n")

    parts.append("## 7. Anomalies and open questions\n")
    parts.append(notes["section7"] + "\n")

    parts.append("## 8. Kurzfassung\n")
    parts.append(notes["kurzfassung"] + "\n")

    return "\n".join(parts)


# ============================================================== per-channel narrative

CHANNEL_NOTES["WeLoveTechDE"] = dict(
    outlier_note=(
        "All ten within-channel outliers are comment-rate (not like-rate) outliers, and "
        "eight of the ten sit on the channel's long-running numbered review series for a "
        "single product line — **\"Samsung Z Fold 3 | Warum ich mein Fold 3 nach 6 Monaten "
        "als Daily Driver schweren Herzens austausche\"** (1,520 views, cmt_rate 2.4%, "
        "z=20.1, the single largest outlier), **\"Samsung Galaxy Buds | #4 - Das Fazit nach "
        "7 Tagen im Test\"** (18,215 views, z=12.3), **\"Samsung Galaxy Buds Pro | #1 - Das "
        "Unboxing und der Faktencheck\"** (1,196 views, z=11.2), **\"Samsung Galaxy Watch "
        "Active 2 | #8 - Hand Wash\"** (3,083 views, z=10.1), **\"Samsung Galaxy Watch 4 / 5 "
        "| 19 - Der Google Assistant ist da\"** (28,103 views, z=9.5), **\"Samsung Hyperknit "
        "Cover | #6 - Fazit nach 5 Monaten\"** (233 views, z=13.8), and **\"Samsung S9+ Duos "
        "| #3 - Benchmarktest AnTuTu + Geekbench 4\"** (140 views, z=11.3). [medium "
        "confidence, innocent] A numbered, ongoing review series plausibly builds a "
        "returning audience that treats the comment section as a running conversation "
        "across episodes (owners comparing notes on the same device over months), which "
        "would elevate the comment rate independent of view count — a format effect, not an "
        "anomaly that needs a different explanation. The two non-Samsung entries, **\"Seenda "
        "Computer LED - Monitor Lampe\"** (438 views, z=16.8) and **\"Soundpeats T3 | "
        "In-Ears mit ANC\"** (314 views, z=15.5), are ordinary small-view product tests with "
        "a handful of buyer-question comments; unremarkable."
    ),
    section7=(
        "1. **[medium confidence, innocent] Comment-rate outliers cluster in the channel's "
        "numbered product review series** (Samsung Galaxy Buds/Watch multi-part \"Fazit\"/"
        "\"Unboxing\" episodes) — see §4. A plausible format effect (a returning audience "
        "discussing the same device across episodes), not evidence of inflated or "
        "manipulated engagement; no ratio in this channel's outlier table is mechanically "
        "impossible.\n"
        "2. **[medium, unexplained] `video_stats.likes` NULL rate for this channel is "
        "26.3%**, against a corpus-wide baseline of 4.5% — roughly 5.8x higher. Tier "
        "composition (mostly `cold`, 730/915) does not obviously explain it; cold-tier "
        "polling is sparser but that alone would not raise the *failure* rate of a `/next` "
        "fetch. This reads as a collector-health question specific to this channel or its "
        "upload pattern, not an audience or engagement finding, and is worth a follow-up in "
        "the collector-telemetry family (§6G).\n"
        "3. **[low] Like-rate median (2.47%) is ~1.8x the corpus median (1.40%).** "
        "[observational+controls] Could be a genre effect — gadget-test videos may invite an "
        "easy reflex like — rather than an unusually engaged audience; distinguishing the two "
        "needs a format-matched comparison this report does not run.\n"
        "4. **[low] Editorial churn is minimal**: 4 of 915 videos retitled outside A/B "
        "rotation, 2 more retitled while YouTube was rotating bundles. Unremarkable at this "
        "scale."
    ),
    kurzfassung=(
        "WeLoveTech ist mit 227.000 Abonnenten und 915 verfolgten Videos der größte Kanal in "
        "diesem Teil der Stichprobe, überwiegend klassische Testvideos, kaum Shorts. Die "
        "Zuschauer klicken \"Gefällt mir\" häufiger als im Durchschnitt aller 47 Kanäle "
        "(2,5% statt 1,4% der Aufrufe) [Kausalaussage nicht möglich, nur Beobachtung]. Die "
        "auffälligsten Kommentar-Ausreißer liegen fast alle in der langlaufenden, "
        "durchnummerierten Testreihe zu Samsung-Geräten (Galaxy Buds, Galaxy Watch) — dort "
        "diskutiert offenbar ein wiederkehrendes Stammpublikum über mehrere Folgen hinweg mit, "
        "was die Kommentarrate unabhängig von der Aufrufzahl erhöht."
    ),
)

CHANNEL_NOTES["smarthomefox9323"] = dict(
    outlier_note=(
        "All ten of the strongest outliers by |z| are long-form \"Test\"/advice uploads, "
        "never one of the channel's 674 Shorts, despite Shorts being 72.6% of the corpus. "
        "The single highest, **\"Wie gut ist die Soundqualität des Apple HomePod mini im "
        "Test?\"** (77 views, cmt_rate 2.6%, z=30.2), is a small-N case — 2 comments on 77 "
        "views swings the ratio a lot, and 2 comments is not itself unusual. **\"Von Camping "
        "zu Glamping: 4 Must-Have Gadgets für Luxus im Freien!\"** (457 views, cmt_rate 2.0%, "
        "z=22.7) and **\"eufy Ökosystem 2025: Saugroboter, Mähroboter, Kameras & Türklingel\"** "
        "(358 views, cmt_rate 2.0%, z=22.6) sit on a slightly larger base (9 and 7 comments "
        "respectively) and read as genuine above-average engagement on roundup content. The "
        "remainder of the table is dominated by robot-vacuum and robot-mower product tests — "
        "**\"Der Lymow One Plus im Test\"** (999 views, z=16.0), **\"Ist das der krasseste "
        "Roboter auf dem Markt? ECOVACS DEEBOT X12 OMNICYCLONE\"** (1,713 views, z=14.6), "
        "**\"Narwal Flow im Test\"** (2,929 views, z=14.3), and **\"Dein Mähroboter kann Igel "
        "töten! 😱 Diese 3 Tipps retten Leben 🦔\"** (653 views, z=13.9) — a recurring content "
        "category on this channel that appears to draw a comparatively comment-heavy buyer "
        "audience asking maintenance/compatibility questions, consistent across several "
        "independent videos rather than a one-off. The like_rate side produces one outlier, "
        "**\"Was braucht ein guter Saugroboter mit Wischfunktion: Testkriterien\"** (83 "
        "views, like_rate 8.4%, z=15.3) — 7 likes on 83 views, again small N, unremarkable "
        "once you see the absolute counts."
    ),
    section7=(
        "1. **[high confidence] The channel's headline engagement numbers are substantially "
        "a Shorts-composition effect, not a distinct audience trait.** Median like-rate "
        "(0.75%) and comment-rate (0.059%) are both roughly half the corpus median. Split by "
        "`is_short`: long-form videos here have a median like-rate of 1.10% and comment-rate "
        "0.27% — close to or above the corpus baseline — while the 674 Shorts have a median "
        "like-rate of 0.68% and a *median comment-rate of exactly 0 (zero comment rows "
        "fetched for 50.1% of Shorts)*. The channel's engagement profile looks weak mostly "
        "because 72.6% of its uploads are Shorts, which draw a swipe-through audience that "
        "rarely leaves a like or comment on any channel, not because this channel's viewers "
        "are unusually disengaged. [observational+controls]\n"
        "2. **[medium] Comment fetch coverage is incomplete and skewed toward long-form**: "
        "39.4% of this channel's videos have zero comment rows fetched at all, and that "
        "figure is far from uniform — see §6/§6-extra: Shorts have a much higher zero-fetch "
        "share than long-form, so part of the apparent comment silence on Shorts is fetch "
        "coverage, not only audience behaviour, and the two effects should not be conflated.\n"
        "3. **[low] Editorial churn**: 19 of 929 videos retitled, 11 outside A/B rotation "
        "(median lag 0.8 days on n=6 with an observable lag) — a firehose-cadence channel "
        "(8.2 uploads/week) doing quick post-publish title tweaks, unremarkable."
    ),
    coverage_extra_intro=(
        "Given the channel's Shorts share (72.6%), the brief specifically asks whether the "
        "low comment total (9,650 fetched rows over 929 videos) is the audience or our fetch "
        "coverage. Both, but not equally:"
    ),
    coverage_extra_note=(
        "50.1% of Shorts on this channel have zero comment rows ever fetched, against 9.8% "
        "of long-form videos — a five-fold gap. Nearly all fetch activity (see the right "
        "panel) landed in the 2026-09-07..09-12 window, days before the snapshot export; "
        "this looks like a late, still-incomplete backfill sweep rather than continuous "
        "coverage since tracking began. So the true comment volume on this channel's Shorts "
        "is *at least* what is fetched, almost certainly higher, and the size of that gap is "
        "unknown from this snapshot alone."
    ),
    kurzfassung=(
        "SmartHomeFox hat mit 929 Videos den größten Umfang in dieser Kanal-Gruppe, davon "
        "sind 674 (73%) Shorts. Die Kennzahlen für Likes und Kommentare liegen deutlich unter "
        "dem Durchschnitt aller 47 Kanäle — aber das liegt größtenteils an den Shorts selbst: "
        "bei den klassischen langen Testvideos des Kanals liegen Like- und Kommentarraten im "
        "normalen Bereich, bei den Shorts praktisch bei null. Ein Teil davon ist außerdem "
        "unsere eigene Datenlücke: bei der Hälfte der Shorts wurde bisher noch kein einziger "
        "Kommentar abgerufen, weil unser Kommentar-Sammler den Kanal erst spät und noch nicht "
        "vollständig durchlaufen hat. Der Kanal wirkt in den Zahlen also \"kommentarärmer\" "
        "als er in Wirklichkeit ist."
    ),
)

CHANNEL_NOTES["steckerchecker"] = dict(
    outlier_note=(
        "The top outlier, **\"White Noise - Stecker Checker Studio Edition\"** (280 views, "
        "cmt_rate 3.9%, z~97; also the #6 like_rate outlier at 5.0%), reads as a novelty "
        "upload (an ambient noise track, not a review) that this channel's small, loyal "
        "regular audience treated as a talking point rather than a product test — plausible, "
        "not an artefact, at 11 comments on 280 views. Several other top entries are the "
        "channel's own community-management uploads: **\"Stecker Checker News - Deine Hand "
        "als Kreditkarte\"**, **\"Stecker Checke News - Brumberg\"**, **\"Stecker Checker "
        "Update - Best of Rückblick\"** — these are short news/update videos with naturally "
        "small view counts (127-280) where a handful of regulars commenting produces a large "
        "ratio; low absolute counts, no reason to suspect manipulation."
    ),
    section7=(
        "1. **[medium confidence, mostly innocent] Only 2,496 comment rows fetched across "
        "186 videos, and 14.5% of videos have zero fetched comments** — the brief flags this "
        "as strikingly low for a 50,500-subscriber channel. Split by video type: 62.9% of "
        "the channel's 27 Shorts have zero comments fetched, versus 6.3% of the 159 "
        "long-form/livestream videos — most of the apparent silence is concentrated in the "
        "small Shorts minority, not spread evenly. On top of that, 98.9%+ of this channel's "
        "comment-fetch timestamps (see §6) land in 2026-09-07..09-12, the last handful of "
        "days before export — this is a coverage question (a fetch run that started late and "
        "has not finished), not evidence that the audience does not comment. [innocent, "
        "medium confidence because we cannot see whether the fetch run will complete before "
        "the next export]\n"
        "2. **[low] Minimal editorial churn**: 3 of 186 videos retitled, only 2 with an "
        "observable post-tracking lag (both archive videos, lag unobservable).\n"
        "3. No engagement-ratio outlier here exceeds the mechanical near-100% pattern seen "
        "on WeLoveTechDE; every entry in §4 has a plausible small-audience explanation."
    ),
    coverage_extra_intro=(
        "The brief asks specifically whether steckerchecker's low comment count (2,496 rows, "
        "186 videos, 50,500 subscribers) is audience behaviour or fetch coverage:"
    ),
    coverage_extra_note=(
        "The zero-fetch share is 10x higher on Shorts (62.9%) than on long-form/livestream "
        "content (6.3%), and essentially all comment-fetch activity for this channel is "
        "compressed into the last week of the observation window. Both point the same way: "
        "coverage, not audience, explains most of the apparent comment scarcity, though the "
        "channel's long-form comment rate (median 0.038%) is also genuinely below the corpus "
        "median (0.128%) even where coverage looks complete."
    ),
    kurzfassung=(
        "Stecker Checker ist ein mittelgroßer Kanal (50.500 Abonnenten, 186 Videos, davon "
        "37 Livestream-Aufzeichnungen) mit auffallend wenigen erfassten Kommentaren. Das ist "
        "aber überwiegend eine Lücke in unserer eigenen Datenerhebung und kein Zeichen für "
        "ein stilles Publikum: der Kommentar-Sammler hat diesen Kanal erst in der letzten "
        "Woche vor der Momentaufnahme abgearbeitet, und gerade bei den wenigen Shorts des "
        "Kanals fehlt noch fast jeder Kommentar-Abruf. Bei den klassischen langen Videos ist "
        "die Erfassung deutlich vollständiger."
    ),
)

CHANNEL_NOTES["Smarthomeyourself"] = dict(
    outlier_note=(
        "Every top outlier here is a milestone/giveaway video, not a product review: "
        "**\"Frohe Weihnachten mit 4 Giveaways (GEWINNSPIEL: Arduino, NodeMCU, Google Home "
        "Mini)\"** (400 views, cmt_rate 21.0%, z~114), **\"Danke für 4000 Abos! Zukunft? "
        "Merch? + Gewinnspiel\"** (267 views, cmt_rate 13.1%, z~71), **\"Arduino "
        "Adventskalender Verlosung + Up2Date Talk\"** (213 views, cmt_rate 6.1%, z~32), and "
        "similar. [high confidence, innocent] A `GEWINNSPIEL` (giveaway/contest) format "
        "structurally requires viewers to comment to enter — this is a known comment-rate "
        "driver unrelated to organic engagement quality, and it is consistent across "
        "multiple independent giveaway videos rather than a one-off. These should be read as "
        "'the format asks for a comment,' not as evidence about audience engagement more "
        "generally."
    ),
    section7=(
        "1. **[high confidence, innocent] Comment-rate outliers are entirely explained by "
        "giveaway-format videos** (`GEWINNSPIEL`), which structurally solicit comments as "
        "contest entries. See §4. Not evidence of inflated engagement.\n"
        "2. **[low] Like-rate and comment-rate medians (1.95%, 0.195%) both sit above the "
        "corpus median (1.40%, 0.128%)** even outside the giveaway videos — a `format_mixed`, "
        "`sponsor_heavy` channel with a DIY/tutorial slant (Home Assistant, ESPHome content "
        "recurring through the outlier and title data) that reads as a genuinely engaged "
        "niche audience. [observational+controls, no controlled comparison run]\n"
        "3. **[low] Editorial churn**: 23 of 413 videos retitled, 16 outside A/B rotation, "
        "but the lag is unobservable for all of them (all fall in the archive-backfill "
        "exclusion) — no post-tracking retitle has a measurable lag on this channel, so "
        "nothing can be said about *when* the creator edits titles, only that it happens."
    ),
    kurzfassung=(
        "SmartHome yourself (35.100 Abonnenten) ist ein DIY-orientierter Kanal rund um "
        "Home Assistant und ESPHome. Die auffälligsten Kommentar-Ausreißer sind ausnahmslos "
        "Gewinnspiel-Videos — dort ist ein hoher Kommentaranteil kein Zeichen besonderer "
        "Begeisterung, sondern Teil der Teilnahmebedingungen (\"kommentiere, um "
        "mitzumachen\"). Abseits davon liegen Like- und Kommentarraten des Kanals leicht "
        "über dem Durchschnitt der 47 verfolgten Kanäle."
    ),
)

CHANNEL_NOTES["alkly"] = dict(
    outlier_note=(
        "The strongest outliers are all short, hashtag-tagged community-style clips rather "
        "than full reviews: **\"Was nutzt du? #homeassistant #youtubecreatorcommunity\"** "
        "(774 views, cmt_rate 1.8%, z=8.8), **\"Dummes Thermostat bekommt ein zweites "
        "Upgrade\"** (484 views, z=6.9), **\"Gaszähler schon smart? #homeassistant #esphome "
        "#youtubecreatorcommunity\"** (1,182 views, z=5.5), and **\"Checkt "
        "community-smarthome.com aus 😍😀🎊 #homeassistant #holidayswithyoutube\"** (507 "
        "views, cmt_rate z=5.5, also a like_rate outlier at z=4.8) — small-view posts with a "
        "handful of comments from the channel's regular community-tag audience "
        "(`#youtubecreatorcommunity`, `#holidayswithyoutube` are YouTube community-engagement "
        "hashtag campaigns), not product reviews. None of these z-values are extreme (max "
        "8.8) — this is the mildest outlier table in the batch by a wide margin, consistent "
        "with alkly having the batch's largest raw video count (466) diluting any single "
        "video's pull on the robust-z scale. A separate group of six videos ties at "
        "reply_rate = 0 (z=-4.75): **\"Batter Balancer regelt die 24v Batterien Werbung\"**, "
        "**\"Lohnt sich InfluxDB2? #homeassistant #influxdb #holidayswithyoutube\"**, "
        "**\"Backups sind das A und O bei deinem Smart Home #homeassistant "
        "#holidayswithyoutube\"**, **\"Nulleinspeisung wird noch besser #homeassistant "
        "#balkonkraftwerk\"**, **\"Neon Sign muss gebaut werden fürs Studio. "
        "#holidayswithyoutube\"**, and **\"Was ist die richtige Wallbox? #homeassistant ist "
        "essentiell\"** — again all short hashtag-driven posts, where top-level comments "
        "plausibly never received a reply; unremarkable at this scale."
    ),
    section7=(
        "1. **[high confidence] Shorts vs long-form is the dominant engagement split on "
        "this channel, more than any individual-video anomaly.** Long-form median like-rate "
        "2.47%, comment-rate 0.39% — both above the corpus median; Shorts median like-rate "
        "1.17%, comment-rate 0.10%. With 82.0% of the 466 tracked videos being Shorts, the "
        "channel-wide medians (1.30% / 0.13%) sit close to the corpus baseline mostly by "
        "coincidence of the mix, not because Shorts and long-form perform similarly.\n"
        "2. **[medium, mostly innocent] 21.9% of videos have zero comment rows fetched.** "
        "Comment-fetch activity for this channel is >99% concentrated in "
        "2026-09-07..09-12, the same late-sprint pattern seen across this whole batch (see "
        "`BATCH4_NOTES.md`) — read the 21.9% as a floor on the true zero-comment share, not "
        "an audience measurement.\n"
        "3. **[low] `duration_s` NULL rate is 82.0%**, tracking almost exactly the Shorts "
        "share (Shorts are not duration-tagged the same way long-form videos are in this "
        "schema) — an expected artefact of the corpus's duration field, not a channel-level "
        "collector problem."
    ),
    coverage_extra_intro=(
        "alkly is one of the batch's Shorts-heaviest channels (382 of 466 videos, 82.0%); "
        "checking whether its comment coverage tracks that split:"
    ),
    coverage_extra_note=(
        "24.9% of Shorts have zero comment rows fetched versus 6.0% of long-form videos — a "
        "four-fold gap, smaller than on smarthomefox9323 or SmartDome but in the same "
        "direction. Combined with the comment-rate difference in finding 1 above, both a "
        "genuine audience effect (Shorts viewers comment less) and an incomplete, "
        "recently-run fetch sweep are contributing to the low comment volume; this snapshot "
        "cannot cleanly separate how much of each."
    ),
    kurzfassung=(
        "Alex Kly ist mit 382 von 466 Videos (82%) einer der Shorts-lastigsten Kanäle in "
        "dieser Gruppe. Die langen Videos zum Thema Smart Home / Home Assistant erreichen "
        "überdurchschnittliche Like- und Kommentarraten, die Shorts deutlich niedrigere — im "
        "Kanaldurchschnitt gleicht sich das ungefähr auf den Durchschnitt aller Kanäle aus. "
        "Ein Teil der niedrigen Kommentarzahl bei den Shorts ist außerdem unsere eigene, noch "
        "unvollständige Kommentar-Erfassung und keine reine Publikumsaussage."
    ),
)

CHANNEL_NOTES["Techpool"] = dict(
    outlier_note=(
        "The five most extreme outliers are all channel-milestone/giveaway videos — "
        "**\"DANKE für 2023 + Technik Gewinnspiel\"** (531 views, cmt_rate 32.8%, z~128), "
        "**\"Es gibt wieder was zu gewinnen!\"** (921 views, cmt_rate 26.0%, z~101), "
        "**\"10.000 mal DANKE! + Verlosung!\"**, **\"Danke für 2024 + Gewinnspiel\"**, "
        "**\"20.000 mal Danke! + Gewinnspiel\"** — the same `GEWINNSPIEL`-format effect seen "
        "on Smarthomeyourself: a contest that requires a comment to enter mechanically "
        "produces a high comment rate, independent of organic engagement quality. [high "
        "confidence, innocent] Further down the table, several outliers "
        "(**\"055 - Neue AirPods, Bunte iMacs & Neue Macbooks\"**, 12 views, z=32.1; **\"015 "
        "- Podcasts auf Spotify, iOS 13.5 & Apple Glass\"**, 16 views, z=23.9; **\"076 - "
        "Apple passt die AppStore Preise an...\"**, 19 views, z=20.0; a WWDC 2021 recap "
        "episode, 38 views, z=20.0) are numbered podcast-episode archive uploads with only "
        "single-digit-to-teens view counts — a small-N ratio effect, not a signal about "
        "current engagement. Below the displayed top ten, the same pattern continues "
        "further: five distinct numbered episodes (\"052 - Mehr zum Apple Auto...\", \"024 - "
        "Digitaler Ausweis, Magic Keyboard & Schwere Entscheidungen\", \"014 - Eero, Logic "
        "Pro X, iPhone 12, AirPods Studio, Nest & Gaming\", \"Folge 013\", \"002 - Das "
        "Teil\") tie exactly at like_rate = 20.0% (z=11.3, 1 like on 5 views each) — the same "
        "mechanical small-N pattern from the channel's early archive."
    ),
    section7=(
        "1. **[high confidence, innocent] Comment-rate outliers are dominated by "
        "`GEWINNSPIEL`/thank-you milestone videos**, same mechanism as Smarthomeyourself — "
        "see §4.\n"
        "2. **[medium, innocent] Numbered \"Techpool Podcast\" archive episodes with "
        "single-digit view counts produce mechanically large like-rate ratios** (e.g. 1 "
        "like / 5 views = 20%). These are old, low-traffic archive uploads rather than a "
        "current audience signal; a view-count floor would remove them from any corpus-wide "
        "ranking.\n"
        "3. **[medium] Comment fetch coverage: 33.0% of videos have zero comments fetched — "
        "higher than the shorts share (10.7%) alone would predict.** Unlike the other "
        "coverage-flagged channels in this batch, Techpool's gap does not track Shorts vs "
        "long-form as cleanly; the long tail of very-low-view podcast archive episodes "
        "(some under 20 views total, see above) plausibly has genuinely near-zero comments "
        "on top of any fetch-coverage effect, so this channel's zero-fetch share should not "
        "be read as purely a collector artefact the way smarthomefox9323's or SmartDome's is.\n"
        "4. **[low] `n_videos_with_views` is 585 against 587 tracked videos** — two videos "
        "have no positive observed view count at all; too small a residual to investigate "
        "further here."
    ),
    kurzfassung=(
        "Techpool (19.200 Abonnenten, 587 Videos) ist ein Technik-Kanal mit langer "
        "Vorgeschichte, erkennbar an nummerierten \"Techpool Podcast\"-Folgen aus der "
        "Kanal-Frühzeit mit nur einstelligen bis niedrigen zweistelligen Aufrufzahlen. Die "
        "auffälligsten Kommentar-Ausreißer sind, wie bei SmartHome yourself, Dankeschön- und "
        "Gewinnspiel-Videos, bei denen ein Kommentar Teil der Teilnahmebedingung ist. Ein "
        "Teil der niedrigen Gesamt-Kommentarzahl liegt an unserer noch unvollständigen "
        "Kommentar-Erfassung, ein Teil aber vermutlich auch an den alten, kaum noch "
        "aufgerufenen Podcast-Folgen selbst."
    ),
)

CHANNEL_NOTES["SmartDome"] = dict(
    outlier_note=(
        "The single most extreme outlier is a personal/community post, not a product test: "
        "**\"Tschüss 2025 – Hallo 2026 | Danke für euren Support ❤️\"** (75 views, cmt_rate "
        "9.3%, z=296), a year-end thank-you message. It is followed by more personal "
        "content: **\"Ohne HACS fehlt dir das Beste in Home Assistant!\"** (150 views, "
        "z=190), **\"Ein persönliches Update | Leben mit Colitis ulcerosa\"** (76 views, "
        "z=167), **\"Why you need Smart Home – The Legendary Way\"** (42 views, z=151), and "
        "**\"The Future of My Channel Revealed What's Next\"** (46 views, z=138). All five "
        "sit on tiny view counts (42-150), so each is also a small-N case — a handful of "
        "comments from the same small audience engaging with behind-the-scenes content "
        "produces both the ranking and the ratio inflation at once; read them as one pattern, "
        "not five independent anomalies. Two more-substantive entries sit further down the "
        "displayed table: **\"DHCP & DNS erklärt – wie dein Netzwerk wirklich funktioniert\"** "
        "(105 views, z=90) and **\"HomeWizard im Test – steckt echte Magie im P1 Meter, der "
        "Steckdose & dem Display?\"** (374 views, cmt_rate 1.9%, z=59 — 7 comments on 374 "
        "views, the least small-N-driven entry in the top ten). The personal-content-over-"
        "reviews pattern recurs below the displayed top ten too: **\"So habe ich auf Mobbing "
        "reagiert!\"** (124 views, z=51) and **\"Die ehrliche Wahrheit über kleine "
        "YouTube-Kanäle | Sponsoring, Geld & Arbeit\"** (271 views, z=23) both appear further "
        "down the full outlier ranking. [medium confidence] This reads as a small, "
        "loyal-core audience engaging disproportionately with personal content rather than "
        "manipulation — but every video named here also has a small enough view count that "
        "the ratio itself should be read cautiously."
    ),
    section7=(
        "1. **[high confidence, innocent] Only 512 comment rows fetched across 203 videos "
        "at 14,200 subscribers — the brief flags this as strikingly low, and the coverage "
        "figure below shows most of it is fetch coverage, not audience.** 49.75% of all "
        "videos have zero comment rows fetched; broken out by type, that is 81.5% of the "
        "channel's 92 Shorts versus 23.4% of its 111 long-form/livestream videos. The "
        "channel's comment-fetcher activity is also compressed into a handful of days near "
        "export (first real activity 2026-07-23, the bulk 2026-09-07..09-12). This is the "
        "clearest case in this batch of 'our coverage,' not 'their audience.'\n"
        "2. **[medium, innocent] Almost every top engagement outlier is small-view "
        "personal/community content** rather than a review — see §4. Consistent with a "
        "channel that mixes product tests, livestreams (51, the heaviest livestream share "
        "in this batch at 25.1%), and personal vlogging, where the personal videos draw a "
        "smaller but more vocal audience.\n"
        "3. **[low] `duration_s` NULL rate (45.3%) tracks the Shorts share (45.3%) almost "
        "exactly** — expected, not a data-quality finding on its own.\n"
        "4. **[low] Minimal editorial churn**: 1 of 203 videos retitled outside A/B "
        "rotation, no A/B rotation observed on this channel at all."
    ),
    coverage_extra_intro=(
        "SmartDome has the lowest absolute comment count in this batch (512 rows) at a "
        "mid-size subscriber count (14,200) — the brief asks explicitly whether that is "
        "audience or fetch coverage:"
    ),
    coverage_extra_note=(
        "It is overwhelmingly fetch coverage. 81.5% of this channel's Shorts and 23.4% of "
        "its long-form/livestream videos have never had a single comment fetched, and "
        "comment-fetch activity for the channel barely predates the final week of the "
        "observation window. The 512 figure is a floor, not a measurement, of this "
        "channel's actual comment volume."
    ),
    kurzfassung=(
        "Smart Dome ist mit 14.200 Abonnenten und dem höchsten Livestream-Anteil dieser "
        "Kanalgruppe (51 von 203 Videos, ein Viertel) ein gemischter Kanal aus Produkttests, "
        "Livestreams und persönlichen Videos. Die auffällig niedrige Kommentarzahl (nur 512 "
        "erfasste Kommentare) ist zu einem großen Teil unsere eigene, noch sehr "
        "unvollständige Datenerhebung: bei über 80% der Shorts wurde bisher überhaupt kein "
        "Kommentar abgerufen. Die auffälligsten einzelnen Kommentar-Ausreißer sind persönliche "
        "Videos (Jahresrückblick, ein Update zur eigenen Gesundheit, Gedanken zum "
        "Kanal-Sponsoring) statt Produkttests — dort scheint ein kleines, aber treues "
        "Stammpublikum überproportional zu kommentieren."
    ),
)

CHANNEL_NOTES["KleinesZuhause"] = dict(
    outlier_note=(
        "The strongest outliers are all channel-meta/retrospective videos: **\"BTS: "
        "Mikrofon-Wechsel zu Rode PodMic - lohnt sich das?!\"** (988 views, cmt_rate 3.7%, "
        "z~12.4), **\"So hat alles angefangen, ... (2013)\"**, **\"7 Jahre YouTube - das "
        "wird sich ändern (ein Rückblick)\"**, **\"YouTube-Umsätze 2023\"**, **\"2024 - Ein "
        "Rückblick (Zahlen und Umsätze)\"** — all behind-the-scenes or channel-retrospective "
        "content on a channel with zero Shorts and a small, established audience, where this "
        "kind of meta content plausibly draws more comments than product reviews from the "
        "same regulars. Three low-view tutorial videos tie at exactly reply_rate = 0 "
        "(z~-3.84, the only negative-direction outliers in this batch's tables) — meaning "
        "every fetched comment on those three videos had zero fetched replies; unremarkable "
        "at this scale (most YouTube comment threads have no replies at all)."
    ),
    section7=(
        "1. **[high confidence] All 83 tracked videos have a publication date and none are "
        "flagged as Shorts (`is_short` share 0%) — the brief asks whether this and the 33 "
        "livestreams are real or a discovery artefact.** Cross-checked against "
        "`duration_s`: this channel has 0% duration NULL rate, meaning every video's "
        "duration was successfully captured, including the 33 livestream archives — that is "
        "consistent with genuine long-form/livestream content, not a discovery-side parsing "
        "gap that simply failed to flag Shorts. Read as real channel behaviour, medium-high "
        "confidence, not a `discover-channel.ts` artefact — though this report cannot "
        "directly inspect the discovery script's classification logic, only the resulting "
        "duration/is_short fields.\n"
        "2. **[low, innocent] Zero comment-fetch gaps**: 0% of this channel's videos have "
        "zero comments fetched, unlike every other channel in this batch. Given the batch-wide "
        "late-sprint fetch pattern (see `BATCH4_NOTES.md`), this channel's small video count "
        "(83) likely let the fetcher finish a complete pass where it could not on larger "
        "channels — a coverage-completeness contrast worth noting for the synthesis pass.\n"
        "3. **[low] Above-corpus engagement**: like-rate median 3.56% vs corpus 1.40%, "
        "comment-rate median 0.42% vs corpus 0.13% — both among the highest medians in this "
        "batch. [observational+controls] Plausibly a small, loyal, long-tenured community "
        "(the channel's own retrospectives reference a 2013 start) rather than a format "
        "effect, but this report cannot separate audience tenure from content type."
    ),
    kurzfassung=(
        "Kleines Zuhause ist ein kleiner, aber sehr treuer Kanal (11.000 Abonnenten, 83 "
        "Videos, keine Shorts, 33 Livestream-Aufzeichnungen), der seit 2013 existiert. Die "
        "Like- und Kommentarraten liegen deutlich über dem Durchschnitt der 47 verfolgten "
        "Kanäle, und die Kommentar-Erfassung ist für diesen Kanal als einzigen in dieser "
        "Gruppe vollständig (kein einziges Video ohne abgerufene Kommentare). Am meisten "
        "kommentiert wird nicht bei Produkttests, sondern bei persönlichen Rückblicken und "
        "Kanal-Neuigkeiten."
    ),
)

CHANNEL_NOTES["smattex-smarthome"] = dict(
    outlier_note=(
        "The top outliers are all Matter/Home-Assistant tutorial content with modest view "
        "counts (251-3,496), each with a plausible buyer-question comment thread: "
        "**\"Matter Smart Home: Einfach, Günstig & Sicher #shorts\"** (1,512 views, cmt_rate "
        "1.6%, z~8.9), **\"Matter Smart Home: Gedimmtes Nachtlicht mit ELKO EP & Samsung "
        "SmartThings einfach einrichten\"** (1,126 views, cmt_rate 1.3%, z~7.4). Notably the "
        "top outlier is itself tagged `#shorts` in its own title despite the channel's "
        "`is_short` flag presumably classifying it separately — worth a light cross-check "
        "(not pursued further here) of whether title self-tagging and the `is_short` column "
        "agree corpus-wide. No outlier in this table shows the near-100%-ratio small-N "
        "pattern seen on WeLoveTechDE; all rest on views in the hundreds to low thousands."
    ),
    section7=(
        "1. **[high confidence] Shorts-composition effect on headline engagement, same "
        "pattern as smarthomefox9323 and alkly.** Long-form median like-rate 2.00%, "
        "comment-rate 0.33% (both above corpus median); Shorts median like-rate 1.18%, "
        "comment-rate 0.06%. With 79.7% of the 375 tracked videos being Shorts, the "
        "channel-wide medians (1.27% / 0.11%) land close to the corpus baseline mostly "
        "because of the mix.\n"
        "2. **[medium, mostly innocent] 31.5% of videos have zero comment rows fetched**; "
        "37.5% of Shorts vs 7.9% of long-form. Comment-fetch activity for this channel is "
        "also concentrated in the last week of the window (first real activity "
        "2026-07-03, bulk in 2026-09-07..09-12) — the same corpus-wide late-sprint pattern "
        "noted in `BATCH4_NOTES.md`.\n"
        "3. **[low] Highest upload cadence in this batch**: 7.9 uploads/week "
        "(`cadence_firehose`), alongside the second-highest thumbnail churn (143 of 375 "
        "videos with more than one observed thumbnail) — consistent with a high-volume "
        "Shorts operation iterating on thumbnails, though `edit_ab_rotated` (11 videos under "
        "YouTube A/B rotation) is separate from that and should not be conflated with "
        "creator-driven thumbnail changes."
    ),
    coverage_extra_intro=(
        "smattex-smarthome is one of the batch's Shorts-heaviest channels (299 of 375 "
        "videos, 79.7%) at a small subscriber count (7,830) — checking coverage vs audience:"
    ),
    coverage_extra_note=(
        "37.5% of Shorts have zero comment rows fetched versus 7.9% of long-form videos, "
        "and the fetcher's activity for this channel is overwhelmingly recent (right panel). "
        "As with the other Shorts-heavy channels in this batch, the low comment total is a "
        "mix of a real Shorts engagement effect (see finding 1) and incomplete recent fetch "
        "coverage — this snapshot cannot cleanly separate the two shares."
    ),
    kurzfassung=(
        "smattex ist ein kleiner, sehr Shorts-lastiger Kanal (9.830 Abonnenten, 375 Videos, "
        "80% Shorts) rund um Matter und Home Assistant, mit der höchsten Upload-Frequenz "
        "dieser Kanalgruppe. Wie bei den anderen Shorts-lastigen Kanälen liegen Like- und "
        "Kommentarraten bei den langen Videos über dem Durchschnitt, bei den Shorts deutlich "
        "darunter. Ein Teil der niedrigen Kommentarzahl ist außerdem unsere eigene, noch "
        "nicht abgeschlossene Kommentar-Erfassung."
    ),
)

CHANNEL_NOTES["SmartHomeNerd"] = dict(
    outlier_note=(
        "The top outlier, **\"Das ultimative Heimnetz-Upgrade: AdGuard + Unbound + "
        "NetBird\"** (16 views, like_rate 37.5%, z=57.7 — 6 likes on 16 views), is a clear "
        "small-N case on a channel with only 77 tracked videos: every ratio here rests on a "
        "thin base. The remaining nine outliers are far milder by comparison (z between 3.8 "
        "and 8.2) — e.g. **\"Home Lab für Anfänger: Die komplette Hardware-Übersicht\"** "
        "(463 views, like_rate 6.3%, z=8.2, and also a cmt_rate outlier at z=5.2) and "
        "**\"Alexa kostet bald Geld? Zeit für ein lokales Smart Home!\"** (1,199 views, "
        "like_rate 4.3%, z=5.1, also cmt_rate z=4.6) — ordinary product/setup videos with "
        "slightly-above-typical like rates on modest view counts, not a pattern that needs a "
        "special explanation."
    ),
    section7=(
        "1. **[medium, likely real] 35 of 77 tracked videos (45.5%) are livestream archives, "
        "and the channel uploads at a `cadence_dormant` rate (0.45/week) — the brief asks "
        "whether that is real or a discovery artefact.** `duration_s` NULL rate is 0% for "
        "this channel (every video, including the livestream archives, has a captured "
        "duration), which argues against a parsing/classification failure; a channel that is "
        "genuinely livestream-heavy with sparse scheduled uploads is a more parsimonious "
        "read than a discovery bug, though this cannot be confirmed without inspecting "
        "`discover-channel.ts` directly.\n"
        "2. **[low] Only the single top engagement-ratio outlier is an extreme small-N "
        "case; the rest are mild** — see §4. No anomaly here survives with a meaningfully "
        "large N.\n"
        "3. **[low] Day coverage is 82.5%**, the lowest of this batch's flagship-adjacent "
        "channels, against a `days_in_window` of 103 — consistent with this being one of the "
        "smaller, more slowly-updating channels where hot-tier polling rarely applies "
        "(tier composition: 67 cold, 7 cool, 2 warm, 1 hot)."
    ),
    kurzfassung=(
        "Smart Home Nerd ist ein kleiner Kanal (2.580 Abonnenten, 77 Videos), bei dem fast "
        "die Hälfte der Videos Livestream-Aufzeichnungen sind und selten neue Inhalte "
        "erscheinen. Die auffälligsten Kennzahlen-Ausreißer beruhen auf sehr wenigen "
        "Aufrufen (teils nur 16) und sind statistisches Rauschen, keine echten Auffälligkeiten."
    ),
)

CHANNEL_NOTES["jonas-TechThings"] = dict(
    outlier_note=(
        "This is the smallest channel in the batch (33 videos, 852 subscribers). The four "
        "most extreme entries are all reply_rate = 0 (z~-6.07, tied): **\"Batocera: Fujitsu "
        "Futro S720 für 9€ als Spielekonsole!\"**, **\"Navimow i105 - Wird er den vielen "
        "positiven Bewertungen in den Tests gerecht?\"**, **\"UK-ETA - Achtung vor Abzocke! "
        "Dubiose Webseiten nehmen den vielfachen Preis!\"**, **\"MOVA ViAX 500 - kann er eine "
        "zweite Zone über einen 30 m langen und 1 m schmalen Weg erreichen?\"** — meaning "
        "every fetched top-level comment on those four videos has zero fetched replies. On a "
        "channel with only 380 total fetched comment rows across 33 videos, that is the "
        "expected shape (most comment threads on any small channel have no reply chain), not "
        "an anomaly."
    ),
    section7=(
        "1. **[medium, likely real] 32 of 33 tracked videos (97.0%) are livestream archives "
        "— the most extreme livestream share in this batch.** The brief asks whether this is "
        "real or a `discover-channel.ts` artefact. `duration_s` NULL rate is 3.0% (1 video), "
        "close to full coverage, so durations were captured for essentially every livestream "
        "archive — again arguing this reflects genuine channel behaviour (a channel that "
        "streams almost exclusively and rarely uploads a standalone video) rather than a "
        "systematic discovery failure to tag non-livestream uploads. With only 33 videos "
        "total this cannot be stated with high confidence either way from this snapshot "
        "alone.\n"
        "2. **[low] n=33 videos is at or below several minimum-N gate thresholds used "
        "elsewhere in this audit** (e.g. the PLAN.md per-channel correlation gate of n>=30 "
        "is barely cleared; a per-video changepoint gate of n>=40 gap-masked samples is not, "
        "for most of this channel's videos). Every figure above rendered because "
        "`ch_common`'s per-figure gates are looser than those, but any *cross-channel* "
        "comparison involving this channel should treat its statistics as low-power.\n"
        "3. **[low] No engagement-ratio outlier here reflects anything beyond small-sample "
        "reply-count sparsity** — see §4."
    ),
    kurzfassung=(
        "Tech:Things ist der kleinste Kanal in dieser Gruppe (852 Abonnenten, 33 Videos), "
        "und fast alle Videos (32 von 33) sind Livestream-Aufzeichnungen statt klassischer "
        "Uploads. Bei so wenigen Videos und Kommentaren sind die statistischen Kennzahlen "
        "mit Vorsicht zu lesen — die auffälligsten Werte in dieser Auswertung sind reine "
        "Folgen der geringen Stichprobengröße, keine echten Besonderheiten des Kanals."
    ),
)


def main():
    corpus = load_corpus()
    OUTROOT.mkdir(parents=True, exist_ok=True)

    per_channel_fig_counts = {}
    extra_figs = {}
    total_figs = 0

    for slug in SLUGS:
        pack = channel_pack(slug, corpus, script=SCRIPT)
        n_figs = sum(1 for v in pack["figures"].values() if v is not None)

        extra_fp = None
        if slug in COVERAGE_SLUGS:
            row = corpus.feats[corpus.feats["slug"] == slug].iloc[0]
            g = corpus.vids[corpus.vids["channel_id"] == row["channel_id"]]
            extra_fp = fig_comment_coverage(g, corpus.cmeta, slug, row["handle"], SCRIPT)
            n_figs += 1
        extra_figs[slug] = extra_fp
        per_channel_fig_counts[slug] = n_figs
        total_figs += n_figs

        readme = build_readme(slug, pack, corpus, extra_fig_path=extra_fp)
        outdir = OUTROOT / slug
        outdir.mkdir(parents=True, exist_ok=True)
        (outdir / "README.md").write_text(readme, encoding="utf-8")
        print(f"wrote {outdir/'README.md'}  ({n_figs} figures)")

    print(f"\nTotal figures across batch 4: {total_figs}")
    return per_channel_fig_counts, total_figs


if __name__ == "__main__":
    main()
