# smarthomefox9323 — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `smarthomefox9323` |
| channel title | SmartHomeFox |
| channel id | `UCKubwNhhZgd7tn9K8VdwxkQ` |
| tracked since | 2026-06-19 12:03 UTC |
| onboarding cohort | cohort_20260619 |
| grp_size | size_over100k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_firehose |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260619 |
| subscribers (latest observed) | 129,000 |
| videos tracked | 929 |
| Shorts | 674 (72.6%) |
| livestream archives | 26 (2.8%) |
| uploads per week (observed) | 8.17 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![smarthomefox9323: uploads per month, full archive](../../figures/ch_smarthomefox9323_archive.png)

*smarthomefox9323: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 62.2% (corpus-wide: 32.5%).

![smarthomefox9323: duration distribution](../../figures/ch_smarthomefox9323_duration.png)

*smarthomefox9323: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 929 videos: **0.757**.

![smarthomefox9323: view CCDF and Lorenz curve](../../figures/ch_smarthomefox9323_viewtail.png)

*smarthomefox9323: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![smarthomefox9323: view trajectories](../../figures/ch_smarthomefox9323_growth.png)

*smarthomefox9323: view trajectories.*

### View velocity and decay (`velocity`)

![smarthomefox9323: view-rate distribution and decay](../../figures/ch_smarthomefox9323_velocity.png)

*smarthomefox9323: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![smarthomefox9323: publishing weekday x hour heatmap](../../figures/ch_smarthomefox9323_cadence.png)

*smarthomefox9323: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.008** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.001** (corpus median 0.001).

![smarthomefox9323: engagement ratios vs views](../../figures/ch_smarthomefox9323_engagement.png)

*smarthomefox9323: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `SuAgNO3hq7w` | Wie gut ist die Soundqualität des Apple HomePod mini im Test? | 77 | cmt_rate | 0.0260 | 30.2 |
| `1VnKriwcnJQ` | Von Camping zu Glamping: 4 Must-Have Gadgets für Luxus im Freien! | 457 | cmt_rate | 0.0197 | 22.7 |
| `GzVSbxNkAvY` | eufy Ökosystem 2025: Saugroboter, Mähroboter, Kameras & Türklingel – jetzt alles in einer App! Test | 358 | cmt_rate | 0.0196 | 22.6 |
| `BW3x6lyCrFo` | Der Lymow One Plus im Test: Ist der teure Mähroboter sein Geld wert? | 999 | cmt_rate | 0.0140 | 16.0 |
| `rSLv1WjNCno` | Jetzt Neu: Saugroboterberater (-tool) von Smart Home Fox | 147 | cmt_rate | 0.0136 | 15.5 |
| `DD1xm7dc0io` | Was braucht ein guter Saugroboter mit Wischfunktion: Testkriterien | 83 | like_rate | 0.0843 | 15.3 |
| `Ag4rF64MKb8` | Ich wollte sie zurückschicken… aber dann kam DAS 😳 AirPods Pro 3! | 2,509 | cmt_rate | 0.0132 | 14.9 |
| `ssAwEYCl1ug` | Ist das der krasseste Roboter auf dem Markt? ECOVACS DEEBOT X12 OMNICYCLONE \| Test | 1,713 | cmt_rate | 0.0128 | 14.6 |
| `k0XEwz9dt-0` | Narwal Flow im Test: selbst Ketchup & Kaffee kein Problem? | 2,929 | cmt_rate | 0.0126 | 14.3 |
| `r8HGkJFWv_I` | Dein Mähroboter kann Igel töten! 😱 Diese 3 Tipps retten Leben 🦔 | 653 | cmt_rate | 0.0123 | 13.9 |

All ten of the strongest outliers by |z| are long-form "Test"/advice uploads, never one of the channel's 674 Shorts, despite Shorts being 72.6% of the corpus. The single highest, **"Wie gut ist die Soundqualität des Apple HomePod mini im Test?"** (77 views, cmt_rate 2.6%, z=30.2), is a small-N case — 2 comments on 77 views swings the ratio a lot, and 2 comments is not itself unusual. **"Von Camping zu Glamping: 4 Must-Have Gadgets für Luxus im Freien!"** (457 views, cmt_rate 2.0%, z=22.7) and **"eufy Ökosystem 2025: Saugroboter, Mähroboter, Kameras & Türklingel"** (358 views, cmt_rate 2.0%, z=22.6) sit on a slightly larger base (9 and 7 comments respectively) and read as genuine above-average engagement on roundup content. The remainder of the table is dominated by robot-vacuum and robot-mower product tests — **"Der Lymow One Plus im Test"** (999 views, z=16.0), **"Ist das der krasseste Roboter auf dem Markt? ECOVACS DEEBOT X12 OMNICYCLONE"** (1,713 views, z=14.6), **"Narwal Flow im Test"** (2,929 views, z=14.3), and **"Dein Mähroboter kann Igel töten! 😱 Diese 3 Tipps retten Leben 🦔"** (653 views, z=13.9) — a recurring content category on this channel that appears to draw a comparatively comment-heavy buyer audience asking maintenance/compatibility questions, consistent across several independent videos rather than a one-off. The like_rate side produces one outlier, **"Was braucht ein guter Saugroboter mit Wischfunktion: Testkriterien"** (83 views, like_rate 8.4%, z=15.3) — 7 likes on 83 views, again small N, unremarkable once you see the absolute counts.

