# Brief: a chart for every number we collect — per channel, per video, and corpus-wide

You are extending the Datenkrake audit's figure set from "the charts the analysis
needed" to "a chart for every statistic in the database". The analysis is finished and
is not yours to redo. This is a **coverage** job: find every measured quantity in the
snapshot, decide the one chart that shows it honestly, and generate that chart at each
level where it means something.

Read `scripts/AGENT_BRIEF.md` first (environment, data constraints, hard rules), then
`CHART_SIMPLIFICATION_BRIEF.md` (how a chart in this project must look), then this file.
This brief assumes both and only states what is different.

The output joins the existing simplified set under `figures/simple/`, in the same two
variants, using the same `dk` simple-mode toolkit. **Everything drawn is German.**

---

## 1. What "every stat" means, concretely

The snapshot has 31 tables. Six of them carry a JSON `data` blob with dozens of
pre-computed metrics inside; those count too, and they are where most of the
uncovered ground is. Here is the inventory, with the row count and what a chart of it
would be about. Coverage numbers are from the snapshot, not estimates.

### Directly measured columns

| table | rows | the quantities in it |
|---|---:|---|
| `video_stats` | 3,779,942 | `views`, `likes` over time (`comments` is 100% NULL) |
| `channel_stats` | 1,026,109 | `subscribers`, `video_count` over time (`total_views` is 100% NULL) |
| `videos` | 22,410 | `duration_s`, `is_short`, `was_livestream`, `tier`, `published_at`, `uploaded_at`, `first_seen_at`, `last_polled_at`, `search_query` |
| `channels` | 47 | `handle`, `title`, `description` length, avatar/banner presence (`country`, `created_at` are 100% NULL) |
| `comments` | 802,502 | `like_count`, `reply_count`, `reply_level`, `author_is_creator`, `author_is_verified`, `is_hearted`, `text` length, `observation_n`, author identity |
| `comments_meta` | 22,410 | `total_fetched`, `comments_disabled` |
| `thumbnails` | 23,599 | `width`, `height`, `bytes`, `custom_slot`, `observation_n`, `phash` churn |
| `video_titles` | 23,413 | title length, `is_canonical`, `observation_n`, edit history |
| `video_descriptions` | 21,153 | description length, edit history |
| `video_variants` | 8,534 | A/B bundle count per video, rotation lifetime |
| `transcripts` | 22,407 | `lang`, `is_generated`, `is_translated`, `no_transcript`, segment count |
| `video_heatmap` | 1,988 | `duration_ms`, retention `markers` |
| `video_ad_segments` | 785 | `duration_ms`, sponsor segment count / position / length |
| `video_storyboard` | 1,354 | `level`, frame geometry, `interval_ms`, `total_frames`, `sheet_count` |
| `video_music` | 253 | licensed `tracks` per video |
| `channel_posts` | 437 | posts per channel, `votes_text`, cadence |
| `channel_stats_purged_20260619` | 193 | the purged rows, as a provenance chart |
| `kiosk_scores` / `kiosk_players` / `kiosk_seen` / `kiosk_balances` | 42 / 6 / 343 / 3 | kiosk usage. Tiny. One chart each at most, and say the N out loud |
| `api_calls` | 0 | **empty.** Do not draw it. One line in the report saying so |
| `sponsor_quiz_config` | 0 | **empty.** Same |

### The JSON payloads — the biggest uncovered surface

