# Deep Analysis & Data Science Plan

Companion to [PLAN.md](PLAN.md). PLAN.md builds the **pipeline** (scrape → Postgres). This
document is about what to *do* with the data once it lands — the analytics layer that turns a
pile of `video_stats` rows into insight.

The dashboard already ships a solid first wave of corpus statistics in
[`apps/api/src/stats.ts`](apps/api/src/stats.ts): Gini/Lorenz, Pareto, Benford, Zipf, Heaps,
Spearman matrix, bimodality, Hill tail-index, CCDF, log-histograms, a publishing heatmap and a
SPLOM. Those are **cross-sectional** snapshots. This plan goes *deeper* in four directions the
current stats don't touch:

1. **Longitudinal** — exploit the 5-minute hot-polling time series (growth curves, changepoints,
   forecasting), which is the single most valuable and least-used asset we collect.
2. **Causal / experimental** — the A/B variant bundles are a natural experiment. Measure which
   title+thumbnail actually wins, with confidence intervals.
3. **Multimodal** — pull signal out of the thumbnail *pixels* and the transcript *text*, not just
   counts.
4. **Relational** — networks across channels (shared commenters, co-mentioned brands, topic
   overlap).

All of it runs comfortably on this machine. The stack is already installed:
`numpy 2.4`, `scipy 1.17`, `matplotlib 3.10`, `networkx 3.6`, `PIL 12.2`. Heavier items
(topic models, image embeddings, bootstrap) are flagged below with a rough cost.

---

## 0. Where the compute lives

Two execution modes, pick per-analysis:

- **Inline (TS, cheap):** the things `stats.ts` already does — pure array math, runs on every
  dashboard request or is cached in `analysis_*` jsonb. Keep adding here for anything O(n) over a
  few thousand rows.
- **Batch (Python worker, heavier):** clustering, topic models, image feature extraction,
  bootstrap CIs, forecasting. Run as a nightly BullMQ job that shells out to a pinned Python venv
  (same pattern as the transcriber in PLAN.md §6), writes results into new cache tables, and the
  dashboard just reads them.

Proposed new cache tables (Drizzle migration):

```sql
analysis_growth     (video_id pk, generated_at, data jsonb)   -- trajectory cluster, half-life, changepoints
analysis_variant    (video_id pk, generated_at, data jsonb)   -- per-bundle uplift, CIs, winner call
analysis_thumbnail  (thumbnail_id pk, features jsonb)         -- brightness/colorfulness/faces/text-area/palette
analysis_topics     (channel_id pk, generated_at, data jsonb) -- topic shares over time
analysis_network    (id pk, kind text, generated_at, data jsonb) -- shared-commenter / brand graphs
```

---

## 1. Longitudinal: growth dynamics

The `video_stats` hypertable is a dense (every 5 min for HOT) view/like/comment series. This is
where the interesting physics is.

| Analysis | Method | Output / plot |
|---|---|---|
| **View velocity & acceleration** | first/second difference of `views(t)`, smoothed (Savitzky–Golay) | velocity curve; the "it's going viral" detector that feeds the HOT-tier promotion rule |
| **Attention half-life** | fit `dV/dt ∝ e^(−λt)` on the post-peak tail; `t½ = ln2/λ` | per-video half-life; channel-level distribution. Distinguishes evergreen from flash-in-the-pan |
| **Growth-curve archetypes** | z-normalize each video's first-N-day trajectory, cluster with k-means / hierarchical (scipy) on the curves | "sleeper / spike-decay / steady-climb / evergreen" labels; small-multiple curve plot per cluster |
| **Changepoint detection** | PELT / binary segmentation on the view-*rate* series (`ruptures`, or a simple CUSUM in numpy) | vertical markers on the view curve; **then join to `video_titles`/`video_variants` timestamps** to see if a title/thumb swap caused the break — this is the money plot |
| **Forecasting** | Holt-Winters / damped-trend (statsmodels) or a tiny gradient-boosted lag model | 7-day view forecast with prediction band for HOT videos |
| **Survival** | time-to-10k / time-to-100k views; Kaplan–Meier across channels | which channel converts an upload to traction fastest |

Compute: trivial to moderate. Changepoint over a few thousand series is the heaviest; batch it.

---

## 2. Causal: A/B variant bundles (the crown jewel)

YouTube deals title+thumbnail bundles to anonymous search clients at random (PLAN.md §5b). That
randomization is *exactly* an A/B test we get to observe for free. We log, per poll, which bundle
was being served. Cross that with the view series and we can estimate which bundle wins.

