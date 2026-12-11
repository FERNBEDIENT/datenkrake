# Family E — Anomaly / suspicious activity

Executes PLAN.md §2E in full. Output of `scripts/60_*.py`, run against the
`data/csv-2026-09-12` snapshot (DB clock at export 2026-09-12 13:44:47 UTC).
Figures are in `../../figures/` (prefix `e_`), provenance for every one is in
`../../manifest.csv`. This document is the entry point; `findings.md` has the
ranked, evidence-cited claims and `dead_ends.md` has what came back null.

**Tone note, read before the numbers below**: every channel and account in
this family's data is real. Nothing here is reported as fraud unless it
survives an adversarial read with a named, ruled-out alternative — and mostly
it doesn't. The headline result of this family is closer to "the obvious
screens for gaming this platform come back empty or explain themselves" than
"we found something." That is itself the finding, and it is reported as such,
not hedged away.

## Corrections (post first-pass)

The first pass of this family ran on data with a bug in the shared `dk.py`
loader: Postgres `COPY ... CSV` trims trailing zeros from fractional
seconds, so a `timestamptz` column holds a mix of `...11.833+00`,
`...11.83+00`, `...11.8+00`, and bare `...11+00`. pandas inferred one format
from the first value and, with `errors="coerce"`, silently turned every
bare-second timestamp into `NaT` — **3,592 rows in `video_stats`, 859 in
`channel_stats`**. Because `NaT` sorts last, every "sort by `observed_at`,
take the last row" aggregation in this family could have picked the wrong
sample. The loader was fixed (`format="ISO8601"`, now raises instead of
coercing on future data loss) and the Parquet cache rebuilt upstream of this
audit; separately, a real collector bug was identified by the cross-check
pass (`forensics/zero-views-bug/`): `poll-stats.ts:18` writes `views=0`
instead of `NULL` when the `/player` payload has no `viewCount`, producing
94 videos permanently stuck at 0 views (73 with a logically-impossible
positive like count) plus 40,226 transient zero readings on 380 otherwise
normal videos.

**What actually changed in this family's numbers, checked scripts one by
one:**

* `60_comment_duplicates.py`, `60_comment_profile.py`, `60_comment_network.py`,
  `60_sponsor_disclosure.py` — **provably unaffected**: none of these scripts
  load `video_stats` or `channel_stats` at all (verified by grep, not
  assumption), so neither bug can reach them. `60_comment_profile.py` was
  re-run as a spot-check control after the fix and produced byte-identical
  headline numbers to the first pass.
* `60_engagement_outliers.py` — loads `video_stats`. Already applied a
  `views ≥ 100` filter in the first pass, which incidentally already excluded
  every `views=0` collector-bug row; re-run after the loader fix produced
  **identical output** to the pre-fix run (1,801 flagged outliers, same
  BH-FDR counts) — the specific "latest sample" rows this analysis touches
  happened not to be among the corrupted 3,592/859. The `views=0` exclusion
  is now also stated explicitly in the script (crediting the cross-check
  pass) rather than being an accidental side effect of the noise filter.
* `60_bought_view_signature.py` — the most exposed script in this family (a
  velocity/ratio test differenced across timestamp pairs), re-run after the
  loader fix with two additional, explicit fixes: (1) `views=0` rows are now
  dropped entirely before any interval is computed (previously only
  NaN-guarded on the ratio side, which happened to already protect the joint
  test but not the velocity series or a channel's z-scale — see
  `dead_ends.md`), and (2) a separate real bug in this script's own gap
  logic, caught while investigating high-z candidates: intervals that *span*
  the 207h blackout without either endpoint sitting inside it were not being
  excluded. Raw joint-condition hits moved from 84,062 → 83,770 (−0.3%,
  immaterial), and **the final strict shortlist — the number that matters —
  stayed at exactly 1 candidate, the same video, before and after every fix**.
* `60_retention_shapes.py` — loads `video_stats` only for the sampling-bias
  comparison table (median views of heatmap vs. non-heatmap videos). Re-run:
  median views for the non-heatmap group moved 2,908.5 → 2,962.0 (+1.9%) and
  for the heatmap group 98,965 → 99,374.5 (+0.4%) — small, expected shifts
  from a handful of corrected "latest sample" picks, no change to any flag
  count or the substantive finding.

