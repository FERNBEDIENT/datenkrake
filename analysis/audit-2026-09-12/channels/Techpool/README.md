# Techpool — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `Techpool` |
| channel title | Techpool |
| channel id | `UCGhqHo8Qfv1WSqFvK2eLugA` |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_10k_30k |
| grp_format | format_longform |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_some |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 20,300 |
| videos tracked | 587 |
| Shorts | 63 (10.7%) |
| livestream archives | 31 (5.3%) |
| uploads per week (observed) | 1.34 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![Techpool: uploads per month, full archive](../../figures/ch_Techpool_archive.png)

*Techpool: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 10.7% (corpus-wide: 32.5%).

![Techpool: duration distribution](../../figures/ch_Techpool_duration.png)

*Techpool: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 585 videos: **0.743**.

![Techpool: view CCDF and Lorenz curve](../../figures/ch_Techpool_viewtail.png)

*Techpool: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![Techpool: view trajectories](../../figures/ch_Techpool_growth.png)

*Techpool: view trajectories.*

### View velocity and decay (`velocity`)

![Techpool: view-rate distribution and decay](../../figures/ch_Techpool_velocity.png)

*Techpool: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![Techpool: publishing weekday x hour heatmap](../../figures/ch_Techpool_cadence.png)

*Techpool: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.017** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.002** (corpus median 0.001).

![Techpool: engagement ratios vs views](../../figures/ch_Techpool_engagement.png)

*Techpool: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `vdhujPf1RF0` | DANKE für 2023 + Technik Gewinnspiel | 531 | cmt_rate | 0.3277 | 128.1 |
| `uAwNfiJSSxM` | Es gibt wieder was zu gewinnen! | 921 | cmt_rate | 0.2595 | 101.3 |
| `2mrV5BZPV6s` | 10.000 mal DANKE! + Verlosung! | 702 | cmt_rate | 0.1880 | 73.2 |
| `47jPLXHzOO4` | Danke für 2024 + Gewinnspiel | 911 | cmt_rate | 0.1636 | 63.6 |
| `K3CkZRTcKA0` | 20.000 mal Danke! + Gewinnspiel | 846 | cmt_rate | 0.1170 | 45.3 |
| `tz7U3ZbvPQY` | 055 - Neue AirPods, Bunte iMacs & Neue Macbooks | 12 | cmt_rate | 0.0833 | 32.1 |
| `O3-fstwdsvI` | 015 - Podcasts auf Spotify, iOS 13.5 & Apple Glass | 16 | cmt_rate | 0.0625 | 23.9 |
| `Q87EXOgIDAA` | 076 - Apple passt die AppStore Preise an. Apps und Abos werden günstiger! | 19 | cmt_rate | 0.0526 | 20.0 |
| `bevP_rQqV-Q` | WWDC 2021 Recap - iOS, iPadOS, watchOS, macOS, Home & und ein bisschen mehr \| Techpool Podcast | 38 | cmt_rate | 0.0526 | 20.0 |
| `yI7lhTA3tF4` | Ich will nichts anderes mehr! - Mein Einstieg in die Welt der mechanischen Tastaturen | 271 | cmt_rate | 0.0406 | 15.3 |

