# Batch 1 notes — cross-channel observations

Covers: `spielundzeug simon42 it-ion SteuerdeinLeben technikinside marctestet CTechMedia
tristanssmartesheim TheT_Flow smarterathome tech_sweety richardpolzer`. Written for the
synthesis pass; per-channel detail lives in each `channels/<slug>/README.md`. Produced by
`scripts/ch_batch1.py`, which calls `ch_common.channel_pack()` (not edited) plus its own
additions: a title length/caps/emoji/marker profile vs. the 47-channel corpus, coverage-gap
overlap, and one extra figure (`ch_<slug>_x_livestream_split.png`) for the three channels
the audit brief specifically flagged as livestream-heavy.

## 1. spielundzeug dominates several corpus-wide reference numbers

At 405,000 subscribers and 698 tracked videos, spielundzeug is the largest channel in the
corpus by a wide margin (next largest in this batch: CTechMedia at 673 videos / 18,200
subscribers, it-ion at 615 videos / 75,000 subscribers). `ch_common`'s `corpus_like_rate`
and `corpus_cmt_rate` are pooled medians across all 47 channels' videos, unweighted by
channel — so spielundzeug's ~700 videos are one line among 22,410, not overrepresented in
that specific median — but any *view-weighted* or total-count corpus statistic elsewhere in
the audit (e.g. total comments fetched, total view-sum) will lean heavily on this one
channel. Worth flagging to the synthesis pass: when a corpus-level chart is about totals or
sums rather than per-video medians, check whether spielundzeug is doing most of the work.

## 2. Giveaways ("Gewinnspiel"/"Verlosung"/"Giveaway") are the single most common explanation for extreme comment-rate outliers

Across this batch, the largest robust-z comment-rate outliers are overwhelmingly explained by
one of two patterns, both benign:

* **Contest/giveaway mechanics** (title contains "Gewinnspiel", "Verlosung", or "Giveaway"):
  spielundzeug, it-ion (its whole top-8 outlier list), SteuerdeinLeben, marctestet. A giveaway
  that requires a comment to enter mechanically inflates the comment rate; this shows up as a
  z well above 10, sometimes above 80, and should not be read as suspicious.
* **Subscriber/career milestones** ("X Abonnenten", "X Special", "Ich kündige meinen Job",
  channel-rename announcements): spielundzeug, simon42, technikinside, marctestet. These are
  one-off personal-announcement videos that plausibly draw real audience reaction.

Recommend the synthesis pass state this pattern once at the corpus level rather than have
each of the ~47 channel reports independently rediscover it — it is very likely present in
most of the other three batches too, since giveaways and subscriber-milestone posts are a
generic YouTube-creator convention, not specific to any one channel or a-priori group.

## 3. Small-view-count ratio inflation is the second most common explanation, and is worst on the oldest archives

CTechMedia (Gini 0.734, the highest view-concentration in this batch, archive running back to
~2010) has an outlier table that is *almost entirely* videos under a few hundred views, where
a handful of comments or likes swings the ratio by an order of magnitude — the same pattern
the audit brief calls out explicitly ("8 views, 2 likes = 25% like rate and means nothing").
TheT_Flow's single most extreme outlier is a 5-view video. it-ion's giveaway-outlier cluster
also sits on videos from its oldest era (views in the low hundreds). Recommend the synthesis
pass consider a corpus-wide minimum-views floor (e.g. 100 or 500 views) for any *ranked list*
of "most anomalous videos" — without one, old, tiny-audience archive videos will mechanically
crowd out genuinely interesting cases from any channel with a long tail.

## 4. Shorts collapsing reply_rate to an identical z is a ratio artefact, not N separate findings

