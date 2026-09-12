# Adversarial cross-check — method and verdicts

Per PLAN.md §10.4 / AGENT_BRIEF.md. This pass owes no loyalty to any finding it did not
produce. For each attacked claim, the method below was chosen by reading the *claim* in
the family's `findings.md`, deciding independently how to test it, and only then looking
at whether the result agreed — the producing script was deliberately not read first,
so as not to reproduce its assumptions along with its logic. All numbers below come from
`scripts/98_crosscheck.py`, a single deterministic script (seed `20260912`), run end to
end from `data/csv-2026-09-12/` via `dk.load`. Figures use the `xc_` prefix and are
provenance-stamped via `dk.save` into the shared `manifest.csv`.

Snapshot: `data/csv-2026-09-12/`, DB clock `2026-09-12 13:44:47.079252+00`. Observation
window 2026-05-25..2026-09-12 (110 days). No table outside my assigned folder (plus
`figures/` and this script) was written.

## Method notes that apply across all attacks

* Every re-derivation excludes the 94 permanently-stuck `views=0` sentinel videos
  (`forensics/zero-views-bug/zero_views_videos.csv`) and drops raw `views=0` samples
  corpus-wide, independently of whichever family's own exclusion logic produced the
  number being attacked.
* No coverage-gap masking was applied in most of my own re-derivations (I built new,
  simpler pipelines rather than importing another family's gap-mask machinery); this is
  flagged per-attack where it could matter, and is itself an example of "different
  method, same conclusion" or "different method, different conclusion" rather than a
  copy of the audited pipeline.
* Minimum-N gates from PLAN.md §1 / METHODS.md §3 apply to my own numbers the same way
  they apply to everyone else's: where a re-derivation does not clear its own N gate, it
  is reported as such rather than forced into a verdict.

## Verdict table

| # | Finding | What I did differently | Verdict | Deciding number |
|---|---|---|---|---|
| 1 | **D — brightness/views** raw ρ=0.314 → partial ρ=0.016 | Per-channel Spearman (no OLS), age-decile stratification alone, within-channel rank-demeaning | **WEAKENED** | median per-channel ρ=0.118 (71% of 42 channels positive), age-decile ρ=0.305, rank-demeaned pooled ρ=0.091 — all clearly above D's 0.016, none anywhere near D's raw 0.318 either |
| 2 | **D — duration/views** raw ρ=0.313 → partial ρ=0.161 | Per-channel Spearman (no OLS), same long-form-only population | **SURVIVES** | median per-channel ρ=0.215 vs raw pooled 0.322, vs D's own partial 0.161 — same order of magnitude |
| 3 | **B finding 1a** — <72h decrement window | Re-derived decrements from raw `video_stats`; decrement RATE per sample-pair by age bucket, not raw counts | **SURVIVES** | rate/pair: 0-24h=0.352, 24-48h=1.215, 48-72h=1.322 vs 72h-7d=0.045, 7-30d=0.021, >30d=0.004 — the <72h excess is not a density artefact |
| 4 | **B finding 1** — WeLoveTechDE 43% of decrement magnitude | Compared to its share of samples and of summed tracked views | **SURVIVES** | decrement-magnitude share (strict subset)=75.5% vs sample share=1.7% vs view share=6.6% |
| 5 | **B finding 5** — `channel_stats_purged`, Smarthomeyourself/simon42 136,000 match | Full match search + wide cross-channel search + base-rate permutation check | **WEAKENED** | the same 136,000 value also matches haus_automation's first-ever reading, not just simon42's; wide search finds 9 coincidental matches across 7/12 distinct purged values |
| 6 | **E finding 1** — exactly 1 bought-view survivor | Re-derived with absolute thresholds, skipping the initial z-score pre-filter; 36-cell sensitivity grid | **WEAKENED** | at E's own cutoffs but without the z-score gate: 19-28 distinct videos survive, not 1; grid range 6-105 videos |
| 7 | **A finding 2** — subscriber rounding step function | Recomputed frac_mult_10/100/1000 per-channel, not pooled | **SURVIVES** | per-channel median frac_mult = 1.00 at all three magnitude bins (37 channel-bin cells, n≥5 each) |
| 8 | **G finding 4** — warm tier 3.74× target interval | Computed scheduler's real 600-row/30s-tick capacity ceiling from source and compared to actual + full-conformance demand | **SURVIVES** | ceiling=72,000 rows/h; actual throughput=1,432 rows/h (2.0% utilisation); full-conformance demand=8,833 rows/h (12.3%) — nowhere near saturated |
| 9 | **C finding 2** — exponential decay ~80%, half-life 9.2d | Continuous-time (ungridded, unsmoothed) log-linear refit vs. C's daily-grid AIC | **WEAKENED** | exponential-preferred share flips to 39.5% (n=1,161) under this method; half-life 11.09d (same direction, higher); window-length↔half-life ρ=0.70 |
| 10 | **F2 finding 1** — faces trending up, median channel ρ≈+0.19 | Tested width/height (real resolution confound) directly; trend re-tested within fixed resolution | **SURVIVES** | resolution genuinely drifts (ρ(width,time)=0.19) and predicts *fewer* faces (ρ(faces,width)=-0.13, opposite sign from what's needed to explain the trend); within-fixed-1280px ρ(faces,time)=0.176 ≈ pooled 0.181 |
| 11 | **Zero-views bug** — members-only hypothesis | Cross-tabbed against `was_livestream`, `is_short`, single-channel concentration | **WEAKENED** | `was_livestream`=42.6% of bug set vs 7.6% corpus (5.6×); top channel spielundzeug=48.9% of the set — real, testable alternative leads the original write-up didn't quantify |
| 12 | *(self-chosen)* **D finding 5** — IFA-week DiD bump | Reimplemented DiD with a local trailing-4-week baseline; ran on 2 placebo weeks with no known event | **WEAKENED** | real DiD=+10,146 views/day/channel (close to D's +11,275, validating the re-implementation); placebo (Jul16-22) DiD=+7,833 (77% of real effect); placebo (Jun22-28) DiD=-853 |
| 13 | *(self-chosen)* **G finding 8** — kiosk "Jürgen" staff-testing cluster | Checked the denominator behind the claim | **SURVIVES** *(as description, not as a tested claim)* | `kiosk_players` has **6 rows in the entire snapshot, ever**; the finding rests on 3 of them — no base rate is computable at this n |

**Tally: 7 SURVIVE, 6 WEAKENED, 0 BROKEN**, out of 13 sub-claims across 11 attacked
findings. No headline finding reversed sign or came back false. What repeatedly
weakened, instead, was **precision and uniqueness framing** — "collapses to
indistinguishable from zero," "exactly one survivor," "a match," "3.74× target," "~80%
exponential" — under an equally defensible alternative method the number moves, usually
in the same direction and often substantially, but rarely all the way to the reported
figure or its stated uniqueness. That is a real, useful signal for the synthesis pass:
downgrade confidence one notch on *specificity* claims while leaving the qualitative
direction (brightness/duration confounded; young videos really do get corrected down;
WeLoveTechDE really is disproportionate; subscribers really are rounded; warm tier really
is mistiered; decay really is often faster-than-power-law; faces really are trending up;
restricted-access video really is the parsimonious zero-views explanation; event-week
channels really did get more views) intact.

## Detail per attack

### 1-2. Family D headline (thumbnail brightness, duration)

I did not read `50_correlation.py`. Independent tests, on my own merge of
`thumbnail_features` (parsed `data` JSON directly for `brightness`/`faces`/`width`) with
`videos` and the latest non-sentinel `video_stats.views` per video:

* **Per-channel Spearman** (no regression at all): computed ρ(brightness, log views)
  separately inside each channel with ≥30 videos (42 channels qualify), then took the
  median. This is the most literal reading of the brief's "within-channel rank
  transform" suggestion.
* **Age-decile stratification** (no channel control at all): 10 global age bins,
  ρ computed inside each.
* **Within-channel rank-demeaning**: ranks of brightness and log-views computed within
  channel, demeaned within channel, then pooled Spearman on the demeaned ranks — a third,
  purely non-parametric alternative to D's OLS/Frisch-Waugh-Lovell residualisation.

None of these three methods controls for BOTH age and channel simultaneously the way
D's partial correlation does (mine control one dimension, or channel-only, at a time) —
that is the reason my residual numbers (0.09-0.12, and 0.305 for age-alone) sit well
above D's fully-controlled 0.016 rather than confirming it exactly. What they do confirm
is the *direction and existence* of a real, large collapse from the raw ρ=0.318: even
the single weakest control (channel identity alone, via rank-demeaning) cuts the
correlation from 0.318 to 0.091, a 71% reduction. D's claim that the *fully*-controlled
correlation is statistically indistinguishable from zero is plausible but not verified by
this pass — my simpler methods land at a real, non-trivial 0.09-0.12, not at zero. Read
this as: **the collapse is real, but D's "does not survive BH-FDR, indistinguishable
from zero" is a stronger claim than three independent simpler methods support.**
Format is a genuine part of the mechanism: Shorts have far lower median brightness
(0.233 vs 0.455, Mann-Whitney p≈0) and far lower median views (1,639 vs 7,567) than
long-form — exactly the kind of between-format compositional effect D's own alternative-
explanations paragraph already names.

Duration survived comfortably: per-channel median ρ=0.215 sits close to D's own reported
partial ρ=0.161, both well below the raw 0.322/0.313, and both clearly non-zero. Two
different control methods, two qualitatively similar answers — this is the audit's
solid negative-control case.

**Figure**: `figures/xc_d1_brightness_collapse_crosscheck.png` (per-channel ρ histogram
against the raw pooled value).

### 3-4. Family B finding 1 (young-video decrements, WeLoveTechDE)

Decrements were re-derived directly from raw `video_stats` (sorted per video, first
difference), not from `decrements_views.csv`. Two independent tests:

* **Density-artefact test**: rather than counting raw decrement events by age bucket
  (which trivially favours <72h because hot-tier 5-min polling produces vastly more
  sample-pairs there), I computed the decrement **rate per available consecutive
  sample-pair**. If the <72h excess were purely a polling-density artefact, this rate
  would be flat across age buckets. It is not: the 24-72h buckets show a decrement on
  roughly 1 in every 1 sample-pair (rate ≈1.2-1.3), vs. 1 in 25-250 sample-pairs for
  anything older than 72h — a 30-300× real excess that density normalisation does not
  remove. (Mildly interesting secondary finding: the very first day, 0-24h, has a
  *lower* per-pair rate (0.35) than 24-72h — the correction phenomenon peaks a day or two
  in, not at the moment of publish. Worth a note for B's own next pass, not a break.)
* **WeLoveTechDE size-normalisation**: its 1.7% share of all `video_stats` samples and
  6.6% share of summed tracked views are both far below its 75.5% share of strict-filter
  (>20% relative, <72h) decrement magnitude in my independent re-derivation (B's own
  number on the full, unfiltered decrement set was 43%; different denominator, same
  conclusion) — genuinely disproportionate by either size baseline.

**Figure**: `figures/xc_b1_decrement_rate_by_age.png`.

### 5. Family B finding 5 (`channel_stats_purged` coincidence)

This is the finding the brief specifically flagged as "most likely to be a coincidence
dressed as a smoking gun," and the adversarial read earns its keep here. Three checks:

1. Redid the exact match search myself: `Smarthomeyourself`'s first purged reading
   (136,000) matches not one but **two** other channels' first-ever live reading —
   `haus_automation` **and** `simon42**, both exactly 136,000. B's write-up reports only
   the simon42 half of this. A value that lands on two independent channels'
   first-ever readings is evidence the value itself is a common landing point (a round
   3-sig-fig number many small-to-mid channels pass through), not a fingerprint unique
   to one channel.
2. Base-rate permutation check: among the 47 channels' own real, mutually independent
   first-live subscriber readings, there is already 1 exact-match pair by pure chance
   (0.0925% of all 1,081 possible pairs) — giving an expected 0.213 matches across the
   5×46 purged-vs-other-channel comparisons actually made. 2 observed against 0.213
   expected is a real excess (roughly consistent with the underlying rounding-driven
   collision mechanism, not obviously *more* than that mechanism predicts), not the
   overwhelming improbability a reader might assume from "exactly one match, out of
   nowhere."
3. Widened the search past "first reading only" to *any* purged value vs *any* other
   channel's *entire* live history: this turns up **9 coincidental matches covering 7 of
   the 12 distinct purged values** — the great majority of what was ever purged has some
   coincidental echo somewhere else in the corpus once the comparison set is realistically
   sized.

**Verdict: WEAKENED, not BROKEN.** The purged data is still clearly bad (constant/
implausible values against each channel's own later live range — that part of B's finding
does not depend on the coincidence argument at all and is untouched by this attack). What
breaks is the *evidentiary weight of the specific 136,000 match* as a "smoking gun" for
cross-attribution — it is one hit among many similar-magnitude coincidences the corpus
produces on its own. Recommend: demote from "one exact cross-channel match" (implying
uniqueness) to "a coincidental-looking match that the corpus's own base collision rate
does not rule out as chance," and keep the cold-start-bug hypothesis on the strength of
the implausibility/disjointness evidence alone, not the numeric coincidence.

### 6. Family E finding 1 (single bought-view survivor)

E's own pipeline is a two-stage screen: an initial extreme joint z-score gate
(velocity_z≥5 AND ratio_delta_z≤-5, which alone flags 83,770 "hits"), *then* the
absolute refinements (age>3d, ratio≤70% of prior, jump≥200 views, likes=0 exclusion).
I skipped the z-score stage entirely and applied only the absolute refinements to the
full, unfiltered interval set (442k+ eligible pairs, after excluding zero-views-bug
samples and the likes=0 transient glitch pattern E itself credits catching). At cutoffs
matching E's own reported values, **19-28 distinct videos survive, not 1**. A 3×4×3
sensitivity grid across nearby cutoffs (age 1/3/5d, ratio 0.5/0.6/0.7/0.8, jump
100/200/500) ranges 6-105 distinct videos, never collapsing to a single digit near 1.

**This does not mean E's specific pipeline is wrong** — the z-score pre-filter is a
real, principled part of the design (it is what makes the screen a test of *extremity*,
not just *size*), and skipping it is a legitimately different, less conservative test,
not a bug fix. But "exactly one video survives, in the entire 110-day corpus" is a much
stronger-sounding claim than "exactly one video survives this specific four-stage
pipeline," and readers should be told which one is true. **Verdict: WEAKENED** — the
headline number is real for the pipeline that produced it, not for "bought views" as a
general screen.

A related check — whether the one survivor's pattern (big view jump + falling like
ratio) is a routine Shorts-shelf signature — came back **inconclusive**, logged in
`dead_ends.md`: both Shorts and long-form big-jump intervals show a ratio drop below
E's own 0.7 threshold in roughly 0.1-0.3% of cases, single-to-low-double-digit raw
counts on both sides, too small to compare reliably.

### 7. Family A finding 2 (subscriber rounding)

A's own headline pools all distinct subscriber values across all 47 channels before
computing frac_mult_10/100/1000. I recomputed the same fraction **within each channel's
own trajectory separately** (≥5 distinct values per channel per magnitude bin, 37
qualifying channel-bin cells across 36 channels). The step function replicates cleanly at
the individual-channel level — median frac_mult = 1.00 at all three magnitude thresholds,
not just in the pooled cross-channel view. **SURVIVES cleanly**: this rules out the
specific pooling-artefact mechanism the brief asked about (a few high-value-churn
channels dominating the pooled fraction) — the rounding rule really does apply
per-channel, per-trajectory, not just in aggregate.

### 8. Family G finding 4 (warm-tier mistiering / 3.74× overshoot)

Read `apps/worker/src/scheduler.ts` and `main.ts` directly (not G's script) to get the
scheduler's real constants: `STATS_PRIORITY_BATCH=600` rows selected per tick, tick every
30s (`TICK_MS=30_000`) — a theoretical ceiling of 72,000 `video_stats` rows/hour. Actual
achieved throughput, computed directly from `dk.row_count("video_stats")` divided by the
110-day window, is 1,432 rows/hour — **2.0% of the ceiling**. Even the steady-state
demand if every video in the *current* tier population (hot=38, warm=7,627, cool=1,086,
cold=13,659) were serviced exactly at its own target interval is only 8,833 rows/hour,
12.3% of the ceiling. **SURVIVES, and the attack backfires into a stronger case for G's
own explanation**: there was never anything close to enough demand to saturate the
600-row/tick batch limit, so "the target denominator is unfair because of scheduler
capacity contention" does not hold up quantitatively — whatever is causing warm-tier
videos to sit stale for 3.7× their target interval, it isn't a lack of raw throughput
capacity. (Caveat: this uses the *current* snapshot's tier population as a proxy for the
whole window's demand, since historical tier populations are not directly observable;
a transient historical spike during onboarding waves cannot be fully excluded, but the
headroom margin — 50×, not 1.5× — makes that an unlikely full explanation.)

### 9. Family C finding 2 (exponential decay dominance, 9.2-day half-life)

Refit the same exponential-vs-power-law comparison on a random n=2,500 sample (1,161
cleared an ≥8-point post-peak-tail gate) using **continuous-time, ungridded, unsmoothed**
log-linear regression directly on the raw irregular sample timestamps, instead of C's
(inferred, not confirmed by reading their script) daily-aggregated grid. This is a large,
genuine swing: **exponential-preferred share drops to 39.5%**, essentially reversing the
~80/20 split to something closer to 40/60. Median half-life among non-censored fits
moves to 11.09 days (same direction as C's 9.22, moderately higher, consistent with C's
own "upper-bound-leaning" caveat). Also confirmed a strong window-length↔half-life
correlation (ρ=0.70) among computable fits, reinforcing C's own censoring caveat rather
than contradicting it.

**Verdict: WEAKENED, with an important caveat about my own method.** My refit applies no
smoothing at all, so it is directly exposed to the high-frequency noise of 5-minute
hot-tier sampling in a way C's (presumably Savitzky-Golay-smoothed) pipeline is not — I
cannot claim 39.5% is "more correct" than 79.80%; the honest reading is that **this
particular model comparison is highly sensitive to the grid/smoothing choice**, which is
precisely what the brief asked to check. The ~80% headline should be read as "the
exponential model wins under this specific smoothing and gridding choice," not as a
grid-independent fact about video decay dynamics in this corpus.

**Figure**: `figures/xc_c2_halflife_vs_window.png`.

### 10. Family F2 finding 1 (faces trending up over time)

The brief specifically flagged the `pixeledi` resolution-change finding
(`channels/pixeledi/README.md`) as a plausible confound mechanism, since
`thumbnail_features.data` carries `width`/`height` directly. Tested directly:

* Resolution genuinely drifts over the tracking window: ρ(width, time)=0.191 — real,
  not imagined.
* The detector does find systematically different face counts by resolution:
  ρ(faces, width)=**-0.125** — but the sign is *wrong* for a confound story: if
  resolution rose over time (it does) and higher resolution meant *fewer* detected faces,
  that would work *against* an upward faces-over-time trend, not produce one.
* Directly holding resolution fixed at the single dominant width (1,280px, 58% of the
  corpus) and re-testing: ρ(faces, time)=0.176, essentially unchanged from the pooled
  0.181.

**SURVIVES cleanly.** The specific resolution-change mechanism the brief pointed at does
not explain this trend — if anything it should have suppressed it.

**Figure**: `figures/xc_f2_faces_resolution_confound.png`.

### 11. Zero-views bug (own finding, attacked freely)

Cross-tabbed the 94-video permanently-stuck-zero set against three checkable, simpler
alternatives, using only `videos` (not re-reading the zero-views-bug README or script):

* `was_livestream`: **42.6%** of the bug set vs **7.6%** corpus-wide — a real, 5.6×
  elevation the original write-up did not test. Ended livestreams (especially
  members-only or ticketed ones) are a concrete, plausible mechanism for a
  degraded/missing `viewCount` field independent of "members-only VOD," and deserve their
  own line in the hypothesis list.
* `is_short`: 7.4% vs 34.1% corpus-wide — *under*-represented, ruling out a
  Shorts-pipeline-placeholder explanation.
* Single-channel concentration: `spielundzeug` alone is 48.9% of the set — strong enough
  that a channel-specific cause (a particular upload pattern, a particular content
  category this one channel runs) cannot be ruled out as a contributing factor alongside
  the platform-level restricted-access mechanism.

**Verdict: WEAKENED**, in the sense that "members-only" was one hypothesis offered among
several and this pass surfaces a comparably strong, previously-untested alternative
(livestream-adjacence) plus a channel-concentration signal — not in the sense that the
underlying code defect or the "restricted-access video" *class* of explanation is wrong.
Recommend narrowing the hypothesis to "restricted-access video, plausibly including but
not limited to members-only — livestream status and single-channel concentration are both
independently elevated and neither has been ruled in or out."

**Figure**: `figures/xc_zerobug_alt_explanations.png`.

### 12. Self-chosen weak claim #1 — Family D finding 5 (IFA-week DiD bump)

Chosen because D's own write-up already flags the one open thread: "the specific 'IFA
Berlin' attribution for the shock is plausible... but not checked against an external
event calendar — flagged explicitly." That is exactly the kind of hedge a placebo test
can turn into a number. Reimplemented the DiD design (own choice: a channel's local
trailing 4-week upload rate as its baseline, since the exact baseline D used was not
read) and ran it on the real IFA week plus two placebo week-pairs with no known industry
event. The real-week estimate (+10,146 views/day/channel, 21 surge channels) lands close
enough to D's own +11,275 (15 surge channels, different exact method) to trust the
re-implementation. **Placebo 1 (mid-July) comes back at +7,833 — 77% of the real
effect's size, with a comparable channel count (n=5, below the ≥3 gate is not an issue
here but is thin).** Placebo 2 (late June) comes back near zero/negative (-853). One out
of two placebo windows reproduces a comparable-sized "bump" from nothing more than
"some channels uploaded more that week." **Verdict: WEAKENED** — this does not undermine
the DiD *mechanism* (channels that visibly ramp up coverage do get more views, almost by
construction, in both the real and placebo data) but it meaningfully undercuts the
specific *IFA-Berlin-as-cause* narrative: a similarly-sized "event effect" appears at
least once with no event behind it.

### 13. Self-chosen weak claim #2 — Family G finding 8 (kiosk "Jürgen" cluster)

Chosen because the claim ("staff hardware-testing, not visitors") draws a behavioural
story from what turns out, on loading `kiosk_players` directly, to be **the entire table
— 6 rows, ever**. Three of those six are the cluster in question. There is no way to
compute a within-corpus base rate for "how often do two same-named signups occur N
seconds apart" from n=6; both flagged rows have garbled `code` values (one is a literal
pasted URL, the other keyboard-mash-looking text) equally consistent with a mis-scanning
staff member or a mis-scanning visitor. **SURVIVES as a description** (nothing here
contradicts the staff-testing story) but the honest confidence level is **low, not
medium** — not because staff-testing is implausible, but because n=6 total observations
cannot statistically distinguish it from ordinary visitor confusion at all.

## What this pass recommends to the synthesis

* No finding needs to move to `DEAD_ENDS.md` outright — every attacked claim's
  *qualitative* direction survived.
* Six sub-claims should carry a **confidence downgrade** on the precision/uniqueness of
  their headline number, per the detail sections above: D1 (brightness collapse
  magnitude), B5 (uniqueness of the 136,000 match), E1 (uniqueness of "exactly one"
  survivor), C2 (exactness of the 80/20 split and 9.2-day figure), the zero-views bug
  (breadth of "members-only" as the leading hypothesis), and D5 (specificity of the IFA
  attribution vs. a generic upload-surge effect).
* G8's confidence label should read low, not medium, for the n=6 reason stated above.
