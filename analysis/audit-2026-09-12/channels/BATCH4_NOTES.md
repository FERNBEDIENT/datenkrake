# Batch 4 notes — cross-channel observations

Covers: `WeLoveTechDE smarthomefox9323 steckerchecker Smarthomeyourself alkly Techpool
SmartDome KleinesZuhause smattex-smarthome SmartHomeNerd jonas-TechThings`. Written for the
synthesis pass; per-channel detail lives in each `channels/<slug>/README.md`. Produced by
`scripts/ch_batch4.py`, which calls `ch_common.channel_pack()` (not edited) plus its own
additions: a title length/caps/emoji/marker profile vs. the 47-channel corpus, one extra
figure per Shorts-heavy/low-comment channel (`ch_<slug>_x_commentcoverage.png`), and the
narrative in each report.

## 1. Data-integrity warning for every other agent: `dk.py`'s parquet cache is not safe under concurrent processes — verify any striking single-video number before writing it down

`dk.load()` caches each table as a parquet file and guards the build with `threading.Lock()`
(`dk.py` line ~99). That lock only synchronises threads inside one Python process. With four
batch agents running as **separate OS processes** against the same `data-snapshot/parquet/`
directory, nothing stops two processes from calling `_build_parquet()` on the same table
concurrently, or a process from reading a still-being-written parquet file.

We hit this directly: an early exploration pass (`load_corpus()` run once, before the parquet
cache had fully stabilised) returned `video_stats` rows for two `WeLoveTechDE` videos showing
8 and 12 views with 1,862 and 2,455 likes respectively — a like-rate over 100%, arithmetically
impossible. A direct re-check of `video_stats` for those exact `video_id`s showed their real
latest samples are ~62,000 and ~66,600 views with completely ordinary ~3% like rates; the
low-view rows were a torn/partial read, not real data. The same run also returned visibly
wrong (and internally inconsistent across two immediately-consecutive processes) outlier
tables for `smarthomefox9323`, `alkly`, `Techpool`, `SmartDome`, and `SmartHomeNerd` — video
IDs and view counts that did not match a fresh reload minutes later. By the time we reran
`ch_batch4.py` end-to-end (several minutes later, and confirmed by two independent
back-to-back fresh `channel_pack()` calls giving byte-identical results), the parquet cache
had stabilised and every number reproduced exactly. **All numbers in this batch's shipped
`README.md` files are from that stable, reproduced state** — we went back through every
outlier-table citation in our own prose and rewrote the ones that referenced the
early/corrupted read (the WeLoveTechDE "impossible ratio" story in particular was retracted
outright; it was a read artefact of our own tooling, not a YouTube counter-lag phenomenon).

