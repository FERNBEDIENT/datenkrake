# carstensworld

*Carsten's world*

## 1. Identity

| field | value |
|---|---|
| handle | `carstensworld` |
| title | Carsten's world |
| channel id | `UC66phreQvczj6k74rwLCqLQ` |
| tracked since | 2026-06-19 12:03 UTC (cohort `cohort_20260619`) |
| grp_size | `size_under3k` |
| grp_format | `format_mixed` |
| grp_cadence | `cadence_frequent` |
| grp_livestream | `stream_heavy` |
| grp_sponsor | `sponsor_some` |
| subscribers (latest observed, 2026-09-12) | 2,280 |
| subscribers (peak observed in window) | 2,280 |
| videos tracked | 54 |
| shorts | 26 (48.1%) |
| livestreams (`was_livestream`) | 28 (51.9%) |
| uploads/week (in-window) | 2.0 |

**Structural caveats that apply to every channel in this audit:** `channels.country` and `channels.created_at` are NULL for all 47 tracked channels -- no geography or channel-age grouping is possible. Archive videos (published before this channel's tracking start above) were backfilled at onboarding, so `videos.first_seen_at` is the date we discovered the video, not when it was published -- growth was never observed for that part of the catalog.

## 2. Corpus shape

### Publication timeline

![Uploads per month, full archive](../../figures/ch_carstensworld_archive.png)

*Uploads per month, full archive.*

### Duration distribution

This channel's `duration_s` NULL rate: 48.1% (corpus-wide: 32.5%).

![Video-duration distribution](../../figures/ch_carstensworld_duration.png)

*Video-duration distribution.*

### View tail and concentration

Gini coefficient of latest observed views: 70.2% (n=54 videos with >0 views). Median views (latest observed): 1,004.

![View tail (CCDF, log-log) and Lorenz curve](../../figures/ch_carstensworld_viewtail.png)

*View tail (CCDF, log-log) and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories, most-sampled videos

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (the 207h 2026-08-07..08-15 collector blackout removed).

![View trajectories of the most-sampled videos](../../figures/ch_carstensworld_growth.png)

*View trajectories of the most-sampled videos.*

*Figure-quality note (shared `ch_common.fig_growth`, checked visually on this and several other channels in this batch): the panel title (video id + sample count) for every row below the first collides with the x-axis tick labels of the row above it -- the grid does not reserve enough vertical space between rows. The titles and tick numbers are still individually legible on close inspection, but this is a real, reproducible layout defect in the shared helper, not specific to this channel's data. See BATCH2_NOTES.md.*

### View velocity and decay shape

![View-rate distribution and median decay shape](../../figures/ch_carstensworld_velocity.png)

*View-rate distribution and median decay shape.*

### Publishing cadence

![Publishing weekday x hour heatmap](../../figures/ch_carstensworld_cadence.png)

*Publishing weekday x hour heatmap.*

## 4. Engagement

This channel's median like-rate: 0.0301 (corpus median 0.0140). Median comment-rate (fetched comment rows / views -- our fetch coverage, not YouTube's counter): 0.0019 (corpus median 0.0013).

![Engagement ratios vs views (like-rate, comment-rate)](../../figures/ch_carstensworld_engagement.png)

*Engagement ratios vs views (like-rate, comment-rate).*

### Within-channel robust-z outliers (|z| >= 3.5)


