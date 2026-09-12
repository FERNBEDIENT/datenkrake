# Family C — dead ends

What was tested and came back null, or was considered and rejected, plus why.
Kept here so the next person doesn't re-run these.

---

### 1. The ~23-day peak in the corpus Lomb-Scargle periodogram is not read as real periodicity

`figures/c_acf_periodogram_corpus.png` shows the periodogram's highest peak
at a ~22-23 day period (power ~0.20), well above the 7-day power (0.014).
This was **not** promoted to a finding. The observation window is 110 days,
so a ~23-day period is only observed for ~5 cycles — too few to distinguish
a genuine cycle from the shape of one slow non-periodic trend (the corpus's
own overall growth curve, plus the 8 discrete onboarding cohort waves
landing at uneven spacing across May-June, plus the August blackout carving
a ~1-week hole out of the series). Lomb-Scargle does not know the difference
between "periodic" and "one slow bump"; a period estimate built on ~5 cycles
in a non-stationary series is not reliable evidence of periodicity by itself.
Not pursued further because doing so properly needs either a much longer
window or an explicit non-stationary/trend-removal step this audit did not
build.

### 2. Day-of-week effect on individual video velocity residuals

Referenced as a live alternative explanation in `findings.md` #1 but not
tested: does a given video's *smoothed* velocity show a repeating
day-of-week bump once its own decay trend is subtracted out? This would
require detrending each video's velocity series (e.g. against its own decay
fit) and then pooling weekday-indexed residuals across videos — a
reasonable next analysis, not done here because it is really a different
unit of analysis (within-video residual pooling) from anything else in this
family's daily-grid pipeline, and the corpus aggregate and per-channel
periodogram results already gave a clean, gate-passing null at two levels.

### 3. PELT penalty was not swept

`pen = 3 * log(n)` (in z-scored log1p-increment units) was chosen once, as a
standard order-of-magnitude default, and used identically for both PELT and
BinSeg so the two are at least comparable to each other. It was **not**
swept across a grid of penalty values to find where PELT would "prefer"
more or fewer breakpoints. The result (71 breakpoints across 6,491 eligible
series — very conservative) is a direct consequence of that choice and
should not be read as "structural breaks in view-growth-rate are rare" so
much as "structural breaks are rare *at this penalty*." A follow-up
sensitivity sweep (e.g. pen in {log(n), 2log(n), 3log(n), 5log(n)}, reporting
how the total breakpoint count and the co-occurrence excess move) would
directly strengthen or weaken Finding #4 and is the single highest-value
follow-up for this family.

### 4. Decay-law label was not joined to topic / content-type

Speculated in `findings.md` #2 as an alternative explanation (power-law
decay = evergreen content) but not tested: `decay_better` (exponential vs.
power_law per video, in `cache/video_dynamics_summary.parquet`) was not
joined against `analysis_llm_video` topic tags or `videos.is_short`. Worth
doing; not done here because `analysis_llm_video` is populated by a manual,
non-scheduled backfill run (per project memory) and this audit did not
verify current coverage of that table before deciding whether the join
would even have enough N.

### 5. Per-video adaptive sampling grid, rejected in favour of a common daily grid

Considered as the literal reading of "resample to a common grid" (each
video resampled at its own median inter-sample interval) before settling on
one shared daily grid for every video. Rejected because a single video's
own sampling density still changes as it ages through hot/warm/cool/cold
tiers within its own lifetime, so a per-video-but-fixed grid step would not
remove the confound PLAN.md flags — only a grid that is the same for every
video at every age does that. See README "design decision" section for the
full reasoning and the accepted cost (loss of sub-day resolution in the
first 24-48h for population-level claims).

### 6. Coverage-gap day-level masking bug (caught before the full run, not a result but worth recording as a dead end in method-space)

An earlier version of `daily_series()` masked a day if the flagged gap
window's `floor(start_day)..ceil(end_day)` touched it at all, rather than
masking at the sample level. On a 60-day test video this blanked ~37 of 60
days from a handful of short (1-16h) flagged windows — because a 1-hour
outage flagged near midnight can span a `floor/ceil` day boundary and
"eat" two full calendar days under that rule, and the corpus has 91 such
windows tightly packed across the May-June ramp-up. Caught by inspecting
`daily_series()` output on a single video before running the full pipeline;
fixed to sample-level masking (drop only the samples actually inside a gap
window, before the per-day aggregation) as documented in the README. Left
here because it is exactly the kind of quiet-overmasking bug that would have
silently thrown out a large, non-random slice of the ramp-up period's data
without any error or warning.

### 7. Per-channel Kaplan-Meier at N=10,000 and N=100,000

Computed (`cache/km_events_10000.parquet`, `cache/km_events_100000.parquet`)
but not plotted per channel — only the global 3-threshold curve
(`c_km_global_time_to_n_views.png`) uses all three N. At the per-channel
level, N=10,000 has only 344 events corpus-wide and N=100,000 only 47
(see README event counts), which does not divide cleanly across even the
12 highest-coverage channels while clearing a sensible per-cell gate; a
per-channel N=10,000/100,000 figure would mostly print `n too small`. The
event-time data is cached and ready if a later pass wants to pool channels
into fewer, larger buckets for those thresholds.
