# Prompt: full forensic + exploratory audit of the Datenkrake database

Paste everything below the line into Claude Code, from the repo root.

---

## Mission

Do a complete, adversarial, statistically honest audit of the **entire Datenkrake
database**. Look for correlation, causation, structural breaks, interesting
developments, data changes over time, anomalies, suspicious activity and possible
manipulation or fraud (engagement farming, bought views, bot comments, retro-edited
counters, Benford/last-digit irregularities, impossible dynamics). Do it at three
levels of aggregation — **per channel**, **per group of channels**, and **the whole
corpus together** — and produce a large, varied set of statistics and diagrams, each
one carrying a citation of exactly where in the data it came from.

Everything lands in a new folder in this repo. Be exhaustive. Use as many subagents in
parallel as the work supports.

## 1. Get the data (do this first, don't skip it)

- The live DB is on PROD: colo VM, `/opt/datenkrake/`, Postgres in compose. Use the
  `/rathli-server` skill for access. `scripts/local-dev.sh` shows the working pattern:
  SSH to the host, read `POSTGRES_PASSWORD` from `/opt/datenkrake/.env`, tunnel
  Postgres to `127.0.0.1:15432`, connect as `postgres://datenkrake:…@127.0.0.1:15432/datenkrake`.
- **Read-only.** Never write, never migrate, never `VACUUM`/`ANALYZE` on prod, never
  run a query that can lock or blow up the worker. Use `SET statement_timeout`,
  `SET default_transaction_read_only = on`, and keep heavy scans off the 5-minute
  polling window if you can.
- `data/csv/*.csv` and `data/datenkrake.dump` are a **stale May-2026 snapshot**. Pull a
  fresh export (per-table CSV via `\copy`, or a fresh `pg_dump` restored into a local
  container) into `data/csv-<YYYY-MM-DD>/` and work from that, so every number is
  reproducible offline. Record the exact export timestamp — it goes in every report.
- Before analysing anything, write a **data dictionary + freshness report**: row counts,
  min/max timestamp, null rates, distinct cardinalities, and known collection gaps for
  every table. Half the "anomalies" in a dataset like this are collector outages, and
  you must be able to tell those apart from real events.

## 2. Environment

The scientific Python stack that `analysis/db_plots.py` claims is installed is **gone**
(`py -3.11` has only cffi/cryptography/pypdf; the `legacy/.venv` is broken — its base
interpreter no longer exists). Create a fresh venv and pin it:

```
py -3.11 -m venv .venv-analysis
.venv-analysis\Scripts\python -m pip install -U pip
.venv-analysis\Scripts\pip install numpy scipy pandas matplotlib networkx scikit-learn \
    statsmodels psycopg[binary] pillow imagehash ruptures pyarrow
```

Write the exact versions into the report folder. Add anything else you need
(`lifelines`, `umap-learn`, `wordcloud`, `squarify`, `pywaffle`, `joypy`, `hdbscan`,
`sentence-transformers` if embeddings are worth it) but note the cost first.

## 3. Scope: the whole schema

Every table in `packages/db/src/schema.ts` is in scope (30 tables):

```
channels            videos              video_stats        channel_stats
video_titles        video_descriptions  thumbnails         video_variants
transcripts         analysis_video      video_heatmap      video_ad_segments
video_storyboard    video_music         channel_posts      analysis_channel
comments            analysis_llm_video  analysis_llm_sponsor
analysis_comments_video   analysis_comments_channel   analysis_network
thumbnail_features  comments_meta       sponsor_quiz_config  api_calls
kiosk_players       kiosk_scores        kiosk_seen         kiosk_balances
```

Do not silently ignore the boring ones. `api_calls` is your own collector's telemetry —
use it to separate *our* outages from *their* behaviour. `kiosk_*` is human interaction
data and deserves its own small section. `video_titles` / `video_descriptions` /
`thumbnails` / `video_variants` are **append-on-change history tables** — they are the
single best source for "what did they quietly edit, and when".

