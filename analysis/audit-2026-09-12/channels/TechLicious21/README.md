# TechLicious21 -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | TechLicious21 |
| title (verbatim) | TechLicious |
| channel id | UCXKmTBTiP4rH3hjGgyDH98Q |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_10k_30k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 14,100 |
| videos tracked | 178 |
| shorts | 7 (3.9%) |
| livestreams | 13 (7.3%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

TechLicious21 has been fully dormant in the tracked window: `uploads_per_week`=0.0, 172 of 178 videos in the `cold` tier, none `hot`.

## 2. Corpus shape

### Publication timeline (`archive`)

![TechLicious21 uploads per month](../../figures/ch_TechLicious21_archive.png)

### Duration distribution (`duration`)

![TechLicious21 duration distribution](../../figures/ch_TechLicious21_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![TechLicious21 view concentration](../../figures/ch_TechLicious21_viewtail.png)

Gini coefficient of views across this channel's videos: 0.670


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![TechLicious21 view trajectories](../../figures/ch_TechLicious21_growth.png)

### View-rate distribution and decay shape (`velocity`)

![TechLicious21 view velocity](../../figures/ch_TechLicious21_velocity.png)

### Publishing rhythm (`cadence`)

![TechLicious21 publishing rhythm](../../figures/ch_TechLicious21_cadence.png)

## 4. Engagement

Like-rate median (this channel): 2.53% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.270% vs. corpus 0.127%.

![TechLicious21 engagement ratios](../../figures/ch_TechLicious21_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| t9Z97RA0aL4 | Meine ALEXA Smart Home Geräte! Smart Home Gadgets Part 2 | 2,505 | cmt_rate | 0.02076 | 8.6 |
| bOjC4eMSQH0 | Die GÜNSTIGSTEN (besten) Marken für euer SMART HOME - Alexa und Co. | 4,840 | cmt_rate | 0.01901 | 7.7 |
| 8uGDcR1qiGI | Ipad für Uni/Schule? So wirst du organisierter! | 454 | cmt_rate | 0.01762 | 7.1 |
| 0mu8ppi3lKU | Next Level Smart Home - Routinen für Alexa und Co! | 9,413 | cmt_rate | 0.01721 | 6.9 |
| 6qVWQJGK7Zw | Die perfekte APPLE WATCH für dich!  Meine EMPFEHLUNG | 615 | cmt_rate | 0.01626 | 6.4 |
| RBL7lfgah5Y | Das erwartet euch! | 556 | cmt_rate | 0.01619 | 6.4 |
| aqQP6IOovgo | VERRÜCKTE ALEXA PROJEKTE und NEUIGKEITEN - Alexa auf dem MOND? | 998 | cmt_rate | 0.01503 | 5.9 |
| bTN0ssN8M8M | MEHR Akku mit diesen Tipps und Tricks! | 873 | cmt_rate | 0.01489 | 5.8 |
| u3utO03hUNE | Kennst du alle iPhone Tipps und Tricks? | 555 | cmt_rate | 0.01441 | 5.6 |
| u3UUsiWuRtg | Lohnt sich ein iPad PRO? Welches iPad kaufen? Das solltet ihr bedenken! | 2,796 | cmt_rate | 0.01288 | 4.8 |


The largest outliers are again mostly small-view comment-rate spikes ("Meine ALEXA Smart Home Geräte! Smart Home Gadgets Part 2", 2,505 views, z=8.6; "Die GÜNSTIGSTEN (besten) Marken für euer SMART HOME", 4,840 views, z=7.7). Several sit at views under 1,000 ("Ipad für Uni/Schule? So wirst du organisierter!", 454 views, z=7.1) and should be read with the small-N caveat.


## 5. Editorial behaviour

![TechLicious21 edit history](../../figures/ch_TechLicious21_edits.png)

- 0 of 178 videos have more than one observed title (0.0%). Of those, 0 are a genuine creator retitle (no A/B rotation on that video) and 0 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 0 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 0 videos have more than one observed description; 1 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding).

This is the cleanest editorial record in the batch: **0** multi-title videos, 0 multi-description, only 1 video with more than one thumbnail row out of 178. The channel appears to essentially never revisit a video after publication.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 55.0 (95% CI 52.5-57.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 46.1% (95% CI 38.8-53.4%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 1.1% (95% CI 0.0-2.8%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 67.4% (95% CI 60.7-74.2%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 1.7% (95% CI 0.0-3.9%) | 14.3% (95% CI 13.9-14.8%) |

_n=178 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 94 of 103 days in this channel's tracked window (91.3% day coverage).
- 5,189 `video_stats` rows for this channel, 29.2 samples/video on average.
- Tier composition (current): cold=172, warm=6.
- `likes` NULL rate for this channel's samples: 10.0% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 3.4% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (3.9% shorts vs. 3.4% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-02) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 4 other flagged low-coverage run(s) of >=6h, 253h total.
- `comments_meta`: 5,120 comment rows fetched, 5 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. No anomaly survived the within-channel robust-z screen at a magnitude beyond ordinary small-view-count noise. TechLicious21's editorial behaviour (near-zero retitling/rethumbnailing) and dormant upload cadence make it one of the least eventful channels in this batch -- itself a real, if unexciting, finding.


## 8. Kurzfassung

TechLicious21 ist seit Beginn der Beobachtung inaktiv (keine neuen Uploads) und hat mit Abstand die geringste redaktionelle Nachbearbeitung in dieser Stichprobe: kein einziges der 178 erfassten Videos wurde umbenannt, und nur eines hat je ein zweites Vorschaubild bekommen. Die auffaelligsten Kommentarraten haengen wie bei anderen kleineren Kanaelen vor allem mit geringen Aufrufzahlen zusammen und sind statistisch wenig aussagekraeftig.
