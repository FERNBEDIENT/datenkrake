# niels-maseberg -- channel audit report

Part of the Datenkrake audit 2026-09-12, channel batch 3/4. See `../../PLAN.md` and `../../scripts/CHANNEL_REPORT_SPEC.md` for the method this report follows.

## 1. Identity

| field | value |
|---|---|
| handle | niels-maseberg |
| title (verbatim) | Niels Maseberg |
| channel id | UCUCb8xPz36YBQrwlixHrZfw |
| tracked since | 2026-06-19 12:03 UTC |
| onboarding cohort | cohort_20260619 |
| grp_size | size_3k_10k |
| grp_format | format_longform |
| grp_cadence | cadence_dormant |
| grp_livestream | stream_heavy |
| grp_sponsor | sponsor_light |
| grp_cohort | cohort_20260619 |
| subscribers (latest observed) | 3,740 |
| videos tracked | 9 |
| shorts | 0 (0.0%) |
| livestreams | 9 (100.0%) |

**Structural caveats that apply to all 47 tracked channels:** `channels.country` and `channels.created_at` are 100% NULL for every channel in the corpus -- no geography or channel-age grouping is possible. Archive videos were backfilled at onboarding, so `videos.first_seen_at` for a pre-tracking video is the onboarding timestamp, not when the video was actually published; only `published_at` (from YouTube) is a real publication time.

**All 9 of niels-maseberg's tracked videos are livestream archives; there are no Shorts and no regular uploads in the tracked corpus.** This is worth checking rather than assuming: `videos.search_query` for every one of these 9 rows is populated as `"<channel name> <video title>"`, a per-video reconstructed key, not a literal discovery search term -- and the same pattern holds for every other channel checked in this batch, including ones with a normal upload mix (e.g. achNina). So `search_query` gives no evidence either way about whether this channel's non-livestream uploads (if any exist on the real channel) were simply never discovered/tracked. [speculative, low confidence] Whether this reflects the channel's actual content (a livestream-first Home Assistant/homelab creator) or a gap in how this channel was onboarded (e.g. only its Streams tab was enumerated, not its Videos tab) cannot be determined from the snapshot alone -- flagged as an open question for the synthesis pass, not resolved here.

## 2. Corpus shape

### Publication timeline (`archive`)

![niels-maseberg uploads per month](../../figures/ch_niels-maseberg_archive.png)

### Duration distribution (`duration`)

`n too small (n=9 videos with a non-NULL duration_s)`

### View tail: CCDF + Lorenz (`viewtail`)

`n too small (n=9 videos with >0 observed views)`

Gini coefficient not computable (n too small).


## 3. Growth and dynamics

### View trajectories, most-sampled videos (`growth`)

Rule: the 12 videos with the most `video_stats` samples for this channel, gap-masked (blackout removed).

![niels-maseberg view trajectories](../../figures/ch_niels-maseberg_growth.png)

### View-rate distribution and decay shape (`velocity`)

`n too small (n=9 videos with >=5 samples over >0.5 d outside the blackout)`

### Publishing rhythm (`cadence`)

`n too small (n=9 videos with a publication date; need 20)`

## 4. Engagement