## 4. Prior art — read it, then go past it

- `ANALYSIS_PLAN.md` — the existing deep-analysis plan. Treat it as a backlog to execute,
  not as a boundary.
- `apps/api/src/stats.ts` (724 lines) already implements: Gini/Lorenz, Pareto, **Benford**,
  Zipf, Heaps, Spearman matrix, bimodality coefficient, Shannon entropy, Hill tail index,
  CCDF, log/lin histograms, publishing heatmap, SPLOM — all **cross-sectional, corpus-wide**.
- `analysis/db_plots*.py` + `analysis/plots/*.png` — 30 existing figures (view tail, growth
  archetypes, A/B variants, phash map, changepoints, Benford, Spearman, title network, …).

Your job is explicitly **not** to re-render those. Where you redo one, redo it *split by
channel and by channel group* (the existing ones are global), or with a method the old one
lacked (CIs, significance, time-resolved). Say in the report what is new versus prior art.

## 5. Channel groups

Define groups both ways and analyse both:
1. **A-priori groups** you can defend — language/country, subscriber decade, upload cadence,
   long-form vs Shorts-heavy, sponsor-heavy vs not, topic (from `analysis_llm_video` /
   transcripts).
2. **Data-driven groups** — cluster channels on a standardised feature vector (upload rhythm,
   duration distribution, engagement ratios, title style, growth shape, comment-audience
   overlap). Report the clustering method, k selection and stability (bootstrap/ARI), and
   show where the a-priori and empirical groupings disagree — the disagreements are usually
   the interesting part.

Also build the **channel-similarity / shared-audience network** from `comments.author_channel_id`
overlap and check it against the cached `analysis_network`.

## 6. Analysis families (cover all of them)

**A. Forensic / digit-level**
- Benford first-digit **and second-digit** and first-two-digit tests on view counts, like
  counts, comment counts, subscriber counts, durations — per channel, per group, global.
  Report χ², MAD, and Nigrini's conformity bands, not just an eyeballed bar chart.
- Last-digit uniformity and **round-number clustering** (spikes at multiples of 10/100/1000)
  — the classic fingerprint of manual or rounded reporting.
- Be careful and state it plainly: YouTube **rounds and lags** public counters, and Benford
  applies badly to bounded/truncated quantities. A Benford deviation here is much more
  likely a display-rounding artefact than fraud. Say so explicitly wherever you show one.

**B. Monotonicity and rewritten history**
- `video_stats` counters should be non-decreasing. Find every **decrement**, every
  impossible jump, every flat-then-cliff pattern. Quantify per channel and per week.
  Separate "YouTube purged fake views" from "our collector hiccuped" using `api_calls`.
- Retro-edits: from `video_titles` / `video_descriptions` / `thumbnails`, reconstruct the
  full edit history. Who edits titles after publish, how often, how long after, and does
  the edit coincide with a velocity changepoint? Same for thumbnail swaps (phash distance
  between successive thumbnails).
- `channel_stats`: subscriber-count reversals, suspicious step changes, sub/view divergence.

**C. Time series / dynamics**
- View velocity and acceleration (Savitzky–Golay), attention half-life, decay-law fits.
- Changepoint detection (`ruptures`, PELT/BinSeg) on every reasonably-sampled video; then
  ask what co-occurred at the changepoint (title edit, thumbnail swap, variant rotation,
  a spike on a sibling channel, an external event).
- Periodicity: upload cadence, weekday/hour effects, seasonality; autocorrelation/periodogram.
- Survival analysis of "time to N views" per channel/group.

**D. Correlation vs causation — and keep them apart**
- Full rank-correlation matrices (Spearman + Kendall) with **FDR correction** across the whole
  battery of tests. Report effect sizes and confidence intervals, never bare p-values.
