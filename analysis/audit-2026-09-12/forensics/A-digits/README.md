# Family A -- Forensic / digit-level tests

PLAN.md Sec 2, family A. Script: `scripts/10_digits.py` (single script, deterministic,
seed `20260912`). Figures: `figures/a_*.png`. Tables: `tables/*.csv`.

## Corrections (2026-09-12, post-hoc)

The coordinator found a bug in the shared loader (`scripts/dk.py`): Postgres `COPY ...
CSV` trims trailing zeros from fractional-second timestamps, so `timestamptz` columns hold
a mix of shapes (`...11.833+00`, `...11.83+00`, `...11.8+00`, bare `...11+00`); pandas
inferred one format from the first value and silently coerced every bare-second timestamp
to `NaT` (3,592 rows in `video_stats`, 859 in `channel_stats`). Because `NaT` sorts last,
every "sort by `observed_at`, take the last row" aggregation could pick the wrong row.
Fixed upstream with `format="ISO8601"`; the Parquet cache was rebuilt.

**We re-ran the whole family-A pipeline on the corrected snapshot and diffed every table
and figure against the pre-fix versions.** What actually changed, verified rather than
assumed:

- **`views` and `likes`** (the two quantities built by "last-observed value per video" --
  exactly the operation the bug could corrupt): global usable-n went from 22,298 to 22,315
  for views (+17) and 21,759 to 21,772 for likes (+13). Global first-digit MAD moved from
  0.0051 to 0.0049 (views) and 0.0048 to 0.0049 (likes) -- both stayed inside Nigrini's
  *close conformity* band before and after, so the headline global reading is unchanged.
  At channel and group level, 28 of the 847 gated test cells (3.3%) flipped conformity
  band; all 28 are borderline cells that moved one band in either direction (e.g.
  `marginal`->`acceptable` or the reverse) except two `subscribers`/`grp_size` group cells
  that crossed the n>=300 gate itself (see below) -- consistent with a small, localised
  reshuffle of which row counts as "latest," not a systematic shift. Full diff:
  `tables/digit_battery.csv` before/after comparison, reproduced in `findings.md`
  Finding 1.
- **`subscribers` (pooled distinct values, the quantity used for the Benford tests and for
  the flagship digit-distinctness figure) did not change at all** --
  `tables/subscriber_digit_distinctness.csv` is byte-identical before and after, and the
  global/channel Benford numbers for `subscribers` are identical to full displayed
  precision. This was not a coincidence: PLAN.md item 1 has us pool *every distinct
  subscriber value ever observed per channel* (`cs[["channel_id","subscribers"]]
  .drop_duplicates()`), not the time-sorted "latest" value, so the corrupted
  `observed_at` column was never read by this part of the pipeline. Verified directly:
  after the fix, 0 `NaT` remain in `video_stats.observed_at` / `channel_stats.observed_at`,
  and the coordinator's four example corrected values
  (TippsTestsNews 308,000->395,000, smarthomefox9323 99,700->129,000, carstensworld
  1,250->2,280, FERN.BEDIENT 9->99) are all present exactly as stated in the corrected
  `channel_stats` snapshot.
- **What *did* move because of subscribers, indirectly**: the a-priori `grp_size` bucket
  (`data-snapshot/channel_features.csv`, owned by `00_recon.py`, not this script) *is*
  built from a time-sorted "latest subscriber count," and that recon output was
  regenerated with the fix. smarthomefox9323's corrected 129,000 subscribers crosses the
  100k `grp_size` boundary (was bucketed under `size_30k_100k` at the old, wrong 99,700),
  which moves `grp_size=size_30k_100k` from n=357 to n=260 (now below the 300 gate,
  printed `n too small`) and `grp_size=size_over100k` from n=201 to n=373 (now above gate,
  newly testable, first-digit MAD=0.101, nonconformity -- consistent with Finding 2's
  rounding story, not a new phenomenon). This is the only *structural* (gate-crossing)
  change in the whole family.
- **`duration_s` and `comment_likes`** (neither depends on `video_stats`/`channel_stats`
  timestamps at all) are **byte-identical** before and after, at every level, to full
  displayed precision -- confirmed by diff, exactly as expected for quantities the bug
  cannot touch. This is a clean negative control: if these had moved, something else would
  have been wrong.
- **Per-channel subscriber Benford gate**: still fails for all 47 channels after the fix
  (max distinct values per channel is still 243, gate is 300) -- `dead_ends.md`'s claim is
  unchanged and re-verified on corrected data.
