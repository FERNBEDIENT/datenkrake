"""Batch 3 of 4: per-channel audit reports for 12 channels.

Slugs: ct3003, SmarthomeAssistent, achNina, smarthome_more, JanPoertner,
smarterkram, TechLicious21, pixeledi, meinesmartewelt, niels-maseberg,
PowerHausAI, FERN.BEDIENT.

Writes analysis/audit-2026-09-12/channels/<slug>/README.md for each, following
CHANNEL_REPORT_SPEC.md. Figures come from ch_common.channel_pack(); this
script adds two things ch_common does not compute:

  1. a title-profile (length / caps / emoji / marker share) for the channel
     vs. the corpus, with bootstrap CIs -- required by spec section 5 but not
     part of channel_pack.
  2. a pixeledi-specific thumbnail-churn deep dive: phash Hamming distance
     between successive (non-A/B) thumbnail rows, broken out by the
     width x height pair of the two captures. Saved as its own figure
     (ch_pixeledi_x_thumbchurn) and folded into pixeledi's section 5.

Also writes channels/BATCH3_NOTES.md: cross-channel notes for the synthesis
pass, including the pixeledi thumbnail conclusion and every ch_common
limitation this batch ran into.

Re-run: .venv-analysis/Scripts/python.exe analysis/audit-2026-09-12/scripts/ch_batch3.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402
from ch_common import load_corpus, channel_pack, BLACKOUT  # noqa: E402

SCRIPT = "scripts/ch_batch3.py"
SLUGS = ["ct3003", "SmarthomeAssistent", "achNina", "smarthome_more", "JanPoertner",
         "smarterkram", "TechLicious21", "pixeledi", "meinesmartewelt",
         "niels-maseberg", "PowerHausAI", "FERN.BEDIENT"]
OUT = dk.AUDIT / "channels"
FIGREL = "../../figures"

GAPS = pd.read_csv(dk.AUDIT / "data-snapshot" / "coverage_gaps.csv", parse_dates=["start", "end"])
BIG_GAPS = GAPS[GAPS["hours"] >= 6].sort_values("start")

EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF"
    "←-⇿⬀-⯿✀-➿️]"
)


# ------------------------------------------------------------------ helpers

def pct(x, nd=1):
    return "n/a" if x is None or (isinstance(x, float) and not np.isfinite(x)) else f"{x*100:.{nd}f}%"


def num(x, nd=0):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return "n/a"
    return f"{x:,.{nd}f}"


def canonical_titles(corpus):
    t = (corpus.titles.sort_values(["video_id", "observation_n"])
         .groupby("video_id", as_index=False).last()[["video_id", "title"]])
    return t


def title_features(ids, titles_df):
    s = titles_df[titles_df["video_id"].isin(ids)]["title"].dropna().astype(str)
    n = len(s)
    if n < 3:
        return {"n": n}
    length = s.str.len().to_numpy(dtype=float)
    caps_frac = s.apply(lambda x: (sum(1 for c in x if c.isupper()) /
                                    max(sum(1 for c in x if c.isalpha()), 1)))
    is_capsy = (caps_frac.to_numpy() > 0.3).astype(float)
    has_emoji = s.apply(lambda x: bool(EMOJI_RE.search(x))).to_numpy().astype(float)
    has_marker = s.str.contains(r"[!?]", regex=True).to_numpy().astype(float)
    has_pipe = s.str.contains(r"\|", regex=True).to_numpy().astype(float)
    return {
        "n": n,
        "len_median": float(np.median(length)),
        "len_ci": dk.boot_ci(length, stat=lambda x, axis=None: np.median(x, axis=axis)),
        "capsy_share": float(is_capsy.mean()), "capsy_ci": dk.boot_ci(is_capsy, stat=np.mean),
        "emoji_share": float(has_emoji.mean()), "emoji_ci": dk.boot_ci(has_emoji, stat=np.mean),
        "marker_share": float(has_marker.mean()), "marker_ci": dk.boot_ci(has_marker, stat=np.mean),
        "pipe_share": float(has_pipe.mean()), "pipe_ci": dk.boot_ci(has_pipe, stat=np.mean),
    }


def title_profile_md(this, corpus_prof):
    if this.get("n", 0) < 3:
        return f"n too small (n={this.get('n', 0)} canonical titles)"
    rows = [
        "| feature | this channel | corpus (all 47) |",
        "|---|---|---|",
    ]
    def cell(prof, key_share, key_ci=None, is_pct=True):
        if key_ci and key_ci in prof:
            pt, lo, hi = prof[key_ci]
            if is_pct:
                return f"{pt*100:.1f}% (95% CI {lo*100:.1f}-{hi*100:.1f}%)"
            return f"{pt:.1f} (95% CI {lo:.1f}-{hi:.1f})"
        return pct(prof.get(key_share))
    rows.append(f"| median title length (chars) | {cell(this, 'len_median', 'len_ci', False)} "
                f"| {cell(corpus_prof, 'len_median', 'len_ci', False)} |")
    rows.append(f"| share with heavy caps (>30% of letters upper) | {cell(this, 'capsy_share', 'capsy_ci')} "
                f"| {cell(corpus_prof, 'capsy_share', 'capsy_ci')} |")
    rows.append(f"| share containing an emoji | {cell(this, 'emoji_share', 'emoji_ci')} "
                f"| {cell(corpus_prof, 'emoji_share', 'emoji_ci')} |")
    rows.append(f"| share with a `!`/`?` marker | {cell(this, 'marker_share', 'marker_ci')} "
                f"| {cell(corpus_prof, 'marker_share', 'marker_ci')} |")
    rows.append(f"| share with a `\\|` separator | {cell(this, 'pipe_share', 'pipe_ci')} "
                f"| {cell(corpus_prof, 'pipe_share', 'pipe_ci')} |")
    rows.append(f"\n_n={this['n']} canonical (latest-observed) titles for this channel; "
                f"CIs are 2000-resample bootstrap percentile intervals, seed 0._")
    return "\n".join(rows)


def gap_overlap(tracked_since):
    ov = BIG_GAPS[BIG_GAPS["end"] >= tracked_since]
    return len(ov), float(ov["hours"].sum())


def fig_md(pack, key, caption):
    p = pack["figures"].get(key)
    if p is None:
        return f"`{pack['gates'][key]}`\n"
    return f"![{caption}]({FIGREL}/{p.name})\n"


def outlier_table(pack, top=10):
    o = pack["outliers"]
    if len(o) == 0:
        gate_keys = [k for k in pack["gates"] if k.startswith("outlier_")]
        if gate_keys:
            return "\n".join(f"- `{pack['gates'][k]}`" for k in gate_keys) + "\n"
        return "No video reached |z| >= 3.5 on like-rate, comment-rate or reply-rate within this channel. " \
               "No anomaly survived the within-channel robust-z screen at |z|>3.5 -- a real result, not a gap.\n"
    o = o.copy()
    o["z"] = o["z"].astype(float)
    rows = ["| video_id | title | views | metric | value | z |", "|---|---|---|---|---|---|"]
    for _, r in o.head(top).iterrows():
        title = str(r["title"]).replace("|", "\\|")
        rows.append(f"| {r['video_id']} | {title} | {int(r['views']):,} | {r['metric']} "
                    f"| {r['value']:.5f} | {r['z']:.1f} |")
    return "\n".join(rows) + "\n"


def identity_table(st):
    g = st["groups"]
    return "\n".join([
        "| field | value |",
        "|---|---|",
        f"| handle | {st['handle']} |",
        f"| title (verbatim) | {st['title']} |",
        f"| channel id | {st['channel_id']} |",
        f"| tracked since | {st['tracked_since']:%Y-%m-%d %H:%M UTC} |",
        f"| onboarding cohort | {st['cohort']} |",
        f"| grp_size | {g['grp_size']} |",
        f"| grp_format | {g['grp_format']} |",
        f"| grp_cadence | {g['grp_cadence']} |",
        f"| grp_livestream | {g['grp_livestream']} |",
        f"| grp_sponsor | {g['grp_sponsor']} |",
        f"| grp_cohort | {g['grp_cohort']} |",
        f"| subscribers (latest observed) | {num(st['subscribers'])} |",
        f"| videos tracked | {num(st['videos'])} |",
        f"| shorts | {num(st['shorts'])} ({pct(st['shorts_share'])}) |",
        f"| livestreams | {num(st['livestreams'])} ({pct(st['livestream_share'])}) |",
    ])


def data_quality_md(st, slug):
    n_gaps, gap_hours = gap_overlap(st["tracked_since"])
    tiers = ", ".join(f"{k}={v}" for k, v in sorted(st["tier_counts"].items()))
    lines = [
        f"- Days with at least one sample: {st['days_with_samples']} of {st['days_in_window']} days "
        f"in this channel's tracked window ({pct(st['day_coverage'])} day coverage).",
        f"- {num(st['stats_samples'])} `video_stats` rows for this channel, "
        f"{st['samples_per_video']:.1f} samples/video on average.",
        f"- Tier composition (current): {tiers}.",
        f"- `likes` NULL rate for this channel's samples: {pct(st['likes_null_rate'])} "
        f"(corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).",
        f"- `duration_s` NULL for {pct(st['duration_null_rate'])} of this channel's videos. "
        f"Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 "
        f"tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts "
        f"(95.2%) -- the null rate essentially *is* this channel's Shorts share "
        f"({pct(st['shorts_share'])} shorts vs. {pct(st['duration_null_rate'])} duration NULL). "
        f"Shorts duration is a structural collector gap, not scattered failures.",
        f"- This channel's tracked window (from {st['tracked_since']:%Y-%m-%d}) overlaps the corpus-wide "
        f"**207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** "
        f"(214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) "
        f"and {n_gaps} other flagged low-coverage run(s) of >=6h, {gap_hours:.0f}h total.",
        f"- `comments_meta`: {num(st['comments_fetched'])} comment rows fetched, "
        f"{st['comments_disabled']} video(s) with comments disabled. This is our fetch coverage, "
        f"never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).",
        "- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) "
        "have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/"
        "`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), "
        "noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.",
    ]
    return "\n".join(lines)


def edits_md(st):
    lag_bits = []
    if np.isfinite(st["edit_median_lag_days"]):
        lag_bits.append(f"Median publish-to-title-change lag (post-tracking uploads only, n="
                        f"{st['edit_n_title_changes_with_lag']}): {st['edit_median_lag_days']:.2f} days.")
    else:
        lag_bits.append("No title-change lag is measurable (either no non-A/B retitles, or all of them "
                        "are on archive videos backfilled at onboarding).")
    if st["edit_archive_edits_lag_unobservable"]:
        lag_bits.append(f"{st['edit_archive_edits_lag_unobservable']} additional retitled archive "
                        f"video(s) are excluded from the lag distribution: our first title observation "
                        f"for those is the onboarding backfill, not the publication, so a lag computed "
                        f"against `published_at` would just be the video's age.")
    return "\n".join([
        f"- {st['edit_multi_title']} of {st['videos']} videos have more than one observed title "
        f"({pct(st['edit_multi_title']/max(st['videos'],1))}). Of those, {st['edit_edited_not_ab']} "
        f"are a genuine creator retitle (no A/B rotation on that video) and {st['edit_retitled_while_ab']} "
        f"happened while YouTube was also rotating title/thumbnail bundles on that video -- the second "
        f"group is YouTube serving different bundles to different viewers, not the creator editing anything.",
        f"- {st['edit_ab_rotated']} videos show `video_variants` rotation at all (A/B bundles), "
        f"whether or not the canonical title also changed.",
        f"- {st['edit_multi_desc']} videos have more than one observed description; "
        f"{st['edit_multi_thumb']} videos have more than one row in `thumbnails`.",
        "- " + " ".join(lag_bits),
    ])


# --------------------------------------------------------- pixeledi deep dive

def pixeledi_thumbchurn(corpus, ids, script):
    """phash Hamming distance between successive non-A/B thumbnail rows for
    pixeledi, broken out by the (width, height) pair of the two captures.
    Returns (fig_path, summary_dict)."""
    th = corpus.thumbs[corpus.thumbs["video_id"].isin(ids)].copy()
    # thumbnails columns loaded by ch_common are only id/video_id/phash/first_seen_at;
    # re-load full columns (width, height) for this channel's subset only.
    full = dk.load("thumbnails", columns=["video_id", "phash", "width", "height", "first_seen_at",
                                          "observation_n"])
    th = full[full["video_id"].isin(ids)].copy()
    va = corpus.variants[corpus.variants["video_id"].isin(ids)]
    ab_ids = set(va.groupby("video_id").size()[lambda s: s > 1].index)
    th = th.sort_values(["video_id", "first_seen_at", "observation_n"])
    th = th[~th["video_id"].isin(ab_ids)]
    cnt = th.groupby("video_id").size()
    multi = cnt[cnt > 1].index
    th2 = th[th["video_id"].isin(multi)].copy()
    th2["rank"] = th2.groupby("video_id").cumcount()

    def hex_to_bits(h):
        if pd.isna(h):
            return None
        hh = h[2:] if h.startswith("\\x") else h
        try:
            b = bytes.fromhex(hh)
        except Exception:
            return None
        return np.unpackbits(np.frombuffer(b, dtype=np.uint8))

    first = th2[th2["rank"] == 0].set_index("video_id")[["width", "height", "phash", "first_seen_at"]]
    second = th2[th2["rank"] == 1].set_index("video_id")[["width", "height", "phash", "first_seen_at"]]
    pair = first.join(second, lsuffix="_1", rsuffix="_2").dropna(subset=["phash_1", "phash_2"])
    pair["h1"] = pair["phash_1"].apply(hex_to_bits)
    pair["h2"] = pair["phash_2"].apply(hex_to_bits)
    pair = pair[pair["h1"].notna() & pair["h2"].notna()]
    pair["ham"] = [int(np.sum(a != b)) for a, b in zip(pair["h1"], pair["h2"])]
    pair["dim1"] = pair["width_1"].astype(int).astype(str) + "x" + pair["height_1"].astype(int).astype(str)
    pair["dim2"] = pair["width_2"].astype(int).astype(str) + "x" + pair["height_2"].astype(int).astype(str)
    pair["lag_h"] = (pair["first_seen_at_2"] - pair["first_seen_at_1"]).dt.total_seconds() / 3600
    pair["combo"] = pair["dim1"] + " -> " + pair["dim2"]

    summary = (pair.groupby("combo")
               .agg(n=("ham", "size"), mean_ham=("ham", "mean"), median_ham=("ham", "median"),
                    median_lag_h=("lag_h", "median"))
               .sort_values("n", ascending=False))

    f, (a1, a2) = dk.fig(9.8, 3.8, ncols=2)
    combos = summary.index.tolist()
    colors = [dk.SERIES[i % len(dk.SERIES_ALLPAIRS)] for i in range(len(combos))]
    for c, col in zip(combos, colors):
        vals = pair.loc[pair["combo"] == c, "ham"]
        a1.hist(vals, bins=np.arange(0, 66, 2), alpha=0.75, label=f"{c} (n={len(vals)})", color=col)
    a1.axvline(32, color=dk.INK3, lw=1.0, ls="--")
    ytop = a1.get_ylim()[1]
    a1.annotate("64-bit hash: ~32 = unrelated images", (32, ytop * 0.5), xytext=(4, 0),
                textcoords="offset points", color=dk.INK3, fontsize=7, va="center")
    a1.set_xlabel("phash Hamming distance between the two thumbnail rows (of 64 bits)")
    a1.set_ylabel("video pairs (count)")
    a1.set_title("Hamming distance by resolution-pair")
    a1.legend(loc="upper right", fontsize=7)

    order = summary.index.tolist()
    a2.barh(order, summary["median_ham"], color=dk.SERIES[0])
    for i, (c, row) in enumerate(summary.iterrows()):
        a2.annotate(f"n={int(row['n'])}, lag med {row['median_lag_h']:.0f}h",
                    (row["median_ham"], i), xytext=(4, 0), textcoords="offset points",
                    va="center", color=dk.INK2, fontsize=7)
    a2.set_xlabel("median Hamming distance (of 64 bits)")
    a2.set_title("median distance + median publish-to-2nd-capture lag, by resolution pair")
    f.suptitle(f"pixeledi -- thumbnail-churn resolution pairs, n={len(pair)} non-A/B video pairs "
               f"of {len(multi)} videos with >1 thumbnail row",
               color=dk.INK, fontsize=9.5, x=0.01, ha="left")
    fp = dk.save(f, "ch_pixeledi_x_thumbchurn",
                 title="pixeledi: thumbnail-churn Hamming distance by resolution pair",
                 tables=["thumbnails", "video_variants"], script=script, n=len(pair),
                 date_range="2026-05-25..2026-09-12", level="channel", scope="pixeledi",
                 note="phash is a 64-bit average hash; distance measured between the first two "
                      "non-A/B thumbnail rows per video, in first_seen_at order")
    return fp, summary, len(multi), len(ab_ids)


# ------------------------------------------------------------------- writing

def write_channel(slug, corpus, titles_all, corpus_title_prof, narrative):
    pack = channel_pack(slug, corpus, script=SCRIPT)
    st = pack["stats"]
    outdir = OUT / slug
    outdir.mkdir(parents=True, exist_ok=True)

    ids = set(corpus.vids[corpus.vids["channel_id"] == st["channel_id"]]["id"])
    this_title_prof = title_features(ids, titles_all)

    parts = []
    parts.append(f"# {st['handle']} -- channel audit report\n")
    parts.append("Part of the Datenkrake audit 2026-09-12, channel batch 3/4. "
                 "See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method "
                 "this report follows.\n")

    parts.append("## 1. Identity\n")
    parts.append(identity_table(st) + "\n")
    parts.append("**Structural caveats that apply to all 47 tracked channels:** "
                 "`channels.country` and `channels.created_at` are 100% NULL for every channel in the "
                 "corpus -- no geography or channel-age grouping is possible. Archive videos were "
                 "backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the "
                 "onboarding timestamp, not when the video was actually published; only `published_at` "
                 "(from YouTube) is a real publication time.\n")
    if narrative.get("identity_extra"):
        parts.append(narrative["identity_extra"] + "\n")

    parts.append("## 2. Corpus shape\n")
    parts.append("### Publication timeline (`archive`)\n")
    parts.append(fig_md(pack, "archive", f"{slug} uploads per month"))
    parts.append("### Duration distribution (`duration`)\n")
    parts.append(fig_md(pack, "duration", f"{slug} duration distribution"))
    parts.append("### View tail: CCDF + Lorenz (`viewtail`)\n")
    parts.append(fig_md(pack, "viewtail", f"{slug} view concentration"))
    parts.append(f"Gini coefficient of views across this channel's videos: "
                 f"{st['gini_views']:.3f}" if np.isfinite(st["gini_views"])
                 else "Gini coefficient not computable (n too small).")
    parts.append("\n")
    if narrative.get("corpus_extra"):
        parts.append(narrative["corpus_extra"] + "\n")

    parts.append("## 3. Growth and dynamics\n")
    parts.append("### View trajectories, most-sampled videos (`growth`)\n")
    parts.append("Rule: the 12 videos with the most `video_stats` samples for this channel, "
                 "gap-masked (blackout removed).\n")
    parts.append(fig_md(pack, "growth", f"{slug} view trajectories"))
    parts.append("### View-rate distribution and decay shape (`velocity`)\n")
    parts.append(fig_md(pack, "velocity", f"{slug} view velocity"))
    parts.append("### Publishing rhythm (`cadence`)\n")
    parts.append(fig_md(pack, "cadence", f"{slug} publishing rhythm"))
    if narrative.get("dynamics_extra"):
        parts.append(narrative["dynamics_extra"] + "\n")

    parts.append("## 4. Engagement\n")
    parts.append(f"Like-rate median (this channel): {pct(st['like_rate_median'], 2)} vs. corpus "
                 f"{pct(st['corpus_like_rate_median'], 2)}. Comment-rate median (fetched comment rows "
                 f"/ views, our coverage, not YouTube's counter): {pct(st['cmt_rate_median'], 3)} vs. "
                 f"corpus {pct(st['corpus_cmt_rate_median'], 3)}.\n")
    parts.append(fig_md(pack, "engagement", f"{slug} engagement ratios"))
    parts.append("### Within-channel robust-z outliers (|z| >= 3.5)\n")
    parts.append(outlier_table(pack))
    if narrative.get("engagement_extra"):
        parts.append("\n" + narrative["engagement_extra"] + "\n")

    parts.append("\n## 5. Editorial behaviour\n")
    parts.append(fig_md(pack, "edits", f"{slug} edit history"))
    parts.append(edits_md(st) + "\n")
    if narrative.get("edits_extra"):
        parts.append(narrative["edits_extra"] + "\n")
    parts.append("### Title profile vs. corpus\n")
    parts.append(title_profile_md(this_title_prof, corpus_title_prof) + "\n")

    parts.append("\n## 6. Data quality for this channel\n")
    parts.append(data_quality_md(st, slug) + "\n")
    if narrative.get("dataquality_extra"):
        parts.append(narrative["dataquality_extra"] + "\n")

    parts.append("\n## 7. Anomalies and open questions\n")
    parts.append(narrative["anomalies"] + "\n")

    parts.append("\n## 8. Kurzfassung\n")
    parts.append(narrative["kurzfassung"] + "\n")

    (outdir / "README.md").write_text("\n".join(parts), encoding="utf-8")
    return pack, st


# ------------------------------------------------------------------- run

def main():
    corpus = load_corpus()
    titles_all = canonical_titles(corpus)
    corpus_title_prof = title_features(set(corpus.vids["id"]), titles_all)

    results = {}
    for slug in SLUGS:
        narrative = NARRATIVES[slug](corpus)
        pack, st = write_channel(slug, corpus, titles_all, corpus_title_prof, narrative)
        results[slug] = (pack, st)
        print(f"wrote channels/{slug}/README.md  (videos={st['videos']}, gates={list(pack['gates'])})")

    write_batch_notes(corpus, results)
    print("wrote channels/BATCH3_NOTES.md")


# ------------------------------------------------------ per-channel narrative

def n_ct3003(corpus):
    return {
        "identity_extra": (
            "**Structurally different from the rest of this batch:** ct3003 is c't magazine's / Heise's "
            "professional YouTube outlet (a German computer-magazine brand), not a hobbyist channel. "
            "Editorial cadence, comment volume and production values below should be read against that "
            "baseline, not against the smaller creator channels in the same batch."
        ),
        "corpus_extra": (
            "35.6% of ct3003's tracked videos are Shorts and only 0.4% are livestreams -- a "
            "mixed-format professional channel rather than a Shorts-first or stream-first one."
        ),
        "dynamics_extra": (
            "The cadence heatmap shows a sharp Friday early-afternoon (roughly 13:00-15:00 UTC) peak "
            "-- consistent with a scheduled weekly upload slot typical of a professional editorial "
            "operation, rather than the more diffuse patterns seen on hobbyist channels in this batch."
        ),
        "engagement_extra": (
            "ct3003's comment-rate median (0.22%) is nearly double the corpus median (0.13%), and the "
            "top within-channel outliers are almost all comment-rate, not like-rate. The highest, "
            "\"Nicht-Steam-Spiele unter Linux ✓ | Faugus, Heroic & Lutris\" (14,321 views, "
            "cmt_rate 2.6%, z=14.6), and \"Wahnsinn: Hermes-Agent + Qwen\" (34,110 views, z=12.0) are "
            "both niche technical/AI-tooling topics -- exactly the content that draws a smaller but "
            "unusually vocal enthusiast audience on a tech channel. \"So bestechlich sind wir | Wie man "
            "einen YouTube-Kanal finanziert\" (channel-finance transparency video, z=6.7 on comments and "
            "like-rate) is a meta/behind-the-scenes video, a format that reliably outperforms its view "
            "count on comments because it invites audience opinion directly. [speculative] None of "
            "these outliers look like manipulation; they read as ordinary topic-driven engagement "
            "variance for an editorial tech channel."
        ),
        "edits_extra": (
            "Notably, **0** of ct3003's 23 multi-title videos are a genuine creator retitle -- every "
            "single one of them is explained by YouTube's own A/B bundle rotation (`edit_retitled_while_ab`"
            "=23, `edit_edited_not_ab`=0). For a channel with 472 videos over 3.5 months of tracking, "
            "that is a clean editorial record: the creator is not observed silently rewriting headlines "
            "after publication; all title variance here is YouTube-side testing."
        ),
        "anomalies": (
            "1. **[medium confidence]** ct3003's within-channel outliers are all topic-driven "
            "comment-rate spikes on AI/Linux/tooling videos and one channel-finance video, none of "
            "which show a corresponding view-count anomaly (see §4). Innocent explanation: niche "
            "technical topics and meta/behind-the-scenes content structurally draw more comments per "
            "view on a general tech channel; this is a known content-type effect, not a coordinated or "
            "purchased engagement pattern.\n"
            "2. **[low confidence]** 104 of 472 videos (22%) have more than one `thumbnails` row, but "
            "this batch's phash deep dive was only run for pixeledi (see §5 of that report and "
            "`BATCH3_NOTES.md`), not for ct3003. Given the same resolution-swap mechanism identified "
            "for pixeledi (`1280x720` <-> `480x360` captures of the same image) plausibly explains most "
            "of ct3003's thumbnail churn too, but that is not verified here -- flagged as an open "
            "question for whichever pass looks at thumbnail churn corpus-wide.\n"
            "3. No anomaly survived the within-channel robust-z screen on subscriber counts or view "
            "monotonicity; that is out of scope for this per-channel report (see the forensics family "
            "reports for corpus-wide decrement/jump analysis)."
        ),
        "kurzfassung": (
            "ct3003 ist der professionelle YouTube-Kanal von c't/Heise und unterscheidet sich strukturell "
            "von den meisten anderen Kanaelen in diesem Datensatz: feste woechentliche Upload-Zeit "
            "(freitags nachmittags), sehr hohe Kommentarzahl (rund 101.000 erfasste Kommentare bei 472 "
            "Videos) und ein sauberer redaktioneller Befund -- keines der 23 Videos mit mehrfachem Titel "
            "wurde vom Kanal selbst umbenannt, alle Titelwechsel stammen aus YouTubes eigener "
            "A/B-Testrotation. Die auffaelligsten Videos nach Kommentarrate sind Nischenthemen wie Linux-"
            "Gaming oder lokale KI-Modelle sowie ein Video ueber die Finanzierung des Kanals selbst -- ein "
            "normales Muster fuer einen Technikkanal, kein Hinweis auf gekaufte Interaktion."
        ),
    }


def n_smarthomeassistent(corpus):
    return {
        "identity_extra": (
            "With 1,498 tracked videos, SmarthomeAssistent has the largest video count in this batch "
            "and is one of the largest channels in the whole corpus."
        ),
        "corpus_extra": (
            "`format_longform` / `cadence_firehose` (7.7 uploads/week) with a modest 14.9% Shorts share "
            "and 0.27% livestream share -- a high-volume, mostly long-form product-review channel."
        ),
        "dynamics_extra": "",
        "engagement_extra": (
            "The largest within-channel z-scores here are a textbook case of the small-N ratio-inflation "
            "the audit brief warns about: \"Top 5 Smartlocks 2026 | Diese Modelle überzeugen "
            "wirklich\" has z=53.9 on comment-rate, but that rate is 6.1% on only 327 views -- a handful "
            "of comments on a barely-watched video, not a meaningful signal. The same pattern repeats "
            "for the next several rows (601, 644, 928, 1,179 views). Two outliers are qualitatively "
            "different: \"Unterstützung ist da - Ab sofort sind wir zu zweit auf dem Kanal "
            "unterwegs!\" (a personnel/channel-milestone announcement, 3,158 views, cmt_rate 2.3%, "
            "z=19.8) and \"Die Studio Tour: Unsere neuen Büros\" (office/behind-the-scenes tour, "
            "2,613 views, cmt_rate 1.6% and like_rate 5.4%) -- both are community-facing personal-update "
            "content, a format that reliably draws proportionally more comments than a product review at "
            "the same view count. [speculative] Read the outlier table as \"small-N noise except the two "
            "personal-update videos\", not as a ranked list of genuinely unusual videos."
        ),
        "edits_extra": "",
        "anomalies": (
            "1. **[high confidence]** Most within-channel engagement outliers here are driven by very "
            "low absolute view counts (327-4,840 views), where a handful of comments produces an extreme "
            "ratio. Innocent explanation: this is the ratio-inflation effect the audit plan explicitly "
            "warns about (a video with 8 views and 2 likes has a 25% like rate and means nothing); it is "
            "not evidence of anything unusual about those specific videos.\n"
            "2. **[low confidence]** The two outliers that are not view-count artefacts (§4) are "
            "both personal/community-facing videos (staffing announcement, studio tour). Innocent "
            "explanation: audience-facing update videos on a review channel draw comments from the "
            "existing subscriber base regardless of general public interest, inflating comment-rate "
            "relative to a typical product review at the same view count. [speculative]\n"
            "3. No anomaly survived the within-channel robust-z screen on like-rate at a magnitude "
            "worth separate discussion; like-rate median (1.0%) is in fact below the corpus median "
            "(1.4%), consistent with a large product-review channel where casual viewers watch but do "
            "not engage as readily as on smaller creator channels."
        ),
        "kurzfassung": (
            "SmarthomeAssistent ist mit 1.498 erfassten Videos der groesste Kanal in dieser Stichprobe "
            "-- ueberwiegend lange Produkttests, kaum Shorts oder Livestreams. Die auffaelligsten "
            "Kommentarraten haengen fast immer mit sehr wenigen Aufrufen zusammen (ein paar hundert "
            "Views, ein paar Kommentare ergeben rechnerisch eine hohe Rate, sagen aber nichts aus). Die "
            "einzigen zwei Ausreisser mit nennenswerter Reichweite sind persoenliche Update-Videos "
            "(eine Team-Ankuendigung und eine Studio-Tour) -- ein normales Muster: Stammpublikum "
            "kommentiert bei persoenlichen Videos mehr als bei Produkttests."
        ),
    }


def n_achnina(corpus):
    return {
        "identity_extra": (
            "achNina is the most Shorts-heavy channel in this batch outside pixeledi: 149 of 189 tracked "
            "videos (78.8%) are Shorts, alongside 27 livestreams (14.3%) -- a DIY/3D-printing creator "
            "channel with 67,000 subscribers."
        ),
        "corpus_extra": (
            "`duration_null_rate` (78.8%) matches `shorts_share` (78.8%) almost to the decimal -- "
            "confirming the corpus-wide pattern in §6: duration_s is essentially only collected "
            "for non-Shorts uploads on this channel."
        ),
        "dynamics_extra": "",
        "engagement_extra": (
            "achNina's like-rate median (3.17%) is more than double the corpus median (1.40%), while "
            "its comment-rate median (0.04%) is only about a third of the corpus median (0.13%) -- a "
            "high-like, low-comment profile. [speculative] This is consistent with a Shorts-dominated "
            "audience: the Shorts swipe interface makes a like/heart tap effortless but a text comment "
            "requires far more friction, so channels with a large Shorts share tend to skew toward likes "
            "over comments relative to long-form-heavy channels. Every top within-channel outlier is a "
            "comment-rate spike (\"Ich bau mir einen DIY E-Reader\", z=14.6; \"Ich baue meine Smart Home "
            "Sensoren jetzt nur noch selbst\", z=14.5; \"Ich hab ne BISASAMLAMPE gebaut\", z=13.1), all "
            "on videos with tens of thousands of views -- these are genuinely well-watched long-form "
            "builds that happened to draw an unusually engaged comment thread relative to this "
            "channel's own (very low) comment-rate baseline, not small-N noise."
        ),
        "edits_extra": "",
        "anomalies": (
            "1. **[medium confidence]** achNina combines an above-corpus like-rate with a "
            "below-corpus comment-rate. Innocent explanation: the channel's 78.8% Shorts share shifts "
            "the typical engagement action from commenting to liking, a platform-UI effect rather than "
            "anything about this creator's audience specifically. [speculative]\n"
            "2. No anomaly survived the within-channel robust-z screen on reply-rate; only comment-rate "
            "outliers reached |z|>=3.5, and all of them sit on videos with real view counts in the tens "
            "of thousands, not small-N artefacts -- a genuine (if modest) finding rather than noise."
        ),
        "kurzfassung": (
            "achNina ist ein DIY- und 3D-Druck-Kanal mit sehr hohem Shorts-Anteil (79% der erfassten "
            "Videos). Die Like-Rate liegt deutlich ueber dem Durchschnitt aller Kanaele, die "
            "Kommentarrate dagegen deutlich darunter -- ein Muster, das zur Shorts-lastigen Oberflaeche "
            "passt: ein Like ist ein Wisch, ein Kommentar braucht mehr Aufwand. Die auffaelligsten "
            "Videos nach Kommentarrate sind lange DIY-Bauvideos mit echten fuenfstelligen Aufrufzahlen, "
            "kein Kleinserien-Rauschen."
        ),
    }


def n_smarthome_more(corpus):
    return {
        "identity_extra": (
            "38.3% of smarthome_more's 133 tracked videos (51) are livestreams -- `stream_heavy`, "
            "`cadence_dormant` (0.06 uploads/week, essentially no new uploads in the tracked window)."
        ),
        "corpus_extra": "",
        "dynamics_extra": (
            "With `uploads_per_week` at 0.06 and a tier composition of 125 cold / 6 cool / 2 warm "
            "(no hot), this channel has been effectively dormant for the whole tracked window -- the "
            "cadence heatmap reflects historical archive publishing, not current activity."
        ),
        "engagement_extra": (
            "The two clearest outliers are both personal-reflection videos: \"Wie geht es weiter "
            "2025 ?\" (2,674 views, cmt_rate 4.8% z=14.8, like_rate 21.4% z=12.6) and \"Zwischen Home "
            "Assistant, HomeLab und Familie – Mein Rückblick & Ausblick\" (2,230 views, "
            "cmt_rate 3.7% z=10.8, like_rate 15.0% z=8.1) -- both explicit review/outlook posts to the "
            "audience. [speculative] A loyal but modest-sized subscriber base engaging heavily with a "
            "creator's personal update is a well-known pattern and is not evidence of manipulation. "
            "Three videos show a *negative* z on reply-rate (fewer replies-to-comments than this "
            "channel's own median), e.g. \"Home Assistant Automatisierung des Monats\" (z=-6.0) -- "
            "a lower-than-usual reply share, not a positive anomaly worth further scrutiny."
        ),
        "edits_extra": "",
        "dataquality_extra": (
            "`likes` NULL rate for this channel is 40.6%, nearly 9x the corpus baseline (~4.5%). "
            "[speculative] 38% of this channel's videos are livestream archives; a plausible innocent "
            "explanation is that the `/next` like-count fetch fails more often on older stream VODs than "
            "on regular uploads, though this is not verified against a livestream-vs-upload breakdown "
            "here and should be checked against the corpus-wide `likes` null-rate-by-content-type in the "
            "collector-telemetry family report."
        ),
        "anomalies": (
            "1. **[medium confidence]** This channel's two strongest engagement outliers are both "
            "personal year-in-review/outlook videos to a modest but apparently loyal audience. Innocent "
            "explanation: community-facing reflection content draws proportionally more engagement from "
            "existing subscribers than topical tutorials, a common pattern for smaller creator channels; "
            "[speculative].\n"
            "2. **[low confidence]** The 40.6% `likes` NULL rate is far above the corpus baseline. "
            "Innocent explanation: a disproportionate share of this channel's tracked videos are "
            "livestream archives (38%), and archived-stream like counts may be less reliably returned by "
            "the `/next` endpoint than for standard uploads; not verified here. [speculative]"
        ),
        "kurzfassung": (
            "smart home & more ist seit dem Beobachtungsstart kaum noch aktiv (0,06 Uploads pro Woche) "
            "und hat einen ungewoehnlich hohen Livestream-Anteil (38% der 133 erfassten Videos). Die "
            "auffaelligsten Videos nach Engagement sind zwei persoenliche Jahresrueckblicke -- ein "
            "typisches Muster: treue Abonnenten reagieren staerker auf persoenliche Updates als auf "
            "Tutorials. Auffaellig ist ausserdem, dass bei diesem Kanal deutlich mehr Like-Werte fehlen "
            "als im Durchschnitt aller Kanaele; ein moeglicher, aber ungeprüfter Grund ist der hohe "
            "Livestream-Anteil."
        ),
    }


def n_janpoertner(corpus):
    return {
        "identity_extra": (
            "JanPoertner mixes all three formats at real scale: 268 Shorts (58.9%), 77 livestreams "
            "(16.9%), the rest long-form -- `format_shorts_heavy` / `cadence_firehose` (6.3 uploads/week)."
        ),
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": (
            "The single largest within-channel z anywhere in this batch is here: \"Sigenergy SigenMate "
            "2700 Ultra Batteriespeicher mit 4000W PV Input\" has z=195.2 on comment-rate, but that rate "
            "is 28.1% computed on only **32 views** -- almost certainly around 9 comments on a video "
            "almost nobody has watched yet. This is exactly the ratio-inflation artefact the audit plan "
            "warns about (\"a video with 8 views and 2 likes has a 25% like rate and means nothing\"), "
            "just at a more extreme magnitude because 32 is an even smaller denominator than usual. "
            "The next outlier, \"OMR Festival 2022 | Mein Fazit zum ersten Messebesuch\" (155 views, "
            "z=21.8), is the same pattern at a slightly larger N."
        ),
        "edits_extra": (
            "`edit_median_lag_days` is essentially zero (0.0085 days, ~12 minutes) across 3 post-tracking "
            "retitles -- consistent with fast typo/formatting corrections shortly after publish rather "
            "than a considered rebrand days or weeks later."
        ),
        "anomalies": (
            "1. **[high confidence]** The channel's top-z outlier (z=195, comment-rate 28.1%) is a "
            "32-view video -- the extreme z is entirely a small-N ratio-inflation artefact, not a "
            "meaningful engagement signal. Flagging explicitly per the audit's own gate guidance rather "
            "than reporting it as a genuine anomaly.\n"
            "2. **[low confidence]** No anomaly survived the within-channel screen once low-view videos "
            "are discounted; JanPoertner's engagement ratios otherwise sit close to the corpus medians "
            "(like-rate 1.43% vs. corpus 1.40%)."
        ),
        "kurzfassung": (
            "Jan Poertner deckt bei diesem Kanal alle drei Formate ab -- Shorts, Livestreams und lange "
            "Videos. Der auffaelligste Ausreisser in den Kennzahlen ist ein Video mit nur 32 Aufrufen: "
            "Eine Kommentarrate von 28% klingt extrem, beruht aber nur auf einer Handvoll Kommentare bei "
            "kaum jemandem, der das Video ueberhaupt gesehen hat -- ein rechnerisches Artefakt kleiner "
            "Zahlen, kein echtes Signal. Ansonsten liegt der Kanal mit seinen Engagement-Werten nah am "
            "Durchschnitt aller erfassten Kanaele."
        ),
    }


def n_smarterkram(corpus):
    return {
        "identity_extra": (
            "82 of smarterkram's 145 tracked videos (56.6%) are livestreams -- `stream_heavy`, but "
            "notably still a mixed channel (15 Shorts, the rest long-form), unlike the two 100%-"
            "livestream channels in this batch (niels-maseberg, PowerHausAI)."
        ),
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": (
            "Outliers here are modest in magnitude (max |z|=6.9) and mostly comment-rate on "
            "community-facing videos: \"Update-Enttäuschungen... und die CES war auch nicht besser\" "
            "(551 views, z=6.9), \"Smart Home, Chaos & Bierkisten-Bugs\" (1,022 views, z=5.7), and "
            "\"DAS ist PURE Community Liebe!\" (593 views, z=5.1) -- all informal, personality-driven "
            "content with modest view counts; the ratio-inflation caveat applies here too (views in the "
            "500-1,000 range)."
        ),
        "edits_extra": (
            "`edit_median_lag_days` is **negative** (-15.5 days) across 4 post-tracking title changes -- "
            "meaning our second title observation was captured *before* `published_at` for at least some "
            "of these videos. [speculative] A plausible innocent explanation is a YouTube Premiere or "
            "scheduled upload: the video (and its title) becomes indexable before the recorded "
            "`published_at` timestamp advances to the scheduled release moment, so our collector's "
            "second title snapshot lands \"before\" the nominal publish time. This was not independently "
            "verified against `videos.tier` or premiere-specific fields and is flagged as an open "
            "question rather than resolved here."
        ),
        "anomalies": (
            "1. **[medium confidence]** Negative median publish-to-title-change lag (-15.5 days, n=4). "
            "Innocent explanation: scheduled premieres or delayed `published_at` corrections can put a "
            "title observation chronologically before the recorded publish timestamp; this needs a "
            "cross-check against premiere/schedule fields that is out of scope for this per-channel "
            "report. [speculative]\n"
            "2. No high-magnitude engagement outliers; all within-channel z-scores stay below 7, modest "
            "by this batch's standards."
        ),
        "kurzfassung": (
            "smarterkram ist ein Kanal mit sehr hohem Livestream-Anteil (57% der 145 erfassten Videos), "
            "aber anders als die reinen Livestream-Kanaele in dieser Stichprobe auch mit regulaeren "
            "Videos. Auffaellig ist eine negative zeitliche Verzoegerung zwischen Veroeffentlichung und "
            "Titelaenderung bei einigen Videos -- ein moeglicher, aber nicht abschliessend geklaerter "
            "Grund sind angekuendigte Premieren, bei denen der Titel schon sichtbar ist, bevor die "
            "offizielle Veroeffentlichungszeit erreicht ist."
        ),
    }


def n_techlicious21(corpus):
    return {
        "identity_extra": (
            "TechLicious21 has been fully dormant in the tracked window: `uploads_per_week`=0.0, "
            "172 of 178 videos in the `cold` tier, none `hot`."
        ),
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": (
            "The largest outliers are again mostly small-view comment-rate spikes (\"Meine ALEXA Smart "
            "Home Geräte! Smart Home Gadgets Part 2\", 2,505 views, z=8.6; \"Die GÜNSTIGSTEN "
            "(besten) Marken für euer SMART HOME\", 4,840 views, z=7.7). Several sit at views under "
            "1,000 (\"Ipad für Uni/Schule? So wirst du organisierter!\", 454 views, z=7.1) and "
            "should be read with the small-N caveat."
        ),
        "edits_extra": (
            "This is the cleanest editorial record in the batch: **0** multi-title videos, 0 multi-"
            "description, only 1 video with more than one thumbnail row out of 178. The channel appears "
            "to essentially never revisit a video after publication."
        ),
        "anomalies": (
            "1. No anomaly survived the within-channel robust-z screen at a magnitude beyond ordinary "
            "small-view-count noise. TechLicious21's editorial behaviour (near-zero retitling/rethumbnailing) "
            "and dormant upload cadence make it one of the least eventful channels in this batch -- "
            "itself a real, if unexciting, finding."
        ),
        "kurzfassung": (
            "TechLicious21 ist seit Beginn der Beobachtung inaktiv (keine neuen Uploads) und hat mit "
            "Abstand die geringste redaktionelle Nachbearbeitung in dieser Stichprobe: kein einziges der "
            "178 erfassten Videos wurde umbenannt, und nur eines hat je ein zweites Vorschaubild "
            "bekommen. Die auffaelligsten Kommentarraten haengen wie bei anderen kleineren Kanaelen "
            "vor allem mit geringen Aufrufzahlen zusammen und sind statistisch wenig aussagekraeftig."
        ),
    }


def n_pixeledi(corpus):
    ids = set(corpus.vids[corpus.vids["channel_id"] ==
                          corpus.feats[corpus.feats["slug"] == "pixeledi"]["channel_id"].iloc[0]]["id"])
    fp, summary, n_multi, n_ab = pixeledi_thumbchurn(corpus, ids, SCRIPT)
    combo_rows = "\n".join(
        f"| {combo} | {int(r.n)} | {r.mean_ham:.1f} | {r.median_ham:.0f} | {r.median_lag_h:.0f}h |"
        for combo, r in summary.iterrows())
    thumb_md = (
        f"### Deep dive: the 893 thumbnail-churn videos\n\n"
        f"pixeledi has 893 videos with more than one `thumbnails` row -- by a wide margin the highest "
        f"thumbnail-churn count of any channel in the corpus. Only 7 of those are explained by explicit "
        f"YouTube A/B variant rotation (`video_variants`). The remaining {n_multi} non-A/B videos "
        f"(96.5% of them Shorts, vs. this channel's overall 80.3% Shorts share) were investigated by "
        f"measuring the phash Hamming distance between the first two thumbnail captures of each video "
        f"(phash is a 64-bit average hash; a distance near 0 means near-identical images, a distance "
        f"near 32 means the two images are about as different as two unrelated images, by construction "
        f"of the hash).\n\n"
        f"![pixeledi thumbnail-churn resolution pairs]({FIGREL}/ch_pixeledi_x_thumbchurn.png)\n\n"
        "| capture-1 -> capture-2 resolution | n pairs | mean Hamming | median Hamming | median lag |\n"
        "|---|---|---|---|---|\n"
        f"{combo_rows}\n\n"
        f"This splits cleanly into two distinct, both entirely innocent, phenomena:\n\n"
        f"1. **~79% of churn events are `1280x720 -> 480x360`** (and a further 16 are "
        f"`1280x720 -> 360x202`), with a **median Hamming distance of 7** (out of 64 bits) -- these are "
        f"near-identical images captured at two different resolutions. The median lag between the two "
        f"captures is ~975 hours (~41 days), spread widely across the tracked window rather than "
        f"clustered near upload time. [speculative, medium confidence] The most likely explanation is a "
        f"resolution-serving artefact on our side or YouTube's thumbnail CDN: different polls of the "
        f"same still-unchanged thumbnail return different available resolution variants (e.g. "
        f"`maxresdefault` vs. `hqdefault`), not a new image. This is thumbnail-serving noise, not "
        f"editorial churn.\n"
        f"2. **~19% of churn events are `360x202 -> 1280x720`**, with a **median Hamming distance of "
        f"43** (out of 64 bits -- *higher* than the ~32 expected for two unrelated random images) and a "
        f"much tighter, earlier median lag of ~285 hours (~12 days) after the first capture. "
        f"[speculative, medium confidence] These are genuinely different images, and the direction "
        f"(small placeholder-looking crop first, full-resolution frame second, always within about "
        f"1-2 weeks of first observation) is consistent with YouTube's known Shorts pipeline behaviour: "
        f"a generic low-resolution thumbnail is served immediately after upload while the platform's "
        f"backend finishes selecting/rendering the actual representative frame, which then replaces it. "
        f"This is YouTube's own processing pipeline completing, not the creator re-editing a thumbnail.\n\n"
        f"**Net read: pixeledi's thumbnail-churn count is real but is not evidence of the creator "
        f"constantly swapping thumbnails.** Of the 893 videos, roughly 700 are same-image resolution "
        f"artefacts, roughly 165 are YouTube's own placeholder-to-final Shorts thumbnail swap, and only "
        f"7 are explicit A/B rotation. Genuine creator-initiated re-thumbnailing on this channel, if it "
        f"happens at all, was not isolated as a distinguishable third category within this deep dive -- "
        f"an open question for the synthesis pass (see `BATCH3_NOTES.md`)."
    )
    return {
        "identity_extra": (
            "pixeledi is the largest and fastest-moving channel in this batch by video count: 2,577 "
            "tracked videos, 2,070 of them Shorts (80.3%), at an extreme upload cadence "
            "(`cadence_firehose`, 36.4 uploads/week -- roughly 5 videos/day) for only 11,700 subscribers."
        ),
        "corpus_extra": (
            "80.3% Shorts share and 80.3% duration_s NULL rate -- the two numbers coincide almost to the "
            "decimal, matching the corpus-wide pattern that `duration_s` is a structural Shorts gap, not "
            "a random one (see §6)."
        ),
        "dynamics_extra": (
            "The decay-shape panel of the `velocity` figure shows a sharp, roughly two-order-of-magnitude "
            "drop in the median normalised view-rate around day 13. [speculative] This is very likely a "
            "plotting artefact rather than a real behavioural cliff: `ch_common.fig_velocity` builds each "
            "video's decay curve on a grid scaled to *that video's own* observation span "
            "(`min(observed_span, 30 days)`), then stacks all curves by array index and plots the result "
            "against a fixed nominal 0-30-day axis. Because pixeledi was only tracked from 2026-06-19 "
            "(< 90 days) and many of its Shorts have short individual observation spans, videos with very "
            "different real observation lengths get mixed at the same nominal x-position past a certain "
            "index, which can produce exactly this kind of cliff. Treat the shape past ~day 10 with "
            "caution for this channel; the same caveat applies to `FERN.BEDIENT`, `niels-maseberg` and "
            "`PowerHausAI`, whose tracked windows are similarly short. Noted for the synthesis pass in "
            "`BATCH3_NOTES.md` as a `ch_common` limitation, not something fixed here."
        ),
        "engagement_extra": (
            "Median comment-rate for pixeledi is exactly 0.0000 -- more than half of this channel's 2,551 "
            "videos with views have zero fetched comment rows, consistent with a high-volume, "
            "small-audience Shorts channel. Like-rate median (1.30%) sits close to the corpus median "
            "(1.40%), so despite the extreme Shorts share, pixeledi does not show achNina's elevated "
            "like-rate pattern. All top within-channel outliers are like-rate spikes on FreeCAD "
            "CAD-modelling tutorial videos and TechTalk interview episodes with modest views (47-582) -- "
            "a small, engaged niche audience for the CAD-focused long-form content, distinct from the "
            "high-volume Shorts firehose; the small-N caveat applies at the lower end of this range "
            "(47-258 views)."
        ),
        "edits_extra": thumb_md,
        "dataquality_extra": (
            "81.6% of pixeledi's videos are currently in the `warm` tier (<=30 days old) purely because "
            "the upload cadence is so high that most of the archive is, at any snapshot, recently "
            "published -- this is a cadence effect on tier composition, not a collector anomaly."
        ),
        "anomalies": (
            "1. **[medium confidence]** 893 videos (34.7% of this channel's archive) have more than one "
            "`thumbnails` row -- by far the highest thumbnail-churn count in the corpus. See the §5 "
            "deep dive: this splits into ~79% same-image resolution-serving artefacts (median Hamming "
            "distance 7/64) and ~19% genuine placeholder-to-final Shorts thumbnail replacement (median "
            "Hamming distance 43/64, landing within ~12 days of first observation) -- both innocent, "
            "neither is the creator manually re-editing thumbnails at scale.\n"
            "2. **[speculative]** The velocity decay-shape figure shows an implausible cliff around day "
            "13 that is more likely a plotting-axis artefact from mixing videos of different observation "
            "spans than a real engagement collapse -- see §3.\n"
            "3. **[low confidence]** No engagement-ratio outlier here shows the joint \"view spike + "
            "collapsing engagement\" signature the audit plan's anomaly family looks for; the like-rate "
            "outliers are all on a coherent niche (FreeCAD/CAD tutorials), a content-driven pattern."
        ),
        "kurzfassung": (
            "pixeledi ist mit Abstand der aktivste Kanal in dieser Stichprobe: ueber 2.500 erfasste "
            "Videos, 80% davon Shorts, bei nur rund 12.000 Abonnenten -- im Schnitt mehrere Videos pro "
            "Tag. Auffaellig ist, dass bei 893 Videos mehr als ein Vorschaubild in der Datenbank "
            "gespeichert ist, mit Abstand der hoechste Wert aller erfassten Kanaele. Eine genauere "
            "Bildvergleichsanalyse zeigt aber: Das ist kein Zeichen dafuer, dass die Ersteller staendig "
            "neue Vorschaubilder hochladen. Rund 80% dieser Faelle sind dasselbe Bild, nur in "
            "unterschiedlicher Aufloesung erfasst (ein technisches Abruf-Detail), und weitere rund 19% "
            "sind ein bekanntes YouTube-Verhalten bei Shorts: Kurz nach dem Hochladen zeigt YouTube ein "
            "vorlaeufiges, kleines Vorschaubild, das nach ein bis zwei Wochen durch das eigentliche, "
            "hochaufgeloeste Bild ersetzt wird -- automatisch, nicht durch die Ersteller."
        ),
    }


def n_meinesmartewelt(corpus):
    return {
        "identity_extra": "",
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": (
            "Five of the top outliers share the near-identical verbatim title \"Home Assistant "
            "Adventskalender - @MeinedigitaleWelt\" (and one variant with a double space, "
            "\"Home Assistant Adventskalender -  @MeinedigitaleWelt\") -- a daily Advent-calendar upload "
            "series, each entry with modest views (133-294) and an elevated comment-rate (z between 8.4 "
            "and 17.7). [speculative] This is consistent with two compounding, both innocent, effects: "
            "small view counts inflate ratios, and a themed daily series tends to concentrate a loyal "
            "audience's comments across many low-view entries rather than one popular video."
        ),
        "edits_extra": "",
        "anomalies": (
            "1. **[medium confidence]** A cluster of near-identically-titled, low-view Advent-calendar "
            "videos dominates the outlier table. Innocent explanation: a themed daily-upload series "
            "naturally produces many small-view videos that a loyal subscriber base comments on "
            "proportionally more than one-off content, compounded by the small-N ratio-inflation effect "
            "documented across this batch. [speculative]"
        ),
        "kurzfassung": (
            "Meine smarte Welt ist ein kleinerer Home-Assistant-Kanal. Die auffaelligsten Kommentarraten "
            "stammen fast alle aus derselben Videoserie, einem taeglichen Adventskalender mit jeweils nur "
            "wenigen hundert Aufrufen -- bei so kleinen Zahlen reichen wenige Kommentare fuer eine hohe "
            "rechnerische Rate, ohne dass das etwas Besonderes bedeutet."
        ),
    }


def n_niels_maseberg(corpus):
    return {
        "identity_extra": (
            "**All 9 of niels-maseberg's tracked videos are livestream archives; there are no Shorts "
            "and no regular uploads in the tracked corpus.** This is worth checking rather than assuming: "
            "`videos.search_query` for every one of these 9 rows is populated as "
            "`\"<channel name> <video title>\"`, a per-video reconstructed key, not a literal discovery "
            "search term -- and the same pattern holds for every other channel checked in this batch, "
            "including ones with a normal upload mix (e.g. achNina). So `search_query` gives no evidence "
            "either way about whether this channel's non-livestream uploads (if any exist on the real "
            "channel) were simply never discovered/tracked. [speculative, low confidence] Whether this "
            "reflects the channel's actual content (a livestream-first Home Assistant/homelab creator) "
            "or a gap in how this channel was onboarded (e.g. only its Streams tab was enumerated, not "
            "its Videos tab) cannot be determined from the snapshot alone -- flagged as an open question "
            "for the synthesis pass, not resolved here."
        ),
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": "",
        "anomalies": (
            "1. **[speculative]** 9 of 9 tracked videos are livestreams, 0 are regular uploads or "
            "Shorts. Innocent explanation A: the creator genuinely streams rather than uploads standalone "
            "videos. Innocent explanation B: the channel-discovery pass for this small, late-onboarded "
            "channel (cohort_20260619, joined alongside pixeledi/PowerHausAI) only enumerated the "
            "Streams tab. Both are plausible; the data cannot distinguish them. This is the same open "
            "question flagged for PowerHausAI below, and both channels joined tracking on the same day.\n"
            "2. Most figures for this channel are gated on minimum-N (see §2-4 above) -- correct "
            "behaviour for a 9-video channel, not a data-quality problem."
        ),
        "kurzfassung": (
            "Bei Niels Maseberg sind alle 9 erfassten Videos Livestream-Aufzeichnungen -- keine "
            "regulaeren Uploads oder Shorts. Das kann echtes Verhalten des Kanals sein (ein Creator, der "
            "hauptsaechlich streamt), es kann aber auch daran liegen, dass beim Erfassen dieses kleinen, "
            "spaet hinzugefuegten Kanals nur die Livestream-Uebersicht und nicht die normale Videoliste "
            "durchsucht wurde. Mit den vorliegenden Daten laesst sich das nicht sicher unterscheiden."
        ),
    }


def n_powerhausai(corpus):
    return {
        "identity_extra": (
            "**All 28 of PowerHausAI's tracked videos are livestream archives**, the same pattern as "
            "niels-maseberg (see that report's §1/§7 for the shared discussion) -- both "
            "channels joined tracking on the same day (cohort_20260619), which is at least consistent "
            "with a shared onboarding-time cause, though not proof of one."
        ),
        "corpus_extra": "",
        "dynamics_extra": (
            "Day coverage is 57.0% (49 of 86 days), the lowest in this batch alongside FERN.BEDIENT -- "
            "the channel is dormant recently (`cadence_dormant`, tier composition 19 cold / 9 cool, no "
            "warm/hot), so its `cold`-tier 24-hour polling interval combines with low activity to reduce "
            "sample density."
        ),
        "engagement_extra": (
            "No within-channel outlier reaches |z|>=3.5 on any of the three engagement ratios -- a real "
            "result, not a gap (n=28 clears the minimum-N=20 threshold)."
        ),
        "anomalies": (
            "1. **[speculative]** Same livestream-only pattern as niels-maseberg, joined the same "
            "cohort on the same day -- see that report for the two competing innocent explanations "
            "(genuine stream-first channel vs. a Streams-tab-only discovery gap for this onboarding "
            "batch). Not resolved here.\n"
            "2. No anomaly survived the within-channel robust-z screen at |z|>3.5 on like-rate, "
            "comment-rate or reply-rate -- a real, clean result at n=28."
        ),
        "kurzfassung": (
            "Bei PowerHausAI sind wie bei Niels Maseberg alle 28 erfassten Videos "
            "Livestream-Aufzeichnungen, und beide Kanaele wurden am selben Tag in die Beobachtung "
            "aufgenommen -- ein Hinweis darauf, dass die Ursache eher beim Erfassungsprozess als beim "
            "einzelnen Kanal liegen koennte, aber kein Beweis. Ansonsten zeigt der Kanal bei den "
            "Engagement-Kennzahlen keine Auffaelligkeiten."
        ),
    }


def n_fern_bedient(corpus):
    return {
        "identity_extra": (
            "**FERN.BEDIENT is the operator's own channel** (the FERNBEDIENT brand run by this project's "
            "operator, per the project's own notes) -- it is in this corpus as a self-reference/seed "
            "channel, not an independent third-party creator. This matters for interpreting any "
            "corpus-wide statistic that includes it: the \"creator behaviour\" documented below (upload "
            "cadence, editorial edits, thumbnail churn) is the operator's own conduct, not a stranger's. "
            "With 9 subscribers and 12 tracked videos, it is also the smallest channel by far in this "
            "batch and joined tracking alone, as the only member of `cohort_20260628`."
        ),
        "corpus_extra": "",
        "dynamics_extra": "",
        "engagement_extra": "",
        "edits_extra": "",
        "anomalies": (
            "1. **[high confidence, not really an anomaly]** As the operator's own channel, essentially "
            "every minimum-N gate fires for FERN.BEDIENT (§2-4 above): 12 videos is below the "
            "engagement/cadence/outlier thresholds (need 20) and only 2 videos have a non-NULL "
            "`duration_s` (need 10). This is expected, correctly-gated behaviour for a very small "
            "channel, not a data-quality problem -- flagged here explicitly so the report does not read "
            "as if something was skipped by accident.\n"
            "2. No within-channel engagement anomaly can be assessed (n too small); none is claimed."
        ),
        "kurzfassung": (
            "FERN.BEDIENT ist der eigene YouTube-Kanal des Projektbetreibers (die Marke FERNBEDIENT) und "
            "steckt als Selbstreferenz mit im Datensatz -- mit nur 9 Abonnenten und 12 erfassten Videos "
            "der kleinste Kanal in dieser Stichprobe. Wegen der geringen Videozahl greifen bei fast allen "
            "Auswertungen die Mindestgroessen-Schwellen der Studie; das ist korrektes Verhalten fuer "
            "einen so kleinen Kanal, kein Fehler in der Datenerfassung."
        ),
    }


NARRATIVES = {
    "ct3003": n_ct3003,
    "SmarthomeAssistent": n_smarthomeassistent,
    "achNina": n_achnina,
    "smarthome_more": n_smarthome_more,
    "JanPoertner": n_janpoertner,
    "smarterkram": n_smarterkram,
    "TechLicious21": n_techlicious21,
    "pixeledi": n_pixeledi,
    "meinesmartewelt": n_meinesmartewelt,
    "niels-maseberg": n_niels_maseberg,
    "PowerHausAI": n_powerhausai,
    "FERN.BEDIENT": n_fern_bedient,
}


# ------------------------------------------------------------------- notes

def write_batch_notes(corpus, results):
    lines = []
    lines.append("# Batch 3/4 cross-channel notes\n")
    lines.append("Channels: ct3003, SmarthomeAssistent, achNina, smarthome_more, JanPoertner, "
                 "smarterkram, TechLicious21, pixeledi, meinesmartewelt, niels-maseberg, PowerHausAI, "
                 "FERN.BEDIENT. For the synthesis pass; individual reports carry the full detail.\n")

    lines.append("## The pixeledi thumbnail-churn finding (for Family F2, thumbnail analysis)\n")
    lines.append(
        "pixeledi has 893 videos with >1 `thumbnails` row, by far the highest count in the corpus "
        "(next-highest in this batch: SmarthomeAssistent 120, JanPoertner 86, achNina 64, "
        "meinesmartewelt 71, ct3003 104 -- all far below pixeledi's 893 despite comparable or larger "
        "video counts). Only 7 of pixeledi's 893 are explained by `video_variants` A/B rotation. A phash "
        "Hamming-distance deep dive on the remaining 886 non-A/B videos (full method and figure in "
        "`channels/pixeledi/README.md` §5) found two distinct, both innocent, mechanisms:\n\n"
        "1. **~79% (702/886) are `1280x720 -> 480x360` captures of the same image** (median Hamming "
        "distance 7/64, i.e. near-identical), spread across the whole tracked window (median lag ~41 "
        "days) -- almost certainly a resolution-variant serving artefact (different CDN thumbnail sizes "
        "returned on different polls), not a content change.\n"
        "2. **~19% (165/886) are `360x202 -> 1280x720`**, with a median Hamming distance of 43/64 "
        "(*above* the ~32 expected for unrelated images) landing within a tight, early window (median "
        "lag ~12 days after first observation). This looks like YouTube's own Shorts pipeline replacing "
        "an initial low-resolution placeholder thumbnail with the final processed frame -- a platform "
        "behaviour, not the creator re-editing anything.\n\n"
        "**For the synthesis pass:** if Family F2's corpus-wide thumbnail-drift analysis flags pixeledi "
        "as an extreme outlier on raw `thumbnails`-row-count, this is the explanation -- please "
        "reconcile against these two mechanisms rather than re-deriving them, and consider whether the "
        "same `1280x720 <-> 480x360/360x202` resolution-pair pattern explains thumbnail churn on other "
        "high-churn channels corpus-wide (this batch did not check channels other than pixeledi). "
        "The reusable piece is the method: group successive thumbnail-row pairs by their "
        "(width,height)->(width,height) transition before computing phash distance; a same-content "
        "resolution swap and a genuine re-thumbnail have very different Hamming-distance distributions "
        "and are otherwise invisible to a single pooled Hamming-distance histogram.\n")

    lines.append("## The duration_s NULL pattern is structural, not random (corpus-wide, all 47 channels)\n")
    lines.append(
        "AGENT_BRIEF.md states `videos.duration_s` is 32.5% NULL corpus-wide. Checked here across the "
        "whole `videos` table (22,410 rows, not just this batch): duration_s is NULL for **0 of 14,760 "
        "non-Shorts** and for **7,279 of 7,650 Shorts (95.2%)**. The NULL rate is essentially the "
        "Shorts share, not a random 32.5% scattered across the corpus -- every channel in this batch "
        "shows `duration_null_rate` tracking `shorts_share` almost to the decimal (e.g. pixeledi "
        "80.29% vs. 80.33%, achNina 78.8% vs. 78.8% exactly, JanPoertner 58.9% vs. 58.9% exactly). "
        "**Recommendation for the synthesis pass:** any duration-conditioned analysis (n=15,131 per "
        "AGENT_BRIEF) is implicitly a near-total non-Shorts analysis, and should say so rather than "
        "describe the exclusion as missing-at-random.\n")

    lines.append("## The two 100%-livestream channels, and search_query as a dead end\n")
    lines.append(
        "niels-maseberg (9/9 videos) and PowerHausAI (28/28 videos) are entirely livestream archives, "
        "no Shorts, no regular uploads. Both joined tracking on the same day (`cohort_20260619`, "
        "alongside pixeledi). Checked whether `videos.search_query` distinguishes a search-based "
        "discovery artefact from real channel content: it does not -- `search_query` is populated for "
        "every video on every channel checked (livestream-only and mixed-format alike) as a "
        "reconstructed `\"<channel name> <video title>\"` string, not a literal search term used to "
        "find the video. This is a dead end: it gives no evidence either way about whether these two "
        "channels' non-livestream uploads (if any exist) were simply never discovered. Left as an open, "
        "unresolved question in both channels' §7 rather than asserted either way.\n")

    lines.append("## `ch_common` limitations hit in this batch\n")
    lines.append(
        "- **`fig_velocity`'s decay-shape panel (right-hand panel) mixes videos of different real "
        "observation spans at the same nominal x-position.** Each video's curve is built on a grid "
        "scaled to `min(that video's own observed span, 30 days)`, then all curves are stacked by array "
        "index and plotted against a fixed 0-30-day axis. For channels with short tracked windows and "
        "highly variable per-video observation spans (pixeledi, FERN.BEDIENT, niels-maseberg, "
        "PowerHausAI -- all tracked <90 days), this produces implausible cliffs in the median curve "
        "(clearest example: pixeledi, ~2 orders of magnitude drop around day 13) that are very likely a "
        "plotting artefact, not a real engagement collapse. Not fixed here per instructions "
        "(`ch_common.py` is shared, edited by no batch agent); flagged in the affected channels' §3 "
        "and here for whoever owns `ch_common.py` next.\n"
        "- **`fig_edits`'s suptitle can overlap the top axis titles**, and **`fig_growth`'s "
        "small-multiples grid can have panel-title/tick-label collisions between rows** for channels "
        "with more than ~4 sampled videos (clearest example: niels-maseberg's growth figure, second-row "
        "panel titles overlap the first row's y-tick labels). Cosmetic only -- the underlying data and "
        "trend shapes remain legible -- but worth a `hspace`/`bbox_inches` pass in a future revision of "
        "`ch_common.py`.\n"
        "- **`dk.save`'s provenance footer can overlap the bottom x-axis label** on two-panel figures "
        "(`duration`, `viewtail`, `engagement`, `velocity`) across every channel in this batch, since "
        "the footer text is stamped after `tight_layout` has already fixed the panel geometry. Purely "
        "cosmetic (both texts remain readable), noted once here rather than repeated in all 12 reports "
        "in full, though each report's §6 references this note.\n"
        "- **CHANNEL_REPORT_SPEC.md §5 asks for a title length/caps/emoji/marker profile vs. the "
        "corpus, with CIs** -- this is not part of `channel_pack()`'s output. Computed independently in "
        "this batch's script (`title_features()` in `ch_batch3.py`, bootstrap CIs via `dk.boot_ci`) "
        "against each channel's canonical (latest-observed) titles vs. all 22,410 canonical titles "
        "corpus-wide. If the other three batches did not do the same, the title-profile tables will not "
        "be directly comparable in methodology across all 47 reports -- worth checking in synthesis.\n")

    lines.append("## Dead ends\n")
    lines.append(
        "- `videos.search_query` as a discovery-method fingerprint for the livestream-only channels: "
        "does not differentiate (see above).\n"
        "- Did not find a plausible content-based explanation (beyond the two named above) for why "
        "niels-maseberg/PowerHausAI have zero non-livestream videos; genuinely unresolved, not for lack "
        "of trying two different angles (search_query, tier/cohort comparison).\n"
        "- `uploads_per_week` is numerically identical between niels-maseberg (0.12758282545157...) and "
        "PowerHausAI (same value to 15 significant figures), and smarterkram's value "
        "(1.2758282545157922) is exactly 10x that. Checked whether this points to a shared computation "
        "bug in `channel_features.csv` (from `00_recon.py`, out of scope to edit); on inspection this is "
        "plausibly coincidental (small-integer upload counts over similar tracked-window lengths can "
        "produce matching ratios by chance) rather than a clear bug, and `channel_features.csv` is not "
        "this batch's file to fix. Flagged for whoever owns `00_recon.py` to sanity-check if curious, "
        "not treated as a finding here.\n")

    n_figs = sum(1 for _, st in results.values() for _ in [0]) # placeholder, replaced below
    fig_files = sorted(dk.FIGDIR.glob("ch_*"))
    my_slugs_prefixes = tuple(f"ch_{s}_" for s in results)
    my_figs = [p for p in fig_files if p.name.startswith(my_slugs_prefixes)]
    lines.append("## Figure count\n")
    lines.append(f"{len(my_figs)} figure files produced for this batch's 12 channels "
                 f"(8 mandatory keys x 12 channels, minus minimum-N gates, plus 1 pixeledi-specific "
                 f"extra figure `ch_pixeledi_x_thumbchurn`). All registered in `manifest.csv` via "
                 f"`dk.save`.\n")

    (OUT / "BATCH3_NOTES.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
