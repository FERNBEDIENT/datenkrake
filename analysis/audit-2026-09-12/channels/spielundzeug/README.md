# spielundzeug

`spielundzeug` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `spielundzeug` |
| Title (verbatim) | Spiel und Zeug |
| Channel id | `UCM1jNA8DM90LE4ywxBe8RmA` |
| Tracked since | 2026-05-25 20:05 UTC |
| Onboarding cohort | `cohort_20260525` |
| Group: size (`grp_size`) | `size_over100k` |
| Group: format (`grp_format`) | `format_longform` |
| Group: cadence (`grp_cadence`) | `cadence_frequent` |
| Group: livestream intensity (`grp_livestream`) | `stream_some` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_heavy` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260525` |
| Subscribers (latest observed) | 414,000 |
| Videos tracked | 698 |
| Shorts | 71 (10.2%) |
| Livestream archives | 62 (8.9%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![spielundzeug: uploads per month over the full archive](../../figures/ch_spielundzeug_archive.png)

*spielundzeug: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 9.9% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![spielundzeug: video-duration distribution](../../figures/ch_spielundzeug_duration.png)

*spielundzeug: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 652 videos with >0 observed views: **0.482**.

![spielundzeug: view tail (CCDF) and Lorenz curve](../../figures/ch_spielundzeug_viewtail.png)

*spielundzeug: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![spielundzeug: view trajectories of the most-sampled videos](../../figures/ch_spielundzeug_growth.png)

*spielundzeug: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![spielundzeug: view-rate distribution and decay shape](../../figures/ch_spielundzeug_velocity.png)

*spielundzeug: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![spielundzeug: publishing weekday x hour heatmap](../../figures/ch_spielundzeug_cadence.png)

*spielundzeug: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **2.39%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.17%** (corpus median 0.13%).

![spielundzeug: engagement ratios vs views](../../figures/ch_spielundzeug_engagement.png)

*spielundzeug: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `a2TFdIoT7qE` | 20.000 Abonnenten 🎉 VERLOSUNG | 11,930 | cmt_rate | 0.0701 | 68.14 |
| `MOhTVUCX_2g` | Das letzte iPhone 7 Plus unboxing – Fujifilm X-T2 4K-Test | 709 | cmt_rate | 0.0197 | 18.02 |
| `a2TFdIoT7qE` | 20.000 Abonnenten 🎉 VERLOSUNG | 11,930 | like_rate | 0.1790 | 15.87 |
| `UQ5Qzr8E8IU` | Wir müssen über Geld reden! – Rant | 1,756 | cmt_rate | 0.0125 | 10.83 |
| `r507vSt5hYw` | Meine T-Shirts sind da! | 8,471 | cmt_rate | 0.0116 | 9.88 |
| `BXdc0bDrres` | twitch.tv gratis streamen vom Mac - Spiel & Zeug | 1,169 | cmt_rate | 0.0111 | 9.43 |
| `sUNiaC7ajLM` | OMNA 180, E14 HUE vs. TRÅDFRI, TRACKR BRAVO, EVE THERMO – Spiel. Zeug. Kompakt. | 4,546 | cmt_rate | 0.0110 | 9.31 |
| `8YJ2OKu0iPM` | 5000 × Danke! – Spiel & Zeug | 6,648 | cmt_rate | 0.0110 | 9.29 |
| `D5a0wOLmfJA` | Gefährliches Halbwissen & Websitemarathon – Spiel und Zeug | 895 | cmt_rate | 0.0101 | 8.37 |
| `OLYDn3_L9g8` | Bestes Q&A – EVER – auf YouTube feat. rrradiovision | 1,495 | cmt_rate | 0.0100 | 8.35 |
| `gFFU_MEMXqY` | Ich brauche deine Hilfe für die besten Smarthome Automationen! | 13,796 | cmt_rate | 0.0097 | 8.03 |
| `CqVtiQJcj3M` | Ich war bei YOUTUBE in Berlin – VLOG | 2,090 | cmt_rate | 0.0086 | 6.93 |
| `oxiA_blCfSM` | Einhunderttausend × Danke | 103,608 | like_rate | 0.0887 | 6.64 |
| `Pha2CuTylW0` | Whiskyfest & Saufen ab 30 – VLOG | 1,689 | cmt_rate | 0.0083 | 6.61 |
| `umfazUvCcfk` | Google Assistant Sonos-Update, Hallo Magenta, Philips Hue Zonen, Ring, Nest, Osram | 7,372 | cmt_rate | 0.0083 | 6.59 |

_36 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![spielundzeug: title/description/thumbnail edit history](../../figures/ch_spielundzeug_edits.png)

*spielundzeug: title/description/thumbnail edit history*


14 of 698 videos have more than one recorded title: 3 were re-titled outside any A/B rotation (a real creator edit), 11 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 18 videos total show YouTube A/B variant rotation. 8 videos have more than one recorded description, 49 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 3 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 48.1 (95% CI 46.8-49.5) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 15.5% (95% CI 12.9%-18.2%) | 30.0% |
| share with an emoji | 5.3% (95% CI 3.7%-7.2%) | 10.3% |
| share with "!" | 8.9% (95% CI 6.9%-11.0%) | 21.2% |
| share with "?" | 17.5% (95% CI 14.8%-20.2%) | 15.3% |
| share with a #hashtag | 8.2% (95% CI 6.2%-10.3%) | 15.7% |

n=698 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 103 of 111 in this channel's tracked window (92.8% day coverage).
- Samples per video: 93.0 (64,911 `video_stats` rows across 698 videos).
- `likes` NULL rate: 14.2% (`/next` fetch failures, not zero likes).
- Tier composition: cold=585, warm=81, cool=30, hot=2.
- Comments fetched (our coverage, not YouTube's counter): 147,079 rows across the channel's videos; 48 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 90 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

This is the **largest channel in the whole corpus** by subscribers (405,000) and by tracked videos (698), and it supplies a large share of the pooled corpus-wide medians used as the reference line in every other channel's §4 figure in this audit — comparisons against „the corpus“ in other reports are partly comparisons against spielundzeug itself.


## 7. Anomalies and open questions

**1. Giveaway/milestone videos dominate the comment-rate outlier list** — confidence: high

The single largest z-score in the channel (z=66.9) is „20.000 Abonnenten 🎉 VERLOSUNG“ (German for „subscriber giveaway/raffle“) with a comment rate of 7.0% of views — roughly 40x the channel median. Giveaways structurally require a comment to enter, so a high comment rate here is the mechanic working as designed, not a sign of inflated engagement. Several of the next-highest cmt_rate outliers are subscriber-count milestones („Einhunderttausend × Danke“, „30.000 Abonnenten“, „5000 × Danke“) or direct asks for audience input („Ich brauche deine Hilfe...“, Q&A videos) — a coherent, explainable cluster, not scattered noise.

**2. Elevated likes-NULL rate for this channel specifically (14.2%)** — confidence: speculative

14.2% of this channel's video_stats rows have a NULL likes value, well above most other channels in this batch (typically 4-12%) though below CTechMedia's 31%. Both spielundzeug and CTechMedia are in the first onboarding wave (cohort_20260525), which as a group shows both the highest cohort-level likes-NULL rate and the widest within-cohort spread (see BATCH1_NOTES.md) — consistent with `/next` fetch reliability having been worse early in the tracking history, but the size of the gap between two same-cohort channels means channel-specific factors (video mix, comments-disabled videos, poll timing) also matter. `api_calls` is empty so this cannot be confirmed against real request logs.

## 8. Kurzfassung (German)

Spiel und Zeug ist mit 405.000 Abonnenten und 698 erfassten Videos der mit Abstand größte Kanal in diesem Datensatz — andere Kanäle werden in diesem Projekt oft mit einem Korpus-Durchschnitt verglichen, zu dem dieser eine Kanal spürbar beiträgt. Die auffälligsten Ausreißer bei den Kommentarraten sind keine verdächtigen Signale, sondern Gewinnspiel- und Jubiläumsvideos („20.000 Abonnenten Verlosung“, „Einhunderttausend × Danke“) — wer an einer Verlosung teilnehmen will, muss kommentieren, das treibt die Rate mechanisch nach oben.
