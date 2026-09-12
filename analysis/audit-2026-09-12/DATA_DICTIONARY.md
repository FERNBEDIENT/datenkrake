# Data dictionary and freshness report

Snapshot `data/csv-2026-09-12/` — **export timestamp (DB clock) `2026-09-12 13:44:47.079252+00`**. Every number below is computed from that snapshot by `scripts/00_recon.py`; this file is assembled by `scripts/01_data_dictionary.py`. Per-column detail for all 183 columns is in `data-snapshot/column_stats.csv`.

Observation window: **2026-05-25 20:06 → 2026-09-12 13:44 UTC (110 days)**. The video archive reaches back to 2008-01-02, but only the 110-day window was *observed* — the difference is the single most common way to misread this database.

## Summary

| table | rows | cols | dated by | first | last |
|---|---:|---:|---|---|---|
| `channels` | 47 | 11 | `inserted_at` | 2026-05-25 20:05:43 | 2026-06-28 20:27:01 |
| `videos` | 22,410 | 11 | `first_seen_at` | 2026-05-25 20:09:20 | 2026-09-12 13:08:50 |
| `video_stats` | 3,779,942 | 5 | `observed_at` | 2026-05-25 20:09:49 | 2026-09-12 13:44:49 |
| `channel_stats` | 1,026,109 | 5 | `observed_at` | 2026-05-25 20:06:11 | 2026-09-12 13:39:57 |
| `video_titles` | 23,413 | 7 | `first_seen_at` | 2026-05-25 20:19:13 | 2026-09-12 13:29:13 |
| `video_descriptions` | 21,153 | 5 | `first_seen_at` | 2026-05-29 00:02:52 | 2026-09-12 13:19:43 |
| `thumbnails` | 23,599 | 11 | `first_seen_at` | 2026-05-25 20:09:58 | 2026-09-12 13:39:33 |
| `video_variants` | 8,534 | 8 | `first_seen_at` | 2026-05-25 20:59:02 | 2026-09-12 13:29:13 |
| `transcripts` | 22,407 | 7 | `fetched_at` | 2026-05-25 20:47:39 | 2026-09-12 13:09:11 |
| `analysis_video` | 12,711 | 3 | `generated_at` | 2026-05-25 21:45:52 | 2026-09-12 13:09:34 |
| `video_heatmap` | 1,988 | 4 | `captured_at` | 2026-06-22 12:18:57 | 2026-09-12 13:44:58 |
| `video_ad_segments` | 785 | 4 | `captured_at` | 2026-06-22 16:06:35 | 2026-09-12 13:09:35 |
| `video_storyboard` | 1,354 | 12 | `captured_at` | 2026-06-22 14:44:49 | 2026-09-12 13:22:47 |
| `video_music` | 253 | 3 | `captured_at` | 2026-06-25 21:04:57 | 2026-09-12 13:39:58 |
| `channel_posts` | 437 | 8 | `first_seen_at` | 2026-06-22 15:16:01 | 2026-09-12 12:16:53 |
| `analysis_channel` | 47 | 3 | `generated_at` | 2026-09-12 13:35:39 | 2026-09-12 13:45:26 |
| `comments` | 802,502 | 17 | `first_seen_at` | 2026-05-25 21:14:37 | 2026-09-12 13:37:51 |
| `analysis_llm_video` | 890 | 4 | `generated_at` | 2026-06-07 12:07:13 | 2026-06-09 21:48:44 |
| `analysis_llm_sponsor` | 201 | 7 | `generated_at` | 2026-06-10 20:42:40 | 2026-06-10 21:01:36 |
| `analysis_comments_video` | 2,004 | 3 | `generated_at` | 2026-05-25 22:45:36 | 2026-09-12 10:09:35 |
| `analysis_comments_channel` | 47 | 3 | `generated_at` | 2026-09-12 13:36:18 | 2026-09-12 13:45:24 |
| `analysis_network` | 147 | 3 | `generated_at` | 2026-09-12 12:01:58 | 2026-09-12 12:43:31 |
| `thumbnail_features` | 19,379 | 4 | `generated_at` | 2026-06-01 23:54:56 | 2026-09-12 13:40:51 |
| `comments_meta` | 22,410 | 4 | `last_fetched_at` | 2026-05-25 21:16:08 | 2026-09-12 13:39:59 |
| `sponsor_quiz_config` | 0 | 3 | `updated_at` | — | — |
| `api_calls` | 0 | 5 | `observed_at` | — | — |
| `kiosk_players` | 6 | 3 | `created_at` | 2026-06-25 18:35:21 | 2026-08-29 10:04:39 |
| `kiosk_scores` | 42 | 7 | `played_at` | 2026-06-25 18:52:08 | 2026-08-31 12:50:48 |
| `kiosk_seen` | 343 | 4 | `seen_at` | 2026-06-25 19:21:25 | 2026-08-31 12:50:47 |
| `kiosk_balances` | 3 | 4 | `updated_at` | 2026-08-29 09:58:50 | 2026-08-31 12:40:15 |
| `channel_stats_purged_20260619` | 193 | 5 | `observed_at` | 2026-05-25 20:06:09 | 2026-05-27 11:32:08 |

