# alles-automatisch

*Alles Automatisch*

## 1. Identity

| field | value |
|---|---|
| handle | `alles-automatisch` |
| title | Alles Automatisch |
| channel id | `UCOyx07uWVpEgQClNRz2x-gA` |
| tracked since | 2026-05-27 15:49 UTC (cohort `cohort_20260527`) |
| grp_size | `size_10k_30k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_frequent` |
| grp_livestream | `stream_heavy` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 14,300 |
| subscribers (peak observed in window) | 14,300 |
| videos tracked | 427 |
| shorts | 136 (31.9%) |
| livestreams (`was_livestream`) | 134 (31.4%) |
| uploads/week (in-window) | 2.4 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_alles-automatisch_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 31.6% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_alles-automatisch_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 53.8% (n=423 videos with >0 views). Median views (latest observed): 1,824.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_alles-automatisch_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_alles-automatisch_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_alles-automatisch_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_alles-automatisch_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0209 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0022 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_alles-automatisch_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `gFhlQR43l1U` | Wir haben die 10.000 Abonnenten geknackt! 🎉 Vielen Dank für euren Support! | 353 | cmt_rate | 0.2040 | 60.75 |
| `lsOaUPGz8W8` | Ich habe mein komplettes Smart-Home- & Recording-Setup umgebaut - Das hat sich geändert | 1,418 | cmt_rate | 0.0395 | 11.22 |
| `gFhlQR43l1U` | Wir haben die 10.000 Abonnenten geknackt! 🎉 Vielen Dank für euren Support! | 353 | like_rate | 0.1898 | 9.46 |
| `zo1b-zATm0g` | Die Gewinner stehen fest! Refoss & IOmeter Gewinnspiel-Auslosung 🎉 | 211 | cmt_rate | 0.0332 | 9.32 |
| `JTGiZxXjU1I` | Dynamische Dashboard Titel & Badges – Neue Home Assistant Funktionen & Gewinnspiel! | 1,644 | cmt_rate | 0.0322 | 9.03 |
| `7K1GLmvBaAc` | Home Assistant Green Verlosung: Gewinnerziehung | 189 | cmt_rate | 0.0317 | 8.89 |
| `uBtx50QOtbc` | Welock Smart Lock - Das Fingerabdruck-Türschloss im Test \| Mit Gewinnspiel für dich | 775 | cmt_rate | 0.0271 | 7.49 |
| `G2H01aMNKQs` | So entwickelst du Spaß an täglichen Routinen \| Home Assistant Automationen per NFC Tags steuern | 1,225 | cmt_rate | 0.0261 | 7.19 |

## 5. Editorial behaviour

25 of 427 videos (5.9%) show more than one title observation. Of those, 11 were retitled outside any A/B rotation and 14 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 16 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

284 videos show more than one description, 94 show more than one thumbnail phash.

Publish-to-edit lag (post-tracking uploads only, n=10): median -0.1 days. 4 further retitled videos are archive uploads whose edit lag cannot be measured, because our first title observation is the onboarding backfill rather than the publication.

The description-edit count (284 of 427 videos, 66.5%) is a striking outlier against every other channel in this batch (next highest: TippsTestsNews at 0.6%). Checked directly: 265 of those 284 "second description" events land on exactly two consecutive days, 2026-06-10 (85 videos) and 2026-06-11 (180 videos) -- clearly one coordinated event, not per-video editing spread over time. A before/after text diff on a sample confirms the description content genuinely changed (not a collector re-normalisation artefact): the new versions insert links to a companion website, e.g. `https://alles-automatisch.de/videos/...`. High confidence this was a deliberate, channel-wide bulk rewrite -- most likely tied to the launch of (or a relaunch of links to) alles-automatisch.de, touching the majority of the back catalog in a two-day operation.

![Title/description/thumbnail edit history](../../figures/ch_alles-automatisch_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 101 / 109 (92.7%) |
| `video_stats` samples | 112,008 (262.3 per video) |
| tier composition | {'cold': 227, 'warm': 149, 'cool': 47, 'hot': 4} |
| `likes` NULL rate | 3.6% |
| comments fetched (our coverage) | 4,837 |
| videos with comments disabled | 31 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

90 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[high]** See the edits note: a two-day, 265-video description rewrite on 2026-06-10/11 that added links to alles-automatisch.de. This is the single most distinctive editorial-behaviour finding in this batch.

- **[high]** Comment-rate outliers are giveaway- and milestone-driven, as on most channels here: `Wir haben die 10.000 Abonnenten geknackt!` (z=59.6, also a like-rate outlier at z=9.3), `Refoss & IOmeter Gewinnspiel-Auslosung`, `Home Assistant Green Verlosung: Gewinnerziehung`, `...riesige Verlosung...`. Consistent with this channel's `sponsor_some` group membership and heavy Gewinnspiel/Verlosung title vocabulary.

- **[low]** Livestream share is 31.4% (134 of 427 videos) and duration_s is NULL for 31.6% of the catalog -- the two track closely, consistent with livestreams being harder to duration-tag than uploads rather than a separate collector problem. Gini (0.544) is on the lower end for this batch, i.e. views are comparatively evenly spread across videos rather than concentrated in a few hits -- plausible given the high share of recurring livestream content, though this was not formally tested against the other channels' Gini values.

## 8. Kurzfassung

Bei Alles Automatisch wurden am 10./11. Juni 2026 innerhalb von zwei Tagen die Beschreibungstexte von 265 der 427 Videos umgeschrieben -- die neuen Texte verlinken auf die Website alles-automatisch.de. Das ist mit Abstand die auffälligste Redaktions-Aktion in dieser Kanalgruppe und spricht für einen bewussten, koordinierten Relaunch, nicht für einzelne Bearbeitungen über die Zeit verteilt. Die Kommentar-Ausreißer folgen sonst dem Gewinnspiel-Muster, das auf vielen Kanälen in diesem Datensatz zu sehen ist.

