# Smartzeug

*Smartzeug*

## 1. Identity

| field | value |
|---|---|
| handle | `Smartzeug` |
| title | Smartzeug |
| channel id | `UC9GhECy9pXpEnzedm_w07wA` |
| tracked since | 2026-05-25 20:05 UTC (cohort `cohort_20260525`) |
| grp_size | `size_30k_100k` |
| grp_format | `format_longform` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_rare` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 39,500 |
| subscribers (peak observed in window) | 39,500 |
| videos tracked | 294 |
| shorts | 40 (13.6%) |
| livestreams (`was_livestream`) | 7 (2.4%) |
| uploads/week (in-window) | 1.4 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_Smartzeug_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 13.6% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_Smartzeug_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 61.5% (n=294 videos with >0 views). Median views (latest observed): 9,209.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_Smartzeug_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_Smartzeug_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_Smartzeug_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_Smartzeug_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0216 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0042 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_Smartzeug_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `NutX84-2tHY` | Smartzeug-Kanal 1000 Abo Special & Gewinnspiel | 406 | cmt_rate | 0.0764 | 19.63 |
| `DnchQigeqjo` | Ich spende Spiele und Möbel an das Jugend- und Familienzentrum (JUFAZ) | 450 | cmt_rate | 0.0578 | 14.57 |
| `I3yb0ZvfkSc` | Recap 2025 - Dankeschön, Forum, YouTube, Anschuldigungen & Ausblick 2026 | 1,030 | cmt_rate | 0.0534 | 13.38 |
| `wGrFsOOG4oY` | Jahresrückblick 2024 - Hintergrundinfos zum Forum, Familie, YouTube Kollegen und Pläne in 2025 | 609 | cmt_rate | 0.0476 | 11.81 |
| `1-SOTlUC6bY` | Home Assistant 2022.8 - Alles rund um das Update | 502 | cmt_rate | 0.0438 | 10.78 |
| `FWOCY4gld-8` | Smartzeug Verlosung 3x Anker Powerbanks | 460 | cmt_rate | 0.0370 | 8.91 |
| `L_kqQ4V4h3o` | Telefonat mit Gewinner, Wintervorbereitung, Unordnung - Smartzeug Vlog | 206 | cmt_rate | 0.0291 | 6.78 |
| `I3yb0ZvfkSc` | Recap 2025 - Dankeschön, Forum, YouTube, Anschuldigungen & Ausblick 2026 | 1,030 | like_rate | 0.1427 | 6.64 |

## 5. Editorial behaviour

27 of 294 videos (9.2%) show more than one title observation. Of those, 17 were retitled outside any A/B rotation and 10 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 13 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

3 videos show more than one description, 31 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 17 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_Smartzeug_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 103 / 111 (92.8%) |
| `video_stats` samples | 37,370 (127.1 per video) |
| tier composition | {'cold': 227, 'warm': 46, 'cool': 19, 'hot': 2} |
| `likes` NULL rate | 17.3% |
| comments fetched (our coverage) | 20,210 |
| videos with comments disabled | 4 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

91 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** The outlier table is a near-complete list of community/celebration posts: a 1,000-subscriber giveaway (`Smartzeug-Kanal 1000 Abo Special & Gewinnspiel`, z=19.4), a charity-donation vlog (`Ich spende Spiele und Möbel an das Jugend- und Familienzentrum (JUFAZ)`, z=14.4), two year-in-review recaps, and a powerbank giveaway (`Smartzeug Verlosung 3x Anker Powerbanks`, z=8.8). Consistent giveaway/community-post pattern, high confidence this is normal audience behaviour rather than anything suspicious.

- **[low]** 27 of 294 videos (9.2%) show more than one title, the highest multi-title share of the size_30k_100k channels in this batch, split almost evenly between plain re-edits (17) and A/B-rotated videos that also picked up a title change (10). The lag distribution has 0 measurable points (`edit_median_lag_days` is NaN) -- every retitled video here is an archive video, so publish-to-edit lag cannot be computed at all for this channel.

## 8. Kurzfassung

Bei Smartzeug drehen sich die auffälligsten Kommentar-Videos um Gewinnspiele, einen Spenden-Vlog und Jahresrückblicke -- ein Kanal mit sichtbar aktiver Community, kein Anomaliebefund.

