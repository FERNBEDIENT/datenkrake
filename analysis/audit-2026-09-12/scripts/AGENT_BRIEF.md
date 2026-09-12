# Agent brief — Datenkrake audit 2026-09-12

Read this first. It is the contract every audit agent works under. Read `../PLAN.md`
too — it is pre-registered and you are executing it, not redesigning it.

## Environment

* Python: `.venv-analysis/Scripts/python.exe` from the repo root
  (`C:\Users\info\Downloads\smart home dataminig`). Installed (exact versions in
  `data-snapshot/venv-freeze.txt`): numpy 2.4.6, scipy 1.17.1, **pandas 3.0.5**,
  matplotlib 3.11.2, networkx 3.6.1, scikit-learn 1.9.1, statsmodels 0.15.0,
  psycopg 3.3.5, pillow 12.3.0, ImageHash 4.3.2, ruptures 1.1.10, pyarrow 25.0.1,
  squarify 0.4.5. Note pandas 3.x: `df.append` is long gone, `groupby(...).apply` no
  longer passes the grouping columns, and copy-on-write is the only mode — write
  `df.loc[...] = ...`, never chained assignment.
  **Do not pip-install anything else** without saying so in your report;
  if you truly need a package, implement it yourself instead (KM curves, Sankey, chord,
  mosaic, waffle, RadViz, Andrews curves are all short numpy/matplotlib).
* Data: `data/csv-2026-09-12/*.csv.gz` is the authoritative snapshot;
  `data/parquet-2026-09-12/` is a derived read cache that is already built. Load via the
  toolkit, never by hand:

```python
import sys; sys.path.insert(0, r"analysis/audit-2026-09-12/scripts")
import dk
vs = dk.load("video_stats")            # any of the 31 tables
ch = dk.channel_map()                  # channels + a filesystem-safe `slug`
gr = dk.groups()                       # long-form a-priori groups
feat = pd.read_csv(dk.AUDIT/"data-snapshot"/"channel_features.csv")
```

* `dk` also gives you: `dk.fig()`, `dk.grid_fig()`, `dk.save()`, `dk.bh_fdr()`,
  `dk.robust_z()`, `dk.boot_ci()`, `dk.EXPORT_TS`, the colour constants, and the
  registered colormaps `dk.SEQ` (sequential) / `dk.DIVERGING`.
* **The DB is off-limits.** Work only from the snapshot. Do not SSH anywhere, do not
  connect to Postgres, do not re-export.

## Hard rules

1. **Provenance or it does not ship.** Every figure is saved through
   `dk.save(f, name, title=..., tables=[...], script=..., n=..., date_range=...,
   level=..., scope=...)`. That stamps the footer and appends to `manifest.csv`. A figure
   saved with `plt.savefig` directly is a bug.
2. **No synthetic, simulated, illustrative or filled-in data. Ever.** If a number cannot
   be computed, write down that it cannot and why. Placeholder rows, interpolated
   "example" series and made-up channel names are all disqualifying.
3. **Write only inside your assigned output folder** (plus `figures/`, via `dk.save`, and
   `sql/`+`scripts/` for your own files, named with your prefix). Never edit another
   agent's files, never edit `dk.py`, `PLAN.md`, `FINDINGS.md`, `manifest.csv` by hand.
4. **Minimum-N gates** from `PLAN.md` §1 are binding. Print `n too small` rather than
   reporting an underpowered cell.
5. **BH-FDR** (`dk.bh_fdr`) across your family's whole test battery. Report how many
   tests you ran. Effect sizes and CIs, never bare p-values.
6. **Every anomaly gets a written innocent explanation.** Collector outage, API rounding,
   a viral external link, a re-upload, a Shorts shelf, a pinned comment, a rounding step.
   These are real people and real channels: findings are *anomalies with hypotheses and a
   confidence level*, never accusations. The word "fraud" appears only next to evidence
   that survives an adversarial read.
7. **Causal labels are mandatory** on any causal sentence: `[quasi-experimental]`,
   `[observational+controls]`, or `[speculative]`.
8. Reports in English. Quoted German titles, comments and descriptions stay **verbatim**.
9. If a finding is kiosk-worthy (interesting to a lay visitor), end that section with a
   one-paragraph German version. Plain language, no marketing tone.

## Known data constraints — respect these or your numbers are wrong

* **`api_calls` is empty** (0 rows; no code writes it). Collector health only via
  timestamp proxies in `data-snapshot/coverage_*.csv`.
