# it-ion

`it-ion` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `it-ion` |
| Title (verbatim) | Daniel Klozbücher / IT-ION GmbH |
| Channel id | `UCGzvjCcqc9U6KkmgNx9t6VA` |
| Tracked since | 2026-06-05 21:15 UTC |
| Onboarding cohort | `cohort_20260605` |
| Group: size (`grp_size`) | `size_30k_100k` |
| Group: format (`grp_format`) | `format_longform` |
| Group: cadence (`grp_cadence`) | `cadence_weekly` |
| Group: livestream intensity (`grp_livestream`) | `stream_some` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_heavy` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260605` |
| Subscribers (latest observed) | 76,800 |
| Videos tracked | 615 |
| Shorts | 30 (4.9%) |
| Livestream archives | 72 (11.7%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![it-ion: uploads per month over the full archive](../../figures/ch_it-ion_archive.png)

*it-ion: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 2.9% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![it-ion: video-duration distribution](../../figures/ch_it-ion_duration.png)

*it-ion: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 615 videos with >0 observed views: **0.657**.

![it-ion: view tail (CCDF) and Lorenz curve](../../figures/ch_it-ion_viewtail.png)

*it-ion: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![it-ion: view trajectories of the most-sampled videos](../../figures/ch_it-ion_growth.png)

*it-ion: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![it-ion: view-rate distribution and decay shape](../../figures/ch_it-ion_velocity.png)

*it-ion: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![it-ion: publishing weekday x hour heatmap](../../figures/ch_it-ion_cadence.png)

*it-ion: publishing weekday x hour heatmap*


### Extra: livestream archives vs. regular uploads

Added for this channel because the audit brief specifically asked whether the livestream share drives the headline view numbers.

![it-ion: livestream vs. upload median views](../../figures/ch_it-ion_x_livestream_split.png)

*it-ion: median views, livestream archives vs. regular uploads*

## 4. Engagement

This channel's median like rate: **1.76%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.15%** (corpus median 0.13%).

![it-ion: engagement ratios vs views](../../figures/ch_it-ion_engagement.png)

*it-ion: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `8n5Ulyxj_uA` | 300 Abonnenten Giveaway | 327 | cmt_rate | 0.0979 | 82.08 |
| `Fa_f5lJlyTE` | 500 Abonnenten Giveaway | 341 | cmt_rate | 0.0821 | 68.66 |
| `82qrUkASL40` | Frohe Weihnachten  - inkl. Giveaway | 1,069 | cmt_rate | 0.0776 | 64.85 |
| `9V_6-9s66F8` | Frohe Weihnachten!  +Giveaway | 760 | cmt_rate | 0.0500 | 41.30 |
| `dizWt5WdEGg` | [Giveaway] ShortMenu - Ein URL-Shorter für Mac & iOS | 317 | cmt_rate | 0.0473 | 39.01 |
| `LyCwOFI-oD8` | iPhone CoverPro von alugraphics - Giveaway + Review | 621 | cmt_rate | 0.0386 | 31.63 |
| `iFIlpHUp_0A` | Review und Giveaway vom Movie Peg von Yomoy | 331 | cmt_rate | 0.0332 | 27.01 |
| `xoSSe0IqH3k` | Giveaway Auslosung vom MP3 Hoodie | 153 | cmt_rate | 0.0261 | 20.97 |
| `zFDkruyIR7k` | 100 Abonnenten Giveaway | 326 | cmt_rate | 0.0245 | 19.60 |
| `0fCUBSGIo6E` | Auslosung - 500 Abonnenten Giveaway | 207 | cmt_rate | 0.0242 | 19.28 |
| `02OKt8ipdPQ` | Review und Giveaway von MP3 Hoodie von Yomoy | 382 | cmt_rate | 0.0236 | 18.77 |
| `xKOMlp7AvPY` | Info: Neue Premiere Pro Tutorials - Was wollt ihr sehen? | 1,224 | cmt_rate | 0.0221 | 17.49 |
| `_Vyg2g1mBV0` | Facebook Chat in iChat einbinden | 491 | cmt_rate | 0.0204 | 16.05 |
| `xFIl_TBaHlM` | Giveaway Auslosung: ShortMenu | 158 | cmt_rate | 0.0190 | 14.87 |
| `quJjjI9JinI` | Mac OS X Lion wurde veröffentlicht! | 271 | cmt_rate | 0.0185 | 14.42 |

_59 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![it-ion: title/description/thumbnail edit history](../../figures/ch_it-ion_edits.png)

*it-ion: title/description/thumbnail edit history*


3 of 615 videos have more than one recorded title: 1 were re-titled outside any A/B rotation (a real creator edit), 2 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 4 videos total show YouTube A/B variant rotation. 3 videos have more than one recorded description, 22 more than one thumbnail.

Publish→edit lag is measurable for 1 title change(s) on videos published *after* tracking began (median 0.02 days); 0 further edited archive videos are excluded from the lag statistic because our first title observation for them is the onboarding backfill, not the publication — their true edit lag is unobservable.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 56.4 (95% CI 54.8-58.0) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 27.6% (95% CI 24.2%-31.2%) | 30.0% |
| share with an emoji | 1.5% (95% CI 0.7%-2.4%) | 10.3% |
| share with "!" | 21.1% (95% CI 17.9%-24.2%) | 21.2% |
| share with "?" | 8.1% (95% CI 6.0%-10.2%) | 15.3% |
| share with a #hashtag | 4.9% (95% CI 3.3%-6.8%) | 15.7% |

n=615 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 92 of 100 in this channel's tracked window (92.0% day coverage).
- Samples per video: 52.2 (32,127 `video_stats` rows across 615 videos).
- `likes` NULL rate: 3.8% (`/next` fetch failures, not zero likes).
- Tier composition: cold=568, warm=25, cool=21, hot=1.
- Comments fetched (our coverage, not YouTube's counter): 20,835 rows across the channel's videos; 4 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 74 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 11h (mostly the May/June collector ramp-up).

See the livestream/upload split figure below — requested explicitly for this channel.


## 7. Anomalies and open questions

**1. The single largest engagement outliers are all subscriber-giveaway videos with tiny view counts** — confidence: high

The top eight comment-rate outliers (z from 80.8 down to 19.3) are all „X Abonnenten Giveaway“ / „Frohe Weihnachten - inkl. Giveaway“ posts with views between 153 and 1069 — small numbers by this channel's later standards. A giveaway that requires a comment to enter naturally produces a comment rate an order of magnitude above organic content; this is the clean, expected signature of that mechanic, not evidence of manipulation.

**2. Livestreams are a minority of videos but not what drives the headline view numbers** — confidence: high

72 of 615 videos (11.7%) are livestream archives. Per-video they actually out-view regular uploads on the median (27,764 vs. 10,575), but because there are so few of them they only account for ~20% of the channel's total view-sum. it-ion's headline median views (13,005) is not a livestream artefact — see `ch_it-ion_x_livestream_split.png`.

**3. Outlier titles span the channel's whole 15+-year history** — confidence: medium

Titles in the outlier table range from „GamesCom 2010“ and „iOS 4.2 steht zum Download bereit“ to 2026 solar/Proxmox content, meaning it-ion's archive is unusually long for this batch. The oldest, lowest-view videos are structurally the easiest to push into extreme ratio territory (a handful of comments against a three-digit view count), which is exactly the small-N ratio-inflation pattern the audit brief warns about — not a change in audience behaviour over time.

## 8. Kurzfassung (German)

Bei IT-ION stammen die stärksten Ausreißer bei den Kommentarraten fast ausschließlich von „X Abonnenten Giveaway“-Videos mit sehr wenigen Aufrufen — ein Gewinnspiel verlangt einen Kommentar zur Teilnahme, das erklärt die extrem hohen Raten vollständig. Die 72 archivierten Livestreams des Kanals erzielen pro Video sogar mehr Aufrufe als reguläre Uploads, machen aber wegen ihrer geringen Zahl nur rund ein Fünftel aller Aufrufe aus — die typischen Kennzahlen des Kanals werden also nicht von den Streams verzerrt.
