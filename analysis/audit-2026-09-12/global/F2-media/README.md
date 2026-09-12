# F2 — image / media (thumbnails, music, storyboards, heatmaps)

Datenkrake audit 2026-09-12. Executes PLAN.md §2 family F, image/media half (§4 figure
forms: PCA/t-SNE biplot, dendrogram + clustermap, Bland–Altman, small multiples,
ridgeline; contact sheet not possible — see below).

## Corrections

**Loader bug (fixed upstream in `scripts/dk.py`, not by this family):** Postgres `COPY`
trims trailing zero fractional seconds from `timestamptz` columns, so a bare-second
timestamp (`...11+00`, no fractional part) was silently parsed to `NaT` under the old
`pd.to_datetime(..., errors="coerce")` call, corrupting "sort by timestamp, take the
latest row" aggregations in `video_stats` (3,592 rows) and `channel_stats` (859 rows).
Fixed with `format="ISO8601"` and no more silent coercion; the parquet cache was rebuilt
upstream before this re-run.

**What was actually affected in F2:** only the two places this family joins to
`video_stats` for a latest-observed-views aggregation:
- `80_08_views.py` (finding #2, thumbnail features vs. views) — **re-run**, all numbers
  refreshed in `findings.md` and `data/views_partial_correlation.csv`. Every value moved
  by <0.002 in Spearman rho; no conclusion changed (the `faces` sign-reversal and
  `biggestFaceFrac` collapse both hold).
- `80_06_heatmap.py`'s sampling-bias comparison (finding #4) — **re-run**, numbers moved
  by <1 percentage point (median-views ratio 34.0×→33.5×, >100k share 49.2%→49.5% /
  0.1%→0.2%); conclusion (severe, quantified sampling bias) unchanged.

**Unaffected, confirmed by inspection (no `video_stats`/`channel_stats` read, and no
`grp_size` facet — the only group dimension the bug's channel-reclassification touched):**
`80_01_unpack_features.py`, `80_02_drift.py` (thumbnail feature drift), `80_03_*` (phash
near-duplicate graph), `80_04_music.py`, `80_05_storyboard.py`, `80_07_thumb_map.py`
(PCA/t-SNE). All group-facetted figures in this family use `grp_format`, not `grp_size`,
so the two channels that changed `grp_size` bucket do not affect any F2 figure.

**The 1.6GB `phash_near_dup_edges.csv` issue:** caught independently during this family's
own work (the file was deleted and never should have been left in `data/` — apologies for
the churn it caused). The root cause and fix are documented in detail in `dead_ends.md`
(#1–#2) and `findings.md` (#3): a naive Hamming-distance threshold on this visually
homogeneous corpus admits millions of pairs regardless of how the threshold is chosen
(tried: a Binomial(64,0.5) null — rejected; a permutation null with a 5× excess rule —
rejected, still tens of millions of pairs), so the final approach uses only exact phash
equality (Hamming=0, unambiguous) as the headline tier, plus a conservative Hamming≤4
union-find tier that is explicitly checked for single-linkage chaining
(`80_03b_phash_chaining_check.py`) before any cluster from it is reported. All `data/`
CSVs in this family are now under 200KB except `thumb_pca_coords.csv` (4.2MB, one row per
video) and `thumb_features_flat.parquet` (3.3MB).

## What's here

- `scripts/80_01_unpack_features.py` — unpacks `thumbnail_features.data` jsonb into
  `data/thumb_features_flat.parquet`, with full field documentation in the script
  docstring (read from the worker source, not guessed).
- `scripts/80_02_drift.py` — feature drift vs. publish date, global/group/channel,
  BH-FDR'd. Ridgeline + small-multiples figures.
- `scripts/80_03_phash_dedup.py` + `80_03b_phash_chaining_check.py` — phash near-duplicate
  analysis: exact-match tier, conservative near tier with chaining verification.
- `scripts/80_04_music.py` — `video_music` recurrence (small-N, documented capture bias).
- `scripts/80_05_storyboard.py` — storyboard-implied duration vs. `videos.duration_s`
  (Bland–Altman).
- `scripts/80_06_heatmap.py` — retention-shape corpus structure, sampling bias, k-means
  clustering, channel-level dendrogram + clustermap.
- `scripts/80_07_thumb_map.py` — PCA + t-SNE biplot over the pixel-feature vectors.
- `scripts/80_08_views.py` — thumbnail features vs. views, uncontrolled vs.
  `[observational+controls]` partial correlation (channel fixed effects + age).
- `scripts/80_09_bh_summary.py` — pools every p-value this family produced (631 tests)
  into one family-wide BH-FDR pass, per the brief's hard rule 5.
- `findings.md` — ranked findings with evidence, confidence, alternative explanations,
  causal labels, and German summaries for kiosk-worthy items.
- `dead_ends.md` — what didn't work and why (read before re-running any of this).
- `data/` — intermediate CSVs/parquet, all under the brief's "reviewable" size except the
  two noted above.

All scripts are deterministic (seeded RNGs, seed `20260912`) and re-runnable end to end
from a clean checkout via `python scripts/80_NN_*.py`. Run order does not matter except
`80_03` before `80_03b`, and `80_02`/`80_03`/`80_08` before `80_09` (which reads their
output CSVs).

## Contact sheet (not possible)

PLAN.md §4 assigns this family a contact sheet of actual near-duplicate thumbnail pairs.
The pixel files are not in this snapshot: `data/thumbs/` (the path `thumbnails.storage_path`
points into, e.g. `/data/thumbs/nlKGugtr1dY/....jpg`) exists but is empty (0 files) in this
checkout. The near-duplicate analysis (finding #3) is worked entirely from the `phash`
hashes and `thumbnail_features` pixel-derived numbers, never from the images themselves.

## Test count and figures

- **Statistical tests:** 631 pooled across the family (612 drift Spearman tests, 18 views
  partial-correlation tests, 1 phash low-detail Mann-Whitney), BH-FDR q<0.05 family-wide:
  455/631 survive (`data/f2_pooled_bh_fdr.csv`). Plus descriptive-only sections (music,
  storyboard, heatmap clustering) that don't contribute p-values by design.
- **Figures:** 11, all via `dk.save` with full provenance, `f2_` prefix:
  `f2_ridgeline_busyness_format`, `f2_drift_smallmultiples_format`,
  `f2_phash_hamming_distribution`, `f2_phash_lowdetail_check`, `f2_heatmap_envelope`,
  `f2_heatmap_kmeans_small_multiples`, `f2_heatmap_clustermap_channels`,
  `f2_thumb_feature_map_pca_tsne`, `f2_thumb_features_vs_views`,
  `f2_storyboard_duration_bland_altman`, `f2_music_top_artists`.

See `findings.md` for the ranked write-up and `dead_ends.md` for what was tried and
abandoned.
