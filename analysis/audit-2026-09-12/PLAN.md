# Audit plan — pre-registered 2026-09-12

Written **before** the analyses ran, so that the set of tests is fixed in advance and the
multiple-comparison correction has a defensible denominator. Deviations from this plan are
recorded at the bottom under *Plan deviations*, with the reason.

Snapshot: `data/csv-2026-09-12/`, DB clock at export **2026-09-12 13:44:47.079252+00**.
Observation window: **2026-05-25 20:06 → 2026-09-12 13:44 UTC** (110 days).

---

## 0. What the recon pass already establishes (constraints on everything below)

These are facts, not findings, and they bound what can honestly be claimed.

| Constraint | Consequence for the plan |
|---|---|
| `api_calls` has **0 rows** — the table is in `schema.ts` but no code path writes it (verified by grep over `apps/` + `packages/`) | §6G cannot be done as specified. Collector health is reconstructed from observation timestamps instead: hourly `video_stats` sample counts, per-channel daily coverage, and the `likes` null-rate as a `/next`-failure proxy. Every such number is labelled a *proxy*. |
| **207-hour blackout 2026-08-07 00:00 → 2026-08-15 14:00** (214 samples against a 1567/h baseline) | Hard exclusion window for every velocity, changepoint, and "counter went backwards" test. Any anomaly inside it is presumed ours until shown otherwise. |
| 91 flagged low-coverage runs, 466 hours total (17.7% of the window); 10 runs ≥6 h | Ramp-up (late May → 8 Jun) plus the August blackout. Changepoint tests run on the gap-masked series only. |
| `channel_stats.total_views` **100% NULL** | Sub/view divergence (§6B) is not computable from `channel_stats`. Substituted: subscribers vs *tracked-video* view sum, stated as a different quantity. |
| `video_stats.comments` **100% NULL** (`poll-stats.ts` writes `comments: null` by design) | Comment-count Benford and comment-velocity must come from `comments_meta.total_fetched` and row counts in `comments`, which are *our fetch coverage*, not YouTube's counter. |
| `channels.country` and `channels.created_at` **100% NULL** | No language/country a-priori group (§5.1). All 47 channels are German-language smart-home/tech by manual inspection; the geography dimension is dropped, not faked. |
| `videos.duration_s` **32.5% NULL — structurally, not at random**: NULL for 0 of 14,760 non-Shorts and 7,279 of 7,650 Shorts (95.2%) | Duration-conditioned analyses run on n=15,131, of which only 371 are Shorts. Dropping NULL durations is very nearly "long-form only", not a random 67.5% subsample — so it silently removes the Shorts, and any duration-conditioned comparison has to say so. *(Corrected mid-audit; see Plan deviations.)* |
| `video_stats.likes` **4.5% NULL** | Like-ratio analyses drop those rows; the null rate is itself a collector-health series. |
| 47 channels entered tracking in **8 discrete waves** (14 on 05-25, 9 on 05-27, 10 on 06-02, 10 on 06-19, 1 each on 06-01/04/05/06-28) | `grp_cohort` exists purely as a confounder to control for. Any "channels changed over time" claim must survive conditioning on cohort. |
| `channel_stats_purged_20260619` — 193 rows, 2026-05-25..27, not in `schema.ts` | Investigated in §B as a data-provenance question: what was purged on 2026-06-19 and why. |

## 1. Aggregation levels

* **global** — all 47 channels, 22,410 videos pooled.
* **group** — six a-priori dimensions (`grp_size`, `grp_format`, `grp_cadence`,
  `grp_livestream`, `grp_sponsor`, `grp_cohort`) written by `00_recon.py`, plus one
  data-driven clustering (`grp_cluster`) fitted in `40_groups.py`.
* **channel** — one report per tracked channel (47).

Minimum-N gates, fixed now: a per-channel Benford test is reported only at
**n ≥ 300** digits and always with its MAD band; a per-channel correlation only at
**n ≥ 30** videos; a per-video changepoint only at **n ≥ 40** gap-masked samples. Below
gate, the cell is printed as `n too small` rather than dropped silently.

