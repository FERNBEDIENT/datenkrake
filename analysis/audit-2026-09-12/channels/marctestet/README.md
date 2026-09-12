# marctestet

`marctestet` — batch 1 of 4, Datenkrake audit 2026-09-12.

## 1. Identity

| field | value |
|---|---|
| Handle | `marctestet` |
| Title (verbatim) | Marc testet... |
| Channel id | `UCJJ0fiqPkZ3obx-JWU13YJQ` |
| Tracked since | 2026-06-19 12:03 UTC |
| Onboarding cohort | `cohort_20260619` |
| Group: size (`grp_size`) | `size_10k_30k` |
| Group: format (`grp_format`) | `format_mixed` |
| Group: cadence (`grp_cadence`) | `cadence_frequent` |
| Group: livestream intensity (`grp_livestream`) | `stream_some` |
| Group: sponsor disclosure (`grp_sponsor`) | `sponsor_some` |
| Group: onboarding cohort (`grp_cohort`) | `cohort_20260619` |
| Subscribers (latest observed) | 24,800 |
| Videos tracked | 347 |
| Shorts | 54 (15.6%) |
| Livestream archives | 39 (11.2%) |

**Two structural caveats that apply to every one of the 47 channels:** `channels.country` and `channels.created_at` are 100% NULL, so no geography or channel-age grouping is possible anywhere in this audit. Archive videos were backfilled at onboarding, so `videos.first_seen_at` reflects when *we* started tracking the video, not when it was published — growth before tracking began was never observed.

## 2. Corpus shape

### Publication timeline

![marctestet: uploads per month over the full archive](../../figures/ch_marctestet_archive.png)

*marctestet: uploads per month over the full archive*


### Duration distribution

This channel's `duration_s` NULL rate: 15.6% (corpus-wide NULL rate: 32.5%, n=15,131 usable).

![marctestet: video-duration distribution](../../figures/ch_marctestet_duration.png)

*marctestet: video-duration distribution*


### View tail (CCDF + Lorenz)

Gini coefficient of views across this channel's 347 videos with >0 observed views: **0.667**.

![marctestet: view tail (CCDF) and Lorenz curve](../../figures/ch_marctestet_viewtail.png)

*marctestet: view tail (CCDF) and Lorenz curve*


## 3. Growth and dynamics

### View trajectories, most-sampled videos

Picked by raw sample count (top 12), gap-masked around the 207h collector blackout 2026-08-07..08-15.

![marctestet: view trajectories of the most-sampled videos](../../figures/ch_marctestet_growth.png)

*marctestet: view trajectories of the most-sampled videos*


_Rendering note (`ch_common.fig_growth`, applies to every channel report, not fixed here per the no-edit rule on shared scripts): in a 3-row grid each row's panel title (`video_id  n=...`) sits close enough to the row above's x-axis tick labels to visually overlap in the saved PNG. The underlying data and axis scales are unaffected — only the video-id/n label at the top of a lower-row panel and the numeric x-ticks directly above it are momentarily hard to read together. Worth a subplot-spacing fix in `ch_common.py` before the synthesis pass reuses these figures.

### View-rate distribution and decay shape

![marctestet: view-rate distribution and decay shape](../../figures/ch_marctestet_velocity.png)

*marctestet: view-rate distribution and decay shape*


### Upload rhythm (weekday x hour, UTC)

![marctestet: publishing weekday x hour heatmap](../../figures/ch_marctestet_cadence.png)

*marctestet: publishing weekday x hour heatmap*


## 4. Engagement

This channel's median like rate: **2.88%** (corpus median 1.40%). Median comment rate (our fetch coverage, not YouTube's counter): **0.76%** (corpus median 0.13%).

![marctestet: engagement ratios vs views](../../figures/ch_marctestet_engagement.png)

*marctestet: engagement ratios vs views*


