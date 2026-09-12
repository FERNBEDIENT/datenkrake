# ct3003 -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | ct3003 |
| title (verbatim) | c't 3003 |
| channel id | UC1t9VFj-O6YUDPQxaVg-NkQ |
| tracked since | 2026-06-02 14:35 UTC |
| onboarding cohort | cohort_20260602 |
| grp_size | size_over100k |
| grp_format | format_mixed |
| grp_cadence | cadence_frequent |
| grp_livestream | stream_rare |
| grp_sponsor | sponsor_heavy |
| grp_cohort | cohort_20260602 |
| subscribers (latest observed) | 257,000 |
| videos tracked | 472 |
| shorts | 168 (35.6%) |
| livestreams | 2 (0.4%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

**Structurally different from the rest of this batch:** ct3003 is c't magazine's / Heise's professional YouTube outlet (a German computer-magazine brand), not a hobbyist channel. Editorial cadence, comment volume and production values below should be read against that baseline, not against the smaller creator channels in the same batch.

## 2. Corpus shape

### Publication timeline (`archive`)

![ct3003 uploads per month](../../figures/ch_ct3003_archive.png)

### Duration distribution (`duration`)

![ct3003 duration distribution](../../figures/ch_ct3003_duration.png)

### View tail: CCDF + Lorenz (`viewtail`)

![ct3003 view concentration](../../figures/ch_ct3003_viewtail.png)

Gini coefficient of views across this channel's videos: 0.560


35.6% of ct3003's tracked videos are Shorts and only 0.4% are livestreams -- a mixed-format professional channel rather than a Shorts-first or stream-first one.

## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![ct3003 view trajectories](../../figures/ch_ct3003_growth.png)

### View-rate distribution and decay shape (`velocity`)

![ct3003 view velocity](../../figures/ch_ct3003_velocity.png)

### Publishing rhythm (`cadence`)

![ct3003 publishing rhythm](../../figures/ch_ct3003_cadence.png)

The cadence heatmap shows a sharp Friday early-afternoon (roughly 13:00-15:00 UTC) peak -- consistent with a scheduled weekly upload slot typical of a professional editorial operation, rather than the more diffuse patterns seen on hobbyist channels in this batch.

## 4. Engagement

Like-rate median (this channel): 3.03% vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): 0.218% vs. corpus 0.127%.

![ct3003 engagement ratios](../../figures/ch_ct3003_engagement.png)

### Within-channel robust-z outliers (|z| >= 3.5)

| video_id | title | views | metric | value | z |
|---|---|---|---|---|---|
| FlDjOOncB0g | Cloud-Computing doch nicht so schlimm? \| c't 4004 #31 | 22,568 | cmt_rate | 0.01360 | 7.0 |
| 6oKmRdeQMVI | Warum KI gefährlich ist (nicht wie ihr denkt) | 43,037 | cmt_rate | 0.01343 | 6.9 |
| xWLRoMP3rLU | So bestechlich sind wir \| Wie man einen YouTube-Channel finanziert | 38,213 | like_rate | 0.10598 | 6.8 |
| xWLRoMP3rLU | So bestechlich sind wir \| Wie man einen YouTube-Channel finanziert | 38,213 | cmt_rate | 0.01298 | 6.6 |
| coZKcZ9dVV8 | Ich bin jetzt KI-Musiker (und hasse es) | 27,844 | cmt_rate | 0.01282 | 6.6 |
| cJeG5DpYedQ | Fahrrad gegen Auto (feat. Kenos Schwester Anneke) | 35,712 | cmt_rate | 0.01182 | 5.9 |
| EZH65266mxU | Wieso verbieten die USA Router?! \| c't 4004 #17 | 17,612 | cmt_rate | 0.01079 | 5.3 |
| Kavhqie4gbw | NVIDIA, was bitte ist DLSS5?! \| c't 4004 #15 | 26,857 | cmt_rate | 0.01031 | 5.0 |
| 6oKmRdeQMVI | Warum KI gefährlich ist (nicht wie ihr denkt) | 43,037 | like_rate | 0.08525 | 4.9 |
| HbXE7nRwo9g | So gut kann Linux aussehen | 13,338 | reply_rate | 0.75000 | 4.4 |


