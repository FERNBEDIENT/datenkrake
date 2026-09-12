# F2 (image/media) — findings

Ranked by evidence × surprise. Every causal sentence is tagged
`[quasi-experimental]` / `[observational+controls]` / `[speculative]` per the audit brief.
BH-FDR is applied family-wide across all 631 p-values F2 produced (`80_09_bh_summary.py`,
`data/f2_pooled_bh_fdr.csv`), not per-script.

See the "Corrections" section of `README.md` for the loader-bug re-run: the two figures
and tables that joined to `video_stats` (finding #2 below, and the sampling-bias numbers
in #4) were regenerated against the fixed parquet cache. All other F2 results (drift,
phash, storyboard, music) do not touch `video_stats`/`channel_stats` and are unchanged.

---

## 1. Thumbnails are getting more face-forward over time — and it's a real per-channel
   drift, not just a cross-channel compositional shift (medium-high confidence)

**Evidence.** Pooled Spearman correlation of `faces` (detected face count) against
`videos.published_at` across all 19,379 videos with thumbnail features: rho=+0.181,
n=19,379, q<0.001 (`f2_drift_smallmultiples_format.png`, `data/drift_spearman.csv`). This
could be a pure composition effect (different channels entered tracking at different
times with different average face-count style). Tested directly: per-channel Spearman
(n≥30 gate, 42/47 channels qualify), median channel-level rho=+0.19, with 21 of 25
channels reaching individual significance in the *positive* direction and only 4 in the
negative direction. The within-channel effect is nearly as strong as the pooled one, so
this is not primarily a composition artifact. `biggestFaceFrac` shows the same pattern
weaker (global rho=+0.148).

Contrast with `busyness` and `colorfulness`, which *do* show large pooled trends
(rho=-0.283 and -0.214) that mostly **evaporate** within channel (median channel rho
-0.05 and -0.01, most individual channels not significant) — those two are largely a
cross-channel compositional effect (channels that joined tracking later happen to run
calmer/less colorful thumbnails), not a corpus-wide stylistic drift.

**Confidence:** medium-high for the face-count drift (large N, controlled, consistent
sign across most channels); the busyness/colorfulness "drift" is explicitly *not*
claimed as a real trend.

**Causal label:** `[observational+controls]` — per-channel median rho controls for
channel identity by construction (computed within-channel), but not for confounds that
move with the channel's own calendar time (e.g. a channel changing editors, hiring a
thumbnail designer, or reacting to a competitor).

**Alternative explanations.** (a) Sponsor/product-focused early videos with fewer
people-in-frame, later videos with more presenter-reaction shots — a format shift, not a
"chasing the algorithm" story. (b) ONNX face detector confidence threshold (0.7) is fixed
across the whole period, so this isn't a detector-drift artifact. (c) Consistent with the
broader "MrBeast-ification" of YouTube thumbnails documented anecdotally across the
platform — plausible but not testable from this dataset alone.

**Deutsch (kiosk-tauglich):** Die Vorschaubilder zeigen im Zeitverlauf immer häufiger
Gesichter — und das ist kein Zufall der Kanalauswahl, sondern ein echter Trend innerhalb
einzelner Kanäle: bei 21 von 25 auswertbaren Kanälen nimmt die Anzahl erkannter Gesichter
im Thumbnail über die Zeit zu, nur bei 4 nimmt sie ab. Das passt zu einem allgemeinen
Trend auf YouTube, bei dem Gesichter im Vorschaubild als Klick-Verstärker gelten.

---

## 2. Thumbnail features vs. views: the "more faces → more views" story reverses sign
   once channel and video age are controlled (medium confidence)

**Numbers below are post-loader-fix** (re-run against the corrected `video_stats` parquet
cache; see README Corrections). The conclusion is unchanged from the pre-fix run — values
moved by <0.002 in every case.

**Evidence.** Uncontrolled Spearman rho of `faces` vs. log(1+views): +0.038 (n=19,286,
q<0.001) — a weak but "significant" positive story. After residualizing both the feature
and log(views) on channel fixed effects (42 channels, n≥30 gate) + video age (Frisch–
Waugh–Lovell), the partial correlation for `faces` is **-0.088** [95% bootstrap CI
-0.102, -0.074] — the sign flips. `biggestFaceFrac` collapses from +0.111 (uncontrolled)
to -0.0005 [-0.015, 0.011], not distinguishable from zero. By contrast, `busyness`,
`colorfulness`, `contrast`, `brightness` and `textCoverage` all retain a moderate,
same-sign partial correlation after controls (rho 0.07–0.23), i.e. those relationships do
not appear to be pure channel/age confounding. (`f2_thumb_features_vs_views.png`,
`data/views_partial_correlation.csv`.)

**Confidence:** medium. N is large enough that every one of the 18 tests is
"significant" (q<0.001) even for small effect sizes — the CIs, not the p-values, are
what should be read here, and several are close to zero even where significant.

