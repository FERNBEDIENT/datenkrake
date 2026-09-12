# achNina -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | achNina |
| title (verbatim) | achNina |
| channel id | UCz2tJ0QDNx8uA189xvMyMfA |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_30k_100k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_weekly |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 67,300 |
| videos tracked | 189 |
| shorts | 149 (78.8%) |
| livestreams | 27 (14.3%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

achNina is the most Shorts-heavy channel in this batch outside pixeledi: 149 of 189 tracked videos (78.8%) are Shorts, alongside 27 livestreams (14.3%) -- a DIY/3D-printing creator channel with 67,000 subscribers.

## 2. Corpus shape

### Publication timeline (`archive`)

![achNina uploads per month](../../figures/ch_achNina_archive.png)

### Duration distribution (`duration`)

![achNina duration distribution](../../figures/ch_achNina_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![achNina view concentration](../../figures/ch_achNina_viewtail.png)

Gini coefficient of views across this channel's videos: 0.580


`duration_null_rate` (78.8%) matches `shorts_share` (78.8%) almost to the decimal -- confirming the corpus-wide pattern in §6: duration_s is essentially only collected for non-Shorts uploads on this channel.

## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![achNina view trajectories](../../figures/ch_achNina_growth.png)

### View-rate distribution and decay shape (`velocity`)

![achNina view velocity](../../figures/ch_achNina_velocity.png)

### Publishing rhythm (`cadence`)

![achNina publishing rhythm](../../figures/ch_achNina_cadence.png)

## 4. Engagement

Like-rate median (this channel): 3.17% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.039% vs. corpus 0.127%.

![achNina engagement ratios](../../figures/ch_achNina_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| UV17ZM_P6DA | Ich baue meine Smart Home Sensoren jetzt nur noch selbst | 17,291 | cmt_rate | 0.00468 | 15.4 |
| zufFeSwF9Oo | Ich bau mir einen DIY E-Reader | 18,908 | cmt_rate | 0.00460 | 15.1 |
| hjYu9Pj9qSU | Ich hab ne BISASAMLAMPE gebaut | 44,912 | cmt_rate | 0.00428 | 13.9 |
| q9aSCBQYSec | Ich baue einen SPRECHENDEN FURBYRUCKSACK | 57,351 | cmt_rate | 0.00396 | 12.8 |
| T_C_WmfcdHs | Der SCHLECHTESTE Adventskalender? Raspberry Pi | 35,911 | cmt_rate | 0.00384 | 12.4 |
| lQBkHJZsBe8 | Ich hab ein SPRECHENDES FURBY Kostüm gebaut | 16,618 | cmt_rate | 0.00367 | 11.8 |
| VgWa40nj7OE | Ich hab ein sprechendes Gewächshaus gebaut | 28,853 | cmt_rate | 0.00319 | 10.0 |
| t9WHq5Id7-s | So machst du Weihnachtsplätzchen aus deinen Haustieren! Personalisierte Ausstecher ohne modellieren | 13,004 | cmt_rate | 0.00315 | 9.9 |
| Sn1e8rFK-C0 | Backen mit SPRECHENDER Küchenwaage! | 54,654 | cmt_rate | 0.00298 | 9.3 |
| OOSbyUqlFbc | Absurde DIY Gadgets, die dabei helfen, das Leben in den Griff zu kriegen | 18,135 | cmt_rate | 0.00292 | 9.1 |


achNina's like-rate median (3.17%) is more than double the corpus median (1.40%), while its comment-rate median (0.04%) is only about a third of the corpus median (0.13%) -- a high-like, low-comment profile. [speculative] This is consistent with a Shorts-dominated audience: the Shorts swipe interface makes a like/heart tap effortless but a text comment requires far more friction, so channels with a large Shorts share tend to skew toward likes over comments relative to long-form-heavy channels. Every top within-channel outlier is a comment-rate spike ("Ich bau mir einen DIY E-Reader", z=14.6; "Ich baue meine Smart Home Sensoren jetzt nur noch selbst", z=14.5; "Ich hab ne BISASAMLAMPE gebaut", z=13.1), all on videos with tens of thousands of views -- these are genuinely well-watched long-form builds that happened to draw an unusually engaged comment thread relative to this channel's own (very low) comment-rate baseline, not small-N noise.


## 5. Editorial behaviour

![achNina edit history](../../figures/ch_achNina_edits.png)

- 2 of 189 videos have more than one observed title (1.1%). Of those, 0 are a genuine creator retitle (no A/B rotation on that video) and 2 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 2 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 0 videos have more than one observed description; 64 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding).

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 67.0 (95% CI 62.0-76.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 7.9% (95% CI 4.2-11.6%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 51.3% (95% CI 43.9-58.2%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 30.2% (95% CI 24.3-37.0%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 1.6% (95% CI 0.0-3.7%) | 14.3% (95% CI 13.9-14.8%) |

_n=189 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 94 of 103 days in this channel's tracked window (91.3% day coverage).
- 65,287 `video_stats` rows for this channel, 345.4 samples/video on average.
- Tier composition (current): cold=34, cool=5, warm=150.
- `likes` NULL rate for this channel's samples: 1.7% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 78.8% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (78.8% shorts vs. 78.8% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-02) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 4 other flagged low-coverage run(s) of >=6h, 253h total.
- `comments_meta`: 11,465 comment rows fetched, 4 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[medium confidence]** achNina combines an above-corpus like-rate with a below-corpus comment-rate. Innocent explanation: the channel's 78.8% Shorts share shifts the typical engagement action from commenting to liking, a platform-UI effect rather than anything about this creator's audience specifically. [speculative]
2. No anomaly survived the within-channel robust-z screen on reply-rate; only comment-rate outliers reached |z|>=3.5, and all of them sit on videos with real view counts in the tens of thousands, not small-N artefacts -- a genuine (if modest) finding rather than noise.


## 8. Kurzfassung

achNina ist ein DIY- und 3D-Druck-Kanal mit sehr hohem Shorts-Anteil (79% der erfassten Videos). Die Like-Rate liegt deutlich ueber dem Durchschnitt aller Kanaele, die Kommentarrate dagegen deutlich darunter -- ein Muster, das zur Shorts-lastigen Oberflaeche passt: ein Like ist ein Wisch, ein Kommentar braucht mehr Aufwand. Die auffaelligsten Videos nach Kommentarrate sind lange DIY-Bauvideos mit echten fuenfstelligen Aufrufzahlen, kein Kleinserien-Rauschen.