Like-rate median (this channel): n/a vs. corpus 1.40%. Comment-rate median (fetched comment rows / views, our coverage, not YouTube's counter): n/a vs. corpus 0.127%.

`n too small (n=9 videos with >0 views; need 20)`

### Within-channel robust-z outliers (|z| >= 3.5)

- `n too small (n=9; need 20)`
- `n too small (n=9; need 20)`
- `n too small (n=9; need 20)`


## 5. Editorial behaviour

![niels-maseberg edit history](../../figures/ch_niels-maseberg_edits.png)

- 0 of 9 videos have more than one observed title (0.0%). Of those, 0 are a genuine creator retitle (no A/B rotation on that video) and 0 happened while YouTube was also rotating title/thumbnail bundles on that video -- the second group is YouTube serving different bundles to different viewers, not the creator editing anything.
- 0 videos show `video_variants` rotation at all (A/B bundles), whether or not the canonical title also changed.
- 0 videos have more than one observed description; 2 videos have more than one row in `thumbnails`.
- No title-change lag is measurable (either no non-A/B retitles, or all of them are on archive videos backfilled at onboarding).

### Title profile vs. corpus

| feature | this channel | corpus (all 47) |
|---|---|---|
| median title length (chars) | 56.0 (95% CI 42.0-83.0) | 59.0 (95% CI 58.0-59.0) |
| share with heavy caps (>30% of letters upper) | 33.3% (95% CI 11.1-66.7%) | 8.7% (95% CI 8.3-9.1%) |
| share containing an emoji | 0.0% (95% CI 0.0-0.0%) | 10.3% (95% CI 9.9-10.7%) |
| share with a `!`/`?` marker | 88.9% (95% CI 66.7-100.0%) | 33.3% (95% CI 32.7-34.0%) |
| share with a `\|` separator | 0.0% (95% CI 0.0-0.0%) | 14.3% (95% CI 13.9-14.8%) |

_n=9 canonical (latest-observed) titles for this channel; CIs are 2000-resample bootstrap percentile intervals, seed 0._


## 6. Data quality for this channel

- Days with at least one sample: 67 of 86 days in this channel's tracked window (77.9% day coverage).
- 1,886 `video_stats` rows for this channel, 209.6 samples/video on average.
- Tier composition (current): cool=9.
- `likes` NULL rate for this channel's samples: 0.1% (corpus baseline ~4.5%, a `/next`-fetch-failure proxy, not zero likes).
- `duration_s` NULL for 0.0% of this channel's videos. Corpus-wide this is stated as 32.5%, but it is **not missing-at-random**: across all 22,410 tracked videos, duration_s is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%) -- the null rate essentially *is* this channel's Shorts share (0.0% shorts vs. 0.0% duration NULL). Shorts duration is a structural collector gap, not scattered failures.
- This channel's tracked window (from 2026-06-19) overlaps the corpus-wide **207-hour collector blackout, 2026-08-07 00:00 -> 2026-08-15 14:00 UTC** (214 samples against a 1567/h baseline; masked out of every velocity/growth figure above) and 1 other flagged low-coverage run(s) of >=6h, 207h total.
- `comments_meta`: 652 comment rows fetched, 0 video(s) with comments disabled. This is our fetch coverage, never presented as YouTube's own comment counter (`video_stats.comments` is 100% NULL by design).
- Figures with two side-by-side panels (`duration`, `viewtail`, `engagement`, `velocity`) have a cosmetic footer/x-axis-label overlap at the very bottom of the image -- a `dk.py`/`ch_common` layout limitation (the provenance footer is stamped after `tight_layout` runs), noted once for the synthesis pass in `channels/BATCH3_NOTES.md`. It does not affect the data shown.


## 7. Anomalies and open questions

1. **[speculative]** 9 of 9 tracked videos are livestreams, 0 are regular uploads or Shorts. Innocent explanation A: the creator genuinely streams rather than uploads standalone videos. Innocent explanation B: the channel-discovery pass for this small, late-onboarded channel (cohort_20260619, joined alongside pixeledi/PowerHausAI) only enumerated the Streams tab. Both are plausible; the data cannot distinguish them. This is the same open question flagged for PowerHausAI below, and both channels joined tracking on the same day.
2. Most figures for this channel are gated on minimum-N (see §2-4 above) -- correct behaviour for a 9-video channel, not a data-quality problem.


## 8. Kurzfassung

Bei Niels Maseberg sind alle 9 erfassten Videos Livestream-Aufzeichnungen -- keine regulaeren Uploads oder Shorts. Das kann echtes Verhalten des Kanals sein (ein Creator, der hauptsaechlich streamt), es kann aber auch daran liegen, dass beim Erfassen dieses kleinen, spaet hinzugefuegten Kanals nur die Livestream-Uebersicht und nicht die normale Videoliste durchsucht wurde. Mit den vorliegenden Daten laesst sich das nicht sicher unterscheiden.
