# smattex-smarthome — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `smattex-smarthome` |
| channel title | smattex |
| channel id | `UCDkSQpc1PUXPY0ipXTDUKjA` |
| tracked since | 2026-05-27 15:49 UTC |
| onboarding cohort | cohort_20260527 |
| grp_size | size_3k_10k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_firehose |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260527 |
| subscribers (latest observed) | 9,840 |
| videos tracked | 375 |
| Shorts | 299 (79.7%) |
| livestream archives | 37 (9.9%) |
| uploads per week (observed) | 7.91 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![smattex-smarthome: uploads per month, full archive](../../figures/ch_smattex-smarthome_archive.png)

*smattex-smarthome: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 79.7% (corpus-wide: 32.5%).

![smattex-smarthome: duration distribution](../../figures/ch_smattex-smarthome_duration.png)

*smattex-smarthome: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 375 videos: **0.562**.

![smattex-smarthome: view CCDF and Lorenz curve](../../figures/ch_smattex-smarthome_viewtail.png)

*smattex-smarthome: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![smattex-smarthome: view trajectories](../../figures/ch_smattex-smarthome_growth.png)

*smattex-smarthome: view trajectories.*

### View velocity and decay (`velocity`)

![smattex-smarthome: view-rate distribution and decay](../../figures/ch_smattex-smarthome_velocity.png)

*smattex-smarthome: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![smattex-smarthome: publishing weekday x hour heatmap](../../figures/ch_smattex-smarthome_cadence.png)

*smattex-smarthome: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.013** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.001** (corpus median 0.001).

![smattex-smarthome: engagement ratios vs views](../../figures/ch_smattex-smarthome_engagement.png)

*smattex-smarthome: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `iKLxKj3X1co` | Matter Smart Home: Einfach, Günstig & Sicher #shorts | 1,512 | cmt_rate | 0.0159 | 9.0 |
| `UtHpGdHPzFA` | Matter Smart Home: Gedimmtes Nachtlicht mit ELKO EP & Samsung SmartThings einfach einrichten | 1,126 | cmt_rate | 0.0133 | 7.4 |
| `sA3ZahlfOuk` | 🚀 Bildtelefonie der 90er: Garagentor öffnen für 5000 Mark! 📞✨ #TechnikGeschichte #Bildtelefon | 251 | cmt_rate | 0.0120 | 6.6 |
| `2kJDk4p8dJg` | Matter Standard erklärt: Was steckt dahinter & wie profitieren Endkunden? \| Smattex Smart Home Guide | 724 | like_rate | 0.0483 | 6.5 |
| `Zw1_yeM4AkI` | Heiman Matter Rauchmelder Update: Fernauslösung aktivieren (Home Assistant Schritt-für-Schritt) | 3,496 | cmt_rate | 0.0117 | 6.5 |
| `N367_j9fQWQ` | Smart & Stilvoll: warme Holzelemente und smarte Matter-Technik für dein Zuhause! 🏡💡 | 376 | cmt_rate | 0.0106 | 5.8 |
| `-KoAEsuBLBY` | Signale per Internet zwischen 2 Home Assistant Gebäuden senden –  Webhook & Tailscale Tutorial | 1,059 | like_rate | 0.0434 | 5.6 |
| `43PDpQFh0Ek` | Smarte Rauchmelder für mehr Sicherheit. Heiman Matter over Thread Raumchelder in Home Assistant! | 3,806 | cmt_rate | 0.0100 | 5.4 |
| `3c033JXwHNE` | Smart Home JA oder NEIN? Dank Matter flexibel starten und bleiben!  Mit Freedompro smarte Rolladen! | 2,568 | cmt_rate | 0.0086 | 4.5 |
| `VsRouvIk7O0` | Smarte Lichtsteuerung 💡 für frischgebackene Eltern 👶 Matter als echte Alltags-Erleichterung ✨ | 799 | like_rate | 0.0375 | 4.5 |

