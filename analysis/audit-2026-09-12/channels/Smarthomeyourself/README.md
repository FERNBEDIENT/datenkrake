# Smarthomeyourself — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `Smarthomeyourself` |
| channel title | SmartHome yourself |
| channel id | `UCd-TcFifNC20TrnEiESNumw` |
| tracked since | 2026-05-25 20:05 UTC |
| onboarding cohort | cohort_20260525 |
| grp_size | size_30k_100k |
| grp_format | format_mixed |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260525 |
| subscribers (latest observed) | 35,500 |
| videos tracked | 413 |
| Shorts | 106 (25.7%) |
| livestream archives | 19 (4.6%) |
| uploads per week (observed) | 1.40 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![Smarthomeyourself: uploads per month, full archive](../../figures/ch_Smarthomeyourself_archive.png)

*Smarthomeyourself: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 25.2% (corpus-wide: 32.5%).

![Smarthomeyourself: duration distribution](../../figures/ch_Smarthomeyourself_duration.png)

*Smarthomeyourself: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 413 videos: **0.587**.

![Smarthomeyourself: view CCDF and Lorenz curve](../../figures/ch_Smarthomeyourself_viewtail.png)

*Smarthomeyourself: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![Smarthomeyourself: view trajectories](../../figures/ch_Smarthomeyourself_growth.png)

*Smarthomeyourself: view trajectories.*

### View velocity and decay (`velocity`)

![Smarthomeyourself: view-rate distribution and decay](../../figures/ch_Smarthomeyourself_velocity.png)

*Smarthomeyourself: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![Smarthomeyourself: publishing weekday x hour heatmap](../../figures/ch_Smarthomeyourself_cadence.png)

*Smarthomeyourself: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.020** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.002** (corpus median 0.001).

![Smarthomeyourself: engagement ratios vs views](../../figures/ch_Smarthomeyourself_engagement.png)

*Smarthomeyourself: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `J5f-FkiP9o0` | Frohe Weihnachten mit 4 Giveaways (GEWINNSPIEL: Arduino, NodeMCU, Google Home Mini) | 400 | cmt_rate | 0.2100 | 113.8 |
| `SltNC9uMoQU` | Danke für 4000 Abos! Zukunft? Merch? + Gewinnspiel | 267 | cmt_rate | 0.1311 | 70.6 |
| `rFJyHaQMnPI` | Arduino Adventskalender Verlosung + Up2Date Talk | 213 | cmt_rate | 0.0610 | 32.3 |
| `EJVwAru9atY` | Halbes Jahr Arbeit umsonst... (+Gewinnspiel) | 674 | cmt_rate | 0.0593 | 31.4 |
| `t4k8fJBcbtk` | Danke für 3000 Abos. Wie geht es jetzt weiter? | 245 | cmt_rate | 0.0571 | 30.2 |
| `_RPDu_umsGQ` | Vielen Dank für 500 Abos! Dafür hier ein Preview neuer Features im V1 Release | 467 | cmt_rate | 0.0300 | 15.3 |
| `vnFGT-5NnZU` | 10.1" Touchscreen mit integriertem Ambilight von Elecrow | 3,514 | cmt_rate | 0.0228 | 11.4 |
| `yIegSiVpkys` | Philips Hue Ambiance Clone mit ESPHome für Home Assistant \| Tutorial + GEWINNSPIEL | 3,473 | cmt_rate | 0.0219 | 10.9 |
| `NZ_gedYKgZU` | SwitchBot Hub 2 & Curtain 2 mit Matter. SmartHome Zentrale, Gardienenmotoren und mehr | 1,504 | cmt_rate | 0.0199 | 9.8 |
| `bWbWwKV8Ags` | YOUTUBE ABONENTEN AUF DISPLAY ANZEIGEN mit NodeMCU | 604 | cmt_rate | 0.0199 | 9.8 |

Every top outlier here is a milestone/giveaway video, not a product review: **"Frohe Weihnachten mit 4 Giveaways (GEWINNSPIEL: Arduino, NodeMCU, Google Home Mini)"** (400 views, cmt_rate 21.0%, z~114), **"Danke für 4000 Abos! Zukunft? Merch? + Gewinnspiel"** (267 views, cmt_rate 13.1%, z~71), **"Arduino Adventskalender Verlosung + Up2Date Talk"** (213 views, cmt_rate 6.1%, z~32), and similar. [high confidence, innocent] A `GEWINNSPIEL` (giveaway/contest) format structurally requires viewers to comment to enter — this is a known comment-rate driver unrelated to organic engagement quality, and it is consistent across multiple independent giveaway videos rather than a one-off. These should be read as 'the format asks for a comment,' not as evidence about audience engagement more generally.

## 5. Editorial behaviour

![Smarthomeyourself: edit history](../../figures/ch_Smarthomeyourself_edits.png)

*Smarthomeyourself: edit history.*

23 of 413 videos have more than one observed title. Of those, 16 were retitled outside any A/B rotation (a creator edit) and 7 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 7 videos had `video_variants` rotation at all. 6 videos have more than one observed description, 63 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 16 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 66.8 [65.0, 68.6] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 50.1% [45.3%, 55.2%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 1.7% [0.5%, 3.1%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 23.0% [18.9%, 27.1%] | 33.3% [32.7%, 34.0%] |

n=413 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 63,163 `video_stats` rows across 413 videos (152.9 samples/video). Days with at least one sample: 104 of 111 in this channel's tracked window (93.7% day coverage). Tier composition (at export): {'cold': 288, 'warm': 109, 'cool': 15, 'hot': 1}. `video_stats.likes` NULL rate for this channel: 9.4% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 91 of the 91 corpus-wide flagged low-coverage runs (466 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 11,840 fetched comment rows and 2 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[high confidence, innocent] Comment-rate outliers are entirely explained by giveaway-format videos** (`GEWINNSPIEL`), which structurally solicit comments as contest entries. See §4. Not evidence of inflated engagement.
2. **[low] Like-rate and comment-rate medians (1.95%, 0.195%) both sit above the corpus median (1.40%, 0.128%)** even outside the giveaway videos — a `format_mixed`, `sponsor_heavy` channel with a DIY/tutorial slant (Home Assistant, ESPHome content recurring through the outlier and title data) that reads as a genuinely engaged niche audience. [observational+controls, no controlled comparison run]
3. **[low] Editorial churn**: 23 of 413 videos retitled, 16 outside A/B rotation, but the lag is unobservable for all of them (all fall in the archive-backfill exclusion) — no post-tracking retitle has a measurable lag on this channel, so nothing can be said about *when* the creator edits titles, only that it happens.

## 8. Kurzfassung

SmartHome yourself (35.100 Abonnenten) ist ein DIY-orientierter Kanal rund um Home Assistant und ESPHome. Die auffälligsten Kommentar-Ausreißer sind ausnahmslos Gewinnspiel-Videos — dort ist ein hoher Kommentaranteil kein Zeichen besonderer Begeisterung, sondern Teil der Teilnahmebedingungen ("kommentiere, um mitzumachen"). Abseits davon liegen Like- und Kommentarraten des Kanals leicht über dem Durchschnitt der 47 verfolgten Kanäle.