### Within-channel robust-z outliers (|z| ≥ 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `sDEQaKxgjBk` | 10000 Abo Spezial : Hintergrundinfos und eine Powerstation zu gewinnen. | 2,052 | cmt_rate | 0.1301 | 23.15 |
| `tor0ynr6mfs` | Jahresrückblick 2025 Highlights und Ausblick auf 2026 | 1,475 | cmt_rate | 0.0766 | 13.04 |
| `sDEQaKxgjBk` | 10000 Abo Spezial : Hintergrundinfos und eine Powerstation zu gewinnen. | 2,052 | like_rate | 0.1774 | 10.40 |
| `6qTMKtaEzVc` | Topdon TC001 Wärmebildkamera 7500 Abos spezial mit Verlosung. | 1,612 | cmt_rate | 0.0614 | 10.17 |
| `4_iacUhsWiE` | Händler für Balkonkraftwerke SICATRON:  Welche Marken sind gut welche Probleme gibt es ?? | 2,528 | cmt_rate | 0.0593 | 9.78 |
| `k--kq_En72Y` | Warum der hohe Benzinpreis KEIN Problem ist?! | 4,093 | cmt_rate | 0.0581 | 9.55 |
| `Fg1LYNlRKBI` | Endlich neue Bürostühle für meine Gäste: CLOUVOU Master Seat | 367 | cmt_rate | 0.0545 | 8.86 |
| `UikTxQPidRw` | Wie spricht man Bluetti richtig aus? | 4,713 | reply_rate | 0.0000 | -7.30 |
| `Fqi34LIz7R4` | Zendure SolarFlow 2400 Pro | 162,386 | reply_rate | 0.0000 | -7.30 |
| `sEAqpRp58s8` | Jackery Neues Balkonkrafwerk mit Speicher | 6,363 | reply_rate | 0.0000 | -7.30 |
| `cEEghUsHiK0` | Videodrehtage mit Money for Future auf der Intersolar 2024 | 3,216 | reply_rate | 0.0000 | -7.30 |
| `xZdGEiGB9to` | Vergleich Langstrecke Verbrenner gegen E-Auto. Kosten und Herausforderungen. | 6,308 | cmt_rate | 0.0423 | 6.57 |
| `8-wAaAuskO4` | 10000 Abo Spezial Verlosung der Powerstation. | 1,240 | cmt_rate | 0.0419 | 6.49 |
| `6qTMKtaEzVc` | Topdon TC001 Wärmebildkamera 7500 Abos spezial mit Verlosung. | 1,612 | reply_rate | 0.0707 | -6.46 |
| `J1GqymLtxG0` | Warum E-Mobiltät in Deutschland nicht voran kommt und in anderen Ländern besser läuft ! | 5,052 | cmt_rate | 0.0388 | 5.90 |

_23 further outlier rows not shown; see §7 for the interpretation of the strongest ones._

## 5. Editorial behaviour

![marctestet: title/description/thumbnail edit history](../../figures/ch_marctestet_edits.png)

*marctestet: title/description/thumbnail edit history*


7 of 347 videos have more than one recorded title: 4 were re-titled outside any A/B rotation (a real creator edit), 3 were re-titled while YouTube was also rotating variants on that video (the two are counted separately since a rotation is YouTube serving bundles, not the creator editing anything). 5 videos total show YouTube A/B variant rotation. 5 videos have more than one recorded description, 53 more than one thumbnail.

Publish→edit lag is measurable for 2 title change(s) on videos published *after* tracking began (median 0.00 days); 2 further edited archive videos are excluded from the lag statistic because our first title observation for them is the onboarding backfill, not the publication — their true edit lag is unobservable.

### Title profile vs. the 47-channel corpus

| metric | this channel (95% bootstrap CI) | corpus reference |
|---|---|---|
| title length (characters) | 69.5 (95% CI 67.2-71.7) | 59.2 |
| share with an ALL-CAPS word (≥3 letters) | 31.4% (95% CI 26.5%-36.3%) | 30.0% |
| share with an emoji | 0.0% (95% CI 0.0%-0.0%) | 10.3% |
| share with "!" | 23.9% (95% CI 19.6%-28.2%) | 21.2% |
| share with "?" | 20.2% (95% CI 15.9%-24.5%) | 15.3% |
| share with a #hashtag | 17.6% (95% CI 13.5%-21.9%) | 15.7% |

