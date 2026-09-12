# jonas-TechThings — channel audit

Snapshot `data/csv-2026-09-12/`, window 2026-05-25..2026-09-12. Script: `scripts/ch_batch4.py`. Figures via `dk.save()`, provenance stamped in each PNG footer and in `figures/manifest.csv`.

## 1. Identity

| field | value |
|---|---|
| handle | `jonas-TechThings` |
| channel title | Tech:Things - Vieles Rund um Technik-Gadgets |
| channel id | `UC-y96Krw0FjF9nJpF4Nbh9g` |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_under3k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 892 |
| videos tracked | 33 |
| Shorts | 1 (3.0%) |
| livestream archives | 32 (97.0%) |
| uploads per week (observed) | 0.26 |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are NULL for every channel (no geography or founding-date analysis is possible anywhere in this audit). Archive videos were backfilled at onboarding, so for any video published before `tracked_since` above, `videos.first_seen_at` is the date we discovered it, not the date it was published — growth for those videos was never observed from zero.

## 2. Corpus shape

### Publication timeline (`archive`)

![jonas-TechThings: uploads per month, full archive](../../figures/ch_jonas-TechThings_archive.png)

*jonas-TechThings: uploads per month, full archive.*

### Duration distribution (`duration`)

This channel's `duration_s` NULL rate: 3.0% (corpus-wide: 32.5%).

![jonas-TechThings: duration distribution](../../figures/ch_jonas-TechThings_duration.png)

*jonas-TechThings: duration distribution.*

### View tail (`viewtail`)

Gini coefficient of latest observed views across 33 videos: **0.691**.

![jonas-TechThings: view CCDF and Lorenz curve](../../figures/ch_jonas-TechThings_viewtail.png)

*jonas-TechThings: view CCDF and Lorenz curve.*

## 3. Growth and dynamics

### View trajectories (`growth`)

Picked by raw `video_stats` sample count (most-sampled videos first); the 2026-08-07..08-15 blackout is masked out before plotting.

![jonas-TechThings: view trajectories](../../figures/ch_jonas-TechThings_growth.png)

*jonas-TechThings: view trajectories.*

### View velocity and decay (`velocity`)

![jonas-TechThings: view-rate distribution and decay](../../figures/ch_jonas-TechThings_velocity.png)

*jonas-TechThings: view-rate distribution and decay.*

### Publishing cadence (`cadence`)

![jonas-TechThings: publishing weekday x hour heatmap](../../figures/ch_jonas-TechThings_cadence.png)

*jonas-TechThings: publishing weekday x hour heatmap.*

## 4. Engagement

