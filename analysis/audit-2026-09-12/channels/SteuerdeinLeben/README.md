# SteuerdeinLeben

`SteuerdeinLeben` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `SteuerdeinLeben` |
| Title (verbatim) | Steuer dein Leben |
| Channel id | `UC6tOdC66bmw1PTYZ9Mxup0g` |
| Tracked since | 2026-05-25 20:05 UTC |
| Onboarding cohort | `cohort_20260525` |
| Group: size (`grp_size`) | `size_30k_100k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_frequent` |
| Group: livestream intensity (`grp_livestream`) | `stream_rare` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_heavy` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260525` |
| Subscribers (latest observed) | 38,800 |
| Videos tracked | 571 |
| Shorts | 216 (37.8%) |
| Livestream archives | 6 (1.1%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![SteuerdeinLeben: uploads per month over the full archive](../../figures/ch_SteuerdeinLeben_archive.png)

*SteuerdeinLeben: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 37.7% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![SteuerdeinLeben: video-duration distribution](../../figures/ch_SteuerdeinLeben_duration.png)

*SteuerdeinLeben: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 570 videos with >0 observed views: **0.644**.

![SteuerdeinLeben: view tail (CCDF) and Lorenz curve](../../figures/ch_SteuerdeinLeben_viewtail.png)

*SteuerdeinLeben: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![SteuerdeinLeben: view trajectories of the most-sampled videos](../../figures/ch_SteuerdeinLeben_growth.png)

*SteuerdeinLeben: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![SteuerdeinLeben: view-rate distribution and decay shape](../../figures/ch_SteuerdeinLeben_velocity.png)

*SteuerdeinLeben: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![SteuerdeinLeben: publishing weekday x hour heatmap](../../figures/ch_SteuerdeinLeben_cadence.png)

*SteuerdeinLeben: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **1.89%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.19%** (corpus median 0.13%).

![SteuerdeinLeben: engagement ratios vs views](../../figures/ch_SteuerdeinLeben_engagement.png)

*SteuerdeinLeben: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `JOVlHqgTtms` | Weihnachtsgrüße mit Gewinnspiel! | 167 | cmt_rate | 0.2395 | 86.09 |
| `SlI2Qo_3z_s` | Yeelight Filament WiFi Lampe getestet – 1000 Abo Gewinnspiel! | 272 | cmt_rate | 0.0882 | 31.29 |
| `nVy3NWbQjv0` | Verlosung, Jahresrückblick und Vorschau ins nächste Jahr. | 145 | cmt_rate | 0.0483 | 16.81 |
| `73axt8THWQk` | 20.000 Abonnenten Q+A! 🙏 Ein großes Dankeschön an euch alle – ohne euch wäre das hier nicht möglich! | 984 | cmt_rate | 0.0376 | 12.95 |
| `N6F4zxYo0Bg` | Vielen Dank und Guten Rutsch - Jahresüberblick | 197 | cmt_rate | 0.0355 | 12.20 |
| `WcywiWeabhA` | Home Assistant Automationen ENDLICH verstehen! 💡 Auslöser & Bedingungen erklärt | 5,295 | cmt_rate | 0.0302 | 10.27 |
| `oBbFaX0Zp10` | Jahresrückblich und Silvesterverlosung - Guten Rutsch und alles Gute! | 105 | cmt_rate | 0.0286 | 9.68 |
| `QVaUiwcbEZU` | Einbrecher hassen diesen Trick! 🏠 Anwesenheitssimulation in Home Assistant | 2,759 | cmt_rate | 0.0265 | 8.91 |
| `bvl5vnFWYfs` | Die Home Assistant Ping-Integration – Perfekt für die Anwesenheit? | 5,404 | cmt_rate | 0.0255 | 8.58 |
| `73axt8THWQk` | 20.000 Abonnenten Q+A! 🙏 Ein großes Dankeschön an euch alle – ohne euch wäre das hier nicht möglich! | 984 | like_rate | 0.1301 | 8.46 |
| `aZ23M57XAxQ` | Zwangsschließung? 📉 Warum mein Kanal vor dem Aus steht | 35,759 | cmt_rate | 0.0244 | 8.15 |
| `jYSAH_w0saQ` | Regen messen: Welcher DIY-Sensor ist der richtige für dich? | 3,864 | cmt_rate | 0.0233 | 7.76 |
| `3HKfy11FAWQ` | Nie wieder Suchen! 🔍 Home Assistant 2026.2 macht alles intuitiver | 7,880 | cmt_rate | 0.0226 | 7.51 |
| `oBbFaX0Zp10` | Jahresrückblich und Silvesterverlosung - Guten Rutsch und alles Gute! | 105 | like_rate | 0.1143 | 7.26 |
| `D9sgBY5Fb5A` | Magie am Tablet: So steuerst du Dashboard-Seiten per Automatisierung 🪄 | 7,142 | cmt_rate | 0.0213 | 7.04 |

_48 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![SteuerdeinLeben: title/description/thumbnail edit history](../../figures/ch_SteuerdeinLeben_edits.png)

*SteuerdeinLeben: title/description/thumbnail edit history*


30 of 571 videos have more than one recorded title: 30 were re-titled outside any A/B rotation (a real creator edit), 0 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 4 videos total show YouTube A/B variant rotation. 5 videos have more than one recorded description, 107 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 30 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 71.8 (95% CI 70.4-73.1) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 16.8% (95% CI 13.8%-20.0%) | 30.0% |
| share with an emoji | 13.8% (95% CI 11.0%-16.6%) | 10.3% |
| share with "!" | 37.5% (95% CI 33.5%-41.5%) | 21.2% |
| share with "?" | 6.8% (95% CI 4.9%-8.9%) | 15.3% |
| share with a #hashtag | 29.1% (95% CI 25.4%-32.6%) | 15.7% |

n=571 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 103 of 111 in this channel's tracked window (92.8% day coverage).
- Samples per video: 199.1 (113,713 `video_stats` rows across 571 videos).
- `likes` NULL rate: 5.8% (`/next` fetch failures, not zero likes).
- Tier composition: cold=326, warm=220, cool=25.
- Comments fetched (our coverage, not YouTube's counter): 20,471 rows across the channel's videos; 18 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 90 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. Two „Gewinnspiel“ (giveaway) videos anchor the top of the comment-rate outlier list** — confidence: high

„Weihnachtsgrüße mit Gewinnspiel!“ (z=85.3) and „Yeelight Filament WiFi Lampe getestet – 1000 Abo Gewinnspiel!“ (z=31.0) both have very low view counts (167 and 272) and a comment rate of 8.8-24.0% — the giveaway-requires-a-comment mechanic again, on videos too small for the ratio to be meaningful engagement evidence on its own.

**2. Title style leans on emoji markers more than most channels in this batch** — confidence: medium

A visibly higher share of outlier and non-outlier titles alike carry an emoji (🔍, 💡, 🏠, 🪄, 📉) compared with e.g. it-ion or CTechMedia. See the title profile table in §5 for the bootstrapped share vs. the corpus.

**3. Shorts make up 37.8% of the tracked catalogue, the highest share in this batch** — confidence: medium

Combined with the highest upload cadence in the group after marctestet and TheT_Flow (2.74/week), this is consistent with a channel that publishes a steady Shorts stream alongside longer Home-Assistant tutorials rather than one dominated by either format.

## 8. Kurzfassung (German)

Steuer dein Leben veröffentlicht besonders viele Shorts (38% aller Videos) in hoher Taktung. Die auffälligsten Kommentar-Ausreißer sind zwei Gewinnspiel-Videos mit sehr wenigen Aufrufen — auch hier gilt: eine Verlosung, die einen Kommentar zur Teilnahme voraussetzt, erklärt die extreme Rate von selbst.
