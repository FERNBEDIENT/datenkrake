# smarterathome

`smarterathome` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `smarterathome` |
| Title (verbatim) | SmarterAtHome |
| Channel id | `UCrtm7z0VFSjLSMMgjHTOcGA` |
| Tracked since | 2026-06-02 14:35 UTC |
| Onboarding cohort | `cohort_20260602` |
| Group: size (`grp_size`) | `size_3k_10k` |
| Group: format (`grp_format`) | `format_longform` |
| Group: cadence (`grp_cadence`) | `cadence_dormant` |
| Group: livestream intensity (`grp_livestream`) | `stream_heavy` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_unknown` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260602` |
| Subscribers (latest observed) | 6,580 |
| Videos tracked | 82 |
| Shorts | 5 (6.1%) |
| Livestream archives | 66 (80.5%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![smarterathome: uploads per month over the full archive](../../figures/ch_smarterathome_archive.png)

*smarterathome: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 6.1% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![smarterathome: video-duration distribution](../../figures/ch_smarterathome_duration.png)

*smarterathome: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 82 videos with >0 observed views: **0.661**.

![smarterathome: view tail (CCDF) and Lorenz curve](../../figures/ch_smarterathome_viewtail.png)

*smarterathome: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![smarterathome: view trajectories of the most-sampled videos](../../figures/ch_smarterathome_growth.png)

*smarterathome: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![smarterathome: view-rate distribution and decay shape](../../figures/ch_smarterathome_velocity.png)

*smarterathome: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![smarterathome: publishing weekday x hour heatmap](../../figures/ch_smarterathome_cadence.png)

*smarterathome: publishing weekday x hour heatmap*


### Extra: livestream archives vs. regular uploads

Added for this channel because the audit brief specifically asked whether the livestream share drives the headline view numbers.

![smarterathome: livestream vs. upload median views](../../figures/ch_smarterathome_x_livestream_split.png)

*smarterathome: median views, livestream archives vs. regular uploads*

## 4. Engagement

This channel's median like rate: **2.58%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.18%** (corpus median 0.13%).

![smarterathome: engagement ratios vs views](../../figures/ch_smarterathome_engagement.png)

*smarterathome: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `mtE1I0geoUY` | Smart Home: Das ist meine EHRLICHE Abrechnung! | 1,393 | cmt_rate | 0.0093 | 5.16 |
| `ET5-eux-9sY` | Smart Home auf Autopilot: 3 smarte Automationen für Anfänger:innen! | 1,229 | like_rate | 0.0781 | 4.30 |
| `p651UivPJEE` | Ist ein Smart Home SICHER? Das solltest du unbedingt wissen! | 1,194 | like_rate | 0.0779 | 4.29 |
| `mmpeNWKwPQw` | Das falsche Smart Home: Nicht alles ist wirklich SMART! | 1,034 | cmt_rate | 0.0077 | 4.07 |
| `2Vt12vWRc18` | Eve – Eure Fragen, Probleme und Wünsche beantwortet! – Q&A | 2,753 | cmt_rate | 0.0076 | 4.00 |
| `7eQzCB2dwZ0` | Smarter Sperrbildschirm: Smart Home Geräte anzeigen lassen! \| iOS 16 | 1,561 | like_rate | 0.0730 | 3.89 |
| `Vs-_AyqwGPE` | Siri sagt Bescheid, wenn Waschmaschine fertig ist! Mit NFC und Kurzbefehl | 6,437 | reply_rate | 0.0000 | -3.82 |
| `cs5qHJtcEz4` | Mähroboter: Darauf solltest du UNBEDINGT beim Kauf achten! | 686 | reply_rate | 0.0000 | -3.82 |
| `ya3mdOto3cM` | HomeKit Backup erstellen: Noch ist es NICHT zu spät! | 2,070 | reply_rate | 0.0000 | -3.82 |
| `SDddtF9o-Go` | Part 3 - CES 2023 Highlights: Meine 3 Top-Produkte! \| #ces2023 #ces #smarthome | 1,290 | reply_rate | 0.0000 | -3.82 |
| `ET5-eux-9sY` | Smart Home auf Autopilot: 3 smarte Automationen für Anfänger:innen! | 1,229 | cmt_rate | 0.0073 | 3.79 |
| `3UjRpQXwS3E` | Datenschutz: Deshalb setze ich auf Apple HomeKit in meinem Smart Home! | 1,793 | cmt_rate | 0.0073 | 3.74 |
| `mtE1I0geoUY` | Smart Home: Das ist meine EHRLICHE Abrechnung! | 1,393 | like_rate | 0.0696 | 3.61 |
| `mmpeNWKwPQw` | Das falsche Smart Home: Nicht alles ist wirklich SMART! | 1,034 | like_rate | 0.0696 | 3.61 |
| `9afUT0KySm8` | MATTER ist ENDLICH DA! Die Zukunft des Smart Homes hat begonnen \| Alles, was du jetzt wissen musst | 1,875 | cmt_rate | 0.0069 | 3.53 |

## 5. Editorial behaviour

![smarterathome: title/description/thumbnail edit history](../../figures/ch_smarterathome_edits.png)

*smarterathome: title/description/thumbnail edit history*


None of this channel's 82 tracked videos have more than one recorded title — **no edits and no A/B rotation observed** on this channel.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 67.3 (95% CI 63.9-70.9) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 40.2% (95% CI 30.5%-51.2%) | 30.0% |
| share with an emoji | 1.2% (95% CI 0.0%-3.7%) | 10.3% |
| share with "!" | 78.0% (95% CI 69.5%-86.6%) | 21.2% |
| share with "?" | 25.6% (95% CI 17.1%-35.4%) | 15.3% |
| share with a #hashtag | 3.7% (95% CI 0.0%-8.5%) | 15.7% |

n=82 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 93 of 103 in this channel's tracked window (90.3% day coverage).
- Samples per video: 41.0 (3,363 `video_stats` rows across 82 videos).
- `likes` NULL rate: 6.9% (`/next` fetch failures, not zero likes).
- Tier composition: cold=77, warm=5.
- Comments fetched (our coverage, not YouTube's counter): 1,434 rows across the channel's videos; 0 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 80 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 58h (mostly the May/June collector ramp-up).

See the livestream/upload split figure below — requested explicitly for this channel.


## 7. Anomalies and open questions

**1. A livestreaming-first channel currently showing no recent activity** — confidence: medium

66 of 82 tracked videos (80.5%) are livestream archives, and they account for ~67% of the channel's total view-sum despite regular uploads doing slightly worse on the median (3,454 vs. 5,274 for streams). `tier_counts` show zero videos in the hot or cool tiers — nothing has published recently enough to be polled at high frequency — consistent with the `cadence_dormant` group label and an `uploads_per_week` of 0.0. [observational+controls] on „currently dormant“ since it rests on the tier assignment, which is itself a function of last-publish date.

**2. No editorial edits of any kind, on any of the 82 videos** — confidence: high

Zero videos have more than one recorded title, description or thumbnail, and zero are under YouTube A/B rotation. This is a real finding, not a gap: the channel's metadata has been completely static across the whole tracked window.

## 8. Kurzfassung (German)

SmarterAtHome ist vor allem ein Livestream-Kanal: 66 von 82 Videos sind archivierte Streams, die zusammen rund zwei Drittel aller Aufrufe ausmachen. Aktuell zeigt der Kanal keine neue Aktivität mehr — kein Video liegt in den am häufigsten abgefragten Zeitfenstern, und an keinem einzigen Titel, keiner Beschreibung und keinem Thumbnail wurde jemals etwas geändert.
