# Family B — Monotonicity & rewritten history

Executes PLAN.md §2 family B in full: decrements, impossible jumps /
flat-then-cliff staircases, subscriber reversals & rounding, retro-edit
history (titles/descriptions/thumbnails), edit-vs-velocity, and the
`channel_stats_purged_20260619` provenance question.

## Corrections

Two data-integrity issues were found and fixed *during* this family's work,
one by the audit lead, one by this family's own reconciliation checks. Both
are recorded here per AGENT_BRIEF.md rule 3 ("the correction is itself worth
recording").

**1. `video_stats.views = 0` collector sentinel** (found by: audit lead
cross-check pass; independently re-verified by this family in
`20_zero_sentinel.py`). `apps/worker/src/jobs/poll-stats.ts:18` writes
`parseInt(d.viewCount ?? "0", 10)` — when the InnerTube payload has no
`viewCount` field, this silently stores `0` instead of `NULL`. Verified
independently: 94 videos read `views=0` at *every* sample (12,819 samples;
91/94 have `comments_disabled=true`, only 4/94 have a real transcript —
these are access-restricted videos, not zero-view videos), and 380 further
videos mix 40,226 individual `views=0` readings into an otherwise real
series. All three scripts that touch raw view counts
(`20_decrements.py`, `20_jumps.py`, `20_editvelocity.py`) now drop the 94
always-zero videos outright and treat every other `views=0` reading as
missing (row dropped, not imputed). Positive→0 transitions: **15** events
(1,753 views total, largest 1,282, median 2), using the family's standard
adjacent-sample method — confirmed as the canonical figure, matching the
audit lead's post-fix rerun of `03_zero_views_bug.py` exactly (an earlier
"49" the audit lead cited was a stale pre-fix count sent alongside
already-corrected magnitudes from a later run; see `dead_ends.md` #2 for
the closed-out record). Per the audit lead's canonical
`forensics/zero-views-bug/zero_views_bug_stats.csv`, this is 0.041% of
their 36,962 all-decrement-event count and 0.238% of total decrement
magnitude. That 36,962 and this family's own 36,947 (Results §1 below,
`20_decrements.py`) reconcile exactly, not merely approximately:
**36,962 − 15 = 36,947**. The audit lead's figure is the raw screen —
every sample where views fell versus the previous one, including the 15
zero-sentinel artefacts. This family's 36,947 is that same screen *after*
masking the zero-sentinel rows (per the Corrections above), i.e. genuine
decrements only. The two counts were never in tension; they measure two
different things (raw vs. masked) and this family's masked figure —
36,947 — is the one every other number in this report is built on and the
one to quote.

**2. `dk.py` timestamp mis-parsing** (found and fixed by: audit lead, in the
shared toolkit). Postgres `COPY ... CSV` trims trailing zeros from
fractional seconds, producing a mix of `...11.833+00` / `...11.83+00` /
`...11.8+00` / bare `...11+00` shapes in every `timestamptz` column. pandas'
format auto-detection locked onto the first shape it saw and silently
coerced every bare-second timestamp to `NaT` — 3,592 `video_stats` rows and
859 `channel_stats` rows. Because `NaT` sorts last, any
`sort_values(...).groupby(...).shift()` or `.last()` pattern paired a real
reading with a temporally unrelated one, manufacturing phantom decrements
and phantom "latest" values. Fixed centrally in `dk.py`
(`format="ISO8601"`) and the Parquet cache rebuilt; **every script in this
family already called `.dropna(subset=["observed_at"])` before sorting**
(added independently while investigating the channel_stats reversal
analysis — see the docstring in `20_subscribers.py::build_pairs`), so this
family's own numbers did not change materially before vs. after the fix
(verified by re-running all scripts: `20_decrements.py` reported 36,947
view-decrement events both times; `20_subscribers.py` reported 2,173
nonzero subscriber changes both times). This is recorded for completeness
and because it invalidates any number this family *read from another
family's or the shared `data-snapshot/` output* that predates the fix —
notably `data-snapshot/channel_features.csv` / `channel_groups.csv`
(written by `00_recon.py`, which does *not* defensively drop NaT before its
`channel_stats` `.last()` aggregation) may still hold pre-fix subscriber
values for the `grp_size` bucketing. This family does not use that file
for anything reported below, but flags it for the synthesis pass.

## Method notes that apply to every section below

* Every pairwise diff (views, likes, subscribers) is computed on rows
  sorted by `(id, observed_at)` with null `observed_at` dropped **first**.
* "Gap-straddling" means the `[prev_t, t)` interval overlaps a flagged run
  in `data-snapshot/coverage_gaps.csv` (treated as `[start, end+1h)`); the
  2026-08-07..08-15 blackout is also flagged on its own.
* All `views=0` collector-sentinel rows are masked per the Corrections
  section above, everywhere views feed a diff or a rate.
* Minimum-N gates from PLAN.md §1 are enforced (`n too small` printed and no
  effect reported below that line).
* No classical multiple-hypothesis p-value battery was run in this family
  — analyses here are threshold screens (robust-z, CUSUM alarms),
  quantization/rate descriptions, or a single paired bootstrap-CI
  comparison (title n=18, gated out; thumbnail n=406, reported with a CI).
  BH-FDR (PLAN.md §3) does not apply to a single reportable test; it is not
  invoked here for that reason, not skipped by oversight.

## Results by item