## 2. Planned analyses, by family

### A — Forensic / digit-level (`forensics/`, script `10_digits.py`)
1. First-digit Benford on `video_stats.views` (last sample per video), `likes`,
   `channel_stats.subscribers`, `videos.duration_s`, `comments.like_count`.
2. Second-digit and first-two-digit Benford on the same five quantities.
3. Per channel (n ≥ 300) and per a-priori group, plus global. χ², MAD, and Nigrini
   conformity bands (close / acceptable / marginal / nonconformity).
4. Last-digit uniformity (χ² on 0–9) and round-number clustering at multiples of
   10/100/1000/10000.
5. **Stated up front in the report**: YouTube truncates public view counts and rounds
   subscriber counts to 3 significant figures. Both destroy digit-level conformity by
   construction. A Benford deviation here is evidence about *display rounding*, not fraud,
   and the report says so next to every panel.

### B — Monotonicity and rewritten history (`forensics/`, `20_monotonicity.py`)
1. Every decrement in `views`/`likes` per video, with magnitude and Δt; per channel and
   per ISO week; separated by whether the decrement straddles a flagged coverage gap.
2. Impossible jumps: Δviews/Δt above a per-channel robust ceiling; flat-then-cliff runs.
3. `channel_stats` subscriber reversals and step changes (subscriber counts are rounded,
   so a "reversal" of one rounding step is expected — quantified, not alarmed at).
4. Retro-edits from `video_titles` / `video_descriptions` / `thumbnails`: how many videos
   were edited after publish, lag distribution, who does it, and whether the edit lands
   near a velocity changepoint. Thumbnail swaps measured by Hamming distance between
   successive `phash` values.
5. The `channel_stats_purged_20260619` provenance question.

### C — Time series / dynamics (`global/`, `30_dynamics.py`)
1. Velocity/acceleration (Savitzky–Golay) on gap-masked view series.
2. Attention half-life and decay-law fits; per channel and per group distributions.
3. Changepoints (`ruptures`, PELT) on every video with ≥40 masked samples; then join to
   title edits / thumbnail swaps / variant rotations within ±24 h and test co-occurrence
   against a permutation null.
4. Periodicity: upload cadence, weekday/hour effects, ACF, Lomb–Scargle periodogram.
5. Kaplan–Meier time-to-N-views per channel and group (implemented directly; no
   `lifelines` dependency added).
6. CUSUM / EWMA control charts on per-channel aggregate view series.

### D — Correlation vs causation (`global/`, `50_correlation.py`)
1. Spearman **and** Kendall matrices over the video-level feature table, global / per
   group / per channel, with BH-FDR across the whole battery and bootstrap CIs.
2. **Partial correlations** controlling video age, duration, channel, publish hour and
   channel size — explicitly hunting for at least one headline correlation that collapses.
3. `video_variants` uplift with bootstrap CIs, phrased as an audience effect
   (clicks / watch time), never as "YouTube picked a winner".
4. Interrupted time series around title edits; difference-in-differences across groups;
   Granger tests on cross-channel daily view series (with the stationarity check reported).
5. Every causal sentence tagged `[quasi-experimental]`, `[observational+controls]`, or
   `[speculative]`.

### E — Anomaly / suspicious activity (`forensics/`, `60_anomaly.py`)
1. Engagement-ratio outliers (likes/views, comments/views, replies/comments) by robust
   z within channel and within size bracket.
2. Comment forensics: burst timing, duplicate/near-duplicate text (shingle + exact),
   cross-channel authors, single-comment accounts, like distribution, emoji-only share,
   posting-hour fingerprints.
3. Bought-view signature: view spike with collapsing engagement ratio; tested as a joint
   condition, not two separate screens.
4. `video_heatmap` retention shapes that are flat or spiky beyond the corpus envelope.
5. `video_ad_segments` sponsor presence vs description disclosure — reported as an open
   question with the base rate, never as a verdict.

