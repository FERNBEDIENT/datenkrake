# technikinside

`technikinside` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `technikinside` |
| Title (verbatim) | technik inside |
| Channel id | `UC0rgZGosPuTxo2sWM-8KLOg` |
| Tracked since | 2026-05-27 15:49 UTC |
| Onboarding cohort | `cohort_20260527` |
| Group: size (`grp_size`) | `size_30k_100k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_weekly` |
| Group: livestream intensity (`grp_livestream`) | `stream_heavy` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_some` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260527` |
| Subscribers (latest observed) | 31,000 |
| Videos tracked | 186 |
| Shorts | 37 (19.9%) |
| Livestream archives | 76 (40.9%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![technikinside: uploads per month over the full archive](../../figures/ch_technikinside_archive.png)

*technikinside: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 19.9% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![technikinside: video-duration distribution](../../figures/ch_technikinside_duration.png)

*technikinside: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 186 videos with >0 observed views: **0.678**.

![technikinside: view tail (CCDF) and Lorenz curve](../../figures/ch_technikinside_viewtail.png)

*technikinside: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![technikinside: view trajectories of the most-sampled videos](../../figures/ch_technikinside_growth.png)

*technikinside: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![technikinside: view-rate distribution and decay shape](../../figures/ch_technikinside_velocity.png)

*technikinside: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![technikinside: publishing weekday x hour heatmap](../../figures/ch_technikinside_cadence.png)

*technikinside: publishing weekday x hour heatmap*


### Extra: livestream archives vs. regular uploads

Added for this channel because the audit brief specifically asked whether the livestream share drives the headline view numbers.

![technikinside: livestream vs. upload median views](../../figures/ch_technikinside_x_livestream_split.png)

*technikinside: median views, livestream archives vs. regular uploads*

## 4. Engagement

This channel's median like rate: **1.61%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.21%** (corpus median 0.13%).

![technikinside: engagement ratios vs views](../../figures/ch_technikinside_engagement.png)

*technikinside: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `k_0olDGUs1Q` | JJCPictures wird zu technik inside - Darum habe ich meinen Namen geändert! | 284 | cmt_rate | 0.0458 | 23.35 |
| `hmcycK82guc` | YouTube wird mein Job! (Mit 18.000 Abos) | 1,113 | cmt_rate | 0.0359 | 18.10 |
| `axqG-0Y_-7o` | Realme X50 Pro 5G Unboxing - Globale Edition \| Deutsch | 592 | cmt_rate | 0.0321 | 16.04 |
| `JHtLRXefxak` | Q&A #1: Mit welchem Equipment filme ich? Was mache ich beruflich? - technik inside | 581 | cmt_rate | 0.0310 | 15.45 |
| `qI7Be57Dvdw` | 30.000 Abonennten Special + Gewinnspiel | 2,751 | cmt_rate | 0.0269 | 13.27 |
| `zrOyqfG7dKE` | 7 MacOS Dinge, die mich wahnsinnig machen! | 866 | cmt_rate | 0.0208 | 10.00 |
| `hmcycK82guc` | YouTube wird mein Job! (Mit 18.000 Abos) | 1,113 | like_rate | 0.0988 | 9.71 |
| `14eMdl5ugUg` | Studio-Umbau eskaliert: 5 krasse Upgrades für mein Office! | 963 | cmt_rate | 0.0177 | 8.33 |
| `k_0olDGUs1Q` | JJCPictures wird zu technik inside - Darum habe ich meinen Namen geändert! | 284 | like_rate | 0.0845 | 8.03 |
| `uDODbUulqww` | Mein YouTube-Studio entsteht: Der große Umbau - Teil #1 | 725 | cmt_rate | 0.0166 | 7.74 |
| `JHtLRXefxak` | Q&A #1: Mit welchem Equipment filme ich? Was mache ich beruflich? - technik inside | 581 | like_rate | 0.0792 | 7.40 |
| `vx-8yqbMM1I` | Mein ultimatives Schreibtisch-Setup als YouTuber // 2023 | 1,007 | cmt_rate | 0.0149 | 6.85 |
| `mm0NHHo63A4` | Switch Dock Mini- Acefast A17 Netzteil Test | 2,189 | cmt_rate | 0.0146 | 6.70 |
| `nGwA7G-HgXo` | Meine Top 5 Technik Prodtuke 2019 \| Deutsch | 916 | cmt_rate | 0.0142 | 6.48 |
| `0ZJSB4Dbfh0` | So geht ein Nachfolger! - Sony WF-1000XM6 im Test | 7,853 | cmt_rate | 0.0129 | 5.77 |

_23 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![technikinside: title/description/thumbnail edit history](../../figures/ch_technikinside_edits.png)

*technikinside: title/description/thumbnail edit history*


9 of 186 videos have more than one recorded title: 1 were re-titled outside any A/B rotation (a real creator edit), 8 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 8 videos total show YouTube A/B variant rotation. 3 videos have more than one recorded description, 28 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 1 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 53.9 (95% CI 52.0-55.9) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 15.6% (95% CI 10.8%-20.4%) | 30.0% |
| share with an emoji | 2.7% (95% CI 0.5%-5.4%) | 10.3% |
| share with "!" | 43.0% (95% CI 36.0%-50.0%) | 21.2% |
| share with "?" | 29.0% (95% CI 22.6%-35.5%) | 15.3% |
| share with a #hashtag | 5.9% (95% CI 2.7%-9.7%) | 15.7% |

n=186 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 101 of 109 in this channel's tracked window (92.7% day coverage).
- Samples per video: 137.2 (25,510 `video_stats` rows across 186 videos).
- `likes` NULL rate: 5.7% (`/next` fetch failures, not zero likes).
- Tier composition: cold=133, warm=41, cool=12.
- Comments fetched (our coverage, not YouTube's counter): 10,971 rows across the channel's videos; 3 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 89 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

See the livestream/upload split figure below — requested explicitly for this channel.


## 7. Anomalies and open questions

**1. Livestream archives account for the majority of this channel's total view-sum** — confidence: high

76 of 186 videos (40.9%) are livestream archives, but they carry a much higher median view count than regular uploads (22,498 vs. 6,076) and together account for ~65% of the channel's total observed view-sum despite being a minority of the video count. The channel's headline median (8,799) therefore sits well below the typical livestream and above the typical regular upload — reading it as „typical video performance“ without separating the two formats would be misleading. See `ch_technikinside_x_livestream_split.png`.

**2. Rebrand and milestone videos drive the strongest comment-rate outliers** — confidence: high

„JJCPictures wird zu technik inside - Darum habe ich meinen Namen geändert!“ (a channel-rename announcement, z=22.5 cmt_rate / z=8.0 like_rate) and „YouTube wird mein Job! (Mit 18.000 Abos)“ (z=17.4) are one-off identity/career announcements that plausibly draw real audience reaction rather than an artefact.

**3. A cluster of Shorts/recent uploads lands at exactly zero reply rate** — confidence: low

Seven videos, several tagged #smarthome/#shorts, share an identical z=-4.80 on reply_rate — the identical z across different videos is itself a sign that these have very few total comments, so 0 replies out of a small denominator produces the same ratio and the same robust-z repeatedly. This is a small-count artefact of the ratio, not a substantive finding about any one video.

## 8. Kurzfassung (German)

Bei technik inside sind 41% aller erfassten Videos archivierte Livestreams, die aber zusammen fast zwei Drittel aller Aufrufe des Kanals ausmachen — die typischen Werte des Kanals lassen sich also nicht einfach als „typisches Video“ lesen, ohne Livestreams und reguläre Uploads getrennt zu betrachten. Die stärksten Kommentar-Ausreißer sind ein Namenswechsel-Video und ein Karriere-Meilenstein — beides plausible, echte Publikumsreaktionen.
