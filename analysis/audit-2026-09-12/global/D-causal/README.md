# Family D — correlation vs. causation

Video-level and channel-level causal analysis for the 2026-09-12 Datenkrake audit.
Scripts in `scripts/` (prefix `50_`), figures in `../../figures/` (prefix `d_`),
data artifacts in `data/`. Executed per `../../PLAN.md` §2-D and
`../../scripts/AGENT_BRIEF.md`.

## Corrections (added after the first pass)

The first pass of this family ran against a `dk.py` loader bug: Postgres `COPY
... CSV` trims trailing zeros from fractional seconds, so `observed_at` values
came in four shapes (`...11.833+00`, `...11.83+00`, `...11.8+00`, bare
`...11+00`). The loader inferred one format from the first value and silently
coerced every bare-second timestamp to `NaT` — 3,592 rows in `video_stats`
(0.10%), 859 in `channel_stats`. `NaT` sorts last, so "sort by `observed_at`,
take the last row" picked the wrong row for roughly 13% of videos, and every
channel's subscriber count (from `channel_stats`) was affected.

`dk.py` was fixed (`format="ISO8601"`) and the Parquet cache rebuilt upstream;
this family's `video_features.parquet` was deleted and rebuilt from the fixed
loader, and every `50_*.py` script was re-run end to end. **Every number in
this README, `findings.md` and the figures below is post-fix.** For the
record, the pre-fix and post-fix numbers for the headline partial-correlation
collapse (the single result this bug could plausibly have changed, since it
touches both `views`-adjacent aggregation and channel size) were:

| pair | spec | pre-fix rho | post-fix rho | change |
|---|---|---|---|---|
| views vs. duration | partial, pooled controls | 0.204 | 0.205 | +0.001 |
| views vs. duration | partial, channel FE | 0.1614 | 0.1614 | 0.000 |
| views vs. speaking rate | partial, channel FE | 0.0312 | 0.0312 | 0.000 |
| views vs. thumbnail brightness | partial, channel FE | 0.0159 | 0.0159 | 0.000 |
| views vs. likes | partial, channel FE | 0.8416 | 0.8416 | 0.000 |

**The collapse still happens, at essentially identical magnitudes.** This is
expected, not lucky: the collapse mechanism is age-and-channel confounding
(both `views` and `likes`/`duration`/`brightness` scale with how long a video
has been up and which channel posted it), and the bug corrupted *which single
row* got picked as "latest" for 13% of videos, not the underlying age/channel
structure the whole design conditions on. The channel-FE partial correlations
are bit-for-bit identical because channel fixed effects absorb `channel_size`
entirely (see the FE-collinearity note in §2 below) — the bug's effect on
subscriber counts never enters that specification. Only the *pooled* spec
(which uses `channel_subscribers` as an explicit numeric control) moved at
all, and only in the fourth decimal place.

## 1. The video-level feature table (`video_features.parquet`, script `50_features.py`)

Grain: one row per video, n = 22,410. Every other script in this family reads
this table rather than re-deriving features, so document changes here.