- **View-rate per bundle.** For each interval where bundle *b* was the canonical/served variant,
  compute `Δviews / Δt`. Aggregate per bundle → mean view-rate with a **bootstrap 95% CI**
  (resample intervals). Bundles whose CIs don't overlap are real winners.
- **Uplift & winner call.** Best-vs-rest relative uplift; flag the bundle the creator eventually
  settled on and check whether it matched the data-implied winner (creator-vs-algorithm scorecard).
- **Title feature regression.** Featurize every observed title: length, ALL-CAPS ratio, number
  present, emoji count, question mark, curiosity-gap markers ("das passiert wenn…"), sentiment.
  Regress view-rate on features (ridge) → which title traits move the needle.
- **Thumbnail feature regression.** See §3; join thumbnail features to the same view-rate target.
- **Sequential / bandit view.** Retrospective Thompson-sampling regret: how much traction did the
  creator lose by running the test as long as they did vs. switching early.

Compute: light. Bootstrap of a few thousand resamples per video is milliseconds.

---

## 3. Multimodal — thumbnail vision

We store every distinct thumbnail JPEG + a perceptual hash. Pixels are signal.

- **Low-level features** (PIL/numpy, per thumbnail, cache in `analysis_thumbnail`):
  mean brightness, contrast, **colorfulness** (Hasler–Süsstrunk), dominant-hue palette (k-means in
  HSV), edge/busyness density (Sobel), warm/cool ratio, fraction of frame that is high-saturation.
- **Face & text presence:** OpenCV Haar/DNN face count; text-area estimate via MSER or stroke-width
  — "does a big face / big number sell?" Correlate with §2 view-rate.
- **phash neighbourhood graph:** Hamming distance between the 64-bit phashes → per-channel graph of
  near-duplicate thumbnails (how much do they recycle a template?). networkx layout, nodes = thumbs.
- **2D thumbnail map:** flatten down-scaled thumbnails (or a color histogram per thumb) → t-SNE/UMAP
  → scatter colored by channel, points drawn as the actual thumbnail image. The "visual brand"
  fingerprint of the whole portfolio in one picture.

Compute: feature extraction over a few thousand JPEGs is seconds–minutes. The embedding map is the
heaviest single item; batch nightly.

---

## 4. Multimodal — transcript NLP (beyond n-grams)

Current analysis does unigrams, fillers, sentiment-per-minute, MTLD, CTA detection. Go further:

- **Topic modeling.** TF-IDF over the German corpus → NMF (interpretable, runs in numpy/scipy) or
  LDA. Then **topic share over time** per channel (stacked area) — watch "Matter/Thread" rise and
  "Zigbee" fall.
- **Channel fingerprints & similarity dendrogram.** TF-IDF centroid per channel → cosine distance →
  scipy hierarchical clustering → dendrogram of who-sounds-like-whom.
- **Narrative / sentiment arcs.** We already have per-minute sentiment. Resample each video to a
  fixed length, cluster the arcs → Vonnegut-style story shapes ("rags-to-riches", "man-in-hole").
- **Hook analysis.** Linguistic features of the first 30 s (question rate, "you"-address, promise
  words) vs. a retention proxy (early view-rate). What makes an opener work.
- **CTA placement timeline.** Where in the video do creators ask for likes/subs (from
  `ctaDetection` + segment timestamps)? Density curve across the corpus — early, mid, or outro?
- **Speaking pace & pauses.** WPM timeline + pause structure (already have `pauseStats`); flag
  edited-tight vs rambling styles; correlate pace variance with retention proxy.
- **Semantic drift.** Train word vectors (gensim/fastText) per time-window; track how the neighbours
  of "Smart Home", "Sprachassistent", "Akku" move year over year.

Compute: NMF/LDA and embeddings are the heavy items but the corpus is small (tens of thousands of
segments); minutes on CPU. Batch.

---

## 5. Relational — networks

- **Shared-commenter graph.** Edge weight = #commenters two channels have in common
  (`comments.author_channel_id`). Reveals audience overlap / the "smart-home YouTube" community
  structure. Community detection (Louvain via networkx) → clusters.
- **Brand / product co-mention map.** Capitalized-word co-occurrence (`coOccurrencePairs` already
  exists) across the corpus → graph of which products get discussed together (Hue + Homey + Aqara …).
  This is a market map.
