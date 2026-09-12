# smarthuette

*SmartHütte*

## 1. Identity

| field | value |
|---|---|
| handle | `smarthuette` |
| title | SmartHütte |
| channel id | `UCkiS_mf8Y6YkkVThPIn8uDQ` |
| tracked since | 2026-05-27 15:49 UTC (cohort `cohort_20260527`) |
| grp_size | `size_under3k` |
| grp_format | `format_longform` |
| grp_cadence | `cadence_dormant` |
| grp_livestream | `stream_heavy` |
| grp_sponsor | `sponsor_unknown` |
| subscribers (latest observed, 2026-09-12) | 17 |
| subscribers (peak observed in window) | 17 |
| videos tracked | 37 |
| shorts | 0 (0.0%) |
| livestreams (`was_livestream`) | 37 (100.0%) |
| uploads/week (in-window) | 0.3 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_smarthuette_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 0.0% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_smarthuette_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 61.7% (n=36 videos with >0 views). Median views (latest observed): 7.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_smarthuette_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_smarthuette_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_smarthuette_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_smarthuette_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0000 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0000 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_smarthuette_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)

- `reply_rate`: *n too small (n=1; need 20)*

No within-channel robust-z outliers cleared |z| >= 3.5 (or the gate below applied).

## 5. Editorial behaviour

0 of 37 videos (0.0%) show more than one title observation. Of those, 0 were retitled outside any A/B rotation and 0 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 0 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

0 videos show more than one description, 1 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 0 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

![Title/description/thumbnail edit history](../../figures/ch_smarthuette_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 100 / 109 (91.7%) |
| `video_stats` samples | 5,668 (153.2 per video) |
| tier composition | {'cool': 34, 'warm': 3} |
| `likes` NULL rate | 11.4% |
| comments fetched (our coverage) | 1 |
| videos with comments disabled | 1 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

90 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 30h on 2026-05-28, 25h on 2026-06-04

## 7. Anomalies and open questions

- **[medium]** All 37 tracked videos are flagged `was_livestream` and none is a Short. Per `apps/worker/src/jobs/discover-channel.ts`, that flag is set only for videos found via the channel's separate "Streams" tab, and it is one-way ("Only ever promote to livestream; a later Videos-tab sighting must not clear a flag"). Checked whether this looks like a discovery gap or a real streams-only channel: publish dates span 2026-02-24 through 2026-09-02, including four videos published after tracking began (07-11, 07-29, 08-09, 09-02) that were *also* found exclusively via the Streams tab, across several independent rediscovery passes spanning roughly four months. A discovery bug would have to fail specifically and repeatedly for this one channel's Videos tab over that whole period; the more parsimonious read is that SmartHütte genuinely only publishes ended livestreams and never uploads a separate "video". Medium-high confidence, not provable from the snapshot alone since `api_calls` is empty and there is no discovery-run log to inspect directly.

- **[speculative]** The channel's earliest 26 videos (all pre-tracking, presumably onboarding archive backfill) have `published_at` timestamps seconds apart -- 2026-02-24 11:32:39 through 11:34:37, roughly one every 4 seconds. Twenty-six independent livestreams starting 4 seconds apart is implausible; more likely this is an artefact of how `published_at` gets backfilled for archive Streams-tab items during onboarding (each row stamped near its own processing time during a sequential API scan rather than carrying the stream's real original air date). This is a hypothesis about the archive-backfill code path, not a claim about the creator, and is worth a follow-up look at `discover-channel.ts`'s archive-backfill path rather than treated as settled here.

- **[high]** The task brief for this batch described this channel as having "17 subscribers at peak but only 14 at the latest observation" -- checked directly against `channel_stats` and that framing does not hold up. Sorting the channel's 23,149 `channel_stats` rows by `observed_at` and dropping the 20 rows where that timestamp is NULL, the true latest observation (2026-09-12, the snapshot's own export time) is 17 subscribers -- identical to the peak. There was no subscriber loss. The "14" comes from `channel_features.csv`, which computes latest subscribers as `channel_stats.sort_values("observed_at").groupby(...).last()`; pandas sorts NaT to the end of an ascending sort, so `.last()` picks up one of the 20 NULL-timestamp rows instead of the true latest reading. This is a pipeline artefact, not a rounding-step subscriber reversal, and it is not unique to this channel -- see BATCH2_NOTES.md, it reproduces on all 12 channels in this batch with the CSV understating true-latest subscribers by 1-29%.

## 8. Kurzfassung

SmartHütte ist der kleinste und am dünnsten belegte Kanal in dieser Gruppe: 37 Videos, alle als aufgezeichnete Livestreams markiert, nur 17 Abonnenten und ein einziger Kommentar im gesamten Datensatz. Die im Rohdatensatz vermerkte Zahl von 14 Abonnenten "zuletzt" gegenüber 17 "im Höchststand" ist kein echter Rückgang, sondern ein Fehler in der Auswertungspipeline -- die tatsächlich letzte gemessene Zahl liegt ebenfalls bei 17. Dass der Kanal ausschließlich über die YouTube-"Livestreams"-Ansicht gefunden wurde und nie über die normale Video-Liste, spricht eher dafür, dass hier wirklich nur gestreamt und nie klassisch hochgeladen wird, als für einen Fehler bei der Datenerfassung.

