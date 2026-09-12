# Methods

Every statistical method this audit uses, what it assumes, and why it fits (or does not
quite fit) this data. Family-specific variants are documented again in each family's own
report; this file is the shared core and the place where the assumptions are argued.

Snapshot: `data/csv-2026-09-12/`, export timestamp (DB clock) `2026-09-12 13:44:47.079252+00`.

---

## 0. What kind of data this is

Three properties shape every method choice below, and all three are unusual:

1. **The observation window is 110 days; the archive is 18 years.** 20,041 of 22,410
   videos (89%) were published before tracking began and were discovered by the
   onboarding backfill. For those we hold a *current counter reading* and nothing about
   how it got there. Only 2,369 videos have an observed life from publication onward.
   Any method that needs a trajectory runs on the 2,369, not the 22,410.
2. **Sampling is deliberately non-uniform.** `videos.tier` sets the poll interval (hot
   ≤48 h → 5 min, warm ≤30 d → 1 h, cool ≤180 d → 6 h, cold → 24 h), so sample density
   is a monotone function of video age. Anything computed per-sample rather than per-unit-
   time inherits that bias. Every differencing method here resamples onto a common time
   grid first.
3. **The measured quantities are rounded and lagged at source.** YouTube's public view
   counter is truncated, the subscriber count is published to roughly three significant
   figures, and both update with a lag. This is not measurement noise in the usual sense:
   it is deterministic, magnitude-dependent quantisation. It breaks digit-level tests by
   construction, it manufactures apparent counter reversals, and it puts a floor on how
   small an effect can be detected.

## 1. Provenance and reproducibility

Every figure is written by `dk.save()` (`scripts/dk.py`), which refuses to be called
without source tables, producing script, N, and date range. It stamps that provenance
into the PNG footer *and* appends a row to `manifest.csv`. A figure that is not in the
manifest is a bug, and `scripts/99_verify.py` fails the build if one exists.

The snapshot is a server-side `COPY … TO STDOUT` of all 31 tables, streamed over SSH and
gzipped locally (`scripts/export_snapshot.sh`). The session is pinned
`default_transaction_read_only = on` with a 900 s statement timeout via `PGOPTIONS`;
nothing is written on the production VM and no disk is consumed there. `SHA256SUMS.txt`
in the snapshot directory fixes the bytes. Parquet files under `data/parquet-2026-09-12/`
are a derived read cache and are disposable — deleting them changes nothing but runtime.

No synthetic, simulated, interpolated or illustrative data appears anywhere in this
audit. Where a quantity could not be computed, the report says so and why.

## 2. Coverage-gap detection and masking

`api_calls` — the collector's own telemetry table — has **0 rows**, and no code path
writes it (verified by grep over `apps/` and `packages/`). Collector health therefore has
to be reconstructed from the observation timestamps themselves. Three proxies are used,
and they are labelled as proxies wherever they appear:

* **hourly `video_stats` throughput** — the poller's actual work rate;
* **per-channel daily sample counts** — coverage per channel;
* **the `likes` NULL rate** — `poll-stats.ts` writes `likes: null` when the `/next`
  fetch throws, so the null rate is a fetch-failure signal (4.5% corpus-wide).

An hour is flagged low-coverage when it holds **fewer than 20% of the median non-zero
hourly sample count** (baseline 1,567 samples/h). The threshold is deliberately loose: it
is a screen for "treat this window as possibly ours", not a claim about cause. 466 of
2,634 hours are flagged, in 91 runs. The dominant run is a **207-hour blackout,
2026-08-07 00:00 → 2026-08-15 14:00 UTC**, with 214 samples against the baseline.

Masking rule, applied by every family: any interval that overlaps a flagged run is
dropped before differencing, changepoint detection, or decrement counting. A "counter
went backwards" event that straddles a gap is reported separately from one observed
inside dense polling, because the two have completely different evidentiary weight.

## 3. Minimum-N gates

Fixed in `PLAN.md` §1 before any analysis ran, so they are not a post-hoc filter:

| test | gate |
|---|---|
| per-channel Benford | n ≥ 300 digits |
| per-channel correlation | n ≥ 30 videos |
| per-video changepoint | n ≥ 40 gap-masked samples |
| per-channel engagement outlier screen | n ≥ 20 videos with the ratio defined |
| group-level statistic | ≥ 3 channels, else marked underpowered |

Below gate, the report prints `n too small (n=…)` in place of the result. It does not
drop the cell silently, because the absence of a result is itself information about which
channels this corpus can and cannot say anything about.

## 4. Digit-level tests (family A)

**Benford's first-digit law** expects P(d) = log₁₀(1 + 1/d). Conformity is assessed by
χ² (8 df) and by Nigrini's mean absolute deviation with his published bands — for the
first digit: close conformity ≤ 0.006, acceptable ≤ 0.012, marginal ≤ 0.015,
nonconformity > 0.015. Second-digit and first-two-digit tests use their own band tables,
which are cited where used. MAD is preferred to χ² for the headline because χ² rejects
trivially at n in the hundreds of thousands; both are reported.

**The critical caveat, stated here and repeated next to every panel:** Benford's law
applies to quantities that span several orders of magnitude smoothly and are not
quantised. YouTube's public counters are *both* truncated and rounded, and subscriber
counts are rounded to ~3 significant figures, which is a direct and deterministic
violation of the law's premise. A Benford deviation in this data is overwhelmingly
likely to be an artefact of display rounding, not of anyone fabricating numbers. Family A
demonstrates this positively rather than assuming it, by measuring what fraction of
subscriber values are exact multiples of 10/100/1000 as a function of magnitude.

**Last-digit uniformity** (χ², 9 df) and **round-number clustering** (excess mass at
multiples of 10/100/1000/10000 against a local neighbourhood baseline) are the more
appropriate tests for quantised data, and are reported alongside.

## 5. Multiple comparisons

The audit runs thousands of tests. All p-values within a family's pre-registered battery
are corrected with **Benjamini–Hochberg** at q = 0.05 (`dk.bh_fdr`), and each family
reports its test count. BH controls the false discovery rate, not the family-wise error
rate — appropriate here, because the goal is a ranked list of leads to investigate rather
than a single confirmatory decision.

Effect sizes with confidence intervals are reported for everything; a bare p-value
appears nowhere. Where the effect is a correlation, the CI is a percentile bootstrap
(`dk.boot_ci`, 2,000 resamples, fixed seed) rather than a Fisher-z approximation, because
the underlying distributions are heavy-tailed enough that the normal approximation is not
safe.

## 6. Robust statistics

Outlier screens use the **median/MAD z-score**, `0.6745 (x − median) / MAD`
(`dk.robust_z`), never the mean/SD z-score: with a Gini of 0.78 and a Hill tail index of
1.29, the sample mean and variance of any view-derived quantity are dominated by the tail
and a mean-based z would flag the bulk of the distribution as normal and the tail as
uniformly extreme. Where MAD is 0 (no spread — common in small channels) the function
returns NaN rather than infinity, and the cell is gated.

Screens are run **within channel** and **within size bracket**, never pooled: the corpus
spans a 4,000× range in subscribers, so a pooled z-score measures channel size and
nothing else.

## 7. Inequality and tail measures

* **Gini** on the latest observed view count per video, with a 2,000-resample percentile
  bootstrap CI. Corpus-wide: 0.781 (95% CI 0.775–0.788).
* **Lorenz curve**, with the Pareto share read off at the 90th percentile: the top 10% of
  videos hold 66.2% of all views.
* **CCDF on log-log** rather than a binned histogram, because binning a power-law tail
  destroys exactly the part of the distribution in question.
* **Hill tail index** over the top decile: α = 1.29. Reported as a descriptive statistic,
  not as a fitted power law — a proper fit would need the Clauset–Shalizi–Newman
  procedure with a tested x_min, and the sample does not justify the extra machinery.

These four are also computed in `apps/api/src/stats.ts` corpus-wide. What is new in this
audit is the bootstrap CIs and the per-channel / per-group decomposition.

## 8. Time-series methods (family C)

* **Savitzky–Golay** smoothing before differencing, applied to a series resampled onto a
  uniform grid. Window and polynomial order are reported with the result.