The five most extreme outliers are all channel-milestone/giveaway videos — **"DANKE für 2023 + Technik Gewinnspiel"** (531 views, cmt_rate 32.8%, z~128), **"Es gibt wieder was zu gewinnen!"** (921 views, cmt_rate 26.0%, z~101), **"10.000 mal DANKE! + Verlosung!"**, **"Danke für 2024 + Gewinnspiel"**, **"20.000 mal Danke! + Gewinnspiel"** — the same `GEWINNSPIEL`-format effect seen on Smarthomeyourself: a contest that requires a comment to enter mechanically produces a high comment rate, independent of organic engagement quality. [high confidence, innocent] Further down the table, several outliers (**"055 - Neue AirPods, Bunte iMacs & Neue Macbooks"**, 12 views, z=32.1; **"015 - Podcasts auf Spotify, iOS 13.5 & Apple Glass"**, 16 views, z=23.9; **"076 - Apple passt die AppStore Preise an..."**, 19 views, z=20.0; a WWDC 2021 recap episode, 38 views, z=20.0) are numbered podcast-episode archive uploads with only single-digit-to-teens view counts — a small-N ratio effect, not a signal about current engagement. Below the displayed top ten, the same pattern continues further: five distinct numbered episodes ("052 - Mehr zum Apple Auto...", "024 - Digitaler Ausweis, Magic Keyboard & Schwere Entscheidungen", "014 - Eero, Logic Pro X, iPhone 12, AirPods Studio, Nest & Gaming", "Folge 013", "002 - Das Teil") tie exactly at like_rate = 20.0% (z=11.3, 1 like on 5 views each) — the same mechanical small-N pattern from the channel's early archive.

## 5. Editorial behaviour

![Techpool: edit history](../../figures/ch_Techpool_edits.png)

*Techpool: edit history.*

6 of 587 videos have more than one observed title. Of those, 2 were retitled outside any A/B rotation (a creator edit) and 4 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 6 videos had `video_variants` rotation at all. 4 videos have more than one observed description, 43 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 2 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 58.6 [57.0, 60.1] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 21.5% [18.2%, 25.0%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 0.7% [0.2%, 1.4%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 47.4% [43.4%, 51.6%] | 33.3% [32.7%, 34.0%] |

n=587 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 54,765 `video_stats` rows across 587 videos (93.3 samples/video). Days with at least one sample: 95 of 103 in this channel's tracked window (92.2% day coverage). Tier composition (at export): {'cold': 479, 'warm': 73, 'cool': 35}. `video_stats.likes` NULL rate for this channel: 5.1% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 81 of the 91 corpus-wide flagged low-coverage runs (345 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 11,340 fetched comment rows and 3 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[high confidence, innocent] Comment-rate outliers are dominated by `GEWINNSPIEL`/thank-you milestone videos**, same mechanism as Smarthomeyourself — see §4.
2. **[medium, innocent] Numbered "Techpool Podcast" archive episodes with single-digit view counts produce mechanically large like-rate ratios** (e.g. 1 like / 5 views = 20%). These are old, low-traffic archive uploads rather than a current audience signal; a view-count floor would remove them from any corpus-wide ranking.
3. **[medium] Comment fetch coverage: 33.0% of videos have zero comments fetched — higher than the shorts share (10.7%) alone would predict.** Unlike the other coverage-flagged channels in this batch, Techpool's gap does not track Shorts vs long-form as cleanly; the long tail of very-low-view podcast archive episodes (some under 20 views total, see above) plausibly has genuinely near-zero comments on top of any fetch-coverage effect, so this channel's zero-fetch share should not be read as purely a collector artefact the way smarthomefox9323's or SmartDome's is.
4. **[low] `n_videos_with_views` is 585 against 587 tracked videos** — two videos have no positive observed view count at all; too small a residual to investigate further here.

## 8. Kurzfassung

Techpool (19.200 Abonnenten, 587 Videos) ist ein Technik-Kanal mit langer Vorgeschichte, erkennbar an nummerierten "Techpool Podcast"-Folgen aus der Kanal-Frühzeit mit nur einstelligen bis niedrigen zweistelligen Aufrufzahlen. Die auffälligsten Kommentar-Ausreißer sind, wie bei SmartHome yourself, Dankeschön- und Gewinnspiel-Videos, bei denen ein Kommentar Teil der Teilnahmebedingung ist. Ein Teil der niedrigen Gesamt-Kommentarzahl liegt an unserer noch unvollständigen Kommentar-Erfassung, ein Teil aber vermutlich auch an den alten, kaum noch aufgerufenen Podcast-Folgen selbst.