**No flagged video or channel dropped off any list as a direct result of the
correction.** The closest thing to rule 4's "concrete example" is structural
rather than a single dropped row: the bought-view test's raw hit count moved
by 292 (0.3%) purely from the timestamp fix, and its final answer (1
survivor) was identical throughout — which is itself the intended
illustration that an anomaly needs a data-quality check before it needs an
explanation: here, the data-quality check changed the *size of the haystack*
by a few hundred, not the needle.

## What was run

`data/author_channel_spread_tail.csv` and `data/dup_exact_cross_channel.csv` are not in
this repository because they contain commenter ids and comment texts. The scripts below
write them again from a database that has the comments.

| # | Task (PLAN §2E) | Script | Output |
|---|---|---|---|
| 1 | Engagement-ratio outliers | `60_engagement_outliers.py` | `data/engagement_ratios.csv`, `data/engagement_outliers.csv`, `e_engagement_raincloud_likes`, `e_engagement_raincloud_comments` |
| 2a | Comment burst timing | `60_comment_profile.py` | `data/burst_candidates.csv` |
| 2b | Duplicate / near-duplicate comment text | `60_comment_duplicates.py` | `data/dup_exact_summary.csv`, `data/dup_exact_cross_channel.csv`, `data/dup_near_candidates.csv`, `e_dup_funnel` |
| 2c | Cross-channel commenter accounts (+ network) | `60_comment_profile.py`, `60_comment_network.py` | `data/author_channel_spread*.csv`, `data/channel_overlap_matrix.csv`, `e_channel_overlap_expected`, `e_network_force/matrix/chord/arc` |
| 2d | Single-lifetime accounts | `60_comment_profile.py` | `data/single_lifetime_by_channel.csv`, `e_single_lifetime_share` |
| 2e | Comment quality distributions | `60_comment_profile.py` | `data/comment_quality_summary.csv` |
| 2f | Posting-hour fingerprint | `60_comment_profile.py` | `data/posting_hour_fingerprint.csv`, `e_posting_hour_fingerprint` |
| 3 | Bought-view signature (joint test) | `60_bought_view_signature.py` | `data/bought_view_candidates.csv`, `data/bought_view_review_shortlist.csv`, `e_bought_view_funnel` |
| 4 | Retention (most-replayed heatmap) shapes | `60_retention_shapes.py` | `data/heatmap_shape_flags.csv`, `data/heatmap_sampling_bias.csv`, `e_retention_envelope`, `e_retention_peak_position` |
| 5 | Sponsor/ad disclosure | `60_sponsor_disclosure.py` | `data/sponsor_disclosure_summary.csv`, `data/sponsor_disclosure_crosstab.csv`, `e_sponsor_disclosure_mosaic` |

Run order does not matter; each script loads independently from `dk.load()`.
Re-run any of them with `.venv-analysis/Scripts/python.exe
analysis/audit-2026-09-12/forensics/E-anomaly/scripts/60_<name>.py` from the
repo root. All RNGs seeded at 0.

## Hard limits that shape every result below (repeated from AGENT_BRIEF)

* **`published_time_text` is relative ("vor 3 Tagen"), not a timestamp.**
  `first_seen_at` is when *our poller* first captured a comment, not when it
  was posted. Section 2a and 2f are written around this constraint explicitly
  — see the docstring of `60_comment_profile.py`.
* **`video_stats.comments` is 100% NULL by design.** Every comment-count
  number in this family comes from `comments_meta.total_fetched` or row
  counts in `comments` — our fetch coverage, not YouTube's counter.
