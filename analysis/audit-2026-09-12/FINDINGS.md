# Findings

Ranked by **strength of evidence × how surprising**, which is why a solid null sits above
a weak positive. Every entry carries a confidence level and at least one written
alternative explanation. Causal claims are labelled `[quasi-experimental]`,
`[observational+controls]` or `[speculative]`.

**Every entry marked ⚔ was attacked by an independent adversarial pass**
([forensics/crosscheck/](forensics/crosscheck/README.md)) that re-derived it from the raw
snapshot using deliberately different methods, without reading the producing script first.
Result across 13 attacked sub-claims: **7 SURVIVES, 6 WEAKENED, 0 BROKEN**. The verdict and
the number that decided it are stated inline, and the rankings and confidence levels below
are *post*-cross-check — six claims were demoted, two were promoted because the attack
strengthened them. Machine-readable verdicts in
[forensics/crosscheck/verdicts.csv](forensics/crosscheck/verdicts.csv).

Snapshot `data/csv-2026-09-12/`, export timestamp (DB clock)
`2026-09-12 13:44:47.079252+00`. Full detail, tables and figures live in each family's own
report; this file is the ranked index. Nulls are in [DEAD_ENDS.md](DEAD_ENDS.md), and bugs
found in the audit's own tooling are in [CORRECTIONS.md](CORRECTIONS.md).

**The headline, stated once:** *this audit found no evidence of fraud, bought views,
engagement farming or bot activity anywhere in the corpus.* Several things that look like
manipulation in a naive screen turn out to be YouTube's display rounding, YouTube's own
post-publish view validation, our own collector's defects, or arithmetic. The genuinely
actionable findings are **three software bugs in the Datenkrake pipeline itself**, and the
most valuable statistical result is a demonstration of how easily this data produces a
confident wrong answer — a lesson the cross-check pass then applied to this document.

A word on §1 and §2 before anyone reads further: the top of this list is about *our*
collector, not about the 47 creators. That is the ranking working as intended — the
best-evidenced, most surprising, most fixable things in a 5.8-million-row database turned
out to be on our side of the wire.

---

## Tier 1 — Strong evidence, surprising, and actionable

### 1. The collector's own telemetry table has never been written to, in the project's entire history

`api_calls` is declared in `packages/db/src/schema.ts` with an index on `observed_at`, and
holds **0 rows**. A grep over `apps/` and `packages/` finds exactly one hit — the schema
declaration. `git log -S apiCalls` shows one commit (`init`) and nothing since, across 37
local and 13 VM-remote commits.

* **Confidence: high.** Code-path evidence, not inference.
* **Why it matters:** the brief asked for `api_calls` to separate our outages from
  YouTube's behaviour. It cannot. **Every** collector-health number in this audit is a
  timestamp-derived proxy — hourly sample throughput, per-channel daily coverage, the
  `likes` NULL rate — and is labelled as one. Without it we cannot tell "the poller did not
  try" from "the poller tried and YouTube refused", per endpoint, at the request level.
* **Alternative explanation considered:** that something outside the repo writes it (a
  migration, a manual insert, a separate service). Ruled out by the row count being exactly
  zero and the absence of any historical reference in git.
* **Source:** `global/G-collector/` finding 1. `[observational]`

### 2. `poll-stats.ts` records "0 views" when YouTube's payload contains no view count ⚔

`apps/worker/src/jobs/poll-stats.ts:18` reads `parseInt(d.viewCount ?? "0", 10)`. A missing
`viewCount` becomes a hard **0** rather than NULL, so a zero in `video_stats.views` is
ambiguous between "nobody watched" and "we could not read it".

* **94 videos report 0 views at every sample** — 12,819 samples, 0.34% of `video_stats`.
* **73 of those 94 have a positive like count.** A video with zero views cannot have likes.
  That impossibility is what identifies the cause.
* 91 of 94 have `comments_disabled`, only 4 have a real transcript, and **0** comments were
  ever fetched from any of them.
* A further **40,226 zero readings on 380 videos that do have real views**, of which **15**
  are positive→0 transitions manufacturing 1,753 views of phantom decrement.
* **Confidence in the defect: high.** Named code path, logically impossible data signature.
  Two lines below, the same file already handles the analogous `/next` failure correctly
  with `likes: null`. The fix is four lines and is in the report.
* ⚔ **WEAKENED — on the *cause*, not the defect.** I proposed members-only videos as the
  specific mechanism. The cross-check found `was_livestream` at **42.6%** of the bug set
  against a 7.6% corpus baseline, and **`spielundzeug` alone is 48.9%** of the 94. So a
  livestream-adjacent or channel-specific contribution cannot be excluded, and
  "members-only" is one hypothesis rather than the established explanation.
  "Restricted-access video producing a degraded `/player` payload" remains the
  parsimonious reading; the narrower claim is retracted. **Confidence in the mechanism:
  low.**