- **Cross-channel topic overlap.** From §4 topics → bipartite channel↔topic graph.

Compute: light. Graphs of ~14 channels and a few thousand commenters are instant.

---

## 6. Audience & engagement funnels

- **Early-signal predictor.** Comment arrival curve in the first N hours vs eventual view success —
  does fast early commenting predict a hit? (logistic/quantile model)
- **Funnel ratios by channel.** views→likes→comments→replies; reply-tree depth distribution.
- **Comment vs video sentiment.** Does positive narration produce positive comments, or do
  controversial videos out-engage?
- **Commenter loyalty.** Repeat-commenter rate per channel; Gini of comments-per-author (a few
  superfans vs a broad base).

---

## 7. Suggested build order

1. **Thumbnail features + A/B uplift** (§2–3) — highest insight-per-effort, light compute, and it's
   the project's differentiator. Ship `analysis_thumbnail` + `analysis_variant` + a video-page panel.
2. **Growth archetypes + changepoint→title-swap join** (§1) — the "did the swap work?" story.
3. **Topic-share-over-time + channel dendrogram** (§4) — a strong site-wide `/stats` addition.
4. **Shared-commenter network** (§5) — one striking graph for the landing page.
5. Forecasting, semantic drift, narrative arcs — v2 polish.

Each lands as: a Python batch job → a new `analysis_*` table → a dashboard panel rendered in the
existing plain dark-mode style (SVG/uPlot, no chart-junk).

---

## 8. Example plots

Four runnable scripts, all writing PNGs to `analysis/plots/`:

### `analysis/db_plots.py` — REAL data (preferred)

Drives every panel from the live database, exported to `data/csv/` (60.9k view snapshots, 8.6k
videos, 434 A/B variant rows, 8.9k titles, 169k comments, 23 channels). No synthetic data. Run:

```bash
py -3.11 analysis/db_plots.py     # -> gallery_db.png
```

Panels: view-inequality (CCDF + Lorenz/Gini), view-growth archetypes (clustered from the densely
polled videos), **real A/B bundle served-share** (e.g. video `MdU2VD4wrbo` running 3 titles dealt
~33% each — confirming the random-deal hypothesis from §5b), publishing heatmap, duration
distribution (shorts vs long-form), channel competitive landscape, Zipf on the title vocabulary,
the shared-commenter network + superfans, a **thumbnail near-duplicate (phash) graph** (template
recycling per channel, Hamming ≤ 10), the **changepoint→variant-swap join** (CUSUM on the
best-sampled video's view-rate against logged variant `first_seen` times — §1's "did the swap
work?" money plot), and **title-feature→view-velocity correlations** (length/number/caps/`?`
vs views-per-hour).

Note on current data limits the script works around: `video_stats` holds **only views** so far
(likes/comments columns are null), and the window is ~3 days — enough for short-horizon growth
shapes, not yet for half-life/forecasting. Wire likes/comments into the poller and let the series
grow to unlock §1's full longitudinal set.

### `analysis/db_plots_extra.py` — REAL data, eight more analyses

```bash
py -3.11 analysis/db_plots_extra.py   # -> gallery_db_extra.png
```

Panels: **view-velocity leaderboard** (views/hour — the HOT-tier signal), **Benford's law** on view
counts (organic-distribution check, χ²), **comment-like heavy tail** + engagement vitals (21 % of
comments are creator-hearted), **title churn** (which channels rework titles most), **engagement
scaling** (comments vs views log–log + comments-per-1k-views funnel), a **Spearman correlation
heatmap** across eight video metrics (surfaces n_titles↔n_thumbs ρ=0.80 — videos that A/B titles
also swap thumbnails — and that newer videos get more experimentation), **view-vs-age** long-tail
accumulation, and a **title-vocabulary co-occurrence network** (the smart-home topic/brand map:
Alexa→Amazon→Echo, Roborock/Ultra, iobroker/homematic, the Zigbee/Matter/assistant hub).

### `analysis/db_plots_advanced.py` — REAL data, six composite multi-table graphics

The deepest set — each panel *joins* several tables and uses heavier methods (clustering, PCA,
MDS, KDE, community detection). Run:

```bash
py -3.11 analysis/db_plots_advanced.py   # -> gallery_db_advanced.png
```

Panels:

