# Dead ends

Things this audit tested that came back null, uncomputable, or not worth pursuing — and
the reason in each case. Recorded because a null result is a result, and because the main
cost of not writing them down is that the next person re-runs them.

This is the index. Each family keeps the full write-up in its own `dead_ends.md`, linked
below, with the tables and figures behind it.

Snapshot `data/csv-2026-09-12/`, export timestamp (DB clock)
`2026-09-12 13:44:47.079252+00`.

---

## The three kinds of dead end here

1. **Genuine nulls** — the test ran with adequate power and found nothing. These are the
   valuable ones, and there are more of them in this audit than there are positive
   findings.
2. **Structurally uncomputable** — the data cannot answer it, no matter the method. Mostly
   traceable to the six empty or non-existent columns catalogued in
   [DATA_DICTIONARY.md](DATA_DICTIONARY.md) and argued in [METHODS.md](METHODS.md) §11.
3. **Methods rejected** — an approach was tried, produced something that looked like a
   result, and was discarded once it turned out to be an artefact. These are the ones most
   worth reading, because each is a trap laid for the next analyst.

---

## Genuine nulls

| null result | family | why it matters |
|---|---|---|
| **No 7-day periodicity anywhere in view dynamics** — corpus ACF, corpus and per-channel Lomb–Scargle, and the upload weekday heatmap all agree | [C](global/C-dynamics/dead_ends.md) | A weekly rhythm is the single most intuitive expectation for this data. It is not there, at two levels of aggregation, and the result is unchanged by the loader correction. |
| **No bought-view signature survives** — exactly **1** candidate across 110 days and 47 channels, and it has a textbook Shorts-shelf explanation | [E](forensics/E-anomaly/dead_ends.md) | The headline null of the whole audit. The naive joint test flags 18.9% of intervals; the mechanism is that likes structurally lag views, so any view spike mechanically dilutes the ratio. |
| **No implausible bot or sockpuppet reach** — accounts active on many channels reach *fewer* channels than a volume-weighted random-browsing null predicts (median −9.43 for the widest-reaching tail) | [E](forensics/E-anomaly/dead_ends.md) | The cross-channel-commenter test comes back not merely null but *negative*: the tail is less connected than chance. |
| **Cross-channel duplicate comments are generic German politeness, not spam** — 63,387 near-duplicate cross-channel pairs, only 2.6% sharing an author | [E](forensics/E-anomaly/dead_ends.md) | Independent people converging on stock phrases ("Danke für das Video"), not coordinated posting. |
| **Views show no round-number clustering** — excess-vs-neighbourhood ratios of 1.00×, 1.01×, 0.92× at multiples of 10/100/1,000 | [A](forensics/A-digits/dead_ends.md) | The informative contrast to subscribers, which show 53×–327× excess. Views are *truncated* (digits dropped); subscribers are *rounded* (digits replaced to a fixed grid). Two display mechanisms, two different digit signatures. |
| **No a-priori channel dimension explains the data-driven clustering** — max ARI 0.064, nothing survives pooled BH-FDR (q = 0.181 for the best) | [groups](groups/dead_ends.md) | The empirical grouping is not a relabelling of size, cadence, format or cohort. |
| **Changepoint/edit co-occurrence is suggestive but not significant** — +5.6pp over the permutation null, CI [0, +10.9]pp, p = 0.070, n = 55 | [C](global/C-dynamics/findings.md) | The flagship plot of family C, reported honestly as `[speculative]` rather than promoted. Identical before and after the loader fix. |
| **Transcript topic clusters never separate cleanly** — silhouette 0.07–0.10 at every k tried | [groups](groups/dead_ends.md) | 47 German smart-home channels share too much vocabulary. A real property of the corpus, not a tuning failure. |
| **Cohort confound is real but modest** — Spearman ρ 0.28–0.31 against days observed | [groups](groups/dead_ends.md) | `grp_cohort` was included specifically as a confounder to condition on; it turns out to be a weaker one than feared. |

## Structurally uncomputable

