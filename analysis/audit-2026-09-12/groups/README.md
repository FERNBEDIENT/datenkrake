# Channel groups (PLAN.md §5)

## Corrections (2026-09-12, post-hoc)

The audit lead found a bug in the shared loader (`scripts/dk.py`): Postgres
`COPY ... CSV` trims trailing zeros from fractional-second timestamps, so a
`timestamptz` column held a mix of `...11.833+00` / `...11.83+00` /
`...11.8+00` / bare `...11+00`. pandas inferred a format from the first
value and coerced every bare-second timestamp to **NaT** -- 3,592 rows in
`video_stats`, 859 in `channel_stats`. Because NaT sorts last,
`00_recon.py`'s "sort by `observed_at`, take the last row" picked the wrong
row for the affected channels, corrupting every channel's reported
subscriber count (and 35 channels' `median_views`, 28 channels' `like_rate_
median`). Fixed with `format="ISO8601"` (the loader now raises instead of
coercing); `data-snapshot/channel_features.csv` and `channel_groups.csv`
were regenerated before this rework, and every script in this family was
re-run against the corrected data (`grouplib.RNG_SEED` unchanged, so this is
a like-for-like re-run, not a redesign).

**What actually changed:**
* All 47 subscriber counts shifted upward (undercounted before -- examples:
  FERN.BEDIENT 9 -> 99, TippsTestsNews 308,000 -> 395,000,
  smarthomefox9323 99,700 -> 129,000).
* Two channels changed `grp_size` bucket: `technikinside`
  (`size_10k_30k` -> `size_30k_100k`) and `smarthomefox9323`
  (`size_30k_100k` -> `size_over100k`). New bucket sizes: under3k=8,
  3k-10k=6, 10k-30k=**16** (was 17), 30k-100k=9, over100k=**8** (was 7).
  Both group folders and the `grp_size` dimension page were rebuilt.
* **Nothing else in this family's headline results moved.** In particular:
  - `grp_cluster` membership is **byte-for-byte identical**: `cluster_1` is
    still exactly {FERN.BEDIENT, PowerHausAI, jonas-TechThings,
    niels-maseberg, smarterathome, smarthomefox9323, steckerchecker,
    technikinside}, n=8 vs. 39.
  - The `growth_accel` blow-up (z=-296 for FERN.BEDIENT pre-clipping) was
    checked against the corrected data on the hypothesis that it was a
    symptom of the wrong subscriber count -- **it is not**: with 99
    subscribers instead of 9, `growth_accel` is -0.0705 (was -0.0705) and
    its robust-z is -294.8 (was -296.6), because that feature is computed
    from the channel's own `channel_stats` history (largely already correct
    per-row; only the *"latest row" selection* was broken, not the whole
    series) and its median subscriber level over the window is still tiny
    regardless. The clipping fix in `standardize()` remains necessary and
    correct, and this confirms it as a genuine near-zero-denominator
    instability, not a NaT-bug artifact.
  - Cluster stability: median ARI 0.66 -> **0.68**, mean 0.64 -> **0.64**,
    IQR [0.44, 0.88] -> **[0.38, 0.89]** -- same "moderate, not strong"
    read, if anything marginally wider.
  - k selection: still k=2 (silhouette 0.321 -> 0.320), still barely ahead
    of k=3/4/5 (0.308/0.298/0.271, was 0.308/0.299/0.273).
  - `cluster_1`'s livestream-share signature is **unchanged**: mean 0.572
    vs. corpus 0.161, Cohen's d=1.62, identical to three significant
    figures before and after (`livestream_share` is derived from
    `videos.was_livestream`, untouched by this bug).
  - Topic clustering (`grp_topic`) and the shared-audience network (§3) are
    **unaffected** -- neither reads `channel_stats.subscribers`.
  - grp_size's agreement with `grp_cluster` strengthened slightly (still
    the strongest-agreeing a-priori dimension, still not significant after
    BH-FDR): ARI 0.045 -> **0.064**, permutation p 0.066 -> **0.019**,
    pooled q 0.263 -> **0.181** (still `reject_bh=False`). See §4.
  - Network NMI(`grp_size` vs. Louvain community) ticked up 0.224 ->
    **0.233**, consistent with the two reassigned channels.
  - Cohort-confound Spearman correlations moved by <0.02 in every case
    (e.g. subscribers-vs-days_observed 0.31 -> 0.31); no qualitative
    change to §1.3.