31 tables, **5,793,356 rows**, 1,532 MB in Postgres / 338 MB as gzipped CSV. Two tables are empty (`api_calls`, `sponsor_quiz_config`) and one is undocumented (`channel_stats_purged_20260619`).

## Known collection gaps

91 low-coverage runs totalling 466 hours (17.7% of the window), detected as hours with fewer than 20% of the median hourly `video_stats` sample count (baseline 1,567 samples/h). Full list in `data-snapshot/coverage_gaps.csv`. The runs of 6 hours or more:

| start (UTC) | end (UTC) | hours | samples in run |
|---|---|---:|---:|
| 2026-08-07 00:00 | 2026-08-15 14:00 | 207 | 214 |
| 2026-05-28 18:00 | 2026-05-29 23:00 | 30 | 578 |
| 2026-06-04 20:00 | 2026-06-05 20:00 | 25 | 128 |
| 2026-06-01 07:00 | 2026-06-01 23:00 | 17 | 1,151 |
| 2026-05-30 07:00 | 2026-05-30 23:00 | 17 | 547 |
| 2026-05-31 07:00 | 2026-05-31 23:00 | 17 | 685 |
| 2026-05-28 01:00 | 2026-05-28 16:00 | 16 | 0 |
| 2026-06-02 01:00 | 2026-06-02 13:00 | 13 | 718 |
| 2026-06-03 01:00 | 2026-06-03 12:00 | 12 | 998 |
| 2026-06-02 15:00 | 2026-06-02 23:00 | 9 | 582 |

The 207-hour run is a genuine blackout and is masked out of every velocity, changepoint and decrement test in this audit. The cluster of 4–30 hour runs between 2026-05-28 and 2026-06-08 is the collector's ramp-up, when archive backfill competed with live polling — different cause, same effect on sampling density.

## Tables

### `channels` — 47 rows

The 47 tracked channels. Written once by `discover-channel`, refreshed on each discover tick.

**`country` and `created_at` are 100% NULL** — the channel-meta parse never fills them, so no geography or channel-age grouping is possible. All 47 are German-language smart-home/tech channels by inspection. `inserted_at` is the onboarding moment and shows eight discrete waves (14 channels on 2026-05-25, 9 on 05-27, 10 on 06-02, 10 on 06-19, and one each on 06-01, 06-04, 06-05, 06-28) — this is `grp_cohort`, and it is a confounder in every over-time comparison.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | string | 0.0% | 47 | len24 | len24 |
| `handle` | string | 0.0% | 47 | len5 | len19 |
| `title` | string | 0.0% | 47 | len7 | len49 |
| `description` | string | **6.4%** | 44 | len20 | len995 |
| `country` | string | **100.0%** | 0 | — | — |
| `created_at` | datetime64[ms, UTC] | **100.0%** | 0 | — | — |
| `inserted_at` | datetime64[us, UTC] | 0.0% | 29 | 2026-05-25 20:05:43.620272 | 2026-06-28 20:27:01.367863 |
| `avatar_url` | str | 0.0% | 47 | — | — |
| `avatar_path` | str | 0.0% | 47 | — | — |
| `banner_url` | str | **10.6%** | 42 | — | — |
| `banner_path` | str | **10.6%** | 42 | — | — |

### `videos` — 22,410 rows

One row per discovered video across all 47 channels, including the entire back-catalogue backfilled at channel onboarding.

