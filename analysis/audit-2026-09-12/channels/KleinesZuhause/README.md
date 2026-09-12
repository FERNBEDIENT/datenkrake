# KleinesZuhause — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `KleinesZuhause` |
| channel title | Kleines Zuhause |
| channel id | `UCl-yo1WhrZcGeCJF90jlUvg` |
| tracked since | 2026-06-01 21:56 UTC |
| onboarding cohort | cohort_20260601 |
| grp_size | size_10k_30k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260601 |
| subscribers (latest observed) | 11,100 |
| videos tracked | 83 |
| Shorts | 0 (0.0%) |
| livestream archives | 33 (39.8%) |
| uploads per week (observed) | 0.26 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![KleinesZuhause: uploads per month, full archive](../../figures/ch_KleinesZuhause_archive.png)

*KleinesZuhause: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 0.0% (corpus-wide: 32.5%).

![KleinesZuhause: duration distribution](../../figures/ch_KleinesZuhause_duration.png)

*KleinesZuhause: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 83 videos: **0.541**.

![KleinesZuhause: view CCDF and Lorenz curve](../../figures/ch_KleinesZuhause_viewtail.png)

*KleinesZuhause: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![KleinesZuhause: view trajectories](../../figures/ch_KleinesZuhause_growth.png)

*KleinesZuhause: view trajectories.*

### View velocity and decay (`velocity`)

![KleinesZuhause: view-rate distribution and decay](../../figures/ch_KleinesZuhause_velocity.png)

*KleinesZuhause: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![KleinesZuhause: publishing weekday x hour heatmap](../../figures/ch_KleinesZuhause_cadence.png)

*KleinesZuhause: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.036** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.004** (corpus median 0.001).

![KleinesZuhause: engagement ratios vs views](../../figures/ch_KleinesZuhause_engagement.png)

*KleinesZuhause: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `UFfjzAlvbWo` | BTS: Mikrofon-Wechsel zu Rode PodMic - lohnt sich das?! | 988 | cmt_rate | 0.0374 | 12.4 |
| `uqAsGPWJMl4` | So hat alles angefangen, ... (2013) | 2,366 | cmt_rate | 0.0279 | 8.8 |
| `YwmfE7V9zI0` | 7 Jahre YouTube - das wird sich ändern (ein Rückblick) | 3,360 | cmt_rate | 0.0259 | 8.1 |
| `618SH6I2ST8` | YouTube-Umsätze 2023 | 2,521 | cmt_rate | 0.0230 | 7.0 |
| `bqtaVAjHp48` | AWS - CloudFront Functions für Redirects und index.html-Probleme | 593 | cmt_rate | 0.0185 | 5.3 |
| `ySb-g3cZn9Y` | 2024 - Ein Rückblick (Zahlen und Umsätze) | 2,316 | cmt_rate | 0.0177 | 5.0 |
| `Akxe6Il-t4c` | My2N Cloud mit Mobotix-Kamera nutzen | 902 | cmt_rate | 0.0166 | 4.6 |
| `_3cYwjMl8pg` | Ertragsdaten PV-Anlage (Q1/2023) | 1,504 | cmt_rate | 0.0166 | 4.6 |
| `BpCHf1OiwIg` | Kleine Studio-Tour - so entstehen die Videos | 1,919 | like_rate | 0.1152 | 4.2 |
| `Ez79kraXNhA` | AWS - GitHub-Actions für Deployment in S3-Bucket (+ CloudFront) | 651 | cmt_rate | 0.0154 | 4.1 |

The strongest outliers are all channel-meta/retrospective videos: **"BTS: Mikrofon-Wechsel zu Rode PodMic - lohnt sich das?!"** (988 views, cmt_rate 3.7%, z~12.4), **"So hat alles angefangen, ... (2013)"**, **"7 Jahre YouTube - das wird sich ändern (ein Rückblick)"**, **"YouTube-Umsätze 2023"**, **"2024 - Ein Rückblick (Zahlen und Umsätze)"** — all behind-the-scenes or channel-retrospective content on a channel with zero Shorts and a small, established audience, where this kind of meta content plausibly draws more comments than product reviews from the same regulars. Three low-view tutorial videos tie at exactly reply_rate = 0 (z~-3.84, the only negative-direction outliers in this batch's tables) — meaning every fetched comment on those three videos had zero fetched replies; unremarkable at this scale (most YouTube comment threads have no replies at all).

## 5. Editorial behaviour

![KleinesZuhause: edit history](../../figures/ch_KleinesZuhause_edits.png)

*KleinesZuhause: edit history.*

0 of 83 videos have more than one observed title. Of those, 0 were retitled outside any A/B rotation (a creator edit) and 0 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 0 videos had `video_variants` rotation at all. 0 videos have more than one observed description, 4 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 0 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 52.2 [49.4, 54.8] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 44.6% [33.7%, 55.4%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 0.0% [0.0%, 0.0%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 32.5% [22.9%, 43.4%] | 33.3% [32.7%, 34.0%] |

n=83 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 4,348 `video_stats` rows across 83 videos (52.4 samples/video). Days with at least one sample: 96 of 104 in this channel's tracked window (92.3% day coverage). Tier composition (at export): {'cold': 76, 'cool': 5, 'warm': 2}. `video_stats.likes` NULL rate for this channel: 11.5% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 82 of the 91 corpus-wide flagged low-coverage runs (358 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 2,927 fetched comment rows and 0 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[high confidence] All 83 tracked videos have a publication date and none are flagged as Shorts (`is_short` share 0%) — the brief asks whether this and the 33 livestreams are real or a discovery artefact.** Cross-checked against `duration_s`: this channel has 0% duration NULL rate, meaning every video's duration was successfully captured, including the 33 livestream archives — that is consistent with genuine long-form/livestream content, not a discovery-side parsing gap that simply failed to flag Shorts. Read as real channel behaviour, medium-high confidence, not a `discover-channel.ts` artefact — though this report cannot directly inspect the discovery script's classification logic, only the resulting duration/is_short fields.
2. **[low, innocent] Zero comment-fetch gaps**: 0% of this channel's videos have zero comments fetched, unlike every other channel in this batch. Given the batch-wide late-sprint fetch pattern (see `BATCH4_NOTES.md`), this channel's small video count (83) likely let the fetcher finish a complete pass where it could not on larger channels — a coverage-completeness contrast worth noting for the synthesis pass.
3. **[low] Above-corpus engagement**: like-rate median 3.56% vs corpus 1.40%, comment-rate median 0.42% vs corpus 0.13% — both among the highest medians in this batch. [observational+controls] Plausibly a small, loyal, long-tenured community (the channel's own retrospectives reference a 2013 start) rather than a format effect, but this report cannot separate audience tenure from content type.

## 8. Kurzfassung

Kleines Zuhause ist ein kleiner, aber sehr treuer Kanal (11.000 Abonnenten, 83 Videos, keine Shorts, 33 Livestream-Aufzeichnungen), der seit 2013 existiert. Die Like- und Kommentarraten liegen deutlich über dem Durchschnitt der 47 verfolgten Kanäle, und die Kommentar-Erfassung ist für diesen Kanal als einzigen in dieser Gruppe vollständig (kein einziges Video ohne abgerufene Kommentare). Am meisten kommentiert wird nicht bei Produkttests, sondern bei persönlichen Rückblicken und Kanal-Neuigkeiten.