- **One dead-end note was factually wrong and is corrected**: `views` round-number
  clustering at multiples of 10,000 previously showed 0 exact-multiple occurrences among
  n=7,133 eligible videos; on corrected data (n=7,187) there is exactly 1 occurrence,
  excess-vs-neighbourhood 1.39x, p=0.51 (not significant). The substantive conclusion
  (views show no round-number clustering, unlike subscribers) is unchanged, but the old
  "zero occurrences" framing in `dead_ends.md` has been rewritten to match.
- **Conclusions**: every top-5 finding below survives on corrected data. No quantity
  changed conformity band at the global level. The only structural change (the two
  `grp_size` subscriber cells crossing the n-gate) *strengthens* rather than undermines
  Finding 2, since the newly-testable `size_over100k` bucket is nonconformity for exactly
  the rounding reason already documented.

All figures were regenerated from the corrected data before this report was finalised.

## Read this before any number below

**YouTube truncates public view counts and rounds subscriber counts to roughly 3
significant figures.** Both operations mechanically destroy digit-level conformity to
Benford's law: truncation removes the low-order digits of views, and 3-sig-fig rounding
forces the 4th+ digit of a subscriber count to be exactly zero above a few hundred. A
Benford or last-digit deviation found here is far more likely to be a *display-rounding
artefact* than evidence of manipulation, and every figure and every table row in this
family repeats that caveat in its footer. **Nothing in this report should be read as
evidence of fraud.** Where a deviation is real and not rounding, we say so and name the
actual mechanism (content-length preference, small-sample skew, etc.) -- see Finding 3.

## What was run (PLAN.md Sec 2 family A, items 1-5)

1. First-digit, second-digit and first-two-digit Benford on five quantities: last-observed
   `video_stats.views` per video, last-observed `video_stats.likes` per video,
   `channel_stats.subscribers` (distinct values per channel, pooled), `videos.duration_s`,
   `comments.like_count` (already a last-observed snapshot per comment; see `comments_meta`
   / `observation_n`).
2. Last-digit uniformity (chi2 on 0-9) on views, likes, subscribers, comment likes
   (`duration_s` excluded per the task's own item-4 wording -- it isn't a counter YouTube
   displays or rounds).
