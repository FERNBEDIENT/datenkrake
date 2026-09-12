# smartrev

*smartrev*

## 1. Identity

| field | value |
|---|---|
| handle | `smartrev` |
| title | smartrev |
| channel id | `UCNvXHh8fiVdYo4NkbHph-9w` |
| tracked since | 2026-05-25 20:05 UTC (cohort `cohort_20260525`) |
| grp_size | `size_10k_30k` |
| grp_format | `format_longform` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_rare` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 24,300 |
| subscribers (peak observed in window) | 24,300 |
| videos tracked | 725 |
| shorts | 68 (9.4%) |
| livestreams (`was_livestream`) | 13 (1.8%) |
| uploads/week (in-window) | 1.4 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_smartrev_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 9.2% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_smartrev_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 51.9% (n=722 videos with >0 views). Median views (latest observed): 4,729.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_smartrev_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_smartrev_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_smartrev_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_smartrev_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0335 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0023 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_smartrev_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `UC6I91T1Qfw` | News KW50: Pamu Slide im Test / Mega-Gewinn / UniFi 6 Lite  Essentials - Lichterkette über Conbee / | 971 | cmt_rate | 0.1133 | 62.23 |
| `pF9gNp21zP4` | 😍 Deine Smarthome News + Endspurt mit #gewinnspiel und Kanalausblick^^  Neue Thread / Matter Geräte. | 2,240 | cmt_rate | 0.0772 | 42.01 |
| `0QBVjpiIXrs` | Verlosung 20k Special + endlich Tedee Fingerabdruck, Home Assistant Gesten, Eltako Matter + EnOcean | 3,131 | cmt_rate | 0.0485 | 25.92 |
| `tSrZ1scLqWU` | News KW 42: Google Event, Amazon News, Wifi Button und mehr | 667 | cmt_rate | 0.0345 | 18.03 |
| `JZhBTKRnu-8` | 10k Special - Roomtour und Gewinnspiel - danke an alle Unterstützer 🥰 | 1,914 | cmt_rate | 0.0324 | 16.86 |
| `GYDTGOHLJqE` | Reolink Argus 2 + Solar - 19€ geschenkt im Frühlingssale | 423 | cmt_rate | 0.0284 | 14.60 |
| `E-dticG55jc` | Die Switchbot Familie und für dich zu gewinnen! Überraschende Features haben mich umgehauen | 1,411 | cmt_rate | 0.0276 | 14.19 |
| `4WSo3inVMxY` | Meine smarten Top5 im Primeday und absolut geniale Verlosung warten auf dich! | 4,919 | cmt_rate | 0.0260 | 13.28 |

## 5. Editorial behaviour

34 of 725 videos (4.7%) show more than one title observation. Of those, 30 were retitled outside any A/B rotation and 4 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 6 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

5 videos show more than one description, 49 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 30 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_smartrev_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 103 / 111 (92.8%) |
| `video_stats` samples | 60,123 (82.9 per video) |
| tier composition | {'cold': 624, 'warm': 72, 'cool': 29} |
| `likes` NULL rate | 17.2% |
| comments fetched (our coverage) | 13,017 |
| videos with comments disabled | 6 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

91 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** Weekly news round-ups and giveaways dominate the comment-rate outliers (`News KW50: ...Mega-Gewinn...`, z=62.3; `...#gewinnspiel...`, z=42.1; `Verlosung 20k Special...`, z=26.0; `10k Special - Roomtour und Gewinnspiel`, z=16.9; `Givaway [sic] + im Test der Zemismart...`, z=11.0; `Tint...günstig bei Aldi + Gewinnspiel`, z=10.6) -- the same giveaway pattern seen across most of this batch.

- **[medium]** One outlier is not a giveaway: `Kurzes Statement was los ist | Bin ich verschollen? Geht's mir gut?` ("quick statement on what's going on, have I disappeared, am I okay?", z=10.5) is a personal check-in video after an apparent posting gap. Direct-to-camera "where have I been" videos reliably draw concerned comments from a channel's regulars -- a distinct, equally innocent driver from the giveaway pattern, worth calling out separately since it is not contest-related.

## 8. Kurzfassung

Bei smartrev treiben vor allem wöchentliche News-Formate mit Gewinnspiel-Aktionen die Kommentarrate nach oben. Ein Ausreißer ist ein persönliches Lebenszeichen-Video nach einer Pause -- auch das ein normales, nicht verdächtiges Muster.

