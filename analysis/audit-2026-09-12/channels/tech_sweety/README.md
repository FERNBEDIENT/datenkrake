# tech_sweety

`tech_sweety` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `tech_sweety` |
| Title (verbatim) | Tech_Sweety I Svetlana |
| Channel id | `UCbyW8m3hBRICIf4Oi4ZXN1g` |
| Tracked since | 2026-06-19 12:03 UTC |
| Onboarding cohort | `cohort_20260619` |
| Group: size (`grp_size`) | `size_under3k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_dormant` |
| Group: livestream intensity (`grp_livestream`) | `stream_some` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_heavy` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260619` |
| Subscribers (latest observed) | 2,270 |
| Videos tracked | 128 |
| Shorts | 38 (29.7%) |
| Livestream archives | 15 (11.7%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![tech_sweety: uploads per month over the full archive](../../figures/ch_tech_sweety_archive.png)

*tech_sweety: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 28.9% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![tech_sweety: video-duration distribution](../../figures/ch_tech_sweety_duration.png)

*tech_sweety: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 128 videos with >0 observed views: **0.577**.

![tech_sweety: view tail (CCDF) and Lorenz curve](../../figures/ch_tech_sweety_viewtail.png)

*tech_sweety: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![tech_sweety: view trajectories of the most-sampled videos](../../figures/ch_tech_sweety_growth.png)

*tech_sweety: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![tech_sweety: view-rate distribution and decay shape](../../figures/ch_tech_sweety_velocity.png)

*tech_sweety: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![tech_sweety: publishing weekday x hour heatmap](../../figures/ch_tech_sweety_cadence.png)

*tech_sweety: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **2.24%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.48%** (corpus median 0.13%).

![tech_sweety: engagement ratios vs views](../../figures/ch_tech_sweety_engagement.png)

*tech_sweety: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `2vyspgGZ_dM` | Home Assistant Starter Set von Solarmodule Gladbeck | 378 | cmt_rate | 0.1243 | 16.72 |
| `dzqYkSmR7ZM` | Updates Geräte-Firmware in Raspberrymatic Add-on Home Assistant | 223 | cmt_rate | 0.0717 | 9.36 |
| `a17TjbfCv14` | Home Assistant Automatisierung Licht bei Garagentoröffnung nach Sonnenuntergang mit letztem Zustand | 371 | cmt_rate | 0.0485 | 6.11 |
| `4FAYH8Lswuc` | Home Assistant Anwesenheit simulieren mit zufälliger Lichtsteuerung mit Skript und Automatisierungen | 384 | cmt_rate | 0.0443 | 5.52 |
| `6S5tgNCBmPs` | Home Assistant Automatisierung Grundlagen | 233 | cmt_rate | 0.0429 | 5.33 |
| `6S5tgNCBmPs` | Home Assistant Automatisierung Grundlagen | 233 | like_rate | 0.1116 | 5.01 |
| `PG9VprENoSo` | SMLIGHT SLZB-MR1 Multiprotokoll Zigbee und Matter over Thread Adapter Fazit/Erfahrung Home Assistant | 2,313 | cmt_rate | 0.0393 | 4.83 |
| `4FAYH8Lswuc` | Home Assistant Anwesenheit simulieren mit zufälliger Lichtsteuerung mit Skript und Automatisierungen | 384 | like_rate | 0.0938 | 4.01 |
| `jAsc9cfuDXQ` | FRITZ!Box Media Server mit Yamaha Musiccast | 551 | reply_rate | 0.0000 | -3.91 |
| `ZHAChn828oM` | FRITZ!Box Mediaserver inHome Assistant | 534 | reply_rate | 0.0000 | -3.91 |
| `T1ZAbAfxmzs` | Home Assistant App Version 2025.7 #homeassistant #smartphone #apple | 1,828 | reply_rate | 0.0000 | -3.91 |
| `FXMSKQYh31A` | Home Assistant Hardware und Software #smarthome #homeassistant | 157 | cmt_rate | 0.0318 | 3.78 |
| `r8sVcdGVLZA` | Home Assistant Operating System (OS) 17 Update mit Migration | 699 | cmt_rate | 0.0315 | 3.73 |
| `XZsy_NAzrq4` | Home Assistant Automatisierung Licht bei Bewegung/Präsenz | 450 | cmt_rate | 0.0311 | 3.68 |
| `2vyspgGZ_dM` | Home Assistant Starter Set von Solarmodule Gladbeck | 378 | like_rate | 0.0873 | 3.65 |

_1 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![tech_sweety: title/description/thumbnail edit history](../../figures/ch_tech_sweety_edits.png)

*tech_sweety: title/description/thumbnail edit history*


3 of 128 videos have more than one recorded title: 3 were re-titled outside any A/B rotation (a real creator edit), 0 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 0 videos total show YouTube A/B variant rotation. 0 videos have more than one recorded description, 20 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 3 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 59.2 (95% CI 55.3-63.1) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 20.3% (95% CI 14.1%-27.3%) | 30.0% |
| share with an emoji | 0.8% (95% CI 0.0%-2.3%) | 10.3% |
| share with "!" | 1.6% (95% CI 0.0%-3.9%) | 21.2% |
| share with "?" | 3.1% (95% CI 0.8%-6.2%) | 15.3% |
| share with a #hashtag | 19.5% (95% CI 12.5%-27.3%) | 15.7% |

n=128 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 79 of 86 in this channel's tracked window (91.9% day coverage).
- Samples per video: 140.8 (18,017 `video_stats` rows across 128 videos).
- `likes` NULL rate: 0.0% (`/next` fetch failures, not zero likes).
- Tier composition: cold=76, warm=38, cool=13, hot=1.
- Comments fetched (our coverage, not YouTube's counter): 1,281 rows across the channel's videos; 0 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 60 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 4h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. Near-zero likes-NULL rate (0.05%), matching marctestet's same-cohort pattern** — confidence: medium

Only 0.05% of video_stats rows for this channel are missing likes — the lowest in this batch. tech_sweety shares an onboarding cohort (cohort_20260619) with marctestet, which also has a near-zero rate (0.09%), while `comments_meta.last_fetched_at` for tech_sweety only spans 2026-09-08 to 2026-09-11 (three days before the snapshot) — its comment table looks like a late, single fetch pass rather than sustained coverage, unlike marctestet's 11-week spread. Comment counts here (median 5 fetched rows/video) should be read as a thinner, more recent slice of coverage, not full history.

**2. Outlier list is entirely Home Assistant tutorial content, no giveaway pattern** — confidence: medium

Unlike most other channels in this batch, tech_sweety's top outliers („Home Assistant Starter Set von Solarmodule Gladbeck“, z=16.7; „Updates Geräte-Firmware in Raspberrymatic Add-on...“, z=9.4) are plain tutorial titles with no subscriber milestone or giveaway framing — all of them also sit at fewer than 400 views, so the same small-N caution applies even without a giveaway mechanic.

## 8. Kurzfassung (German)

Tech_Sweety wurde spät in die Beobachtung aufgenommen; die Kommentardaten für den Kanal wirken wie ein einzelner, kürzlich erfolgter Abruf (alle Erfassungszeitpunkte liegen nur drei Tage auseinander) statt wie eine über Wochen gewachsene Abdeckung — die Kommentarzahlen sollten deshalb als dünnere, aktuellere Momentaufnahme gelesen werden, nicht als vollständige Historie.