n=347 canonical titles. Caps/emoji/marker detection is regex-based (heuristic): ALL-CAPS requires a 3+ letter run (catches DIY/LIVE/TEST-style words, not 1-2 letter acronyms); emoji detection covers the main Unicode emoji blocks but is not exhaustive.

## 6. Data quality for this channel

- Days with ≥1 sample: 79 of 86 in this channel's tracked window (91.9% day coverage).
- Samples per video: 129.0 (44,777 `video_stats` rows across 347 videos).
- `likes` NULL rate: 0.1% (`/next` fetch failures, not zero likes).
- Tier composition: cold=245, warm=70, cool=32.
- Comments fetched (our coverage, not YouTube's counter): 32,598 rows across the channel's videos; 3 videos have comments disabled.
- **The 207-hour collector blackout (2026-08-07 00:00 → 08-15 14:00 UTC) falls inside this channel's tracked window** and is masked out of the growth/velocity figures above.
- 60 further flagged low-coverage run(s) from `coverage_gaps.csv` overlap this channel's window, totalling 4h (mostly the May/June collector ramp-up).

Comment-fetch coverage for this channel is unusually deep for its size; see §7 for the full comparison against the corpus and against tech_sweety, onboarded in the same wave.


## 7. Anomalies and open questions

**1. Comment-fetch coverage per video is far above the corpus norm, but the evidence points to real audience behaviour rather than a one-off aggressive crawl** — confidence: medium

marctestet has a median of 46 fetched comment rows per video (mean 94) against a corpus-wide median of 6 (mean 35) — roughly 7-8x the typical channel. `comments_meta.last_fetched_at` for this channel spans 2026-06-26 through 2026-09-12, i.e. the whole post-onboarding window rather than a single burst, which argues against „we just happened to crawl this channel once, very hard“. The channel's own median comment rate (0.76% of views) is also ~6x the corpus median (0.13%), roughly matching the elevated comment-count multiplier — if the effect were purely a fetch-depth artefact unrelated to actual comment volume, the rate and the raw count would not be expected to move together this closely. `api_calls` is empty, so a differential collector policy per channel cannot be ruled out directly; this stays a medium-confidence read, not a proven one. [observational+controls]

**2. Near-zero likes-NULL rate (0.09%)** — confidence: medium

Only 0.09% of this channel's video_stats rows are missing a likes value, the lowest in this batch alongside tech_sweety (also cohort_20260619). Both late-onboarded channels sit far below the first-wave channels (spielundzeug 14.2%, CTechMedia 31.0%). Consistent with the collector's `/next` fetch having become more reliable over the life of the project, though this is inferred from timestamps, not from `api_calls` (empty).

**3. Subscriber and giveaway specials again top the outlier list** — confidence: high

„10000 Abo Spezial : Hintergrundinfos und eine Powerstation zu gewinnen.“ (z=22.0 cmt_rate, z=9.9 like_rate) and „Topdon TC001 Wärmebildkamera 7500 Abos spezial mit Verlosung.“ (z=9.7) both combine a subscriber milestone with a product giveaway — the same explainable pattern as other channels in this batch.

## 8. Kurzfassung (German)

Bei marctestet wurden pro Video deutlich mehr Kommentare erfasst als im übrigen Datensatz üblich (im Schnitt 46 statt 6 pro Video) — die Erfassungszeitpunkte verteilen sich über die gesamte Beobachtungsspanne des Kanals und nicht nur auf einen einzelnen Abruf, was eher für ein wirklich kommentarfreudiges Publikum spricht als für einen einmaligen, besonders intensiven Datenabruf. Ganz sicher lässt sich das ohne Protokolle der einzelnen Abrufe aber nicht sagen.
