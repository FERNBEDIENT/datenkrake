# Findings -- Family D (correlation vs. causation)

Ranked by evidence x surprise. Every causal sentence is tagged
`[quasi-experimental]`, `[observational+controls]`, or `[speculative]`, per
the audit's hard rule 7. See `README.md` for full methodology and
`dead_ends.md` for what did not pan out. All numbers below are post
timestamp-parsing-fix (see the Corrections section at the top of README.md).

---

### 1. Thumbnail brightness "predicts" views -- until you control for age and channel, then it doesn't

**Confidence: high.** Raw Spearman rho(views, thumbnail brightness) = 0.314
[0.302, 0.326], n=19,379 -- a moderate, highly significant, entirely
plausible-looking relationship ("brighter thumbnails get more clicks"). Once
age at snapshot, publish hour and channel identity (fixed effects) are
partialled out, it collapses to rho=0.016 [-0.002, 0.034], q=0.077 -- **does
not survive BH-FDR correction and is statistically indistinguishable from
zero.** `[observational+controls]`

Evidence: `data/50_partial_correlation.csv`, figure `d_forest_partial_collapse.png`,
n=12,399 (pairwise-complete for this spec).

Alternative explanation considered: brightness could still matter but only
within specific channels or eras, cancelled out by pooling. Not supported --
the *pooled* spec (controlling for size and age without channel FE) already
shows a big drop (0.314 to 0.191), and adding channel FE removes essentially
all of what's left, meaning the residual pooled effect was itself mostly a
between-channel pattern (some channels are both brighter and more
established/popular), not a within-channel one.

---

### 2. Video duration keeps a real, if much smaller, partial correlation with views

**Confidence: high.** Raw rho=0.313 [0.296, 0.329] to 0.161 [0.144, 0.180]
after age + publish hour + channel size + channel FE, n=15,131. Unlike
brightness, this residual is tight and clearly non-zero (q<0.001).
`[observational+controls]`

Evidence: same table/figure as #1. This is the plan's own named candidate
("likely candidates: ... duration-vs-views") and it is confirmed, but at
roughly half the magnitude the raw number suggests -- the honest headline is
"duration matters, about half as much as it first looks like," not "duration
doesn't matter" or "duration is confounded away entirely."

Alternative explanation: longer videos might just be a proxy for "more
production effort," itself correlated with unmeasured channel quality. Not
separable from this dataset; noted as a limitation, not resolved.

---

### 3. Title edits look catastrophic for view velocity -- until compared against similarly-aged videos that were never touched

**Confidence: medium** (n=48 for the controlled estimate -- real but not
large). Raw: editing a title associates with a near-halving of view velocity
in the following 72h (mean log-ratio -0.697 [-0.900, -0.494], n=95). Compared
against age-matched never-edited videos, the excess effect is -0.099 [-0.340,
+0.141] -- **the CI crosses zero.** The raw decline is almost entirely
explained by ordinary age-related decay (videos old enough to have had their
title edited are, on average, already well past their view-velocity peak),
not by anything specific to the edit. `[observational+controls]`. Reverse-
causation diagnostic (was the video already underperforming *before* the
edit, relative to matched peers): 50% of edited videos -- exactly chance, no
signal either way.

Evidence: `data/50_its_title_edits.csv`, figure `d_its_matched_control.png`.

Arguably the cleanest illustration of the family's whole theme in this
dataset: a large, "obvious," intuitively-causal-sounding raw effect that
turns out to be almost entirely an age confound once a matched comparison
group is used.

---

### 4. The A/B-test "audience decides" mechanism is real, but the naive velocity-uplift number is a decay artefact, not a verdict on the winning bundle

**Confidence: medium-high** on the mechanism, **low** on any magnitude
reading. 103 decided `video_variants` rotations have a computable before/after
velocity window; pooled median "uplift" after the rotation collapses is
**-36%** [-44.1%, -21.7%] -- at face value, a large decline. But **100% of
the 111 decided tests collapsed within the video's first 14 days** (median
9.4 days post-publish), squarely inside the steepest part of any video's
natural decay curve. Reading -36% as "the surviving bundle underperformed" is
almost certainly wrong; reading it as "rotations resolve while videos are
still decelerating from their initial burst, so post-collapse velocity is
lower than pre-collapse velocity almost by construction" fits the age
distribution far better. `[observational+controls]` for the magnitude.