**Recommendation for the synthesis pass and any other agent still running**: if you see a
video-level number that looks physically impossible (a ratio over 100%, a view count that
contradicts the same video's figure elsewhere, a wildly implausible spike), re-run the exact
`dk.load(...)` / `channel_pack(...)` call fresh before writing a finding about it — do not
assume the snapshot itself is wrong. The CSV snapshot is static; the parquet **cache** built
from it, under concurrent multi-process access, was not reliably so during this audit's
run. Once `data-snapshot/parquet/*.parquet` files exist on disk, `dk.load()` never rebuilds
them, so a corrupted file, if one was ever fully written and closed in a bad state, would
persist silently rather than self-heal — worth a spot check (row counts, a known-good
video's totals) before the synthesis pass treats any global aggregate as final.

## 2. Comment coverage is a corpus-wide, very recent fetch sprint — read every low comment-count finding against this

`comments_meta.last_fetched_at`, corpus-wide (all 22,410 rows, not just this batch's
channels): 98.5% of rows (22,071 of 22,410) carry a `last_fetched_at` in **2026-09-07 through
2026-09-12** — the last five days of a 110-day observation window. Before that there is only
scattered activity (a handful of rows per day back to 2026-05-25). This is a corpus-wide
collector characteristic, not specific to any one channel, and it means `comments_meta.
total_fetched` and any comment-rate built from it should be read as *a snapshot from a
recent, apparently still-incomplete backfill sweep*, not as stable, continuously-collected
coverage. Batch 1's notes flag the same mechanism at individual-channel resolution (comparing
`marctestet`'s full-window fetch spread against `tech_sweety`'s late-only spread); this is
the same phenomenon, confirmed at full-corpus scale.

Within this batch, we were asked to check specifically whether low comment counts on
`SmartDome` (512 rows, 14,200 subscribers), `steckerchecker` (2,496 rows, 50,500
subscribers), `smarthomefox9323`, `smattex-smarthome`, and `alkly` reflect the audience or
our own coverage. Answer: **mostly coverage, with a real Shorts effect layered on top** (see
§3). Zero-comment-fetched share by channel: SmartDome 49.8% of videos, Techpool 33.0%,
smattex-smarthome 31.5%, smarthomefox9323 39.4%, alkly 21.9%, steckerchecker 14.5%,
WeLoveTechDE 6.6%, Smarthomeyourself 8.2%, SmartHomeNerd 7.8%, jonas-TechThings 12.1%,
KleinesZuhause 0% (the only channel in this batch with complete coverage — plausibly because
its small size, 83 videos, let the fetcher finish a full pass where it could not on larger
channels). Recommend the synthesis pass state the 98.5%-in-five-days number once at the
corpus level; every batch likely has channels affected by it.

## 3. Shorts vs. long-form is a real, reproducible within-channel engagement split, on top of the coverage effect above

Checked directly (not just inferred) for `smarthomefox9323`, `smattex-smarthome`, `alkly`,
`SmartDome`, and `steckerchecker` — splitting each channel's own videos by `is_short`:

| channel | long-form median like / cmt-rate | Shorts median like / cmt-rate | Shorts zero-comment-fetched share | long-form zero-comment-fetched share |
|---|---|---|---|---|
| smarthomefox9323 | 1.10% / 0.27% | 0.68% / 0.00% | 50.1% | 9.8% |
| smattex-smarthome | 2.00% / 0.33% | 1.18% / 0.06% | 37.5% | 7.9% |
| alkly | 2.47% / 0.39% | 1.17% / 0.10% | 24.9% | 6.0% |
| SmartDome | 1.81% / 0.25% | 0.54% / 0.00% | 81.5% | 23.4% |
| steckerchecker | 0.42% / 0.04% | 2.42% / 0.00%\* | 62.9% | 6.3% |

\*steckerchecker's Shorts (n=27) have a *higher* median like-rate than its long-form — small
N (27 Shorts total), do not read this as contradicting the pattern below.

Every one of these channels' overall (channel-wide) engagement medians sit closer to the
corpus baseline than either its long-form or its Shorts figures alone — because the headline
number is a mix. **A channel's engagement profile should not be read as an audience-quality
signal without first checking its Shorts share**; on every Shorts-heavy channel in this
batch, long-form content alone performs at or above the corpus median, and the Shorts pull
the blended number down (and, independently, have much lower fetched-comment coverage). We
did not have this reference table before running the checks the brief explicitly requested
for these five channels — worth the synthesis pass generalising this split check to the
other three batches' Shorts-heavy channels too if they have not already run it.

## 4. Giveaway/milestone videos are, again, the leading explanation for extreme comment-rate outliers

Consistent with Batch 1's finding 2: `Smarthomeyourself`'s and `Techpool`'s most extreme
comment-rate outliers are entirely `GEWINNSPIEL`/`Verlosung`/subscriber-milestone
("DANKE für 2023", "20.000 mal Danke!") videos — a contest that requires a comment to enter
mechanically inflates the ratio, independent of organic engagement. z-values above 100 occur
on both channels from this mechanism alone (Techpool's "DANKE für 2023 + Technik Gewinnspiel"
reaches z=128 on only 531 views). Recommend the synthesis pass state this once at the corpus
level rather than have it rediscovered per-channel across all four batches — it appears to
be a near-universal explanation wherever it applies.

## 5. Small-N ratio inflation on old archive/podcast content, a second recurring pattern

`Techpool` carries an old numbered "Techpool Podcast" archive (2020-2021 era) with videos at
single-digit-to-teens view counts; five distinct episodes tie exactly at like_rate = 20.0%
(1 like on 5 views each). This is the same phenomenon Batch 1 flagged for `CTechMedia` and
`TheT_Flow`. Between Batches 1 and 4 this now spans at least three channels across two
batches — supports Batch 1's recommendation that the synthesis pass consider a corpus-wide
minimum-views floor (e.g. 100-500) before ranking "most anomalous videos" globally.

## 6. `ch_common.fig_growth`'s small-multiples panel is too narrow for its own labels — cosmetic, but present on every one of this batch's growth figures (and likely all 47)

The `growth` figure (`ch_common.py`, `fig_growth`) lays out up to 12 panels at a fixed
2.6-inch width with a title of `{video_id}  n={n}` at fontsize 7. An 11-character YouTube
video ID plus its sample count does not fit in 2.6 inches next to the neighbouring panel's
right-edge y-axis tick labels, so on every channel in this batch with >=12 eligible videos
(all eleven), panel titles visually collide with the tick labels of the panel to their
right. The trajectory shape (steep rise then plateau vs. a slower ramp) stays legible; the
exact `video_id` per panel does not reliably. We did not edit `ch_common.py` (shared code, four
concurrent agents) — each of this batch's 11 reports notes the limitation in its own §6
instead of silently shipping a misleading label. Worth a follow-up fix to `ch_common.py`
after all four batches finish (either widen the panel, drop the `n=` suffix from the title,
or move it to a per-panel annotation).

## 7. Livestream-heavy small channels: real behaviour, not a discovery artefact, as far as `duration_s` can tell

The brief asked us to check whether `SmartHomeNerd` (45.5% livestreams), `jonas-TechThings`
(97.0% livestreams), and `KleinesZuhause` (39.8% livestreams, 0% Shorts) reflect genuine
channel behaviour or a `discover-channel.ts` classification artefact. The one signal
available from this snapshot — `duration_s` NULL rate — argues for genuine behaviour on all
three: SmartHomeNerd 0% NULL, jonas-TechThings 3.0% NULL (1 video), KleinesZuhause 0% NULL.
If livestream archives were being systematically mis-tagged or missed by discovery, we would
expect either an elevated `duration_s` NULL rate on the affected videos (a different, less
complete parsing path) or an unusually low video count relative to subscriber tenure; neither
channel shows that. This is not a full audit of `discover-channel.ts` itself (out of scope,
we do not have the DB or code path here) — just the strongest signal this snapshot can offer,
and it points toward "real."

## 8. Minimum-N gates: none fired for any of this batch's 11 channels, including the smallest

`jonas-TechThings` (33 videos) and `SmartHomeNerd` (77 videos) were flagged by the task brief
as likely gate candidates. In practice every one of `ch_common`'s eight mandatory figures
rendered for all 11 channels, and every one of the three outlier-metric gates (like_rate,
cmt_rate, reply_rate, each needing n>=20) also cleared for all 11 — `ch_common`'s per-figure
minimum-N thresholds (duration n>=10, cadence n>=20, engagement n>=20, growth n>=1 masked
video, etc.) are low enough that only genuinely tiny channels (the `smarthuette`-class
9-37-video channels the spec calls out, none of which are in this batch) would trip them.
Worth noting for the synthesis pass so it does not assume every batch produced gated
sections — in this batch, low-N caution appears only in prose (jonas-TechThings' report
explicitly flags that PLAN.md's stricter global gates, e.g. n>=40 for a changepoint test,
would exclude most of its videos even though `ch_common`'s looser per-figure gates let every
figure render).

## 9. Housekeeping: manifest.csv duplication from iterative reruns

We ran `ch_batch4.py` multiple times while developing and then correcting this batch's
narrative (see §1) — each run calls `dk.save()` for all ~93 figures again, appending a fresh
row to `analysis/audit-2026-09-12/manifest.csv` every time even though the resulting PNGs are
byte-identical (same `sha256` per rerun once the underlying data stabilised). We did not
hand-edit `manifest.csv` per the brief's rule. The synthesis pass should expect duplicate
manifest rows for `ch_<batch4-slug>_*` figures and should de-duplicate by `(figure, sha256)`
or take the latest row per figure name rather than treating row count as a figure count.

## What we tested that came back null (see also each channel's own §7)

* Whether smarthomefox9323's low engagement numbers are simply "this is a Shorts channel" —
  **not null, confirmed true** (see §3), but we also tested whether its long-form content
  alone still looks weak and it does not (1.10%/0.27%, above corpus median) — so "the channel
  has a weak audience" is the null result here, not "the channel is Shorts-heavy."
* Whether SmartDome's/steckerchecker's low comment counts are an audience signal — **null**,
  it is overwhelmingly fetch-coverage timing (§2).
* Whether the livestream-heavy small channels are a discovery-script artefact — **null**, no
  evidence for it in the one signal (`duration_s` NULL rate) available from this snapshot.