**Causal label:** `[observational+controls]` for the partial correlations;
`[speculative]` for any claim about *why* faces flips sign — a plausible story is that
channels with a "personality-forward" identity get more views for reasons unrelated to
any individual thumbnail's face count (a channel-level confound the fixed effect removes,
revealing that *within* a channel, adding more faces to a given thumbnail is not
associated with more views, and if anything trends slightly negative).

**Alternative explanations.** (a) Reverse causality is impossible to rule out with
Spearman correlation on a single snapshot — a video that is already popular changes the
statistics YouTube shows in the thumbnail-adjacent UI, but the pixel content itself is
fixed at upload, so reverse causality on the *feature* side is unlikely; on the *views*
side, the video's true underlying appeal likely drives both editorial choices about the
thumbnail and its performance — this is exactly the channel-level confound the partial
correlation is trying to net out, and it may not fully succeed. (b) `views` is a
mid-accumulation snapshot (last poll, not a final total), which adds noise proportional
to how recently the video was published — age is controlled for in the design but only
linearly.

**Family D cross-reference:** family D owns the general correlation battery; this result
is thumbnail-specific and uses the same Frisch-Waugh-Lovell logic D uses elsewhere.

---

## 3. Real thumbnail reuse exists at both tiers, but a naive similarity graph wildly
   overstates it — exact matches are the trustworthy signal (medium-high confidence)

**Evidence.**
- **Exact phash matches** (Hamming=0, no threshold to justify): 565 distinct phash
  values shared by ≥2 videos, covering 1,978 of 19,379 canonical thumbnails (10.2%). 300
  of those 565 groups span more than one channel; 265 are single-channel only. The
  largest single-channel group is 79 videos from one channel (`TippsTestsNews`) with
  brightness/contrast identical to 5 decimal places — a literal reused template image.
  Exact-match thumbnails skew slightly toward lower contrast than the rest of the corpus
  (median 0.202 vs 0.213, Mann-Whitney p=1.6e-21, n=1,978 vs 17,401) — a small but real
  low-detail-collision component, on top of genuine template reuse
  (`f2_phash_lowdetail_check.png`).
- **Conservative "near" tier** (Hamming≤4, union-find, chaining-checked — see
  `dead_ends.md` #2 for why this needed a second pass, and why an earlier draft of this
  analysis produced an unreviewable 1.6GB edge-list file that has since been deleted and
  is gitignored): 255 of 342 raw clusters are internally tight (>90% of sampled internal
  pairs actually ≤4 apart), covering 738 videos (3.8%). Of those, 206 are single-channel
  (gradual template drift or repeated near-identical assets) and **49 are genuinely
  cross-channel** — e.g. a 15-video, 3-channel cluster (`Smartzeug`, `SteuerdeinLeben`,
  `tristanssmartesheim`, mean internal Hamming 1.7) and several 4-video, 4-channel
  clusters with mean internal distance 0 (pixel-identical thumbnails used by 4 unrelated
  channels).

**On the file-size issue specifically:** the naive version of this analysis (distance
threshold + edge list, no chaining check) produced 31.4M "near-duplicate" edges at a
histogram-derived threshold of Hamming≤20 — i.e. it flagged roughly 1 in 6 of all
187.8M possible pairs as "near-duplicate". That is not a near-duplicate graph, it is
confirmation that this corpus (dark, low-detail smart-home product photography) sits
unusually close together in 64-bit phash space by default. The fix was not a smaller
edge-count cap but a different question: only Hamming=0 (exact) is unambiguous, and any
non-zero threshold has to be checked for single-linkage chaining before its clusters mean
anything (`80_03b_phash_chaining_check.py`) — see finding detail above and
`dead_ends.md` #1-2 for the full threshold-selection story, including the rejected
Binomial(64,0.5) null and the rejected permutation-null "5x excess" threshold (also
millions of pairs, also rejected).

**Confidence:** high for the exact-match numbers (no threshold ambiguity); medium for
the near-tier numbers (depends on the chaining filter holding up, which was checked
directly rather than assumed).

**Innocent explanations (required reading before treating any cross-channel group as
noteworthy):** (a) both channels reviewed the same product and used the manufacturer's
press photo — very plausible for a smart-home review niche where many channels cover the
same handful of popular devices; (b) both used the same stock-photo/template asset (some
of the German smart-home channels visibly share thumbnail-design conventions); (c) a
same-channel re-upload under a different video ID; (d) a genuine phash collision on a
low-detail image — quantified above as real but small (explicitly tested per the brief:
median contrast is lower in the exact-duplicate set, p=1.6e-21, but the two distributions
overlap heavily — see `f2_phash_lowdetail_check.png` — so low-detail collision is a real
contributor, not the whole story).

**Causal label:** none — this is a descriptive/structural finding, not a causal claim.

**Deutsch (kiosk-tauglich):** Bei rund 10 % der Vorschaubilder taucht exakt dasselbe Bild
bei mindestens einem weiteren Video wieder auf. Meistens ist das harmlos: ein Kanal
verwendet ein Vorlagen-Design wieder, oder mehrere Kanäle greifen auf dasselbe
Hersteller-Pressefoto zurück, weil sie dasselbe Produkt getestet haben. In 49 kleinen,
eng geprüften Gruppen tauchen praktisch identische Bilder sogar bei ganz unterschiedlichen
Kanälen auf — auch das lässt sich meist mit geteiltem Bildmaterial erklären, nicht mit
Absprache.