* **Other alternatives considered and rejected:** genuinely-zero-view videos (the likes);
  a collector outage (samples spread across the window, ~1,000 per video — the poller ran);
  fully deleted videos (64 of 94 still return a thumbnail); an integer parse failure
  (values are exactly 0).
* **Source:** `forensics/zero-views-bug/`. Figure `fx_zero_views_bug.png`. `[observational]`

### 3. One channel produces 75% of all view-count decrement magnitude while contributing 1.7% of the samples ⚔

* ⚔ **SURVIVES, and promoted — the attack strengthened it.** Family B reported
  `WeLoveTechDE` as 43% of decrement magnitude and I had framed that as a scale effect. The
  cross-check tested it against the two "this channel is just big" baselines and found the
  opposite: **decrement-magnitude share 75.5%, against a 1.7% share of `video_stats`
  samples and a 6.6% share of summed tracked views.** A 45× disproportion against view
  share is not explained by size. **My earlier framing was wrong and is retracted.**
* **Confidence: high** on the disproportion. `[speculative]` on why.
* **Alternative explanations considered:** the channel publishes frequently, so more of its
  videos are in the young-video window where §4's downward corrections happen — this is the
  leading explanation and is consistent with the mechanism, but it does not by itself
  account for a 45× excess over view share. A second possibility is that this channel's
  audience composition draws more traffic that YouTube's validation pass later discounts.
  Neither is testable without watch-time or traffic-source data, which are not public.
* **Framing note:** this is an anomaly with an unexplained magnitude, not a finding about
  the creator's conduct. Nothing here suggests the channel did anything; the decrements are
  YouTube *removing* views, which is the platform acting, not the channel.
* **Source:** `forensics/B-monotonicity/` finding 1,
  `forensics/crosscheck/` row B1b.

### 4. YouTube corrects young videos' view counts *downward* by 10–50% within hours of publication ⚔

300 events with >20% relative view drops on videos under 72 hours old, across **24 of 47
channels** — not one outlier channel.

* ⚔ **SURVIVES, and strengthened.** The obvious objection is that hot-tier 5-minute polling
  gives young videos vastly more chances to be caught. The cross-check re-derived the
  decrement **rate per available consecutive sample pair**, which controls for that
  directly, and the age structure held emphatically: **0.35% (0–24 h), 1.22% (24–48 h),
  1.32% (48–72 h), then 0.045% (72 h–7 d), 0.021% (7–30 d), 0.004% (>30 d)** — a 30× to
  300× higher per-opportunity rate inside 72 hours.
* **Confidence: high** that the pattern is real. `[speculative]` on the mechanism, which is
  most likely YouTube's own post-publish view validation.
* **Why it is surprising:** a naive monotonicity audit flags every one of these as "counter
  went backwards, possible manipulation". They are the platform cleaning up after itself,
  concentrated in exactly the window where a fraud screen looks hardest.
* **Alternative explanations considered:** our polling artefacts (addressed by the per-pair
  rate above and by excluding the §2 zero-sentinel rows); genuine view removal after a
  policy action (indistinguishable from validation with public data, and named as such).
* **Source:** `forensics/B-monotonicity/` finding 1, `forensics/crosscheck/` row B1a.

### 5. Benford deviations in this data are display rounding, demonstrated rather than assumed ⚔

Subscriber counts show a **magnitude-gated 3-significant-figure rounding signature**: the
fraction of distinct subscriber values that are exact multiples of 10, 100 and 1,000 jumps
to 100% precisely as counts cross 1k, 10k and 100k. Round-number excess against a
neighbourhood baseline reaches **53× to 327×**.

* ⚔ **SURVIVES.** The attack was that pooling all 47 channels' distinct values could
  manufacture the clean step function by over-weighting channels with many values. Recomputed
  **within each channel separately** (n ≥ 5 per channel per magnitude bin, 37 channel-magnitude
  cells): **median fraction 1.00 at every bin.** It is a per-trajectory rounding rule, not a
  pooling artefact.
* **The clean contrast:** *views* show **no** round-number clustering (ratios 1.00×, 1.01×,
  0.92× at multiples of 10/100/1,000). Views are **truncated** (digits dropped); subscribers
  are **rounded** (digits replaced to a fixed grid). Two display mechanisms, two digit
  signatures, neither of them fraud.
* **Three distinct mechanisms, kept separate rather than lumped together:** (1) subscriber
  deviations = display rounding; (2) `duration_s` nonconformity (MAD 0.027) = a
  content-length effect, durations clustering at 300–999 s with a 657 s median — the
  *opposite* mechanism, and the family explicitly declines to reuse the rounding caveat where
  it does not apply; (3) `likes` and comment-like counts failing second-digit tests because
  most values are single-digit integers, which mechanically produce a trailing-zero second
  digit (30.2% observed against 12.0% expected).
