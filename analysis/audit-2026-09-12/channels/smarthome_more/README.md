# smarthome_more -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | smarthome_more |
| title (verbatim) | smart home & more |
| channel id | UCkwdS6Kc2yibIyjM04A0bFQ |
| tracked since | 2026-05-25 20:05 UTC |
| onboarding cohort | cohort_20260525 |
| grp_size | size_30k_100k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260525 |
| subscribers (latest observed) | 36,500 |
| videos tracked | 133 |
| shorts | 2 (1.5%) |
| livestreams | 51 (38.3%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

38.3% of smarthome_more's 133 tracked videos (51) are livestreams -- `stream_heavy`, `cadence_dormant` (0.06 uploads/week, essentially no new uploads in the tracked window).

## 2. Corpus shape

### Publication timeline (`archive`)

![smarthome_more uploads per month](../../figures/ch_smarthome_more_archive.png)

### Duration distribution (`duration`)

![smarthome_more duration distribution](../../figures/ch_smarthome_more_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![smarthome_more view concentration](../../figures/ch_smarthome_more_viewtail.png)

Gini coefficient of views across this channel's videos: 0.503


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![smarthome_more view trajectories](../../figures/ch_smarthome_more_growth.png)

### View-rate distribution and decay shape (`velocity`)

![smarthome_more view velocity](../../figures/ch_smarthome_more_velocity.png)

### Publishing rhythm (`cadence`)

![smarthome_more publishing rhythm](../../figures/ch_smarthome_more_cadence.png)

With `uploads_per_week` at 0.06 and a tier composition of 125 cold / 6 cool / 2 warm (no hot), this channel has been effectively dormant for the whole tracked window -- the cadence heatmap reflects historical archive publishing, not current activity.

## 4. Engagement

Like-rate median (this channel): 3.31% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.519% vs. corpus 0.127%.

![smarthome_more engagement ratios](../../figures/ch_smarthome_more_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| y-OFnj6BKDM | Wie geht es weiter 2025 ? | 2,674 | cmt_rate | 0.04824 | 14.8 |
| y-OFnj6BKDM | Wie geht es weiter 2025 ? | 2,674 | like_rate | 0.21354 | 12.6 |
| TRxfFw_6pBg | Zwischen Home Assistant, HomeLab und Familie – Mein Rückblick & Ausblick | 2,230 | cmt_rate | 0.03677 | 10.8 |
| TRxfFw_6pBg | Zwischen Home Assistant, HomeLab und Familie – Mein Rückblick & Ausblick | 2,230 | like_rate | 0.14978 | 8.1 |
| VHwBdr3iK4U | Home Assistant Automatisierung des Monats – Das darf im Smart Home nicht passieren ! | 12,682 | reply_rate | 0.21923 | -6.0 |
| XmcZkZjJOCA | ☀️ Solarteur insolvent & PV-Anlage defekt – Meine Erfahrungen! ⚡ | 4,782 | cmt_rate | 0.02258 | 6.0 |
| VHwBdr3iK4U | Home Assistant Automatisierung des Monats – Das darf im Smart Home nicht passieren ! | 12,682 | cmt_rate | 0.02050 | 5.3 |
| 8RD0Nnwxb3M | 🌟 Home Assistant Community Showcase Sommer 2024! 🌟 | 1,053 | reply_rate | 0.28571 | -4.8 |
| XGohAjt_Zew | Home Assistant - Was mich wirklich nervt ! | 11,993 | cmt_rate | 0.01909 | 4.8 |
| f6nCcolMg64 | Ich steuere meine Kühlbox aus der Ferne – Home Assistant im Camper | 1,477 | cmt_rate | 0.01896 | 4.7 |


The two clearest outliers are both personal-reflection videos: "Wie geht es weiter 2025 ?" (2,674 views, cmt_rate 4.8% z=14.8, like_rate 21.4% z=12.6) and "Zwischen Home Assistant, HomeLab und Familie – Mein Rückblick & Ausblick" (2,230 views, cmt_rate 3.7% z=10.8, like_rate 15.0% z=8.1) -- both explicit review/outlook posts to the audience. [speculative] A loyal but modest-sized subscriber base engaging heavily with a creator's personal update is a well-known pattern and is not evidence of manipulation. Three videos show a *negative* z on reply-rate (fewer replies-to-comments than this channel's own median), e.g. "Home Assistant Automatisierung des Monats" (z=-6.0) -- a lower-than-usual reply share, not a positive anomaly worth further scrutiny.


## 5. Editorial behaviour

![smarthome_more edit history](../../figures/ch_smarthome_more_edits.png)

- 12 of 133 videos have more than one observed title (9.0%). Of those, 12 are a genuine creator retitle (no A/B rotation on that video) and 0 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 0 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 1 videos have more than one observed description; 5 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding). 12 additional retitled archive video(s) are excluded from the lag distribution: our first title observation for those is the onboarding backfill, not the publication, so a lag computed against `published_at` would just be the video's age.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 77.0 (95% CI 73.0-80.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 3.0% (95% CI 0.8-6.0%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 39.8% (95% CI 32.3-47.4%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 52.6% (95% CI 44.4-60.9%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 4.5% (95% CI 1.5-8.3%) | 14.3% (95% CI 13.9-14.8%) |

_n=133 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 102 of 111 days in this channel's tracked window (91.9% day coverage).
- 7,901 `video_stats` rows for this channel, 59.4 samples/video on average.
- Tier composition (current): cold=125, cool=6, warm=2.
- `likes` NULL rate for this channel's samples: 40.6% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 1.5% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (1.5% shorts vs. 1.5% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-05-25) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 10 other flagged low-coverage run(s) of >=6h, 363h total.
- `comments_meta`: 11,478 comment rows fetched, 1 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.

`likes` NULL rate for this channel is 40.6%, nearly 9x the corpus baseline (~4.5%). [speculative] 38% of this channel's videos are livestream archives; a plausible innocent explanation is that the `/next` like-count fetch fails more often on older stream VODs than on regular uploads, though this is not verified against a livestream-vs-upload breakdown here and should be checked against the corpus-wide `likes` null-rate-by-content-type in the collector-telemetry family report.


## 7. Anomalies and open questions

1. **[medium confidence]** This channel's two strongest engagement outliers are both personal year-in-review/outlook videos to a modest but apparently loyal audience. Innocent explanation: community-facing reflection content draws proportionally more engagement from existing subscribers than topical tutorials, a common pattern for smaller creator channels; [speculative].
2. **[low confidence]** The 40.6% `likes` NULL rate is far above the corpus baseline. Innocent explanation: a disproportionate share of this channel's tracked videos are livestream archives (38%), and archived-stream like counts may be less reliably returned by the `/next` endpoint than for standard uploads; not verified here. [speculative]


## 8. Kurzfassung

smart home & more ist seit dem Beobachtungsstart kaum noch aktiv (0,06 Uploads pro Woche) und hat einen ungewoehnlich hohen Livestream-Anteil (38% der 133 erfassten Videos). Die auffaelligsten Videos nach Engagement sind zwei persoenliche Jahresrueckblicke -- ein typisches Muster: treue Abonnenten reagieren staerker auf persoenliche Updates als auf Tutorials. Auffaellig ist ausserdem, dass bei diesem Kanal deutlich mehr Like-Werte fehlen als im Durchschnitt aller Kanaele; ein moeglicher, aber ungeprüfter Grund ist der hohe Livestream-Anteil.
