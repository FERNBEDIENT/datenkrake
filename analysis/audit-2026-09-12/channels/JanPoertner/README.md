# JanPoertner -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | JanPoertner |
| title (verbatim) | Jan Pörtner - Smart Home | Heimnetzwerk | Technik |
| channel id | UCmFmdM1ZMo0xJW-A4vMrcfw |
| tracked since | 2026-05-25 20:05 UTC |
| onboarding cohort | cohort_20260525 |
| grp_size | size_10k_30k |
| grp_format | format_shorts_heavy |
| grp_cadence | cadence_firehose |
| grp_livestream | stream_some |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260525 |
| subscribers (latest observed) | 26,600 |
| videos tracked | 455 |
| shorts | 268 (58.9%) |
| livestreams | 77 (16.9%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

JanPoertner mixes all three formats at real scale: 268 Shorts (58.9%), 77 livestreams (16.9%), the rest long-form -- `format_shorts_heavy` / `cadence_firehose` (6.3 uploads/week).

## 2. Corpus shape

### Publication timeline (`archive`)

![JanPoertner uploads per month](../../figures/ch_JanPoertner_archive.png)

### Duration distribution (`duration`)

![JanPoertner duration distribution](../../figures/ch_JanPoertner_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![JanPoertner view concentration](../../figures/ch_JanPoertner_viewtail.png)

Gini coefficient of views across this channel's videos: 0.705


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![JanPoertner view trajectories](../../figures/ch_JanPoertner_growth.png)

### View-rate distribution and decay shape (`velocity`)

![JanPoertner view velocity](../../figures/ch_JanPoertner_velocity.png)

### Publishing rhythm (`cadence`)

![JanPoertner publishing rhythm](../../figures/ch_JanPoertner_cadence.png)

## 4. Engagement

Like-rate median (this channel): 1.42% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.095% vs. corpus 0.127%.

![JanPoertner engagement ratios](../../figures/ch_JanPoertner_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| xcxQZLY-hDI | OMR Festival 2022 \| Mein Fazit zum ersten Messebesuch | 155 | cmt_rate | 0.03226 | 22.1 |
| LqQ4fZJRe0g | Podcast 23 - Zu Gast: Jan Pörtner - der Netzwerkprofi über Matter, Thread, Unifi und Netzprobleme^^ | 1,077 | cmt_rate | 0.01207 | 7.9 |
| fx6yhZCUG_U | Glasfaser Grundlagen einfach erklärt \| Wie funktioniert Glasfaser? \| PC, UPC vs. APC | 3,421 | like_rate | 0.07542 | 7.8 |
| JwiHDfJWVmg | Homey Bridge für Einsteiger \| Einstieg ins Smart Home System \| Funktion der Homey Bridge | 1,456 | cmt_rate | 0.01030 | 6.6 |
| f5jeZf7A-Go | UniFi RMA Reparaturauftrag erstellen \| Wie gut ist der technische Support? | 1,505 | cmt_rate | 0.00997 | 6.4 |
| ZpTvGgWFIoY | UniFi UDM Beast auf der UWC 2026 \| Neue Homey-Integrationen \| Jans Netzwerk News Folge #7 | 2,962 | like_rate | 0.05672 | 5.4 |
| lf7VU65Lmqs | Tesla Batteriezellen, Roboter und GigaPress #3 \| Wer stellt die Batteriezellen her? | 232 | cmt_rate | 0.00862 | 5.4 |
| mb2l22rMHd0 | UniFi 5G Max Modem \| Tutorial für Einsteiger zum UniFi U5G Max \| 5G Upgrade für UniFi | 10,880 | cmt_rate | 0.00855 | 5.4 |
| ht0XIxlxctE | CES 2026 \| Matter Neuheiten \| Tastatur PC \| Dell XPS zurück \| Jans Netzwerk News Folge #4 | 1,720 | like_rate | 0.05581 | 5.3 |
| m6LfCA5hdqE | Die neuen UniFi Gateways mit 10G und WiFi 7 \| UDR7 \| UX7 & Cloud Gateway Fiber | 8,585 | cmt_rate | 0.00839 | 5.3 |


The single largest within-channel z anywhere in this batch is here: "Sigenergy SigenMate 2700 Ultra Batteriespeicher mit 4000W PV Input" has z=195.2 on comment-rate, but that rate is 28.1% computed on only **32 views** -- almost certainly around 9 comments on a video almost nobody has watched yet. This is exactly the ratio-inflation artefact the audit plan warns about ("a video with 8 views and 2 likes has a 25% like rate and means nothing"), just at a more extreme magnitude because 32 is an even smaller denominator than usual. The next outlier, "OMR Festival 2022 | Mein Fazit zum ersten Messebesuch" (155 views, z=21.8), is the same pattern at a slightly larger N.


## 5. Editorial behaviour

![JanPoertner edit history](../../figures/ch_JanPoertner_edits.png)

- 28 of 455 videos have more than one observed title (6.2%). Of those, 25 are a genuine creator retitle (no A/B rotation on that video) and 3 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 4 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 2 videos have more than one observed description; 86 videos have more than one row in `thumbnails`.
- Median publish-to-title-change lag (post-tracking uploads only, n=3): 0.01 days. 22 additional retitled archive video(s) are excluded from the lag distribution: our first title observation for those is the onboarding backfill, not the publication, so a lag computed against `published_at` would just be the video's age.

`edit_median_lag_days` is essentially zero (0.0085 days, ~12 minutes) across 3 post-tracking retitles -- consistent with fast typo/formatting corrections shortly after publish rather than a considered rebrand days or weeks later.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 71.0 (95% CI 69.0-72.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 6.8% (95% CI 4.4-9.2%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 1.5% (95% CI 0.4-2.9%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 47.3% (95% CI 42.9-51.6%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 77.8% (95% CI 73.8-81.5%) | 14.3% (95% CI 13.9-14.8%) |

_n=455 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 103 of 111 days in this channel's tracked window (92.8% day coverage).
- 101,660 `video_stats` rows for this channel, 223.4 samples/video on average.
- Tier composition (current): cold=168, cool=15, warm=272.
- `likes` NULL rate for this channel's samples: 5.1% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 58.9% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (58.9% shorts vs. 58.9% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-05-25) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 10 other flagged low-coverage run(s) of >=6h, 363h total.
- `comments_meta`: 7,802 comment rows fetched, 3 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[high confidence]** The channel's top-z outlier (z=195, comment-rate 28.1%) is a 32-view video -- the extreme z is entirely a small-N ratio-inflation artefact, not a meaningful engagement signal. Flagging explicitly per the audit's own gate guidance rather than reporting it as a genuine anomaly.
2. **[low confidence]** No anomaly survived the within-channel screen once low-view videos are discounted; JanPoertner's engagement ratios otherwise sit close to the corpus medians (like-rate 1.43% vs. corpus 1.40%).


## 8. Kurzfassung

Jan Poertner deckt bei diesem Kanal alle drei Formate ab -- Shorts, Livestreams und lange Videos. Der auffaelligste Ausreisser in den Kennzahlen ist ein Video mit nur 32 Aufrufen: Eine Kommentarrate von 28% klingt extrem, beruht aber nur auf einer Handvoll Kommentare bei kaum jemandem, der das Video ueberhaupt gesehen hat -- ein rechnerisches Artefakt kleiner Zahlen, kein echtes Signal. Ansonsten liegt der Kanal mit seinen Engagement-Werten nah am Durchschnitt aller erfassten Kanaele.