- **Channel fingerprint clustermap** — 11 normalized metrics × 23 channels (subscribers, catalogue
  size, median views, view-Gini, %shorts, duration, title length, comments-per-1k, hearted-rate,
  A/B-rate, uploads/month) with row + column dendrograms. Joins `videos`, `video_stats`,
  `video_titles`, `comments`, `channel_stats`. Groups channels by *operating style*.
- **Channel-style PCA biplot** — the same fingerprint matrix projected to PC1/PC2 with metric
  loading arrows; point size = subscribers. Shows which axes separate the channels.
- **Thumbnail perceptual-hash map** — classical MDS on the 64-bit phash Hamming-distance matrix
  (424 thumbnails); colour = channel, size = log views. Visually similar thumbnails land together —
  a "visual brand" fingerprint. Joins `thumbnails`→`videos`→`video_stats`→`channels`.
- **Upload-cadence ridgeline** — per-channel KDE of publish dates stacked over the catalogue
  timeline; reveals who publishes steadily vs. in bursts. Joins `videos`, `channels`.
- **Audience-overlap community map** — channel-to-channel **Jaccard similarity** on shared commenter
  sets, laid out by MDS, coloured by greedy-modularity community, sized by distinct commenters.
  Joins `comments`→`videos`→`channels`.
- **A/B variant feature scorecard** — for the real multi-bundle videos, a per-video heatmap of each
  bundle's title features (length, CAPS %, number/question/exclamation) + thumbnail size vs. its
  **served share** (YouTube's deal rate = the algorithm's implied preference). E.g. `nzUDV-gLJQo`
  ran five title variants. Joins `video_variants`→`video_titles`→`thumbnails`.

### `analysis/db_plots_maps.py` — REAL data, four similarity "maps"

2D embedding maps of text similarity. sklearn/umap aren't installed, so the embedding stack is
hand-rolled on numpy/scipy: sparse **TF-IDF** (sublinear, L2-normalized) → **LSA** (truncated SVD
via `scipy.sparse.linalg.svds`) → a **numpy t-SNE** (van der Maaten reference algorithm) + **k-means**
(++ init) + **PPMI** word vectors. Run:

```bash
py -3.11 analysis/db_plots_maps.py   # -> gallery_db_maps.png
```

Panels:

- **Title landscape** — t-SNE of every video's title TF-IDF vector, coloured by channel. Channels
  resolve into distinct title-style islands (several have a tight templated cluster), so proximity =
  similar wording. Joins `video_titles`→`videos`.
- **Title-template network** — lexical-cosine graph of near-duplicate titles (cosine ≥ 0.6 on the
  raw TF-IDF, which is selective for genuine reuse rather than vague topical overlap). ~1020 titles
  fall into ~288 small reuse clusters = recurring series/format titles; hubs are labelled.
- **Comment theme map** — t-SNE of sampled comment TF-IDF, coloured by k-means cluster, with the top
  terms per cluster in the legend (praise / questions / product mentions / etc.). From `comments`.
- **Smart-home concept map** — a PPMI+SVD word embedding built from title+comment co-occurrence,
  t-SNE'd and labelled: the domain vocabulary self-organizes (brands, protocols, product types
  cluster). The relational/semantic counterpart to §4's topic modelling.

Compute: the pure-numpy t-SNE is O(n²); panels are capped at ~1800–2600 points and run in a couple
of minutes total on this machine.

### Data snapshot (how `data/csv/` was produced)

Pulled from the production server `datenkrake.gastspiel.rath.li` (postgres:16-alpine, 206 MB live)
on 2026-05-29 via `pg_dump` inside the container over SSH — the DB is bound to `127.0.0.1` only,
so there is no direct external connection:

```bash
# full compressed snapshot (81 MB, restore with: pg_restore -d <db> data/datenkrake.dump)
ssh root@datenkrake.gastspiel.rath.li \
  "docker exec \$(docker ps -qf name=datenkrake-postgres) \
     pg_dump -U datenkrake -Fc --no-owner --no-privileges datenkrake" > data/datenkrake.dump

# per-table CSV the Python scripts read directly (no local Postgres needed)
ssh root@datenkrake.gastspiel.rath.li \
  "docker exec \$(docker ps -qf name=datenkrake-postgres) \
     psql -U datenkrake -d datenkrake -c \"\\copy (select * from <table>) to stdout with csv header\"" \
  > data/csv/<table>.csv
```

Tables exported: channels, channel_stats, videos, video_stats, video_titles, video_variants,
thumbnails, comments. Re-run either command to refresh the snapshot.