**`first_seen_at` is not publication time** — for archive videos it is the onboarding backfill. `published_at` spans 2008-01-02 to 2026-09-12, so the archive is 18 years deep while the *observation* window is 110 days. **`duration_s` is 32.5% NULL, but the missingness is structural, not random**: it is NULL for 0 of 14,760 non-Shorts and for 7,279 of 7,650 Shorts (95.2%). In practice the NULL *is* the Shorts flag, so a duration-conditioned analysis is not a 67.5% random subsample — it is very nearly "long-form only", and any comparison that drops NULL durations has silently dropped the Shorts. n=15,131 usable, of which 371 are Shorts. `tier` drives polling cadence (hot ≤48 h → 5 min, warm ≤30 d → 1 h, cool ≤180 d → 6 h, cold → 24 h), so sampling density is a function of video age. `was_livestream` is set when the video was discovered via the Streams tab; several small channels show 100% livestream shares, which may be a discovery artefact rather than a real streams-only channel.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | string | 0.0% | 22,410 | len11 | len11 |
| `channel_id` | string | 0.0% | 47 | len24 | len24 |
| `published_at` | datetime64[us, UTC] | 0.0% | 22,327 | 2008-01-02 20:32:05+00:00 | 2026-09-12 13:00:09+00:00 |
| `duration_s` | float64 | **32.5%** | 2,575 | 5.0 | 36001.0 |
| `is_short` | boolean | 0.0% | 2 | False | True |
| `search_query` | string | 0.0% | 22,293 | len15 | len120 |
| `tier` | string | 0.0% | 4 | len3 | len4 |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 22,410 | 2026-05-25 20:09:20.038907 | 2026-09-12 13:08:50.384961 |
| `last_polled_at` | datetime64[us, UTC] | 0.0% | 22,301 | 2026-06-13 07:45:50.924000 | 2026-09-12 13:44:08.404000 |
| `uploaded_at` | datetime64[us, UTC] | 0.0% | 22,327 | 2008-01-02 20:32:05+00:00 | 2026-09-12 13:00:09+00:00 |
| `was_livestream` | boolean | 0.0% | 2 | False | True |

### `video_stats` — 3,779,942 rows

The core time series: one row per poll per video, appended unconditionally (not on-change), so a missing row means we did not poll.

**`comments` is 100% NULL by design** — `poll-stats.ts` writes `comments: null` and notes that comment timing is better reconstructed from the `comments` table. Any comment count in this audit is therefore *our fetch coverage*, never YouTube's counter. **`likes` is 4.5% NULL**, which marks a failed `/next` fetch, not zero likes. Views are YouTube's public, truncated counter: expect staircase behaviour and apparent one-step reversals. Coverage: 2,634 hours in the window, of which 466 are flagged low-coverage across 91 runs — dominated by a **207-hour blackout 2026-08-07 00:00 → 2026-08-15 14:00 UTC** (214 samples against a 1,567/h baseline).

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | string | 0.0% | 22,410 | len11 | len11 |
| `observed_at` | datetime64[us, UTC] | 0.0% | 3,774,858 | 2026-05-25 20:09:49.549000 | 2026-09-12 13:44:49.472000 |
| `views` | int64 | 0.0% | 139,120 | 0 | 3662780 |
| `likes` | float64 | 4.5% | 10,040 | 0.0 | 45990.0 |
| `comments` | float64 | **100.0%** | 0 | — | — |

### `channel_stats` — 1,026,109 rows

Per-channel subscriber/video-count series, sampled roughly every 7 minutes per channel.

**`total_views` is 100% NULL** — the column exists but is never populated, so subscriber-versus-total-views divergence cannot be computed. Substitute: subscribers against the summed views of *tracked* videos, which is a different quantity. `subscribers` is YouTube's rounded public figure (~3 significant figures), so small reversals are rounding steps, not lost subscribers. `video_count` is 0.7% NULL.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `channel_id` | string | 0.0% | 47 | len24 | len24 |
| `observed_at` | datetime64[us, UTC] | 0.0% | 1,025,757 | 2026-05-25 20:06:11.833000 | 2026-09-12 13:39:57.160000 |
| `subscribers` | float64 | 0.0% | 1,362 | 3.0 | 414000.0 |
| `total_views` | float64 | **100.0%** | 0 | — | — |
| `video_count` | float64 | 0.7% | 1,380 | 1.0 | 2575.0 |

### `video_titles` — 23,413 rows

Append-on-change history of every distinct title seen per video. `first_seen_at` is when that title first appeared, `observation_n` how often it was seen.