| question | blocked by | family |
|---|---|---|
| **Comment burst timing, posting-hour bot fingerprints, "many comments in seconds"** | `comments.published_time_text` is a relative string ("vor 3 Tagen"); `first_seen_at` is *our fetch* time. A burst in it is a burst in our polling. | [E](forensics/E-anomaly/dead_ends.md) |
| **Anything about YouTube's comment counter** | `video_stats.comments` is 100% NULL by design | [E](forensics/E-anomaly/dead_ends.md) |
| **Subscriber-vs-total-view divergence** | `channel_stats.total_views` is 100% NULL | [B](forensics/B-monotonicity/dead_ends.md) |
| **Per-channel subscriber Benford** | Display rounding means the channel with the most distinct subscriber values has **243**, against a gate of 300; the median channel has **15**. Collecting for longer would not help — it is the rounding, not the sampling. | [A](forensics/A-digits/dead_ends.md) |
| **Direct collector telemetry: request volume, error rate, latency, throttling** | `api_calls` has 0 rows and no code writes it. Everything is timestamp proxy. | [G](global/G-collector/dead_ends.md) |
| **Language or geography grouping** | `channels.country` and `channels.created_at` are 100% NULL for all 47 | [groups](groups/dead_ends.md) |
| **Channel-age grouping** | same — `channels.created_at` never populated | [groups](groups/dead_ends.md) |
| **Backfilling the missing `duration_s`** | Storyboard-implied duration agrees to ±2% for 97.6% of n=1,174 — but has **zero overlap** with the NULL-duration population. It validates the method without being able to fill the gap. | [F2](global/F2-media/dead_ends.md) |
| **A contact sheet of real near-duplicate thumbnail pairs** | `data/thumbs/` is empty in this snapshot (0 files). All thumbnail work is hash- and feature-derived, never pixel-derived. | [F2](global/F2-media/dead_ends.md) |
| **Whether the ramp-up zero-sample hours were crashes or deliberate restarts** | No logs retained, and `api_calls` empty | [G](global/G-collector/dead_ends.md) |
| **Growth history for 89% of the corpus** | 20,041 of 22,410 videos were published before tracking began | all |
| **Watch time, impressions, click-through rate, traffic source** | Not public. "Bought views" can only ever be inferred from views-vs-engagement, never measured. | [E](forensics/E-anomaly/dead_ends.md) |
| **Round-number clustering for likes at m=10,000 and comment likes at m≥1,000** | Not enough large values exist (max likes observed 45,932; max comment like count 4,834) | [A](forensics/A-digits/dead_ends.md) |
| **Per-channel Kaplan–Meier at N=10,000 and N=100,000** | Only 344 and 47 events corpus-wide; would print `n too small` for nearly every channel. Event data is cached if a later pass wants coarser buckets. | [C](global/C-dynamics/dead_ends.md) |

## Methods tried and rejected — read these before repeating them

| method | what went wrong |
|---|---|
| **Distance-threshold + union-find phash "near-duplicate" clustering** ([F2](global/F2-media/dead_ends.md)) | Produced a 1.6 GB edge list — larger than the entire database it came from. The biggest "cluster" was **6,070 videos across 44 channels** joined by single-linkage chaining, with 96–98% of its internal pairs *farther apart* than the threshold. Replaced with exact-hash equality as the headline tier plus a chaining-checked conservative tier. |
| **Binomial(64, 0.5) null for phash Hamming distances** ([F2](global/F2-media/dead_ends.md)) | Assumes independent uniform bits. This corpus's thumbnails are photographically homogeneous, so the real distance distribution sits far below that null and any threshold derived from it admits tens of millions of pairs. |
| **The naive bought-view joint test** ([E](forensics/E-anomaly/dead_ends.md)) | Flags 18.9% of all intervals. Likes lag views, so a view spike dilutes the ratio by arithmetic. Needed gap-spanning exclusion, upload-ramp exclusion and a `likes=0` fetch-glitch filter before it said anything. |
| **`roughness`-based "flat retention curve" definition** ([E](forensics/E-anomaly/dead_ends.md)) | Measured marker resolution, not curve shape. |
| **Cross-video cosine similarity as a "formulaic-ness" ranking** ([F1](global/F1-text/dead_ends.md)) | Spearman r = 0.85 against median transcript length. The top-ranked channel was 33 marathon livestreams with a 23,880-word median. Reported as a methods caveat; **no channel is named as formulaic**. |
| **Uncapped robust-z standardisation for channel clustering** ([groups](groups/dead_ends.md)) | One feature reached z = −296 on a 9-subscriber channel and drove PC1 to 98% of variance single-handedly. Fixed by clipping to ±5 — and re-checked after the loader fix to confirm it was a genuine numerical-stability problem, not an artefact of that channel's wrong subscriber count. |
| **Age-reconstructed polling tier as the cadence denominator** ([G](global/G-collector/dead_ends.md)) | Defensible in theory, but the scheduler reads the *stored* `videos.tier` column to set deadlines, so conformance has to be measured against what the code actually used. Both are reported; the divergence is finding #4 of that family. |
| **Per-video adaptive resampling grid** ([C](global/C-dynamics/dead_ends.md)) | A video's own sampling density changes as it ages through hot→cold within its own lifetime, so a per-video-but-fixed grid does not remove the tiering confound. Only one shared grid for every video at every age does. |
| **Average-linkage cosine clustering for topics** ([groups](groups/dead_ends.md)) | Degenerate — one giant cluster plus singletons. |
| **RadViz on the cluster feature vector** ([groups](groups/dead_ends.md)) | No separation. Kept in the figure set only because it honestly confirms the weak silhouette. |
| **Ranking a-priori groups by mean subscriber count for a bump chart** ([groups](groups/dead_ends.md)) | The ranking is fixed by the group definition itself — a tautology, not a finding. |
| **LLM-topic cross-validation of the transcript topics** ([groups](groups/dead_ends.md)) | `analysis_llm_video` covers 4.0% of the corpus (890 videos, a frozen 2026-06-07..09 backfill) and shares almost no word-level overlap with the TF-IDF terms (median Jaccard 0.013) — a granularity mismatch. Not chased further; `sentence-transformers` is not installed. |
| **A separate Q–Q/P–P panel per quantity × digit position** ([A](forensics/A-digits/dead_ends.md)) | 15 panels restating the same information. First, second and third digit are all functions of the same `frac(log₁₀ x)`, which the single mantissa Q–Q already shows. Numeric results for every cell are in `tables/digit_battery.csv`. |
| **t-SNE on the full 19,379-video thumbnail feature matrix** ([F2](global/F2-media/dead_ends.md)) | Not attempted at full size — cost without expected benefit over the PCA biplot plus a subsample. |

