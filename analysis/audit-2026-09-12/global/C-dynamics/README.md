# Family C — time series / dynamics

## Corrections (re-run after the `dk.py` timestamp-parsing fix)

The first pass ran on data with a bug in the shared loader (`scripts/dk.py`,
not this family's code): Postgres `COPY ... CSV` trims trailing zeros from
fractional seconds, so a `timestamptz` column holds a mix of shapes
(`...11.833+00`, `...11.83+00`, `...11.8+00`, bare `...11+00`); the old
`pd.to_datetime(..., errors="coerce")` inferred one format from the first
value and silently turned every bare-second timestamp into `NaT` — 3,592
rows in `video_stats`, 859 in `channel_stats` corpus-wide. Fixed upstream
with `format="ISO8601"`. Every method in this family consumes
`observed_at` ordering, so the whole family was re-run end to end after
deleting `global/C-dynamics/cache/*` and confirming (`vs["observed_at"].isna().sum()
== 0`) the rebuilt Parquet cache carries zero `NaT`.

**What actually changed: very little, and it is verified, not assumed.**
Before → after: velocity fits 18,524 → 18,536 (+12), decay-law fits 10,660 →
10,666 (+6), decay half-life computable 7,081 → 7,084 (+3), median half-life
9.2195 → 9.2219 days (same to 1 decimal), AIC-favours-exponential 79.79% →
79.80%, changepoint-eligible videos 6,491 → 6,491 (unchanged), total PELT
changepoints 71 → 71 (unchanged), BinSeg 1,172 → 1,173 (+1). **The flagship
changepoint/edit-event co-occurrence result is numerically identical down to
every decimal**: excess = +5.6pp, CI [0.0, +10.9]pp, p=0.0705, n=55 — both
before and after. Kaplan-Meier is also unchanged: the live-tracked cohort
(1,739 videos) and its event/censoring counts at N=1,000/10,000/100,000
(1,231/344/47 events) are identical before and after.

This was checked, not assumed: I re-parsed the raw `video_stats.csv.gz` with
the *old* buggy method restricted to the 55 videos behind the co-occurrence
test, and confirmed **25 of the 55 had at least one genuinely corrupted
sample** under the old parser — so the identical result is not because those
videos were untouched by the bug. It survives because of how this family's
central design choice interacts with the bug: every daily-grid method
(velocity, decay, changepoints, control charts) aggregates
"last real value per calendar day" via `pandas.groupby`, which drops `NaT`
group keys by default — so a corrupted sample was silently excluded from its
own day's aggregate rather than corrupting the sort order of the *other*,
valid samples around it. It only mattered when a corrupted sample was the
sole observation for its day (which the small movements above — +12, +6,
+3, +1 videos crossing a gate — are the visible trace of), not systematically.
`30_survival.py` uses raw (non-daily-grid) samples, and there the "first
crossing of N views" logic is naturally biased toward real, early-sorted
timestamps over the (`NaT`-sorts-last) corrupted ones, which is the likely
reason it also came back unchanged. Two things in this family were **never
exposed to this bug at all**: the edit-event timestamps
(`video_titles`/`thumbnails`/`video_variants.first_seen_at`, a different
column family the bug did not touch — confirmed identical: 4,431 edit
events before and after) and the upload-cadence/weekday/polar-rhythm figures
(`videos.published_at`, also untouched).

**Bottom line for the two findings the coordinator most wanted re-checked:**
the "no 7-day periodicity" null survives (periodogram and ACF numbers
unchanged to the decimal), "exponential decay dominates" survives (79.8%
unchanged), and the changepoint co-occurrence figure **did not move** — its
weak, non-significant result (p=0.070) is not an artefact of the timestamp
bug. All figures below were regenerated from the corrected run; all numbers
in this README and in `findings.md` are the post-fix numbers. Wall clock for
the corrected heavy pass: 273s (vs. 278s originally — noise, not signal).

---

Executes PLAN.md Sec.2-C in full: velocity/acceleration, attention half-life and
decay-law fits, changepoint detection with a population-level permutation test,
periodicity, Kaplan-Meier survival, and CUSUM/EWMA control charts.

Scripts (run in this order; `scripts/` is the shared audit scripts folder):

| script | covers | depends on |
|---|---|---|
| `scripts/30_common.py` | shared library (gap mask, daily grid, SG filter, decay fit, PELT/BinSeg) | — |
| `scripts/30_pipeline.py` | items 1-3: velocity/accel, decay fits, changepoints + permutation test | `30_common.py` |
| `scripts/30_periodicity.py` | item 4: cadence, weekday×hour, ACF, Lomb-Scargle | cache from `30_pipeline.py` |
| `scripts/30_survival.py` | item 5: Kaplan-Meier | independent (loads `video_stats` directly) |
| `scripts/30_control_charts.py` | item 6: CUSUM/EWMA | cache from `30_pipeline.py` |

`30_common.py` cannot be `import`ed by its numeric-leading filename; the other
three scripts load it via `importlib.util.spec_from_file_location`. This is
deliberate (keeps the `30_` ownership prefix on every file in `scripts/`) and
is noted here so the pattern doesn't look like a mistake.

Re-run end to end from a clean checkout:

```
.venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_pipeline.py --force
.venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_periodicity.py
.venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_survival.py
.venv-analysis/Scripts/python analysis/audit-2026-09-12/scripts/30_control_charts.py
```

`30_pipeline.py` without `--force` reuses `global/C-dynamics/cache/*.parquet`
if present (the point of the cache: re-running figures or the downstream
scripts does not repeat the heavy per-video pass). `--limit N` is a dev-only
flag for fast iteration and always forces a recompute (it does **not** write a
representative cache, since the run for this report used the full corpus).

**Wall clock, full corpus, this machine (shared with several other audit
agents running concurrently — a quiet machine would be faster):** the heavy
pass in `30_pipeline.py` (daily-grid build + Savitzky-Golay + decay fit + PELT
+ BinSeg for every qualifying video, 22,410 videos scanned) took **273s**.
`30_periodicity.py`, `30_survival.py`, `30_control_charts.py` each run in
well under a minute given the cache.

## The one design decision that shapes every figure in this family

**The common grid is daily and the same for every video — not a per-video
adaptive grid.** Polling is tiered by video age (hot ≤48h → 5min, warm ≤30d →
1h, cool ≤180d → 6h, cold → 24h), so a single video's own sampling density
changes as it ages within its own lifetime, not just across videos. A
per-video grid built from that video's own median sampling interval would
still carry that within-video confound. Collapsing every video to one
calendar-day grid (last cumulative-views observation per UTC day) removes it
at the cost of losing sub-day structure in the first 24-48h. That tradeoff is
accepted for every population-level claim below (velocity/accel
distributions, decay half-life, changepoints, periodicity, control charts).
Kaplan-Meier (item 5) is the one exception: it uses the raw gap-masked
samples, not the daily grid, because event-time resolution (when did a video
first cross N views) benefits from the finer native sampling and a coarsened
grid would only lose precision, not remove a confound (see `30_survival.py`
docstring). Where a figure needs sub-day resolution (recurrence plot, lag
plot, phase-space trajectory), it is built from one hand-picked
high-coverage video's native daily grid and is explicitly labelled an
individual example, not a population claim.

## Gap masking (blackout + the other 90 flagged runs)

Masking is done at the **sample level**, before the per-day last-value
aggregation: any `video_stats` row whose `observed_at` falls inside one of
the 91 flagged windows in `data-snapshot/coverage_gaps.csv` (incl. the
2026-08-07→08-15 207h blackout) is dropped before grouping by day. A
calendar day is only lost if it ends up with zero surviving samples — a
short 1h flag does not blank the whole day around it, only the (typically
small) fraction of samples inside it. Days with no real observation within 3
days of one stay `NaN` and are never bridged by interpolation; SG filtering,
decay fits and changepoint detection all run per contiguous valid run and
never cross a `NaN`.

An earlier version of `daily_series()` masked at day-granularity
(`floor(gap_start)` to `ceil(gap_end)`), which for the 91 mostly-short gap
windows in this corpus blanked **~37 of 60 days** for a test video whose
window barely touched a handful of 1h flags — a bug, caught by inspection
before the full run, fixed to sample-level masking. Mentioned here because it
is exactly the kind of silent-data-loss bug this audit is trying to catch
elsewhere.

**How much the masking structurally prevents:** an unmasked sensitivity pass
(same PELT settings, no gap masking, 1,500 sampled changepoint-eligible
videos) found 21 candidate changepoints total, of which **11 (52%)** fell
within ±24h of a flagged coverage-gap boundary. The masked pipeline cannot
place a changepoint inside a masked gap at all — masking a gap forces those
days to `NaN`, which structurally breaks every video's series into
gap-free runs at that boundary, so a changepoint literally cannot land there.
The 11/21 figure is the size of the problem masking prevents, not a residual.

## Minimum-N gates (stated once here, used by every script in this family)

| analysis | gate | population size |
|---|---|---|
| velocity / acceleration (SG filter) | ≥15 contiguous valid daily-grid days | 18,536 / 22,410 videos |
| decay-law fit (AIC exp vs. power) | ≥10 valid post-peak tail days | 10,666 / 22,410 videos |
| decay half-life (empirical) | fit exists **and** the tail actually crosses 50% of peak within the window | 7,084 / 10,666 fitted videos (the other 3,582 are still decaying at snapshot time — right-censored, not computed as zero) |
| changepoints (PELT + BinSeg) | ≥40 contiguous valid daily-grid days | 6,491 / 22,410 videos |
| ridgeline (half-life by channel) | ≥8 decay fits with a computable half-life, per channel | 20 channels shown |
| Kaplan-Meier, per channel | ≥8 live-tracked videos | 12 channels shown (small multiples) |
| Kaplan-Meier, per `grp_size` bracket | ≥15 live-tracked videos | 5/5 brackets shown |
| upload cadence, per channel | ≥5 in-window uploads | 38 / 47 channels |
| Lomb-Scargle periodogram, per channel | ≥60 valid daily-agg days | 45 / 47 channels |
| control chart (CUSUM/EWMA), per channel | ≥30 valid daily-agg days | 47 / 47 channels |

Cells below gate print `n too small` and are skipped, per AGENT_BRIEF.md §4.

## Left-truncation and the survival cohort

Archive videos were backfilled at channel onboarding: `first_seen_at` is when
the crawler discovered the video, not when it was published, so "time from
publish to N views" is unobservable for them (by the time we saw them they
could already be years old with millions of views). `30_survival.py`
restricts Kaplan-Meier to the **live-tracked cohort**: videos whose
`first_seen_at` is within 2 days of `published_at`, i.e. videos we were
actually watching grow from ~0 views. That is **1,739 of 22,410 videos
(7.8%)**; the remaining 20,671 (92.2%) are excluded from survival analysis
entirely, not imputed or approximated. This is the "surviving N" the brief
asks to be stated.