## 5. Editorial behaviour

![smarthomefox9323: edit history](../../figures/ch_smarthomefox9323_edits.png)

*smarthomefox9323: edit history.*

19 of 929 videos have more than one observed title. Of those, 11 were retitled outside any A/B rotation (a creator edit) and 8 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 12 videos had `video_variants` rotation at all. 10 videos have more than one observed description, 206 more than one observed thumbnail phash.

Publish-to-retitle lag (post-tracking uploads only, n=6): median 0.8 days. 5 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 65.0 [63.9, 66.1] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 30.5% [27.4%, 33.6%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 48.8% [45.5%, 52.0%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 58.4% [55.4%, 61.6%] | 33.3% [32.7%, 34.0%] |

n=929 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 239,898 `video_stats` rows across 929 videos (258.2 samples/video). Days with at least one sample: 79 of 86 in this channel's tracked window (91.9% day coverage). Tier composition (at export): {'warm': 582, 'cold': 308, 'cool': 38, 'hot': 1}. `video_stats.likes` NULL rate for this channel: 1.9% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 61 of the 91 corpus-wide flagged low-coverage runs (271 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 9,650 fetched comment rows and 2 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

Given the channel's Shorts share (72.6%), the brief specifically asks whether the low comment total (9,650 fetched rows over 929 videos) is the audience or our fetch coverage. Both, but not equally:

![smarthomefox9323: comment fetch coverage by video type](../../figures/ch_smarthomefox9323_x_commentcoverage.png)

*smarthomefox9323: comment fetch-coverage gap by video type and fetch date.*

50.1% of Shorts on this channel have zero comment rows ever fetched, against 9.8% of long-form videos — a five-fold gap. Nearly all fetch activity (see the right panel) landed in the 2026-09-07..09-12 window, days before the snapshot export; this looks like a late, still-incomplete backfill sweep rather than continuous coverage since tracking began. So the true comment volume on this channel's Shorts is *at least* what is fetched, almost certainly higher, and the size of that gap is unknown from this snapshot alone.

## 7. Anomalies and open questions

1. **[high confidence] The channel's headline engagement numbers are substantially a Shorts-composition effect, not a distinct audience trait.** Median like-rate (0.75%) and comment-rate (0.059%) are both roughly half the corpus median. Split by `is_short`: long-form videos here have a median like-rate of 1.10% and comment-rate 0.27% — close to or above the corpus baseline — while the 674 Shorts have a median like-rate of 0.68% and a *median comment-rate of exactly 0 (zero comment rows fetched for 50.1% of Shorts)*. The channel's engagement profile looks weak mostly because 72.6% of its uploads are Shorts, which draw a swipe-through audience that rarely leaves a like or comment on any channel, not because this channel's viewers are unusually disengaged. [observational+controls]
2. **[medium] Comment fetch coverage is incomplete and skewed toward long-form**: 39.4% of this channel's videos have zero comment rows fetched at all, and that figure is far from uniform — see §6/§6-extra: Shorts have a much higher zero-fetch share than long-form, so part of the apparent comment silence on Shorts is fetch coverage, not only audience behaviour, and the two effects should not be conflated.
3. **[low] Editorial churn**: 19 of 929 videos retitled, 11 outside A/B rotation (median lag 0.8 days on n=6 with an observable lag) — a firehose-cadence channel (8.2 uploads/week) doing quick post-publish title tweaks, unremarkable.

## 8. Kurzfassung

SmartHomeFox hat mit 929 Videos den größten Umfang in dieser Kanal-Gruppe, davon sind 674 (73%) Shorts. Die Kennzahlen für Likes und Kommentare liegen deutlich unter dem Durchschnitt aller 47 Kanäle — aber das liegt größtenteils an den Shorts selbst: bei den klassischen langen Testvideos des Kanals liegen Like- und Kommentarraten im normalen Bereich, bei den Shorts praktisch bei null. Ein Teil davon ist außerdem unsere eigene Datenlücke: bei der Hälfte der Shorts wurde bisher noch kein einziger Kommentar abgerufen, weil unser Kommentar-Sammler den Kanal erst spät und noch nicht vollständig durchlaufen hat. Der Kanal wirkt in den Zahlen also "kommentarärmer" als er in Wirklichkeit ist.