* **Changepoint detection** with `ruptures` PELT (L2 cost), cross-checked with binary
  segmentation. The penalty is chosen by a stated rule, not per-series by eye.
  Co-occurrence between a detected changepoint and a title edit / thumbnail swap / variant
  rotation is tested against a **permutation null** (changepoint times shuffled within
  each video's own observation window, ≥2,000 permutations, fixed seed), because
  changepoints and edits are both non-uniform in time and a naive ±24 h hit rate would be
  inflated by that alone.
* **Decay fits**: exponential and power-law on the post-peak view-rate tail, compared by
  AIC. The half-life is only quoted where the exponential wins.
* **Periodicity**: autocorrelation on daily aggregates; Lomb–Scargle for the irregularly
  sampled per-video series, since a standard periodogram assumes even spacing that the
  tiering guarantees we do not have.
* **Kaplan–Meier** time-to-N-views with Greenwood-variance CIs, implemented directly in
  numpy. Two censoring problems are handled explicitly: videos that never reach N inside
  the window are **right-censored, not failures**; and archive videos were already old
  when first observed, so their time-to-N is **left-truncated and unobservable** — they
  are excluded, and the surviving N is stated.
* **CUSUM and EWMA** control charts for counter-series monitoring, which is the standard
  industrial tool for exactly the "was this series tampered with" question.

## 9. Correlation vs causation (family D)

**Spearman** and **Kendall** rank correlations rather than Pearson, because nothing here
is bivariate normal and rank measures are invariant to the log transforms the heavy tails
would otherwise force.

**Partial correlations** control video age, duration, channel (as fixed effects), publish
hour, and channel size. This is the load-bearing method of the whole audit: in a corpus
where every quantity grows with video age and scales with channel size, a marginal
correlation between two such quantities is close to uninformative. Family D is required
to show at least one headline correlation that collapses under control, as the worked
demonstration.

**Causal claims carry a mandatory label**:

* `[quasi-experimental]` — the `video_variants` A/B bundles. YouTube deals title+thumbnail
  bundles to anonymous clients at random, and `video_variants` records which bundle was
  served at each poll. That randomisation is real and makes per-bundle comparison stronger
  than observational, though the assignment mechanism is not under our control and is not
  documented by YouTube.
* `[observational+controls]` — interrupted time series around title edits, difference-in-
  differences across groups. These carry a named, unresolved confounder; for title edits
  it is reverse causation (creators re-title videos *because* they are underperforming).
* `[speculative]` — Granger tests on cross-channel view series. Granger causality is
  predictive precedence, not causation, and with 110 days of daily data across a single
  tightly-coupled niche, a shared driver is the more parsimonious explanation of almost
  any result.

**Interpretation rule for A/B results**: a bundle wins because the **audience** clicked
and watched it. YouTube adjusts distribution afterwards. Phrasings like "YouTube chose the
winner" invert the mechanism and are not used.

## 10. Clustering and grouping (§5)

**A-priori groups** (`scripts/00_recon.py`) cut on defensible, pre-stated thresholds:
subscriber decade, Shorts share, uploads per week in the observation window, livestream
share, sponsor load, and onboarding cohort. The language/country dimension the brief asked
for **was dropped**, because `channels.country` is 100% NULL and all 47 channels are
German-language smart-home/tech; inventing a split would have been worse than having none.

`grp_cohort` is included specifically as a **confounder to condition on**, not as a
behaviour group: later-onboarded channels have shorter observed histories, so cohort
correlates with nearly every longitudinal quantity.

**Data-driven groups** cluster 47 channels in ~15 standardised dimensions. With n = 47 the
honest question is not "what is k" but "does any partition survive resampling": stability
is measured by **adjusted Rand index across ≥200 bootstrap resamples**, and an unstable
clustering is reported as unstable rather than presented as a result. Agreement between the
a-priori dimensions and the clustering is quantified by ARI and normalised mutual
information; the disagreements are narrated, since those are where a grouping assumption is
wrong about a specific channel.

**The shared-audience network** is built from `comments.author_channel_id` overlap using a
size-normalised measure (cosine/Jaccard on commenter sets), not raw overlap counts, because
channel sizes differ by up to 4,000× and raw counts would simply rank channels by size. The
result is compared against the cached `analysis_network` table by rank, after reading
`analyze-network.ts` to establish what the cached version actually computes.

## 11. What this data cannot answer, method-independently

Listed here because no amount of technique fixes them, and several of the brief's requested
analyses fall into this list:

* **Exact comment timestamps do not exist.** `comments.published_time_text` is a relative
  string ("vor 3 Tagen"); `first_seen_at` is when *our fetch* saw the comment. So
  comment-burst timing, posting-hour fingerprints and "many comments in seconds" are
  **not testable** as bot signals — a burst in `first_seen_at` is a burst in our polling.
  Family E reports the honest residue rather than dressing the artefact up as evidence.
* **YouTube's comment counter was never collected** (`video_stats.comments` 100% NULL), so
  every comment count in this audit is our fetch coverage. Fetch coverage is wildly uneven
  (108,862 comments over 472 videos for `ct3003`; 512 over 203 for `SmartDome`), so
  cross-channel comment comparisons measure our scheduler as much as their audiences.
* **Channel total views were never collected** (`channel_stats.total_views` 100% NULL), so
  the classic subscriber-vs-total-view divergence check is unavailable. The substitute —
  subscribers against summed tracked-video views — is a different quantity, and is labelled
  as such.
* **Watch time, impressions, click-through rate and traffic sources are not public**, so
  "bought views" can only ever be an inference from the joint behaviour of views and
  engagement, never a measurement.
* **No pre-tracking history.** For 89% of videos the growth that produced the current
  counter happened before we were watching.
* **Duration is missing exactly where Shorts are.** `videos.duration_s` is NULL for 0 of
  14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%), so the NULL effectively *is*
  the Shorts flag. Any duration-conditioned result is therefore a long-form result
  (n=15,131, of which 371 Shorts) rather than a random 67.5% subsample — dropping NULL
  durations silently drops the format whose dynamics differ most.