* **A methodological result worth its own line:** the global first-digit test on views
  rejects at p = 8×10⁻¹¹ while its MAD of 0.0051 sits in Nigrini's *close conformity* band. At
  n = 22,298, χ² rejects irrespective of effect size. **MAD and the band, not the p-value, are
  the numbers that mean anything here.**
* **Structural consequence:** per-channel subscriber Benford is permanently impossible — the
  richest channel has 243 distinct subscriber values against a gate of 300, the median channel
  15. The rounding that produces the finding forecloses the test.
* **Confidence: high.** *Source:* `forensics/A-digits/` findings 1–4,
  `forensics/crosscheck/` row A2.

### 6. The scheduler's "warm" tier absorbs 82% of all sampling effort and is 90% mistiered ⚔

**3.09 million of 3.78 million** `video_stats` rows are warm-tier samples. Of 7,627 videos
stored as warm, **6,875 are more than 30 days old** by `published_at` — the tier is frozen
because `discover-channel.ts` only refreshes it on rediscovery. The realised median
inter-sample interval is **3.74× the 60-minute target**, with only **8.16%** of intervals
within 2× target.

* ⚔ **SURVIVES, and the attack settled the open question.** I had flagged that the
  60-minute target might be the wrong denominator given the scheduler's 600-videos-per-tick
  batch limit. The cross-check computed the ceiling from the scheduler's own source:
  **72,000 rows/hour capacity, against 1,432 rows/hour actually achieved — 2.0%
  utilisation** — and full tier conformance for every video would need only 8,833 rows/hour,
  12.3% of the ceiling. **The batch limit is not the constraint.** The stale-tier-label
  mechanism is the correct reading.
* **Confidence: high.** Robust to the loader correction (3.746× → 3.739×).
* **Why it matters:** the cleanest actionable capacity statement in the audit. A tier
  refresh would move most of that 82% to cool or cold and free budget the hot tier is
  starved of. The counterpart: cool-tier videos are sampled ~6× *faster* than their 6-hour
  target, the opposite of the scheduler's stated priority.
* **Source:** `global/G-collector/` findings 4–5, `forensics/crosscheck/` row G4.

### 7. Counter decrements *anti*-correlate with our own coverage gaps — the opposite of the expected artefact

Of **36,947** genuine view decrements, only **7.1%** straddle a flagged collector gap,
against a **12.9%** base rate for all sample pairs — a 0.5× enrichment. 92.9% happen inside
dense 5-minute hot-tier polling, at a median magnitude of **2 views (0.14%)**.

* **Confidence: high.** Observed rate measured directly against its own base rate.
* **Why it is ranked high:** it kills the audit's own leading innocent explanation. I had
  framed gap-straddling as the main reason a counter appears to go backwards; it is
  measurably the *less* likely case. What decrements mostly are is display-counter jitter of
  a couple of views, visible precisely because the polling is dense.
* **Reconciliation worth recording:** 36,962 (all decrements) − 15 (§2 zero-sentinel
  artefacts) = **36,947** (genuine). The two figures in the family reports differ by exactly
  that, and agree once stated.
* **Source:** `forensics/B-monotonicity/` finding 2. Figures `b_decrements_gap_share.png`,
  `b_decrements_calendar.png`, `b_decrements_waterfall.png`.

### 8. Thumbnail brightness "predicts" views — until you control for **channel**, and then most of it goes ⚔

Raw Spearman ρ(views, thumbnail brightness) = **0.318**.

* ⚔ **WEAKENED, and the attack improved the finding.** Family D reported the partial
  correlation as **0.016** under age + publish hour + channel fixed effects, i.e. a collapse
  to nothing. Three independent methods disagree on the magnitude:
  **within-channel rank-demeaned pooled ρ = 0.091**; **median per-channel ρ = 0.118**
  (positive in 71% of 42 channels); **age-decile stratification alone ρ = 0.305**.
  So "indistinguishable from zero" is specific to the FWL residualisation, and the honest
  statement is a **~3× attenuation from 0.32 to roughly 0.09–0.12**, not a collapse to zero.
* **But the attack also localised the confounder, which the original did not.** Controlling
  for age *alone* barely moves the correlation (0.318 → 0.305). Controlling for *channel*
  does almost all the work. So the mechanism is not "both grow with time" as I first wrote —
  it is that **bright-thumbnail channels are high-view channels**, which is a
  between-channel composition effect, not a within-video one.
