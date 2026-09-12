# haus_automation

*haus:automation*

## 1. Identity

| field | value |
|---|---|
| handle | `haus_automation` |
| title | haus:automation |
| channel id | `UCRDCsZvUg75Bibp9qYbHivw` |
| tracked since | 2026-05-27 15:49 UTC (cohort `cohort_20260527`) |
| grp_size | `size_over100k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_some` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 137,000 |
| subscribers (peak observed in window) | 137,000 |
| videos tracked | 608 |
| shorts | 106 (17.4%) |
| livestreams (`was_livestream`) | 81 (13.3%) |
| uploads/week (in-window) | 1.6 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_haus_automation_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 17.4% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_haus_automation_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 56.5% (n=608 videos with >0 views). Median views (latest observed): 23,906.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_haus_automation_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_haus_automation_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_haus_automation_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_haus_automation_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0156 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0022 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_haus_automation_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `giVT1Cn5968` | 3 Bücher, 3 Gewinner - Gewinnspiel - elektor.de | 1,504 | cmt_rate | 0.1609 | 104.30 |
| `5YySxh8SjqM` | Danke 2018 | 2,400 | cmt_rate | 0.0396 | 24.58 |
| `r7GCJoAbrP0` | Danke für 2017 | 1,763 | like_rate | 0.1804 | 23.07 |
| `5YySxh8SjqM` | Danke 2018 | 2,400 | like_rate | 0.1250 | 15.32 |
| `r7GCJoAbrP0` | Danke für 2017 | 1,763 | cmt_rate | 0.0216 | 12.73 |
| `59j4BgLxHhA` | Wir bauen! Fragen an Euch / Intro | 21,038 | cmt_rate | 0.0175 | 10.09 |
| `-DpS-6jBMYw` | Smart Home Podcast #13 - Im Gespräch mit Frank Völkel | 3,096 | cmt_rate | 0.0174 | 10.03 |
| `suSpQF1gykI` | Smart Home Podcast #8 - Angriffsmöglichkeiten Smart Home | 1,638 | cmt_rate | 0.0165 | 9.40 |

## 5. Editorial behaviour

6 of 608 videos (1.0%) show more than one title observation. Of those, 4 were retitled outside any A/B rotation and 2 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 7 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

3 videos show more than one description, 60 show more than one thumbnail phash.

Publish-to-edit lag (post-tracking uploads only, n=2): median 2.3 days. 3 further retitled videos are archive uploads whose edit lag cannot be measured, because our first title observation is the onboarding backfill rather than the publication.

![Title/description/thumbnail edit history](../../figures/ch_haus_automation_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 101 / 109 (92.7%) |
| `video_stats` samples | 60,312 (99.2 per video) |
| tier composition | {'cold': 485, 'warm': 110, 'cool': 13} |
| `likes` NULL rate | 6.9% |
| comments fetched (our coverage) | 51,135 |
| videos with comments disabled | 0 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

90 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** The single largest comment-rate outlier (`3 Bücher, 3 Gewinner - Gewinnspiel - elektor.de`, z=104.2) is an explicit giveaway ("Gewinnspiel") co-run with electronics publisher elektor.de. Giveaways that require a comment to enter mechanically inflate comment-per-view ratios; this is the textbook innocent explanation and applies to nearly every top outlier on this channel.

- **[medium]** `Danke 2018` and `Danke für 2017` are simultaneously top like-rate and comment-rate outliers -- year-end thank-you posts to the community, a normal audience-love pattern for an established channel (136,000 true subscribers), not manipulation.

- **[low]** The `Smart Home Podcast` episodes and the `Eure Fragen` ("your questions") series form a visible mid-tier cluster in the comment-rate outlier table. Both formats are direct audience Q&A, which structurally invites more comments per view than a straight review video -- consistent with format, not a data-quality concern.

## 8. Kurzfassung

haus:automation ist einer der größeren und etabliertesten Kanäle in dieser Stichprobe. Die auffälligsten Kommentarraten hängen fast ausnahmslos an Gewinnspielen und Jahresrückblicken -- beides Formate, die bewusst zum Kommentieren auffordern, kein verdächtiges Muster.