## Known gaps left open, with the reason

Not dead ends so much as honest non-attempts, listed so they are not mistaken for
completed work:

* **PELT penalty was never swept.** `pen = 3·log(n)` was chosen once as a standard
  default and used identically for PELT and BinSeg. The resulting 71 breakpoints across
  6,491 eligible series should be read as "breaks are rare *at this penalty*", not "breaks
  are rare". Family C names a penalty sweep as the single highest-value follow-up in the
  whole audit. ([C](global/C-dynamics/dead_ends.md) §3)
* **MinHash LSH banding parameters were never tuned** against ground truth, because no
  labelled near-duplicate comment set exists. ([E](forensics/E-anomaly/dead_ends.md))
* **No precision/recall ground truth for any regex marker list** — clickbait markers,
  sponsor phrases, disclosure markers. Agreement against SponsorBlock (87.9%) is the only
  external validation anywhere in the text family. ([F1](global/F1-text/dead_ends.md))
* **No validated German stopword package** in the pinned environment; a hand-curated list
  was used, and it leaks — several NMF topics load on filler words rather than content.
  ([F1](global/F1-text/dead_ends.md))
* **NMF k selection has no likelihood criterion** — elbow judgement only; the
  topic-distinctness proxy never moved. ([F1](global/F1-text/dead_ends.md))
* **Day-of-week effects on individual video velocity residuals** were named as a live
  alternative explanation and not tested; it needs within-video detrending, a different
  unit of analysis from this family's daily-grid pipeline.
  ([C](global/C-dynamics/dead_ends.md) §2)
* **Decay law was never joined to topic or content type**, so "power-law decay =
  evergreen content" remains untested speculation. ([C](global/C-dynamics/dead_ends.md) §4)
* **Retention-shape outliers were never cross-referenced** against the engagement or
  comment anomaly screens. ([E](forensics/E-anomaly/dead_ends.md))
* **`thumbnail_features.prominentHex` is NULL in 247 of 19,379 rows** and the cause was not
  chased. ([F2](global/F2-media/dead_ends.md) §4)
* **The ~23-day peak in the corpus periodogram was deliberately not promoted.** It is the
  highest peak in the spectrum (power ~0.20 against 0.014 at 7 days), but 110 days of
  observation gives ~5 cycles, and Lomb–Scargle cannot distinguish a genuine cycle from
  one slow non-periodic bump — which this series certainly has, between overall growth,
  eight unevenly spaced onboarding waves and a blackout carving a week out of August.
  ([C](global/C-dynamics/dead_ends.md) §1)

## Bugs found inside the audit's own pipeline

Four, and they are catalogued separately in [CORRECTIONS.md](CORRECTIONS.md) rather than
here, because they changed published numbers rather than merely failing to produce them.
Two families additionally found and fixed bugs inside their own analysis code while
chasing what looked like findings — Family E's coverage-gap mask that excluded intervals
whose *endpoints* fell in a gap but not intervals that *spanned* one, and Family C's
day-level over-masking that blanked 37 of 60 days on a test video. Both are logged in
those families' dead-ends files, and both are the same lesson: an implausible number
deserves a data-quality check before it deserves an explanation.
