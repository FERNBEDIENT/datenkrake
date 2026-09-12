# meinesmartewelt -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | meinesmartewelt |
| title (verbatim) | Meine smarte Welt |
| channel id | UCPpzG1lA071gQegxfKoKiqQ |
| tracked since | 2026-05-27 15:49 UTC |
| onboarding cohort | cohort_20260527 |
| grp_size | size_3k_10k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_unknown |
| grp_cohort | cohort_20260527 |
| subscribers (latest observed) | 8,310 |
| videos tracked | 245 |
| shorts | 141 (57.6%) |
| livestreams | 1 (0.4%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

## 2. Corpus shape

### Publication timeline (`archive`)

![meinesmartewelt uploads per month](../../figures/ch_meinesmartewelt_archive.png)

### Duration distribution (`duration`)

![meinesmartewelt duration distribution](../../figures/ch_meinesmartewelt_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![meinesmartewelt view concentration](../../figures/ch_meinesmartewelt_viewtail.png)

Gini coefficient of views across this channel's videos: 0.691


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![meinesmartewelt view trajectories](../../figures/ch_meinesmartewelt_growth.png)

### View-rate distribution and decay shape (`velocity`)

![meinesmartewelt view velocity](../../figures/ch_meinesmartewelt_velocity.png)

### Publishing rhythm (`cadence`)

![meinesmartewelt publishing rhythm](../../figures/ch_meinesmartewelt_cadence.png)

## 4. Engagement

Like-rate median (this channel): 1.17% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.099% vs. corpus 0.127%.

![meinesmartewelt engagement ratios](../../figures/ch_meinesmartewelt_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| CszCHPCVRNw | Home Assistant 2023.4 | 294 | cmt_rate | 0.02721 | 17.9 |
| tparXKW6MvA | Home Assistant Adventskalender - @MeinedigitaleWelt | 182 | cmt_rate | 0.02198 | 14.3 |
| eICILtPeAyE | Home Assistant Adventskalender -  @MeinedigitaleWelt | 253 | cmt_rate | 0.01581 | 10.1 |
| pcEl9pI1m9g | Home Assistant Adventskalender - @MeinedigitaleWelt | 133 | cmt_rate | 0.01504 | 9.6 |
| 0wyQb8Slbr4 | Altes NAS zu langsam? 🐌 Warum das UGREEN KI NAS IDX 6011 pro mein neues Setup ist! | 910 | cmt_rate | 0.01429 | 9.1 |
| EVnNjFZQLgo | Home Assistant Adventskalender - @MeinedigitaleWelt | 224 | cmt_rate | 0.01339 | 8.4 |
| cCibQ4Vvwa0 | Dieser Alarm öffnet deine Rollläden! X-Sense Smarte Rauchmelder FS121 + Home Assistant (ohne Bohren) | 937 | cmt_rate | 0.01281 | 8.1 |
| 4XZKVtiIop4 | Smarte Garage 2.0: Neue Syntax & Positions-Berechnung ohne Zusatz-Sensoren | 2,059 | cmt_rate | 0.01214 | 7.6 |
| LCIRqJu261I | Home Assistant Community Showcase - Entdecke die Vielfalt unserer deutschsprachigen YouTuber! | 533 | cmt_rate | 0.01126 | 7.0 |
| 9kKLjXAdqGo | Samsung One UI 6.0 auf Basis von Android 14 | 271 | cmt_rate | 0.01107 | 6.9 |


Five of the top outliers share the near-identical verbatim title "Home Assistant Adventskalender - @MeinedigitaleWelt" (and one variant with a double space, "Home Assistant Adventskalender -  @MeinedigitaleWelt") -- a daily Advent-calendar upload series, each entry with modest views (133-294) and an elevated comment-rate (z between 8.4 and 17.7). [speculative] This is consistent with two compounding, both innocent, effects: small view counts inflate ratios, and a themed daily series tends to concentrate a loyal audience's comments across many low-view entries rather than one popular video.


## 5. Editorial behaviour

![meinesmartewelt edit history](../../figures/ch_meinesmartewelt_edits.png)

- 6 of 245 videos have more than one observed title (2.4%). Of those, 1 are a genuine creator retitle (no A/B rotation on that video) and 5 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 5 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 1 videos have more than one observed description; 71 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=2): 0.19 days.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 65.0 (95% CI 59.0-69.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 2.4% (95% CI 0.8-4.5%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 4.9% (95% CI 2.4-7.8%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 29.0% (95% CI 23.3-34.7%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 0.4% (95% CI 0.0-1.2%) | 14.3% (95% CI 13.9-14.8%) |

_n=245 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 101 of 109 days in this channel's tracked window (92.7% day coverage).
- 71,972 `video_stats` rows for this channel, 293.8 samples/video on average.
- Tier composition (current): cold=93, cool=15, warm=137.
- `likes` NULL rate for this channel's samples: 4.7% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 55.9% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (57.6% shorts vs. 55.9% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-05-27) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 10 other flagged low-coverage run(s) of >=6h, 363h total.
- `comments_meta`: 2,555 comment rows fetched, 7 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[medium confidence]** A cluster of near-identically-titled, low-view Advent-calendar videos dominates the outlier table. Innocent explanation: a themed daily-upload series naturally produces many small-view videos that a loyal subscriber base comments on proportionally more than one-off content, compounded by the small-N ratio-inflation effect documented across this batch. [speculative]


## 8. Kurzfassung

Meine smarte Welt ist ein kleinerer Home-Assistant-Kanal. Die auffaelligsten Kommentarraten stammen fast alle aus derselben Videoserie, einem taeglichen Adventskalender mit jeweils nur wenigen hundert Aufrufen -- bei so kleinen Zahlen reichen wenige Kommentare fuer eine hohe rechnerische Rate, ohne dass das etwas Besonderes bedeutet.