technikinside, tristanssmartesheim and TheT_Flow all show clusters of videos (7, 17, and 9
respectively) sharing the *exact same* robust-z value on `reply_rate`, mostly Shorts tagged
with topic hashtags (#homeassistant, #shorts, #smarthome). An identical z across many
different videos is itself diagnostic: it means those videos share the same (small) absolute
comment count, so 0 replies / a handful of comments produces the same ratio repeatedly. Worth
a general caveat in the audit's methodology section: `reply_rate` outlier counts should
probably be deduplicated by (metric, z) before being reported as "N anomalous videos", or a
minimum-comments floor should gate the reply_rate screen the way the other minimum-N gates do.

## 5. Likes-NULL rate looks cohort-correlated, but the within-cohort spread is wide enough that it is not a clean effect

Corpus-wide by `grp_cohort` (all 47 channels, not just this batch):

| cohort | likes NULL rate |
|---|---|
| cohort_20260628 | 0.20% |
| cohort_20260619 | 1.35% |
| cohort_20260604 | 2.79% |
| cohort_20260602 | 3.44% |
| cohort_20260605 | 3.80% |
| cohort_20260527 | 5.54% |
| cohort_20260525 | 9.12% |
| cohort_20260601 | 11.55% |

The general direction (later cohorts have lower NULL rates) is consistent with the collector's
`/next` fetch having become more reliable over the life of the project — but within the first
cohort alone (`cohort_20260525`, five channels in this batch: spielundzeug 14.2%, simon42
11.9%, tristanssmartesheim 8.5%, SteuerdeinLeben 5.8%, CTechMedia 31.0%) the spread is larger
than the gap between cohort medians. `cohort_20260601` (single-channel cohort, not in this
batch) sits *above* the first-wave cohort despite being onboarded later, which argues against
a clean monotonic "collector got more reliable over time" story. Read this as a hypothesis
worth a proper per-channel regression in the collector-telemetry family (§6G / `90_collector.py`),
not a confirmed effect. `api_calls` is empty so it cannot be checked against real request logs.

## 6. marctestet's high comment-fetch density looks like real audience behaviour, not a one-off aggressive crawl — but this needed checking, not assuming

Per the task brief's specific ask: marctestet has 32,598 `comments_meta.total_fetched` (median
46/video, mean 94/video) against a corpus-wide median of 6/video (mean 35/video) — a
~7-8x multiplier. Two checks argue this is not simply "we crawled this one channel harder":

* `comments_meta.last_fetched_at` for marctestet spans 2026-06-26 through 2026-09-12 — the
  entire post-onboarding window, not a single burst.
* The channel's own median comment rate (0.76% of views) is ~6x the corpus median (0.13%),
  roughly matching the count multiplier. If the elevated count were a pure fetch-depth
  artefact unrelated to real comment volume, the rate and the raw count would not be expected
  to move together this closely.

Contrast with **tech_sweety**, onboarded in the same wave (`cohort_20260619`) and similar in
size to marctestet's audience tier (though far fewer subscribers): tech_sweety's
`last_fetched_at` only spans 2026-09-08 to 2026-09-11 — three days before the snapshot,
looking like a single late fetch pass rather than sustained coverage. Its comment counts
should be read as a thinner, more recent slice, not a full history. Recommend the synthesis
/ collector-telemetry pass build a per-channel `last_fetched_at` spread metric (max − min) as
a general "how complete is this channel's comment coverage" proxy — it is more informative
than the raw fetched-row count alone.

## 7. Livestream-heavy channels: headline stats are genuinely livestream-driven for two of the three checked, not for the third

Requested explicitly for it-ion, technikinside and smarterathome (plus spielundzeug checked
for contrast):

| channel | livestream share (video count) | median views: stream vs. upload | share of total view-sum from streams |
|---|---|---|---|
| spielundzeug | 4.9% (34/652 with views) | 24,432 vs. 121,122 (streams do **worse**) | 1.0% |
| it-ion | 11.7% (72/615) | 27,764 vs. 10,575 (streams do better) | 19.8% |
| technikinside | 40.9% (76/186) | 22,498 vs. 6,076 (streams do much better) | 64.6% |
| smarterathome | 80.5% (66/82) | 5,274 vs. 3,454 (streams do somewhat better) | 67.0% |

it-ion's headline numbers are *not* meaningfully livestream-driven (streams are a small
minority of the catalogue even though they perform well per-video). technikinside's and
smarterathome's headline view numbers, by contrast, genuinely are livestream-driven — the
majority of total view-sum comes from streams in both cases. spielundzeug is the clean
counter-example: its livestreams underperform regular uploads by 5x and contribute
essentially nothing to the total. Recommend any corpus-wide "average video performance"
statistic condition on `was_livestream` share per channel, especially for `grp_livestream ==
stream_heavy` channels.

