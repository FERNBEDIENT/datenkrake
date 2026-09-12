# Channel-groups findings (ranked)

Evidence, N, confidence, and at least one alternative explanation for each.
Full detail and figures are in `README.md`; this is the ranked summary for
the synthesis pass.

**Post-correction note (2026-09-12 rework)**: the loader's timestamp-NaT bug
(see `README.md` "Corrections") corrupted every channel's reported
subscriber count and moved two channels' `grp_size` bucket
(technikinside, smarthomefox9323). All numbers below are the re-run,
corrected values. Every finding's direction and qualitative read is
unchanged from the pre-correction pass; where a number moved, both are
given.

## 1. The data-driven cluster's minority group is a livestream signature, not a size/cadence signature [observational+controls] -- HIGH confidence

`grp_cluster`'s k=2 split (39 vs. 8 channels, chosen by silhouette,
moderate bootstrap stability: median ARI 0.68/200 resamples, was 0.66
pre-correction) puts 8 channels (FERN.BEDIENT, PowerHausAI, jonas-TechThings,
niels-maseberg, smarterathome, smarthomefox9323, steckerchecker,
technikinside) in `cluster_1` -- **identical membership before and after**
the subscriber-count correction. None of the 6 a-priori dimensions nor the
transcript-topic dimension predict this split beyond chance (max ARI 0.064,
grp_size, up from 0.045 pre-correction but still p=0.019 uncorrected /
q=0.181 pooled BH-FDR, not significant; all other dimensions p>0.03
uncorrected, none survive BH-FDR over the pooled 12-test family). The
per-group effect sizes
(`grp_cluster/cluster_1/README.md`) show the real driver: livestream_share
mean 0.57 vs. corpus 0.16, Cohen's d=1.62 -- far larger than the gaps on
subscribers (d=-0.41), uploads/week (d=-0.34), or any other feature. The
a-priori `grp_livestream` dimension (cut at 25%/5%) does not isolate this
because its "heavy" bin (n=15) is much broader than cluster_1's much higher
57%-average group.
**Alternative explanation**: cluster_1 could instead be an artifact of the
`growth_accel` clipping fix (all cells clipped to +-5 robust-z) interacting
with small-channel noise; ruled out by checking the per-metric effect-size
table directly rather than the clustering distance alone -- livestream_share
is a raw, unclipped, directly-measured behaviour, and its d=1.62 gap is
visible in the group's raw boxplot (`g4_dim_grp_cluster.png`) independent of
any standardisation choice.

## 2. Shared-audience communities track onboarding wave and channel size more than content -- MEDIUM confidence

Louvain communities on the Jaccard-weighted comment-overlap graph (3
communities, modularity 0.11 -- weak) correlate most with `grp_cohort`
(NMI 0.29) and `grp_size` (NMI 0.23, was 0.22 pre-correction), least with
`grp_format` (0.03). Read
plainly: who comments on whom is shaped more by "how long has this channel
been around and how big is it" than by "what does this channel actually
cover" -- consistent with a general audience-overlap/prominence effect
rather than topical sub-communities.
**Alternative explanation**: modularity 0.11 is low enough that the
"communities" may be a weak artifact of the Louvain algorithm's resolution
parameter rather than real structure; the near-flat dendrogram
(`g4_network_dendrogram.png`, most merges at 0.95-1.0 distance) supports
reading this as "audience overlap is corpus-wide and shallow" rather than
"there are three real fan communities."

## 3. The clustering does not reproduce reliably at n=47 -- MEDIUM/HIGH confidence, reported as the finding per the brief

200 subsample bootstraps (80% of 47, fixed seed) give a median ARI of 0.68
against the full-data clustering, mean 0.64, IQR [0.38, 0.89] (pre-correction:
median 0.66, mean 0.64, IQR [0.44, 0.88] -- essentially the same picture),
and a multi-modal distribution with a real mass near 0
(`g4_cluster_stability.png`). This is not a clean, reproducible partition;
it also is not noise -- roughly a quarter of resamples land above ARI 0.89.
The silhouette-based k selection compounds this: k=2 (0.320) barely beats
k=3 (0.308), k=4 (0.298), k=5 (0.271) -- cluster count itself is only weakly
determined by this feature vector at n=47.
**Alternative explanation**: instability could reflect a genuinely
multi-scale structure (the corpus really does have gradations, not discrete
clusters) rather than a bad feature choice; the parallel-coordinates and
RadViz views (`g4_cluster_parallel_coords.png`, `g4_cluster_radviz.png`)
are consistent with this -- most channels sit in a dense continuum with a
handful of clear outliers, rather than in well-separated blobs.

## 4. grp_cohort is a real but modest confound, not the dominant one -- MEDIUM confidence [observational+controls]

Spearman rho against `days_observed` (continuous onboarding recency):
0.28-0.31 for `stats_samples`, `subscribers`, `median_views`; ~0.10 for
`uploads_in_window`; ~0 for `samples_per_video`. None of the 5
Kruskal-Wallis tests across the 8 waves survive BH-FDR (pooled q=0.05 over
12 tests). The likelier mechanism for the subscriber/median_views
correlation is selection, not accumulation: the 14-channel 05-25 wave is the
original seed list and is visibly skewed toward already-larger, established
channels (`g4_cohort_confound.png`), not that more tracking days
mechanically produced more subscribers.
**Alternative explanation**: with 4 of 8 waves at n=1, the Kruskal-Wallis
tests are underpowered almost by construction; a null result here is
consistent with either "no real confound" or "a real confound that this
sample size cannot detect." The continuous Spearman check (which does not
depend on wave-level N) is the more trustworthy of the two, and it reads as
"present but modest," not "absent."

## 5. Transcript-topic clustering finds real but genuinely weak content structure -- MEDIUM confidence

k=8 topic clusters (Ward linkage, silhouette-selected) are legible on
manual inspection of top terms (robot vacuums; Matter/HomeKit ecosystem; a
lifestyle/vlog cluster; KNX/electrician; Home-Assistant power users;
ESP/Raspberry DIY; broker/Docker homelab; Nextcloud/Linux homelab) but the
silhouette values themselves are low throughout the tested range (0.07-0.10
for k=2-9) -- well below the ~0.25-0.5 range usually read as "reasonable
structure." This is read as: German-language smart-home/tech channels share
enough vocabulary corpus-wide that transcript-only topic separation is
inherently weak, even where the resulting clusters are individually
interpretable.
**Alternative explanation**: the weak silhouette could instead reflect
tokenisation noise -- the transcript corpus has real, upstream mojibake
(U+FFFD replacing German umlauts in several channels' text, e.g.
"koennen"), which fragments some tokens and adds vocabulary noise.
This is unlikely to be the dominant cause given the clusters remain
thematically coherent despite it, but it has not been quantified separately
from the topical weak-structure explanation.