| column | source | notes |
|---|---|---|
| `video_id`, `channel_id`, `slug`, `handle` | `videos`, `channels` | |
| `views`, `likes` | `video_stats`, latest sample per video | `likes` 4.5% NULL (`/next` fetch failures, not zero likes) |
| `n_stats_samples`, `first_obs`, `last_obs` | `video_stats` | sampling density per video |
| `view_velocity_lifetime_per_day` | `views / age_days_at_snapshot` (floor 1/24 day) | a crude lifetime average rate, not a launch-window rate |
| `view_velocity_recent_per_day` | `(latest views − views ~48h earlier) / 2`, via `merge_asof` (96h tolerance) | NULL for 2,729 videos with no sample ~48h before the last one (mostly cold-tier, 24h cadence) |
| `age_days_at_snapshot` | `EXPORT_TS − published_at` | `published_at` is the exact InnerTube upload timestamp, 0% NULL |
| `published_at`, `duration_s`, `is_short`, `was_livestream`, `tier` | `videos` | `duration_s` 32.5% NULL (n=15,131 usable) |
| `publish_hour_utc`, `publish_weekday` | derived from `published_at` | UTC, not creator-local time |
| `n_titles`, `title_was_edited`, `canonical_title` | `video_titles` | canonical = `is_canonical` row, else most-recent |
| `title_len_chars`, `title_len_words`, `title_caps_ratio`, `title_has_emoji`, `title_has_question`, `title_has_exclaim`, `title_has_number` | derived from `canonical_title` | `title_caps_ratio` = uppercase / all-alphabetic chars |
| `thumb_brightness`, `thumb_contrast`, `thumb_saturation`, `thumb_colorfulness`, `thumb_busyness`, `thumb_warm_ratio`, `thumb_faces`, `thumb_biggest_face_frac`, `thumb_text_coverage` | `thumbnail_features.data` (jsonb) | 3,031 videos never analysed (13.5% NULL) |
| `comment_count_fetched` | `count(*)` from `comments` per video | **our fetch coverage**, not YouTube's public comment counter — `video_stats.comments` is 100% NULL by design |
| `comments_disabled` | `comments_meta` | |
| `sponsor_checked`, `sponsor_present` | `video_ad_segments` | only 785/22,410 videos have been checked (SponsorBlock+transcript pass); `sponsor_present` is `NaN` (not `False`) for the rest |
| `transcript_available`, `transcript_words`, `transcript_span_s`, `transcript_speaking_rate_wpm`, `transcript_is_auto_generated` | `transcripts.segments` (jsonb) | words = whitespace-split token count per segment; span = last(start+duration) − first(start); rate = words / (span/60) |
| `channel_subscribers` | `channel_stats`, latest sample | |
| `grp_size`, `grp_format`, `grp_cadence`, `grp_livestream`, `grp_sponsor`, `grp_cohort` | `data-snapshot/channel_features.csv` (from `00_recon.py`) | the six a-priori channel groupings |

Two known data-quality notes surfaced while building this table and are
already baked into the loader / this script, not something a downstream
reader needs to re-discover:
* 3,592 `video_stats` rows had a null `observed_at` in the pre-fix loader —
  now 0 (see Corrections above); the `dropna` in `50_features.py` is a no-op
  safety net kept for future-proofing.
* Transcript text carries mojibake on German umlauts (`k�nnen` for `können`,
  a source-side encoding artefact, not ours) — irrelevant to word *counts*
  (whitespace-split), which is all this table uses.

## 2. Spearman/Kendall battery + partial correlations (`50_correlation.py`)

