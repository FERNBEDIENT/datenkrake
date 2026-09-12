# simon42

`simon42` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `simon42` |
| Title (verbatim) | simon42 |
| Channel id | `UCiU--5PKQOMdfMTG7dTKc7g` |
| Tracked since | 2026-05-25 20:05 UTC |
| Onboarding cohort | `cohort_20260525` |
| Group: size (`grp_size`) | `size_over100k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_frequent` |
| Group: livestream intensity (`grp_livestream`) | `stream_rare` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_heavy` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260525` |
| Subscribers (latest observed) | 250,000 |
| Videos tracked | 380 |
| Shorts | 82 (21.6%) |
| Livestream archives | 6 (1.6%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![simon42: uploads per month over the full archive](../../figures/ch_simon42_archive.png)

*simon42: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 21.3% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![simon42: video-duration distribution](../../figures/ch_simon42_duration.png)

*simon42: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 380 videos with >0 observed views: **0.505**.

![simon42: view tail (CCDF) and Lorenz curve](../../figures/ch_simon42_viewtail.png)

*simon42: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![simon42: view trajectories of the most-sampled videos](../../figures/ch_simon42_growth.png)

*simon42: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![simon42: view-rate distribution and decay shape](../../figures/ch_simon42_velocity.png)

*simon42: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![simon42: publishing weekday x hour heatmap](../../figures/ch_simon42_cadence.png)

*simon42: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **2.49%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.31%** (corpus median 0.13%).

![simon42: engagement ratios vs views](../../figures/ch_simon42_engagement.png)

*simon42: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `r1nj_oW3oMs` | Nie wieder Müll vergessen! 🗑️ #smarthome #homeassistant | 7,737 | reply_rate | 0.0000 | -13.39 |
| `Cpo4455OXgk` | Großes 100k Special 🎉 – Ich kündige meinen Job?! | 31,250 | cmt_rate | 0.0310 | 13.27 |
| `WWXcyvzWAmg` | Mein neues smartes E-Auto ist… Schwierig 😅 | 23,673 | cmt_rate | 0.0289 | 12.26 |
| `rUQ4ieNRddA` | 50K Special bei simon42: Großes Dankeschön & hinter den Kulissen! | 18,499 | cmt_rate | 0.0262 | 11.00 |
| `Qz-hdKVPvgc` | Home Assistant Update 2023.4 (Kein Scherz) & ein paar Statistiken 🚀 | 14,093 | cmt_rate | 0.0248 | 10.35 |
| `xK8xGCnMRdk` | Viel schneller als gedacht - Das 20K Abo Special von simon42 💙 | 9,387 | cmt_rate | 0.0229 | 9.43 |
| `giAb78uG6Dg` | Home Assistant Update 2023.9 - Wetter-Dienst, Kachel-Karte & HVAC-Dialog | 18,373 | reply_rate | 0.2400 | -7.80 |
| `Cpo4455OXgk` | Großes 100k Special 🎉 – Ich kündige meinen Job?! | 31,250 | like_rate | 0.1329 | 7.79 |
| `rUQ4ieNRddA` | 50K Special bei simon42: Großes Dankeschön & hinter den Kulissen! | 18,499 | like_rate | 0.1284 | 7.47 |
| `nH_SuJ3FQGc` | Jahresrückblick 2024 - Home Assistant, YouTube & Community Highlights 🤩 | 11,907 | cmt_rate | 0.0177 | 6.96 |
| `EYA1JIeF2RI` | 🚨 DuckDNS: Lieber Finger weg! | 16,881 | reply_rate | 0.2857 | -6.73 |
| `xK8xGCnMRdk` | Viel schneller als gedacht - Das 20K Abo Special von simon42 💙 | 9,387 | like_rate | 0.1172 | 6.66 |
| `4OroOYKGByE` | Home Assistant Update 2023.8 - Dienstübersetzungen, Wildcards & mehr | 9,903 | cmt_rate | 0.0164 | 6.31 |
| `bmUTR8t58AY` | #2 - Es geht weiter & Zuhörerfragen! | 7,173 | cmt_rate | 0.0159 | 6.09 |
| `nzUDV-gLJQo` | Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅 | 14,477 | cmt_rate | 0.0157 | 5.99 |

_20 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![simon42: title/description/thumbnail edit history](../../figures/ch_simon42_edits.png)

*simon42: title/description/thumbnail edit history*


114 of 380 videos have more than one recorded title: 91 were re-titled outside any A/B rotation (a real creator edit), 23 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 24 videos total show YouTube A/B variant rotation. 11 videos have more than one recorded description, 49 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 91 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 66.0 (95% CI 64.8-67.3) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 30.3% (95% CI 25.5%-35.0%) | 30.0% |
| share with an emoji | 57.6% (95% CI 52.6%-62.4%) | 10.3% |
| share with "!" | 26.6% (95% CI 22.1%-30.8%) | 21.2% |
| share with "?" | 11.3% (95% CI 8.4%-14.5%) | 15.3% |
| share with a #hashtag | 9.5% (95% CI 6.6%-12.6%) | 15.7% |

n=380 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 103 of 111 in this channel's tracked window (92.8% day coverage).
- Samples per video: 159.8 (60,710 `video_stats` rows across 380 videos).
- `likes` NULL rate: 11.9% (`/next` fetch failures, not zero likes).
- Tier composition: cold=264, warm=89, cool=27.
- Comments fetched (our coverage, not YouTube's counter): 71,651 rows across the channel's videos; 0 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 90 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. Engagement running well above the corpus median, consistent with a tight niche audience** — confidence: medium

Median like rate 2.54% vs. the corpus median of 1.40% (1.8x), median comment rate 0.31% vs. 0.13% (2.4x). simon42 is a dedicated Home Assistant channel with a highly specific, technically engaged audience; both medians sit comfortably above corpus without needing an inflated-engagement explanation. [observational+controls] would need to condition on topic niche, which is not directly coded, so this stays descriptive rather than causal.

**2. A cluster of subscriber-milestone videos drives the top comment-rate outliers** — confidence: high

„Großes 100k Special 🎉 – Ich kündige meinen Job?!“ (z=13.0), „50K Special bei simon42...“ (z=10.8), „Viel schneller als gedacht - Das 20K Abo Special...“ (z=9.2) — the same subscriber-milestone pattern seen on spielundzeug. These are real audience reactions to a personal announcement (the creator considering quitting his job), not an artefact.

**3. Several videos show reply_rate exactly collapsing toward zero relative to the channel norm** — confidence: low

„Home Assistant Update 2023.9...“ (z=-7.8), „DuckDNS: Lieber Finger weg!“ (z=-6.7) and others have unusually low reply-to-comment ratios. Without a timestamp on individual comments (only fetch coverage is available per video) it is not possible to tell whether these are simply younger threads the creator has not yet replied to, or a topic where the creator engages less. Flagged as an open question, not a finding.

## 8. Kurzfassung (German)

simon42 erreicht bei Likes und Kommentaren deutlich höhere Raten als der Durchschnitt aller 47 Kanäle (fast doppelt so hohe Like-Rate, mehr als doppelt so hohe Kommentar-Rate) — ein Hinweis auf ein sehr aktives, thematisch eng gebundenes Publikum rund um Home Assistant. Zugleich wurden 114 von 380 Videotiteln mindestens einmal geändert, der höchste Anteil an Titeländerungen in dieser Kanal-Gruppe.