* **Confidence: medium** on a real, small, positive within-channel association;
  **low** on any specific magnitude.
* **The contrast that validates the method:** ρ(views, likes) barely moves under the same
  controls, 0.874 → 0.842, because that relationship is mechanical rather than confounded. A
  procedure that flattened everything would be broken; this one does not.
* **Duration is the honest middle case, and it survived:** raw 0.322, Family D's partial
  0.161, and the cross-check's independent per-channel median **0.215** — same order of
  magnitude, three methods. ⚔ **SURVIVES.**
* **Why it is still a top finding:** whatever the exact coefficient, anyone building "make
  your thumbnail brighter" on the raw 0.32 would be acting on a between-channel artefact.
  That lesson is unaffected by the disagreement over the residual.
* **Source:** `global/D-causal/` findings 1, 2, 6; `forensics/crosscheck/` rows D1, D2.
  `[observational+controls]`

### 9. Editing a title looks catastrophic for a video, until you compare against similar videos nobody touched

Raw effect of a title edit on view velocity: log-ratio **−0.70**. Against age-matched
never-edited control videos: excess **−0.10**, CI crossing zero, n = 48.

* **Confidence: medium** — n = 48 after gating, so the controlled estimate is real but not
  precise. Not attacked by the cross-check.
* **Why it matters:** the raw number would support "editing your title destroys your video".
  The controlled comparison says the apparent damage is mostly what happens to *any* video of
  that age. The residual confounder is named and unresolved: creators re-title videos
  **because** they are underperforming, so this is reverse causation, and 48 matched pairs
  cannot separate the directions.
* **Corroborating from a different family:** Family F1 shows *what* changes in an edited
  title — 0.71 fewer words, +0.0065 CAPS ratio, +0.076 clickbait markers, n = 497, all
  surviving BH-FDR. That describes the intervention; it does not license a claim about its
  effect. Family B independently finds thumbnail swaps precede a **12% lower** 24-hour view
  rate (n = 406, CI excludes 0) — same direction, same caveat.
* **Source:** `global/D-causal/` finding 3, `global/F1-text/` finding 2,
  `forensics/B-monotonicity/` finding 6. `[observational+controls]`

### 10. The 207-hour blackout was a planned server migration, not a crash