- **Partial correlations** controlling for the obvious confounders: video age, duration,
  channel, publish hour, channel size. Show at least one case where a headline correlation
  collapses once you control for age or channel — that pattern almost certainly exists here
  and it's the most valuable teaching example in the whole dataset.
- Where a causal claim is tempting, do the work: `video_variants` (the A/B title+thumbnail
  bundles) is a genuine natural experiment — estimate uplift with CIs, not just a winner
  label. Consider Granger tests on cross-channel view series, interrupted-time-series around
  title edits, and difference-in-differences across channel groups.
- **Every causal statement must be labelled** as one of: randomised/quasi-experimental,
  observational-with-controls, or speculative. No exceptions.
- Remember the house rule: A/B winners are decided by the **audience** (clicks, watch time),
  YouTube only adjusts distribution — phrase variant findings accordingly.

**E. Anomaly / suspicious activity**
- Engagement ratio outliers (likes/views, comments/views, replies/comments) — robust z-scores
  within channel and within size bracket, not global.
- Comment forensics: burst timing (many comments in seconds), duplicate/near-duplicate text,
  accounts commenting across implausibly many channels, accounts with a single lifetime
  comment, like-count distributions on comments, emoji-only/short-text share, posting-hour
  fingerprints suggesting automation.
- Video-level: views arriving while the video is unlisted/unpromoted, view spikes with no
  matching comment/like response (the classic bought-views signature — views up, engagement
  ratio collapses), retention heatmap shapes (`video_heatmap`) that look non-human.
- Sponsor/ad segments (`video_ad_segments`) vs disclosure in descriptions — flag undisclosed
  sponsorship patterns as a *question*, not a verdict.

**F. Text, audio, image**
- Titles: Zipf/Heaps per channel, template mining, clickbait markers, title churn, emoji/caps
  usage over time, vocabulary drift.
- Transcripts: topic models, speaking rate, sponsor-read placement, self-repetition.
- Thumbnails: `thumbnail_features` + phash — brightness/colour/face-area drift over time,
  near-duplicate thumbnail reuse across videos and *across channels*.
- `video_music` and `video_storyboard` for anything structural.

**G. The collector itself**
- `api_calls`: request volume, error rate, latency, throttling, coverage gaps per channel.
  Any finding in A–F that lines up with a collector gap must be marked as such.

## 7. Statistical hygiene (non-negotiable)

- **Provenance on every number and every figure**: source table(s), the actual SQL or script
  path, N, the date range, and the export timestamp. A figure without provenance is a bug.
- No synthetic, simulated, filled-in or illustrative data. Ever. If something can't be
  computed, say it can't and why.
- Correct for multiple comparisons (Benjamini–Hochberg) across the whole test battery, and
  report how many tests were run.
- Minimum-N guards: don't report a per-channel Benford test on 40 videos as if it means
  something. State the power you actually have.
- Every anomaly gets at least one **innocent explanation** considered in writing (collector
  outage, API rounding, a viral external link, a re-upload, a Shorts shelf, a pinned comment).
  These are real, identifiable people and channels: frame findings as *anomalies with
  hypotheses*, with confidence levels, never as accusations. The word "fraud" only appears
  next to evidence that survives an adversarial read.
- Keep a running `FINDINGS.md` ranked by (strength of evidence × how surprising), and a
  separate `DEAD_ENDS.md` — things you tested that came back null are valuable and prevent
  re-testing them later.

## 8. Diagrams — variety is a requirement

Dark, plain, sysadmin-tool aesthetic matching the dashboard: no gradients, no emoji, no
decorative styling, readable monospace-ish labels, every axis labelled with units. High-DPI
PNG plus SVG where it makes sense.

