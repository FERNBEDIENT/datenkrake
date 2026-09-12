# Flotomation

*Flotomation | Flo*

## 1. Identity

| field | value |
|---|---|
| handle | `Flotomation` |
| title | Flotomation | Flo |
| channel id | `UCO7l1F-8kyiveCXyqlj96CA` |
| tracked since | 2026-05-25 20:05 UTC (cohort `cohort_20260525`) |
| grp_size | `size_3k_10k` |
| grp_format | `format_shorts_heavy` |
| grp_cadence | `cadence_weekly` |
| grp_livestream | `stream_some` |
| grp_sponsor | `sponsor_light` |
| subscribers (latest observed, 2026-09-12) | 3,480 |
| subscribers (peak observed in window) | 3,480 |
| videos tracked | 310 |
| shorts | 271 (87.4%) |
| livestreams (`was_livestream`) | 28 (9.0%) |
| uploads/week (in-window) | 1.3 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_Flotomation_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 87.1% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_Flotomation_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 67.7% (n=310 videos with >0 views). Median views (latest observed): 1,246.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_Flotomation_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_Flotomation_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_Flotomation_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_Flotomation_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0119 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0006 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_Flotomation_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `UGEXGJxqCjQ` | AppleTV Benachrichtigungen | 207 | cmt_rate | 0.0193 | 19.76 |
| `ehWzPcChET8` | Mit dem Travel Router nach Center Parcs #nerdlife #travel | 238 | cmt_rate | 0.0168 | 17.10 |
| `0kc9Ix2xarg` | Smart Home unterwegs: Reolink Kameras im Griechenland Test | 407 | cmt_rate | 0.0147 | 14.91 |
| `4WP0SbPbpmk` | Home Assistant Community Showcase Sommer 2024! | 654 | cmt_rate | 0.0138 | 13.88 |
| `p910Kzc0ONw` | Home Office Status mit HomeAssistant | 934 | cmt_rate | 0.0128 | 12.91 |
| `ksyo7m38YwA` | Smartes WC powered by @sonoff_global SNZB-06P Zigbee Presence Sendor | 358 | cmt_rate | 0.0112 | 11.14 |
| `ISq1y-NhEdk` | Der Imbiss schlägt zurück: Der YouTube Beef hat auch die Smart Home Community #smarthomesquad | 558 | cmt_rate | 0.0108 | 10.69 |
| `uZhCwmIHrWo` | Mit der Timer-Bar-Card den Haushalt visualisieren 💡 | 762 | cmt_rate | 0.0105 | 10.43 |

## 5. Editorial behaviour

15 of 310 videos (4.8%) show more than one title observation. Of those, 9 were retitled outside any A/B rotation and 6 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 6 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

2 videos show more than one description, 89 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 9 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_Flotomation_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 103 / 111 (92.8%) |
| `video_stats` samples | 121,642 (392.4 per video) |
| tier composition | {'warm': 274, 'cold': 34, 'hot': 1, 'cool': 1} |
| `likes` NULL rate | 4.2% |
| comments fetched (our coverage) | 1,257 |
| videos with comments disabled | 3 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

91 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** Duration is NULL for 87.1% of this channel's videos -- almost exactly its Shorts share (87.4%). This is not a channel-specific data problem: `discover-channel.ts` notes explicitly that "Shorts never appear in the Videos tab" and are found via a separate Shorts shelf that "carr[ies] no duration badge, so the duration heuristic can't catch them." A Shorts-dominant channel like this one will structurally have a high duration-NULL rate by design, not by collector failure.

- **[low]** Comment-rate outliers are small-view-count community/lifestyle posts (`AppleTV Benachrichtigungen`, 207 views; `Mit dem Travel Router nach Center Parcs`, 238 views) with no giveaway theme, unlike most of the other channels in this batch -- a genuinely different content style, worth noting as a contrast rather than an anomaly.

- **[low]** Sample density (392 samples/video) is the highest in this batch despite a modest 310-video catalog, driven by an unusually warm-heavy tier mix (274 of 310 videos, 88%, sit in the `warm` tier rather than `cold`) -- plausible for a Shorts-heavy channel whose short-form catalog stays within the platform's more actively-polled recency window for longer relative to its total video count than a long-form channel's does. `[speculative]`, no direct tier-vs-format test was run.

## 8. Kurzfassung

Flotomation ist mit 87% Shorts der am stärksten auf Kurzformate ausgerichtete Kanal in dieser Gruppe. Dass bei 87% der Videos keine Dauer erfasst ist, hängt direkt damit zusammen: Shorts werden technisch anders entdeckt als normale Videos und liefern dabei keine Längenangabe -- kein Fehler der Datenerfassung, sondern eine Eigenschaft der Quelle.

