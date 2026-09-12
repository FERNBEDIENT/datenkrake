# Family E — dead ends

What was tried and came back null, or turned out to be a bug in the test
itself rather than a signal in the data. Logged so the next person doesn't
re-run these.

## The naive bought-view joint test flags 19% of all intervals — not usable as-is

Described in full in `findings.md` #1. The single most important dead end in
this family: a joint condition combining a velocity-spike z-score and a
same-interval engagement-ratio-collapse z-score, both at |z|≥5 within-channel,
looks like it should be an extremely rare, meaningful event. It flags ~1 in 5
tested intervals instead, because `views` and `likes` are not independent —
a view is counted instantly, a like lags — so a velocity spike mechanically
produces a ratio dip regardless of cause. **Do not use this joint condition
as a standalone detector.** If it's revisited, the fix is either (a) require
the ratio collapse to *persist* for several samples after the velocity spike
rather than being measured on the same interval, or (b) model the expected
ratio dip as a function of velocity directly (e.g. fit likes-accumulation
lag empirically) and flag only residual collapse beyond that expectation.
Neither was attempted here for lack of time budget.

## Two real bugs were found and fixed *inside this family's own pipeline* while chasing bought-view false positives — logged so they aren't rediscovered

1. **Gap-spanning intervals weren't excluded.** The original mask only
   dropped a sample-to-sample interval if one of its *endpoints* fell inside
   a flagged `coverage_gaps.csv` window. An interval that starts just before
   the 207h August blackout and ends just after it has both endpoints
   "clean" but its entire velocity is a gap artefact (all the view growth
   that happened during 207 invisible hours arriving as one jump when
   polling resumed). Three of the first four bought-view shortlist rows were
   exactly this. Fixed in `60_bought_view_signature.py::build_span_mask`,
   which checks for interval-gap *overlap*, not just endpoint containment.
   Anyone doing velocity/changepoint work on `video_stats` elsewhere in this
   audit should check whether their own gap-masking has the same hole.
2. **A `likes=0` misread, distinct from the `views=0` bug credited to the
   cross-check pass.** Several high-z bought-view candidates had `likes`
   reported as a literal `0` for one or two samples, sandwiched between a
   stable nonzero value immediately before and after (concrete example in
   `findings.md` #1: video `VNZxILK-ebU`). This is a transient collector
   glitch, not a real drop to zero engagement. It is *not* the same defect as
   the `views=0` `?? "0"` bug in `poll-stats.ts:18` (that one is about
   `viewCount`; this one is about the `/next`-sourced `likes` field going to
   a hard zero instead of null on a bad fetch) — it has not been independently
   traced to a code path by this family, and is flagged here as something
   Family G (collector telemetry) or a future pass may want to grep for in
   `poll-stats.ts`'s likes-fetch path.

## Engagement-ratio outliers: no corroborating cross-signal on the extreme tail

The highest comments/views z-scores are all thin-denominator videos (few
hundred to a few thousand views) where a handful of extra comments produces a
large ratio. Checked whether these specific videos also show up in the
duplicate-comment detection (`dup_near_candidates.csv`), the single-lifetime-
account share, or the cross-channel commenter network as unusually connected
— none do. If comment-buying were happening on these videos specifically, at
least one of those independent signals would be expected to move. None did,
so this stays an unexplained-but-probably-ordinary statistical tail, not
escalated further.

## `roughness`-based "flat curve" definition for retention shapes was tried and abandoned

First attempt at the retention-shape "flat" flag used mean absolute bin-to-
bin difference (roughness) instead of coefficient of variation. It does not
select what a human would call a flat curve — it selects smooth, front-loaded
monotonic decay curves (one big intro spike, then a smooth glide to zero),
which is a real and distinct shape but not "flat" in any useful sense of the
word. Reverted to CV (which selects curves with no standout peak — an
evenly-distributed-attention shape, itself not literally "flat" either, since
every curve here is peak-normalised to 1.0 and can look visually noisy). Kept
in the final version with an accurate label ("no standout moment") instead of
"flat", and this note exists so a future pass doesn't re-introduce the
roughness metric under the same "flat" label without addressing the mismatch.
See `60_retention_shapes.py` inline comments for the full reasoning.

## Retention shapes were not cross-referenced against comment/view anomalies

Given the time budget, `heatmap_shape_flags.csv`'s 50+50+100 flagged videos
were not joined against the engagement-ratio outliers, the bought-view
candidates, or the duplicate-comment set to look for videos that show up in
more than one screen. That join is a natural next step for whoever picks this
back up — a video that is BOTH a single-spike retention outlier AND a
bought-view candidate would be much more interesting than either signal
alone, and this family never checked for that intersection.

## MinHash near-duplicate detection: the LSH banding parameters were not tuned or validated against ground truth

K=16 permutations, 8 bands × 2 rows, Jaccard≥0.5 verification threshold were
chosen as reasonable defaults, not calibrated against a labelled set of
known-duplicate / known-distinct comment pairs (none exists in this corpus).
The near-duplicate *counts* should therefore be read as order-of-magnitude,
not exact — what mattered for this audit was the qualitative finding (§2:
dominated by generic phrase convergence, not spam), which is robust to
reasonable parameter changes, not the precise pair count.

## Sensitivity of the bought-view "strict shortlist" thresholds was checked, not formally optimised

`age>3d, ratio≤0.7×prior, d_views≥200` (1 survivor) vs. looser variants tried
during development: `age>0d, ratio≤0.9×prior, d_views≥50` → 160 rows;
`age>1d, ratio≤0.8×prior, d_views≥100` → 26 rows; `age>7d, ratio≤0.5×prior,
d_views≥500` → 0 rows. The chosen cutoffs sit in the middle of this range and
were picked because they return a short, inspectable list, not derived from
a power calculation or a validated detector. Treat the shortlist as a
manual-review starting point, explicitly stated as such in `findings.md`,
never as a calibrated anomaly score.