One of the four best tables in the database for the audit: it is the record of what creators quietly changed. But a second title does **not** always mean an edit — YouTube also rotates A/B title+thumbnail bundles (see `video_variants`), so the two causes must be separated by variant membership. For archive videos the publish→edit lag is unobservable, because the first observation is the onboarding backfill.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | int64 | 0.0% | 23,413 | 1 | 430718030 |
| `video_id` | string | 0.0% | 22,410 | len11 | len11 |
| `title` | string | 0.0% | 23,281 | len3 | len115 |
| `is_canonical` | boolean | 0.0% | 2 | False | True |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 23,413 | 2026-05-25 20:19:13.518417 | 2026-09-12 13:29:13.374168 |
| `last_seen_at` | datetime64[us, UTC] | 0.0% | 23,257 | 2026-05-25 20:19:13.518417 | 2026-09-12 13:44:59.516000 |
| `observation_n` | int64 | 0.0% | 4,665 | 1 | 45720 |

### `video_descriptions` — 21,153 rows

Append-on-change history of distinct descriptions per video. Deduped on `md5(description)` because a btree key caps at ~2,704 bytes (migration 0009).

Starts 2026-05-29, four days after the rest — description tracking was added after the initial deployment, so pre-05-29 description state is absent.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | int64 | 0.0% | 21,153 | 1 | 2954362 |
| `video_id` | string | 0.0% | 20,612 | len11 | len11 |
| `description` | string | 0.0% | 19,066 | len4 | len5000 |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 21,153 | 2026-05-29 00:02:52.512438 | 2026-09-12 13:19:43.435099 |
| `last_seen_at` | datetime64[us, UTC] | 0.0% | 21,153 | 2026-05-30 03:29:49.192489 | 2026-09-12 13:44:59.318649 |

### `thumbnails` — 23,599 rows

Append-on-change history of distinct thumbnails per video, keyed by perceptual hash. `phash` is bytea, exported as `\x…` hex.

A new row means the phash changed, which can be a genuine redesign, a YouTube re-encode, or phash instability on low-detail images — Hamming distance between successive hashes separates them. `custom_slot` is 98% NULL (only set for A/B slots).

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | int64 | 0.0% | 23,599 | 1 | 3243554 |
| `video_id` | string | 0.0% | 19,379 | len11 | len11 |
| `phash` | string | 0.0% | 21,574 | len18 | len18 |
| `width` | int64 | 0.0% | 10 | 120 | 1280 |
| `height` | int64 | 0.0% | 5 | 90 | 720 |
| `bytes` | int64 | 0.0% | 19,571 | 1214 | 535060 |
| `storage_path` | string | 0.0% | 23,599 | len45 | len45 |
| `custom_slot` | float64 | **98.0%** | 3 | 1.0 | 3.0 |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 23,599 | 2026-05-25 20:09:58.133586 | 2026-09-12 13:39:33.376567 |
| `last_seen_at` | datetime64[us, UTC] | 0.0% | 23,594 | 2026-05-27 09:26:22.074000 | 2026-09-12 13:44:59.526000 |
| `observation_n` | int64 | 0.0% | 713 | 1 | 3509 |

### `video_variants` — 8,534 rows

The A/B experiment log: which (title, thumbnail) bundle YouTube served to our anonymous client at each poll.

The genuine natural experiment in this database. Bundles are dealt at random to anonymous clients, which makes per-bundle comparisons quasi-experimental rather than merely observational. `custom_slot` is 93% NULL. Note the house rule on interpretation: a bundle wins because the **audience** clicked and watched it — YouTube only adjusts distribution afterwards.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | int64 | 0.0% | 8,534 | 1 | 195742 |
| `video_id` | string | 0.0% | 7,823 | len11 | len11 |
| `title_id` | int64 | 0.0% | 8,273 | 19 | 430718030 |
| `thumbnail_id` | int64 | 0.0% | 8,206 | 1 | 3243124 |
| `custom_slot` | float64 | **93.4%** | 3 | 1.0 | 3.0 |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 8,534 | 2026-05-25 20:59:02.221435 | 2026-09-12 13:29:13.602404 |
| `last_seen_at` | datetime64[us, UTC] | 0.0% | 8,533 | 2026-05-27 09:26:22.075000 | 2026-09-12 13:39:47.071000 |
| `observation_n` | int64 | 0.0% | 314 | 1 | 1515 |

### `transcripts` — 22,407 rows

One row per video; `segments` is the timed caption JSON. 144 MB, the second-largest table.

