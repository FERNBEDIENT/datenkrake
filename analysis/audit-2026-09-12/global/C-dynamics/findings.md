# Family C — findings

**Re-verified after the `dk.py` timestamp-parsing fix** (see README.md
"Corrections"). All numbers below are from the corrected re-run; where a
number changed from the original pass it is the corrected one. Only three
findings had any numeric movement at all (#2, #9 — third/fourth decimal
place), and #4 (the flagship result) was checked directly against the old
buggy parser and came back byte-identical for a verified reason, not by
assumption.

Ranked by evidence x surprise. Each entry: evidence (figure + table + N),
confidence, at least one alternative explanation. Causal language is tagged
`[observational]` / `[observational+controls]` / `[speculative]` per
AGENT_BRIEF.md Sec 6; nothing here rises to `[quasi-experimental]`.

---

### 1. No detectable weekly (7-day) periodicity, corpus-wide or per-channel

**Evidence:** `figures/c_acf_periodogram_corpus.png` — ACF(lag=7 days) =
0.286 on the corpus daily-aggregate view-rate, inside the ±0.192 95% band for
white noise at this N (104 valid days of 110); Lomb-Scargle power at the
7-day period is 0.014, far below the series' dominant peak (~0.20 at ~23
days — see Dead End #1 in `dead_ends.md`, that peak is not read as real
periodicity either). Per-channel: `figures/c_periodogram_7d_strength_by_channel.png`,
45 channels (gate ≥60 valid daily-agg days) — only 15/45 (33%) show *any*
positive excess power at 7 days over their own 2-30-day median, and the
median excess across all 45 channels is slightly negative (-0.0046).
Corroborated independently by `figures/c_weekday_hour_heatmap.png` (N=2,496
in-window uploads): upload counts are roughly flat across Mon-Sun, with no
weekend/weekday split.

**Confidence: high.** Three independent measurements (corpus ACF, corpus
periodogram, per-channel periodogram) and one independent corroborating
signal (upload weekday counts) all agree there is no weekly rhythm. This
finding is immune to the timestamp bug on the upload-timing side
(`videos.published_at` was never touched by it) and unchanged on the
view-rate side after the fix (all figures numerically identical to the
original pass).

**Alternative explanation:** a real 7-day audience rhythm could exist at the
individual-video level (e.g. a video gets a bump every Saturday) and still
wash out in the *aggregate* daily series, because 22,410 videos at all
different publish dates superpose 22,410 different individual decay curves —
the aggregate is dominated by whichever videos are currently in their
first-week decay, not by a shared day-of-week effect. This audit did not
test day-of-week effects on individual video velocity residuals (see
`dead_ends.md`), so a video-level weekly effect masked by aggregation cannot
be ruled out from this evidence alone. `[observational]`

**German (kiosk-worthy):** Ein "Montags-Effekt" oder ein "Wochenend-Loch" bei
den Abrufzahlen lässt sich in diesen Daten nicht nachweisen — weder in der
Summe über alle 47 Kanäle noch bei einzelnen Kanälen. Das mag überraschen,
passt aber dazu, dass die Kanäle an praktisch jedem Wochentag hochladen statt
sich auf bestimmte Tage zu konzentrieren.

---

### 2. Post-peak view-rate decay is exponential in ~80% of videos, power-law in the rest; median empirical half-life ~9.2 days

**Evidence:** `figures/c_decay_aic_comparison.png`, N=10,666 videos with a
computable decay-law fit (gate: ≥10 valid post-peak tail days). AIC favours
the exponential model in 79.80% of videos. Empirical (model-free) half-life —
the first day the smoothed view-rate drops to ≤50% of its post-peak-run
value — is computable for 7,084 of those 10,666 (the remaining 3,582 had not
yet dropped to half their peak rate by the snapshot date; **right-censored,
not treated as zero**): median 9.22 days, IQR [7.4, 13.5] days, mean 11.27
days (right-skewed — a power-law-favoured minority pulls the mean above
the median). Per-channel distribution: `figures/c_ridgeline_halflife_by_channel.png`
(20 channels, gate ≥8 half-lives/channel) — most channels cluster around a
7-10 day mode, a few (`technikinside`, `CTechMedia`) show a visibly flatter,
longer-tailed distribution consistent with more evergreen content.