| table | rows | keys inside `data` |
|---|---:|---|
| `analysis_video` | 12,711 | 50 keys per video: `wordsPerMinute`, `tokensPerMinute`, `mtld`, `typeTokenRatio`, `hapaxRatio`, `lexicalDensity`, `shannonEntropy`, `fleschGerman`, `avgWordLength`, `avgSentenceLengthWords`, `sentenceCount`, `fillerRate`, `fillerCount`, `questionMarks`, `questionDensityPer100Sent`, `sentiment`, `sentimentPerMinute`, `loanwordsRatio`, `longCompoundCount`, `capitalizedUnique`, `pauseStats`, `paceStats`, `sentenceLengthDistribution`, `pricesSpoken`, `numbersSpoken`, `percentSpoken`, `sponsorMentionCount`, `ctas`, `topUnigrams`…`topQuadgrams`, `catchphrases`, `opener`, `closer`, … |
| `analysis_channel` | 47 | 33 keys per channel: `avgMtld`, `avgFillerRate`, `avgFleschGerman`, `avgWordsPerMinute`, `avgLexicalDensity`, `avgSentimentScore`, `vocabularySize`, `vocabConsistency`, `vocabularyGrowth`, `englishMixRatio`, `titleTranscriptOverlap`, `registerLabel`, `pronounProfile`, `ctaProfile`, `fillerProfile`, `styleFingerprint`, `recentVsOldNewTokens`, `sponsorVideoCount`, … |
| `analysis_comments_video` | 2,004 | 36 keys: `sentiment`, `positiveCount`/`neutralCount`/`negativeCount`, `questionRate`, `intentRates`, `avgLikes`/`medianLikes`, `avgLength`/`medianLength`, `avgReplies`, `uniqueAuthors`, `paretoTopDecilePctOfLikes`, `heartedCount`, `topEmojis`, `topEntities`, … |
| `analysis_comments_channel` | 47 | the same, rolled up per channel |
| `analysis_llm_video` | 890 | `topics`, `videoTone`, `products`, `targetAudience`, `notableClaims`, `keyTakeaways` — categorical, LLM-generated |
| `analysis_llm_sponsor` | 201 | per brand: `videos_analyzed`, `comments_analyzed`, plus the payload |
| `thumbnail_features` | 19,379 | `brightness`, `saturation`, `contrast`, `colorfulness`, `busyness`, `warmRatio`, `textCoverage`, `textWords`, `faces`, `biggestFaceFrac`, `dominant`, `avgHex` |
| `analysis_network` | 147 | `nodes`, `edges`, `communities` per scope — already charted; extend only if a scope is uncovered |

**Your first deliverable is a machine-readable census of this**, not a guess:
`data-snapshot/metric_census.csv`, one row per metric, with `table`, `path` (column
name or JSON key path), `dtype`, `n_rows`, `n_non_null`, `null_rate`, `n_distinct`,
`min`, `p50`, `max`, `level` (video / channel / comment / global), `chart_form` (§4),
and `status` (charted / gated / skipped-with-reason). Everything after that is driven
off that file, and the acceptance check in §8 reads it.

## 2. The scale problem — read this before writing any code

Naively, "every stat × every video" is 22,410 videos × ~90 video-level metrics ≈ two
million PNGs. That is not a deliverable, it is a denial-of-service on the reader and on
the disk. Three rules keep it finite:

* **Per-video charts are per-video *pages*, not per-metric files.** A video gets one
  small set of charts about *itself over time* — its own view and like curve, its own
  retention heatmap, its own comment arrival — not one chart per scalar. A scalar
  belongs on a distribution chart across videos, where the reader can see where this
  video sits.