**1. Decrements** (`20_decrements.py`). 36,947 of 3,704,581 consecutive
view-sample pairs are decrements (1.00%); 10,368 like-decrements. Median
magnitude 2 views (0.14% relative), median gap between samples 13 minutes.
Only 7.1% straddle a flagged coverage gap — *below* the 12.9% base rate for
all sample pairs (0.5x enrichment, not the expected direction if gaps were
the driver): decrements happen disproportionately in **dense, hot-tier
polling**, not around the collector's known outages. One channel
(WeLoveTechDE) accounts for 43% of total decrement magnitude via a distinct
pattern: repeated ~20-50% view-count drops within minutes on freshly
published videos (age 9-48h) — and this pattern recurs, smaller, across at
least 24 of 47 channels. See `findings.md` #1.

**2. Impossible jumps / staircases** (`20_jumps.py`). A per-channel
robust ceiling on `log1p(views/hour)` (raw-scale MAD collapses on this
heavy-tailed rate — documented as a methodology note, not a dead end)
flags 798 of 746,958 gap-masked growth pairs (0.11%) at z>15. Flat-run
staircases (>=3 identical consecutive readings) are common — 197,040 runs,
median flat duration 14.5h, median cliff step 1 view (0.05% relative): the
signature of a cached/batched public counter, not a manipulation
indicator. CUSUM/EWMA control charts on 47 channels' daily aggregate
tracked-view growth (418 total alarm-days) show alarms cluster tightly
around each channel's onboarding week — an archive-backfill artefact (new
videos with pre-existing views entering the tracked set), not organic
growth or counter tampering. See `findings.md` #2 and #3.

**3. Subscriber reversals & rounding** (`20_subscribers.py`). Rounding
step scales cleanly with magnitude: 1 subscriber below 1k, 10 at 1k-10k,
100 at 10k-100k, 1,000 at 100k-500k (Bland-Altman plots show this as
discrete horizontal bands). Of 2,173 nonzero subscriber-count changes,
284 (13.1%) are decreases, but only **7** (0.32% of all changes) exceed
one rounding step — listed individually in
`tables/subscriber_reversals_gt1step.csv`. Subscribers vs. tracked-video
view sum (an explicitly *different* quantity from `channel_stats
.total_views`, which is 100% NULL) shows tracked views growing far faster
than subscribers in indexed terms, dominated by archive-backfill inflow
rather than audience growth. See `findings.md` #4.

**4. Retro-edits** (`20_retroedits.py`). 885 canonical-title-change
events on 611 videos; 84.2% are linked to a `video_variants` A/B bundle
(YouTube's own rotation, not a creator edit) and excluded from the "clean
edit" set. Only 140 clean title edits remain, median lag 673h (~28 days)
after publish. Thumbnails show the opposite skew: 4,220 swap events, only
9.7% rotation-linked — thumbnails in this corpus are mostly genuinely
creator-edited, titles mostly platform-rotated. Thumbnail Hamming distance
(64-bit phash) separates re-encodes (<=4 bits, 11.3%) from real redesigns
(>12 bits, 38.8%). See `findings.md` #5.

**5. Edit vs. velocity** (`20_editvelocity.py`). `[observational+controls]`
throughout — reverse causation (edits often follow underperformance) and
natural attention decay are named, unaddressed confounds. Title-edit
pairs: n=18 after the density+no-gap gate, below the n=30 minimum, **not
reported**. Thumbnail-swap pairs: n=406, median log(after/before) velocity
ratio -0.12 [-0.17, -0.06] (95% bootstrap CI) — velocity is *lower*, not
higher, in the 24h after a thumbnail swap for the median video. See
`findings.md` #6 for the causal caveats.

**6. `channel_stats_purged_20260619` provenance** (`20_purged_provenance.py`).
193 rows, 5 of the 47 channels (all from the first 14-channel onboarding
wave), 2026-05-25 20:06 – 05-27 11:32. Fully disjoint from live
`channel_stats` in `(channel_id, observed_at)` (zero key overlap). Purged
values are implausible against each channel's own later live values (e.g.
`smartrev` purged=349 vs. live 24,000-24,300; `CTechMedia` purged=119 vs.
live 17,800-19,800), and one exact cross-channel match is found:
`Smarthomeyourself`'s purged reading of 136,000 equals `simon42`'s real
first-ever live subscriber count. No commit in this repo's 50-commit
history references the table (`git log --all -S"channel_stats_purged"`
and a full-history `git grep` both return nothing). See `findings.md` #7.

## Figures (16)

`b_decrements_calendar`, `b_decrements_waterfall`, `b_decrements_gap_share`,
`b_jumps_ceiling_scatter`, `b_staircase_lagstep`, `b_cusum_smallmultiples`,
`b_ewma_control_chart`, `b_subscriber_blandaltman`,
`b_subscriber_rounding_steps`, `b_subs_vs_trackedviews_index`,
`b_edit_lag_ecdf`, `b_thumbnail_hamming_lagstep`, `b_edits_per_video_hist`,
`b_editvelocity_paired`, `b_zero_sentinel_by_channel`,
`b_purged_provenance_subscribers`. Exotic forms delivered per PLAN.md §4:
Bland-Altman, waterfall, CUSUM, EWMA control chart, calendar heatmap,
lag/step plot (x2).

## Scripts (7, all `analysis/audit-2026-09-12/scripts/20_*.py`)

`20_decrements.py`, `20_jumps.py`, `20_subscribers.py`, `20_retroedits.py`,
`20_editvelocity.py`, `20_purged_provenance.py`, `20_zero_sentinel.py`.
Each is independently runnable end to end (`python scripts/20_name.py`) and
writes its own tables to `tables/` and figures via `dk.save`.

## Tables

21 CSVs in `tables/` — see each script's docstring for what it writes.