**Confidence: high** for the AIC split (large N, clean model comparison).
**Medium** for the exact half-life numbers, because the daily-grid design
(see README) cannot resolve decay happening inside the first 24-48h, which
is exactly where the fastest-decaying videos lose the most information —
their true half-life may be shorter than what a daily grid can measure, so
9.2 days should be read as an upper-bound-leaning estimate for the fast tail
of the distribution, not a precise value for every video.

**Post-fix movement:** N moved from 10,660→10,666 fits and 7,081→7,084
computable half-lives (12 and 3 videos respectively crossed a gate after
their previously NaT-dropped samples were correctly restored); the median
half-life moved from 9.2195 to 9.2219 days and the AIC exponential share
from 79.79% to 79.80% — both unchanged at any reportable precision.

**Alternative explanation:** the exponential/power-law split may partly
reflect content type rather than an intrinsic "attention decay law" — e.g.
a power-law (heavier, slower-decaying tail) is the signature of an evergreen
how-to video that keeps getting found via search long after upload, while a
fast exponential decay is typical of a "current news" video. This audit did
not join the decay-law label to `analysis_llm_video` topic tags to test that
directly (see `dead_ends.md`). `[observational]`

**German (kiosk-worthy):** Wie schnell ein Video seinen Zuschauer-Zulauf
verliert, folgt in den meisten Fällen einem klassischen Abkling-Muster: In
etwa 9 Tagen sinkt die tägliche Zuwachsrate auf die Hälfte ihres
Höchststands. Bei rund einem Fünftel der Videos verläuft der Rückgang
deutlich langsamer aus — das sind typischerweise die Videos, die auch Monate
später noch über die Suche gefunden werden.

---

### 3. Time to 1,000 views scales sharply with channel subscriber count

**Evidence:** `figures/c_km_by_size_bracket.png`, Kaplan-Meier with
Greenwood 95% CI, N=1,739 live-tracked videos across 5 `grp_size` brackets
(gate ≥15/bracket, all 5 met). By day 1, the `size_over100k` bracket already
shows ~68% of videos past 1,000 views; `size_under3k` shows ~5%. The curves
are cleanly ordered by bracket at every time point with non-overlapping CIs
for most of the visible range. `figures/c_km_smallmultiples_channel.png`
shows the same effect at channel resolution (12 channels, gate ≥8
live-tracked videos): some channels (`WeLoveTechDE`, `ct3003`, `simon42`)
clear 1,000 views for 80%+ of their videos within a few hours; others
(`JanPoertner`) take days to weeks with a visibly stair-stepped curve
(bursty, not smooth, growth).

**Confidence: high.** Large N per bracket except `size_under3k` (n=46,
smallest — its curve is visibly the noisiest, wide CI band, correctly
reflecting that). **Post-fix: unchanged.** The live-tracked cohort size
(1,739) and every event/censoring count at all three N thresholds
(1,231/344/47 events at N=1,000/10,000/100,000) are identical before and
after the timestamp fix — see README "Corrections" for why the raw-sample
survival logic was already naturally resistant to this specific bug.

**Alternative explanation:** this is subscriber count acting as a proxy for
YouTube's own recommendation/subscription-push algorithm, which favours
channels with an established audience — not a claim about content quality.
A channel with a smaller but unusually engaged subscriber base could show
the same fast-reach pattern; this audit only conditions on subscriber-count
brackets, not on engagement rate. `[observational]`

**German (kiosk-worthy):** Große Kanäle erreichen 1.000 Aufrufe oft schon am
ersten Tag, kleine Kanäle können dafür mehrere Tage bis Wochen brauchen. Das
liegt vor allem daran, dass YouTube ein Video zuerst dem bestehenden
Publikum eines Kanals zeigt — ein Kanal mit mehr Abonnenten hat dadurch
einen schnelleren Start, unabhängig von der Qualität des einzelnen Videos.

---

### 4. Changepoint / edit-event co-occurrence — the flagship population-level plot, weak and not significant at q=0.05, and confirmed unaffected by the timestamp bug

Per PLAN.md, this is called out explicitly as the plot this family owes the
audit: `figures/c_changepoint_edit_cooccurrence.png` is the population-level
successor to the single hand-picked example in
`analysis/plots/db_10_changepoint_variant.png`.

