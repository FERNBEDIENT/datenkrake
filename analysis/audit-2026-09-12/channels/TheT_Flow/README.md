# TheT_Flow

`TheT_Flow` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `TheT_Flow` |
| Title (verbatim) | T-Flow Smart Home |
| Channel id | `UCVYMlBWR5WRXQBRwWeFLn0A` |
| Tracked since | 2026-06-02 14:35 UTC |
| Onboarding cohort | `cohort_20260602` |
| Group: size (`grp_size`) | `size_10k_30k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_frequent` |
| Group: livestream intensity (`grp_livestream`) | `stream_rare` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_some` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260602` |
| Subscribers (latest observed) | 11,000 |
| Videos tracked | 279 |
| Shorts | 95 (34.1%) |
| Livestream archives | 3 (1.1%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![TheT_Flow: uploads per month over the full archive](../../figures/ch_TheT_Flow_archive.png)

*TheT_Flow: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 34.1% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![TheT_Flow: video-duration distribution](../../figures/ch_TheT_Flow_duration.png)

*TheT_Flow: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 279 videos with >0 observed views: **0.584**.

![TheT_Flow: view tail (CCDF) and Lorenz curve](../../figures/ch_TheT_Flow_viewtail.png)

*TheT_Flow: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![TheT_Flow: view trajectories of the most-sampled videos](../../figures/ch_TheT_Flow_growth.png)

*TheT_Flow: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![TheT_Flow: view-rate distribution and decay shape](../../figures/ch_TheT_Flow_velocity.png)

*TheT_Flow: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![TheT_Flow: publishing weekday x hour heatmap](../../figures/ch_TheT_Flow_cadence.png)

*TheT_Flow: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **2.83%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.30%** (corpus median 0.13%).

![TheT_Flow: engagement ratios vs views](../../figures/ch_TheT_Flow_engagement.png)

*TheT_Flow: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `GD2p249upao` | Mit HOME ASSISTANT bei der WM ⚽️  zum SIEG! 🏆 | 5 | like_rate | 0.4000 | 19.50 |
| `kiJ9LoUno00` | 🕯️ Kein Jahresrückblick. Ein Versprechen. | 515 | cmt_rate | 0.0524 | 10.97 |
| `3Ovr_WDWRnA` | Und DESWEGEN bin ich ein TEIL davon und STOLZ drauf! ❤️ | 1,187 | cmt_rate | 0.0388 | 7.93 |
| `wEpzus9kKbo` | 🤯 DIESES Wischsystem ist anders! \| Narwal Flow Saugroboter im Test | 579 | cmt_rate | 0.0363 | 7.38 |
| `qky9B8MPr0Y` | Smart Home: Stromfresser oder Superheld der Energiewende? ⚡🌍 | 745 | cmt_rate | 0.0349 | 7.08 |
| `FTMpJqO2hBg` | DESWEGEN ist die HA COMMUNITY SO GEIL! 🤩 \| DOOM in HOME ASSISTANT 🧟 | 1,034 | cmt_rate | 0.0329 | 6.63 |
| `L0iHF-jz2Pk` | After-Premiere Stream! Lasst uns quatschen - freu mich drauf! | 296 | cmt_rate | 0.0304 | 6.08 |
| `kiJ9LoUno00` | 🕯️ Kein Jahresrückblick. Ein Versprechen. | 515 | like_rate | 0.1417 | 5.95 |
| `Fd3wHIxwl1Y` | Filterwechsel war gestern! 365 Tage mit 1 Filter! \| eufy Hydrojet S2 im Test | 395 | cmt_rate | 0.0278 | 5.51 |
| `8HgaPvzGTT0` | 🚉 SCHLUSS mit unerwarteten VERSPÄTUNGEN! \| DB info Card für HA | 1,077 | cmt_rate | 0.0214 | 4.07 |
| `o0AjxMTRvto` | 🧠 So speicherst du JAHRE an Home Assistant Daten ohne Chaos | 2,065 | cmt_rate | 0.0203 | 3.84 |
| `4pZEg3QWpDU` | Deutschland Energiewende: Wallbox, Smart Meter & Herausforderungen #shorts | 814 | reply_rate | 0.0000 | -3.76 |
| `EQWpfq-q4Jc` | Was Testen? FP300, Huebridge-Migration oder was? #shorts | 1,476 | reply_rate | 0.0000 | -3.76 |
| `66IVRB10bVk` | Aqara Prime Day Deals: Smarte Gadgets Günstig! #shorts | 969 | reply_rate | 0.0000 | -3.76 |
| `ffBnC1nVkJI` | ChatGPT-Trick: Wie du dein Home Assistant verbesserst! | 4,822 | reply_rate | 0.0000 | -3.76 |

_7 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![TheT_Flow: title/description/thumbnail edit history](../../figures/ch_TheT_Flow_edits.png)

*TheT_Flow: title/description/thumbnail edit history*


4 of 279 videos have more than one recorded title: 0 were re-titled outside any A/B rotation (a real creator edit), 4 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 4 videos total show YouTube A/B variant rotation. 3 videos have more than one recorded description, 73 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 0 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 67.1 (95% CI 65.4-68.6) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 40.9% (95% CI 35.1%-46.6%) | 30.0% |
| share with an emoji | 53.8% (95% CI 47.7%-59.5%) | 10.3% |
| share with "!" | 74.6% (95% CI 69.5%-79.6%) | 21.2% |
| share with "?" | 20.8% (95% CI 16.1%-25.8%) | 15.3% |
| share with a #hashtag | 30.8% (95% CI 25.8%-36.2%) | 15.7% |

n=279 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 95 of 103 in this channel's tracked window (92.2% day coverage).
- Samples per video: 259.7 (72,468 `video_stats` rows across 279 videos).
- `likes` NULL rate: 4.2% (`/next` fetch failures, not zero likes).
- Tier composition: cold=130, warm=107, cool=41, hot=1.
- Comments fetched (our coverage, not YouTube's counter): 4,978 rows across the channel's videos; 8 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 80 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 58h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. The single most extreme like-rate outlier in this batch is a 5-view video with 2 likes** — confidence: high

„Mit HOME ASSISTANT bei der WM ⚽ zum SIEG! 🏆“ has 5 observed views and a like rate of 40% (z=19.6) — almost certainly 2 likes on 5 views. This is the exact small-N ratio-inflation case the audit brief describes; it says nothing about the channel's real engagement and should not be read as one.

**2. Emoji-heavy title style, worth reading against the §5 profile table** — confidence: low

Titles in the outlier table alone carry ⚽🏆🕯❤️🤯🚉🧠, more than any other channel's outlier table in this batch. See the bootstrapped emoji-share comparison in §5.

**3. A cluster of Shorts collapse to reply_rate zero, the same artefact seen elsewhere** — confidence: low

Nine videos share the identical z=-3.76 on reply_rate, several tagged #shorts — consistent with a small absolute comment count producing a repeatable, uninformative ratio rather than nine separate findings.

## 8. Kurzfassung (German)

Der auffälligste Ausreißer bei T-Flow Smart Home ist ein Video mit nur 5 gemessenen Aufrufen und vermutlich 2 Likes — das ergibt rechnerisch eine Like-Rate von 40%, sagt aber bei so wenigen Aufrufen nichts über echtes Publikumsinteresse aus.
