# verdrahtet

*verdrahtet*

## 1. Identity

| field | value |
|---|---|
| handle | `verdrahtet` |
| title | verdrahtet |
| channel id | `UCYh0OOdITnYFgkO_vjuvupA` |
| tracked since | 2026-05-25 20:05 UTC (cohort `cohort_20260525`) |
| grp_size | `size_30k_100k` |
| grp_format | `format_longform` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_some` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 71,300 |
| subscribers (peak observed in window) | 71,300 |
| videos tracked | 694 |
| shorts | 59 (8.5%) |
| livestreams (`was_livestream`) | 39 (5.6%) |
| uploads/week (in-window) | 1.3 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_verdrahtet_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 8.5% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_verdrahtet_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 57.3% (n=677 videos with >0 views). Median views (latest observed): 11,642.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_verdrahtet_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_verdrahtet_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_verdrahtet_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_verdrahtet_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0181 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0016 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_verdrahtet_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `EzzhnDrhkRI` | elektor Gewinnspiel! IoT Buch und Arduino Starter Set! | 827 | cmt_rate | 0.0798 | 55.24 |
| `7s-qkxJDeV8` | Gewinnspiel zu Weihnachten | 1,481 | cmt_rate | 0.0344 | 23.19 |
| `wAdnfQGdZSE` | GEWINNSPIEL! | 1,118 | cmt_rate | 0.0197 | 12.77 |
| `Hv7Jjr8ARAs` | Werde verdrahtet Kanalmitglied! \| verdrahtet.info [4K] | 2,638 | cmt_rate | 0.0167 | 10.65 |
| `lZIMtSgl98g` | Fragdrahtet #4 - Instagram spezial \| verdrahtet.info [4K] | 1,350 | cmt_rate | 0.0133 | 8.29 |
| `e3NPiWs5jSY` | 10.000 !!!! DANKE!!!! | 1,092 | cmt_rate | 0.0128 | 7.93 |
| `S62heeBQT0g` | Smart Home Podcast #2 - Vorstellung von Matthias | 3,031 | cmt_rate | 0.0122 | 7.49 |
| `KddJgPyd4l4` | Smart Home Podcast #7 - Cloud Dienste - Fluch oder Segen? | 1,248 | cmt_rate | 0.0120 | 7.36 |

## 5. Editorial behaviour

37 of 694 videos (5.3%) show more than one title observation. Of those, 34 were retitled outside any A/B rotation and 3 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 5 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

6 videos show more than one description, 42 show more than one thumbnail phash.

Publish-to-edit lag (post-tracking uploads only, n=1): median 0.0 days. 33 further retitled videos are archive uploads whose edit lag cannot be measured, because our first title observation is the onboarding backfill rather than the publication.

34 of the 37 retitled videos are archive uploads (published before tracking began on 2026-05-25), so their true publish-to-edit lag is unobservable by construction -- only 1 title change on a post-tracking video has a measurable lag, and it is 0.014 days (about 20 minutes), too small a sample to characterise this channel's editing rhythm.

![Title/description/thumbnail edit history](../../figures/ch_verdrahtet_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 103 / 111 (92.8%) |
| `video_stats` samples | 56,487 (81.4 per video) |
| tier composition | {'cold': 602, 'warm': 66, 'cool': 24, 'hot': 2} |
| `likes` NULL rate | 16.1% |
| comments fetched (our coverage) | 22,414 |
| videos with comments disabled | 20 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

91 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** Outliers are dominated by giveaways (`elektor Gewinnspiel! IoT Buch und Arduino Starter Set!`, z=55.4; `Gewinnspiel zu Weihnachten`, z=23.2; `GEWINNSPIEL!`, z=12.8) and a channel-membership call to action (`Werde verdrahtet Kanalmitglied!`, z=10.7) plus a subscriber-milestone post (`10.000 !!!! DANKE!!!!`, z=7.9). All are comment-rate outliers with a structural, innocent driver: contest entry, a membership pitch, and a celebration post all explicitly ask viewers to engage.

- **[low]** 37 of 694 videos (5.3%) show more than one title observation, on the higher end for this batch, but almost all of it is unmeasurable archive backfill rather than active editing (see edits note above).

## 8. Kurzfassung

Bei verdrahtet sind praktisch alle auffälligen Kommentarraten auf Gewinnspiele, einen Mitglied-werden-Aufruf oder ein Abonnenten-Jubiläum zurückzuführen -- also genau die Videos, bei denen ein Kommentar aktiv gefordert wird.