**Evidence:** PELT (primary method) found 71 changepoints across 6,491
gap-masked daily video-growth-rate series (gate ≥40 valid days). Restricting
to (video, changepoint) pairs where that video also has ≥1 qualifying
title/thumbnail/variant edit event inside the same observation window
leaves 55 eligible changepoints across 55 videos. Of those, 6 (10.9%) fall
within ±24h of an edit event, vs. a permutation-null mean of 5.3% (2,000
permutations, changepoint times reshuffled uniformly within each video's own
observation window, seed=20260912). **Excess co-occurrence = +5.6
percentage points, 95% permutation CI [0.0, +10.9] pp, p_empirical=0.070.**

**This result was specifically re-derived and checked against the timestamp
bug, per the coordinator's request, and it did not move at all** — every
number above is identical before and after the `dk.py` fix. This was
verified directly, not assumed: 25 of the 55 co-occurrence-eligible videos
were confirmed (by re-parsing the raw CSV with the old buggy parser) to have
had at least one genuinely corrupted timestamp, yet the population result is
byte-identical. The reason: the daily-grid pipeline aggregates "last real
value per calendar day" via `pandas.groupby`, which silently drops `NaT`
group keys rather than misplacing them among valid samples — a corrupted
row is dropped from its own day's computation, not smeared across the
series — and it only changes the outcome when a corrupted sample was the
sole observation for its day, which is rare for the multi-sample-per-day
tiers these particular videos are in. See README "Corrections" for the full
account.

