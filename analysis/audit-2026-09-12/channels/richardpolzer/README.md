# richardpolzer

`richardpolzer` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `richardpolzer` |
| Title (verbatim) | Richard Polzer |
| Channel id | `UCQFKC_zmRnhR3DcGL4JtWuQ` |
| Tracked since | 2026-06-04 20:48 UTC |
| Onboarding cohort | `cohort_20260604` |
| Group: size (`grp_size`) | `size_under3k` |
| Group: format (`grp_format`) | `format_longform` |
| Group: cadence (`grp_cadence`) | `cadence_dormant` |
| Group: livestream intensity (`grp_livestream`) | `stream_heavy` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_unknown` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260604` |
| Subscribers (latest observed) | 583 |
| Videos tracked | 27 |
| Shorts | 3 (11.1%) |
| Livestream archives | 12 (44.4%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![richardpolzer: uploads per month over the full archive](../../figures/ch_richardpolzer_archive.png)

*richardpolzer: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 11.1% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![richardpolzer: video-duration distribution](../../figures/ch_richardpolzer_duration.png)

*richardpolzer: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 27 videos with >0 observed views: **0.644**.

![richardpolzer: view tail (CCDF) and Lorenz curve](../../figures/ch_richardpolzer_viewtail.png)

*richardpolzer: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![richardpolzer: view trajectories of the most-sampled videos](../../figures/ch_richardpolzer_growth.png)

*richardpolzer: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![richardpolzer: view-rate distribution and decay shape](../../figures/ch_richardpolzer_velocity.png)

*richardpolzer: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![richardpolzer: publishing weekday x hour heatmap](../../figures/ch_richardpolzer_cadence.png)

*richardpolzer: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **3.19%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.61%** (corpus median 0.13%).

![richardpolzer: engagement ratios vs views](../../figures/ch_richardpolzer_engagement.png)

*richardpolzer: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `CS4WT-ZI7ag` | Smart Home Highlights - IFA 2025 | 65 | cmt_rate | 0.0769 | 9.36 |
| `Z95wBOQ7OEQ` | Von Null auf Smart: Meine Home Automation Reise | 479 | reply_rate | 0.0000 | -7.07 |
| `17tR20A1Crc` | Ich habe einen Home Assistant Kurs gegeben! | 279 | reply_rate | 0.0000 | -7.07 |
| `CS4WT-ZI7ag` | Smart Home Highlights - IFA 2025 | 65 | like_rate | 0.1692 | 5.69 |
| `nzSgRVx8w-M` | Kabeleskalation im Smarthome | 484 | cmt_rate | 0.0393 | 4.38 |

## 5. Editorial behaviour

![richardpolzer: title/description/thumbnail edit history](../../figures/ch_richardpolzer_edits.png)

*richardpolzer: title/description/thumbnail edit history*


None of this channel's 27 tracked videos have more than one recorded title — **no edits and no A/B rotation observed** on this channel.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 50.1 (95% CI 43.4-57.3) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 33.3% (95% CI 14.8%-51.9%) | 30.0% |
| share with an emoji | 0.0% (95% CI 0.0%-0.0%) | 10.3% |
| share with "!" | 18.5% (95% CI 3.7%-33.3%) | 21.2% |
| share with "?" | 18.5% (95% CI 3.7%-33.3%) | 15.3% |
| share with a #hashtag | 11.1% (95% CI 0.0%-22.2%) | 15.7% |

n=27 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 92 of 101 in this channel's tracked window (91.1% day coverage).
- Samples per video: 74.3 (2,005 `video_stats` rows across 27 videos).
- `likes` NULL rate: 2.8% (`/next` fetch failures, not zero likes).
- Tier composition: cold=18, cool=6, warm=3.
- Comments fetched (our coverage, not YouTube's counter): 229 rows across the channel's videos; 0 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 75 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 34h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. Smallest channel in this batch by every measure; figures clear the mandatory gates, but N stays small** — confidence: medium

27 tracked videos, 577 subscribers, 229 fetched comment rows in total. Every `ch_common` minimum-N gate (n≥10 for duration, n≥20 for cadence/engagement/outlier screens) is technically cleared, so no section below reads „n too small“ — but a channel this size means every ratio in §4 rests on a handful of absolute comments and likes. Read the figures as a rough shape, not a precise estimate.

**2. No editorial edits recorded on any video** — confidence: high

Zero videos have more than one title, description or thumbnail observation, and zero are under A/B rotation — the same static-metadata pattern as smarterathome.

**3. Top outlier is a small-audience convention recap, not a giveaway** — confidence: low

„Smart Home Highlights - IFA 2025“ (65 views, cmt_rate z=9.4, like_rate z=5.7) has no giveaway framing; at 65 views the ratio is still driven by very few absolute comments and likes, so this is presented as a curiosity, not a finding.

## 8. Kurzfassung (German)

Richard Polzer ist mit 577 Abonnenten und 27 erfassten Videos der kleinste Kanal in dieser Gruppe. Die formalen Mindestgrößen für die Auswertung werden zwar knapp erfüllt, aber jede einzelne Rate in diesem Bericht beruht auf einer Handvoll Kommentare und Likes — die Zahlen zeigen eine grobe Richtung, keine präzise Schätzung. Auffällig: an keinem Video wurde bislang Titel, Beschreibung oder Thumbnail geändert.
