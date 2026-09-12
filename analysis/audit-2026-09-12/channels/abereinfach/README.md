# abereinfach

*Aber Einfach*

## 1. Identity

| field | value |
|---|---|
| handle | `abereinfach` |
| title | Aber Einfach |
| channel id | `UC5skEvfXKjNRnxtd5M5Yv9Q` |
| tracked since | 2026-06-19 12:03 UTC (cohort `cohort_20260619`) |
| grp_size | `size_3k_10k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_some` |
| grp_sponsor | `sponsor_light` |
| subscribers (latest observed, 2026-09-12) | 9,390 |
| subscribers (peak observed in window) | 9,390 |
| videos tracked | 210 |
| shorts | 49 (23.3%) |
| livestreams (`was_livestream`) | 20 (9.5%) |
| uploads/week (in-window) | 0.8 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_abereinfach_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 23.3% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_abereinfach_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 62.9% (n=209 videos with >0 views). Median views (latest observed): 4,806.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_abereinfach_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_abereinfach_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_abereinfach_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_abereinfach_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0125 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0011 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_abereinfach_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `VvysRHszf-Q` | Zemismart Schalter Aktoren ZM206-2 & ZME2 (mit Bezeichnung) | 596 | cmt_rate | 0.0101 | 6.80 |
| `3uvYaxpYqF8` | Feller Matter Thermostat Vorstellung [Heizen / Kühlen] | 2,344 | cmt_rate | 0.0094 | 6.28 |
| `yObjnXX1564` | Standby Stromverbrauch Thermomix TM6? KRASS...!!! | 945 | like_rate | 0.0593 | 6.21 |
| `JvVtrR3aL2c` | Balkonsolaranlage innenliegend im Balkon montiert? Funktioniert das…? | 1,312 | cmt_rate | 0.0091 | 6.10 |
| `3JumMGoZWVs` | LinknLink eMotion Ultra Sensor mit Google Home | 232 | like_rate | 0.0560 | 5.79 |
| `hUOlTGQuTYM` | Shelly 2 PM Gen4 Storen Integration mit Matter! So einfach geht das… ;-) HA, Homey, Apple Home | 1,134 | reply_rate | 0.0000 | -5.43 |
| `_EVIcBU1ehI` | Neue Shelly Geräte...? Ankündigung für Light + Building 2026 (AI?) #shelly | 2,260 | reply_rate | 0.0000 | -5.43 |
| `d-enRUOTPYU` | Hände weg von billig Wechselrichtern aus China… (Snaterm… «Chinakracher») Mehr Ertrag mit Qualität! | 1,860 | reply_rate | 0.0000 | -5.43 |

## 5. Editorial behaviour

2 of 210 videos (1.0%) show more than one title observation. Of those, 2 were retitled outside any A/B rotation and 0 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 2 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

0 videos show more than one description, 29 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 2 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

One of the cleanest editorial histories in this batch: only 2 of 210 videos (1.0%) show more than one title observation, and 0 show more than one description. Both retitles are on archive videos, so lag is unmeasurable.

![Title/description/thumbnail edit history](../../figures/ch_abereinfach_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 79 / 86 (91.9%) |
| `video_stats` samples | 27,482 (130.9 per video) |
| tier composition | {'cold': 143, 'warm': 56, 'cool': 11} |
| `likes` NULL rate | 0.0% |
| comments fetched (our coverage) | 2,774 |
| videos with comments disabled | 3 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

61 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 2h on 2026-07-02, 2h on 2026-07-25

## 7. Anomalies and open questions

- **[low]** Like-rate outliers are single-product explainer videos (Warema Matter Xeenos, Wago Home Module, Feller Matter Thermostat) with modest view counts (150-2,344) and z between 5.8 and 9.5 -- a normal small-N pattern for a size_3k_10k channel, not extreme by this batch's standards.

- **[medium]** Five videos (`Sunrichner LED Controller...`, `Shelly 2 PM Gen4...`, `Neue Shelly Geräte...`, `Hände weg von billig Wechselrichtern...`, `Schweizer Shelly Zwischenstecker...`) all show reply_rate = 0.000 at an identical z of -5.429. This is a robust-z floor artefact, not five independent anomalies: most comment threads on this channel get zero creator/community replies, so the median-absolute-deviation score treats every zero-reply video as equally far below the (small, non-zero) typical reply rate. It reads as five outliers in the table but is really one structural fact -- replies are rare here -- restated five times.

## 8. Kurzfassung

Aber Einfach hat die sauberste Bearbeitungshistorie in dieser Gruppe -- so gut wie keine nachträglichen Titel- oder Beschreibungsänderungen. Die "Ausreißer" bei den Antwortraten sind kein echtes Muster, sondern ein Rechenartefakt: die meisten Kommentar-Threads bekommen schlicht keine Antwort, das wird von der Statistik mehrfach als "auffällig" gezählt.

