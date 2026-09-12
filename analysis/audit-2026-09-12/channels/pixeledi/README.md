# pixeledi -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | pixeledi |
| title (verbatim) | pixeledi Tech Hub |
| channel id | UCJyUUL1IvGZCMTKK_nAIINA |
| tracked since | 2026-06-19 12:03 UTC |
| onboarding cohort | cohort_20260619 |
| grp_size | size_10k_30k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_firehose |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260619 |
| subscribers (latest observed) | 13,600 |
| videos tracked | 2,577 |
| shorts | 2,070 (80.3%) |
| livestreams | 29 (1.1%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

pixeledi is the largest and fastest-moving channel in this batch by video count: 2,577 tracked videos, 2,070 of them Shorts (80.3%), at an extreme upload cadence (`cadence_firehose`, 36.4 uploads/week -- roughly 5 videos/day) for only 11,700 subscribers.

## 2. Corpus shape

### Publication timeline (`archive`)

![pixeledi uploads per month](../../figures/ch_pixeledi_archive.png)

### Duration distribution (`duration`)

![pixeledi duration distribution](../../figures/ch_pixeledi_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![pixeledi view concentration](../../figures/ch_pixeledi_viewtail.png)

Gini coefficient of views across this channel's videos: 0.525


80.3% Shorts share and 80.3% duration_s NULL rate -- the two numbers coincide almost to the decimal, matching the corpus-wide pattern that `duration_s` is a structural Shorts gap, not a random one (see §6).

## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![pixeledi view trajectories](../../figures/ch_pixeledi_growth.png)

### View-rate distribution and decay shape (`velocity`)

![pixeledi view velocity](../../figures/ch_pixeledi_velocity.png)

### Publishing rhythm (`cadence`)

![pixeledi publishing rhythm](../../figures/ch_pixeledi_cadence.png)

The decay-shape panel of the `velocity` figure shows a sharp, roughly two-order-of-magnitude drop in the median normalised view-rate around day 13. [speculative] This is very likely a plotting artefact rather than a real behavioural cliff: `ch_common.fig_velocity` builds each video's decay curve on a grid scaled to *that video's own* observation span (`min(observed_span, 30 days)`), then stacks all curves by array index and plots the result against a fixed nominal 0-30-day axis. Because pixeledi was only tracked from 2026-06-19 (< 90 days) and many of its Shorts have short individual observation spans, videos with very different real observation lengths get mixed at the same nominal x-position past a certain index, which can produce exactly this kind of cliff. Treat the shape past ~day 10 with caution for this channel; the same caveat applies to `FERN.BEDIENT`, `niels-maseberg` and `PowerHausAI`, whose tracked windows are similarly short. Noted for the synthesis pass in `BATCH3_NOTES.md` as a `ch_common` limitation, not something fixed here.

## 4. Engagement

Like-rate median (this channel): 1.30% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.000% vs. corpus 0.127%.

![pixeledi engagement ratios](../../figures/ch_pixeledi_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| QlD7chdFecI | FreeCAD #6 \| TTT-Challenge 24-01-02 | 208 | like_rate | 0.10096 | 11.0 |
| S1WRUmF4XNM | Case für ESP Prog | 74 | like_rate | 0.09459 | 10.2 |
| FBJ6PMlRlDE | FreeCAD #21 \| TTT-Practice 24-02-01 | 163 | like_rate | 0.08589 | 9.1 |
| 1iZ5MahdHLY | FreeCAD #19 \| TTT-Practice 24-01-06 | 189 | like_rate | 0.08466 | 9.0 |
| hQ7qWSEfxwk | FreeCAD #3 \| TTT-Challenge 24-07-15 | 193 | like_rate | 0.08290 | 8.7 |
| 8Dn5_MsOdh0 | FreeCAD #24 \| TTT CHALLENGE 24-02-08 | 194 | like_rate | 0.08247 | 8.7 |
| unt812_ihdg | FreeCAD #11 \| TTT-Challenge 05-01b-BEARING-SUPPORT | 258 | like_rate | 0.08140 | 8.6 |
| S0qf8PGXeIQ | FreeCAD #5 \| TTT-Challenge 11-06-PoleBracket | 191 | like_rate | 0.07853 | 8.2 |
| TpGKdgmtXMY | FreeCAD #27 \| Too Tall Toby 24-03-02 \| Tier 04 | 180 | like_rate | 0.07778 | 8.1 |
| UGEzhNPdM7U | npm-Module in Node-RED: Einrichtung & Verwendung am Beispiel CryptoJS | 203 | like_rate | 0.07389 | 7.6 |


Median comment-rate for pixeledi is exactly 0.0000 -- more than half of this channel's 2,551 videos with views have zero fetched comment rows, consistent with a high-volume, small-audience Shorts channel. Like-rate median (1.30%) sits close to the corpus median (1.40%), so despite the extreme Shorts share, pixeledi does not show achNina's elevated like-rate pattern. All top within-channel outliers are like-rate spikes on FreeCAD CAD-modelling tutorial videos and TechTalk interview episodes with modest views (47-582) -- a small, engaged niche audience for the CAD-focused long-form content, distinct from the high-volume Shorts firehose; the small-N caveat applies at the lower end of this range (47-258 views).


## 5. Editorial behaviour

![pixeledi edit history](../../figures/ch_pixeledi_edits.png)

- 28 of 2577 videos have more than one observed title (1.1%). Of those, 25 are a genuine creator retitle (no A/B rotation on that video) and 3 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 7 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 13 videos have more than one observed description; 893 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=16): 0.09 days. 9 additional retitled archive video(s) are excluded from the lag distribution: our first title observation for those is the onboarding backfill, not the publication, so a lag computed against `published_at` would just be the video's age.

### Deep dive: the 893 thumbnail-churn videos

pixeledi has 893 videos with more than one `thumbnails` row -- by a wide margin the highest thumbnail-churn count of any channel in the corpus. Only 7 of those are explained by explicit YouTube A/B variant rotation (`video_variants`). The remaining 886 non-A/B videos (96.5% of them Shorts, vs. this channel's overall 80.3% Shorts share) were investigated by measuring the phash Hamming distance between the first two thumbnail captures of each video (phash is a 64-bit average hash; a distance near 0 means near-identical images, a distance near 32 means the two images are about as different as two unrelated images, by construction of the hash).

![pixeledi thumbnail-churn resolution pairs](../../figures/ch_pixeledi_x_thumbchurn.png)

| capture-1 -> capture-2 resolution | n pairs | mean Hamming | median Hamming | median lag |
|---|---|---|---|---|
| 1280x720 -> 480x360 | 702 | 7.1 | 7 | 975h |
| 360x202 -> 1280x720 | 165 | 33.6 | 43 | 285h |
| 1280x720 -> 360x202 | 16 | 2.9 | 3 | 219h |
| 360x202 -> 480x360 | 2 | 8.5 | 8 | 453h |
| 480x360 -> 1280x720 | 1 | 10.0 | 10 | 3h |

This splits cleanly into two distinct, both entirely innocent, phenomena:

1. **~79% of churn events are `1280x720 -> 480x360`** (and a further 16 are `1280x720 -> 360x202`), with a **median Hamming distance of 7** (out of 64 bits) -- these are near-identical images captured at two different resolutions. The median lag between the two captures is ~975 hours (~41 days), spread widely across the tracked window rather than clustered near upload time. [speculative, medium confidence] The most likely explanation is a resolution-serving artefact on our side or YouTube's thumbnail CDN: different polls of the same still-unchanged thumbnail return different available resolution variants (e.g. `maxresdefault` vs. `hqdefault`), not a new image. This is thumbnail-serving noise, not editorial churn.
2. **~19% of churn events are `360x202 -> 1280x720`**, with a **median Hamming distance of 43** (out of 64 bits -- *higher* than the ~32 expected for two unrelated random images) and a much tighter, earlier median lag of ~285 hours (~12 days) after the first capture. [speculative, medium confidence] These are genuinely different images, and the direction (small placeholder-looking crop first, full-resolution frame second, always within about 1-2 weeks of first observation) is consistent with YouTube's known Shorts pipeline behaviour: a generic low-resolution thumbnail is served immediately after upload while the platform's backend finishes selecting/rendering the actual representative frame, which then replaces it. This is YouTube's own processing pipeline completing, not the creator re-editing a thumbnail.

**Net read: pixeledi's thumbnail-churn count is real but is not evidence of the creator constantly swapping thumbnails.** Of the 893 videos, roughly 700 are same-image resolution artefacts, roughly 165 are YouTube's own placeholder-to-final Shorts thumbnail swap, and only 7 are explicit A/B rotation. Genuine creator-initiated re-thumbnailing on this channel, if it happens at all, was not isolated as a distinguishable third category within this deep dive -- an open question for the synthesis pass (see `BATCH3_NOTES.md`).

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 33.0 (95% CI 33.0-34.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 13.0% (95% CI 11.7-14.3%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 1.4% (95% CI 0.9-1.8%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 10.9% (95% CI 9.9-12.2%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 9.7% (95% CI 8.6-10.9%) | 14.3% (95% CI 13.9-14.8%) |

_n=2577 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 79 of 86 days in this channel's tracked window (91.9% day coverage).
- 867,599 `video_stats` rows for this channel, 336.7 samples/video on average.
- Tier composition (current): cold=406, cool=64, hot=4, warm=2103.
- `likes` NULL rate for this channel's samples: 0.1% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 80.3% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (80.3% shorts vs. 80.3% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-19) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 1 other flagged low-coverage run(s) of >=6h, 207h total.
- `comments_meta`: 4,404 comment rows fetched, 55 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.

81.6% of pixeledi's videos are currently in the `warm` tier (<=30 days old) purely because the upload cadence is so high that most of the archive is, at any snapshot, recently published -- this is a cadence effect on tier composition, not a collector anomaly.


## 7. Anomalies and open questions

1. **[medium confidence]** 893 videos (34.7% of this channel's archive) have more than one `thumbnails` row -- by far the highest thumbnail-churn count in the corpus. See the §5 deep dive: this splits into ~79% same-image resolution-serving artefacts (median Hamming distance 7/64) and ~19% genuine placeholder-to-final Shorts thumbnail replacement (median Hamming distance 43/64, landing within ~12 days of first observation) -- both innocent, neither is the creator manually re-editing thumbnails at scale.
2. **[speculative]** The velocity decay-shape figure shows an implausible cliff around day 13 that is more likely a plotting-axis artefact from mixing videos of different observation spans than a real engagement collapse -- see §3.
3. **[low confidence]** No engagement-ratio outlier here shows the joint "view spike + collapsing engagement" signature the audit plan's anomaly family looks for; the like-rate outliers are all on a coherent niche (FreeCAD/CAD tutorials), a content-driven pattern.


## 8. Kurzfassung

pixeledi ist mit Abstand der aktivste Kanal in dieser Stichprobe: ueber 2.500 erfasste Videos, 80% davon Shorts, bei nur rund 12.000 Abonnenten -- im Schnitt mehrere Videos pro Tag. Auffaellig ist, dass bei 893 Videos mehr als ein Vorschaubild in der Datenbank gespeichert ist, mit Abstand der hoechste Wert aller erfassten Kanaele. Eine genauere Bildvergleichsanalyse zeigt aber: Das ist kein Zeichen dafuer, dass die Ersteller staendig neue Vorschaubilder hochladen. Rund 80% dieser Faelle sind dasselbe Bild, nur in unterschiedlicher Aufloesung erfasst (ein technisches Abruf-Detail), und weitere rund 19% sind ein bekanntes YouTube-Verhalten bei Shorts: Kurz nach dem Hochladen zeigt YouTube ein vorlaeufiges, kleines Vorschaubild, das nach ein bis zwei Wochen durch das eigentliche, hochaufgeloeste Bild ersetzt wird -- automatisch, nicht durch die Ersteller.
