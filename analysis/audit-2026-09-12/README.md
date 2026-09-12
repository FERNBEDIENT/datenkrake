# Datenkrake database audit — 2026-09-12

A complete, adversarial, statistically honest audit of the whole Datenkrake Postgres
database: 31 tables, 5,793,356 rows, 47 German smart-home/tech YouTube channels,
22,410 videos, at three levels of aggregation (global, channel group, individual channel)
across seven analysis families.

**Snapshot**: `data/csv-2026-09-12/` — export timestamp (DB clock)
**`2026-09-12 13:44:47.079252+00`**. Every number and every figure in this folder traces
back to that snapshot; nothing was computed against the live database after it.

---

## Start here

| If you want | Read |
|---|---|
| The ranked findings | [FINDINGS.md](FINDINGS.md) |
| What came back null (so you don't retest it) | [DEAD_ENDS.md](DEAD_ENDS.md) |
| What the data is and what it cannot say | [DATA_DICTIONARY.md](DATA_DICTIONARY.md) |
| Why each method was chosen, and its assumptions | [METHODS.md](METHODS.md) |
| The structural picture everything rests on | [global/README.md](global/README.md) |
| What was pre-registered before any analysis ran | [PLAN.md](PLAN.md) |
| Bugs found in this audit's **own** tooling, and what they changed | [CORRECTIONS.md](CORRECTIONS.md) |
| The kiosk-worthy findings, in plain German | [KIOSK_DE.md](KIOSK_DE.md) |
| To skim every figure | [figures/README.md](figures/README.md) |
| Provenance for a specific figure | [manifest.csv](manifest.csv) |

## Read this before trusting any number in here

Four properties of this database decide what it can and cannot answer. They are argued in
full in [METHODS.md](METHODS.md) §0 and §11; in short:

1. **The archive is 18 years deep; the observation window is 110 days.** 20,041 of 22,410
   videos (89%) were published before tracking began and were discovered by the onboarding
   backfill. For those we hold a current counter reading and know nothing about how it got
   there. Only **2,369 videos** have an observed life from publication onward.
2. **Sampling is deliberately non-uniform.** The scheduler polls hot (≤48 h) videos every
   5 minutes and cold ones daily, so sample density is a function of video age. Any
   apparent difference between old and new videos is partly this.
3. **A 207-hour collector blackout, 2026-08-07 00:00 → 2026-08-15 14:00 UTC** (214 samples
   against a 1,567/h baseline). It is masked out of every velocity, changepoint and
   decrement test here. 91 flagged low-coverage runs cover 466 hours, 17.7% of the window.
4. **The source counters are rounded and lagged.** YouTube truncates view counts and
   rounds subscriber counts to ~3 significant figures. This breaks digit-level tests by
   construction — see the standing caveat in `forensics/A-digits/`.

And four things the brief asked for that **this data cannot answer at all**:

* **`api_calls` is empty.** The collector's own telemetry table is declared in
  `packages/db/src/schema.ts` but no code writes it, so "our outage or their behaviour"
  is answered by timestamp proxy throughout, never directly.
* **Exact comment timestamps do not exist.** `comments.published_time_text` is a relative
  string; `first_seen_at` is when *our fetch* saw the comment. Comment-burst timing and
  posting-hour "bot fingerprints" are therefore **not testable** — a burst in
  `first_seen_at` is a burst in our polling.
* **YouTube's comment counter was never collected** (`video_stats.comments` 100% NULL), so
  every comment count here is our own fetch coverage, which is very uneven across channels.
* **Channel total views were never collected** (`channel_stats.total_views` 100% NULL), so
  the classic subscriber-versus-total-views divergence check is unavailable.

## Layout

```
README.md              this file
PLAN.md                pre-registered analysis plan, with deviations recorded
DATA_DICTIONARY.md     31 tables: rows, ranges, null rates, cardinality, known gaps
METHODS.md             every method, its assumptions, and what the data cannot answer
FINDINGS.md            ranked findings: evidence, confidence, alternative explanations
DEAD_ENDS.md           tested, came back null
CORRECTIONS.md         bugs found in this audit's own tooling, and what they changed
KIOSK_DE.md            the kiosk-worthy findings in plain German, one paragraph each
manifest.csv           figure -> title, level, scope, source tables, script, N, range
global/                corpus-wide report
  C-dynamics/            family C: time series, changepoints, survival
  D-causal/              family D: correlation vs causation, A/B uplift
  F1-text/               family F: titles and transcripts
  F2-media/              family F: thumbnails, music, storyboards, heatmaps
  G-collector/           family G: collector health, kiosk, cache-table staleness
groups/                channel groups: a-priori, data-driven, shared-audience network
  <dimension>/<group>/   one report per group
channels/<handle>/     one report per tracked channel (47)
forensics/
  A-digits/              family A: Benford, digit and round-number tests
  B-monotonicity/        family B: decrements, rewritten history, retro-edits
  E-anomaly/             family E: engagement outliers, comment forensics, bot signals
  zero-views-bug/        the poll-stats `?? "0"` defect, written up on its own
  crosscheck/            the adversarial pass: verdicts on 13 attacked sub-claims
figures/               every PNG/SVG, flat, plus contact-sheet galleries and an index
sql/                   queries, runnable as-is
scripts/               every script, deterministic and re-runnable
data-snapshot/         export manifest, checksums, inventory, group definitions
```

### What is and is not in git

Committed: every report, all 557 figures, every script, the SQL, the snapshot manifest and
checksums, and the summary tables that findings rest on — 912 files, ~98 MB.

Deliberately **not** committed, because all of it is regenerated by `run_all.sh`:

* the raw snapshot itself (338 MB of gzipped CSV, under the already-ignored `/data/`),
* the derived Parquet read-cache,
* nine row-level intermediate dumps between 1.5 MB and 43 MB (per-sample decrement lists,
  candidate-pair lists, PCA coordinates). The *summary* tables beside them are the
  evidence and are committed; the row-level dumps are the working material.

Two SVGs were also deleted rather than committed: `b_staircase_lagstep.svg` (20 MB) and
`b_jumps_ceiling_scatter.svg` (6.7 MB) are scatter plots of a million-plus points, where a
vector format produces a file no browser renders usefully. The PNG is the usable artefact
in both cases, and `manifest.csv` only ever indexed the PNG.

## How it was produced

1. **Export.** `scripts/export_snapshot.sh` streams all 31 tables out of the production
   Postgres with a server-side `COPY … TO STDOUT` over SSH, gzipped locally. The session is
   pinned `default_transaction_read_only = on` with a 900 s statement timeout via
   `PGOPTIONS`; nothing is written on the production VM and no disk is consumed there.
   `SHA256SUMS.txt` fixes the bytes.
2. **Recon.** `scripts/00_recon.py` builds the table inventory, the per-column null and
   cardinality stats, the collector-coverage series and gap list, and the six a-priori
   channel-group dimensions. Everything downstream reads its outputs, so it runs alone
   and first.
3. **Pre-registration.** `PLAN.md` was written before any analysis ran, fixing the test
   battery and the minimum-N gates so the multiple-comparison correction has a defensible
   denominator. Deviations are recorded at the bottom of that file with reasons.
4. **Fan-out.** One agent per analysis family, one per channel batch, one for groups — each
   working only inside its own output folder, all sharing `scripts/dk.py` for loading,
   styling and provenance.
5. **Cross-check.** A fresh adversarial pass re-derived the top findings from the raw
   snapshot using deliberately different methods, without reading the producing scripts
   first, and tried to break them. Across 13 attacked sub-claims: **7 SURVIVES, 6 WEAKENED,
   0 BROKEN**. Six findings were demoted and two promoted; the rankings and confidence
   levels in `FINDINGS.md` are post-cross-check, with the verdict stated inline on every
   attacked entry. See [forensics/crosscheck/](forensics/crosscheck/README.md) and
   [verdicts.csv](forensics/crosscheck/verdicts.csv).

   Its single most useful output is a calibration result about this audit: the
   *direction* of every finding held, but six *precision or uniqueness* claims —
   "indistinguishable from zero", "exactly one", "a match", "80% exponential" — did not
   survive an equally defensible alternative method. In this data, the sign of an effect is
   far more robust than its magnitude.
6. **Verify.** `scripts/99_verify.py` fails the build if a figure is missing from the
   manifest, a manifest row lacks provenance or names a script that does not exist, a
   table is undocumented, an aggregation level is incomplete, or a family report is absent.

## How to re-run it

```bash
# Offline, from the existing snapshot (no production access needed):
bash analysis/audit-2026-09-12/scripts/run_all.sh

# Or pull a fresh read-only snapshot from production first:
bash analysis/audit-2026-09-12/scripts/run_all.sh --export
```

Environment, pinned in `data-snapshot/requirements.txt` (exact `pip freeze`) and
`data-snapshot/venv-freeze.txt`:

```bash
py -3.11 -m venv .venv-analysis
.venv-analysis/Scripts/python -m pip install -U pip
.venv-analysis/Scripts/pip install -r analysis/audit-2026-09-12/data-snapshot/requirements.txt
```

Key versions: Python 3.11.9, numpy 2.4.6, scipy 1.17.1, pandas 3.0.5, matplotlib 3.11.2,
networkx 3.6.1, scikit-learn 1.9.1, statsmodels 0.15.0, ruptures 1.1.10, pyarrow 25.0.1,
ImageHash 4.3.2, squarify 0.4.5. Nothing else was installed; `lifelines`, `umap-learn`,
`wordcloud` and `sentence-transformers` were considered and rejected as cost without
benefit at this corpus size (Kaplan–Meier is implemented directly in numpy; PCA and t-SNE
from scikit-learn cover the embedding maps).

A fresh export changes the snapshot date. Point `SNAP_DATE` at it and update
`SNAPSHOT_DATE` in `scripts/dk.py`, or the scripts will keep reading the old snapshot.

## Rules this audit held itself to

* **Provenance on every figure.** `dk.save()` refuses to write a figure without its source
  tables, producing script, N and date range; it stamps them into the PNG footer and
  appends a row to `manifest.csv`. `99_verify.py` fails on any gap.
* **No synthetic, simulated, interpolated or illustrative data anywhere.** Where a
  quantity could not be computed, the report says so and why.
* **Minimum-N gates fixed in advance** (`PLAN.md` §1). Below gate, the report prints
  `n too small (n=…)` rather than dropping the cell silently — the absence is information.
* **Benjamini–Hochberg at q = 0.05** across each family's pre-registered battery, with the
  test count reported. Effect sizes with confidence intervals throughout; no bare p-values.
* **Every anomaly carries at least one written innocent explanation** and a confidence
  level. These are real, identifiable people and channels: findings are phrased as
  anomalies with hypotheses, never as accusations. The word "fraud" appears only next to
  evidence that survived the adversarial cross-check.
* **Causal claims are labelled** `[quasi-experimental]`, `[observational+controls]` or
  `[speculative]`, without exception.
* **A/B results credit the audience.** A title+thumbnail bundle wins because viewers
  clicked and watched it; YouTube only adjusts distribution afterwards.

## Relationship to prior art

`apps/api/src/stats.ts` already computes Gini/Lorenz, Pareto, Benford, Zipf, Heaps, a
Spearman matrix, bimodality, Shannon entropy, the Hill tail index, CCDFs, log/linear
histograms, a publishing heatmap and a SPLOM — all **cross-sectional and corpus-wide**.
`analysis/db_plots*.py` produced 30 figures along the same lines. This audit does not
re-render those. Where it revisits one, it does so split by channel and by channel group,
or with something the original lacked — confidence intervals, a significance test, or time
resolution. Each family report has a short "what is new versus prior art" note.