**43.3% of rows are `no_transcript` sentinels** with NULL `lang`/`is_generated`/`is_translated` — written so the scheduler stops retrying. Usable corpus ≈ 12,700 videos. `lang` has exactly one distinct non-null value. Captions are mostly auto-generated, so speaking-rate and vocabulary measures inherit ASR error.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 22,407 | — | — |
| `lang` | str | **43.3%** | 1 | — | — |
| `is_generated` | boolean | **43.3%** | 2 | False | True |
| `segments` | str | 0.0% | 12,707 | — | — |
| `fetched_at` | datetime64[us, UTC] | 0.0% | 22,407 | 2026-05-25 20:47:39.764429 | 2026-09-12 13:09:11.705622 |
| `is_translated` | boolean | **43.3%** | 2 | False | True |
| `no_transcript` | boolean | 0.0% | 2 | False | True |

### `analysis_video` — 12,711 rows

Derived per-video cache (12,711 rows) from the worker's `analyze-video` job: the transcript-driven report data the dashboard reads.

A cache, not a source. Regenerated when a transcript is newer than the analysis, so `generated_at` tracks transcript freshness rather than video freshness. Covers 57% of the corpus — the videos that have a usable transcript.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 12,711 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 12,710 | 2026-05-25 21:45:52.544321 | 2026-09-12 13:09:34.190677 |
| `data` | str | 0.0% | 12,711 | — | — |

### `video_heatmap` — 1,988 rows

YouTube's 'most replayed' curve per video; `markers` is the normalised replay-intensity series.

**Severely non-random sample: 1,988 of 22,410 videos (8.9%)** — only hot-tier or >100k-view videos are captured, and only refreshed once per 24 h. Any statement about 'retention in this corpus' is a statement about popular videos. Starts 2026-06-22.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 1,988 | — | — |
| `captured_at` | datetime64[us, UTC] | 0.0% | 1,988 | 2026-06-22 12:18:57.306745 | 2026-09-12 13:44:58.433455 |
| `duration_ms` | int64 | 0.0% | 1,144 | 6000 | 16007000 |
| `markers` | str | 0.0% | 1,988 | — | — |

### `video_ad_segments` — 785 rows

Sponsor/ad positions per video, merged from the SponsorBlock API (exact ranges) and our own transcript scan (fuzzy point markers).

785 rows only, starting 2026-06-22. An empty `segments` array is a 'checked, none found' sentinel, not missing data. SponsorBlock coverage is crowd-sourced and sparse for German mid-size channels; transcript markers have false positives. Not a reliable basis for any claim about a specific creator's disclosure practice.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 785 | — | — |
| `captured_at` | datetime64[us, UTC] | 0.0% | 784 | 2026-06-22 16:06:35.152003 | 2026-09-12 13:09:35.373076 |
| `duration_ms` | int64 | 0.0% | 610 | 11000 | 11045000 |
| `segments` | str | 0.0% | 419 | — | — |

### `video_storyboard` — 1,354 rows

Scrubber-preview sprite-sheet geometry per video (1,354 rows).

`sheet_count = 0` is a 'checked, none available' sentinel; `rel_dir`/`ext` are 13% NULL, which is exactly those sentinels. `total_frames × interval_ms` is an independent estimate of video length and can cross-check the 32.5%-NULL `duration_s`. Hot/popular videos only, so the same sampling bias as `video_heatmap`.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 1,354 | — | — |
| `captured_at` | datetime64[us, UTC] | 0.0% | 1,354 | 2026-06-22 14:44:49.752434 | 2026-09-12 13:22:47.509191 |
| `level` | int64 | 0.0% | 3 | 0 | 3 |
| `frame_width` | int64 | 0.0% | 8 | 0 | 359 |
| `frame_height` | int64 | 0.0% | 3 | 0 | 180 |
| `cols` | int64 | 0.0% | 3 | 0 | 5 |
| `rows` | int64 | 0.0% | 3 | 0 | 5 |
| `interval_ms` | int64 | 0.0% | 5 | 0 | 10000 |
| `total_frames` | int64 | 0.0% | 182 | 0 | 1250 |
| `sheet_count` | int64 | 0.0% | 45 | 0 | 139 |
| `rel_dir` | str | **13.1%** | 1,177 | — | — |
| `ext` | str | **13.1%** | 1 | — | — |

### `video_music` — 253 rows

YouTube's credited 'Music in this video' tracks (253 rows).

