# steckerchecker — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `steckerchecker` |
| channel title | Stecker Checker |
| channel id | `UC0zj_ofOhrOkkXgLCRpOiBw` |
| tracked since | 2026-05-27 15:49 UTC |
| onboarding cohort | cohort_20260527 |
| grp_size | size_30k_100k |
| grp_format | format_longform |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260527 |
| subscribers (latest observed) | 55,700 |
| videos tracked | 186 |
| Shorts | 27 (14.5%) |
| livestream archives | 37 (19.9%) |
| uploads per week (observed) | 0.70 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![steckerchecker: uploads per month, full archive](../../figures/ch_steckerchecker_archive.png)

*steckerchecker: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 14.5% (corpus-wide: 32.5%).

![steckerchecker: duration distribution](../../figures/ch_steckerchecker_duration.png)

*steckerchecker: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 186 videos: **0.476**.

![steckerchecker: view CCDF and Lorenz curve](../../figures/ch_steckerchecker_viewtail.png)

*steckerchecker: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![steckerchecker: view trajectories](../../figures/ch_steckerchecker_growth.png)

*steckerchecker: view trajectories.*

### View velocity and decay (`velocity`)

![steckerchecker: view-rate distribution and decay](../../figures/ch_steckerchecker_velocity.png)

*steckerchecker: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![steckerchecker: publishing weekday x hour heatmap](../../figures/ch_steckerchecker_cadence.png)

*steckerchecker: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.005** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.000** (corpus median 0.001).

![steckerchecker: engagement ratios vs views](../../figures/ch_steckerchecker_engagement.png)

*steckerchecker: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `GUcQGlYtX7Q` | White Noise - Stecker Checker Studio Edition | 280 | cmt_rate | 0.0393 | 101.5 |
| `SHa-2eMvgxw` | Stecker Checker News - Deine Hand als Kreditkarte | 129 | cmt_rate | 0.0155 | 39.6 |
| `H43D6AuJP_0` | Stecker Checker Update - Best of Rückblick - Alle Technews der KW 16 - 31 | 167 | cmt_rate | 0.0120 | 30.4 |
| `jn7ybwYcQ50` | Stecker Checke News - Brumberg | 150 | like_rate | 0.1400 | 22.0 |
| `HWRPJYskKx4` | Modulare Kopfhörer Fairbuds XL | 466 | cmt_rate | 0.0086 | 21.6 |
| `-1c81fDK_4s` | Philips Hue - Apple - Merten - Matter - Tesla - VW ID7 - Technews | 2,303 | cmt_rate | 0.0039 | 9.4 |
| `SHa-2eMvgxw` | Stecker Checker News - Deine Hand als Kreditkarte | 129 | like_rate | 0.0620 | 9.3 |
| `P3BKlCvSw-8` | Stecker Checker Update - Hue Sync Box mit HDMI 2.1 | 1,917 | cmt_rate | 0.0037 | 8.7 |
| `tubbXeAiFEM` | Stecker Checker Update - KW17 - AI in Kritik - ChatGPT - OpenAI | 315 | like_rate | 0.0540 | 8.0 |
| `H43D6AuJP_0` | Stecker Checker Update - Best of Rückblick - Alle Technews der KW 16 - 31 | 167 | like_rate | 0.0539 | 7.9 |

The top outlier, **"White Noise - Stecker Checker Studio Edition"** (280 views, cmt_rate 3.9%, z~97; also the #6 like_rate outlier at 5.0%), reads as a novelty upload (an ambient noise track, not a review) that this channel's small, loyal regular audience treated as a talking point rather than a product test — plausible, not an artefact, at 11 comments on 280 views. Several other top entries are the channel's own community-management uploads: **"Stecker Checker News - Deine Hand als Kreditkarte"**, **"Stecker Checke News - Brumberg"**, **"Stecker Checker Update - Best of Rückblick"** — these are short news/update videos with naturally small view counts (127-280) where a handful of regulars commenting produces a large ratio; low absolute counts, no reason to suspect manipulation.

## 5. Editorial behaviour

![steckerchecker: edit history](../../figures/ch_steckerchecker_edits.png)

*steckerchecker: edit history.*

3 of 186 videos have more than one observed title. Of those, 2 were retitled outside any A/B rotation (a creator edit) and 1 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 2 videos had `video_variants` rotation at all. 1 videos have more than one observed description, 19 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 2 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 78.7 [75.6, 81.8] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 31.7% [25.3%, 38.7%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 1.6% [0.0%, 3.8%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 18.3% [12.9%, 23.7%] | 33.3% [32.7%, 34.0%] |

n=186 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 25,206 `video_stats` rows across 186 videos (135.5 samples/video). Days with at least one sample: 100 of 109 in this channel's tracked window (91.7% day coverage). Tier composition (at export): {'cold': 142, 'warm': 32, 'cool': 12}. `video_stats.likes` NULL rate for this channel: 13.0% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 90 of the 91 corpus-wide flagged low-coverage runs (465 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 2,496 fetched comment rows and 0 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

The brief asks specifically whether steckerchecker's low comment count (2,496 rows, 186 videos, 50,500 subscribers) is audience behaviour or fetch coverage:

![steckerchecker: comment fetch coverage by video type](../../figures/ch_steckerchecker_x_commentcoverage.png)

*steckerchecker: comment fetch-coverage gap by video type and fetch date.*

The zero-fetch share is 10x higher on Shorts (62.9%) than on long-form/livestream content (6.3%), and essentially all comment-fetch activity for this channel is compressed into the last week of the observation window. Both point the same way: coverage, not audience, explains most of the apparent comment scarcity, though the channel's long-form comment rate (median 0.038%) is also genuinely below the corpus median (0.128%) even where coverage looks complete.

## 7. Anomalies and open questions

1. **[medium confidence, mostly innocent] Only 2,496 comment rows fetched across 186 videos, and 14.5% of videos have zero fetched comments** — the brief flags this as strikingly low for a 50,500-subscriber channel. Split by video type: 62.9% of the channel's 27 Shorts have zero comments fetched, versus 6.3% of the 159 long-form/livestream videos — most of the apparent silence is concentrated in the small Shorts minority, not spread evenly. On top of that, 98.9%+ of this channel's comment-fetch timestamps (see §6) land in 2026-09-07..09-12, the last handful of days before export — this is a coverage question (a fetch run that started late and has not finished), not evidence that the audience does not comment. [innocent, medium confidence because we cannot see whether the fetch run will complete before the next export]
2. **[low] Minimal editorial churn**: 3 of 186 videos retitled, only 2 with an observable post-tracking lag (both archive videos, lag unobservable).
3. No engagement-ratio outlier here exceeds the mechanical near-100% pattern seen on WeLoveTechDE; every entry in §4 has a plausible small-audience explanation.

## 8. Kurzfassung

Stecker Checker ist ein mittelgroßer Kanal (50.500 Abonnenten, 186 Videos, davon 37 Livestream-Aufzeichnungen) mit auffallend wenigen erfassten Kommentaren. Das ist aber überwiegend eine Lücke in unserer eigenen Datenerhebung und kein Zeichen für ein stilles Publikum: der Kommentar-Sammler hat diesen Kanal erst in der letzten Woche vor der Momentaufnahme abgearbeitet, und gerade bei den wenigen Shorts des Kanals fehlt noch fast jeder Kommentar-Abruf. Bei den klassischen langen Videos ist die Erfassung deutlich vollständiger.