Deliberately reach past the default line/bar/scatter. Use, at minimum, a broad spread across:
ridgeline/joyplot, violin + beeswarm, hexbin, 2-D density contour, Lorenz curve, CCDF on
log-log, Q–Q and P–P plots, Bland–Altman, funnel plot (effect vs N), forest plot of effects
with CIs, waterfall, slope/bump chart, streamgraph, calendar heatmap, horizon chart,
small-multiples grid, radar only where genuinely justified, Sankey/alluvial, chord diagram,
arc diagram, force-directed and matrix views of the same network, dendrogram + clustermap,
treemap, marimekko, waffle, sunburst, parallel coordinates, Andrews curves, RadViz, PCA/UMAP
biplot, recurrence plot, lag plot, autocorrelation and periodogram, control chart (CUSUM /
EWMA — ideal for counter manipulation), survival (Kaplan–Meier) curves, raincloud,
bullet chart, dot-and-whisker, hypsometric/step-ECDF, phase-space (velocity vs views),
spiral/polar time plot for upload rhythm, mosaic plot for categorical cross-tabs.

Match the chart to the claim — an exotic chart that obscures the point is worse than a bar
chart. Load the `dataviz` skill before writing chart code. Build contact-sheet galleries so
the whole set can be skimmed.

## 9. Output layout

Create `analysis/audit-<YYYY-MM-DD>/` and fill it:

```
README.md                 entry point: how it was produced, how to re-run, what's inside
DATA_DICTIONARY.md        every table: rows, range, nulls, cardinality, known gaps
METHODS.md                every statistical method, assumptions, why it fits here
FINDINGS.md               ranked findings; each with evidence, confidence, alternatives
DEAD_ENDS.md              tested, came back null
global/                   corpus-wide report + figures
groups/<group>/           one report + figures per channel group, incl. group definition
channels/<handle>/        one report + figures per tracked channel (~23)
forensics/                Benford, digit tests, monotonicity, bot signals, CUSUM
figures/                  all PNG/SVG, flat, with a manifest
manifest.csv              figure file → title → source tables → script → SQL → N → date range
sql/                      every query, runnable as-is
scripts/                  every script, deterministic, re-runnable end to end
data-snapshot/            the export manifest + checksums (not the raw CSVs if huge)
```

Reports in English; keep quoted German titles/comments verbatim. Where a finding is
kiosk-worthy, add a short German one-paragraph version at the end of that section.

## 10. Working method

1. **Recon pass first** (single agent): pull the fresh export, build the data dictionary and
   freshness report, define the channel groups. Everything downstream depends on this, so
   don't parallelise ahead of it.
2. **Write a plan** to `analysis/audit-<date>/PLAN.md` listing the concrete analyses per
   family and level. Pre-registering it keeps the whole thing from turning into p-hacking.
3. **Fan out subagents** — one per analysis family (§6 A–G), plus a batch of per-channel
   agents, plus a per-group batch. Give each agent: the export path, the venv path, the
   output subfolder, the provenance rules from §7, and the viz rules from §8. Each agent
   returns a short report + figure files + its SQL/scripts; no agent writes outside its
   own subfolder.
4. **Cross-check pass**: a fresh adversarial agent re-derives the top findings from raw data
   and tries to kill them. Anything that doesn't survive gets demoted or moved to DEAD_ENDS.
5. **Synthesis**: assemble FINDINGS.md, build the galleries, verify `manifest.csv` covers
   every figure, confirm every script re-runs from a clean checkout.
6. Commit to `main` with plain messages, no co-author lines. Large intermediates stay out of
   git — check `.gitignore` before adding the folder.

## 11. Done means

- Every table in §3 appears in the data dictionary and in at least one analysis or is
  explicitly justified as uninformative.
- All three aggregation levels covered: every tracked channel, every defined group, global.
- All seven families in §6 covered.
- Every figure is in `manifest.csv` with its source, query and N.
- Every finding carries a confidence level and at least one alternative explanation.
- The whole thing re-runs from the scripts folder against a fresh export with one command.
- Report honestly at the end: what you could not compute, what the data can't answer, and
  which findings are weakest. A tidy report that overclaims is a failure; a messy one that
  is right is not.