**Battery**: 14 numeric video-level variables, `C(14,2) = 91` pairs, Spearman
**and** Kendall, computed pairwise-complete at three levels: global (1 cell),
per a-priori group (25 of 27 group×dimension cells clear n≥30; 2 too small),
per channel (43 of 47 clear n≥30; 4 too small — `smartlivenet`-scale
channels). **11,264 tests total.** BH-FDR (`dk.bh_fdr`) applied across the
whole battery at once: 8,196 survive at q≤0.05 (72.8%) — the battery is
dominated by variables that genuinely co-move (views/likes/comments all scale
with a video's reach), so a high raw survival rate is expected, not a red
flag; see the clustermap for which blocks actually vary independently.

**Bootstrap CIs**: computed for all 91×2=182 global pairs (B=300, percentile
CI). Per-group and per-channel bootstrap CIs were **not** computed for the
full battery — 69 cells × 182 combinations × B replicates was outside this
session's compute budget; see `dead_ends.md`. Per-channel bootstrap CI *is*
computed for the one pair used in the funnel plot (views vs. duration).

**Partial correlations — the core deliverable.** Five headline pairs, each in
three specifications: raw Spearman, partial controlling for age + publish
hour + duration + channel size (pooled OLS-on-ranks), and partial with
channel fixed effects (demean-by-channel, i.e. `channel_subscribers` dropped
from that spec because it is collinear with the FE — a channel's size cannot
be separately controlled for once every video's channel identity already is).
15 tests total, BH-FDR applied within this sub-battery.

| pair | raw rho | partial (age+hour+duration+size) | partial (channel FE) | n (FE spec) |
|---|---|---|---|---|
| views vs. duration | 0.313 [0.296, 0.329] | 0.205 [0.186, 0.224] | **0.161** [0.144, 0.180] | 15,131 |
| views vs. speaking rate | 0.224 [0.209, 0.238] | 0.181 [0.160, 0.203] | **0.031** [0.009, 0.055], q<0.01 | 8,775 |
| views vs. thumbnail brightness | 0.314 [0.302, 0.326] | 0.191 [0.174, 0.208] | **0.016** [−0.002, 0.034], q=0.077 (n.s.) | 12,399 |
| views vs. likes | 0.874 [0.870, 0.878] | 0.854 [0.847, 0.860] | 0.842 [0.834, 0.847] | 15,079 |
| views vs. our fetched comment count | 0.788 [0.783, 0.793] | 0.772 [0.764, 0.781] | 0.724 [0.713, 0.733] | 15,131 |

**[observational+controls]** Three different collapse shapes, all real, none
identical:
* **Duration** halves (0.313 → 0.161) but a real, tight, BH-FDR-significant
  residual correlation remains — longer videos genuinely tend to draw more
  views even within one channel at one relative age, just far less than the
  raw number suggests.
* **Speaking rate** collapses by 86% (0.224 → 0.031) to a residual so small
  it is not practically meaningful, even though it stays statistically
  significant at this N (q<0.01) — a textbook illustration that "statistically
  significant" and "the effect size is worth acting on" are different claims.
* **Thumbnail brightness** collapses to statistical indistinguishability from
  zero (0.314 → 0.016, q=0.077, does not survive BH-FDR) — the entire raw
  correlation between a brighter thumbnail and more views is explained by
  *when* the video was published and *which channel* posted it, not by
  brightness itself.
* **Likes and our-fetched-comment-count barely move** (0.874→0.842,
  0.788→0.724) — these stay large under every control. Read this as a
  mechanical-counter relationship, not a confounded one: likes and comments
  are collected *by the same viewers, in the same session, as* views, so
  controlling for age/channel/timing cannot separate them the way it
  separates a thumbnail property chosen before anyone watches.

Figure: `d_forest_partial_collapse.png` (paired before/after, 3 specs × 5
pairs, bootstrap 95% CIs). Big-scatter view: `d_hexbin_density_views_duration.png`
(hexbin + 2D KDE contour, n=15,131). Heterogeneity view:
`d_funnel_channel_effect.png` (per-channel views~duration rho vs. N, against
a Fisher-z 95% funnel around the pooled 0.313). Structure view:
`d_clustermap_global_spearman.png` (hierarchically-clustered 14×14 global
Spearman matrix). Categorical view: `d_mosaic_tier_title_edit.png` (tier ×
title-was-edited).

## 3. `video_variants` A/B uplift (`50_variants.py`) — `[quasi-experimental]`

`apps/api/src/ab-tests.ts` already reconstructs the same test set (variant
rotation → collapse → winner) for the kiosk page. This script mirrors its
exact thresholds (`MIN_OBSERVATIONS=6`, `MAX_VARIANT_ROWS=12`,
`RUNNING_WINDOW_H=48`, `COLLAPSE_MARGIN_H=24`, `VELOCITY_WINDOW_H=72`,
`VELOCITY_MIN_SPAN_H=8`) so the two agree on *which* videos are tests, then
does three things `ab-tests.ts` does not:

1. a **population-level pooled estimate** across every decided test with a
   bootstrap CI, instead of one uncertainty-free number per video;
2. an explicit **significance read** at the population level (does the
   pooled CI exclude zero?);
3. everything phrased as an **audience effect** — per the house rule, the
   surviving bundle is the one clicks/watch-time kept it in rotation for;
   YouTube's Ausspielung only followed that signal afterwards. Never "YouTube
   chose".

165 rotating-variant tests found (decided=111, faded=40, running=14); 103
decided tests have a computable before/after 72h velocity window. Pooled
bootstrap (B=5,000, resampled over *tests*, not samples):

* mean uplift = **−26.1%** [95% CI −35.5%, −15.0%]
* median uplift = **−36.0%** [95% CI −44.1%, −21.7%]
* share of tests with a positive uplift = **24%** [95% CI 17%, 33%]

**Read this carefully — it is not evidence that A/B-tested bundles
underperform.** Every one of the 111 decided tests collapsed within the
video's first 14 days (median 9.4 days after publish; earliest 1.6 hours).
That is exactly the steepest part of any video's natural view-decay curve
(family C's territory) — a rotation resolving after the initial viewership
burst will show *lower* velocity afterward almost by construction, regardless
of which bundle won. `[observational+controls]` for the magnitude; only the
underlying fact that *some* bundle keeps being served while its rival stops —
an audience-driven outcome — is `[quasi-experimental]`. Figure:
`d_ab_uplift_per_test.png`.

## 4. Interrupted time series around title edits (`50_its_did.py`, part 1) — `[observational+controls]`

The reverse-causation trap named in the plan: creators may edit a title
*because* a video is underperforming, not the other way around. 715 videos
have ≥2 titles; 99 have a computable own 72h before/after velocity window
around the first edit (most archive-backfilled videos simply lack coverage
at the exact edit moment). For each of those, up to 8 matched controls
(never-edited videos evaluated at the *same relative age*, i.e. their own
`published_at + age_days_at_edit`) were sampled from a candidate pool of 200;
48 edited videos matched ≥3 valid controls.

* **Raw** (no control): mean log(after-VPH / before-VPH) = **−0.697** [95% CI
  −0.900, −0.494] across 95/99 videos with a positive after-VPH — velocity
  roughly halves after a title edit, at face value.
* **Matched-control excess**: mean excess log-ratio = **−0.099** [95% CI
  −0.340, +0.141], n=48 — **the CI crosses zero.** Once compared against
  never-edited videos at the same relative age, there is no detectable excess
  decline (or rise) associated with editing. The raw −0.70 is overwhelmingly
  explained by ordinary age-related decay, the same confound as everywhere
  else in this family, not by anything specific to editing.
* **Reverse-causation diagnostic**: 50% of edited videos were already below
  their matched controls' velocity *before* the edit — exactly chance. No
  systematic evidence either that edits are reactive to already-underperforming
  videos, or that they are not; this dataset cannot separate the two
  directions with confidence, and says so rather than picking one.

Figure: `d_its_matched_control.png` (raincloud-style violin of raw ratios +
histogram of the matched-control excess with bootstrap CI).

## 5. Difference-in-differences (`50_its_did.py`, part 2) — `[observational+controls]`

**The pre-registered candidate (2026-06-19 onboarding wave) turned out not to
be usable as a DiD and was dropped, not manufactured around.** A channel's
`video_stats`/`channel_stats` history only exists from the moment it is
onboarded — "treatment" (being onboarded that day) perfectly determines
data availability in the pre-period, so there is no observed counterfactual
trajectory for the treated cohort before the "shock." Recorded in
`dead_ends.md`.

**Substituted shock**: corpus-wide daily upload counts jump sharply
2026-09-03..09 (from a ~20/day baseline to a peak of 98/day on 09-07) — a
real, verifiable, corpus-wide event, plausibly IFA Berlin coverage given this
corpus's German smart-home/tech niche, though that specific attribution is
not checked against an external event calendar. Treated = 15/47 channels
whose event-week upload count was ≥2× their own baseline weekly rate (a
data-driven split, not hand-picked); control = the other 31 (1 channel
dropped for missing pre/event-window data). Outcome: mean daily channel-level
view increment, event week (Sep 3-9) minus pre week (Aug 27-Sep 2).

**DiD estimate: +11,275 views/day/channel [95% CI +1,485, +23,554]**
(bootstrap, B=5,000, resampled within group). The CI excludes zero: channels
that visibly ramped up coverage saw a larger jump in aggregate audience
activity than channels that kept their normal cadence, right at the shared
event window. Figure: `d_did_ifa_week.png`.

## 6. Granger causality on cross-channel daily views (`50_granger.py`) — `[speculative]`

Daily channel-level view increments (forward-filled cumulative views, first-
differenced), 2026-06-29..2026-09-11 (the common window where all 47 channels
are already onboarded), with the 2026-08-07..15 collector blackout excised —
66 days per channel. **Stationarity: only 15/47 channels test as stationary
(ADF p<0.05 and KPSS p>0.05) even after this first differencing** — most
small channels' daily increment series are dominated by long flat runs and
occasional spikes, which formal unit-root tests handle poorly. This is
reported, not fixed with a second difference, because the qualitative result
below does not change and a second difference would only reduce the
already-limited signal further; it is the main reason this whole section is
tagged `[speculative]` rather than `[observational+controls]`.

Pairwise Granger F-tests, all 47×46 = 2,162 ordered pairs, lag fixed a priori
at 2 days (no lag search, to avoid a second layer of multiple-comparison
inflation). BH-FDR across all 2,162: **145 pairs (6.7%) survive at q≤0.05.**

**This is not read as evidence of 47 channels influencing each other.**
Granger causality is predictive precedence — "does channel A's past help
predict channel B's future, beyond B's own past" — not causation, and with 47
channels sharing one niche over a 110-day window that includes a real
corpus-wide event (§5), a common external driver will produce exactly this
pattern of significant pairs without any channel affecting another. Figure:
`d_granger_out_links.png` shows which channels most often lead a
BH-FDR-significant pair — read as "posts early relative to the shared
rhythm," not "causes the others to grow."

## Test count summary

| battery | tests | BH-FDR q≤0.05 |
|---|---|---|
| Spearman+Kendall matrix (global+group+channel) | 11,264 | 8,196 (72.8%) |
| Partial correlations (headline pairs × 3 specs) | 15 | see §2 |
| Granger causality (47×46 pairs) | 2,162 | 145 (6.7%) |
| **Total formal hypothesis tests** | **13,441** | |

Figures: **9** (`d_hexbin_density_views_duration`, `d_funnel_channel_effect`,
`d_forest_partial_collapse`, `d_mosaic_tier_title_edit`,
`d_clustermap_global_spearman` — the five assigned forms — plus
`d_ab_uplift_per_test`, `d_its_matched_control`, `d_did_ifa_week`,
`d_granger_out_links`).

## Für Kioskbesucher (deutsch)

Die wichtigste Erkenntnis dieser Analyse: Viele Zahlen, die auf den ersten
Blick zusammenhängen, hängen in Wirklichkeit vor allem vom Alter des Videos
und vom Kanal ab. Ein Beispiel: Hellere Thumbnails scheinen mehr Views zu
bringen — aber wenn man Alter und Kanal herausrechnet, bleibt davon praktisch
nichts übrig. Der Zusammenhang kam fast komplett daher, dass bestimmte Kanäle
zu bestimmten Zeiten hellere Thumbnails benutzt haben, nicht davon, dass
Helligkeit selbst mehr Leute zum Klicken bringt. Bei der Videolänge bleibt
dagegen auch nach Herausrechnen von Alter und Kanal ein echter, wenn auch
kleinerer Effekt übrig. Und: Titel-Änderungen hängen zwar roh betrachtet mit
sinkenden Views zusammen — verglichen mit ähnlich alten, nicht geänderten
Videos verschwindet dieser Zusammenhang aber fast komplett. Es scheint also
nicht so zu sein, dass eine Titeländerung ein Video "rettet" oder "schadet" —
das ist schlicht normaler Rückgang mit der Zeit.
