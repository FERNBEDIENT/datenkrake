# PowerHausAI -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | PowerHausAI |
| title (verbatim) | PowerHausAI |
| channel id | UC78B-KYk8lu9wCpJrMfY6aA |
| tracked since | 2026-06-19 12:03 UTC |
| onboarding cohort | cohort_20260619 |
| grp_size | size_under3k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_unknown |
| grp_cohort | cohort_20260619 |
| subscribers (latest observed) | 1,310 |
| videos tracked | 28 |
| shorts | 0 (0.0%) |
| livestreams | 28 (100.0%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

**All 28 of PowerHausAI's tracked videos are livestream archives**, the same pattern as niels-maseberg (see that report's §1/§7 for the shared discussion) -- both channels joined tracking on the same day (cohort_20260619), which is at least consistent with a shared onboarding-time cause, though not proof of one.

## 2. Corpus shape

### Publication timeline (`archive`)

![PowerHausAI uploads per month](../../figures/ch_PowerHausAI_archive.png)

### Duration distribution (`duration`)

![PowerHausAI duration distribution](../../figures/ch_PowerHausAI_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![PowerHausAI view concentration](../../figures/ch_PowerHausAI_viewtail.png)

Gini coefficient of views across this channel's videos: 0.584


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![PowerHausAI view trajectories](../../figures/ch_PowerHausAI_growth.png)

### View-rate distribution and decay shape (`velocity`)

![PowerHausAI view velocity](../../figures/ch_PowerHausAI_velocity.png)

### Publishing rhythm (`cadence`)

![PowerHausAI publishing rhythm](../../figures/ch_PowerHausAI_cadence.png)

Day coverage is 57.0% (49 of 86 days), the lowest in this batch alongside FERN.BEDIENT -- the channel is dormant recently (`cadence_dormant`, tier composition 19 cold / 9 cool, no warm/hot), so its `cold`-tier 24-hour polling interval combines with low activity to reduce sample density.

## 4. Engagement

Like-rate median (this channel): 2.76% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.563% vs. corpus 0.127%.

![PowerHausAI engagement ratios](../../figures/ch_PowerHausAI_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

No video reached |z| >= 3.5 on like-rate, comment-rate or reply-rate within this channel. No anomaly survived the within-channel robust-z screen at |z|>3.5 -- a real result, not a gap.


No within-channel outlier reaches |z|>=3.5 on any of the three engagement ratios -- a real result, not a gap (n=28 clears the minimum-N=20 threshold).


## 5. Editorial behaviour

![PowerHausAI edit history](../../figures/ch_PowerHausAI_edits.png)

- 0 of 28 videos have more than one observed title (0.0%). Of those, 0 are a genuine creator retitle (no A/B rotation on that video) and 0 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 0 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 0 videos have more than one observed description; 1 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding).

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 66.0 (95% CI 64.0-68.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 3.6% (95% CI 0.0-10.7%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 7.1% (95% CI 0.0-17.9%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 75.0% (95% CI 57.1-89.3%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 0.0% (95% CI 0.0-0.0%) | 14.3% (95% CI 13.9-14.8%) |

_n=28 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 49 of 86 days in this channel's tracked window (57.0% day coverage).
- 1,187 `video_stats` rows for this channel, 42.4 samples/video on average.
- Tier composition (current): cold=19, cool=9.
- `likes` NULL rate for this channel's samples: 0.0% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 0.0% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (0.0% shorts vs. 0.0% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-19) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 1 other flagged low-coverage run(s) of >=6h, 207h total.
- `comments_meta`: 345 comment rows fetched, 0 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[speculative]** Same livestream-only pattern as niels-maseberg, joined the same cohort on the same day -- see that report for the two competing innocent explanations (genuine stream-first channel vs. a Streams-tab-only discovery gap for this onboarding batch). Not resolved here.
2. No anomaly survived the within-channel robust-z screen at |z|>3.5 on like-rate, comment-rate or reply-rate -- a real, clean result at n=28.


## 8. Kurzfassung

Bei PowerHausAI sind wie bei Niels Maseberg alle 28 erfassten Videos Livestream-Aufzeichnungen, und beide Kanaele wurden am selben Tag in die Beobachtung aufgenommen -- ein Hinweis darauf, dass die Ursache eher beim Erfassungsprozess als beim einzelnen Kanal liegen koennte, aber kein Beweis. Ansonsten zeigt der Kanal bei den Engagement-Kennzahlen keine Auffaelligkeiten.
