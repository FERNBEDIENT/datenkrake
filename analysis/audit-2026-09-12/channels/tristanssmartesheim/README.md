# tristanssmartesheim

`tristanssmartesheim` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `tristanssmartesheim` |
| Title (verbatim) | Tristans Smartes Heim |
| Channel id | `UCe06G4hqXjUlYhB-rDmns4g` |
| Tracked since | 2026-05-25 20:05 UTC |
| Onboarding cohort | `cohort_20260525` |
| Group: size (`grp_size`) | `size_10k_30k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_weekly` |
| Group: livestream intensity (`grp_livestream`) | `stream_rare` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_some` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260525` |
| Subscribers (latest observed) | 14,100 |
| Videos tracked | 300 |
| Shorts | 93 (31.0%) |
| Livestream archives | 2 (0.7%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![tristanssmartesheim: uploads per month over the full archive](../../figures/ch_tristanssmartesheim_archive.png)

*tristanssmartesheim: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 31.0% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![tristanssmartesheim: video-duration distribution](../../figures/ch_tristanssmartesheim_duration.png)

*tristanssmartesheim: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 300 videos with >0 observed views: **0.610**.

![tristanssmartesheim: view tail (CCDF) and Lorenz curve](../../figures/ch_tristanssmartesheim_viewtail.png)

*tristanssmartesheim: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![tristanssmartesheim: view trajectories of the most-sampled videos](../../figures/ch_tristanssmartesheim_growth.png)

*tristanssmartesheim: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![tristanssmartesheim: view-rate distribution and decay shape](../../figures/ch_tristanssmartesheim_velocity.png)

*tristanssmartesheim: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![tristanssmartesheim: publishing weekday x hour heatmap](../../figures/ch_tristanssmartesheim_cadence.png)

*tristanssmartesheim: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **1.85%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.28%** (corpus median 0.13%).

![tristanssmartesheim: engagement ratios vs views](../../figures/ch_tristanssmartesheim_engagement.png)

*tristanssmartesheim: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `O7gU05n-ymg` | Batterie-Präsenzmelder mit Zonen für 30€ – taugt der Meross MS605? | 1,828 | cmt_rate | 0.0361 | 11.92 |
| `J_fUDilsWJE` | Dashboards sind überflüssig: Mein Ansatz in Home Assistant | 4,919 | cmt_rate | 0.0258 | 8.23 |
| `V0K4SZXIgQE` | Episode 8 - Wer ist Daniel?, HA-Release wann?,HA Unterstützung,YT-Insides | 639 | cmt_rate | 0.0203 | 6.27 |
| `U6xC244W2rE` | QuickTipp: (Terrassen-)Tür-Hinweis bei Hitze abspielen mit Home Assistant und Node-RED | 1,500 | cmt_rate | 0.0200 | 6.15 |
| `f20gkhwVXBw` | Home Assistant Community Vorstellung 2024 | 857 | cmt_rate | 0.0187 | 5.67 |
| `IlXUO5HDJoc` | Episode 20: Smart Home Squad | 390 | cmt_rate | 0.0179 | 5.42 |
| `MGT_4Pd6mFQ` | Mein Neustart auf Youtube | 3,431 | like_rate | 0.0755 | 5.26 |
| `NSs1x2n_d1I` | Keine abgebrochenen Automationen nach Neustart mehr: Der Datetime-Helfer Trick | 2,658 | like_rate | 0.0741 | 5.13 |
| `OiV3N8UbCwI` | Episode #11 - Whg.-Update, PV-Fachgeplänkel, eAuto-Optionen, Werden wir erkannt?, Community-Days | 583 | cmt_rate | 0.0172 | 5.13 |
| `aCQnc5kkGJ4` | Automation unterbinden, wenn Schalter getätigt | 2,221 | cmt_rate | 0.0171 | 5.12 |
| `OB1mp1UBtXg` | Episode #14 - Eure Meinung ist gefragt, quält uns Youtube?, Messebuche | 941 | cmt_rate | 0.0170 | 5.08 |
| `CmOwy88fZlE` | Home Assistant Automationen erklärt: Der komplette Beginner-Guide | 5,888 | like_rate | 0.0717 | 4.91 |
| `OayMwpqS0A0` | Episode 5-Dashboard sinnlos?, neue Studio-Ausstattung, YT-Aufhören?, Smarthome Community Forums | 824 | cmt_rate | 0.0158 | 4.64 |
| `O7gU05n-ymg` | Batterie-Präsenzmelder mit Zonen für 30€ – taugt der Meross MS605? | 1,828 | like_rate | 0.0635 | 4.15 |
| `BvHk5PmGhWA` | 10 Tipps für den Flow Editor in Home Assistant! C.A.F.E im Test | 7,218 | like_rate | 0.0619 | 4.01 |

_26 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![tristanssmartesheim: title/description/thumbnail edit history](../../figures/ch_tristanssmartesheim_edits.png)

*tristanssmartesheim: title/description/thumbnail edit history*


25 of 300 videos have more than one recorded title: 25 were re-titled outside any A/B rotation (a real creator edit), 0 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 0 videos total show YouTube A/B variant rotation. 4 videos have more than one recorded description, 44 more than one thumbnail.

Publish→edit lag could not be measured for any of this channel's title edits: all 25 took place on archive videos where our first title observation is the onboarding backfill rather than the publication, so the lag is unobservable, not zero.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 61.7 (95% CI 59.7-63.7) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 25.3% (95% CI 20.7%-30.3%) | 30.0% |
| share with an emoji | 2.0% (95% CI 0.7%-3.7%) | 10.3% |
| share with "!" | 16.7% (95% CI 12.7%-21.0%) | 21.2% |
| share with "?" | 25.0% (95% CI 20.0%-30.0%) | 15.3% |
| share with a #hashtag | 28.7% (95% CI 23.3%-34.0%) | 15.7% |

n=300 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 103 of 111 in this channel's tracked window (92.8% day coverage).
- Samples per video: 172.1 (51,641 `video_stats` rows across 300 videos).
- `likes` NULL rate: 8.5% (`/next` fetch failures, not zero likes).
- Tier composition: cold=191, warm=96, cool=13.
- Comments fetched (our coverage, not YouTube's counter): 7,074 rows across the channel's videos; 3 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 90 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 169h (mostly the May/June collector ramp-up).

## 7. Anomalies and open questions

**1. A block of #homeassistant/#nodered Shorts land on an identical reply-rate outlier** — confidence: low

17 different Shorts (mostly tutorial-style „Wie...?“ titles tagged #homeassistant #nodered) all carry the identical z=-3.57 on reply_rate. As with technikinside, an identical z across many videos indicates a shared small denominator (very few total comments per Short), not 17 independent findings.

**2. Top comment-rate outlier is a genuine product review, not a giveaway** — confidence: medium

„Batterie-Präsenzmelder mit Zonen für 30€ – taugt der Meross MS605?“ (z=11.8) has no giveaway or milestone framing in the title; unlike most other top outliers in this batch, this one plausibly reflects organic audience interest in a specific product question rather than a structural comment-driving mechanic.

## 8. Kurzfassung (German)

Bei Tristans Smartes Heim fällt eine Gruppe von 17 kurzen #homeassistant-Videos auf, die alle exakt dieselbe (sehr niedrige) Antwortrate auf Kommentare zeigen — das liegt daran, dass diese Videos insgesamt nur sehr wenige Kommentare haben, wodurch das Verhältnis leicht auf denselben Wert fällt. Der stärkste Kommentar-Ausreißer ist dagegen ein echtes Produkt-Video ohne Gewinnspiel-Anreiz.