* **Collector telemetry does not exist** (`api_calls` empty), so "our fault or theirs" is
  answered by proxy, with the residual ambiguity stated each time.

## 12. Figure forms — what was used, and the one that was deliberately not

The brief made variety a requirement and listed 43 forms. 42 are present across the 539
figures (see `figures/README.md` for the index, `manifest.csv` for provenance). Each was
chosen because it fits a specific claim; the notable ones are assigned per family in
`PLAN.md` §4.

**Radar charts are the one listed form this audit does not use**, and the brief asked for
that decision either way. The case for one existed: the channel groups have 5–8 members
compared across ~6 normalised features, which is the only situation where a radar is
defensible. It was rejected for three reasons specific to this data:

1. **The axes are not commensurable.** A radar implies that area or shape means something,
   which requires the axes to share a scale and a direction of "good". Here they are
   subscribers, uploads per week, Shorts share, livestream share, duration and like rate —
   arbitrary units with no common polarity. The resulting polygon's area would be an
   artefact of axis ordering, and re-ordering the axes would change which group "looks
   biggest" without changing any datum.
2. **Parallel coordinates and Andrews curves already do the job, and do it honestly** —
   both are in the figure set, both compare the same feature vectors across groups, and
   neither invites an area reading.
3. **The per-group tables are better than either.** Each group page reports mean, 95% CI
   and Cohen's d against the rest of the corpus per feature, which is what a reader
   actually needs to compare groups and what no radar can show.

`figures/README.md` and this section are the record of that choice, so it reads as a
decision rather than an omission.

## 13. Framing rules for anomalies

These are real, identifiable people and channels. Every flagged anomaly carries a
confidence level (high / medium / low / speculative) and **at least one written innocent
explanation** — collector outage, API rounding, an external viral link, a re-upload, a
Shorts shelf placement, a pinned comment, YouTube purging fake views, a phash collision on
a low-detail image. Findings are phrased as *anomalies with hypotheses*, never as
accusations. The word "fraud" appears only next to evidence that survived the adversarial
cross-check pass in `scripts/98_crosscheck.py` and its report.