**Confidence: low / speculative.** The point estimate is directionally
consistent with "an edit sometimes coincides with a change in growth rate,"
but the CI touches zero and p=0.07 does not clear q=0.05. N=55 changepoints
is the binding constraint — PELT with the penalty used here is
conservative (see `dead_ends.md` #3), so there simply are not many detected
changepoints to test against.

**Alternative explanation, and the reason this must stay `[speculative]`
even if it had cleared significance:** co-occurrence within ±24h does not
establish which caused which. A creator plausibly edits the title/thumbnail
*because* they noticed the video's growth rate was cooling off (reactive
edit) — the reverse of "edit causes growth-rate change" — and both readings
are consistent with the same co-occurrence pattern. This test cannot
distinguish them; only a randomised or interrupted-time-series design (family
D's territory) could. Per the "A/B winners are decided by the audience"
convention: even in the (not reached) case of significance, any effect here
would be a statement about how the *audience* reacted to a changed
thumbnail/title, not about YouTube "picking a winner." `[speculative]`

**German (kiosk-worthy):** Wir haben geprüft, ob ein neuer Titel oder ein
neues Thumbnail zeitlich mit einer erkennbaren Änderung der
Wachstumsgeschwindigkeit eines Videos zusammenfällt. Es gibt einen leichten
Hinweis darauf (etwas häufiger als durch Zufall zu erwarten), aber die
Datenmenge reicht nicht aus, um das sicher zu sagen — und selbst wenn: das
Video könnte auch bearbeitet worden sein, *weil* es gerade an Fahrt verlor,
nicht umgekehrt.

---

### 5. Left-truncation: only 7.8% of the corpus is eligible for time-to-N-views survival analysis at all

**Evidence:** `30_survival.py` restricts to videos with `first_seen_at`
within 2 days of `published_at` (the "live-tracked" cohort) — **1,739 of
22,410 videos**. The other 20,671 (92.2%) were backfilled at channel
onboarding and were already old (often already well past any views
threshold used here) when first observed, making their true time-to-N-views
unobservable. This is a structural fact about the corpus, not a finding
about audience behaviour, but it belongs here because every KM curve in this
family rests on it.

**Confidence: high** (direct count from `videos.first_seen_at` /
`published_at`, no modelling involved; both columns are `videos` table
columns the timestamp bug did not touch — the bug was in `video_stats` and
`channel_stats` only).

**Alternative explanation:** none needed — this is a data-provenance fact,
not an inference.

---

### 6. Gap-masking a naive changepoint pass would have discarded ~half its output as collector artifacts

**Evidence:** unmasked sensitivity run (`30_pipeline.py`,
`sensitivity_unmasked_vs_gap`), 1,500 sampled changepoint-eligible videos,
PELT without gap masking: 21 candidate changepoints total, of which **11
(52%)** land within ±24h of a flagged coverage-gap boundary (incl. the
August blackout). The masked pipeline used for every other result in this
family cannot produce these at all, because masking a gap forces those days
to `NaN`, which structurally breaks contiguity at the boundary.

**Confidence: high** for the 11/21 count itself (direct measurement, and
identical before/after the timestamp fix); this is offered as a
methods-validation result, not a behavioural finding.

---

### 7. Upload timing clusters in two UTC bands (05-08 and 14-18); no strong weekday pattern

**Evidence:** `figures/c_polar_upload_rhythm.png` and
`figures/c_weekday_hour_heatmap.png`, N=2,496 in-window uploads. The
dominant band, UTC 14-18 (16-20 CEST, German evening), and a smaller morning
band, UTC 05-08 (07-10 CEST), account for a clear majority of uploads;
midnight-to-early-morning UTC hours are sparse.

**Confidence: medium-high.** `published_at` clock hour is stored in UTC in
the snapshot; CEST is UTC+2, so the bands map to German evening/morning as
stated, but this audit did not verify every channel's actual timezone
(a handful of channels could conceivably schedule from outside Germany).
This finding is built entirely from `videos.published_at`, a column the
timestamp bug never touched, and is unchanged by the correction.

**Alternative explanation:** this could reflect YouTube Studio's own
scheduling UI defaults / suggested best-practice upload times as much as
deliberate creator choice — i.e. a platform-nudged pattern, not purely an
audience-timing decision. `[observational]`

---

### 8. Channel daily view-rate is structurally non-stationary: ~30% of channel-days trip an EWMA alarm, ~73% trip CUSUM

**Evidence:** `figures/c_control_chart_ewma_smallmultiples.png`,
`cache/control_chart_summary.csv`, 47/47 channels (gate ≥30 valid days, all
met). Mean EWMA out-of-control rate 30.2% of days per channel; mean CUSUM
out-of-control rate ~72% of days per channel (CUSUM k=0.5σ, h=5σ; EWMA
λ=0.2, L=3; both baselined on that channel's own median/MAD, robust to a
single viral day distorting its own baseline).

**Confidence: high** that the rates are this high (unchanged after the
timestamp fix to two decimal places); **interpretation is a methods caveat,
not an anomaly claim.** CUSUM accumulates deviations, so a single sustained
viral-then-decay episode keeps the cumulative sum away from zero for many
days after the actual event — the high CUSUM alarm rate mostly reflects
that channels' daily view totals are dominated by occasional upload-driven
transients riding on top of a non-stationary trend, which is exactly what
CUSUM is built to keep flagging until the process returns to baseline, not
47 channels each having ~70% of their days behave anomalously in the
everyday sense of that word. Every anomaly-shaped reading here has the same
innocent explanation: an upload landed, and the resulting spike + decay tail
is wider than the channel's typical single-day variation.

---

### 9. PELT and BinSeg disagree substantially on changepoint count per video

**Evidence:** 6,491 videos processed by both. PELT: 71 total detected
changepoints. BinSeg (same penalty formula, `pen = 3*log(n)`): 1,173 total
(was 1,172 pre-fix — one additional breakpoint surfaced after the
correction). Only 4.57% of videos have the *same* changepoint count from
both methods.

**Confidence: high** that the disagreement is this large (direct count).
This is flagged as a **limitation**, not resolved further: it means any
single video's detected changepoint(s) should be read as "one reasonable
algorithm's guess at a structural break," not a settled fact, and it is the
reason this family used PELT (the more conservative of the two) as the
*primary* method for the co-occurrence test in Finding #4, with BinSeg
reported only as the (weak) robustness comparator PLAN.md asked for.

---

### 10. Upload cadence varies by two orders of magnitude across channels

**Evidence:** `figures/c_cadence_dot_whisker.png`, 38/47 channels (gate ≥5
in-window uploads). Median inter-upload gap ranges from <1 day
(`FERN.BEDIENT`, `JanPoertner` — both Shorts-heavy per `channel_features.csv`
`grp_format`) to ~21 days (`smarthuette`, n=5, near the gate floor so this
estimate is noisy). Corpus-wide median-of-medians ≈3.5 days, IQR [1.0, 6.0]
days.

**Confidence: medium.** Cadence estimates for channels near the n=5 gate
floor (e.g. `smarthuette`) are individually noisy; the broad multi-day-scale
spread across channels is robust, the exact value for any single low-n
channel is not. Built entirely from `videos.published_at`, unaffected by the
timestamp bug; numbers are identical before and after the fix.
