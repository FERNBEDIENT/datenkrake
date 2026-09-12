# Dead ends — Family D

What was tried and came back null, out of scope, or not computable as
originally planned. Recorded so the next person does not re-run these.

## 1. Difference-in-differences on the 2026-06-19 onboarding wave

PLAN.md §2-D.6 names this as the first candidate shock. It is **not usable
as a standard DiD**: a channel's `video_stats`/`channel_stats` history only
begins the moment it is onboarded, so "being onboarded on 2026-06-19" (the
treatment) perfectly determines data availability in the pre-period. There
is no observed counterfactual trajectory for the treated cohort before the
"shock" — not weak data, structurally absent data. Substituted with the
2026-09-03..09 corpus-wide upload spike (§5 of the README), which does have
both groups observed before and after.

## 2. Bootstrap CIs for the full 11,264-test correlation battery

Computed in full only for the global cell (182 pair×method combinations,
B=300, ~5 minutes). Extending the same bootstrap to all 69 cells (25 group +
43 channel) would be 69× that cost for CIs on correlations the point-estimate
battery + BH-FDR already screens; descoped as a compute-budget decision, not
a capability gap. The point estimates and BH-FDR q-values for every
cell×pair×method are in `data/50_correlation_battery.csv` regardless.

## 3. Partial Kendall correlation

Partial correlations were computed via rank-OLS residualisation (Spearman
partial correlation), which is standard and has a straightforward bootstrap.
A partial-Kendall equivalent has no widely used closed form and no
established fast residualisation trick (Kendall's tau is not a linear
correlation of any transform of the data the way Spearman's is a Pearson
correlation of ranks). Kendall is reported for the full pairwise battery
(robustness cross-check on raw, unconditional relationships) but not carried
through the partial-correlation / matched-control sections.

## 4. Matched-control ITS at full N

715 videos have ≥2 titles. Only 99 have a computable own 72h before/after
window around the first edit (most title edits happen on videos that later
cooled into sparse polling, or on archive videos backfilled at onboarding
whose stats history does not start until well after the edit). Of those 99,
only 48 also matched ≥3 age-matched never-edited controls, even after
widening the candidate pool to 200 videos per edited video — increasing the
pool further (tested at 250) did not meaningfully raise the match rate,
implying the bottleneck is structural (coverage gaps at the exact matched
calendar moment) rather than an artefact of a small search. The n=48 result
is reported as such, with a wide but zero-crossing CI, rather than padded out
with a looser match criterion.

## 5. Per-video "launch window" view velocity

Considered adding a third velocity feature (views in the first 48h post-
publish) to the feature table, cleaner than the lifetime-average and less
tangled with total age than either existing velocity column. Not built: many
archive videos entered hot-tier polling only at channel onboarding, long
after their real publish date, so "views at +48h" is unobservable for a large
share of the corpus and would need a second, differently-biased subsample.
`view_velocity_recent_per_day` (last ~48h of *observation*, not of the
video's life) was kept instead and documented as such.

## 6. Sponsor presence in the correlation battery

`video_ad_segments` covers only 785/22,410 videos (a "checked" subset, not a
random sample — see family E for the sampling process). Too small and too
selectively sampled to add as a 15th numeric battery variable without
biasing every per-group and per-channel cell that includes it; kept in the
feature table (`sponsor_checked`, `sponsor_present`) for family E and any
future targeted analysis, excluded from the 14-variable D battery.

## 7. Granger causality at multiple lags / with per-channel differencing order

Fixed at lag=2 days, single difference, uniformly across all 47 channels,
decided a priori specifically to avoid a second layer of multiple-comparison
inflation (testing lags 1-5 and reporting the best one per pair would
require its own correction and is a well-known way to manufacture spurious
"significance"). Only 15/47 channels test as formally stationary even after
this differencing — reported as a limitation (README §6) rather than chased
with per-channel-tuned differencing orders, which would make the 2,162 tests
no longer directly comparable to each other.
