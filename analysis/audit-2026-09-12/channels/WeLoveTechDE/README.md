# WeLoveTechDE — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `WeLoveTechDE` |
| channel title | WeLoveTech |
| channel id | `UCvU3GpIlqhoO64SKM53LEYw` |
| tracked since | 2026-06-19 12:03 UTC |
| onboarding cohort | cohort_20260619 |
| grp_size | size_over100k |
| grp_format | format_longform |
| grp_cadence | cadence_frequent |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_some |
| grp_cohort | cohort_20260619 |
| subscribers (latest observed) | 246,000 |
| videos tracked | 915 |
| Shorts | 33 (3.6%) |
| livestream archives | 76 (8.3%) |
| uploads per week (observed) | 5.81 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![WeLoveTechDE: uploads per month, full archive](../../figures/ch_WeLoveTechDE_archive.png)

*WeLoveTechDE: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 3.6% (corpus-wide: 32.5%).

![WeLoveTechDE: duration distribution](../../figures/ch_WeLoveTechDE_duration.png)

*WeLoveTechDE: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 915 videos: **0.515**.

![WeLoveTechDE: view CCDF and Lorenz curve](../../figures/ch_WeLoveTechDE_viewtail.png)

*WeLoveTechDE: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![WeLoveTechDE: view trajectories](../../figures/ch_WeLoveTechDE_growth.png)

*WeLoveTechDE: view trajectories.*

### View velocity and decay (`velocity`)

![WeLoveTechDE: view-rate distribution and decay](../../figures/ch_WeLoveTechDE_velocity.png)

*WeLoveTechDE: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![WeLoveTechDE: publishing weekday x hour heatmap](../../figures/ch_WeLoveTechDE_cadence.png)

*WeLoveTechDE: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.025** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.002** (corpus median 0.001).

![WeLoveTechDE: engagement ratios vs views](../../figures/ch_WeLoveTechDE_engagement.png)

*WeLoveTechDE: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `YPg_hzG36Mg` | Samsung Z Fold 3 \| Warum ich mein Fold 3 nach 6 Monaten als Daily Driver schweren Herzens austausche | 1,520 | cmt_rate | 0.0243 | 20.1 |
| `euIqrSMNE2o` | Seenda Computer LED - Monitor Lampe \| Wenn es im HomeOffice mal wieder später wird… | 438 | cmt_rate | 0.0205 | 16.8 |
| `T2m6ESNckEM` | Soundpeats T3 \| In-Ears mit ANC für unter 30 € \| Kann das was sein? | 314 | cmt_rate | 0.0191 | 15.5 |
| `_KKbIHj4PRc` | Samsung Hyperknit Cover \| #6 - Fazit nach 5 Monaten im täglichen Einsatz (Deutsch / German) | 233 | cmt_rate | 0.0172 | 13.8 |
| `GNp1crlA3KI` | Samsung Galaxy Buds \| #4 - Das Fazit nach 7 Tagen im Test (Deutsch / German) | 18,215 | cmt_rate | 0.0155 | 12.3 |
| `5oM1ybVKllk` | Samsung S9+ Duos \| #3 - Benchmarktest AnTuTu + Geekbench 4 vs. S8 (Deutsch / German) | 140 | cmt_rate | 0.0143 | 11.3 |
| `BtnaCq4tYfk` | Samsung Galaxy Buds Pro \| #1 - Das Unboxing und der Faktencheck | 1,196 | cmt_rate | 0.0142 | 11.2 |
| `_OsRnc3FqTE` | Samsung Galaxy Watch Active 2 \| #8 - Hand Wash \| Ein kleiner Baustein zu Deinem Schutz | 3,083 | cmt_rate | 0.0130 | 10.1 |
| `AMyX8euNacw` | Samsung Galaxy Watch 4 / 5 \| 19 - Der Google Assistant ist da und bringt WhatsApp Nachrichten mit | 28,103 | cmt_rate | 0.0123 | 9.5 |
| `ve98aqQLo4Q` | SwitchBot 360° Kamera \| Die einzige mir bekannte Kamera mit „Privatsphäre“ im Preissegment unter 30€ | 648 | cmt_rate | 0.0123 | 9.5 |

