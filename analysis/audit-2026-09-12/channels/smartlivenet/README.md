# smartlivenet

*Smart-Live*

## 1. Identity

| field | value |
|---|---|
| handle | `smartlivenet` |
| title | Smart-Live |
| channel id | `UC9rJWdu8-jyyxo73DPevpKg` |
| tracked since | 2026-05-25 20:05 UTC (cohort `cohort_20260525`) |
| grp_size | `size_10k_30k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_heavy` |
| grp_sponsor | `sponsor_light` |
| subscribers (latest observed, 2026-09-12) | 26,600 |
| subscribers (peak observed in window) | 26,600 |
| videos tracked | 416 |
| shorts | 76 (18.3%) |
| livestreams (`was_livestream`) | 114 (27.4%) |
| uploads/week (in-window) | 0.8 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_smartlivenet_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 18.3% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_smartlivenet_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 59.4% (n=416 videos with >0 views). Median views (latest observed): 6,498.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_smartlivenet_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_smartlivenet_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_smartlivenet_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_smartlivenet_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0151 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0025 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_smartlivenet_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `2QwTyxcXaKY` | 1000 Abonnenten Danke schön und Gewinnspiel! | 128 | cmt_rate | 0.3750 | 150.88 |
| `NkagAsAts3w` | 5000 Abo Gewinnspiel mit fetten Preisen!!! - Danke schön!!! | 295 | cmt_rate | 0.2034 | 81.37 |
| `SEkL63FU1UA` | 2000 Abo Verlosung YI Dome U Kamera Pro 3 MP und SwitchBot Farb LED e27 mit Musik Mode | 152 | cmt_rate | 0.1184 | 46.95 |
| `bxDfqmy10BA` | 10.000 Abonnenten -  Dieses persönliche Dankeschön richtet sich an Dich! | 435 | cmt_rate | 0.1080 | 42.75 |
| `pkoz1xhJxQs` | Jahresrückblick 2024 @smartlivenet - Guten Rutsch! - Bleibt gesund 🫶 | 494 | like_rate | 0.1802 | 14.87 |
| `GUGn6Z2Qn30` | Home Assistant Release 2025.6 - Alle Neuerungen im Detail! | 3,366 | cmt_rate | 0.0348 | 13.07 |
| `2QwTyxcXaKY` | 1000 Abonnenten Danke schön und Gewinnspiel! | 128 | like_rate | 0.1562 | 12.71 |
| `bxDfqmy10BA` | 10.000 Abonnenten -  Dieses persönliche Dankeschön richtet sich an Dich! | 435 | like_rate | 0.1540 | 12.51 |

## 5. Editorial behaviour

35 of 416 videos (8.4%) show more than one title observation. Of those, 33 were retitled outside any A/B rotation and 2 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 3 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

5 videos show more than one description, 38 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 33 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_smartlivenet_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 102 / 111 (91.9%) |
| `video_stats` samples | 52,641 (126.5 per video) |
| tier composition | {'cold': 318, 'warm': 82, 'cool': 16} |
| `likes` NULL rate | 10.3% |
| comments fetched (our coverage) | 13,622 |
| videos with comments disabled | 1 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

91 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** This channel visibly throws a party at every subscriber milestone: five of the top outliers are separate milestone giveaways -- `1000 Abonnenten Danke schön und Gewinnspiel!` (z=151.1, the single highest comment-rate z in this batch), `5000 Abo Gewinnspiel mit fetten Preisen!!!`, `2000 Abo Verlosung...`, `10.000 Abonnenten - ...persönliche Dankeschön...`, and the drawing follow-up `Auslosung GewinnerIn anlässlich des Gewinnspiels zu den 1000 Abonnenten`. High confidence this is a channel tradition (a giveaway at 1k/2k/5k/10k subscribers), not manipulation -- it is a kiosk-worthy fact on its own.

- **[medium]** Livestream share is 27.4% (114 of 416 videos), the second highest in this batch after carstensworld and smarthuette. This inflates the duration-NULL rate (18.3%, in line with the missing-livestream-share) and means the `growth`/`velocity` figures mix upload trajectories with livestream-VOD trajectories, which typically front-load most of their views during the live broadcast itself -- before our polling can catch the rise. `[speculative]`: no separate livestream-vs-upload decay curve was fit for this report.

## 8. Kurzfassung

Smart-Live feiert sichtbar jeden Abonnenten-Meilenstein mit einem eigenen Gewinnspiel-Video -- 1.000, 2.000, 5.000 und 10.000 Abonnenten haben jeweils ein eigenes Dankeschön- und Verlosungsvideo bekommen, gut erkennbar an den höchsten Kommentarraten des ganzen Kanals. Über ein Viertel der Videos sind aufgezeichnete Livestreams, was Dauer- und Aufrufstatistiken gegenüber reinen Upload-Kanälen verzerrt.