3. Round-number clustering at multiples of 10/100/1000/10000, global level, same four
   quantities, measured against a **neighbourhood baseline** (mean mass of the other
   residues mod *m*, not a flat 1/*m* assumption).
4. All of the above at **three levels**: global, all six a-priori group dimensions from
   `dk.groups()`, and per-channel. The `n >= 300` gate from PLAN.md Sec 1 is applied to
   both channel *and* group cells (the plan only mandates it for channel; extending it to
   group cells is a self-imposed consistency choice, noted here as a documented addition,
   not a plan deviation).
5. Subscriber digit-distinctness by magnitude: fraction of distinct
   `channel_stats.subscribers` values that are exact multiples of 10/100/1000, in seven
   magnitude bins -- the direct test of the 3-sig-fig rounding hypothesis.

**Test battery**: 1,425 (quantity x kind x level-cell) attempts; 847 actually ran the
n-gate, 578 came back `n too small` and are printed as such in `tables/digit_battery.csv`
rather than silently dropped. Plus 16 round-number-clustering attempts, 13 ran (3
`n too small`). **860 total hypothesis tests entered one combined BH-FDR correction**
(`dk.bh_fdr`, q=0.05, run once across both the digit battery and the round-number battery
together -- see `apply_combined_bh_fdr()` in the script): 589 of 847 gated digit-tests and
7 of 13 round-number tests reject at q<=0.05. The digit-test rejection rate is expected and
largely uninformative on its own (see Finding 1) -- band/MAD is what carries the
interpretation; q-values are reported alongside for completeness in
`tables/digit_battery.csv` and `tables/round_number_clustering.csv`.

## MAD conformity bands used, and their citation

Nigrini (2012), *Benford's Law: Applications for Forensic Accounting, Auditing, and Fraud
Detection*, table 7.1. The exact numeric boundaries were cross-checked two ways: (a) the
task's own stated first-digit bands (close <=0.006, acceptable <=0.012, marginal <=0.015,
nonconformity >0.015), and (b) the `benford.analysis` R package
(Cinelli, `github.com/carloscinelli/benford.analysis`,
`R/internal.functions-new-code-2.R`, function `MAD.conformity`), which encodes Nigrini's
table as `c(0.000, 0.006, 0.012, 0.015)` for first digit, `c(0.000, 0.0012, 0.0018,
0.0022)` for first-two digits, and `c(0.000, 0.008, 0.010, 0.011)` for second digit; this
matches Cerqueti & Lupi (2022), "Severe Testing of Benford's Law" (arXiv:2202.05237),
which reproduces the first-digit and first-two-digit boundaries verbatim from Nigrini
(2012, p.160). **There is no published Nigrini MAD band for a plain last-digit uniformity
test** -- it isn't one of Nigrini's three digit-position tests -- so `last_digit` results
report chi2/MAD unbanded.

| test | close | acceptable | marginal | nonconformity |
|---|---|---|---|---|
| first digit (k=9) | <=0.006 | <=0.012 | <=0.015 | >0.015 |
| second digit (k=10) | <=0.008 | <=0.010 | <=0.011 | >0.011 |
| first-two digits (k=90) | <=0.0012 | <=0.0018 | <=0.0022 | >0.0022 |

Cerqueti & Lupi (2022) is also where Finding 1 below comes from: they show formally that
Nigrini's chi2/p-value has the textbook "large-n excess power" problem and that MAD (which
is asymptotically informative about effect size, not just significance) is the correct
primary statistic -- exactly the pattern seen in `tables/global_summary.csv`.

## Figures (7, all via `dk.save`; what's new vs `analysis/plots/db_e2_benford.png`)

The prior art (`db_e2_benford.png`, from `analysis/db_plots_extra.py`) is one global bar
chart of observed-vs-expected first-digit frequency for views, with a single chi2 number.
Every figure here is either a different chart form or a different level of analysis; none
re-renders it.

1. **`a_mantissa_qqpp.png`** -- mandatory Q-Q and P-P plots, 5 quantities x 2 panels.
   Q-Q: sorted `frac(log10(x))` per observation vs Uniform(0,1) theoretical quantiles (a
   continuous, per-observation view -- this is what a Benford Q-Q plot standardly means,
   since Benford-conformity <=> the log-mantissa is uniform). P-P: Benford's theoretical
   cumulative first-digit probability vs the observed cumulative probability (a coarse,
   9-point categorical comparison). The two are deliberately different resolutions of the
   same claim: the Q-Q panel is where the rounding staircase is visible directly (see
   comment_likes and subscribers panels -- flat plateaus are literal evidence of repeated,
   identical rounded values).
2. **`a_channel_first_digit_smallmult.png`** -- small-multiples grid, one panel per
   qualifying channel (25/47 at n>=300 on views), observed-minus-Benford deviation per
   digit.
3. **`a_channel_mad_forest.png`** -- forest / dot-and-whisker plot, per-channel first-digit
   MAD with a 500-resample bootstrap 95% CI, Nigrini's three band boundaries drawn as
   vertical guide lines. Two panels: views, likes.
4. **`a_lastdigit_ecdf.png`** -- step-ECDF of the last digit vs the discrete-uniform
   reference, small multiples across views/likes/subscribers/comment_likes.
5. **`a_round_number_clustering.png`** -- grouped bar chart (log y), excess ratio
   (observed / neighbourhood-baseline) at multiples of 10/100/1000/10000.
6. **`a_subscriber_digit_distinctness.png`** -- the flagship figure for item 5: fraction of
   distinct subscriber values that are exact multiples of 10/100/1000, by magnitude bin.
7. **`a_mad_heatmap_groups.png`** -- first-digit MAD, all six a-priori group dimensions x
   five quantities, sequential colormap, n>=300 gate (cells below gate marked n/a).

## Top findings (ranked; full list with confidence and alternatives in `findings.md`)

1. **The large-n / "excess power" trap is real here and would mislead a p-value-only
   reading.** Global first-digit chi2 for views rejects at p=8.2e-10 (n=22,315) despite
   MAD=0.0049, solidly inside Nigrini's *close conformity* band. This is the textbook
   pattern from Cerqueti & Lupi (2022): with tens of thousands of observations, chi2 has
   enough power to detect deviations too small to matter. MAD (and the conformity band) is
   the number that should be quoted, not the p-value. Confidence: high.
2. **Subscriber counts show the clearest, cleanest rounding signature in the whole
   family.** `frac_mult_10` jumps from ~8-10% to 100% once subscriber counts pass 1,000;
   `frac_mult_100` jumps to 100% once they pass 10,000; `frac_mult_1000` jumps to 100% once
   they pass 100,000 (`tables/subscriber_digit_distinctness.csv`,
   `a_subscriber_digit_distinctness.png`). That is exactly YouTube's documented ~3
   significant-figure subscriber display: round to the nearest 10 below 1k, nearest 100
   below 10k, nearest 1000 below 100k, and so on. Round-number excess at multiples of 1000
   is 53x-327x the neighbourhood baseline (`a_round_number_clustering.png`,
   `tables/round_number_clustering.csv`). This is *display rounding*, not fraud, and is
   the reason every per-channel subscriber Benford cell in the whole battery is `n too
   small` (see `dead_ends.md`). Confidence: high.
   **German (kiosk-worthy):** Die Abonnentenzahlen, die YouTube offentlich anzeigt, sind
   grundsatzlich gerundet -- auf etwa drei signifikante Stellen. Ab 1.000 Abonnenten wird
   auf Zehner gerundet, ab 10.000 auf Hunderter, ab 100.000 auf Tausender. Genau dieses
   Rundungsmuster zeigt sich messerscharf in den Daten. Wenn eine Zahl "krumm" aussehen
   wurde (z. B. 14.273), wurde sie also gar nicht erst so erfasst -- YouTube selbst zeigt
   sie schon gerundet an. Das hat nichts mit Manipulation zu tun, sondern ist ganz normales
   Anzeigeverhalten der Plattform.
3. **Not every deviation is rounding -- `duration_s` shows a genuinely different
   mechanism.** First-digit MAD=0.027 (nonconformity), driven by digit 2 being
   *under*-represented (-7.2pp) and digits 5-9 *over*-represented (up to +3.4pp on digit
   6). Median duration is 657s (~11 min) and 55% of durations fall in the 300-999s band --
   this is a content-length preference (a common long-form "sweet spot" runtime and,
   separately, a Shorts floor near 60s), not a YouTube display artefact: `duration_s` is
   stored to the exact second, nothing truncates or rounds it. This is the one quantity in
   the family where the standard rounding caveat does *not* apply, and we say so explicitly
   rather than reusing the same explanation everywhere. Confidence: medium (mechanism
   plausible and consistent with the digit pattern, but not independently verified against
   editorial intent).
4. **`comment_likes` and (to a lesser extent) `likes` fail second-digit and
   first-two-digit tests for a *third*, distinct reason: most values are too small to have
   a second significant digit at all.** Median comment like count among positive values is
   1; 60.7% of likes are <100 and 20.0% are <10. Under the standard mantissa definition of
   "second digit" (7 -> 7.000... -> second digit 0), any single-digit count contributes a
   trailing zero. Observed second-digit-0 share for likes is 29.9% against an expected
   12.0% (+18.0pp) -- overwhelmingly the single-digit-count effect, not rounding.
   `comment_likes` first-digit MAD=0.080 (nonconformity) at n=312,046 for the same reason,
   amplified by its even smaller typical magnitude. This is a *sample-composition* problem
   (small counting numbers structurally can't populate second/third digit positions), an
   important variant of the "Benford applies badly to bounded/truncated quantities" caveat
   that we hadn't fully anticipated going in. Confidence: high.
5. **Every one of the 38 channels with enough comment-like data (n>=300) individually
   lands in `nonconformity` on first-digit comment_likes -- a perfectly uniform result
   across channels is itself informative.** If this were channel-specific manipulation
   we'd expect heterogeneity (some channels close, some not); instead it is a
   corpus-wide, mechanism-level effect (Finding 4's small-magnitude problem), consistent
   across every channel regardless of size, format or sponsor status
   (`tables/digit_battery.csv`, filter `level=channel, quantity=comment_likes,
   kind=first`). Confidence: high.

## Files

- `scripts/10_digits.py` -- the whole family A pipeline, re-runnable end to end.
- `tables/digit_battery.csv` -- full battery (1,425 rows incl. `n too small`), with `bh_q`
  and `bh_reject_q05` columns.
- `tables/round_number_clustering.csv`, `tables/subscriber_digit_distinctness.csv`,
  `tables/global_summary.csv`.
- `figures/a_*.png` (7 figures), all in `manifest.csv` via `dk.save`.
- `findings.md`, `dead_ends.md` (this folder).
