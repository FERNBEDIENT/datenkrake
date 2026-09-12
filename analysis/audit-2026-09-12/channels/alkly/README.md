# alkly — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `alkly` |
| channel title | Alex Kly |
| channel id | `UCvgSyOl0NdnpBEYF7fX7Y_A` |
| tracked since | 2026-05-25 20:05 UTC |
| onboarding cohort | cohort_20260525 |
| grp_size | size_10k_30k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_some |
| grp_cohort | cohort_20260525 |
| subscribers (latest observed) | 26,700 |
| videos tracked | 466 |
| Shorts | 382 (82.0%) |
| livestream archives | 17 (3.6%) |
| uploads per week (observed) | 1.98 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![alkly: uploads per month, full archive](../../figures/ch_alkly_archive.png)

*alkly: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 82.0% (corpus-wide: 32.5%).

![alkly: duration distribution](../../figures/ch_alkly_duration.png)

*alkly: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 466 videos: **0.708**.

![alkly: view CCDF and Lorenz curve](../../figures/ch_alkly_viewtail.png)

*alkly: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![alkly: view trajectories](../../figures/ch_alkly_growth.png)

*alkly: view trajectories.*

### View velocity and decay (`velocity`)

![alkly: view-rate distribution and decay](../../figures/ch_alkly_velocity.png)

*alkly: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![alkly: publishing weekday x hour heatmap](../../figures/ch_alkly_cadence.png)

*alkly: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.013** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.001** (corpus median 0.001).

![alkly: engagement ratios vs views](../../figures/ch_alkly_engagement.png)

*alkly: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `P-XlqWtGP78` | Was nutzt du? #homeassistant #youtubecreatorcommunity | 774 | cmt_rate | 0.0181 | 8.8 |
| `ThA3_7NnAGo` | Dummes  Thermostat bekommt ein zweites Upgrade | 484 | cmt_rate | 0.0145 | 6.9 |
| `GHNQDVMWgr0` | Gaszähler schon smart? #homeassistant #esphome #youtubecreatorcommunity | 1,182 | cmt_rate | 0.0118 | 5.5 |
| `zCnDN3ICXNg` | Checkt community-smarthome.com aus 😍😀🎊 #homeassistant #holidayswithyoutube | 507 | cmt_rate | 0.0118 | 5.5 |
| `z-1XkmIvQmY` | 30 Pflanzen gießen ohne Wasserhahn: So läuft die perfekte Bewässerung | 3,087 | like_rate | 0.0492 | 5.4 |
| `Il-1qsryCZQ` | 5 Dinge, die beim Kauf einer Überwachungskamera wirklich zählen | 2,979 | cmt_rate | 0.0111 | 5.1 |
| `cExalMcf4Q8` | Garagentor soll smart werden, es hängt noch am Motor 🥶 | 1,656 | cmt_rate | 0.0109 | 5.0 |
| `9jutJDgVIKE` | Ich überrasche meine Frau mit der SMARTESTEN LED-Kerze! | 3,811 | cmt_rate | 0.0108 | 5.0 |
| `glqUpGwlDH8` | Die SCHNELLSTE Nulleinspeisung im Test: Anker vs OpenDTU vs Trucki | 4,374 | cmt_rate | 0.0107 | 4.9 |
| `axzCk0R7bUA` | Sekundengenaue Überschuss-Null-Einspeisung: Das verschweigen dir die Speicher-Hersteller! | 9,176 | cmt_rate | 0.0105 | 4.8 |

