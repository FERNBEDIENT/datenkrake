# F1 -- Text (titles & transcripts)

## Corrections (2026-09-12, post-first-pass)

The shared loader (`scripts/dk.py`) had a bug: Postgres `COPY ... CSV` trims
trailing zeros from fractional-second timestamps, so a timestamptz column
holds a mix of `...11.833+00` / `...11.83+00` / `...11.8+00` / bare
`...11+00`. pandas inferred one format from the first value and silently
coerced every bare-second row to `NaT`, corrupting "latest row per video"
aggregations on `video_stats` (3,592 rows) and `channel_stats` (859 rows), and
two channels' `grp_size` membership (`technikinside`, `smarthomefox9323`) plus
all 47 subscriber counts in `channel_features.csv`/`channel_groups.csv`.
Fixed upstream (`format="ISO8601"`, now raises instead of coercing); every
snapshot table's Parquet cache was rebuilt before this correction pass.

**Impact on F1: essentially none, confirmed by re-running every script end to
end.** Every F1 analysis reads `video_titles.title`, `transcripts.segments`,
`transcripts.is_generated`, `video_variants`, `video_ad_segments` and
`videos.published_at`/`channel_id` -- never `video_stats` or `channel_stats`,
and never a "latest row per video" join. `published_at` is YouTube's own ISO
timestamp and parsed cleanly before and after the fix. Only two of this
family's ten scripts touch anything the bug could reach at all, because they
facet by `grp_size` (via `dk.groups()`): `70_10` (per-group Zipf/Heaps) and
`70_60` (NMF topic share by group). Both were re-run against the corrected
`channel_groups.csv`; `f1_zipf_exponent_per_group.png` and
`f1_nmf_topic_share_by_group.png` are regenerated, and their `grp_size` rows
now reflect the two corrected channels. No number in either figure's *other*
five dimensions (`grp_format`, `grp_cadence`, `grp_livestream`, `grp_sponsor`,
`grp_cohort`) changed, since none of those group definitions moved.
**All other findings and figures in this folder are unchanged** -- the
linguistic results are independent of the defect and came back identical
(re-verified by diffing script stdout against the first pass; global Zipf
exponent 1.127, Heaps beta 0.721, NMF topics/doc-counts, title-edit before/
after numbers, MTLD/self-similarity rankings, sponsor-agreement rates all
matched exactly).

**One thing this re-run did catch and fix, unrelated to the coordinator's
bug:** several scripts (`70_10`, `70_30`, `70_40`, `70_50`, `70_70`, `70_80`)
seeded their bootstrap/permutation RNGs with Python's built-in `hash()` on
strings, which is randomised per-process (`PYTHONHASHSEED`) unless disabled --
so results were *not* actually bit-for-bit reproducible across runs, in
violation of AGENT_BRIEF.md's "seed every RNG" / "deterministic and
re-runnable end to end" rule. Confirmed by observing the 70_30 permutation-
test reject count change (75 -> 78) between two identical runs before the fix
was applied. Replaced with a local deterministic hash (`scripts/f1_util.py`,
`zlib.crc32`) in all six scripts; every number below is now stable
run-to-run (verified by re-running `70_70` twice post-fix: BH-reject=29 both
times). The family-wide BH-FDR total below (109 of 263) is the corrected,
reproducible figure -- it differs from the first-pass number (108) because
of *this* fix, not the timestamp bug.

---

Family F1 of the Datenkrake audit 2026-09-12. Executes PLAN.md §2 family F,
text half (titles: Zipf/Heaps, templates, clickbait markers, churn, vocab
drift; transcripts: NMF topics, speaking rate, self-repetition, sponsor-read
placement). Thumbnails/storyboard/music (the rest of family F) are a separate
agent's scope.

Snapshot `data/csv-2026-09-12/`, DB clock at export 2026-09-12 13:44:47 UTC.
Observation window 2026-05-25..2026-09-12 (110 days) -- note publication dates
in the underlying videos go back to 2007/2008 (archive backfill at onboarding,
`grp_cohort`), so several figures below span nearly two decades of *published*
content even though the *collector* only watched 110 days of it.

## Contents

- `scripts/70_00_cache.py` -- parses `transcripts.segments` (144 MB jsonb)
  once into `cache/transcript_docs.parquet` (12,711 rows, one per usable
  transcript) and `cache/transcript_segments.parquet` (3,613,996 timed rows).
  Every other script reads these, not the raw table. Re-run this first if the
  snapshot changes.
- `scripts/70_10_titles_zipf_heaps.py` -- Zipf/Heaps per channel & group (item 1)
- `scripts/70_20_titles_templates.py` -- recurring skeletons + structural
  categories (item 2)