**Also corrected**: the §6 data-quality caveat (the `?? "0"` false-zero-views
bug) originally cited figures that were themselves inflated by this same
NaT bug in the decrement-detection pass; the audit lead's corrected numbers
(**15** positive->0 transitions, largest fake drop 1,282 views, median 2 --
0.04% of decrement events / 0.24% of magnitude, not 1.6%) are now reflected
in §6 below. The four affected channels are unchanged. *(The coordinator's
message had said 49 transitions, a stale pre-fix count; the authoritative
figure is 15, per
`../forensics/zero-views-bug/zero_views_bug_stats.csv`.)*

Owner: channel-groups agent. Scripts: `scripts/40_topic_groups.py`,
`scripts/41_network.py`, `scripts/42_cluster.py`, `scripts/43_agreement.py`,
`scripts/44_group_reports.py`, run in that order (each depends on the
previous one's CSV output in `data/`). All 47 tracked channels are in scope;
n is always 47 unless a figure/table says otherwise.

See also `findings.md` (ranked findings) and `dead_ends.md` (what didn't pan
out). Per-group reference pages live in `<dimension>/<group>/README.md`;
dimension-level comparison pages (with the small-multiples figure) live in
`<dimension>/README.md`.

## 1. The seven groupings

| dimension | kind | groups | source |
|---|---|---|---|
| `grp_size` | a-priori | 5 | `00_recon.py`, subscriber brackets |
| `grp_format` | a-priori | 3 | `00_recon.py`, Shorts share |
| `grp_cadence` | a-priori | 4 | `00_recon.py`, uploads/week |
| `grp_livestream` | a-priori | 3 | `00_recon.py`, livestream share |
| `grp_sponsor` | a-priori | 4 | `00_recon.py`, SponsorBlock/transcript sponsor share |
| `grp_cohort` | a-priori (confound) | 8 | `00_recon.py`, onboarding wave |
| `grp_topic` | derived | 8 | `40_topic_groups.py`, transcript TF-IDF |
| `grp_cluster` | data-driven | 2 | `42_cluster.py`, standardised feature vector |

The language/country dimension from PLAN.md §5.1 is **dropped**:
`channels.country` is 100% NULL and manual inspection confirms all 47
channels are German-language smart-home/tech -- there is nothing to cut.

### 1.1 The six a-priori dimensions (cut points and why)

All cut from `data-snapshot/channel_features.csv` / `00_recon.py`; member
lists and counts are in each dimension's own `README.md`.

* **grp_size** -- latest `channel_stats.subscribers`, cut at
  `[3k, 10k, 30k, 100k]`. These are round-number breakpoints spaced roughly
  log-uniformly across the corpus (min 9, max ~410k subscribers); they are
  not statistically fitted, and are defensible only as "round, monotone,
  materially different tiers," which is what a size bracket needs to be.
  Sizes (post-correction, see top of file): under3k=8, 3k-10k=6,
  10k-30k=16, 30k-100k=9, over100k=8.
* **grp_format** -- `is_short` share of a channel's videos.
  `>=50%` = shorts_heavy, `15-49%` = mixed, `<15%` = longform. 15% is a
  materiality floor (roughly 1-in-7 videos); 50% is a majority threshold.
  Sizes: longform=21, mixed=17, shorts_heavy=9.
* **grp_cadence** -- in-window uploads/week, cut at `[0.5, 2, 6]`
  (dormant / weekly / frequent / firehose), i.e. "less than fortnightly,"
  "about weekly," "several/week," "near-daily+." Sizes: dormant=11,
  weekly=20, frequent=10, firehose=6.
* **grp_livestream** -- `was_livestream` share, cut at `[5%, 25%]`
  (rare / some / heavy). Sizes: rare=16, some=16, heavy=15.
* **grp_sponsor** -- share of *ad-checked* videos with a SponsorBlock- or
  transcript-derived sponsor segment, cut at `[15%, 50%]`
  (light / some / heavy); `sponsor_unknown` (n=5) is a channel with zero
  ad-checked videos, not zero sponsors -- it is a coverage gap, kept
  separate rather than folded into "light." Sizes: light=14, some=16,
  heavy=12, unknown=5.
* **grp_cohort** -- onboarding wave (`inserted_at` date), **not a
  behaviour group** -- see §1.3. Sizes: 05-25=14, 05-27=9, 06-02=10,
  06-19=10, and four single-channel waves (06-01, 06-04, 06-05, 06-28).

### 1.2 The topic dimension (derived, `grp_topic`)

Recon could not do this cheaply, so it is built here from
`transcripts.segments` (script `40_topic_groups.py`):

1. Per-video transcript text extracted for every video with
   `no_transcript = false` (12,711/22,410 videos, **56.7%** of the corpus,
   but present for all 47 channels -- min 9 transcribed videos/channel).
2. Per-channel TF-IDF centroid (hand-built German stopword list; sklearn
   ships no German list) over the concatenated transcript text, `min_df=2`,
   `max_df=0.85`, up to 4000 terms.
3. **Method note:** average-linkage on cosine distance chains almost every
   run (peeling off one low-transcript-volume channel at a time: 46/1,
   44/2/1, 42/2/2/1, ...) rather than forming groups. Ward linkage on the
   L2-normalised TF-IDF rows resists that chaining and gives balanced
   clusters; silhouette is still scored against the cosine distance matrix
   (`g4_topic_silhouette.png`). k=8 by argmax silhouette (0.10, the highest
   in the tested 2-9 range, but the whole curve sits at 0.07-0.10 -- weak
   in absolute terms, see `findings.md`).
4. Clusters are legible on inspection (`data/topic_terms.csv`,
   `g4_topic_dendrogram.png`): robot-vacuum reviews, Matter/HomeKit/Hue
   ecosystem, a "lifestyle/vlog" cluster, KNX/electrician installation,
   Home-Assistant power users (entities/MQTT/templates), ESP/Raspberry DIY,
   broker/Docker homelab, and Nextcloud/Linux homelab.
5. **Cross-check against `analysis_llm_video`**: that table's per-video
   `topics` field covers only **890/22,410 videos (4.0%)**, a backfill
   frozen 2026-06-07..09, reaching 34/47 channels (mean 26, median 9 videos
   per covered channel, max 295). Comparing the TF-IDF top-15 terms per
   channel against the LLM's topic keywords (loose word-level Jaccard) gives
   a **median overlap of 0.013** -- essentially no lexical overlap. This is
   read as a *granularity mismatch*, not a contradiction: the LLM topics are
   short human-readable phrases ("Smart-Home-Systeme", "KNX vs. Home
   Assistant") while TF-IDF terms are single tokens ("matter", "mqtt",
   "entität"); a proper check would need phrase-level embedding similarity,
   which is out of scope here (no `sentence-transformers`, per PLAN.md §5
   deviations). Encoding note: transcript text for several channels contains
   literal U+FFFD replacement characters in place of German umlauts (e.g.
   "k�nnen" for "können") already in the raw CSV snapshot -- upstream
   transcript-ingestion mojibake, not an artifact of this pipeline. It
   surfaces cosmetically in a couple of topic-cluster labels
   ("entit�ten") and slightly dilutes the TF-IDF vocabulary; it is a
   transcripts-family data-quality issue, noted here because it touches this
   script, not re-derived.

### 1.3 The cohort confound, made explicit

`grp_cohort` is the onboarding wave, not a behaviour group, and it is
correlated with everything downstream because archive backfill happens once
at onboarding. Tested directly (`data/cohort_confound.csv`,
`g4_cohort_confound.png`): five metrics x Kruskal-Wallis across the 8 waves,
plus Spearman against the continuous `days_observed` (time since
onboarding, as of the export timestamp).

`archive_span_days` and total `videos` are **not** the confound -- they
reflect a channel's whole pre-existing YouTube history, backfilled once at
onboarding regardless of wave. The real, if modest, confound is in
window-native accumulation: `stats_samples`, `subscribers`, and
`median_views` correlate with `days_observed` at Spearman rho 0.28-0.31;
`uploads_in_window` at 0.10; `samples_per_video` at ~0 (noise). **None of
the five Kruskal-Wallis tests survive BH-FDR at q=0.05** (pooled with the
agreement-family tests below, 12 tests total, see `data/bh_fdr_pooled.csv`)
-- the per-wave effect is real in direction but small enough, and most waves
underpowered enough (four are n=1), that it does not dominate this snapshot.
Read: the subscriber/median_views correlation with onboarding wave most
likely reflects *which* channels were prioritised into early waves (the
14-channel 05-25 wave is the original seed list, skewed toward
already-larger channels) rather than a mechanical "more days tracked = more
subscribers" artifact -- **[observational+controls]**.

## 2. Data-driven clustering (`grp_cluster`, PLAN.md §5.2)

**Method**: agglomerative Ward clustering on a standardised ~16-feature
vector (upload rhythm, duration moments, engagement ratios, title style,
growth shape, comment-audience network overlap from §3) -- chosen over
k-means because n=47 is small relative to ~16 dimensions, Ward has no random
initialisation to reseed, and its dendrogram is itself a required figure
form. Full feature list and per-channel values: `data/cluster_feature_vector.csv`.

**Robustness note**: one feature (`growth_accel`, the change in relative
subscriber-growth slope between the first and second half of a channel's
observed window) produced an uncapped z-score of -296 for `FERN.BEDIENT`
(9 subscribers at the time -- the smallest channel in the corpus, where a
relative-rate metric is numerically unstable near a near-zero base).
Uncapped, this single cell dominated every Euclidean distance (PC1
explained variance 0.98). Every standardised feature is now clipped to +-5
robust-z before clustering (`42_cluster.py::standardize`); after clipping
PC1/PC2 explain 21%/18%, a much more even spread. **Re-checked after the
subscriber-count correction** (FERN.BEDIENT is actually 99 subscribers, not
9): the blow-up persists almost unchanged (`growth_accel` -0.0705, z=-294.8)
because it is driven by the channel's own low `channel_stats` history level
over the window, not by the single wrong "latest" row the NaT bug picked --
confirming this is a genuine small-denominator instability rather than a
symptom of the timestamp bug, and that the clipping fix is the right one to
keep.

**k selection**: silhouette over k=2..10 (`data/cluster_k_selection.csv`,
`g4_cluster_k_selection.png`). argmax is k=2 (0.320), but the curve is
shallow: k=3 (0.308), k=4 (0.298), k=5 (0.271) are all close behind -- cluster
count itself is not strongly determined by this feature vector.

**Stability**: 200 subsample-without-replacement bootstraps at 80% of n=47,
fixed seed 20260912, ARI of each bootstrap clustering vs. the full-data
clustering restricted to the resampled channels
(`data/cluster_stability_ari.csv`, `g4_cluster_stability.png`). **Median
ARI = 0.68, mean = 0.64, IQR [0.38, 0.89]** -- moderate, multi-modal, not a
clean high-stability partition, and not garbage either (essentially
unchanged from the pre-correction run: median 0.66, IQR [0.44, 0.88]). Read
as: the k=2 split (39 vs. 8 channels) captures something real about 8
specific channels but would not reproduce exactly on a different 80% draw
roughly a third of the time.

**Result**: `cluster_1` (n=8: FERN.BEDIENT, PowerHausAI, jonas-TechThings,
niels-maseberg, smarterathome, smarthomefox9323, steckerchecker,
technikinside) vs. `cluster_2` (n=39, everyone else). The clustermap
(`g4_cluster_dendrogram_clustermap.png`) and per-group stats
(`grp_cluster/cluster_1/README.md`) show the real driver is
**livestream_share** (cluster_1 mean 0.57 vs. corpus 0.16, Cohen's d=1.62),
not channel size or upload cadence -- see §4.

Other required forms: PCA biplot (`g4_cluster_pca_biplot.png`), parallel
coordinates (`g4_cluster_parallel_coords.png`), Andrews curves
(`g4_cluster_andrews.png`), RadViz (`g4_cluster_radviz.png` -- points cluster
tightly near the centre, consistent with the weak silhouette; included per
the figure budget but not independently informative, see `dead_ends.md`).

## 3. Shared-audience network (PLAN.md §5.3)

**Measure**: two channels are linked if the same `comments.author_
channel_id` commented on both. 802,502 comments, 201,185 distinct
commenters, 1,013/1,081 possible channel pairs have >=1 shared commenter.
Both Jaccard (`shared/(|A|+|B|-shared)`) and cosine (`shared/sqrt(|A|*|B|)`)
are computed (`data/network_edges.csv`); they agree closely in rank
(Spearman rho = 0.932), so Jaccard is used throughout as the primary,
size-normalised measure.

**Validated against the cached `analysis_network` (scope='channels')
table**: same Jaccard formula, confirmed by reading
`apps/worker/src/jobs/analyze-network.ts`. All 1,013 cached edges match ours
one-to-one; median |diff| = 0.00000, max |diff| = 0.00005
(`g4_network_cached_compare.png`, `data/network_cached_compare.csv`). The
cache was generated 2026-09-12 12:23:52 UTC, ~80 minutes before this
snapshot's last comment timestamp -- the tiny residual differences are
comments captured in that gap, not a methodology difference.

**Community detection**: networkx Louvain on the Jaccard-weighted graph,
seed 20260912. **3 communities, modularity = 0.1117** -- weak by the usual
rule-of-thumb (>0.3 is considered meaningful); most channel pairs share very
few commenters relative to their total audiences, visible directly in the
dendrogram (`g4_network_dendrogram.png`), where nearly every merge sits at
distance 0.95-1.0 (i.e., 1-Jaccard for weakly linked pairs). NMI of the
Louvain communities against each a-priori dimension
(`data/network_community_vs_apriori_nmi.csv`): highest for `grp_cohort`
(0.29) and `grp_size` (0.23, was 0.22 pre-correction), lowest for
`grp_format` (0.03) and
`grp_cadence` (0.11) -- **the shared-audience communities track onboarding
wave and channel size/prominence more than content format or topic**,
consistent with a "big tent" audience-overlap effect among the larger,
earlier-onboarded channels rather than topical niches.

**Four views of the same graph**: force-directed (`g4_network_force.png`),
adjacency matrix ordered by community (`g4_network_matrix.png`), a
hand-rolled chord diagram of the top-quartile Jaccard edges
(`g4_network_chord.png`, no chord-diagram library is installed), and the
dendrogram above.

**Creators commenting on each other** (`45_creator_comments.py`,
`g4_creator_comments_chord.png`, `data/creator_comment_edges.csv`,
`data/creator_comment_nodes.csv`): the directed companion to the chord
diagram. A comment counts when `comments.author_channel_id` is one of the 47
tracked channel ids and the video belongs to a *different* tracked channel
(183,039 own-video creator comments dropped). That leaves 2,387 comments over
298 ordered pairs; 34 creators commented elsewhere, 35 channels received
creator comments. Same arc order and community colours as the shared-audience
chord; ribbons start wide at the commenter and taper to a point at the
channel. Who writes and who receives is easier to read off the two
companion views: `g4_creator_comments_flow.png` (writers on the left,
receivers on the right, ribbon width = comments, all 298 pairs) and
`g4_creator_comments_matrix.png` (writers x receivers with every count
printed and written/received totals in the margins). haus_automation alone wrote 861 of the 2,387 (315 on verdrahtet,
146 on spielundzeug); spielundzeug received 330 while writing 28, simon42
received 159 while writing 22. Only the tracked channel id is matched, so a
creator commenting from a second personal account is invisible here.

## 4. Where a-priori and empirical groupings disagree

Agreement between every a-priori/topic dimension and `grp_cluster`
(`data/agreement_matrix.csv`, `43_agreement.py`): adjusted Rand index (ARI),
normalised mutual information (NMI), and a permutation test (5,000
permutations/dimension, fixed seed) for each. **None of the 7 dimensions
agree with the cluster beyond chance** after BH-FDR (pooled with the cohort
tests, q=0.05 over 12 tests total, `data/bh_fdr_pooled.csv`):

| dimension | ARI vs cluster | NMI | perm. p | q (pooled) |
|---|---|---|---|---|
| grp_size | 0.064 | 0.097 | 0.019 | 0.181 |
| grp_topic | 0.040 | 0.099 | 0.030 | 0.181 |
| grp_cohort | 0.034 | 0.112 | 0.083 | 0.263 |
| grp_sponsor | 0.033 | 0.061 | 0.088 | 0.263 |
| grp_livestream | 0.021 | 0.058 | 0.114 | 0.273 |
| grp_cadence | 0.013 | 0.075 | 0.294 | 0.392 |
| grp_format | 0.001 | 0.038 | 0.437 | 0.476 |

(Post-correction: `grp_size`'s agreement strengthened -- ARI 0.045 -> 0.064,
uncorrected permutation p 0.066 -> 0.019 -- because the two reassigned
channels, technikinside and smarthomefox9323, both sit in the size-cluster
minority (`cluster_1`), which is now slightly less "spread across every
size bracket" than before. It still does not survive BH-FDR (pooled q=0.181
vs. the 0.05 threshold), so the conclusion in the paragraph below is
unchanged: no a-priori dimension explains the cluster.)

This is itself the finding: **`cluster_1`'s 8 members are not predicted by
any single a-priori dimension** -- post-correction they span four of the
five `grp_size` brackets (`under3k`, `3k_10k`, `30k_100k`, `over100k` --
only `10k_30k` is absent, after technikinside moved into `30k_100k` and
smarthomefox9323 into `over100k`), cadence from dormant to frequent, and
multiple topic clusters. `data/surprising_channels.csv` lists the 8 channels
whose grp_size peers are >=60% concentrated in the opposite cluster from
them (all 8 land in cluster_1 while their size-bracket peers are mostly
cluster_2). What they
share instead, per the per-group effect sizes in
`grp_cluster/cluster_1/README.md`, is livestream_share (d=1.62) far more
than size, cadence, or sponsor load. `grp_livestream`'s own 3-bin cut
(rare/some/heavy at 5%/25%) does not capture this because 25% is too low a
threshold to separate cluster_1's 57%-average livestream share from the
other ~7 "stream_heavy" channels sitting closer to 25-40% -- **the a-priori
cut and the empirical grouping are measuring related but not identical
things.**

Alluvial `grp_size -> grp_cluster` (the strongest-agreeing a-priori
dimension, still weak): `g4_agreement_sankey.png`. Bump chart of
`grp_cadence` group rank over time (weekly upload counts, blackout week
masked): `g4_agreement_bumpchart.png` -- ranks are mostly stable except a
brief `cadence_frequent`/`cadence_weekly` swap in mid-July.

## 5. Per-group reports

`<dimension>/README.md` (8 of them) each carry a small-multiples comparison
figure across their groups on 6 corpus metrics; `<dimension>/<group>/README.md`
(37 of them) each carry the member list and a compact stats table (group
mean, 95% bootstrap CI, corpus-rest mean, Cohen's d) for 8 metrics. Groups
with n<3 channels are marked **UNDERPOWERED** and reported descriptively
only (`grp_cohort`'s four single-channel waves; no other dimension has a
group below the gate).

## 6. Data-quality caveat carried in from the cross-check pass

Credit: audit lead / cross-check pass, not re-derived here. `poll-stats.ts`
writes `views = parseInt(d.viewCount ?? "0", 10)` -- an unreadable
`/player.viewCount` field is recorded as a **hard 0**, not NULL (contrast
with the same file's correct NULL fallback for `likes`). 94 videos read
views=0 at every sample; 46 of those are on `spielundzeug`, 16 on
`verdrahtet`, 14 on `pixeledi`, 4 on `alles-automatisch` -- all four are
channels used in this family's feature vector and network graph. Their
`median_views` (and any statistic built on it: the clustering feature,
the per-group `median tracked views/video` stats) is very likely biased
slightly downward, since a channel with e.g. 300 videos and 46 false-zero
ones has ~15% of its view distribution artificially floored at 0.
**Corrected decrement-impact numbers** (the figures originally reported for
this bug's contribution to view decrements were themselves inflated by the
NaT-timestamp bug above): **15** positive->0 transitions, largest fake drop
1,282 views, median 2 -- **0.04% of decrement events and 0.24% of
magnitude**, not the ~1.6% first reported. The four affected channels are
unchanged. None of this family's headline findings (cluster stability,
network modularity, agreement nulls) turn on the exact `median_views` value
for these four channels specifically, but any reader drilling into
`spielundzeug`/`verdrahtet`/`pixeledi`/`alles-automatisch`'s view-related
numbers in the per-group tables should discount them accordingly. See the
collector-telemetry family's report for the full analysis.

## Test / figure / script count

12 hypothesis tests (5 Kruskal-Wallis cohort-confound + 7 permutation
agreement tests), one pooled BH-FDR at q=0.05 (`data/bh_fdr_pooled.csv`,
zero rejections); 200-bootstrap stability resample (not a hypothesis test,
reported as a distribution); 26 figures (`g4_*.png` in `manifest.csv`);
5 scripts (`40_`-`44_`); 2 group-definition CSVs
(`channel_groups_topic.csv`, `channel_groups_cluster.csv`) plus the 6
a-priori dimensions in `data-snapshot/channel_groups.csv`.
