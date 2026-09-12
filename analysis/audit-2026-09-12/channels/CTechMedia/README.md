# CTechMedia

`CTechMedia` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `CTechMedia` |
| Title (verbatim) | CTech&Media |
| Channel id | `UCoOZ8x60iJYz8aqpKZJ5Mkw` |
| Tracked since | 2026-05-25 20:05 UTC |
| Onboarding cohort | `cohort_20260525` |
| Group: size (`grp_size`) | `size_10k_30k` |
| Group: format (`grp_format`) | `format_longform` |
| Group: cadence (`grp_cadence`) | `cadence_weekly` |
| Group: livestream intensity (`grp_livestream`) | `stream_rare` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_light` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260525` |
| Subscribers (latest observed) | 19,800 |
| Videos tracked | 673 |
| Shorts | 12 (1.8%) |
| Livestream archives | 1 (0.1%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![CTechMedia: uploads per month over the full archive](../../figures/ch_CTechMedia_archive.png)

*CTechMedia: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 0.3% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![CTechMedia: video-duration distribution](../../figures/ch_CTechMedia_duration.png)

*CTechMedia: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 672 videos with >0 observed views: **0.735**.

![CTechMedia: view tail (CCDF) and Lorenz curve](../../figures/ch_CTechMedia_viewtail.png)

*CTechMedia: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![CTechMedia: view trajectories of the most-sampled videos](../../figures/ch_CTechMedia_growth.png)

*CTechMedia: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![CTechMedia: view-rate distribution and decay shape](../../figures/ch_CTechMedia_velocity.png)

*CTechMedia: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![CTechMedia: publishing weekday x hour heatmap](../../figures/ch_CTechMedia_cadence.png)

*CTechMedia: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **1.74%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.25%** (corpus median 0.13%).

![CTechMedia: engagement ratios vs views](../../figures/ch_CTechMedia_engagement.png)

*CTechMedia: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `nDqiBiEkRaA` | CTech Snowboard Trip #08 \| Die Rückfahrt \| German \| FullHD | 43 | cmt_rate | 0.1628 | 43.30 |
| `AiFYnx7dUTE` | CTech Snowboard Trip #07 \| Der letzte Tag auf der Piste \| German \| FullHD | 71 | cmt_rate | 0.1127 | 29.76 |
| `Z9NJMvttv_g` | GAMING PC 2016 \| BATTLEFIELD 1 READY \|  CINEMATIC \| 4K \| CTechTV | 135 | cmt_rate | 0.1111 | 29.34 |
| `0DyYfkjVboQ` | 10 DINGE DIE MICH AN AKTUELLEN HANDYS NERVEN \| German \| FullHD \| CTechTV | 153 | cmt_rate | 0.0850 | 22.28 |
| `PiFFaRZG0Sg` | Das war die CEBIT 2018 | 63 | cmt_rate | 0.0794 | 20.76 |
| `1MEuWorWUwk` | MacBook Pro 2016 mit Touch Bar und Touch ID \| Zusammenfassung | 368 | cmt_rate | 0.0788 | 20.61 |
| `Hh4M0lO-OGY` | Keynote 2016 \| iPhone 7 & 7 Plus \| Apple Watch Series 2 \| IOS 10 & Watch OS 3 | 117 | cmt_rate | 0.0769 | 20.10 |
| `Wh66rqVdywo` | Wann kommt endlich 4K !!111elf \| #FragCTech \| CTechTV \| 4K \| UHD | 171 | cmt_rate | 0.0760 | 19.86 |
| `8nrW_5bxB7M` | HONOR 5X UNBOXING UND EINRICHTUNG \| German \| CTechTV | 121 | cmt_rate | 0.0744 | 19.42 |
| `mcINMf79UKs` | 2016 war einfach .... Perfekt | 111 | cmt_rate | 0.0721 | 18.79 |
| `Q08Or6-Tk7M` | ES REICHT ! - Die Kanalveränderung | 207 | cmt_rate | 0.0676 | 17.59 |
| `8MtdCl-ni6g` | Shou tv auf IOS 8.3 & 8.4 Installieren Update Teil 5 \| German \| HD \| CTechTV | 286 | cmt_rate | 0.0664 | 17.27 |
| `FD-DbcrcvZk` | 10k Special: Verlosung & Dank an die beste Community! 🎁❤️ | 530 | cmt_rate | 0.0660 | 17.16 |
| `pI7A1wQtzlo` | CTech Snowboard Trip #05 \| Nebeltag \| German \| FullHD | 31 | cmt_rate | 0.0645 | 16.75 |
| `Oj7-S2SdSKw` | 3 Gründe für ein iOS 10 / macOS Sierra Update \| CTechTV \| 4K | 80 | cmt_rate | 0.0625 | 16.21 |

_113 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![CTechMedia: title/description/thumbnail edit history](../../figures/ch_CTechMedia_edits.png)

*CTechMedia: title/description/thumbnail edit history*


46 of 673 videos have more than one recorded title: 30 were re-titled outside any A/B rotation (a real creator edit), 16 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 16 videos total show YouTube A/B variant rotation. 5 videos have more than one recorded description, 23 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 30 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 56.8 (95% CI 55.5-58.1) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 36.1% (95% CI 32.7%-40.1%) | 30.0% |
| share with an emoji | 10.0% (95% CI 7.7%-12.3%) | 10.3% |
| share with "!" | 20.8% (95% CI 17.7%-23.9%) | 21.2% |
| share with "?" | 14.0% (95% CI 11.4%-16.5%) | 15.3% |
| share with a #hashtag | 3.1% (95% CI 1.9%-4.6%) | 15.7% |

n=673 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 102 of 111 in this channel's tracked window (91.9% day coverage).
- Samples per video: 46.4 (31,213 `video_stats` rows across 673 videos).
- `likes` NULL rate: 31.0% (`/next` fetch failures, not zero likes).
- Tier composition: cold=642, cool=21, warm=10.
- Comments fetched (our coverage, not YouTube's counter): 9,718 rows across the channel's videos; 17 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 90 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. The highest view-concentration (Gini 0.734) and likes-NULL rate (31.0%) in this batch** — confidence: medium

673 tracked videos going back to a much older „CTechTV“ era (titles like „iOS 7 Downgrade“, „GamesCom“-era content) produce the most unequal view distribution of the twelve channels and the highest share of missing likes observations. Both point the same direction: this is the channel in this batch with the largest, oldest long-tail archive, where per-video sampling and `/next` success are least consistent.

**2. Outlier table is almost entirely a small-view-count artefact, not an engagement signal** — confidence: high

Every one of the top ~50 outliers by |z| has under a few hundred views (e.g. „CTech Snowboard Trip #08...“ at 43 views, cmt_rate z=42.3). With views this low, a handful of comments or likes swings the ratio enormously — exactly the „8 views, 2 likes = 25% like rate and means nothing“ pattern flagged in the audit brief. None of these should be read as evidence of unusual engagement.

**3. Only one livestream in the whole tracked catalogue** — confidence: high

1 of 673 videos (0.15%) is a livestream archive, the lowest livestream share in this batch — CTechMedia is a near-pure long-form upload channel.

## 8. Kurzfassung (German)

CTech&Media hat mit 673 erfassten Videos das ungleichste Aufrufe-Muster in dieser Kanal-Gruppe: wenige Videos machen einen Großteil aller Aufrufe aus, viele ältere Videos aus der „CTechTV“-Ära haben nur wenige Dutzend bis wenige Hundert Aufrufe. Fast alle auffälligen Kommentar- und Like-Raten stammen aus genau diesen kleinen Videos — bei so wenigen Aufrufen kippt die Rate schon durch ein, zwei Kommentare extrem, das ist ein Rechenartefakt und kein echtes Engagement-Signal.