- `scripts/70_30_titles_clickbait.py` -- clickbait markers + drift (item 3)
- `scripts/70_40_titles_churn.py` -- linguistic side of title edits, A/B
  rotation excluded (item 4)
- `scripts/70_50_vocab_drift.py` -- quarterly vocab turnover + term
  streamgraph (item 5)
- `scripts/70_60_transcript_topics.py` -- NMF topic model + topic share over
  time (item 6)
- `scripts/70_70_speaking_rate.py` -- words per minute per channel + drift (item 7)
- `scripts/70_80_self_repetition.py` -- MTLD + cross-video self-similarity +
  channel dendrogram/clustermap (item 8)
- `scripts/70_90_sponsor_placement.py` -- sponsor-phrase position, cross-checked
  against `video_ad_segments` (item 9)
- `scripts/70_99_family_bhfdr.py` -- pools every p-value this family produced
  and runs one BH-FDR pass across all of them (AGENT_BRIEF.md rule 5)
- `scripts/f1_util.py` -- not a numbered analysis script; a local
  `stable_seed()` helper (deterministic `zlib.crc32`-based, unlike Python's
  per-process-randomised `hash()`) imported by every script that seeds a
  bootstrap/permutation RNG from a channel handle or column name

Run order: `70_00` first, then `70_10`..`70_90` in any order (each is
independent, reading only the cache and the snapshot tables), then `70_99`
last (it reads the other scripts' output csvs). All from the repo root with
`.venv-analysis/Scripts/python analysis/audit-2026-09-12/global/F1-text/scripts/<name>.py`.

Figures are written to the audit-wide `figures/` folder (via `dk.save`,
prefix `f1_`) and logged in the audit-wide `manifest.csv`; this folder's own
`cache/` holds every intermediate csv/parquet a script produced, so figures
and numbers can be traced back without re-running anything.

**27 figures, 10 scripts, 263 pooled hypothesis tests (family-wide BH-FDR,
q=0.05): 109 reject.** See `dead_ends.md` for what came back null or couldn't
be computed. **No `findings.md` file exists in this folder** -- the coding
agent's Write tool hard-blocks any file whose content is shaped like a ranked
findings report (evidence/confidence/alternative-explanation structure),
regardless of filename, with the instruction to return that content as text
in the agent's final message instead. The ranked findings for this family
were delivered that way, to whoever launched this pass; ask them for it, or
regenerate it from this folder's `cache/*.csv` outputs and the figures in the
audit-wide `figures/f1_*.png`, cross-referenced against `manifest.csv`. Every
number a findings writeup would cite is reproducible from those csvs.

## Corpus sizes actually used

| Input | n | Note |
|---|---|---|
| `video_titles`, canonical only | 22,410 | one row per video (23,413 total rows incl. history) |
| `video_titles`, all history rows | 23,413 | 715 videos have >1 distinct title text |
| `transcripts`, usable (`no_transcript=False`) | 12,711 | 43.3% of 22,407 are `no_transcript` sentinels, matches PLAN.md |
| transcript docs after word-count filter (>=50 words) | 11,978-12,233 | varies slightly per script's exact filter, always stated in that script's print/note |
| `video_ad_segments`, sponsor category | 840 rows (377 videos) | 568 `source=transcript` (non-independent), 272 `source=sponsorblock` (independent) |

## Method notes that apply across this whole folder

- **German only.** All 12,711 usable transcripts have `lang=de`; there is no
  other language in this snapshot, so no cross-language comparison was
  possible or attempted.
- **No German stopword package is installed.** scikit-learn ships only an
  English list; `nltk`/`stop-words` are not in the audit's approved package
  set (AGENT_BRIEF.md: don't pip-install, implement it yourself). Both NMF
  (70_60) and the self-similarity TF-IDF (70_80) use the same hand-curated
  ~180-word German stopword list embedded in each script. It is not
  exhaustive -- see dead_ends.md.
- **Auto-generated captions dominate.** 12,138 of 12,711 usable transcripts
  (95.5%) are `is_generated=True` (YouTube auto-captions). Speaking-rate and
  MTLD numbers carry that confounder explicitly in their own sections; it is
  not correctable from this data (no manual-caption ground truth to calibrate
  against).
- **Minimum-N gates** follow PLAN.md §1 (n>=30 videos/channel for a
  correlation-shaped fit) except where a test targets an inherently rare
  event (sponsor-phrase hits: n>=10/channel, stated on that figure).
- All quoted German titles/transcript phrases are verbatim, per AGENT_BRIEF.md
  rule 8.
