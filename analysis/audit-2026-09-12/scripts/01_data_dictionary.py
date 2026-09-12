"""Generate DATA_DICTIONARY.md from the recon outputs plus curated notes.

The numbers come from `data-snapshot/table_inventory.csv` and `column_stats.csv`, so
the document cannot drift from the snapshot. The prose in NOTES / COL_NOTES is the
hand-written part: what the table is for, how it is populated, and the collection
gaps a reader has to know about before trusting it.

Usage:  .venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/01_data_dictionary.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dk  # noqa: E402

SNAP = dk.AUDIT / "data-snapshot"

# Ordered as in the audit brief §3, so every table there is accounted for.
ORDER = [
    "channels", "videos", "video_stats", "channel_stats",
    "video_titles", "video_descriptions", "thumbnails", "video_variants",
    "transcripts", "analysis_video", "video_heatmap", "video_ad_segments",
    "video_storyboard", "video_music", "channel_posts", "analysis_channel",
    "comments", "analysis_llm_video", "analysis_llm_sponsor",
    "analysis_comments_video", "analysis_comments_channel", "analysis_network",
    "thumbnail_features", "comments_meta", "sponsor_quiz_config", "api_calls",
    "kiosk_players", "kiosk_scores", "kiosk_seen", "kiosk_balances",
    "channel_stats_purged_20260619",
]

NOTES = {
"channels": ("The 47 tracked channels. Written once by `discover-channel`, refreshed on "
 "each discover tick.",
 "**`country` and `created_at` are 100% NULL** — the channel-meta parse never fills them, "
 "so no geography or channel-age grouping is possible. All 47 are German-language "
 "smart-home/tech channels by inspection. `inserted_at` is the onboarding moment and "
 "shows eight discrete waves (14 channels on 2026-05-25, 9 on 05-27, 10 on 06-02, 10 on "
 "06-19, and one each on 06-01, 06-04, 06-05, 06-28) — this is `grp_cohort`, and it is a "
 "confounder in every over-time comparison."),

"videos": ("One row per discovered video across all 47 channels, including the entire "
 "back-catalogue backfilled at channel onboarding.",
 "**`first_seen_at` is not publication time** — for archive videos it is the onboarding "
 "backfill. `published_at` spans 2008-01-02 to 2026-09-12, so the archive is 18 years "
 "deep while the *observation* window is 110 days. **`duration_s` is 32.5% NULL, but the "
 "missingness is structural, not random**: it is NULL for 0 of 14,760 non-Shorts and for "
 "7,279 of 7,650 Shorts (95.2%). In practice the NULL *is* the Shorts flag, so a "
 "duration-conditioned analysis is not a 67.5% random subsample — it is very nearly "
 "\"long-form only\", and any comparison that drops NULL durations has silently dropped "
 "the Shorts. n=15,131 usable, of which 371 are Shorts. "
 "`tier` drives polling cadence (hot ≤48 h → 5 min, warm ≤30 d → 1 h, "
 "cool ≤180 d → 6 h, cold → 24 h), so sampling density is a function of video age. "
 "`was_livestream` is set when the video was discovered via the Streams tab; several "
 "small channels show 100% livestream shares, which may be a discovery artefact rather "
 "than a real streams-only channel."),

"video_stats": ("The core time series: one row per poll per video, appended "
 "unconditionally (not on-change), so a missing row means we did not poll.",
 "**`comments` is 100% NULL by design** — `poll-stats.ts` writes `comments: null` and "
 "notes that comment timing is better reconstructed from the `comments` table. Any "
 "comment count in this audit is therefore *our fetch coverage*, never YouTube's "
 "counter. **`likes` is 4.5% NULL**, which marks a failed `/next` fetch, not zero likes. "
 "Views are YouTube's public, truncated counter: expect staircase behaviour and "
 "apparent one-step reversals. Coverage: 2,634 hours in the window, of which 466 are "
 "flagged low-coverage across 91 runs — dominated by a **207-hour blackout "
 "2026-08-07 00:00 → 2026-08-15 14:00 UTC** (214 samples against a 1,567/h baseline)."),

"channel_stats": ("Per-channel subscriber/video-count series, sampled roughly every "
 "7 minutes per channel.",
 "**`total_views` is 100% NULL** — the column exists but is never populated, so "
 "subscriber-versus-total-views divergence cannot be computed. Substitute: subscribers "
 "against the summed views of *tracked* videos, which is a different quantity. "
 "`subscribers` is YouTube's rounded public figure (~3 significant figures), so small "
 "reversals are rounding steps, not lost subscribers. `video_count` is 0.7% NULL."),

"video_titles": ("Append-on-change history of every distinct title seen per video. "
 "`first_seen_at` is when that title first appeared, `observation_n` how often it was "
 "seen.",
 "One of the four best tables in the database for the audit: it is the record of what "
 "creators quietly changed. But a second title does **not** always mean an edit — "
 "YouTube also rotates A/B title+thumbnail bundles (see `video_variants`), so the two "
 "causes must be separated by variant membership. For archive videos the publish→edit "
 "lag is unobservable, because the first observation is the onboarding backfill."),

"video_descriptions": ("Append-on-change history of distinct descriptions per video. "
 "Deduped on `md5(description)` because a btree key caps at ~2,704 bytes (migration 0009).",
 "Starts 2026-05-29, four days after the rest — description tracking was added after "
 "the initial deployment, so pre-05-29 description state is absent."),

"thumbnails": ("Append-on-change history of distinct thumbnails per video, keyed by "
 "perceptual hash. `phash` is bytea, exported as `\\x…` hex.",
 "A new row means the phash changed, which can be a genuine redesign, a YouTube "
 "re-encode, or phash instability on low-detail images — Hamming distance between "
 "successive hashes separates them. `custom_slot` is 98% NULL (only set for A/B slots)."),

"video_variants": ("The A/B experiment log: which (title, thumbnail) bundle YouTube "
 "served to our anonymous client at each poll.",
 "The genuine natural experiment in this database. Bundles are dealt at random to "
 "anonymous clients, which makes per-bundle comparisons quasi-experimental rather than "
 "merely observational. `custom_slot` is 93% NULL. Note the house rule on interpretation: "
 "a bundle wins because the **audience** clicked and watched it — YouTube only adjusts "
 "distribution afterwards."),

"transcripts": ("One row per video; `segments` is the timed caption JSON. 144 MB, the "
 "second-largest table.",
 "**43.3% of rows are `no_transcript` sentinels** with NULL `lang`/`is_generated`/"
 "`is_translated` — written so the scheduler stops retrying. Usable corpus ≈ 12,700 "
 "videos. `lang` has exactly one distinct non-null value. Captions are mostly "
 "auto-generated, so speaking-rate and vocabulary measures inherit ASR error."),

"analysis_video": ("Derived per-video cache (12,711 rows) from the worker's "
 "`analyze-video` job: the transcript-driven report data the dashboard reads.",
 "A cache, not a source. Regenerated when a transcript is newer than the analysis, so "
 "`generated_at` tracks transcript freshness rather than video freshness. Covers 57% of "
 "the corpus — the videos that have a usable transcript."),

"video_heatmap": ("YouTube's 'most replayed' curve per video; `markers` is the "
 "normalised replay-intensity series.",
 "**Severely non-random sample: 1,988 of 22,410 videos (8.9%)** — only hot-tier or "
 ">100k-view videos are captured, and only refreshed once per 24 h. Any statement about "
 "'retention in this corpus' is a statement about popular videos. Starts 2026-06-22."),

"video_ad_segments": ("Sponsor/ad positions per video, merged from the SponsorBlock API "
 "(exact ranges) and our own transcript scan (fuzzy point markers).",
 "785 rows only, starting 2026-06-22. An empty `segments` array is a 'checked, none "
 "found' sentinel, not missing data. SponsorBlock coverage is crowd-sourced and "
 "sparse for German mid-size channels; transcript markers have false positives. Not a "
 "reliable basis for any claim about a specific creator's disclosure practice."),

"video_storyboard": ("Scrubber-preview sprite-sheet geometry per video (1,354 rows).",
 "`sheet_count = 0` is a 'checked, none available' sentinel; `rel_dir`/`ext` are 13% "
 "NULL, which is exactly those sentinels. `total_frames × interval_ms` is an independent "
 "estimate of video length and can cross-check the 32.5%-NULL `duration_s`. Hot/popular "
 "videos only, so the same sampling bias as `video_heatmap`."),

"video_music": ("YouTube's credited 'Music in this video' tracks (253 rows).",
 "Only written when at least one song is credited, and only on videos poll-stats "
 "happened to touch — so absence is not evidence of no music. Too small for inference "
 "beyond description."),

"channel_posts": ("A channel's community/Posts tab (437 rows across 47 channels).",
 "`published_text` is a *relative* string ('vor 3 Tagen') with no absolute timestamp, so "
 "post timing is not recoverable; `sort_index` gives feed order at capture time instead. "
 "`votes_text` is 6.6% NULL. Starts 2026-06-22."),

"analysis_channel": ("Derived per-channel cache, one row per channel.",
 "All 47 rows regenerated on 2026-09-12 (during this snapshot's export window) — so it "
 "reflects current data, but it is a cache and this audit re-derives rather than trusts "
 "it."),

"comments": ("802,502 fetched comments and replies across the corpus. The largest table.",
 "**`published_time_text` is a relative string** ('vor 3 Tagen'), so **exact comment "
 "timestamps do not exist in this database**. `first_seen_at` is when our fetch saw the "
 "comment — a burst in `first_seen_at` is a burst in *our polling*, not in posting, and "
 "hour-of-day patterns in it are our schedule, not the audience's. This kills the "
 "classic 'posting-hour fingerprint' bot test; say so rather than dressing it up. "
 "`parent_id` is 54.5% NULL (top-level comments) and `rank_snapshot` 45.5% NULL "
 "(exactly the replies). Fetch coverage is very uneven across channels: `ct3003` has "
 "108,862 comments over 472 videos while `SmartDome` has 512 over 203."),

"analysis_llm_video": ("Per-video Claude analysis (890 rows).",
 "**A frozen one-off**: every row was generated 2026-06-07 → 06-09 by the manual "
 "`backfill-llm` runner and nothing since. Covers 4.0% of the corpus, and that 4% is "
 "whatever the backfill happened to select — not a random sample. Usable as a topic hint, "
 "not as a corpus measurement."),

"analysis_llm_sponsor": ("Per-brand sponsor deep-dive (201 brands).",
 "All 201 rows generated within 19 minutes on 2026-06-10 — another frozen one-off. "
 "`videos_analyzed` / `comments_analyzed` record what each row was built from."),

"analysis_comments_video": ("Derived per-video comment analysis (2,004 rows).",
 "Covers 8.9% of the corpus. `generated_at` spans 2026-05-25 → 2026-09-12, so unlike the "
 "LLM tables this one is still being refreshed, but coverage is partial."),

"analysis_comments_channel": ("Derived per-channel comment analysis, one row per channel.",
 "All 47 regenerated 2026-09-12. A cache."),

"analysis_network": ("Singleton cache of site-wide graph computations, keyed by `scope` "
 "(147 rows). 15 MB of jsonb.",
 "Includes the channel↔channel shared-audience graph the dashboard renders, plus "
 "per-channel keyword/thumbnail/brand/term scopes. All rows generated 2026-09-12 "
 "12:01–12:43. A cache — this audit rebuilds the commenter-overlap graph from `comments` "
 "and compares."),

"thumbnail_features": ("Pixel-level thumbnail analysis (19,379 rows): colour, brightness, "
 "contrast, colourfulness, busyness via sharp; face count via a small ONNX detector; "
 "text coverage via OCR.",
 "Covers 86% of videos. `source_phash` lets the worker skip re-analysis, so the row "
 "describes whichever thumbnail was current at `generated_at` — not a history. Face count "
 "and OCR coverage carry model error that is not quantified anywhere in the pipeline."),

"comments_meta": ("Per-video comment-fetch bookkeeping (22,410 rows — every video).",
 "`total_fetched` is the honest measure of **our** comment coverage and should be cited "
 "whenever a comment count is presented. `comments_disabled` marks videos where fetching "
 "is impossible."),

"sponsor_quiz_config": ("Kiosk sponsor-quiz on/off choices.",
 "**0 rows.** Per the schema comment, a sponsor with no row counts as enabled — so an "
 "empty table means nobody has ever saved a selection and the quiz runs with the full "
 "whitelist from `apps/api/src/sponsors-config.ts`. Functionally informative, "
 "analytically empty."),

"api_calls": ("Intended collector telemetry: endpoint, units, ok, timestamp.",
 "**0 rows, and no code writes it** — the table is declared in `packages/db/src/schema.ts` "
 "but a grep over `apps/` and `packages/` finds no insert. This is a real gap: the audit "
 "brief expected this table to separate our outages from YouTube's behaviour, and it "
 "cannot. Substituted throughout by timestamp-derived proxies (hourly sample throughput, "
 "per-channel daily coverage, the `likes` NULL rate as a `/next`-failure signal), all "
 "labelled as proxies."),

"kiosk_players": ("Convention-kiosk players, identified by a badge code (6 rows).",
 "Real human interaction data, but n=6. No PII beyond a self-chosen display name."),

"kiosk_scores": ("One row per kiosk play-through (42 rows).",
 "n=42 across several games — descriptive only. `max` is 79% NULL, which is correct for "
 "open-ended games (e.g. a higher/lower streak has no ceiling)."),

"kiosk_seen": ("Which items a player has already been shown per game (343 rows).",
 "Anti-repeat bookkeeping. Useful as a record of how much content each player got "
 "through in a session."),

"kiosk_balances": ("Persistent per-player depot balance for the Video-Börse game (3 rows).",
 "n=3."),

"channel_stats_purged_20260619": ("**Not in `schema.ts`.** 193 rows, `observed_at` "
 "2026-05-25 → 05-27, all columns nullable — the shape of a `CREATE TABLE AS SELECT` "
 "backup.",
 "An undocumented artefact of a manual data operation on or around 2026-06-19 (the name "
 "encodes the date, and ten channels were onboarded that day). `total_views` is 100% NULL "
 "here too, and `video_count` 2.1% NULL. Its provenance is an open question the audit "
 "investigates rather than assumes; it is excluded from all analysis of `channel_stats` "
 "so that the same observations are not counted twice."),
}


def main():
    inv = pd.read_csv(SNAP / "table_inventory.csv").set_index("table")
    cols = pd.read_csv(SNAP / "column_stats.csv")
    missing = [t for t in ORDER if t not in inv.index]
    extra = [t for t in inv.index if t not in ORDER]
    assert not missing, f"inventory is missing {missing}"
    assert not extra, f"inventory has untabled {extra}"
    assert set(NOTES) == set(ORDER), (set(ORDER) - set(NOTES), set(NOTES) - set(ORDER))

    L = []
    L.append("# Data dictionary and freshness report")
    L.append("")
    L.append(f"Snapshot `data/csv-{dk.SNAPSHOT_DATE}/` — **export timestamp (DB clock) "
             f"`{dk.EXPORT_TS}`**. Every number below is computed from that snapshot by "
             f"`scripts/00_recon.py`; this file is assembled by "
             f"`scripts/01_data_dictionary.py`. Per-column detail for all 183 columns is "
             f"in `data-snapshot/column_stats.csv`.")
    L.append("")
    L.append("Observation window: **2026-05-25 20:06 → 2026-09-12 13:44 UTC (110 days)**. "
             "The video archive reaches back to 2008-01-02, but only the 110-day window "
             "was *observed* — the difference is the single most common way to misread "
             "this database.")
    L.append("")
    L.append("## Summary")
    L.append("")
    L.append("| table | rows | cols | dated by | first | last |")
    L.append("|---|---:|---:|---|---|---|")
    for t in ORDER:
        r = inv.loc[t]
        lo = str(r["date_min"])[:19] if pd.notna(r["date_min"]) else "—"
        hi = str(r["date_max"])[:19] if pd.notna(r["date_max"]) else "—"
        L.append(f"| `{t}` | {int(r['rows']):,} | {int(r['cols'])} | "
                 f"`{r['date_column']}` | {lo} | {hi} |")
    L.append("")
    tot = int(inv.loc[ORDER, "rows"].sum())
    L.append(f"31 tables, **{tot:,} rows**, 1,532 MB in Postgres / 338 MB as gzipped CSV. "
             f"Two tables are empty (`api_calls`, `sponsor_quiz_config`) and one is "
             f"undocumented (`channel_stats_purged_20260619`).")
    L.append("")
    L.append("## Known collection gaps")
    L.append("")
    gaps = pd.read_csv(SNAP / "coverage_gaps.csv")
    L.append(f"{len(gaps)} low-coverage runs totalling {int(gaps['hours'].sum())} hours "
             f"({gaps['hours'].sum() / 2634:.1%} of the window), detected as hours with "
             f"fewer than 20% of the median hourly `video_stats` sample count "
             f"(baseline 1,567 samples/h). Full list in `data-snapshot/coverage_gaps.csv`. "
             f"The runs of 6 hours or more:")
    L.append("")
    L.append("| start (UTC) | end (UTC) | hours | samples in run |")
    L.append("|---|---|---:|---:|")
    for _, g in gaps[gaps["hours"] >= 6].sort_values("hours", ascending=False).iterrows():
        L.append(f"| {str(g['start'])[:16]} | {str(g['end'])[:16]} | {int(g['hours'])} | "
                 f"{int(g['samples']):,} |")
    L.append("")
    L.append("The 207-hour run is a genuine blackout and is masked out of every velocity, "
             "changepoint and decrement test in this audit. The cluster of 4–30 hour runs "
             "between 2026-05-28 and 2026-06-08 is the collector's ramp-up, when archive "
             "backfill competed with live polling — different cause, same effect on "
             "sampling density.")
    L.append("")
    L.append("## Tables")
    for t in ORDER:
        r = inv.loc[t]
        c = cols[cols["table"] == t]
        L.append("")
        L.append(f"### `{t}` — {int(r['rows']):,} rows")
        L.append("")
        purpose, caveat = NOTES[t]
        L.append(purpose)
        L.append("")
        L.append(caveat)
        L.append("")
        L.append("| column | dtype | null rate | distinct | min | max |")
        L.append("|---|---|---:|---:|---|---|")
        for _, cr in c.iterrows():
            nr = cr["null_rate"]
            nrs = "—" if pd.isna(nr) else (f"**{nr:.1%}**" if nr > 0.05 else f"{nr:.1%}")
            mn = str(cr["min"])[:26] if pd.notna(cr["min"]) and str(cr["min"]) else "—"
            mx = str(cr["max"])[:26] if pd.notna(cr["max"]) and str(cr["max"]) else "—"
            L.append(f"| `{cr['column']}` | {cr['dtype']} | {nrs} | "
                     f"{int(cr['distinct']):,} | {mn} | {mx} |")

    L.append("")
    L.append("## Columns that are entirely empty")
    L.append("")
    L.append("Worth its own list, because each one closes off an analysis the audit brief "
             "asked for:")
    L.append("")
    L.append("| table.column | consequence |")
    L.append("|---|---|")
    for tc, why in [
        ("video_stats.comments", "no YouTube comment counter; comment counts are our fetch coverage"),
        ("channel_stats.total_views", "no subscriber-vs-total-views divergence"),
        ("channels.country", "no language or geography grouping"),
        ("channels.created_at", "no channel-age grouping"),
        ("api_calls.*", "no collector telemetry; outage detection is by timestamp proxy"),
        ("sponsor_quiz_config.*", "no saved quiz selection (functionally: all sponsors enabled)"),
    ]:
        L.append(f"| `{tc}` | {why} |")
    L.append("")

    out = dk.AUDIT / "DATA_DICTIONARY.md"
    out.write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"wrote {out} ({len(L)} lines, {len(ORDER)} tables)")


if __name__ == "__main__":
    main()
