# FERN.BEDIENT -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | FERN.BEDIENT |
| title (verbatim) | FERNBEDIENT |
| channel id | UCXHn09U_ix_Lk4URSoAiDig |
| tracked since | 2026-06-28 20:27 UTC |
| onboarding cohort | cohort_20260628 |
| grp_size | size_under3k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260628 |
| subscribers (latest observed) | 99 |
| videos tracked | 12 |
| shorts | 10 (83.3%) |
| livestreams | 2 (16.7%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

**FERN.BEDIENT is the operator's own channel** (the FERNBEDIENT brand run by this project's operator, per the project's own notes) -- it is in this corpus as a self-reference/seed channel, not an independent third-party creator. This matters for interpreting any corpus-wide statistic that includes it: the "creator behaviour" documented below (upload cadence, editorial edits, thumbnail churn) is the operator's own conduct, not a stranger's. With 9 subscribers and 12 tracked videos, it is also the smallest channel by far in this batch and joined tracking alone, as the only member of `cohort_20260628`.

## 2. Corpus shape

### Publication timeline (`archive`)

![FERN.BEDIENT uploads per month](../../figures/ch_FERN.BEDIENT_archive.png)

### Duration distribution (`duration`)

`n too small (n=2 videos with a non-NULL duration_s)`

### View tail: CCDF + Lorenz (`viewtail`)

![FERN.BEDIENT view concentration](../../figures/ch_FERN.BEDIENT_viewtail.png)

Gini coefficient of views across this channel's videos: 0.513


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![FERN.BEDIENT view trajectories](../../figures/ch_FERN.BEDIENT_growth.png)

### View-rate distribution and decay shape (`velocity`)

![FERN.BEDIENT view velocity](../../figures/ch_FERN.BEDIENT_velocity.png)

### Publishing rhythm (`cadence`)

`n too small (n=12 videos with a publication date; need 20)`

## 4. Engagement

Like-rate median (this channel): n/a vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): n/a vs. corpus 0.127%.

`n too small (n=12 videos with >0 views; need 20)`

### Within-channel robust-z outliers (|z| >= 3.5)

- `n too small (n=12; need 20)`
- `n too small (n=12; need 20)`
- `n too small (n=6; need 20)`


## 5. Editorial behaviour

![FERN.BEDIENT edit history](../../figures/ch_FERN.BEDIENT_edits.png)

- 3 of 12 videos have more than one observed title (25.0%). Of those, 1 are a genuine creator retitle (no A/B rotation on that video) and 2 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 2 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 1 videos have more than one observed description; 5 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=1): 22.13 days.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 52.0 (95% CI 47.0-56.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 0.0% (95% CI 0.0-0.0%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 0.0% (95% CI 0.0-0.0%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 83.3% (95% CI 58.3-100.0%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 0.0% (95% CI 0.0-0.0%) | 14.3% (95% CI 13.9-14.8%) |

_n=12 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 43 of 77 days in this channel's tracked window (55.8% day coverage).
- 2,030 `video_stats` rows for this channel, 169.2 samples/video on average.
- Tier composition (current): warm=12.
- `likes` NULL rate for this channel's samples: 0.2% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 83.3% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (83.3% shorts vs. 83.3% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-28) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 1 other flagged low-coverage run(s) of >=6h, 207h total.
- `comments_meta`: 38 comment rows fetched, 3 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[high confidence, not really an anomaly]** As the operator's own channel, essentially every minimum-N gate fires for FERN.BEDIENT (§2-4 above): 12 videos is below the engagement/cadence/outlier thresholds (need 20) and only 2 videos have a non-NULL `duration_s` (need 10). This is expected, correctly-gated behaviour for a very small channel, not a data-quality problem -- flagged here explicitly so the report does not read as if something was skipped by accident.
2. No within-channel engagement anomaly can be assessed (n too small); none is claimed.


## 8. Kurzfassung

FERN.BEDIENT ist der eigene YouTube-Kanal des Projektbetreibers (die Marke FERNBEDIENT) und steckt als Selbstreferenz mit im Datensatz -- mit nur 9 Abonnenten und 12 erfassten Videos der kleinste Kanal in dieser Stichprobe. Wegen der geringen Videozahl greifen bei fast allen Auswertungen die Mindestgroessen-Schwellen der Studie; das ist korrektes Verhalten fuer einen so kleinen Kanal, kein Fehler in der Datenerfassung.
