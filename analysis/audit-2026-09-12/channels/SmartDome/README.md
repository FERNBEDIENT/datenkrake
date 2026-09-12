# SmartDome — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `SmartDome` |
| channel title | Smart Dome |
| channel id | `UC8RvGxjoMXrUj5g6TTkJMEw` |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_10k_30k |
| grp_format | format_mixed |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_some |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 14,300 |
| videos tracked | 203 |
| Shorts | 92 (45.3%) |
| livestream archives | 51 (25.1%) |
| uploads per week (observed) | 1.02 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![SmartDome: uploads per month, full archive](../../figures/ch_SmartDome_archive.png)

*SmartDome: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 45.3% (corpus-wide: 32.5%).

![SmartDome: duration distribution](../../figures/ch_SmartDome_duration.png)

*SmartDome: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 203 videos: **0.655**.

![SmartDome: view CCDF and Lorenz curve](../../figures/ch_SmartDome_viewtail.png)

*SmartDome: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![SmartDome: view trajectories](../../figures/ch_SmartDome_growth.png)

*SmartDome: view trajectories.*

### View velocity and decay (`velocity`)

![SmartDome: view-rate distribution and decay](../../figures/ch_SmartDome_velocity.png)

*SmartDome: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![SmartDome: publishing weekday x hour heatmap](../../figures/ch_SmartDome_cadence.png)

*SmartDome: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.010** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.000** (corpus median 0.001).

![SmartDome: engagement ratios vs views](../../figures/ch_SmartDome_engagement.png)

*SmartDome: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `LTb8fXae2Tk` | Tschüss 2025 – Hallo 2026 \| Danke für euren Support ❤️ | 75 | cmt_rate | 0.0933 | 296.2 |
| `dZMmSiAYuP4` | Ohne HACS fehlt dir das Beste in Home Assistant! | 150 | cmt_rate | 0.0600 | 190.2 |
| `VdGoguYZf6M` | Ein persönliches Update \| Leben mit Colitis ulcerosa | 76 | cmt_rate | 0.0526 | 166.7 |
| `U0eK0kzqTJU` | Why you need Smart Home – The Legendary Way | 42 | cmt_rate | 0.0476 | 150.8 |
| `OBldWZ3ovpA` | The Future of My Channel Revealed What's Next | 46 | cmt_rate | 0.0435 | 137.6 |
| `JgYk_INMASg` | DHCP & DNS erklärt – wie dein Netzwerk wirklich funktioniert \| Netzwerk für Dummies Teil 4 | 105 | cmt_rate | 0.0286 | 90.2 |
| `JfHbMw9kDHM` | Das Teil ist viel schlauer, als es aussieht! 😺💡 \| Petgugu Smart Fountain | 154 | cmt_rate | 0.0195 | 61.3 |
| `0lIS_65N_P0` | HomeWizard im Test – steckt echte Magie im P1 Meter, der Steckdose & dem Display? | 374 | cmt_rate | 0.0187 | 58.9 |
| `n925jseGOsI` | Schlichte Zigbee Steckdose im Test – NOUS A1Z | 735 | cmt_rate | 0.0177 | 55.6 |
| `33zw46aaTnM` | Nanobanana vs. Seedream – Welches KI-Modell gewinnt in Edimakor? 🤖🎨 | 58 | cmt_rate | 0.0172 | 54.2 |

The single most extreme outlier is a personal/community post, not a product test: **"Tschüss 2025 – Hallo 2026 | Danke für euren Support ❤️"** (75 views, cmt_rate 9.3%, z=296), a year-end thank-you message. It is followed by more personal content: **"Ohne HACS fehlt dir das Beste in Home Assistant!"** (150 views, z=190), **"Ein persönliches Update | Leben mit Colitis ulcerosa"** (76 views, z=167), **"Why you need Smart Home – The Legendary Way"** (42 views, z=151), and **"The Future of My Channel Revealed What's Next"** (46 views, z=138). All five sit on tiny view counts (42-150), so each is also a small-N case — a handful of comments from the same small audience engaging with behind-the-scenes content produces both the ranking and the ratio inflation at once; read them as one pattern, not five independent anomalies. Two more-substantive entries sit further down the displayed table: **"DHCP & DNS erklärt – wie dein Netzwerk wirklich funktioniert"** (105 views, z=90) and **"HomeWizard im Test – steckt echte Magie im P1 Meter, der Steckdose & dem Display?"** (374 views, cmt_rate 1.9%, z=59 — 7 comments on 374 views, the least small-N-driven entry in the top ten). The personal-content-over-reviews pattern recurs below the displayed top ten too: **"So habe ich auf Mobbing reagiert!"** (124 views, z=51) and **"Die ehrliche Wahrheit über kleine YouTube-Kanäle | Sponsoring, Geld & Arbeit"** (271 views, z=23) both appear further down the full outlier ranking. [medium confidence] This reads as a small, loyal-core audience engaging disproportionately with personal content rather than manipulation — but every video named here also has a small enough view count that the ratio itself should be read cautiously.