* **A metric with one value per video is charted once, as a distribution**, at channel
  level (this channel's videos) and at corpus level (all videos). That is 2 charts per
  metric, not 22,410.
* **Per-video pages are generated only for videos that have the data**, and only for a
  bounded, *stated* selection. Take the union of: every video with a retention heatmap
  (1,988), every video with an LLM analysis (890), every video with ad segments (785),
  plus the top 20 by latest view count per channel. Deduplicate. Write the selection
  rule and the resulting N into the report. **Never pick by "most interesting" —
  a rule you cannot state is a rule you cannot defend.**

Expected order of magnitude when you are done: **~1,500–3,000 charts per variant**, not
20 and not 200,000. If your plan produces a number outside that band, the plan is
wrong; say so and re-scope before generating.

## 3. The three levels, and what belongs at each

| level | prefix | how many | what it answers |
|---|---|---:|---|
| corpus | `gx_` | one per metric | what does this number look like across everything we track |
| channel | `cx_<slug>_` | 47 per metric family | what does it look like for this channel, against the corpus |
| video | `vx_<video_id>_` | bounded, see §2 | what happened to this one video |

Every channel-level chart must carry **the corpus reference** as one labelled line
(`dk.refline`) so the reader can tell "high" from "normal" without opening a second
chart. Every video-level chart must carry **its channel's reference** the same way.
That single rule is what turns 3,000 unrelated charts into one comparable set.

## 4. Chart form is a function of the data's shape — do not choose per chart

Fill `chart_form` in the census mechanically from this table, then implement one
renderer per form. Twelve renderers cover the whole database.

| shape of the metric | form | notes |
|---|---|---|
| continuous, one value per entity | histogram, linear x | log x only when the values span 3+ decades |
| continuous, heavy-tailed (views, likes, comment counts) | "how many reached at least" curve, log-log | the CCDF, relabelled — see the simplification brief's §4 |
| continuous, compared across ≤4 groups | overlaid step curves ("share at or below"), one colour each | never a box plot: the audience does not read them |
| a rate (x per y) | histogram of *x per 1,000 y*, never a fraction | `dk.per_k` |
| a count over time, one series | filled line, day or week buckets | mask the 2026-08-07..08-15 blackout, never impute it |
| a count over time, ≤4 series | stacked area on a zero baseline | more than 4 → top 3 + "alle übrigen" |
| one entity's trajectory | line, x = hours or days since first seen | |
| a categorical breakdown | horizontal bars, ≤12 rows, top 10 + "alle anderen" | bars start at zero, values at the bar end |
| a share of a whole | horizontal stacked bar, ≤4 segments | never a pie, never a donut |
| two continuous variables, n > 500 | hexbin | with a colour bar labelled "Videos an dieser Stelle" |
| two continuous variables, n ≤ 500 | scatter | ≤3 hues, `dk.SERIES_ALLPAIRS` |
| two categorical dimensions | heatmap | ≤7 rows, ≤8 column ticks, colour bar labelled |
| a position inside a video (retention, ad slots) | line or band over 0–100% of the runtime | x in percent, not milliseconds |
| a ranked list of strings (top words, top emojis) | horizontal bars, top 10 | frequency on x, the string as the row label |

If a metric does not fit any row of that table, it is either not a metric or it needs a
new renderer. Say which in your report; do not improvise a one-off chart.

## 5. Non-negotiables carried over from the simplified set

These are already implemented in `scripts/dk.py`; use them rather than re-deriving.

* **German, everywhere on the image.** Titles, axis labels, legends, callouts, tick
  labels, number format (`22.410`, `1,7 %`, `4 Likes pro 1.000 Aufrufe`). Call
  `dk.simple_style(lang="de")` once at the top of every script.
* **No text on the image beyond the chart itself.** No headline, no caveat line, no
  provenance footer. `dk.simple_title()` and `dk.title_with_caveat()` record them;
  `dk.save_simple()` writes them into the PNG's tEXt chunks and into
  `figures/simple/manifest.csv`.
* **Two variants per figure, from one draw.** `dk.save_simple()` already emits
  `mit-hinweisen/` and `ohne-hinweise/`. Register any hand-drawn indicator with
  `dk.hint()` so the plain variant can hide it.
* **Save through `dk.save_simple()`.** It is what writes the manifest and the
  acceptance measurements. A `plt.savefig` is a bug.
* **Size and type limits:** ≤7.5 × 7.0 in, nothing under 9 pt, 4–6 ticks per numeric
  axis, no scientific notation, no rotated tick labels, ≤12 category rows, ≤4 series.
  `dk.plain_ticks`, `dk.log_label` and `scripts/96_check_simple.py` enforce all of it.
* **Indicators only where they earn their place.** One callout when there is something
  to point at; otherwise a labelled reference line, or nothing. A callout that restates
  the tallest bar is noise.
* **Colours:** `dk.SERIES` in fixed order, `dk.SERIES_ALLPAIRS` for anything
  scatter-like, `dk.SEQ` for magnitude, `dk.DIVERGING` for polarity, `dk.NEUTRAL` for
  "everything else". Never colour-code 47 channels.

## 6. Honesty rules specific to this job

Generating charts mechanically makes it easy to publish a confident wrong picture. Each
of these has already burned this audit once.

* **Minimum N is a gate, not a suggestion.** No distribution chart under n=20, no
  per-group comparison under n=20 per group, no correlation under n=30. Under the gate,
  write the row into the census with `status=gated` and the reason, and draw nothing.
  An empty chart is worse than no chart.
* **Mask the collector blackout** (2026-08-07 00:00 → 2026-08-15 14:00 UTC, 207 h) in
  every rate, velocity, changepoint and per-day chart. Never interpolate across it.
* **`video_stats.comments` is 100% NULL.** Comment counts are *our fetch coverage*
  (`comments_meta.total_fetched` or `comments` row counts), never YouTube's counter.
  Any chart using them carries that caveat in `caveat=`.
* **`videos.duration_s` is NULL for 95.2% of Shorts and 0% of long-form.** The
  missingness *is* the Shorts flag. Any duration-conditioned chart is a long-form
  chart; say so, and give the NULL rate.
* **`channel_stats.total_views`, `channels.country`, `channels.created_at` are 100%
  NULL.** No chart. Census rows with `status=skipped`, reason "column is entirely NULL".
* **Sampling density is a function of video age** (hot/warm/cool/cold tiers). Any chart
  that compares old and new videos on a per-sample basis is measuring the poller. Where
  that confounder bites, normalise per available sample pair or state it in `caveat=`.
* **YouTube rounds and lags public counters.** Last-digit, Benford and "reversal" charts
  are about the display counter, not about the creator.
* **LLM-derived fields (`analysis_llm_video`, `analysis_llm_sponsor`) are model output,
  not measurement.** Every chart of them carries the model name and the phrase "von
  einem Sprachmodell eingeordnet" in `caveat=`. They may never appear in a chart that
  reads as a finding about a person.
* **Never a chart that implies wrongdoing.** These are 47 real channels. Describe the
  shape, never the cause. The audit's position on delivery shape stands: purchased views
  and legitimate paid promotion are indistinguishable in this data.
* **No invented, simulated or filled-in data. Ever.** If a number cannot be computed,
  the census says so.

## 7. Build order

1. **Census first.** `scripts/92_metric_census.py` → `data-snapshot/metric_census.csv`.
   Walk every table; for JSON `data` blobs, flatten one level and record each key with
   its inferred dtype and coverage. Print the totals. Nothing else starts until this
   file exists and you have read it.
2. **Renderers.** `scripts/93_render_lib.py`, one function per form in §4, each taking
   (values, labels, level, reference value) and returning a saved figure. Twelve
   functions, no per-metric special cases. Add to `dk.py` only if a helper is genuinely
   generic; **do not change any existing `dk` signature.**
3. **Corpus level.** `scripts/94_corpus_charts.py` — every census row with
   `status=charted` gets its corpus chart. This is the cheapest level and it shakes out
   the renderers.
4. **Channel level.** `scripts/95_channel_charts.py` — the same metrics per channel,
   each with the corpus reference line. Respect the N gates per channel; expect a large
   fraction of gated cells on the small channels, and report the count.
5. **Video level.** `scripts/98_video_charts.py` — the bounded selection from §2.
6. **Acceptance + index.** Extend `scripts/96_check_simple.py` (§8), regenerate contact
   sheets with `scripts/97_gallery.py`, and run `scripts/99_verify.py`.
7. Add every new script to `scripts/run_all.sh` in order, so the whole thing rebuilds
   from a clean checkout with one command.

Work in that order. Do not start at the video level; it is the most expensive and the
least reusable.

## 8. Acceptance — it is not done until this passes

Extend `scripts/96_check_simple.py` with a **coverage** section, alongside the existing
geometry checks:

* every census row with `status=charted` has at least one figure in
  `figures/simple/manifest.csv` whose `metric` column names it — **report the coverage
  percentage, and fail under 100%**;
* every census row with `status` in (`gated`, `skipped`) carries a non-empty reason;
* no metric is charted more than once at the same level (a duplicate is a copy-paste
  bug, and this audit has had four of those);
* every figure that uses comment counts, LLM output, or `duration_s` has a non-empty
  `caveat`;
* the existing per-figure rules still pass on every new file: ≥9 pt, ≤7.5 × 7.0 in,
  ≤1,500 × 1,400 px, ≤8 numeric ticks, no scientific notation, title ≤80 chars,
  ≤12 category rows, ≤4 legend entries.

Add a `metric` column to the simple manifest (via a new `metric=` argument on
`dk.save_simple`, defaulting to `""` so the existing call sites are unaffected).

Then run `scripts/99_verify.py` and confirm the audit still passes all 12 checks with
zero warnings, and that `manifest.csv` at the top level is still exactly 545 rows —
**this job adds nothing to the original figure set and changes none of it.**

## 9. Report back

Write `figures/simple/COVERAGE.md` (German, like the neighbouring README) and give me,
in your final message, under ~600 words:

* how many metrics the census found, how many are charted, how many gated, how many
  skipped and why;
* the chart count per level and per variant;
* **every metric you could not chart honestly**, with the reason — this is the most
  valuable part of the report, more than the charts themselves;
* any metric where the obvious chart would have been misleading and you chose a
  different form, and what the misleading version would have implied;
* anything in the JSON payloads that turned out to be undocumented, inconsistent
  between rows, or not what its key name suggests. `DATA_DICTIONARY.md` documents the
  tables; the blob contents are much thinner ground and you will be the first to walk
  all of them.

## 10. The test at the end

Pick ten charts at random across all three levels. For each, ask: *could a reader who
has never opened this database say, in one sentence, what it shows and whether the
number is unusual?* The reference line is what makes the second half answerable. If it
is missing or the answer is "no", that renderer is not finished.