* **Collector blackout 2026-08-07 00:00 → 2026-08-15 14:00 UTC (207 h, 214 samples vs a
  1567/h baseline).** Mask it out of every velocity / changepoint / decrement test. Any
  anomaly inside it is ours until proven otherwise. `data-snapshot/coverage_gaps.csv` has
  all 91 flagged runs; the ramp-up through ~2026-06-08 is the other big one.
* **`video_stats.comments` is 100% NULL** by design. Comment counts come from
  `comments_meta.total_fetched` or `comments` row counts — those are *our fetch coverage*,
  not YouTube's counter. Never present them as YouTube's comment count.
* **`channel_stats.total_views` is 100% NULL.** No sub/view divergence from that column.
* **`channels.country` and `channels.created_at` are 100% NULL.** No geography grouping.
* **`videos.duration_s` is 32.5% NULL, and the missingness is structural, not random.**
  It is NULL for **0 of 14,760 non-Shorts** and for **7,279 of 7,650 Shorts (95.2%)** — the
  NULL effectively *is* the Shorts flag. So n=15,131 usable is not a random 67.5%
  subsample; it is very nearly "long-form only" (371 Shorts survive). Dropping NULL
  durations silently drops the Shorts, which have different view/like/comment dynamics —
  say so in any duration-conditioned result.
* **`video_stats.likes` is 4.5% NULL** — `/next` fetch failures, not zero likes.
* **YouTube rounds and lags public counters**: view counts are truncated, subscriber
  counts are shown to ~3 significant figures. This breaks Benford and last-digit
  uniformity *by construction* and creates apparent "reversals" of one rounding step.
  Say so wherever you show such a test.
* Polling is tiered: hot ≤48 h → 5 min, warm ≤30 d → 1 h, cool ≤180 d → 6 h, cold → 24 h
  (`videos.tier`). Sampling density is therefore a function of video age, which is a
  confounder in every "older videos look smoother" observation.
* 47 channels entered tracking in 8 waves (`grp_cohort`); archive videos were backfilled
  at onboarding, so `first_seen_at` is not publication time.

## Figure rules

Dark, plain, sysadmin-tool aesthetic — `dk.py` already sets it. No gradients, no emoji, no
decorative styling. Every axis labelled **with units**. High-DPI PNG; add `svg=True` for
figures worth vectorising.

* Categorical colour: `dk.SERIES` in fixed order, never cycled. For scatter/bubble/small
  multiples use only `dk.SERIES_ALLPAIRS` (3 hues — that subset is validated all-pairs for
  colour-vision deficiency); fold everything else into `dk.NEUTRAL` or facet it.
* **Never colour-code 47 channels.** Small multiples, a sequential ramp on an ordered
  quantity, or top-k + "Other".
* One y-axis per panel. Never a dual-axis chart.
* Sequential = `dk.SEQ` (one hue, light→dark). Diverging = `dk.DIVERGING` (two hues,
  neutral midpoint). Never a rainbow.
* `dk.GOOD/WARN/SERIOUS/CRITICAL` are reserved for status and never reused as series 4.
* ≥2 series ⇒ a legend is always present; ≤4 series also get direct labels.
* Match the chart to the claim. An exotic chart that obscures the point is worse than a
  bar chart — but reach past the defaults where the data supports it. `PLAN.md` §4 lists
  which exotic forms your family is expected to deliver.
* Render and **look at** your figures before declaring done: check for label collisions,
  clipping, empty panels, and unreadable tick density.

## Deliverables

1. A markdown report in your output folder (`README.md` unless told otherwise).
2. Your scripts in `scripts/`, prefixed with your number, deterministic and re-runnable
   end to end from a clean checkout (`python scripts/NN_name.py`). Seed every RNG.
3. Any SQL you wrote in `sql/` (queries against the live DB are *not* part of this audit,
   but if you express logic as SQL for documentation, put it there and mark it as such).
4. A `findings.md` in your folder: ranked list, each entry with evidence (figure + table +
   N), a confidence level (high / medium / low / speculative), and at least one
   alternative explanation. The synthesis pass merges these into the top-level
   `FINDINGS.md`.
5. A `dead_ends.md` in your folder: what you tested that came back null. These are
   valuable — they stop the next person re-running them.

Your final message back must be a short report: what you found (top 5, ranked), what you
could not compute and why, the figure count, and the number of tests you ran. Keep it
under ~600 words; the files carry the detail.