## 5. Editorial behaviour

![SmartDome: edit history](../../figures/ch_SmartDome_edits.png)

*SmartDome: edit history.*

1 of 203 videos have more than one observed title. Of those, 1 were retitled outside any A/B rotation (a creator edit) and 0 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 0 videos had `video_variants` rotation at all. 6 videos have more than one observed description, 48 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 1 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 65.3 [62.9, 67.6] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 22.2% [16.3%, 28.1%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 28.6% [22.7%, 35.0%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 43.8% [37.4%, 50.2%] | 33.3% [32.7%, 34.0%] |

n=203 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 57,784 `video_stats` rows across 203 videos (284.7 samples/video). Days with at least one sample: 96 of 103 in this channel's tracked window (93.2% day coverage). Tier composition (at export): {'warm': 100, 'cold': 77, 'cool': 26}. `video_stats.likes` NULL rate for this channel: 2.1% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 81 of the 91 corpus-wide flagged low-coverage runs (345 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 512 fetched comment rows and 1 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

SmartDome has the lowest absolute comment count in this batch (512 rows) at a mid-size subscriber count (14,200) — the brief asks explicitly whether that is audience or fetch coverage:

![SmartDome: comment fetch coverage by video type](../../figures/ch_SmartDome_x_commentcoverage.png)

*SmartDome: comment fetch-coverage gap by video type and fetch date.*

It is overwhelmingly fetch coverage. 81.5% of this channel's Shorts and 23.4% of its long-form/livestream videos have never had a single comment fetched, and comment-fetch activity for the channel barely predates the final week of the observation window. The 512 figure is a floor, not a measurement, of this channel's actual comment volume.

## 7. Anomalies and open questions

1. **[high confidence, innocent] Only 512 comment rows fetched across 203 videos at 14,200 subscribers — the brief flags this as strikingly low, and the coverage figure below shows most of it is fetch coverage, not audience.** 49.75% of all videos have zero comment rows fetched; broken out by type, that is 81.5% of the channel's 92 Shorts versus 23.4% of its 111 long-form/livestream videos. The channel's comment-fetcher activity is also compressed into a handful of days near export (first real activity 2026-07-23, the bulk 2026-09-07..09-12). This is the clearest case in this batch of 'our coverage,' not 'their audience.'
2. **[medium, innocent] Almost every top engagement outlier is small-view personal/community content** rather than a review — see §4. Consistent with a channel that mixes product tests, livestreams (51, the heaviest livestream share in this batch at 25.1%), and personal vlogging, where the personal videos draw a smaller but more vocal audience.
3. **[low] `duration_s` NULL rate (45.3%) tracks the Shorts share (45.3%) almost exactly** — expected, not a data-quality finding on its own.
4. **[low] Minimal editorial churn**: 1 of 203 videos retitled outside A/B rotation, no A/B rotation observed on this channel at all.

## 8. Kurzfassung

Smart Dome ist mit 14.200 Abonnenten und dem höchsten Livestream-Anteil dieser Kanalgruppe (51 von 203 Videos, ein Viertel) ein gemischter Kanal aus Produkttests, Livestreams und persönlichen Videos. Die auffällig niedrige Kommentarzahl (nur 512 erfasste Kommentare) ist zu einem großen Teil unsere eigene, noch sehr unvollständige Datenerhebung: bei über 80% der Shorts wurde bisher überhaupt kein Kommentar abgerufen. Die auffälligsten einzelnen Kommentar-Ausreißer sind persönliche Videos (Jahresrückblick, ein Update zur eigenen Gesundheit, Gedanken zum Kanal-Sponsoring) statt Produkttests — dort scheint ein kleines, aber treues Stammpublikum überproportional zu kommentieren.
