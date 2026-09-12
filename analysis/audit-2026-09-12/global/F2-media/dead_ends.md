# F2 (image/media) — dead ends

Documented so nobody re-runs them.

## 1. Binomial(64, 0.5) null for phash Hamming distances — rejected

First attempt at a defensible near-duplicate threshold: compare the observed all-pairs
Hamming-distance histogram (19,379 canonical thumbnails, 187,763,131 unordered pairs) to
what two hashes with **independent random bits** would look like (Binomial(64, 0.5), mean
32, sd ~4). This corpus is visually homogeneous (dark, product-photo-style smart-home
thumbnails, mostly 16:9, similar lighting), so even *unrelated* thumbnails' hashes
correlate far more than coin flips would. The observed histogram never clears the
independent-bits null anywhere in its range — the "excess" never resolves, so the
threshold procedure returns an unusable value (it swept in >30M pairs, i.e. essentially
the whole corpus). Full run cost: two O(N²) passes, several minutes each. Replaced by a
permutation null (shuffle each of the 8 phash bytes independently across images), which
at least produces a properly-shaped bell curve to compare against — see
`f2_phash_hamming_distribution.png`.

## 2. Distance-threshold + union-find "near-duplicate" clustering — mostly a chaining artifact

Second attempt: cluster thumbnails via union-find on Hamming ≤ 4 (an empirically strict
cut — observed/permutation-null ratio ≈46,000× at d=4). This produced 342 multi-video
clusters, the largest of which had **6,070 videos across 44 of the 47 channels** — which
would be an extraordinary finding if real. It isn't: union-find on a distance threshold is
single-linkage clustering, which chains (A–B≤4, B–C≤4 ⇒ A,C joined even if A–C is much
larger than 4). Verified directly (`80_03b_phash_chaining_check.py`): a random sample of
40 members of that 6,070-video cluster has a *mean pairwise Hamming distance of 10.9*
(max 26), and 96–98% of sampled internal pairs are actually **more** than 4 bits apart.
The same check across all 342 near-tier clusters found 87 of them (25%) were similarly
chained rather than genuinely close — including some nominally "single-channel" clusters,
where the likely honest story is a template that drifted gradually over many uploads
(each new thumbnail close to its immediate predecessor, but the cluster's endpoints far
apart), not coincidence. Only clusters with <10% of internal pairs exceeding the build
threshold (255 of 342, covering 738 videos) are reported as genuine reuse in
`findings.md`; the raw (unfiltered) `phash_near_duplicate_clusters.csv` is kept in `data/`
for reference but should not be read as 342 real duplicate groups.

**Takeaway for the next person**: in a visually homogeneous corpus, do not trust a
single-linkage / union-find near-dup graph at any non-trivial threshold without a
chaining check. Exact-hash equality (Hamming=0) does not have this problem (it is a true
equivalence relation, not a threshold), which is why it is the headline tier here.

## 3. Storyboard cross-validation cannot backfill the NULL duration_s population

`video_storyboard` agrees with `videos.duration_s` well (97.6% of n=1,174 within ±2%
relative error — see `findings.md`), which sounded like it could fill the 32.5%-NULL
`duration_s` gap. It cannot, in this snapshot: **0 of 1,174** usable storyboard rows
belong to a video whose `duration_s` is itself NULL. Storyboards are fetched only for
hot/popular videos, and that population already has `duration_s` populated by other means
(title/description polling reaches the same videos). The gap sits in the cold/never-hot
tier, which storyboards never reach. Validated method, wrong population to exploit it on.

## 4. `prominentHex` null in 247/19,379 rows — unresolved, not chased further

`imageColorFeatures()` (`packages/yt/src/image-features.ts`) computes `prominentHex`
unconditionally whenever `dominant` is non-empty, and `dominant` is non-empty in all
19,379 rows in this snapshot — so `prominentHex` should never be null under the current
code. It is null in 247 rows (1.3%) anyway. Likely explanation: those rows were written
by an earlier version of the worker code before `prominentHex` existed, and
`featuresVersion` was never bumped for that addition (it is 1 in all 19,379 rows, so it
can't be used to distinguish). Not pursued further — it's a small, non-blocking data-
quality note, not a finding; flagged here in case a future schema migration wants to
backfill it.

## 5. Video-level analysis of `video_ad_segments` vs. thumbnails — not attempted

Considered cross-referencing sponsor-segment presence (family E's territory) against
thumbnail busyness/text-coverage (do sponsored videos get more "salesy" thumbnails?).
Out of scope for F2 per the brief (family E owns ad/sponsor disclosure); not run.

## 6. t-SNE on the full 19,379-video feature matrix — not attempted

Ran t-SNE on a fixed 4,000-video subsample (seeded) instead of the full corpus for
`f2_thumb_feature_map_pca_tsne.png`. scikit-learn's Barnes-Hut t-SNE is tractable at
n=19k but produces an overplotted, harder-to-read point cloud with 9 low-dimensional
features that don't have much structure beyond what PCA already shows; the subsample
gives the same qualitative picture with legible density. Full-corpus PCA (not
subsampled) is reported alongside it.