Only written when at least one song is credited, and only on videos poll-stats happened to touch — so absence is not evidence of no music. Too small for inference beyond description.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 253 | — | — |
| `captured_at` | datetime64[us, UTC] | 0.0% | 253 | 2026-06-25 21:04:57.956592 | 2026-09-12 13:39:58.721593 |
| `tracks` | str | 0.0% | 151 | — | — |

### `channel_posts` — 437 rows

A channel's community/Posts tab (437 rows across 47 channels).

`published_text` is a *relative* string ('vor 3 Tagen') with no absolute timestamp, so post timing is not recoverable; `sort_index` gives feed order at capture time instead. `votes_text` is 6.6% NULL. Starts 2026-06-22.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | string | 0.0% | 437 | len26 | len36 |
| `channel_id` | string | 0.0% | 38 | len24 | len24 |
| `sort_index` | int64 | 0.0% | 12 | 0 | 11 |
| `published_text` | string | 0.0% | 38 | len10 | len26 |
| `votes_text` | string | **6.6%** | 86 | len1 | len3 |
| `data` | str | 0.0% | 437 | — | — |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 437 | 2026-06-22 15:16:01.019039 | 2026-09-12 12:16:53.719267 |
| `captured_at` | datetime64[us, UTC] | 0.0% | 437 | 2026-06-22 15:16:06.921442 | 2026-09-12 13:08:38.760000 |

### `analysis_channel` — 47 rows

Derived per-channel cache, one row per channel.