2026-08-07 00:00 → 2026-08-15 14:00 UTC. **205 of 207 flagged hours are exactly zero**
corpus-wide; the 214 surviving samples sit entirely in the two boundary hours (103 on the old
box, 111 in the new box's restart burst). The VM-side repo has commit `784c033` at
2026-08-15 14:39:35 UTC — 39 minutes after recovery — reading: *"Migrated from the 1blu box
(8 GB RAM) to the dedicated colo VM (12 GB) … Worker mem_limit 4g→8g."* Recovery overshoots
to 204% of baseline at +3 h while the backlog drains, settling by +4 h.

* **Confidence: high.** External corroboration from a commit timestamp, not inference from
  the data alone.
* **Why it matters:** the single largest caveat on every time-series result here, converted
  from an unexplained hole into a documented exclusion window. It is masked out of every
  velocity, changepoint and decrement test.
* **Also visible and not previously noticed:** daily throughput steps down permanently from
  ~50k to ~40k samples/day after the migration and does not recover — see
  `gl_collector_pulse.png`. Cause not established.
* **Source:** `global/G-collector/` finding 2.

---

## Tier 2 — Solid, and it changes how the data must be read

### 11. No bought-view signature survives — but "exactly one candidate" was overstated ⚔

The naive joint screen (view-velocity spike + same-interval engagement collapse) flags
**18.9% of all intervals**. After Family E's multi-stage pipeline — an extreme-z pre-filter,
then gap-spanning, upload-ramp and `likes=0` exclusions — **1 candidate** remained, a Short
with a Shorts-shelf explanation.

* ⚔ **WEAKENED.** The cross-check applied the same *idea* with only the intuitive absolute
  cutoffs (age > 3 d, ratio ≤ 0.7, jump ≥ 200) and **no z-score pre-filter**: **28 intervals
  across 19 distinct videos** survive, and a 36-cell threshold sweep ranges from **6 to 105**
  distinct videos. "Exactly one" is a property of that specific pipeline, not of the data.
  **The single-survivor framing is retracted.**
* **What still stands, and it is the substantive part:** the *mechanism* behind the naive
  screen's false positives — **likes structurally lag views**, so any sudden view spike
  mechanically dilutes the engagement ratio. The "classic bought-views signature" is, in this
  data, mostly arithmetic. And none of the 6–105 candidates under any threshold was
  corroborated by an independent signal (duplicate comment text, bot-like authorship,
  anomalous retention). **Confidence: high** on the mechanism and on the absence of
  corroborated manipulation; **low** on any specific candidate count.
* **The honest limit, restated:** watch time, impressions and traffic source are **not
  public**. Bought views can only ever be inferred here from views-versus-engagement, never
  measured. A screen with a tunable candidate count between 6 and 105 is a manual-review
  starting point, not a detector.
* **Corroborating nulls from the same family:** cross-channel commenter reach is *lower* than
  a volume-weighted random-browsing null predicts (median −9.43 channels for the
  widest-reaching tail), and 63,387 cross-channel near-duplicate comment pairs share an author
  only 2.6% of the time — independent people typing "Danke für das Video".
* **Source:** `forensics/E-anomaly/` findings 1–3, `forensics/crosscheck/` row E1a.
  `[observational]`

### 12. `video_stats.likes` NULL means two different things depending on the date

Before **2026-06-08 14:31:40 UTC**, `poll-stats.ts` hard-coded `likes: null` — there was no
`/next` call at all, so 93–100% of rows are NULL in those weeks. Commit `56a2b2f` added the
real fetch; after it, the genuine failure-rate proxy is **0.3–1.7%**.

This is a **correction to one of this audit's own pre-registered constraints**: the agent
brief told every family that the 4.5% corpus-wide `likes` NULL rate was a `/next`-failure
signal across the whole window. It is not. Any analysis pooling that rate over the full 110
days conflates a missing feature with a failing one. **Confidence: high** (code path plus
commit). *Source:* `global/G-collector/` finding 3.

### 13. `duration_s` is missing exactly where the Shorts are

NULL for **0 of 14,760** non-Shorts and **7,279 of 7,650** Shorts (95.2%). The NULL
effectively *is* the Shorts flag. Every duration-conditioned result in this audit is therefore
a long-form result (n = 15,131, of which 371 Shorts), not a random 67.5% subsample — and any
comparison dropping NULL durations silently drops the format whose dynamics differ most.
**Confidence: high** (a crosstab). This corrected the plan, the dictionary, the methods and
the agent brief mid-audit. *Source:* channel batch 3, [CORRECTIONS.md](CORRECTIONS.md) §3.

### 14. Thumbnails are getting more face-forward over time, and it is not the detector ⚔

Median per-channel Spearman **+0.19**, 21 of 25 eligible channels significantly positive
against 4 negative — a real *within-channel* drift, not a composition effect.

* ⚔ **SURVIVES.** I flagged a live threat: thumbnail resolutions changed over the same
  period and the ONNX face detector's behaviour across resolutions was unvalidated. The
  cross-check confirmed **both halves of the confound exist** — resolution does drift with
  time (ρ = 0.191) and the detector genuinely finds more faces at higher resolution
  (ρ = −0.125 against width) — and then **held resolution completely fixed** at the dominant
  1280 px (n = 11,281, 58% of the corpus): the trend is **0.176**, against 0.181 pooled. It
  survives once resolution cannot vary.
* **Confidence: medium-high**, upgraded from medium by the attack. *Source:*
  `global/F2-media/` finding 1, `forensics/crosscheck/` row F2-1.

### 15. The channel clustering does not reproduce at n = 47, and that is the finding

Ward clustering on ~16 standardised features gives k = 2 by silhouette (0.321), but k = 3/4/5
score 0.308/0.299/0.273 — the cluster count is weakly determined. Bootstrap stability over 200
resamples: **median ARI 0.68, IQR [0.38, 0.89]** — moderate and multi-modal, not a
reproducible partition. Reported as instability rather than presented as a settled k = 2
result. **Confidence: medium/high.**

What structure *is* there: the 8-channel minority cluster is a **livestream-share signature**
(Cohen's d = 1.62), not size or cadence — and **no a-priori dimension predicts it** (max ARI
0.064; nothing survives pooled BH-FDR). *Source:* `groups/` findings 1, 3.
`[observational+controls]`

### 16. Only 7.8% of the corpus can answer a survival question at all

1,739 of 22,410 videos are eligible for time-to-N-views analysis. The rest are back-catalogue,
discovered by the onboarding backfill and already old when first observed — their time-to-N is
**left-truncated and unobservable**, so they are excluded rather than treated as censored.
Within the eligible set, time-to-1,000-views separates cleanly by subscriber bracket
(Kaplan–Meier, Greenwood CIs). **Confidence: high.** *Source:* `global/C-dynamics/` findings
3, 5.

### 17. Apparent title edits are mostly YouTube's A/B rotation; thumbnail changes mostly are not

**84%** of videos with more than one distinct title were under A/B variant rotation — YouTube
serving different bundles, not the creator editing anything. For thumbnails only **9.7%** are
rotation-linked. Conflating the two would turn a platform behaviour into a creator behaviour
across most of the corpus. `ct3003` has **zero** genuine creator retitles — all 23 of its
multi-title videos are rotation. **Confidence: medium-high.** *Source:*
`forensics/B-monotonicity/` finding 5. `[observational]`

### 18. Comment coverage is a five-day fetch sprint, not a measure of audience engagement

**98.5%** of all 22,410 `comments_meta` rows have `last_fetched_at` in 2026-09-07..09-12. So
cross-channel comment counts largely measure our scheduler, not their audiences. `SmartDome`'s
strikingly low 512 comments at 14.2k subscribers is an ~82% fetch-coverage gap on its Shorts
against 23% on its long-form — not audience silence. **Confidence: high.** This is why
`video_stats.comments` being 100% NULL matters so much: there is no independent counter to
check our coverage against. *Source:* channel batch 4, `channels/SmartDome/README.md`.

### 19. CUSUM and EWMA alarms cluster at each channel's own onboarding week

Not scattered through the window: the alarms fire when the archive backfill lands and old
videos enter the tracked set. An artefact of when we started watching, not of channel
behaviour. **Confidence: high.** Worth recording because control charts are the standard
counter-manipulation tool, and here they detect our own ingestion. *Source:*
`forensics/B-monotonicity/` finding 3. Figures `b_cusum_smallmultiples.png`,
`b_ewma_control_chart.png`.

---

## Tier 3 — Real, and interesting rather than actionable

### 20. Home Assistant took over the niche's vocabulary from ~2021, confirmed by two independent methods
Keyword matching on titles and an unsupervised NMF topic model on transcripts agree, and the
topic model found `home assistant, dashboard, integration, automation` without being told to
look. **Confidence: high.** *Source:* `global/F1-text/` finding 1. Figure
`f1_nmf_topic_share_streamgraph.png`. `[observational]`

### 21. 10.2% of the corpus shares an exact-duplicate thumbnail with another video
565 exact-phash groups, plus 738 videos in 255 chaining-verified near-duplicate clusters, **49
of them genuinely cross-channel**. Innocent explanations, all plausible and none excluded:
shared manufacturer press images, stock assets, template reuse, re-uploads. **Confidence:
high** on the counts (exact hash equality is unambiguous), **low** on any interpretation.
*Source:* `global/F2-media/` finding 3.

### 22. `pixeledi`'s corpus-leading thumbnail churn is not the creator
893 of 2,577 videos have more than one thumbnail — the highest in the corpus, only 7 explained
by A/B rotation. Hamming-distance analysis splits it cleanly: ~79% are `1280×720 → 480×360`
**same-image resolution-serving artefacts** (median Hamming 7/64), ~19% are `360×202 →
1280×720` genuine changes (median Hamming 43/64) consistent with YouTube replacing a Shorts
placeholder with the final processed frame. **Confidence: high.** A textbook case of an
alarming count with a mundane cause. *Source:* `channels/pixeledi/README.md`.

### 23. Storyboard geometry cross-validates `duration_s` almost perfectly — and still cannot fill the gap
`total_frames × interval_ms` agrees with `videos.duration_s` to within ±2% for **97.6% of
n = 1,174**. But the storyboard population has **zero overlap** with the NULL-duration
population, so it validates the method without being able to backfill a single missing value.
**Confidence: high.** *Source:* `global/F2-media/` finding 5. `[observational]`

### 24. Post-peak view decay: the direction is solid, the 80/20 split is not ⚔
Family C found exponential decay preferred in **79.8%** of 10,660 videos by AIC on a smoothed
daily grid, with a median half-life of **9.2 days**.

* ⚔ **WEAKENED.** A continuous-time refit on the raw irregular timestamps, with no smoothing,
  puts the exponential-preferred share at **39.5%** (n = 1,161) and the median half-life at
  **11.09 days**. That is a methodology swing, not a resampling difference, and the
  cross-check is explicit that its own unsmoothed estimator is noisier and not obviously more
  correct. The honest reading: exponential decay is *common*, the precise split is
  **method-dependent between ~40% and ~80%**, and the half-life is around 9–11 days.
* **The attack also confirmed a censoring bias Family C had already flagged:**
  Spearman(available window length, measured half-life) = **0.703** (p = 3.5×10⁻⁶⁸, n = 449).
  In a 110-day window, the half-life estimate is biased upward for slow decayers.
* **Confidence: medium** on the direction and rough magnitude; **low** on the split.
  *Source:* `global/C-dynamics/` finding 2, `forensics/crosscheck/` row C2.

### 25. No weekly rhythm in views, but two clear daily upload windows
Three methods agree there is no 7-day periodicity, corpus-wide or per channel (see
[DEAD_ENDS.md](DEAD_ENDS.md)). Uploads cluster in two UTC bands, 05:00–08:00 and 14:00–18:00.
A niche that publishes at consistent times of day but not on consistent days of the week.
**Confidence: high.** *Source:* `global/C-dynamics/` findings 1, 7.

### 26. Shared-audience communities track onboarding wave and channel size more than content
Louvain on the commenter-overlap network, modularity **0.11** (weak). NMI against cohort 0.29
and size 0.22, against format **0.03**. With 98.5% of comment fetches in one five-day sprint
(§18), a community structure that tracks *when we started watching* is more likely to be about
our fetch coverage than about audiences. **Confidence: medium.** *Source:* `groups/` finding 2.

### 27. Sponsor segments and description disclosure agree about two-thirds of the time — an open question, not a verdict
Of 785 videos checked: 48.0% carry a detected sponsor segment, 68.9% a description disclosure
marker; 14.6% (115 videos, 30.5% of sponsor-flagged) have a segment with no description
marker. **Reported as an open question with four alternative explanations** — SponsorBlock
false positives, self-promotion miscategorised as sponsorship, disclosure spoken aloud or shown
as YouTube's own paid-promotion banner (neither captured by a description regex), and German
law permitting several labelling forms of which a regex checks one. **No channel is named**, in
the figure or the text. **Confidence: medium** on the base rates only. *Source:*
`forensics/E-anomaly/` finding 4.

### 28. A/B variant "uplift" of −36% is normal decay, not the winning bundle failing
100% of decided A/B tests collapse within a video's first 14 days, exactly when view rate falls
fastest for every video regardless of bundle. The **mechanism** — that the audience decides,
through clicks and watch time, and YouTube then adjusts distribution — is sound and
`[quasi-experimental]`. The **magnitude** is a decay artefact and carries **low** confidence.
*Source:* `global/D-causal/` finding 4.

---

## Tier 4 — Weak, and demoted after the cross-check. Do not build on these.

### 29. `channel_stats_purged_20260619` is probably a cold-start bug, but the smoking gun is mostly a coincidence ⚔
193 rows, 5 of 47 channels, `observed_at` entirely within the first ~39 hours of tracking,
**fully disjoint** from live `channel_stats`, with values implausible against each channel's
own later data. Family B's clincher was that `Smarthomeyourself`'s purged 136,000 exactly
matches `simon42`'s first live subscriber reading.

* ⚔ **WEAKENED — I predicted this one would be, and it was.** 136,000 is **also**
  `haus_automation`'s first live reading, so it is not a unique fingerprint but a collision on
  a common round 3-significant-figure value. Base collision rate among the 47 channels' own
  first readings is **1/1,081 (0.0925%)**, giving 0.213 expected matches across the 5×46
  comparisons — so **2 observed is a real but modest excess**, not a fingerprint. Widening the
  search to any purged value against any other channel's whole live history turns up **9
  coincidental matches covering 7 of 12 distinct purged values.**
* **What still stands:** the disjointness and the implausibility of the values. A cold-start
  cross-attribution bug remains the best available explanation; the exact-match evidence for it
  does not. **Confidence: low**, down from medium. Git history has no reference to the table, so
  the deletion itself is undocumented.
* *Source:* `forensics/B-monotonicity/` finding 7, `forensics/crosscheck/` row B5.
  `[speculative]`

### 30. The September event-week bump is mostly a generic upload-surge effect ⚔
Family D found a difference-in-differences bump of **+11,275 views/day/channel** around the
corpus-wide upload spike of 3–9 September, plausibly IFA Berlin.

* ⚔ **WEAKENED.** The cross-check reimplemented the design with each channel's own trailing
  4-week baseline and then ran it on two **placebo weeks with no industry event**. Real IFA
  week: **+10,146**. Placebo (16–22 Jul): **+7,833** — 77% of the effect, with no event.
  Placebo (22–28 Jun): **−853**. The design manufactures a positive bump whenever some
  channels happen to upload more, so the *attribution to IFA* is not supported even though an
  upload-surge association exists. Note the placebo weeks had n_surge = 5 and 7, close to the
  ≥3-channel minimum-N gate.
* **Confidence: low**, down from medium. `[speculative]`, down from
  `[observational+controls]`. *Source:* `global/D-causal/` finding 5,
  `forensics/crosscheck/` row D5.

### 31. The kiosk "staff testing" reading is description, not a tested claim ⚔
The 2026-08-29 cluster has two "Jürgen" accounts created 32 seconds apart, one from a
mis-scanned QR-login URL, aligning with the `kiosk-electron` ship window.

* ⚔ **SURVIVES only as description.** `kiosk_players` has **6 rows in the entire snapshot,
  ever**, and the finding rests on 3 of those 6. There is no computable base rate for "how
  often do two same-named signups occur N seconds apart" at n = 6, and the garbled codes are
  consistent with QR mis-scans by anyone. **Confidence: low**, down from medium — not because
  the staff-testing story is implausible, but because n = 6 cannot distinguish it from ordinary
  visitor confusion.
* **The one solid kiosk finding, by contrast, needs no statistics at all:**
  `sponsor_quiz_config` holds **0 rows**, and per the schema comment a sponsor with no row
  counts as enabled — so **nobody has ever saved a sponsor selection**, and the kiosk quiz has
  run on the full default whitelist from `apps/api/src/sponsors-config.ts` for its entire
  life. **Confidence: high** (it is a row count against a documented default).
  Likewise `kiosk_seen` (343 rows) shows the anti-repeat mechanism it exists to support was
  **never stress-tested**: the closest any player came to exhausting a game's item pool was
  10.7% of the `verbindungen` pool, everything else under 1%.
* *Source:* `global/G-collector/` findings 8, 10 and `94_kiosk_seen.py`;
  `forensics/crosscheck/` row G8.

### 32. Granger "causality" across channel pairs
145 of 2,162 pairs significant (6.7%), with only 15 of 47 channels passing stationarity tests.
Read as a niche-wide correlation screen, not a causal map. **Confidence: low.**
`[speculative]`. *Source:* `global/D-causal/` finding 9.

---

## What is weakest here, and what the cross-check changed

The cross-check attacked 13 sub-claims and **broke none** — but it **weakened six**, and the
pattern it found is worth stating as its own conclusion:

> The qualitative direction of every finding held. What did not hold were **precision and
> uniqueness claims**: "indistinguishable from zero" (§8), "exactly one" (§11), "a match"
> (§29), "80% exponential" (§24), "members-only" (§2), "caused by IFA" (§30). In every case an
> equally defensible alternative method gave a materially different number while agreeing on
> the sign.

That is a calibration result about this audit, and by extension about this kind of analysis:
**the direction of an effect in this data is far more robust than its magnitude.** Six of the
demotions were mine or my agents' over-precision, not errors in the data.

Two findings were **promoted** because the attack strengthened them: §3 (I had wrongly
dismissed the `WeLoveTechDE` decrement concentration as a size effect — it is 45× its view
share) and §6 (the batch-limit objection I raised turned out to be quantitatively dead: the
system runs at 2% of capacity).

Still weakest, in order: **§29** (a coincidence on a round number), **§30** (a placebo week
reproduces 77% of it), **§31** (n = 6), **§32** and **§28's magnitude** (both `[speculative]`),
and **§2's mechanism** (the defect is certain, the members-only explanation is not).

**Everything about comments** is bounded by §18 and by the absence of real comment timestamps.
Comment-burst timing and posting-hour bot fingerprints are **not testable** in this database,
and the audit says so rather than substituting our fetch schedule for the audience's behaviour.

## Kurzfassung

Die wichtigste Nachricht zuerst: **wir haben keine Hinweise auf gekaufte Aufrufe,
Bot-Kommentare oder manipulierte Zahlen gefunden** — bei 47 Kanälen, 22.410 Videos und 110
Tagen Beobachtung. Was auf den ersten Blick nach Manipulation aussieht, ist fast immer etwas
anderes: YouTube rundet Abonnentenzahlen auf drei Stellen und kürzt Aufrufzahlen, YouTube
korrigiert bei jungen Videos die Aufrufe innerhalb von Stunden nach unten (nachweislich 30- bis
300-mal häufiger als bei älteren), und viele „Titeländerungen" waren gar keine, sondern
YouTubes eigene A/B-Tests.

Die konkret nützlichen Ergebnisse betreffen unsere eigene Software: eine Telemetrie-Tabelle,
in die seit Projektbeginn nie etwas geschrieben wurde; ein Fehler, der fehlende Aufrufzahlen
als „0" speichert statt als „unbekannt" (94 Videos, davon 73 mit Likes bei angeblich null
Aufrufen — unmöglich); und eine Warteschlange, in die 82 Prozent aller Messungen fließen,
obwohl sie zu 90 Prozent falsch einsortiert ist.

Und eine Lektion über Statistik selbst: wir haben am Ende einen unabhängigen Gegen-Check auf
die eigenen Ergebnisse laufen lassen. Der hat keinen einzigen Befund umgeworfen — aber bei
sechs von dreizehn war die *Genauigkeit* übertrieben. „Genau ein Verdachtsfall" wurde je nach
Methode zu 6 bis 105. „Praktisch null Zusammenhang" wurde zu „klein, aber vorhanden". Die
Richtung eines Effekts ist in diesen Daten deutlich belastbarer als seine Größe — und das ist
selbst ein Ergebnis, das wir festhalten.