The strongest outliers are all short, hashtag-tagged community-style clips rather than full reviews: **"Was nutzt du? #homeassistant #youtubecreatorcommunity"** (774 views, cmt_rate 1.8%, z=8.8), **"Dummes Thermostat bekommt ein zweites Upgrade"** (484 views, z=6.9), **"Gaszähler schon smart? #homeassistant #esphome #youtubecreatorcommunity"** (1,182 views, z=5.5), and **"Checkt community-smarthome.com aus 😍😀🎊 #homeassistant #holidayswithyoutube"** (507 views, cmt_rate z=5.5, also a like_rate outlier at z=4.8) — small-view posts with a handful of comments from the channel's regular community-tag audience (`#youtubecreatorcommunity`, `#holidayswithyoutube` are YouTube community-engagement hashtag campaigns), not product reviews. None of these z-values are extreme (max 8.8) — this is the mildest outlier table in the batch by a wide margin, consistent with alkly having the batch's largest raw video count (466) diluting any single video's pull on the robust-z scale. A separate group of six videos ties at reply_rate = 0 (z=-4.75): **"Batter Balancer regelt die 24v Batterien Werbung"**, **"Lohnt sich InfluxDB2? #homeassistant #influxdb #holidayswithyoutube"**, **"Backups sind das A und O bei deinem Smart Home #homeassistant #holidayswithyoutube"**, **"Nulleinspeisung wird noch besser #homeassistant #balkonkraftwerk"**, **"Neon Sign muss gebaut werden fürs Studio. #holidayswithyoutube"**, and **"Was ist die richtige Wallbox? #homeassistant ist essentiell"** — again all short hashtag-driven posts, where top-level comments plausibly never received a reply; unremarkable at this scale.

## 5. Editorial behaviour

![alkly: edit history](../../figures/ch_alkly_edits.png)

*alkly: edit history.*

25 of 466 videos have more than one observed title. Of those, 13 were retitled outside any A/B rotation (a creator edit) and 12 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 12 videos had `video_variants` rotation at all. 3 videos have more than one observed description, 164 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 13 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 59.8 [58.0, 61.7] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 23.8% [20.2%, 27.7%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 5.4% [3.4%, 7.5%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 48.7% [44.2%, 53.4%] | 33.3% [32.7%, 34.0%] |

n=466 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 183,336 `video_stats` rows across 466 videos (393.4 samples/video). Days with at least one sample: 103 of 111 in this channel's tracked window (92.8% day coverage). Tier composition (at export): {'warm': 388, 'cold': 61, 'cool': 17}. `video_stats.likes` NULL rate for this channel: 2.2% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 91 of the 91 corpus-wide flagged low-coverage runs (466 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 8,543 fetched comment rows and 4 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

alkly is one of the batch's Shorts-heaviest channels (382 of 466 videos, 82.0%); checking whether its comment coverage tracks that split:

![alkly: comment fetch coverage by video type](../../figures/ch_alkly_x_commentcoverage.png)

*alkly: comment fetch-coverage gap by video type and fetch date.*

24.9% of Shorts have zero comment rows fetched versus 6.0% of long-form videos — a four-fold gap, smaller than on smarthomefox9323 or SmartDome but in the same direction. Combined with the comment-rate difference in finding 1 above, both a genuine audience effect (Shorts viewers comment less) and an incomplete, recently-run fetch sweep are contributing to the low comment volume; this snapshot cannot cleanly separate how much of each.

## 7. Anomalies and open questions

1. **[high confidence] Shorts vs long-form is the dominant engagement split on this channel, more than any individual-video anomaly.** Long-form median like-rate 2.47%, comment-rate 0.39% — both above the corpus median; Shorts median like-rate 1.17%, comment-rate 0.10%. With 82.0% of the 466 tracked videos being Shorts, the channel-wide medians (1.30% / 0.13%) sit close to the corpus baseline mostly by coincidence of the mix, not because Shorts and long-form perform similarly.
2. **[medium, mostly innocent] 21.9% of videos have zero comment rows fetched.** Comment-fetch activity for this channel is >99% concentrated in 2026-09-07..09-12, the same late-sprint pattern seen across this whole batch (see `BATCH4_NOTES.md`) — read the 21.9% as a floor on the true zero-comment share, not an audience measurement.
3. **[low] `duration_s` NULL rate is 82.0%**, tracking almost exactly the Shorts share (Shorts are not duration-tagged the same way long-form videos are in this schema) — an expected artefact of the corpus's duration field, not a channel-level collector problem.

## 8. Kurzfassung

Alex Kly ist mit 382 von 466 Videos (82%) einer der Shorts-lastigsten Kanäle in dieser Gruppe. Die langen Videos zum Thema Smart Home / Home Assistant erreichen überdurchschnittliche Like- und Kommentarraten, die Shorts deutlich niedrigere — im Kanaldurchschnitt gleicht sich das ungefähr auf den Durchschnitt aller Kanäle aus. Ein Teil der niedrigen Kommentarzahl bei den Shorts ist außerdem unsere eigene, noch unvollständige Kommentar-Erfassung und keine reine Publikumsaussage.
