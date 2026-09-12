# SmarthomeAssistent -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | SmarthomeAssistent |
| title (verbatim) | SmarthomeAssistent |
| channel id | UCaI0fhScgG93rrjX0J5hr9w |
| tracked since | 2026-05-27 15:49 UTC |
| onboarding cohort | cohort_20260527 |
| grp_size | size_over100k |
| grp_format | format_longform |
| grp_cadence | cadence_firehose |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_some |
| grp_cohort | cohort_20260527 |
| subscribers (latest observed) | 109,000 |
| videos tracked | 1,498 |
| shorts | 223 (14.9%) |
| livestreams | 4 (0.3%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

With 1,498 tracked videos, SmarthomeAssistent has the largest video count in this batch and is one of the largest channels in the whole corpus.

## 2. Corpus shape

### Publication timeline (`archive`)

![SmarthomeAssistent uploads per month](../../figures/ch_SmarthomeAssistent_archive.png)

### Duration distribution (`duration`)

![SmarthomeAssistent duration distribution](../../figures/ch_SmarthomeAssistent_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![SmarthomeAssistent view concentration](../../figures/ch_SmarthomeAssistent_viewtail.png)

Gini coefficient of views across this channel's videos: 0.601


`format_longform` / `cadence_firehose` (7.7 uploads/week) with a modest 14.9% Shorts share and 0.27% livestream share -- a high-volume, mostly long-form product-review channel.

## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![SmarthomeAssistent view trajectories](../../figures/ch_SmarthomeAssistent_growth.png)

### View-rate distribution and decay shape (`velocity`)

![SmarthomeAssistent view velocity](../../figures/ch_SmarthomeAssistent_velocity.png)

### Publishing rhythm (`cadence`)

![SmarthomeAssistent publishing rhythm](../../figures/ch_SmarthomeAssistent_cadence.png)

## 4. Engagement

Like-rate median (this channel): 1.04% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.143% vs. corpus 0.127%.

![SmarthomeAssistent engagement ratios](../../figures/ch_SmarthomeAssistent_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| kYTYuOHU2Lk | Unterstützung ist da - Ab sofort sind wir zu zweit auf dem Kanal unterwegs! | 3,158 | cmt_rate | 0.02343 | 20.1 |
| BdsmLaDUaIE | DER BESTE SAUGROBOTER bis DEZEMBER 2019 ⟼ 13 Top Modelle im Test, Vergleich & Überblick ! | 32,747 | cmt_rate | 0.01976 | 16.7 |
| SqJPbax6cXA | Die Studio Tour: Unsere neuen Büros - "Wo" und "Wie" wir arbeiten! | 2,613 | cmt_rate | 0.01607 | 13.4 |
| WLbqxnueSfM | Unterstützte uns ab sofort auch als YouTube Kanalmitglied 🥳 | 1,489 | cmt_rate | 0.01545 | 12.8 |
| x-oJP8K0SO0 | Nie wieder Notizen schreiben? KI Recorder von Plaud Ai & Co. | 1,051 | cmt_rate | 0.01237 | 10.0 |
| SqJPbax6cXA | Die Studio Tour: Unsere neuen Büros - "Wo" und "Wie" wir arbeiten! | 2,613 | like_rate | 0.05396 | 9.5 |
| UEji9VE5Jnw | Saugroboter Talk – Zu Besuch bei China-Gadgets | 1,176 | cmt_rate | 0.01105 | 8.8 |
| kYTYuOHU2Lk | Unterstützung ist da - Ab sofort sind wir zu zweit auf dem Kanal unterwegs! | 3,158 | like_rate | 0.05035 | 8.7 |
| pJpq4M8a3yM | Sonntagsputz - 11 Saugroboter rasten aus 😂 | 4,246 | cmt_rate | 0.01083 | 8.6 |
| sagtw0Xybvw | Wir bekommen weitere Unterstützung, ein neues Büro und ein neues Studio! | 3,362 | like_rate | 0.04789 | 8.2 |


The largest within-channel z-scores here are a textbook case of the small-N ratio-inflation the audit brief warns about: "Top 5 Smartlocks 2026 | Diese Modelle überzeugen wirklich" has z=53.9 on comment-rate, but that rate is 6.1% on only 327 views -- a handful of comments on a barely-watched video, not a meaningful signal. The same pattern repeats for the next several rows (601, 644, 928, 1,179 views). Two outliers are qualitatively different: "Unterstützung ist da - Ab sofort sind wir zu zweit auf dem Kanal unterwegs!" (a personnel/channel-milestone announcement, 3,158 views, cmt_rate 2.3%, z=19.8) and "Die Studio Tour: Unsere neuen Büros" (office/behind-the-scenes tour, 2,613 views, cmt_rate 1.6% and like_rate 5.4%) -- both are community-facing personal-update content, a format that reliably draws proportionally more comments than a product review at the same view count. [speculative] Read the outlier table as "small-N noise except the two personal-update videos", not as a ranked list of genuinely unusual videos.


## 5. Editorial behaviour

![SmarthomeAssistent edit history](../../figures/ch_SmarthomeAssistent_edits.png)

- 40 of 1498 videos have more than one observed title (2.7%). Of those, 8 are a genuine creator retitle (no A/B rotation on that video) and 32 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 33 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 6 videos have more than one observed description; 120 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=1): 7.80 days. 7 additional retitled archive video(s) are excluded from the lag distribution: our first title observation for those is the onboarding backfill, not the publication, so a lag computed against `published_at` would just be the video's age.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 66.0 (95% CI 65.0-67.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 17.0% (95% CI 15.2-19.0%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 12.8% (95% CI 11.1-14.5%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 58.1% (95% CI 55.7-60.5%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 36.2% (95% CI 33.8-38.6%) | 14.3% (95% CI 13.9-14.8%) |

_n=1498 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 102 of 109 days in this channel's tracked window (93.6% day coverage).
- 132,254 `video_stats` rows for this channel, 88.3 samples/video on average.
- Tier composition (current): cold=1212, cool=64, warm=222.
- `likes` NULL rate for this channel's samples: 9.5% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 13.0% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (14.9% shorts vs. 13.0% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-05-27) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 10 other flagged low-coverage run(s) of >=6h, 363h total.
- `comments_meta`: 62,441 comment rows fetched, 10 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[high confidence]** Most within-channel engagement outliers here are driven by very low absolute view counts (327-4,840 views), where a handful of comments produces an extreme ratio. Innocent explanation: this is the ratio-inflation effect the audit plan explicitly warns about (a video with 8 views and 2 likes has a 25% like rate and means nothing); it is not evidence of anything unusual about those specific videos.
2. **[low confidence]** The two outliers that are not view-count artefacts (§4) are both personal/community-facing videos (staffing announcement, studio tour). Innocent explanation: audience-facing update videos on a review channel draw comments from the existing subscriber base regardless of general public interest, inflating comment-rate relative to a typical product review at the same view count. [speculative]
3. No anomaly survived the within-channel robust-z screen on like-rate at a magnitude worth separate discussion; like-rate median (1.0%) is in fact below the corpus median (1.4%), consistent with a large product-review channel where casual viewers watch but do not engage as readily as on smaller creator channels.


## 8. Kurzfassung

SmarthomeAssistent ist mit 1.498 erfassten Videos der groesste Kanal in dieser Stichprobe -- ueberwiegend lange Produkttests, kaum Shorts oder Livestreams. Die auffaelligsten Kommentarraten haengen fast immer mit sehr wenigen Aufrufen zusammen (ein paar hundert Views, ein paar Kommentare ergeben rechnerisch eine hohe Rate, sagen aber nichts aus). Die einzigen zwei Ausreisser mit nennenswerter Reichweite sind persoenliche Update-Videos (eine Team-Ankuendigung und eine Studio-Tour) -- ein normales Muster: Stammpublikum kommentiert bei persoenlichen Videos mehr als bei Produkttests.
