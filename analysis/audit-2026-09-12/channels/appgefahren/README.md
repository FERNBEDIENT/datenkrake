# appgefahren

*appgefahren*

## 1. Identity

| field | value |
|---|---|
| handle | `appgefahren` |
| title | appgefahren |
| channel id | `UCgqVMEUtOJTby0udjMA_PYA` |
| tracked since | 2026-05-27 15:49 UTC (cohort `cohort_20260527`) |
| grp_size | `size_10k_30k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_frequent` |
| grp_livestream | `stream_rare` |
| grp_sponsor | `sponsor_light` |
| subscribers (latest observed, 2026-09-12) | 16,800 |
| subscribers (peak observed in window) | 16,800 |
| videos tracked | 1,998 |
| shorts | 434 (21.7%) |
| livestreams (`was_livestream`) | 28 (1.4%) |
| uploads/week (in-window) | 5.5 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_appgefahren_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 17.6% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_appgefahren_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 72.1% (n=1,998 videos with >0 views). Median views (latest observed): 2,614.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_appgefahren_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_appgefahren_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_appgefahren_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_appgefahren_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0035 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0002 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_appgefahren_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `mQ3gussTNZg` | Preise für mehr als 10.000€ im appgefahren Adventskalender | 2,080 | cmt_rate | 0.0615 | 177.12 |
| `5QZChcTVBzA` | Das große Weihnachts-Gewinnspiel von Hueblog.de | 3,334 | cmt_rate | 0.0378 | 108.52 |
| `bKu5h0kYMOk` | Die große Hueblog-Geburtstagsparty mit Gewinnspiel | 841 | cmt_rate | 0.0250 | 71.47 |
| `p3NKJjPINoU` | Wir verlosen drei iPad Air! | 1,442 | cmt_rate | 0.0208 | 59.43 |
| `ssfcukC3Lx8` | Unser Adventskalender wird dieses Jahr grandios | 369 | cmt_rate | 0.0163 | 46.30 |
| `Hw8aPOnyn14` | Dreo AC515S/AC516S \| TEST \| Mobile Klimaanlage gegen die Sommerhitze! | 2,027 | cmt_rate | 0.0158 | 44.94 |
| `w0ox5fI6GWc` | Amegat Powerbank PBQ1020 \| TEST \| Viel Power und besonders flach! | 502 | cmt_rate | 0.0120 | 33.86 |
| `gpTquT9qdG4` | Baseus Bowie MC2 \| TEST \| Die besten Clip-on-Kopfhörer 2026? | 500 | cmt_rate | 0.0100 | 28.22 |

## 5. Editorial behaviour

17 of 1,998 videos (0.9%) show more than one title observation. Of those, 4 were retitled outside any A/B rotation and 13 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 13 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

4 videos show more than one description, 155 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 4 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_appgefahren_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 102 / 109 (93.6%) |
| `video_stats` samples | 185,637 (92.9 per video) |
| tier composition | {'cold': 1614, 'warm': 360, 'cool': 23, 'hot': 1} |
| `likes` NULL rate | 5.7% |
| comments fetched (our coverage) | 8,503 |
| videos with comments disabled | 13 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

90 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[medium]** Three of the twelve loudest comment-rate outliers explicitly carry the `Hueblog` name (`Das große Weihnachts-Gewinnspiel von Hueblog.de`, z=108.2; `Die große Hueblog-Geburtstagsparty mit Gewinnspiel`, z=71.2; `Hueblog Weihnachtsgruß mit Gewinnspiel`, z=25.7), alongside appgefahren's own advent-calendar giveaway (`Preise für mehr als 10.000€ im appgefahren Adventskalender`, z=176.5, the single largest z of any video in this batch). This suggests appgefahren's YouTube channel carries content for more than one editorial brand (a general app-news identity plus a Philips-Hue-focused sub-brand). `[speculative]` on the exact publisher relationship -- this report only observes the naming pattern in the data, not an organisational chart.

- **[medium]** appgefahren has 1,998 videos against 16,800 true subscribers (ratio 0.119). Checked against all 47 channels: this is the 4th-highest video-count-to-subscriber ratio in the whole corpus, behind smarthuette, pixeledi and the 12-video FERN.BEDIENT -- so it is not literally the corpus maximum, but among channels with more than 500 videos it is by far the most extreme. The driver is publishing frequency (5.5 uploads/week sustained across the whole tracked window) and a short median runtime (293s, under 5 minutes) rather than a Shorts-dominant catalog -- Shorts are only 21.7% of the archive.

- **[low]** TEST-branded product reviews with small view counts (`Dreo AC515S/AC516S | TEST...`, 2,027 views; `Amegat Powerbank PBQ1020 | TEST...`, 502 views) inflate comment-rate ratios the same way as on TippsTestsNews -- a small-N artefact, not a signal.

## 8. Kurzfassung

appgefahren veröffentlicht fast 2.000 Videos bei nur rund 16.800 Abonnenten -- damit gehört der Kanal zu den vier Kanälen mit dem höchsten Verhältnis von Videoanzahl zu Abonnentenzahl im gesamten Datensatz, und mit Abstand zum aktivsten unter den größeren Kanälen (rund 5,5 Uploads pro Woche). Mehrere Gewinnspiel-Videos tragen den Namen "Hueblog" -- ein Hinweis, dass unter diesem einen YouTube-Kanal offenbar mehr als eine redaktionelle Marke läuft.