* **The 2026-08-07→08-15 blackout (207h) and 90 other flagged coverage gaps**
  are masked out of the bought-view-signature velocity test — including
  intervals that *span* a gap without either endpoint sitting inside one,
  which was a real bug caught and fixed during this run (see `dead_ends.md`
  and the script's `build_span_mask`).
* **`video_heatmap` sampling is not random**: only hot-tier or >100k-view
  videos get a heatmap (confirmed empirically: `heatmap_sampling_bias.csv`
  shows 0% of heatmap-carrying videos are currently hot-tier, median views
  99,374.5 vs. 2,962.0 for the rest of the corpus).
* **YouTube's own metric lag is a structural confound for §3**: a view is
  counted the instant a video plays; a like requires a second, deliberate
  action. Any sudden view-velocity increase therefore mechanically dilutes
  the likes/views ratio for one interval, *regardless of cause*. This alone
  explains why the naively-specified joint test in §3 flags 18-22% of all
  eligible intervals — see `findings.md` #1 dead-end analysis in `dead_ends.md`.

## Method notes worth knowing before reading findings.md

* **Robust z is always computed within-channel or within-bracket**, never
  globally, per the brief. Channels are gated at n≥30 videos (engagement
  ratios) or n≥200 intervals (bought-view test) before a z-score is reported;
  below that the cell is `NaN`, not silently dropped.
* **Near-duplicate comment detection** uses word 3-gram shingling + a
  hand-rolled MinHash (K=16, `zlib.crc32`-based permutation hashes, no
  external MinHash/LSH library) with 8×2 LSH banding, verified against exact
  Jaccard on the shingle sets for the ~3.1M candidate pairs the banding
  produces. Scope: normalised comment text 25-250 characters. This turned out
  to matter a great deal for interpretation — see `findings.md` #2.
* **The cross-channel commenter-overlap network** (task 2c's network figures)
  has 47 nodes (channels) and edge weight = Jaccard overlap of the two
  channels' distinct `author_channel_id` sets. All four views (force,
  matrix, chord, arc) are built from the same weight matrix; force/chord/arc
  are sparsified to each node's top-3 edges for legibility, the matrix shows
  the dense 47×47 grid.
* **BH-FDR** (`dk.bh_fdr`) is applied to the one part of this family shaped
  like a classical per-observation hypothesis test: the channel-level
  engagement-ratio z-scores (46,018 tests across 3 ratios, two-sided normal
  approximation on the robust z — noted as an approximation since engagement
  ratios are heavy-tailed, not Gaussian). The other screens in this family
  (burst detection, duplicate detection, the bought-view joint condition,
  retention-shape flags) are threshold/flagging exercises on percentiles or
  fixed z-cutoffs, not calibrated p-value tests, and are reported as such
  rather than dressed up with a BH-FDR pass that wouldn't mean anything.

## Figure count

15 figures under the `e_` prefix (see manifest.csv for full provenance):
`e_engagement_raincloud_likes`, `e_engagement_raincloud_comments`,
`e_dup_funnel`, `e_channel_overlap_expected`, `e_posting_hour_fingerprint`,
`e_single_lifetime_share`, `e_network_force`, `e_network_matrix`,
`e_network_chord`, `e_network_arc`, `e_bought_view_funnel`,
`e_retention_envelope`, `e_retention_peak_position`,
`e_sponsor_disclosure_mosaic` (14 distinct names — `e_engagement_raincloud_*`
count as 2 — plus the network family counts as 4, total 15 PNG files).

Figure forms delivered per PLAN §4: raincloud (violin+beeswarm) for
engagement ratios; force-directed + adjacency matrix + chord + arc for the
same commenter-overlap network; funnel-style effect-vs-N for the bought-view
signature and for near-duplicate detection; a mosaic for the sponsor
cross-tab.

## Test count

* 46,018 BH-FDR-corrected z-tests (engagement ratios, channel-level, 3 ratios).
* 3 percentile-threshold shape flags × 1,988 videos (retention shapes; not
  independent per-video tests, corpus-relative percentile cuts).
* 1 joint threshold screen over 442,544 gap-masked, artefact-filtered
  intervals (bought-view signature) — reported as a screen, not a calibrated
  test (see limit above).
* 1 burst-concentration threshold screen over 4,091 videos with narrow-bucket
  comments.
* ~3.1M LSH candidate pairs reduced to 120,524 verified near-duplicate pairs
  by exact Jaccard (not a hypothesis test; a detection pipeline).

See `findings.md` for what any of this actually turned up.