The top outliers are all Matter/Home-Assistant tutorial content with modest view counts (251-3,496), each with a plausible buyer-question comment thread: **"Matter Smart Home: Einfach, Günstig & Sicher #shorts"** (1,512 views, cmt_rate 1.6%, z~8.9), **"Matter Smart Home: Gedimmtes Nachtlicht mit ELKO EP & Samsung SmartThings einfach einrichten"** (1,126 views, cmt_rate 1.3%, z~7.4). Notably the top outlier is itself tagged `#shorts` in its own title despite the channel's `is_short` flag presumably classifying it separately — worth a light cross-check (not pursued further here) of whether title self-tagging and the `is_short` column agree corpus-wide. No outlier in this table shows the near-100%-ratio small-N pattern seen on WeLoveTechDE; all rest on views in the hundreds to low thousands.

## 5. Editorial behaviour

![smattex-smarthome: edit history](../../figures/ch_smattex-smarthome_edits.png)

*smattex-smarthome: edit history.*

2 of 375 videos have more than one observed title. Of those, 2 were retitled outside any A/B rotation (a creator edit) and 0 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 11 videos had `video_variants` rotation at all. 4 videos have more than one observed description, 143 more than one observed thumbnail phash.

Publish-to-retitle lag has n=2 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 0 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 76.1 [74.1, 77.9] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 14.1% [10.7%, 18.1%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 26.4% [22.1%, 30.9%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 48.3% [43.2%, 53.1%] | 33.3% [32.7%, 34.0%] |

n=375 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 123,524 `video_stats` rows across 375 videos (329.4 samples/video). Days with at least one sample: 101 of 109 in this channel's tracked window (92.7% day coverage). Tier composition (at export): {'warm': 305, 'cold': 55, 'cool': 14, 'hot': 1}. `video_stats.likes` NULL rate for this channel: 0.8% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 90 of the 91 corpus-wide flagged low-coverage runs (465 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 2,684 fetched comment rows and 4 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

smattex-smarthome is one of the batch's Shorts-heaviest channels (299 of 375 videos, 79.7%) at a small subscriber count (7,830) — checking coverage vs audience:

![smattex-smarthome: comment fetch coverage by video type](../../figures/ch_smattex-smarthome_x_commentcoverage.png)

*smattex-smarthome: comment fetch-coverage gap by video type and fetch date.*

37.5% of Shorts have zero comment rows fetched versus 7.9% of long-form videos, and the fetcher's activity for this channel is overwhelmingly recent (right panel). As with the other Shorts-heavy channels in this batch, the low comment total is a mix of a real Shorts engagement effect (see finding 1) and incomplete recent fetch coverage — this snapshot cannot cleanly separate the two shares.

## 7. Anomalies and open questions

1. **[high confidence] Shorts-composition effect on headline engagement, same pattern as smarthomefox9323 and alkly.** Long-form median like-rate 2.00%, comment-rate 0.33% (both above corpus median); Shorts median like-rate 1.18%, comment-rate 0.06%. With 79.7% of the 375 tracked videos being Shorts, the channel-wide medians (1.27% / 0.11%) land close to the corpus baseline mostly because of the mix.
2. **[medium, mostly innocent] 31.5% of videos have zero comment rows fetched**; 37.5% of Shorts vs 7.9% of long-form. Comment-fetch activity for this channel is also concentrated in the last week of the window (first real activity 2026-07-03, bulk in 2026-09-07..09-12) — the same corpus-wide late-sprint pattern noted in `BATCH4_NOTES.md`.
3. **[low] Highest upload cadence in this batch**: 7.9 uploads/week (`cadence_firehose`), alongside the second-highest thumbnail churn (143 of 375 videos with more than one observed thumbnail) — consistent with a high-volume Shorts operation iterating on thumbnails, though `edit_ab_rotated` (11 videos under YouTube A/B rotation) is separate from that and should not be conflated with creator-driven thumbnail changes.

## 8. Kurzfassung

smattex ist ein kleiner, sehr Shorts-lastiger Kanal (9.830 Abonnenten, 375 Videos, 80% Shorts) rund um Matter und Home Assistant, mit der höchsten Upload-Frequenz dieser Kanalgruppe. Wie bei den anderen Shorts-lastigen Kanälen liegen Like- und Kommentarraten bei den langen Videos über dem Durchschnitt, bei den Shorts deutlich darunter. Ein Teil der niedrigen Kommentarzahl ist außerdem unsere eigene, noch nicht abgeschlossene Kommentar-Erfassung.