## Statistical test count (for the audit's cross-family BH-FDR ledger)

Family C ran **one** formal hypothesis test with a p-value: the changepoint /
edit-event co-occurrence permutation test (`fig_cooccurrence`, below).
Everything else in this family (decay-law AIC comparison, Lomb-Scargle 7-day
strength, ACF, Kaplan-Meier, CUSUM/EWMA) is descriptive with confidence
intervals, not a p-value-bearing test, and is not part of the BH-FDR
denominator. `dk.bh_fdr` on a single p-value is a no-op (q=p); it is applied
here for consistency and to make the ledger entry explicit: **n_tests=1,
p=0.0705, q=0.0705**.

## Figure count

**17 distinct figures** (each one `dk.save` call; `manifest.csv` has more
than 17 rows with a `scripts/30_*` script because re-running a script during
development appends a new provenance row each time — the manifest is an
append-only log by design, the PNG is simply overwritten):

velocity/decay/changepoints (`30_pipeline.py`, 8): ridgeline (half-life by
channel), horizon chart (per-channel daily view-rate), recurrence plot
(showcase video), lag plot (showcase video), phase-space plot (velocity vs.
views, showcase video), small multiples (12 highest-coverage videos'
velocity curves), decay-law AIC histogram, changepoint/edit-event
co-occurrence vs. permutation null.

periodicity (`30_periodicity.py`, 5): upload-cadence dot-and-whisker,
weekday×hour heatmap, polar upload-rhythm plot, ACF+periodogram (one paired
two-panel figure), per-channel 7-day periodicity strength bar chart.

survival (`30_survival.py`, 3): Kaplan-Meier global (3 thresholds), Kaplan-Meier
by size bracket, Kaplan-Meier small multiples (12 channels).

control charts (`30_control_charts.py`, 1): EWMA control-chart small
multiples (12 channels with the most flagged days).

See `findings.md` for ranked results and `dead_ends.md` for what came back
null.
