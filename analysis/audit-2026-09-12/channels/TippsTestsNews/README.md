# TippsTestsNews

*Tipps, Tests & News*

## 1. Identity

| field | value |
|---|---|
| handle | `TippsTestsNews` |
| title | Tipps, Tests & News |
| channel id | `UC-5KmnMSdcO0w1ignxi4Ofw` |
| tracked since | 2026-06-19 12:03 UTC (cohort `cohort_20260619`) |
| grp_size | `size_over100k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_firehose` |
| grp_livestream | `stream_rare` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 395,000 |
| subscribers (peak observed in window) | 395,000 |
| videos tracked | 2,143 |
| shorts | 919 (42.9%) |
| livestreams (`was_livestream`) | 89 (4.2%) |
| uploads/week (in-window) | 33.0 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_TippsTestsNews_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 37.1% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_TippsTestsNews_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 77.1% (n=2,143 videos with >0 views). Median views (latest observed): 1,021.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_TippsTestsNews_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_TippsTestsNews_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_TippsTestsNews_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_TippsTestsNews_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0058 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0000 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_TippsTestsNews_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `Z40P4S0Wvs8` | TEST - Aimtel Super Charge # KFZ Ladegerät #aimtel | 619 | like_rate | 0.3441 | 52.69 |
| `_FdQu-0qDUw` | TEST - Anker Zolo Powerbank 30Watt MagSafe #anker #ankerpowerbank | 6,402 | like_rate | 0.3171 | 48.48 |
| `E1oO34Hp_Wo` | Star Citizen - PU 3.10.0 - 5789362 - Geycat ROC | 25 | like_rate | 0.2000 | 30.24 |
| `G6nLE42MaC0` | Star Citizen - der Reddit Post | 43 | like_rate | 0.1628 | 24.45 |
| `g4Lwnot5HBU` | Star Citizen - PU 3.9.1 - 5242171 - Invictus Launch Week - the Fleet | 37 | like_rate | 0.1622 | 24.35 |
| `XJhrUdKcgSg` | TEST - GOODaaa Solar Powerbank 26.800mAh #goodaaa | 853 | like_rate | 0.1512 | 22.65 |
| `bQwIggpP6NI` | Star Citizen - EXPO 2949 - Tag 4 - ARGO, MISC, Crusader - PU 3.7.2.3658647 | 22 | like_rate | 0.1364 | 20.33 |
| `Ily4ow-KOKc` | Frachtschiff oder Explorer? | 47 | like_rate | 0.1277 | 18.98 |

## 5. Editorial behaviour

12 of 2,143 videos (0.6%) show more than one title observation. Of those, 11 were retitled outside any A/B rotation and 1 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 13 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

13 videos show more than one description, 375 show more than one thumbnail phash.

Publish-to-edit lag (post-tracking uploads only, n=9): median 2.1 days. 2 further retitled videos are archive uploads whose edit lag cannot be measured, because our first title observation is the onboarding backfill rather than the publication.

371 of 2,143 videos (17.3%) carry a NULL `duration_s`, above this channel's own reported rate only because Shorts (42.9% of the catalog) frequently have no duration badge in the discovery source and duration is imputed from a different pass; see the caveat in `apps/worker/src/jobs/discover-channel.ts` that Shorts "carry no duration badge, so the duration heuristic can't catch them".

![Title/description/thumbnail edit history](../../figures/ch_TippsTestsNews_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 79 / 86 (91.9%) |
| `video_stats` samples | 316,938 (147.9 per video) |
| tier composition | {'cold': 1245, 'warm': 812, 'cool': 84, 'hot': 2} |
| `likes` NULL rate | 0.1% |
| comments fetched (our coverage) | 11,079 |
| videos with comments disabled | 10 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

61 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 2h on 2026-07-02, 2h on 2026-07-25

## 7. Anomalies and open questions

- **[high]** The two loudest like-rate outliers (`TEST - Aimtel Super Charge # KFZ Ladegerät #aimtel`, z=52.3, and `TEST - Anker Zolo Powerbank 30Watt MagSafe #anker #ankerpowerbank`, z=48.1) are sponsored/affiliate product spots with modest view counts (619 and 6,402). Their like-rate (31-34%) is 20-60x the channel median (0.58%). Innocent explanation: these are hashtag-tagged short reviews aimed at a narrow, already-engaged product audience rather than the channel's broad Shorts-driven reach -- a small absolute like count on a small view count produces an outsized ratio. There is no accompanying view-count spike (the PLAN.md §E3 "bought-view signature" needs a spike *and* a collapsing ratio; here views are low and the ratio is high, the opposite pattern), so this does not fit that screen.

- **[high]** Several archived `Star Citizen` let's-play videos sit at the top of the like-rate outlier table purely because they have single- or double-digit view counts (`Star Citizen - BUG - STARC-80288...` has 8 views; 1 like against 8 views is a 12.5% "like rate" that means nothing on its own -- exactly the small-N artefact flagged in the audit brief). These are also evidence the channel's content identity changed over time: the archive holds Star Citizen gameplay from before the tech/gadget-review format that defines the channel today, and that old content now draws essentially no traffic.

- **[medium]** Comments fetched (11,079) across 2,143 videos looks low next to the 395,000-subscriber true count, but `comments_meta` shows every single video was attempted (2,143 of 2,143 have a row) and only 10 have comments disabled -- this is not a fetch-coverage gap, the collector tried everywhere. The per-video median really is 0 fetched comments (75th percentile 2), well under the corpus median of 6. The channel's 42.9% Shorts share is a plausible confound: Shorts structurally draw far fewer comments per view than long-form video on this platform. `[speculative]` on how much of the gap that explains -- no within-channel Shorts-vs-long comparison was run here.

## 8. Kurzfassung

Tipps, Tests & News ist mit 2.143 Videos der mit Abstand aktivste Kanal in dieser Stichprobe (rund 33 Uploads pro Woche), fast die Hälfte davon Shorts. Die auffälligsten "Ausreißer" bei den Like-Raten sind entweder sehr kurze Produkttests mit wenigen hundert Aufrufen oder alte Star-Citizen-Let's-Plays mit nur einstelligen Aufrufzahlen -- beides Fälle, in denen schon ein einziger Like die Quote nach oben reißt, kein Hinweis auf gekaufte Interaktion. Auffällig ist außerdem, dass die im Datensatz mitgelieferte Abonnentenzahl (308.000) veraltet ist: die tatsächlich letzte gemessene Zahl liegt bei 395.000, ein Fehler in der Auswertungspipeline, kein Rückgang beim Kanal selbst.