All 47 rows regenerated on 2026-09-12 (during this snapshot's export window) — so it reflects current data, but it is a cache and this audit re-derives rather than trusts it.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `channel_id` | str | 0.0% | 47 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 47 | 2026-09-12 13:35:39.651000 | 2026-09-12 13:45:26.561000 |
| `data` | str | 0.0% | 47 | — | — |

### `comments` — 802,502 rows

802,502 fetched comments and replies across the corpus. The largest table.

**`published_time_text` is a relative string** ('vor 3 Tagen'), so **exact comment timestamps do not exist in this database**. `first_seen_at` is when our fetch saw the comment — a burst in `first_seen_at` is a burst in *our polling*, not in posting, and hour-of-day patterns in it are our schedule, not the audience's. This kills the classic 'posting-hour fingerprint' bot test; say so rather than dressing it up. `parent_id` is 54.5% NULL (top-level comments) and `rank_snapshot` 45.5% NULL (exactly the replies). Fetch coverage is very uneven across channels: `ct3003` has 108,862 comments over 472 videos while `SmartDome` has 512 over 203.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | string | 0.0% | 802,502 | len20 | len49 |
| `video_id` | string | 0.0% | 16,665 | len11 | len11 |
| `author_name` | string | 0.0% | 201,413 | len3 | len31 |
| `author_channel_id` | string | 0.0% | 201,185 | len24 | len24 |
| `author_is_creator` | boolean | 0.0% | 2 | False | True |
| `author_is_verified` | boolean | 0.0% | 2 | False | True |
| `text` | string | 0.0% | 773,048 | len1 | len9527 |
| `like_count` | int64 | 0.0% | 527 | 0 | 4834 |
| `reply_count` | int64 | 0.0% | 76 | 0 | 162 |
| `is_hearted` | boolean | 0.0% | 2 | False | True |
| `published_time_text` | string | 0.0% | 246 | len9 | len27 |
| `rank_snapshot` | float64 | **45.5%** | 500 | 1.0 | 500.0 |
| `first_seen_at` | datetime64[us, UTC] | 0.0% | 802,499 | 2026-05-25 21:14:37.797142 | 2026-09-12 13:37:51.148604 |
| `last_seen_at` | datetime64[us, UTC] | 0.0% | 801,059 | 2026-05-25 21:15:21.874291 | 2026-09-12 13:39:59.020000 |
| `observation_n` | int64 | 0.0% | 53 | 1 | 53 |
| `parent_id` | string | **54.5%** | 192,666 | len20 | len26 |
| `reply_level` | int64 | 0.0% | 2 | 0 | 1 |

### `analysis_llm_video` — 890 rows

Per-video Claude analysis (890 rows).

**A frozen one-off**: every row was generated 2026-06-07 → 06-09 by the manual `backfill-llm` runner and nothing since. Covers 4.0% of the corpus, and that 4% is whatever the backfill happened to select — not a random sample. Usable as a topic hint, not as a corpus measurement.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 890 | — | — |
| `model` | str | 0.0% | 2 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 890 | 2026-06-07 12:07:13.067670 | 2026-06-09 21:48:44.941812 |
| `data` | str | 0.0% | 890 | — | — |

### `analysis_llm_sponsor` — 201 rows

Per-brand sponsor deep-dive (201 brands).

All 201 rows generated within 19 minutes on 2026-06-10 — another frozen one-off. `videos_analyzed` / `comments_analyzed` record what each row was built from.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `brand_key` | str | 0.0% | 201 | — | — |
| `brand` | str | 0.0% | 201 | — | — |
| `model` | str | 0.0% | 1 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 201 | 2026-06-10 20:42:40.238596 | 2026-06-10 21:01:36.378568 |
| `videos_analyzed` | int64 | 0.0% | 16 | 1 | 30 |
| `comments_analyzed` | int64 | 0.0% | 52 | 0 | 150 |
| `data` | str | 0.0% | 201 | — | — |

### `analysis_comments_video` — 2,004 rows

Derived per-video comment analysis (2,004 rows).

Covers 8.9% of the corpus. `generated_at` spans 2026-05-25 → 2026-09-12, so unlike the LLM tables this one is still being refreshed, but coverage is partial.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 2,004 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 2,002 | 2026-05-25 22:45:36.364398 | 2026-09-12 10:09:35.519000 |
| `data` | str | 0.0% | 2,004 | — | — |

### `analysis_comments_channel` — 47 rows

Derived per-channel comment analysis, one row per channel.

All 47 regenerated 2026-09-12. A cache.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `channel_id` | str | 0.0% | 47 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 47 | 2026-09-12 13:36:18.954000 | 2026-09-12 13:45:24.146000 |
| `data` | str | 0.0% | 47 | — | — |

### `analysis_network` — 147 rows

Singleton cache of site-wide graph computations, keyed by `scope` (147 rows). 15 MB of jsonb.

Includes the channel↔channel shared-audience graph the dashboard renders, plus per-channel keyword/thumbnail/brand/term scopes. All rows generated 2026-09-12 12:01–12:43. A cache — this audit rebuilds the commenter-overlap graph from `comments` and compares.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `scope` | str | 0.0% | 147 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 147 | 2026-09-12 12:01:58.937000 | 2026-09-12 12:43:31.077000 |
| `data` | str | 0.0% | 147 | — | — |

### `thumbnail_features` — 19,379 rows

Pixel-level thumbnail analysis (19,379 rows): colour, brightness, contrast, colourfulness, busyness via sharp; face count via a small ONNX detector; text coverage via OCR.

Covers 86% of videos. `source_phash` lets the worker skip re-analysis, so the row describes whichever thumbnail was current at `generated_at` — not a history. Face count and OCR coverage carry model error that is not quantified anywhere in the pipeline.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | str | 0.0% | 19,379 | — | — |
| `source_phash` | str | 0.0% | 18,025 | — | — |
| `generated_at` | datetime64[us, UTC] | 0.0% | 19,379 | 2026-06-01 23:54:56.736176 | 2026-09-12 13:40:51.730018 |
| `data` | str | 0.0% | 19,235 | — | — |

### `comments_meta` — 22,410 rows

Per-video comment-fetch bookkeeping (22,410 rows — every video).

`total_fetched` is the honest measure of **our** comment coverage and should be cited whenever a comment count is presented. `comments_disabled` marks videos where fetching is impossible.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `video_id` | string | 0.0% | 22,410 | len11 | len11 |
| `total_fetched` | int64 | 0.0% | 590 | 0 | 1316 |
| `last_fetched_at` | datetime64[us, UTC] | 0.0% | 22,409 | 2026-05-25 21:16:08.950436 | 2026-09-12 13:39:59.022000 |
| `comments_disabled` | boolean | 0.0% | 2 | False | True |

### `sponsor_quiz_config` — 0 rows

Kiosk sponsor-quiz on/off choices.

**0 rows.** Per the schema comment, a sponsor with no row counts as enabled — so an empty table means nobody has ever saved a selection and the quiz runs with the full whitelist from `apps/api/src/sponsors-config.ts`. Functionally informative, analytically empty.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `sponsor_key` | object | — | 0 | — | — |
| `enabled` | boolean | — | 0 | — | — |
| `updated_at` | datetime64[ms, UTC] | — | 0 | — | — |

### `api_calls` — 0 rows

Intended collector telemetry: endpoint, units, ok, timestamp.

**0 rows, and no code writes it** — the table is declared in `packages/db/src/schema.ts` but a grep over `apps/` and `packages/` finds no insert. This is a real gap: the audit brief expected this table to separate our outages from YouTube's behaviour, and it cannot. Substituted throughout by timestamp-derived proxies (hourly sample throughput, per-channel daily coverage, the `likes` NULL rate as a `/next`-failure signal), all labelled as proxies.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | object | — | 0 | — | — |
| `observed_at` | datetime64[ms, UTC] | — | 0 | — | — |
| `endpoint` | object | — | 0 | — | — |
| `units` | object | — | 0 | — | — |
| `ok` | boolean | — | 0 | — | — |

### `kiosk_players` — 6 rows

Convention-kiosk players, identified by a badge code (6 rows).

Real human interaction data, but n=6. No PII beyond a self-chosen display name.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `code` | str | 0.0% | 6 | — | — |
| `name` | str | 0.0% | 5 | — | — |
| `created_at` | datetime64[us, UTC] | 0.0% | 6 | 2026-06-25 18:35:21.764509 | 2026-08-29 10:04:39.246911 |

### `kiosk_scores` — 42 rows

One row per kiosk play-through (42 rows).

n=42 across several games — descriptive only. `max` is 79% NULL, which is correct for open-ended games (e.g. a higher/lower streak has no ceiling).

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `id` | int64 | 0.0% | 42 | 1 | 42 |
| `player_code` | str | 0.0% | 5 | — | — |
| `game` | str | 0.0% | 6 | — | — |
| `score` | int64 | 0.0% | 31 | 0 | 30198 |
| `max` | float64 | **78.6%** | 3 | 4.0 | 8.0 |
| `label` | str | 0.0% | 34 | — | — |
| `played_at` | datetime64[us, UTC] | 0.0% | 42 | 2026-06-25 18:52:08.124042 | 2026-08-31 12:50:48.109634 |

### `kiosk_seen` — 343 rows

Which items a player has already been shown per game (343 rows).

Anti-repeat bookkeeping. Useful as a record of how much content each player got through in a session.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `player_code` | str | 0.0% | 5 | — | — |
| `game` | str | 0.0% | 8 | — | — |
| `item_id` | str | 0.0% | 299 | — | — |
| `seen_at` | datetime64[us, UTC] | 0.0% | 327 | 2026-06-25 19:21:25.763200 | 2026-08-31 12:50:47.438928 |

### `kiosk_balances` — 3 rows

Persistent per-player depot balance for the Video-Börse game (3 rows).

n=3.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `player_code` | str | 0.0% | 3 | — | — |
| `game` | str | 0.0% | 1 | — | — |
| `balance` | int64 | 0.0% | 3 | 45 | 1818 |
| `updated_at` | datetime64[us, UTC] | 0.0% | 3 | 2026-08-29 09:58:50.831202 | 2026-08-31 12:40:15.794334 |

### `channel_stats_purged_20260619` — 193 rows

**Not in `schema.ts`.** 193 rows, `observed_at` 2026-05-25 → 05-27, all columns nullable — the shape of a `CREATE TABLE AS SELECT` backup.

An undocumented artefact of a manual data operation on or around 2026-06-19 (the name encodes the date, and ten channels were onboarded that day). `total_views` is 100% NULL here too, and `video_count` 2.1% NULL. Its provenance is an open question the audit investigates rather than assumes; it is excluded from all analysis of `channel_stats` so that the same observations are not counted twice.

| column | dtype | null rate | distinct | min | max |
|---|---|---:|---:|---|---|
| `channel_id` | str | 0.0% | 5 | — | — |
| `observed_at` | datetime64[us, UTC] | 0.0% | 193 | 2026-05-25 20:06:09.300000 | 2026-05-27 11:32:08.325000 |
| `subscribers` | int64 | 0.0% | 12 | 119 | 195000 |
| `total_views` | float64 | **100.0%** | 0 | — | — |
| `video_count` | float64 | 2.1% | 5 | 132.0 | 703.0 |

## Columns that are entirely empty

Worth its own list, because each one closes off an analysis the audit brief asked for:

| table.column | consequence |
|---|---|
| `video_stats.comments` | no YouTube comment counter; comment counts are our fetch coverage |
| `channel_stats.total_views` | no subscriber-vs-total-views divergence |
| `channels.country` | no language or geography grouping |
| `channels.created_at` | no channel-age grouping |
| `api_calls.*` | no collector telemetry; outage detection is by timestamp proxy |
| `sponsor_quiz_config.*` | no saved quiz selection (functionally: all sponsors enabled) |