---

## 4. `video_heatmap` retention shapes: three population-level clusters, but the
   1,988-video sample is drastically unrepresentative (high confidence on the bias,
   descriptive on the clusters)

**Sampling-bias numbers below are post-loader-fix** (re-run; moved by <1 percentage
point, conclusion unchanged). The heatmap matrix itself and the k-means clustering do not
touch `video_stats` and are exactly as before.

**Evidence.** Only 1,988 of 22,410 tracked videos (8.9%) have a heatmap. Heatmap-having
videos have a 33.5× higher median view count than the rest (99,374 vs 2,962) and 49.5%
have exceeded 100k views vs. 0.2% of the rest — confirming the documented hot-tier/
>100k-views capture policy (`f2_heatmap_envelope.png`). K-means (k=3, chosen by an
inertia-elbow heuristic) finds: a fast-decay/front-loaded cluster (n=695, intensity drops
sharply after the first ~10% of the video and stays low), a flat/sustained-interest
cluster (n=859), and a mid-video-bump cluster (n=434, retention *rises* toward the
video's middle third before falling — consistent with a payoff/demo moment placed
mid-video). Channel-level mean shapes cluster into recognisable groups in the dendrogram
(`f2_heatmap_clustermap_channels.png`); one channel (`SmarthomeAssistent`) stands out with
an extreme front-loaded spike (intensity ~0.7 in the first bucket, falling to near-zero
by 10%) — flagged for family E to look at individually if not already covered.

**Confidence:** high that the sample is unrepresentative (large, clean comparison);
medium on the specific cluster shapes being a stable population structure rather than an
artifact of which 1,988 videos happened to qualify.

**Causal label:** none — descriptive/clustering only, per the brief's instruction to stay
off the causal side (family C/E territory).

**Alternative explanations for the mid-video-bump cluster:** review-format videos with a
"verdict" or key demo placed partway through; or Shorts-adjacent long-form videos with a
mid-roll highlight the algorithm/audience gravitates to. Not distinguishable from heatmap
shape alone.

---

## 5. Storyboard-implied duration cross-validates `videos.duration_s` almost perfectly —
   but can't fix the column's actual NULL problem (medium confidence, useful caveat)

**Evidence.** `total_frames × interval_ms` vs. `videos.duration_s`: n=1,174 (after
excluding 180 sentinel rows with `sheet_count=0`), mean bias +13.8s, 95% limits of
agreement [-152, +180]s, 97.6% of videos agree within ±2% relative error
(`f2_storyboard_duration_bland_altman.png`). The bias is systematic, not random: it is
almost always +1 to +2 storyboard sampling intervals (median 1.4 intervals), consistent
with the last partial storyboard tile being padded up to a full sheet rather than
genuine measurement noise. One gross outlier: video `7lOTf1VEJ-U`, recorded
`duration_s`=701s vs. storyboard-implied 3,610s (291 intervals off) — most likely
explained by a content edit/re-upload changing the video's real length after
`duration_s` was captured, or the two fields being written from different points in a
title/content swap; flagged for cross-reference with family B's retro-edit analysis
(`video_titles`/`video_descriptions` edit history for that video ID), not resolved here.
This section uses `videos.duration_s` and `video_storyboard`, neither touched by the
loader bug — unchanged.

**The catch (see `dead_ends.md` #3):** every one of the 1,174 storyboard-covered videos
already has a non-NULL `duration_s` — storyboards are hot/popular-video-only, the same
population that's already fully polled by other means. So although the method is
validated, it cannot in practice be used to backfill the 32.5%-NULL `duration_s`
population in *this* snapshot.

**Confidence:** medium — the agreement itself is very clean, but the practical backfill
utility is null, which is the more important message here.

**Causal label:** none.

---

## 6. `video_music`: n=253 is too small for anything beyond description, but the one
   cross-channel recurring "artist" has a clean innocent explanation (low confidence /
   descriptive only)

**Evidence.** 253 videos (30 of 47 channels) credit ≥1 track (259 credit rows total).
Most recurring artists are recurring *within one channel* (e.g. "Anno Domini Beats" on
30 videos, all one channel — a channel's signature background-music choice). The one
track/artist that clearly recurs *across* channels: "Friendships" by Pascal Letoublon,
credited on 11 videos across 6 different channels (`f2_music_top_artists.png`,
`data/music_track_recurrence.csv`). Uses `video_music` only, not touched by the loader
bug — unchanged.

**Confidence:** low/descriptive — n is tiny and, per the brief, `video_music` is written
only when YouTube credits a song *and* our poll happened to catch it, so this is sampled
coverage of music usage, not a census.

**Innocent explanation:** "Friendships" appearing across 6 unrelated channels is the
signature of a shared royalty-free/Audio-Library track (exactly the kind of stock asset
YouTube's Creator Music / Audio Library catalog surfaces to many creators independently),
not coordination between channels.

**Causal label:** none.