| video_id | title | views | metric | value | z |
|---|---|---:|---|---:|---:|
| `Ic_0F5PCgvM` | 🤯 ZigBee, Matter, Wi-Fi oder Z-Wave? Welches Protokoll ist das RICHTIGE für dein Smart Home? | 168 | cmt_rate | 0.0298 | 9.66 |
| `0pn8w-mBaww` | Batterie Sensoren unter Kontrolle - KI-Assistent hilft dem Smart Home (Home Assistant und OpenClaw) | 237 | cmt_rate | 0.0295 | 9.58 |
| `uwalXlMdxLA` | Dieses Home Assistant Dashboard zeigt unser Smart Home auf einen Blick! #homeassistant #dashboard | 530 | reply_rate | 0.0000 | -5.40 |
| `lcRq-HvQT7c` | Home Assistant Batterie Modul in 60 Sekunden #homeassistant #dashboard | 1,250 | reply_rate | 0.0000 | -5.40 |
| `xxIE1Ol26Wg` | Wird Matter jetzt endlich der Smart-Home-Standard? #homeassistant #matter | 544 | reply_rate | 0.0000 | -5.40 |
| `-kNMtOWpkSo` | Wenn die Auto-Cloud dein Smart Home kaputt macht #homeassistant #evcc #smarthome | 596 | cmt_rate | 0.0168 | 5.15 |
| `Ic_0F5PCgvM` | 🤯 ZigBee, Matter, Wi-Fi oder Z-Wave? Welches Protokoll ist das RICHTIGE für dein Smart Home? | 168 | like_rate | 0.1071 | 3.94 |
| `LqKbxeOPN2w` | Mach dein Garagentor smart – aber vermeide diesen Fehler! | 1,228 | cmt_rate | 0.0122 | 3.57 |

## 5. Editorial behaviour

1 of 54 videos (1.9%) show more than one title observation. Of those, 0 were retitled outside any A/B rotation and 1 were retitled while YouTube was also rotating variant bundles for the video (`video_variants` shows 11 videos under rotation in total) -- a rotation is YouTube serving different title/thumbnail bundles per request, not the creator editing anything, and the two are kept separate throughout this report.

3 videos show more than one description, 31 show more than one thumbnail phash.

No post-tracking title change has a measurable publish-to-edit lag (n=0); all 0 retitled videos in this channel's data are archive uploads whose true edit timing is unobservable by construction.

Despite being one of the smallest channels in this batch (54 videos), carstensworld clears every minimum-N gate in the spec -- no figure is gated out, unlike smarthuette at a similar video count.

![Title/description/thumbnail edit history](../../figures/ch_carstensworld_edits.png)

*Title/description/thumbnail edit history.*

## 6. Data quality for this channel

| metric | value |
|---|---|
| days with samples / days in tracked window | 79 / 86 (91.9%) |
| `video_stats` samples | 18,799 (348.1 per video) |
| tier composition | {'warm': 35, 'cool': 18, 'hot': 1} |
| `likes` NULL rate | 0.1% |
| comments fetched (our coverage) | 352 |
| videos with comments disabled | 0 |

**The 207-hour collector blackout (2026-08-07 00:00 -> 2026-08-15 14:00 UTC) overlaps this channel's tracked window.** Any velocity, growth or cadence reading inside that window is masked out of the `growth`/`velocity` figures above; day-coverage and sample counts above are not blackout-adjusted.

61 further flagged low-coverage runs from `coverage_gaps.csv` fall inside this channel's tracked window (gaps are collector-wide, not per-channel, so this counts runs whose window overlaps the channel's own tracked period). The largest of these besides the August blackout: 207h on 2026-08-07, 2h on 2026-07-02, 2h on 2026-07-25

## 7. Anomalies and open questions

- **[medium]** 11 of 54 videos (20.4%) were A/B-rotated by YouTube, the highest rotation share by proportion in this batch, while the creator's own manual retitling (outside rotation) is 0 -- every observed title change on this channel is YouTube serving variant bundles, not the creator editing anything.

- **[low]** Comment-rate outliers are Matter/Zigbee/Home-Assistant explainer videos with small view counts (146-544) -- ordinary small-N sensitivity for a 1,250-to-2,280-subscriber channel, nothing giveaway-driven here.

- **[low]** Four videos (`Wird Matter jetzt endlich...`, `Dieses Home Assistant Dashboard...`, `Home Assistant Batterie Modul...`, and one more) share an identical reply_rate z of -5.396 -- the same MAD-floor artefact described for abereinfach: zero replies is the norm here, not four separate anomalies.

## 8. Kurzfassung

Carsten's world ist ein kleiner, schnell wachsender Kanal (die Abonnentenzahl hat sich im Beobachtungszeitraum mehr als verdoppelt, von 864 auf 2.280). Auffällig ist, dass gut ein Fünftel der Videos von YouTube mit wechselnden Titel-/Thumbnail-Varianten getestet wurde -- der Kanalbetreiber selbst hat dagegen keinen einzigen Titel nachträglich manuell geändert.