### F — Text, image, audio (`global/`, `70_text.py`, `80_media.py`)
Titles: Zipf/Heaps per channel, template mining, clickbait markers, churn, caps/emoji
drift. Transcripts: NMF topics, topic share over time, speaking rate, self-repetition,
sponsor-read placement. Thumbnails: `thumbnail_features` drift, phash near-duplicate
reuse within and across channels. `video_music` and `video_storyboard` for structure.

### G — Collector telemetry (`global/`, `90_collector.py`)
The `api_calls` substitute described in §0, plus per-channel coverage, tier-cadence
conformance, and a cross-reference table mapping every A–F finding to whether it overlaps
a flagged gap. Also the `kiosk_*` human-interaction section.

## 3. Statistical hygiene

Provenance on every figure via `dk.save()` (source tables, script, N, date range, export
timestamp — stamped into the PNG footer *and* `manifest.csv`). No synthetic data anywhere.
BH-FDR at q = 0.05 across the pre-registered battery, with the test count reported.
Every anomaly gets a written innocent explanation. `FINDINGS.md` ranked by evidence ×
surprise; `DEAD_ENDS.md` for nulls.

## 4. Figure-form budget

Each family must reach past line/bar/scatter. Assigned so the set is varied by
construction rather than by taste: ridgeline (C), violin+beeswarm/raincloud (E),
hexbin + 2-D density (D), Lorenz + CCDF log-log (global), Q–Q and P–P (A),
Bland–Altman (B, successive samples), funnel plot (D, effect vs N), forest plot (D),
waterfall (B), slope/bump (groups over time), streamgraph (F topics), calendar heatmap
(G coverage), horizon (C), small multiples (everywhere), Sankey/alluvial (group
disagreement), chord + arc + force + matrix of the same network (E/§5.3), dendrogram +
clustermap (groups), treemap + marimekko + waffle (global composition), parallel
coordinates + Andrews + RadViz (groups), PCA biplot (groups), recurrence + lag plot (C),
ACF + periodogram (C), CUSUM/EWMA control chart (B), Kaplan–Meier (C), bullet +
dot-and-whisker (channels), step-ECDF (global), phase-space velocity-vs-views (C),
polar upload rhythm (C), mosaic (D categorical cross-tabs).

## 5. Plan deviations

Recorded as they happen, with the reason.

* **§6G `api_calls`** — not executable as written (table empty). Substituted with the
  timestamp-derived proxies listed in §0. *Reason: no code writes the table.*
* **§5.1 language/country group** — dropped. *Reason: `channels.country` is 100% NULL and
  all 47 channels are German-language; a fabricated split would be worse than none.*
* **§6B sub/view divergence** — redefined against tracked-video view sums.
  *Reason: `channel_stats.total_views` is 100% NULL.*
* **`lifelines` / `umap-learn` / `sentence-transformers`** — not installed. Kaplan–Meier is
  ~20 lines of numpy; PCA + t-SNE from scikit-learn cover the embedding maps. *Reason:
  cost without benefit at this corpus size.*
* **Three defects in the audit's own tooling**, found mid-run, forcing a full re-run of
  every family: timestamps silently coerced to `NaT` (3,592 `video_stats` + 859
  `channel_stats` rows, which corrupted every "latest value" aggregation and inflated
  decrement magnitude 8.9×), a Parquet cache that was thread-safe but not process-safe
  (torn reads under concurrent agents), and the `duration_s` missingness described above
  as random when it is structurally the Shorts flag. Full account, including what moved
  and what did not, in [CORRECTIONS.md](CORRECTIONS.md). *Reason: recorded here because
  the pre-registration is only meaningful if the deviations from it are complete,
  including the embarrassing ones.*
* **Family `findings.md` files** — some families returned their ranked findings as text
  instead of a file, because the harness blocked subagents from writing files shaped like
  ranked-findings reports. Those findings were folded into the top-level `FINDINGS.md` by
  the synthesis pass. *Reason: tooling constraint, not an analytical choice.*