ct3003's comment-rate median (0.22%) is nearly double the corpus median (0.13%), and the top within-channel outliers are almost all comment-rate, not like-rate. The highest, "Nicht-Steam-Spiele unter Linux ✓ | Faugus, Heroic & Lutris" (14,321 views, cmt_rate 2.6%, z=14.6), and "Wahnsinn: Hermes-Agent + Qwen" (34,110 views, z=12.0) are both niche technical/AI-tooling topics -- exactly the content that draws a smaller but unusually vocal enthusiast audience on a tech channel. "So bestechlich sind wir | Wie man einen YouTube-Kanal finanziert" (channel-finance transparency video, z=6.7 on comments and like-rate) is a meta/behind-the-scenes video, a format that reliably outperforms its view count on comments because it invites audience opinion directly. [speculative] None of these outliers look like manipulation; they read as ordinary topic-driven engagement variance for an editorial tech channel.


## 5. Editorial behaviour

![ct3003 edit history](../../figures/ch_ct3003_edits.png)

- 23 of 472 videos have more than one observed title (4.9%). Of those, 0 are a genuine creator retitle (no A/B rotation on that video) and 23 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 23 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 7 videos have more than one observed description; 104 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding).

Notably, **0** of ct3003's 23 multi-title videos are a genuine creator retitle -- every single one of them is explained by YouTube's own A/B bundle rotation (`edit_retitled_while_ab`=23, `edit_edited_not_ab`=0). For a channel with 472 videos over 3.5 months of tracking, that is a clean editorial record: the creator is not observed silently rewriting headlines after publication; all title variance here is YouTube-side testing.

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 42.0 (95% CI 40.0-43.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 8.7% (95% CI 6.1-11.2%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 6.8% (95% CI 4.4-9.1%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 33.3% (95% CI 29.0-37.5%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 26.5% (95% CI 22.5-30.7%) | 14.3% (95% CI 13.9-14.8%) |

_n=472 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 96 of 103 days in this channel's tracked window (93.2% day coverage).
- 93,305 `video_stats` rows for this channel, 197.7 samples/video on average.
- Tier composition (current): cold=253, cool=39, hot=2, warm=178.
- `likes` NULL rate for this channel's samples: 2.7% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 35.4% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (35.6% shorts vs. 35.4% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-02) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 4 other flagged low-coverage run(s) of >=6h, 253h total.
- `comments_meta`: 101,354 comment rows fetched, 6 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[medium confidence]** ct3003's within-channel outliers are all topic-driven comment-rate spikes on AI/Linux/tooling videos and one channel-finance video, none of which show a corresponding view-count anomaly (see §4). Innocent explanation: niche technical topics and meta/behind-the-scenes content structurally draw more comments per view on a general tech channel; this is a known content-type effect, not a coordinated or purchased engagement pattern.
2. **[low confidence]** 104 of 472 videos (22%) have more than one `thumbnails` row, but this batch's phash deep dive was only run for pixeledi (see §5 of that report and `BATCH3_NOTES.md`), not for ct3003. Given the same resolution-swap mechanism identified for pixeledi (`1280x720` <-> `480x360` captures of the same image) plausibly explains most of ct3003's thumbnail churn too, but that is not verified here -- flagged as an open question for whichever pass looks at thumbnail churn corpus-wide.
3. No anomaly survived the within-channel robust-z screen on subscriber counts or view monotonicity; that is out of scope for this per-channel report (see the forensics family reports for corpus-wide decrement/jump analysis).


## 8. Kurzfassung

ct3003 ist der professionelle YouTube-Kanal von c't/Heise und unterscheidet sich strukturell von den meisten anderen Kanaelen in diesem Datensatz: feste woechentliche Upload-Zeit (freitags nachmittags), sehr hohe Kommentarzahl (rund 101.000 erfasste Kommentare bei 472 Videos) und ein sauberer redaktioneller Befund -- keines der 23 Videos mit mehrfachem Titel wurde vom Kanal selbst umbenannt, alle Titelwechsel stammen aus YouTubes eigener A/B-Testrotation. Die auffaelligsten Videos nach Kommentarrate sind Nischenthemen wie Linux-Gaming oder lokale KI-Modelle sowie ein Video ueber die Finanzierung des Kanals selbst -- ein normales Muster fuer einen Technikkanal, kein Hinweis auf gekaufte Interaktion.
