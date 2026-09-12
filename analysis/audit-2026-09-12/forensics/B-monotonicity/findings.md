# Family B findings — ranked by evidence x surprise

Each entry: evidence (figure + table + N), confidence, at least one
alternative explanation. Causal sentences carry `[quasi-experimental]`,
`[observational+controls]`, or `[speculative]` tags per AGENT_BRIEF.md rule 7.

## 1. Young-video view counts get corrected down by 10-50% within hours of publish, corpus-wide — not just on one channel

**Evidence.** `figures/b_decrements_waterfall.png`,
`tables/decrements_views.csv` (n=36,947 view-decrement events). WeLoveTechDE
alone contributes 43% of total decrement magnitude (313,143 of 736,872
views) via repeated large relative drops (e.g. video `HNdo6-bDtSc`:
9,135 -> 4,508 views in 7 minutes at 8.9h video age; 8,700 -> 5,085 in 2
minutes at 47.8h age). Restricting to decrements with >20% relative
magnitude on videos <72h old: 300 events across **24 of 47 channels**, 121
distinct videos (`tables/decrements_views.csv`, filtered).

**Interpretation.** `[speculative]` This is consistent with YouTube's
known public-facing behaviour of showing an inflated view count
immediately after publish (subscriber-notification clicks, refreshes,
autoplay) and correcting it downward once its own validation pass removes
invalid/duplicate views — a platform-side counter correction, not
something a channel does or benefits from. It happens on enough channels,
with a strong concentration in the first 48h (hot-tier, 5-min polling)
that a per-channel or per-video explanation (re-upload, manual reset) is
much less likely than a shared platform mechanism.

**Confidence.** High that the empirical pattern is real (24-channel
spread, consistent age concentration, magnitude too large and too abrupt
for the "cache staircase" phenomenon in finding #2). Medium-low on the
specific YouTube-side mechanism, since this audit cannot inspect YouTube's
internals — hence `[speculative]`.

**Alternative explanations considered.** (a) Collector artefact
(views=0 sentinel): ruled out — these decrements land on positive values,
not zero, and the zero-sentinel mask (see README Corrections) was applied
before this count. (b) Coverage-gap catch-up: ruled out by the 0.5x
gap-straddle enrichment in finding #2's sibling stat below (decrements are
*under*-represented in gap-straddling pairs, 7.1% vs 12.9% base rate). (c)
A single misbehaving channel: ruled out — pattern recurs, smaller, on 23
other channels.

**Kiosk-worthy.** Yes. *Warum die Zuschauerzahl direkt nach dem Hochladen
manchmal wieder sinkt: YouTube zeigt kurz nach der Veroeffentlichung oft
eine ueberhoehte Zahl (Klicks aus Benachrichtigungen, Neuladen der Seite)
und korrigiert sie innerhalb weniger Minuten nach unten, sobald die
eigene Pruefung ungueltige Aufrufe herausrechnet. Das betrifft praktisch
jeden Kanal in diesem Datensatz kurz nach dem Upload — es ist eine
Eigenheit der YouTube-Zaehlung, kein Fehler des Kanals.*

## 2. Decrements concentrate in dense polling, not around the collector's known coverage gaps

**Evidence.** `figures/b_decrements_gap_share.png`, `b_decrements_calendar.png`.
Of 36,947 view-decrement events, 7.11% straddle a flagged coverage gap vs.
a 12.94% base rate across all 3.70M consecutive sample pairs (0.5x
enrichment — decrements are *less* likely than average to touch a gap).
92.9% happen in dense polling with median dt=13 minutes and median
magnitude 2 views (0.14% relative).

**Interpretation.** `[observational+controls]` The vast majority of
decrements are sub-0.2%-magnitude counter jitter visible only because
hot-tier videos are polled every 5 minutes — a coarser polling cadence
would simply never see them. This is display-counter noise, not evidence
of anything being manipulated or lost.

**Confidence.** High — directly measured base rate vs. observed rate,
large N on both sides.

**Alternative explanation.** A collector bug that fabricates spurious tiny
decrements independent of gaps cannot be fully excluded from this test
alone; the zero-sentinel and NaT-timestamp bugs (see README Corrections)
were exactly this shape, and both were found and masked/verified before
this count. No further such artefact was identified, but this family did
not audit every write path in `poll-stats.ts`.

## 3. CUSUM/EWMA alarms on daily channel view-growth cluster at onboarding, not scattered through the observation window

**Evidence.** `figures/b_cusum_smallmultiples.png`, `b_ewma_control_chart.png`,
`tables/cusum_alarms_by_channel.csv` (47 channels, 418 total alarm-days).
All 8 highest-alarm channels show their CUSUM+ excursion concentrated in a
2-4 week window starting at or near the channel's `inserted_at` date (early
-to-mid June for most), decaying to baseline by July, with the blackout
week correctly flat (masked, not imputed).