The one thing that *is* `[quasi-experimental]`: which bundle keeps being
served is decided by which one the audience kept clicking/watching enough to
sustain -- YouTube's Ausspielung follows that signal, it does not originate
it. Per the house rule, this document never writes "YouTube chose."

Evidence: `data/50_ab_tests.csv`, `data/50_ab_velocity.csv`, figure
`d_ab_uplift_per_test.png`.

---

### 5. Channels that visibly covered the September event window got a real, measurable audience bump relative to channels that didn't

**Confidence: medium.** Difference-in-differences: +11,275 views/day/channel
[95% CI +1,485, +23,554], comparing 15 channels whose Sept 3-9 upload count
was >=2x their own baseline weekly rate against 31 channels at normal
cadence, before (Aug 27-Sep 2) vs. during that week. CI excludes zero.
`[observational+controls]` -- treatment (visibly ramping up coverage) was not
randomly assigned, so channels that chose to cover the event more may differ
from those that didn't in other ways (bigger production capacity, different
niche focus) that also predict a bigger audience bump independent of the
event itself.

Evidence: `data/50_did_ifa_week.csv`, figure `d_did_ifa_week.png`. The
specific "IFA Berlin" attribution for the shock is plausible (timing, niche)
but not checked against an external event calendar -- flagged explicitly.

---

### 6. Likes and our-fetched comment counts are not confounded with views the way thumbnail/duration/title features are

**Confidence: high.** rho(views, likes) moves only 0.874 to 0.842 and
rho(views, comment_count_fetched) only 0.788 to 0.724 under the full
age+timing+size+channel-FE control set -- both stay large.
`[observational+controls]`

Evidence: same table as #1-2. Read this as informative about *mechanism*,
not as "no confounding was tried hard enough": likes and comments are
generated by the same viewing sessions that generate views, in real time, so
there is little age/channel-level variation left to explain once the view
count itself is already correlated by construction. This is the family's
clean negative-control case -- proof the partial-correlation method does
*not* mechanically shrink every correlation toward zero, only the ones where
the raw number was actually doing confounding work.

---

### 7. `comment_count_fetched` is explicitly our fetch coverage, not YouTube's counter -- and it still correlates almost as strongly as the true `likes` counter

Worth flagging on its own: `video_stats.comments` is 100% NULL by design (see
audit constraints), so every "comments vs. X" correlation in this family
uses `count(*)` from the `comments` table -- how many comments *our collector
has stored*, which depends on collector coverage as well as the video's real
comment count. That this proxy still tracks views almost as tightly as the
true likes counter (0.788 vs. 0.874 raw) is reassuring about collector
completeness for popular videos, but should not be read anywhere downstream
as "we know the true comment count."

---

### 8. Cool-tier videos show title edits at roughly 10x the rate of cold-tier videos -- plausibly detection, not behaviour

**Confidence: low / speculative.** Mosaic (`d_mosaic_tier_title_edit.png`):
edit share is 255/1,086 = 23.5% in `cool` tier vs. 282/13,659 = 2.1% in
`cold` tier. `[speculative]`: `cool` and `hot` tiers are also polled far more
densely (6h and 5min cadence vs. 24h for `cold`), so an edit is simply far
more likely to be *caught* by a nearby poll in those tiers -- this pattern is
consistent with a pure detection-opportunity artefact and does not require
any real difference in creator editing behaviour by tier.

---

### 9. Granger "causality" between 6.7% of channel pairs -- read as a niche-wide correlation screen, not a causal map

**Confidence: low / speculative**, stated as such throughout README S6.
145/2,162 directed pairs (47x46) survive BH-FDR at lag=2 days; only 15/47
channels' daily view-increment series pass formal stationarity tests even
after first-differencing. `[speculative]`: with this many channels sharing
one 110-day German smart-home/tech niche -- including the real corpus-wide
event in finding #5 -- a shared external driver produces exactly this
signature without any channel influencing another. Included for completeness
and because the plan calls for it, not as a standalone claim about channel
influence.
