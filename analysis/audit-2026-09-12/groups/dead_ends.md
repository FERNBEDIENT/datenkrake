# Channel-groups dead ends

Things tried, tested, or considered that came back null, weak, or not worth
pursuing further -- kept here so the next pass does not re-run them.

## Average-linkage cosine clustering for topics
First attempt at `grp_topic` used average-linkage on the cosine distance
matrix directly. It chains: k=2 through k=8 all peel off one low-transcript-
volume channel at a time (46/1, 44/2/1, 42/2/2/1, ...) instead of forming
groups. Root cause: a handful of channels have far shorter transcript
corpora (fewer transcribed videos), and average linkage is highly sensitive
to nearest-neighbour outliers in high-dimensional sparse TF-IDF space.
Fixed by switching to Ward linkage on the L2-normalised TF-IDF rows, which
gives balanced clusters (see `README.md` §1.2). Left here because the
failure mode (average linkage + sparse TF-IDF + uneven per-item volume =
chaining) will recur with any future text-derived channel grouping in this
corpus.

## LLM-topic cross-validation of the transcript topic clusters
`analysis_llm_video`'s `topics` field only covers 890/22,410 videos (4.0%),
a backfill frozen 2026-06-07..09, reaching 34/47 channels unevenly (median
9 videos/channel, max 295). Word-level Jaccard overlap between the transcript
TF-IDF top terms and the LLM topic keywords came back at median 0.013 --
essentially no overlap. Read as a granularity mismatch (short human phrases
vs. single tokens) rather than a real disagreement, but this could not be
confirmed without a proper phrase-embedding similarity check, and
`sentence-transformers` is not installed (PLAN.md §5 deviations already rule
it out on cost grounds). Do not re-attempt this cross-check with simple
word-overlap methods; it will not be informative at this coverage level
regardless of method tweaks on the transcript side.

## RadViz on the cluster feature vector
Produced per the PLAN.md §4 figure-form requirement
(`g4_cluster_radviz.png`), but nearly all 47 points collapse near the centre
of the anchor circle -- consistent with the weak silhouette scores (no
strong multivariate separation) but not independently informative beyond
that. Kept for completeness; do not read structure into it beyond "this
confirms the weak separation already shown by silhouette and the bootstrap
ARI."

## Ranking a-priori groups by mean subscriber count for the bump chart
First attempt at the required slope/bump chart ranked `grp_size` groups by
weekly mean subscriber count. This is tautologically flat: the size bins
are non-overlapping subscriber brackets by construction, and 110 days of
organic growth is nowhere near large enough to swap a channel across a
bracket gap, so the rank order never changes. Not a bug, just an
uninformative choice of metric/dimension pairing. Replaced with
`grp_cadence` ranked by weekly upload count (a genuinely time-varying
metric unrelated to how the groups were cut), which does show real
movement (one rank swap between `cadence_frequent` and `cadence_weekly` in
mid-July). If a future pass wants a bump chart for `grp_size` specifically,
pair it with a metric other than the one used to define the bins.

## Cohort confound via Kruskal-Wallis across 8 waves
Technically valid but underpowered: 4 of the 8 onboarding waves are single-
channel. None of the 5 Kruskal-Wallis tests survive BH-FDR. The continuous
Spearman-against-days-observed check is more trustworthy at this sample size
and is the one actually relied on in `README.md`/`findings.md`; the
Kruskal-Wallis table is kept in `data/cohort_confound.csv` for completeness
but should not be over-read as "no confound" -- it is "not detected at this
n," which is a different claim.

## Uncapped robust-z standardisation for clustering
The first clustering run (before clipping) put 46 of 47 channels in one
cluster with the 47th (FERN.BEDIENT) alone, and PCA showed PC1 explaining
97.7% of variance -- a single feature (`growth_accel`, relative subscriber-
growth acceleration) had a z-score of -296 for that one channel because its
subscriber base (originally read as 9) makes a *relative*-rate metric
numerically unstable. Fixed by clipping all standardised features to +-5
robust-z uniformly. **Re-checked after the loader NaT-bug correction fixed
FERN.BEDIENT's subscriber count to 99**: the blow-up is still there
(z=-294.8, `growth_accel`=-0.0705, both essentially unchanged) -- it is not
an artifact of the bad subscriber count, since `growth_accel` is computed
from the channel's own `channel_stats` time series (whose per-row values
were largely already correct; only the *latest-row selection* was broken
by the NaT bug) and that channel's window-median subscriber level is still
tiny either way. Any future feature engineering on this corpus that includes
a rate normalised by a small denominator (subscriber count, view count,
comment count) should clip or winsorize before clustering/distance
calculations -- this corpus has multiple channels with subscriber counts in
the tens to low hundreds.