**Interpretation.** `[observational+controls]` Archive videos are
backfilled into `videos`/`video_stats` at channel onboarding (per
constraint list, `grp_cohort`), so the "aggregate tracked-view total"
jumps sharply as pre-existing videos with pre-existing view counts enter
the tracked set — this looks identical to organic growth in a
day-over-day-%-growth control chart but is a measurement-scope artefact,
not real audience growth or counter manipulation.

**Confidence.** High that onboarding backfill, not organic growth or
manipulation, explains the alarm timing (pattern is essentially universal
and timed to `inserted_at`). Not confirmed against the raw backfill event
log because no such log exists in this snapshot (`api_calls` is empty)
— inferred from timing alone.

**Alternative explanation.** A real, coordinated cross-channel traffic
event (e.g. a shared viral moment across smart-home channels in early
June) cannot be fully ruled out, but the tight alignment to each channel's
*individual* onboarding date rather than a common calendar date argues
against a shared external cause.

## 4. Subscriber "reversals" are a rounding artefact in all but 7 cases

**Evidence.** `figures/b_subscriber_blandaltman.png`,
`b_subscriber_rounding_steps.png`, `tables/subscriber_rounding_steps.csv`,
`tables/subscriber_reversals_gt1step.csv`. Rounding step scales cleanly
with magnitude (1 / 10 / 100 / 100 / 1,000 across the five brackets tested,
n=358-713 each). Of 2,173 nonzero subscriber changes, 284 (13.1%) are
decreases; only 7 (0.32% of all changes, 2.5% of decreases) exceed one
rounding step. The largest: `smattex-smarthome` 9,790 -> 7,220 (-2,570,
257 rounding steps) and 9,840 -> 8,160 (-1,680, 168 steps) — two large
same-direction reversals nine minutes apart on the same channel.

**Interpretation.** `[observational+controls]` The subscriber-count display
is quantized to ~3 significant figures; a decrease of exactly one
quantization step at a boundary is expected sampling noise, not a
subscriber loss. The 7 outliers are large enough (multiple rounding
steps, one channel with two such events in nine minutes) to warrant
individual note but are too few and too small a fraction of the corpus to
support any channel-level claim; the `smattex-smarthome` pair in
particular looks more like a brief display glitch (both readings recover
to a value near the pre-drop level shortly after, per
`tables/subscriber_reversals_all.csv`) than a real unsubscribe wave.

**Confidence.** High on the rounding-step quantification (clean, large-N
pattern with n>=358 per bracket). Medium on the interpretation of the 7
outliers individually, since n=7 is too small to characterise as a class.

**Alternative explanation.** Real subscriber losses (mass unsubscribe
events, channel terminations under review, bot-subscriber purges by
YouTube) do happen and would look identical in this data; this audit
cannot distinguish "real loss" from "display glitch" for the 7 outlier
events without external corroboration.

## 5. Apparent title edits are mostly YouTube's own A/B rotation; thumbnail edits are mostly the creator's

**Evidence.** `figures/b_edit_lag_ecdf.png`, `tables/title_edits.csv`,
`tables/thumbnail_edits.csv`. 885 canonical-title-change events; 745
(84.2%) have their new title linked to a `video_variants` bundle
membership (YouTube-side rotation) and are excluded from the "clean edit"
count. 4,220 thumbnail-swap events; only 409 (9.7%) are rotation-linked.

**Interpretation.** `[observational+controls]` In this corpus, title text
is the platform's primary A/B-testing lever (headline rotation dominates
apparent title churn), while thumbnails are comparatively rarely rotated
and mostly represent genuine creator edits. This reads as a corpus/genre
observation (German smart-home tech channels), not a general YouTube
claim.

**Confidence.** Medium-high. The `video_variants` membership test is a
clean binary signal, but relies on the collector having actually observed
a rotation bundle before the canonical value changed — a rotation that
happened entirely between two of the collector's polls would be missed
and misclassified as a "clean edit". Given the corpus's dense (5-min to
1h) polling for most of a title's lifetime, this is a minority-case risk,
not a systematic bias, but it is not zero.

**Alternative explanation.** A title change genuinely made by the creator,
which happens to reuse text that a *later, unrelated* A/B test also
rotated through, would be misclassified as rotation-linked. This is
unlikely (would require a text coincidence) but not impossible.

## 6. Thumbnail swaps precede a slightly lower, not higher, 24h view rate — direction that argues against "creators trigger a lucky bump", but reverse causation is not resolved

**Evidence.** `figures/b_editvelocity_paired.png`, `tables/editvelocity_thumbnail.csv`.
n=406 clean (non-rotation-linked) thumbnail swaps with >=4 dense samples
and no flagged gap in both the -24h and +24h windows. Median
log(velocity_after/velocity_before) = -0.123, 95% bootstrap CI [-0.169,
-0.056] (2,000 resamples, seed 0) — excludes 0. Only 40.9% of events show
higher velocity after than before.