## 8. No channel in this batch hit a mandatory `ch_common` minimum-N gate

Contrary to the expectation set in `CHANNEL_REPORT_SPEC.md` (which names `richardpolzer`
among the channels expected to hit gates repeatedly), **every one of this batch's 12
channels — including richardpolzer at 27 videos and smarterathome at 82 videos with 66
livestreams — cleared every one of the eight figure-level gates and the three outlier-metric
gates** in `channel_pack()`. This is worth stating plainly rather than silently matching the
spec's framing: apparently the channels expected to hit gates (`smarthuette`,
`niles-maseberg`, `PowerHausAI`) are in other batches, not this one. richardpolzer and
tech_sweety are still flagged in their own reports as low-confidence on every ratio despite
clearing the formal gate, since N=27 / N=128 with correspondingly few absolute comments and
likes means the ratios are a rough shape, not a precise estimate — clearing a gate is not the
same as having a lot of data.

## 9. `ch_common.py` figure-quality issues found (not fixed here — shared script, other batches running concurrently)

* **`fig_growth` (the `growth` key, small-multiples grid of the most-sampled videos):**
  verified in spielundzeug, richardpolzer and marctestet (all three grids have ≥2 rows) — in
  every case, a lower row's panel title (`video_id  n=...`) visually overlaps the x-axis tick
  labels of the panel directly above it. The plotted data and axis scaling are correct; only
  the label placement is affected. This is a `grid_fig`/`fig_growth` vertical-spacing issue
  (panel height `h=1.9` with matplotlib's default `hspace`, not enough clearance for a title
  plus the x-tick row above it) and is very likely present in all 12 of this batch's
  `growth` figures, and probably in the other three batches' 35 as well, since the function is
  shared and unparameterized by channel. Flagged inline in every channel README's §3 with a
  short rendering note; recommend a `hspace`/`constrained_layout` fix in `ch_common.py`
  before any of these figures go into a final deliverable.
* **`fig_duration` and `fig_viewtail` (two-panel figures with a `suptitle` above per-axes
  titles):** cosmetic only — the figure-level suptitle sits close enough to the two axes
  titles below it that they visually crowd each other, though (unlike `fig_growth`) no text
  is actually unreadable. Not flagged per-channel since it does not affect legibility, but
  worth a `y=` nudge on the `suptitle` call if `ch_common.py` gets touched for the `fig_growth`
  fix above.
* All other figures (`archive`, `cadence`, `engagement`, `edits`) looked clean across the
  channels spot-checked (spielundzeug, it-ion, CTechMedia, technikinside, smarterathome,
  richardpolzer, marctestet) — no label collisions, no empty panels, tick density readable.

## 10. Dead ends

* Tried to attribute the elevated likes-NULL rate on individual channels (spielundzeug,
  CTechMedia) to a single specific cause. `api_calls` being empty means there is no request
  log to check against; the cohort correlation (§5 above) is suggestive but not conclusive,
  and channel-specific factors could not be isolated further from the snapshot alone. Left as
  a speculative/medium-confidence note in each affected channel's §7 rather than a finding.
  Do not re-run without a source of real request telemetry.
* Considered adding a per-channel figure for the giveaway/milestone comment-rate pattern
  (§2 above) since it recurs across ~6 of the 12 channels, but a single cross-channel figure
  in the anomaly-family (`60_anomaly.py`/forensics) folder would communicate it better than
  12 near-identical channel-level bar charts. Not built here; flagged for the synthesis /
  forensics-family pass instead.
* Title profile (§5 of each report, caps/emoji/exclaim/question/hashtag shares) uses a simple
  regex heuristic (3+ consecutive uppercase letters for "caps", a handful of Unicode emoji
  block ranges). It will under-count 1-2 letter acronyms (e.g. "4K", "TV") as caps and can
  miss rarer emoji outside the covered ranges. Good enough for a channel-vs-corpus comparison,
  not a precise census — noted in each report's title-profile subsection.
