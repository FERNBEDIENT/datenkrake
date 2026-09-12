# smarterkram -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | smarterkram |
| title (verbatim) | smarterkram | Olli |
| channel id | UCM7eEwh4LABV-lnG2yRdVFA |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_10k_30k |
| grp_format | format_longform |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 26,000 |
| videos tracked | 145 |
| shorts | 15 (10.3%) |
| livestreams | 82 (56.6%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

82 of smarterkram's 145 tracked videos (56.6%) are livestreams -- `stream_heavy`, but notably still a mixed channel (15 Shorts, the rest long-form), unlike the two 100%-livestream channels in this batch (niels-maseberg, PowerHausAI).

## 2. Corpus shape

### Publication timeline (`archive`)

![smarterkram uploads per month](../../figures/ch_smarterkram_archive.png)

### Duration distribution (`duration`)

![smarterkram duration distribution](../../figures/ch_smarterkram_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![smarterkram view concentration](../../figures/ch_smarterkram_viewtail.png)

Gini coefficient of views across this channel's videos: 0.439


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![smarterkram view trajectories](../../figures/ch_smarterkram_growth.png)

### View-rate distribution and decay shape (`velocity`)

![smarterkram view velocity](../../figures/ch_smarterkram_velocity.png)

### Publishing rhythm (`cadence`)

![smarterkram publishing rhythm](../../figures/ch_smarterkram_cadence.png)

## 4. Engagement

Like-rate median (this channel): 4.29% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.646% vs. corpus 0.127%.

![smarterkram engagement ratios](../../figures/ch_smarterkram_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| 1yFGLZ61kPs | Update-Enttäuschungen... und die CES war auch nicht besser | 551 | cmt_rate | 0.04356 | 6.9 |
| jGGDUecdVLM | Smart Home, Chaos & Bierkisten-Bugs 🍺 | 1,022 | cmt_rate | 0.03718 | 5.7 |
| bOJGlNQLjgQ | WLED richtig anschließen: Ein Profi korrigiert meine größten Anfängerfehler | 4,069 | cmt_rate | 0.03711 | 5.7 |
| 1zY6GQdNZn0 | DAS ist PURE Community Liebe! ❤️ | 593 | cmt_rate | 0.03373 | 5.1 |


Outliers here are modest in magnitude (max |z|=6.9) and mostly comment-rate on community-facing videos: "Update-Enttäuschungen... und die CES war auch nicht besser" (551 views, z=6.9), "Smart Home, Chaos & Bierkisten-Bugs" (1,022 views, z=5.7), and "DAS ist PURE Community Liebe!" (593 views, z=5.1) -- all informal, personality-driven content with modest view counts; the ratio-inflation caveat applies here too (views in the 500-1,000 range).


## 5. Editorial behaviour

![smarterkram edit history](../../figures/ch_smarterkram_edits.png)

- 17 of 145 videos have more than one observed title (11.7%). Of those, 3 are a genuine creator retitle (no A/B rotation on that video) and 14 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 14 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 6 videos have more than one observed description; 23 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=4): -15.49 days. 1 additional retitled archive video(s) are excluded from the lag distribution: our first title observation for those is the onboarding backfill, not the publication, so a lag computed against `published_at` would just be the video's age.

`edit_median_lag_days` is **negative** (-15.5 days) across 4 post-tracking title changes -- meaning our second title observation was captured *before* `published_at` for at least some of these videos. [speculative] A plausible innocent explanation is a YouTube Premiere or scheduled upload: the video (and its title) becomes indexable before the recorded `published_at` timestamp advances to the scheduled release moment, so our collector's second title snapshot lands "before" the nominal publish time. This was not independently verified against `videos.tier` or premiere-specific fields and is flagged as an open question rather than resolved here.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 62.0 (95% CI 57.0-66.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 2.8% (95% CI 0.7-5.5%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 29.0% (95% CI 22.1-36.6%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 33.1% (95% CI 25.5-40.7%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 0.0% (95% CI 0.0-0.0%) | 14.3% (95% CI 13.9-14.8%) |

_n=145 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 96 of 103 days in this channel's tracked window (93.2% day coverage).
- 28,283 `video_stats` rows for this channel, 195.1 samples/video on average.
- Tier composition (current): cold=95, cool=25, hot=1, warm=24.
- `likes` NULL rate for this channel's samples: 4.4% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 10.3% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (10.3% shorts vs. 10.3% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-02) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 4 other flagged low-coverage run(s) of >=6h, 253h total.
- `comments_meta`: 5,197 comment rows fetched, 16 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[medium confidence]** Negative median publish-to-title-change lag (-15.5 days, n=4). Innocent explanation: scheduled premieres or delayed `published_at` corrections can put a title observation chronologically before the recorded publish timestamp; this needs a cross-check against premiere/schedule fields that is out of scope for this per-channel report. [speculative]
2. No high-magnitude engagement outliers; all within-channel z-scores stay below 7, modest by this batch's standards.


## 8. Kurzfassung

smarterkram ist ein Kanal mit sehr hohem Livestream-Anteil (57% der 145 erfassten Videos), aber anders als die reinen Livestream-Kanaele in dieser Stichprobe auch mit regulaeren Videos. Auffaellig ist eine negative zeitliche Verzoegerung zwischen Veroeffentlichung und Titelaenderung bei einigen Videos -- ein moeglicher, aber nicht abschliessend geklaerter Grund sind angekuendigte Premieren, bei denen der Titel schon sichtbar ist, bevor die offizielle Veroeffentlichungszeit erreicht ist.