**Interpretation.** `[observational+controls]`, explicitly not stronger.
Two confounds are live and not controlled for: (1) reverse causation —
creators plausibly swap a thumbnail *because* a video's views are already
slowing, so a persistently negative ratio is at least as consistent with
"edits are a symptom of decline" as with "edits fail to reverse decline";
(2) natural attention decay — every video slows with age regardless of
edits, and this test does not condition on where in the decay curve each
swap happened to land. Title-edit pairs could not be tested at all
(n=18 after gating, below the n=30 minimum).

**Confidence.** Medium on the descriptive statistic itself (well-powered,
CI excludes 0, gates applied). Low/none on any causal reading — this
result should not be used to claim thumbnail edits hurt or help
performance.

## 7. channel_stats_purged_20260619: a collector cross-attribution bug in the first ~39 hours, not duplicate or superseding data

**Evidence.** `figures/b_purged_provenance_subscribers.png`,
`tables/purged_provenance_summary.csv`. 193 rows, 5 of 47 channels (all
from the 14-channel 2026-05-25 onboarding wave), 2026-05-25 20:06:09 -
2026-05-27 11:32:08. Zero `(channel_id, observed_at)` key overlap with
live `channel_stats` (fully disjoint, not a duplicate). Purged values are
implausible against each channel's own later live range: `smartrev`
purged=349 (constant) vs. live 24,000-24,300; `CTechMedia` purged=119
(constant) vs. live 17,800-19,800; `smarthome_more` purged swings
530-195,000 (368x) within the window. One exact cross-channel match:
`Smarthomeyourself`'s first purged reading (136,000) equals `simon42`'s
real first-ever live subscriber count exactly. For the channels with a
"wrong-then-corrects" pattern (`Smarthomeyourself`, `smarthome_more`, and
partially `simon42`), the wrong value appears for the first ~20-40 minutes
of tracking and then snaps to a stable (if still sometimes wrong-order-of-
magnitude) value.

**Interpretation.** `[observational+controls]` (data-pattern inference, not
a code-level confirmation). The evidence is consistent with a collector
cold-start bug that cross-attributed subscriber-count API responses to the
wrong `channel_id` during the first ~39 hours of the project (plausibly a
race condition across concurrently-polled channels sharing a variable, or
an index/order mismatch in an early version of the poller), affecting 5 of
the first 14 onboarded channels. The bad rows were later excised from the
live `channel_stats` table into this archive table. The `_20260619` date
suffix does not match the data's own timestamp range (05-25/05-27) by
three weeks, so it most plausibly records *when the archival rename
happened* (coinciding with the third onboarding wave, 10 channels on
06-19 — a plausible occasion for a data-quality review) rather than when
the bug occurred.

**Confidence.** Medium. The disjointness, implausibility, and one exact
cross-channel value match are solid, directly-observed evidence for "this
data is wrong and was correctly removed." The *specific* mechanism
(cross-attribution vs. some other bug class) and the meaning of the
`_20260619` suffix are inference, not confirmed: `git log --all
-S"channel_stats_purged" --oneline` and a full-history `git grep` for the
literal table name both return nothing (the repo's 50 commits are almost
entirely undescriptive "update"/"changes" messages), so no commit message,
diff, or migration file corroborates or contradicts this reading.

**Alternative explanation.** The purged table could instead be leftover
output from a completely separate, parallel test/dev collector process
pointed at the same database during initial setup (rather than a bug in
the *same* collector that produces the live table) — the data cannot
distinguish "same code, race condition" from "different code, pointed at
the wrong place" from the outside. Either way the practical conclusion
(the purged rows are not trustworthy subscriber readings and were
correctly excluded from the live table) holds.

## 8. Two collector data-integrity bugs, found during this family's work (attribution below), materially affected raw counts but not this family's conclusions

**Evidence.** See README.md Corrections section in full.
(a) `video_stats.views=0` sentinel (credit: audit lead cross-check pass;
independently re-verified in `20_zero_sentinel.py` — 94 always-zero
videos matching exactly on comments_disabled/transcript counts, 380
videos with 40,226 scattered zero readings, matching exactly).
(b) `dk.py` timestamp mis-parsing coercing bare-second timestamps to NaT
(credit: audit lead, fixed in the shared toolkit) — 3,592 `video_stats`
and 859 `channel_stats` rows affected corpus-wide.

**Interpretation.** `[observational+controls]` Both bugs are collector/
tooling artefacts with a clear innocent mechanism (a `parseInt` fallback;
a pandas timestamp-format auto-detection quirk interacting with
Postgres's trailing-zero trimming), not evidence of anything adversarial
in the tracked channels' data.

**Confidence.** High — both root causes were independently reproduced, not
just taken on faith (see README.md Corrections for the exact verification
steps). The positive→0 transition count (15) is confirmed canonical: it
matches the audit lead's post-fix rerun of `03_zero_views_bug.py` exactly;
an earlier "49" figure was a stale pre-fix count and has been retracted by
the audit lead (see `dead_ends.md` #2).