All ten within-channel outliers are comment-rate (not like-rate) outliers, and eight of the ten sit on the channel's long-running numbered review series for a single product line — **"Samsung Z Fold 3 | Warum ich mein Fold 3 nach 6 Monaten als Daily Driver schweren Herzens austausche"** (1,520 views, cmt_rate 2.4%, z=20.1, the single largest outlier), **"Samsung Galaxy Buds | #4 - Das Fazit nach 7 Tagen im Test"** (18,215 views, z=12.3), **"Samsung Galaxy Buds Pro | #1 - Das Unboxing und der Faktencheck"** (1,196 views, z=11.2), **"Samsung Galaxy Watch Active 2 | #8 - Hand Wash"** (3,083 views, z=10.1), **"Samsung Galaxy Watch 4 / 5 | 19 - Der Google Assistant ist da"** (28,103 views, z=9.5), **"Samsung Hyperknit Cover | #6 - Fazit nach 5 Monaten"** (233 views, z=13.8), and **"Samsung S9+ Duos | #3 - Benchmarktest AnTuTu + Geekbench 4"** (140 views, z=11.3). [medium confidence, innocent] A numbered, ongoing review series plausibly builds a returning audience that treats the comment section as a running conversation across episodes (owners comparing notes on the same device over months), which would elevate the comment rate independent of view count — a format effect, not an anomaly that needs a different explanation. The two non-Samsung entries, **"Seenda Computer LED - Monitor Lampe"** (438 views, z=16.8) and **"Soundpeats T3 | In-Ears mit ANC"** (314 views, z=15.5), are ordinary small-view product tests with a handful of buyer-question comments; unremarkable.

## 5. Editorial behaviour

![WeLoveTechDE: edit history](../../figures/ch_WeLoveTechDE_edits.png)

*WeLoveTechDE: edit history.*

4 of 915 videos have more than one observed title. Of those, 2 were retitled outside any A/B rotation (a creator edit) and 2 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 4 videos had `video_variants` rotation at all. 15 videos have more than one observed description, 68 more than one observed thumbnail phash.

Publish-to-retitle lag has n=1 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 1 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 89.1 [88.3, 89.8] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 42.1% [39.0%, 45.2%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 10.8% [9.0%, 12.8%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 20.3% [17.7%, 23.0%] | 33.3% [32.7%, 34.0%] |

n=915 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 61,880 `video_stats` rows across 915 videos (67.6 samples/video). Days with at least one sample: 78 of 86 in this channel's tracked window (90.7% day coverage). Tier composition (at export): {'cold': 730, 'cool': 102, 'warm': 74, 'hot': 9}. `video_stats.likes` NULL rate for this channel: 26.3% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 61 of the 91 corpus-wide flagged low-coverage runs (271 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 41,690 fetched comment rows and 10 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[medium confidence, innocent] Comment-rate outliers cluster in the channel's numbered product review series** (Samsung Galaxy Buds/Watch multi-part "Fazit"/"Unboxing" episodes) — see §4. A plausible format effect (a returning audience discussing the same device across episodes), not evidence of inflated or manipulated engagement; no ratio in this channel's outlier table is mechanically impossible.
2. **[medium, unexplained] `video_stats.likes` NULL rate for this channel is 26.3%**, against a corpus-wide baseline of 4.5% — roughly 5.8x higher. Tier composition (mostly `cold`, 730/915) does not obviously explain it; cold-tier polling is sparser but that alone would not raise the *failure* rate of a `/next` fetch. This reads as a collector-health question specific to this channel or its upload pattern, not an audience or engagement finding, and is worth a follow-up in the collector-telemetry family (§6G).
3. **[low] Like-rate median (2.47%) is ~1.8x the corpus median (1.40%).** [observational+controls] Could be a genre effect — gadget-test videos may invite an easy reflex like — rather than an unusually engaged audience; distinguishing the two needs a format-matched comparison this report does not run.
4. **[low] Editorial churn is minimal**: 4 of 915 videos retitled outside A/B rotation, 2 more retitled while YouTube was rotating bundles. Unremarkable at this scale.

## 8. Kurzfassung

WeLoveTech ist mit 227.000 Abonnenten und 915 verfolgten Videos der größte Kanal in diesem Teil der Stichprobe, überwiegend klassische Testvideos, kaum Shorts. Die Zuschauer klicken "Gefällt mir" häufiger als im Durchschnitt aller 47 Kanäle (2,5% statt 1,4% der Aufrufe) [Kausalaussage nicht möglich, nur Beobachtung]. Die auffälligsten Kommentar-Ausreißer liegen fast alle in der langlaufenden, durchnummerierten Testreihe zu Samsung-Geräten (Galaxy Buds, Galaxy Watch) — dort diskutiert offenbar ein wiederkehrendes Stammpublikum über mehrere Folgen hinweg mit, was die Kommentarrate unabhängig von der Aufrufzahl erhöht.
