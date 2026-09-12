# SmartHomeNerd — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `SmartHomeNerd` |
| channel title | Smart Home Nerd |
| channel id | `UCiIVot3G9fFiKBTQB9THP7w` |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_under3k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 2,810 |
| videos tracked | 77 |
| Shorts | 0 (0.0%) |
| livestream archives | 35 (45.5%) |
| uploads per week (observed) | 0.45 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![SmartHomeNerd: uploads per month, full archive](../../figures/ch_SmartHomeNerd_archive.png)

*SmartHomeNerd: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 0.0% (corpus-wide: 32.5%).

![SmartHomeNerd: duration distribution](../../figures/ch_SmartHomeNerd_duration.png)

*SmartHomeNerd: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 77 videos: **0.601**.

![SmartHomeNerd: view CCDF and Lorenz curve](../../figures/ch_SmartHomeNerd_viewtail.png)

*SmartHomeNerd: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![SmartHomeNerd: view trajectories](../../figures/ch_SmartHomeNerd_growth.png)

*SmartHomeNerd: view trajectories.*

### View velocity and decay (`velocity`)

![SmartHomeNerd: view-rate distribution and decay](../../figures/ch_SmartHomeNerd_velocity.png)

*SmartHomeNerd: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![SmartHomeNerd: publishing weekday x hour heatmap](../../figures/ch_SmartHomeNerd_cadence.png)

*SmartHomeNerd: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.011** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.001** (corpus median 0.001).

![SmartHomeNerd: engagement ratios vs views](../../figures/ch_SmartHomeNerd_engagement.png)

*SmartHomeNerd: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `2Rb3vdCjjPw` | Das ultimative Heimnetz-Upgrade: AdGuard + Unbound + NetBird | 16 | like_rate | 0.3750 | 57.7 |
| `8-QO1Ri4m4A` | Home Lab für Anfänger: Die komplette Hardware-Übersicht | 463 | like_rate | 0.0626 | 8.2 |
| `gu4O-8dRoao` | LincStation S1 im Test: Das perfekte Unraid NAS? (+ Ugreen Vergleich) | 254 | like_rate | 0.0472 | 5.8 |
| `d2MkSE4JXxU` | Heimserver Betriebssysteme im Vergleich: Welches OS passt zu dir? | 989 | like_rate | 0.0455 | 5.5 |
| `8-QO1Ri4m4A` | Home Lab für Anfänger: Die komplette Hardware-Übersicht | 463 | cmt_rate | 0.0065 | 5.2 |
| `cNsEs4cMWf4` | Alexa kostet bald Geld? Zeit für ein lokales Smart Home! (Home Assistant) | 1,199 | like_rate | 0.0434 | 5.1 |
| `MzBJAov-xaM` | SwitchBot Curtain - Langzeit Review/Test + SwitchBot Curtain Rod 2 Upgrade | 462 | like_rate | 0.0411 | 4.8 |
| `cNsEs4cMWf4` | Alexa kostet bald Geld? Zeit für ein lokales Smart Home! (Home Assistant) | 1,199 | cmt_rate | 0.0058 | 4.6 |
| `fc_lxr9-rOM` | Home Assistant OS vs Container: Die einzig wahre Installation | 492 | like_rate | 0.0386 | 4.4 |
| `o6PkyGHS9iQ` | SwitchBot Ventilator: Starke Hardware, Matter-Integration enttäuscht | 2,005 | cmt_rate | 0.0050 | 3.8 |

The top outlier, **"Das ultimative Heimnetz-Upgrade: AdGuard + Unbound + NetBird"** (16 views, like_rate 37.5%, z=57.7 — 6 likes on 16 views), is a clear small-N case on a channel with only 77 tracked videos: every ratio here rests on a thin base. The remaining nine outliers are far milder by comparison (z between 3.8 and 8.2) — e.g. **"Home Lab für Anfänger: Die komplette Hardware-Übersicht"** (463 views, like_rate 6.3%, z=8.2, and also a cmt_rate outlier at z=5.2) and **"Alexa kostet bald Geld? Zeit für ein lokales Smart Home!"** (1,199 views, like_rate 4.3%, z=5.1, also cmt_rate z=4.6) — ordinary product/setup videos with slightly-above-typical like rates on modest view counts, not a pattern that needs a special explanation.

## 5. Editorial behaviour

![SmartHomeNerd: edit history](../../figures/ch_SmartHomeNerd_edits.png)

*SmartHomeNerd: edit history.*

7 of 77 videos have more than one observed title. Of those, 1 were retitled outside any A/B rotation (a creator edit) and 6 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 6 videos had `video_variants` rotation at all. 4 videos have more than one observed description, 7 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 1 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 58.8 [55.1, 62.5] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 18.2% [10.4%, 27.3%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 0.0% [0.0%, 0.0%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 42.9% [31.2%, 54.5%] | 33.3% [32.7%, 34.0%] |

n=77 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 7,199 `video_stats` rows across 77 videos (93.5 samples/video). Days with at least one sample: 85 of 103 in this channel's tracked window (82.5% day coverage). Tier composition (at export): {'cold': 67, 'cool': 7, 'warm': 2, 'hot': 1}. `video_stats.likes` NULL rate for this channel: 8.3% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 81 of the 91 corpus-wide flagged low-coverage runs (345 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 866 fetched comment rows and 1 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[medium, likely real] 35 of 77 tracked videos (45.5%) are livestream archives, and the channel uploads at a `cadence_dormant` rate (0.45/week) — the brief asks whether that is real or a discovery artefact.** `duration_s` NULL rate is 0% for this channel (every video, including the livestream archives, has a captured duration), which argues against a parsing/classification failure; a channel that is genuinely livestream-heavy with sparse scheduled uploads is a more parsimonious read than a discovery bug, though this cannot be confirmed without inspecting `discover-channel.ts` directly.
2. **[low] Only the single top engagement-ratio outlier is an extreme small-N case; the rest are mild** — see §4. No anomaly here survives with a meaningfully large N.
3. **[low] Day coverage is 82.5%**, the lowest of this batch's flagship-adjacent channels, against a `days_in_window` of 103 — consistent with this being one of the smaller, more slowly-updating channels where hot-tier polling rarely applies (tier composition: 67 cold, 7 cool, 2 warm, 1 hot).

## 8. Kurzfassung

Smart Home Nerd ist ein kleiner Kanal (2.580 Abonnenten, 77 Videos), bei dem fast die Hälfte der Videos Livestream-Aufzeichnungen sind und selten neue Inhalte erscheinen. Die auffälligsten Kennzahlen-Ausreißer beruhen auf sehr wenigen Aufrufen (teils nur 16) und sind statistisches Rauschen, keine echten Auffälligkeiten.