Median like-rate: **0.014** (corpus median 0.014). Median comment-rate (fetched comment rows / views — our coverage, not YouTube's counter): **0.002** (corpus median 0.001).

![jonas-TechThings: engagement ratios vs views](../../figures/ch_jonas-TechThings_engagement.png)

*jonas-TechThings: engagement ratios vs views.*

### Within-channel robust-z outliers

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| `G-dSdW_PKSU` | Navimow i105 - Wird er den vielen positiven Bewertungen in den Tests gerecht? | 1,449 | reply_rate | 0.0000 | -6.1 |
| `FnU_KVJNAk4` | UK-ETA - Achtung vor Abzocke! Dubiose Webseiten nehmen den vielfachen Preis! | 1,134 | reply_rate | 0.0000 | -6.1 |
| `3t-4YM1ei4o` | MOVA ViAX 500 - kann er eine zweite Zone über einen 30 m langen und 1 m schmalen Weg erreichen? | 449 | reply_rate | 0.0000 | -6.1 |
| `lN6zAKJqTiY` | Batocera: Fujitsu Futro S720 für 9€ als Spielekonsole! | 1,346 | reply_rate | 0.0000 | -6.1 |
| `BRhatYrT0-I` | Kindle Akkuverbrauch im Kiosk-Mode - Home Assistant Dashboard als Screensaver. | 976 | cmt_rate | 0.0113 | 5.7 |
| `HdpIL0iwmzg` | Navimow & Kärcher 😱: Die schlechteste Idee meines Lebens? Erwacht er aus dem Winterschlaf? | 347 | cmt_rate | 0.0086 | 4.1 |
| `ig-viHywRNk` | Mähroboter iSward G30 (GX) im Test: Die RTK-Überraschung einer neuen Marke? | 253 | cmt_rate | 0.0079 | 3.7 |

This is the smallest channel in the batch (33 videos, 852 subscribers). The four most extreme entries are all reply_rate = 0 (z~-6.07, tied): **"Batocera: Fujitsu Futro S720 für 9€ als Spielekonsole!"**, **"Navimow i105 - Wird er den vielen positiven Bewertungen in den Tests gerecht?"**, **"UK-ETA - Achtung vor Abzocke! Dubiose Webseiten nehmen den vielfachen Preis!"**, **"MOVA ViAX 500 - kann er eine zweite Zone über einen 30 m langen und 1 m schmalen Weg erreichen?"** — meaning every fetched top-level comment on those four videos has zero fetched replies. On a channel with only 380 total fetched comment rows across 33 videos, that is the expected shape (most comment threads on any small channel have no reply chain), not an anomaly.

## 5. Editorial behaviour

![jonas-TechThings: edit history](../../figures/ch_jonas-TechThings_edits.png)

*jonas-TechThings: edit history.*

0 of 33 videos have more than one observed title. Of those, 0 were retitled outside any A/B rotation (a creator edit) and 0 were retitled while `video_variants` shows YouTube rotating bundles on that video (not a creator edit, kept separate per the spec). 0 videos had `video_variants` rotation at all. 2 videos have more than one observed description, 4 more than one observed thumbnail phash.

Publish-to-retitle lag has n=0 post-tracking title changes — below the n>=5 the figure needs to draw a histogram, so `edits` shows the churn bars only. 0 archive-video retitles are excluded from any lag statistic: their first observed title is our onboarding backfill, not the publication, so the gap between the two is the video's age, not an edit lag.

### Title profile vs corpus

| marker | this channel (95% boot CI) | corpus (95% boot CI) |
|---|---|---|
| mean title length | 80.2 [75.2, 85.2] chars | 59.2 [58.9, 59.5] chars |
| share with an ALL-CAPS word (>=3 letters) | 24.2% [12.1%, 39.4%] | 30.0% [29.4%, 30.6%] |
| share containing an emoji | 6.1% [0.0%, 15.2%] | 10.3% [9.9%, 10.6%] |
| share containing ! or ? | 63.6% [48.5%, 78.8%] | 33.3% [32.7%, 34.0%] |

n=33 titles this channel, n=22410 corpus-wide (canonical = each video's most recently observed title). Bootstrap 95% CIs, 2000 resamples, seed 0 (`dk.boot_ci`).

## 6. Data quality for this channel

Samples: 4,724 `video_stats` rows across 33 videos (143.2 samples/video). Days with at least one sample: 93 of 103 in this channel's tracked window (90.3% day coverage). Tier composition (at export): {'cold': 25, 'cool': 4, 'warm': 4}. `video_stats.likes` NULL rate for this channel: 4.5% (corpus-wide baseline 4.5%; NULL means a failed `/next` fetch, not a genuine zero). The 207-hour collector blackout (2026-08-07 00:00 - 2026-08-15 14:00 UTC) falls inside this channel's tracked window and removed all samples from it for over a week; every velocity/growth figure above masks that window out rather than reading it as a real plateau. Beyond the blackout, 81 of the 91 corpus-wide flagged low-coverage runs (345 h total) fall after this channel's tracked-since date; gaps are collector-wide outages, not per-channel, so they hit every currently-tracked channel equally rather than singling this one out.

Comments: `comments_meta` shows 380 fetched comment rows and 0 videos with comments disabled. This is our fetch coverage, never YouTube's own counter (`video_stats.comments` is 100% NULL by design).

**`ch_common` figure limitation, noted here rather than shipped silently**: the `growth` small-multiples figure in §3 uses a fixed 2.6-inch panel width (`ch_common.fig_growth`, shared code this batch may not edit) that is too narrow for an 11-character `video_id` plus its sample count at fontsize 7 — on every channel with 12 eligible videos (all of this batch's channels clear that), the panel title text collides with the right-edge y-axis tick labels of the neighbouring panel. The shape of each trajectory (steep rise then plateau, or a slower ramp) remains legible; the exact `video_id` in each panel title is not reliably readable from the image alone. This is cosmetic, not a data error, and is the same across all 47 channel reports in this audit.

## 7. Anomalies and open questions

1. **[medium, likely real] 32 of 33 tracked videos (97.0%) are livestream archives — the most extreme livestream share in this batch.** The brief asks whether this is real or a `discover-channel.ts` artefact. `duration_s` NULL rate is 3.0% (1 video), close to full coverage, so durations were captured for essentially every livestream archive — again arguing this reflects genuine channel behaviour (a channel that streams almost exclusively and rarely uploads a standalone video) rather than a systematic discovery failure to tag non-livestream uploads. With only 33 videos total this cannot be stated with high confidence either way from this snapshot alone.
2. **[low] n=33 videos is at or below several minimum-N gate thresholds used elsewhere in this audit** (e.g. the PLAN.md per-channel correlation gate of n>=30 is barely cleared; a per-video changepoint gate of n>=40 gap-masked samples is not, for most of this channel's videos). Every figure above rendered because `ch_common`'s per-figure gates are looser than those, but any *cross-channel* comparison involving this channel should treat its statistics as low-power.
3. **[low] No engagement-ratio outlier here reflects anything beyond small-sample reply-count sparsity** — see §4.

## 8. Kurzfassung

Tech:Things ist der kleinste Kanal in dieser Gruppe (852 Abonnenten, 33 Videos), und fast alle Videos (32 von 33) sind Livestream-Aufzeichnungen statt klassischer Uploads. Bei so wenigen Videos und Kommentaren sind die statistischen Kennzahlen mit Vorsicht zu lesen — die auffälligsten Werte in dieser Auswertung sind reine Folgen der geringen Stichprobengröße, keine echten Besonderheiten des Kanals.
