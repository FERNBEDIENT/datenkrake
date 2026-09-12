# Family A findings (ranked by evidence x surprise)

Standing caveat for every entry below: YouTube truncates view counts and rounds
subscriber counts to ~3 significant figures. Unless an entry names a different mechanism
explicitly, rounding/truncation is the default and most likely explanation for any
digit-level deviation shown here. None of these are evidence of fraud.

**Post-hoc correction note**: this file was regenerated after the coordinator fixed a
timestamp-parsing bug in `scripts/dk.py` (bare-second timestamps were silently coerced to
`NaT`, corrupting some "sort by observed_at, take the last row" aggregations -- see
`README.md`'s Corrections section for the full account). All numbers below are from the
corrected re-run. Only `views` and `likes` numbers moved (both by less than one part in a
thousand of MAD, no global band changed); `duration_s`, `comment_likes` and the pooled
`subscribers` set are byte-identical to the pre-fix version.

---

### 1. Large-n excess power makes chi2/p-values misleading on their own; MAD is the number that matters

- **Evidence**: global first-digit test, views: n=22,315, chi2=58.8, p=8.2e-10,
  **MAD=0.0049 (close conformity)**. `tables/global_summary.csv` row 0;
  `a_mantissa_qqpp.png` top-right panel (P-P sits almost on the diagonal).
- **Confidence**: high.
- **Alternative explanation considered and rejected**: that the low p-value itself
  indicates a real deviation worth flagging. Rejected because Cerqueti and Lupi (2022,
  arXiv:2202.05237) show formally that Pearson's chi2 for Benford conformity has power
  that grows with n regardless of effect size, and that Nigrini's own MAD criterion exists
  specifically to separate "detectable" from "substantive." At n=22,315 even a
  practically-irrelevant deviation clears conventional significance thresholds.

### 2. Subscriber counts carry a clean, magnitude-dependent 3-significant-figure rounding signature

- **Evidence**: `frac_mult_10` = 100% for all magnitude bins >=1,000; `frac_mult_100` =
  100% for all bins >=10,000; `frac_mult_1000` = 100% for the >=100,000 bin.
  `tables/subscriber_digit_distinctness.csv` (n=1,674 distinct subscriber values across 47
  channels); `a_subscriber_digit_distinctness.png`. Round-number excess vs neighbourhood
  baseline: 53x at multiples of 10, 134x at 100, 267x at 1,000, 327x at 10,000
  (`tables/round_number_clustering.csv`; `a_round_number_clustering.png`).
- **Confidence**: high.
- **Alternative explanation considered and rejected**: that channels genuinely tend to
  gain subscribers in round increments (milestone celebrations, or bot-driven round-number
  targets). Rejected as primary explanation because the fraction of round values rises in
  lockstep with magnitude at exactly the thresholds YouTube is documented to round at
  (10 -> 100 -> 1,000 as counts cross 1k -> 10k -> 100k), which milestone-seeking
  behaviour would not produce as a clean step function tied to those specific thresholds.
- **Structural consequence**: every per-channel subscriber Benford test in the whole
  battery is `n too small` (max 243 distinct values for any one channel, gate is 300) --
  see `dead_ends.md`. The rounding that causes Finding 2 is the same rounding that makes
  the per-channel test uncomputable.

### 3. `duration_s` nonconformity is a content-length effect, not a display artefact

- **Evidence**: global first-digit MAD=0.0268 (nonconformity), n=15,131. Digit-level
  deviation: digit 2 at -7.2pp, digits 5-9 at +1.5pp to +3.4pp (computed from
  `run_test(dur,'first')`, reproducible via `scripts/10_digits.py`). Median duration 657s;
  55.2% of durations fall in [300,1000)s. `a_mantissa_qqpp.png` third-row panels show the
  mantissa Q-Q bowing well above the diagonal in the 0.2-0.6 range, which is the same
  300-999s cluster in mantissa space.
- **Confidence**: medium. The digit pattern and the magnitude clustering are both
  consistent with an editorial "sweet spot" runtime plus a Shorts floor (~2.5% of videos
  <=60s), but we have not independently confirmed creator intent or ad-break-driven length
  targeting.
- **Alternative explanation considered and rejected**: that `duration_s` is itself
  rounded or truncated by YouTube like views/subscribers are. Rejected: `videos.duration_s`
  is populated from exact per-second metadata, has no known display-rounding step, and the
  32.5% NULL rate documented in PLAN.md Sec 0 is a collection-coverage issue, not a
  precision issue.

### 4. Small counting numbers structurally fail second-digit and first-two-digit Benford, independent of rounding

- **Evidence**: likes second-digit MAD=0.0359 (nonconformity, n=21,772) despite
  first-digit MAD=0.0049 (close). Second-digit-0 observed share 29.9% vs expected 12.0%
  (+18.0pp) -- the single largest deviation of any digit-quantity-position cell measured.
  60.7% of likes values are <100, 20.0% are <10. `comment_likes` shows the same pattern
  more severely: first-digit MAD=0.0795, second-digit MAD=0.167 (both nonconformity,
  n=312,046); median positive comment-like count is 1.
- **Confidence**: high.
- **Mechanism**: under the standard mantissa definition used for the second/first-two
  digit tests (a value like 7 is treated as 7.000..., i.e. second digit 0), any count with
  fewer significant digits than the position being tested mechanically contributes a
  trailing zero. This is not a YouTube rounding step; it is a property of testing
  small-magnitude integer counts with a test designed for continuous, multi-digit
  quantities. It compounds with, but is mechanistically distinct from, the
  truncation/rounding caveat that governs views and subscribers.
- **Alternative explanation considered and rejected**: that this reflects "fake" likes
  concentrated at small round values (bot accounts liking in batches). Rejected as primary
  explanation because the effect is present at exactly the magnitude predicted by the
  digit-counting mechanism (second digit 0 excess tracks the <10/<100 share almost exactly)
  and is corpus-wide rather than concentrated in specific channels (see Finding 5).

### 5. The comment_likes nonconformity is corpus-wide, not channel-specific

- **Evidence**: all 38 channels with n>=300 positive-like comments land in
  `nonconformity` band on first-digit comment_likes -- zero exceptions.
  `tables/digit_battery.csv`, filter `level=channel, quantity=comment_likes, kind=first,
  band != 'n too small'`.
- **Confidence**: high.
- **Interpretation**: a uniform, 100%-of-channels effect with no heterogeneity is the
  signature of a shared structural mechanism (Finding 4's small-magnitude issue) rather
  than manipulation on any individual channel -- targeted manipulation would be expected to
  produce a mix of clean and dirty channels, not a clean sweep.
- **Alternative explanation considered**: platform-wide comment-like manipulation
  (e.g. engagement farms) affecting every one of the 46 tracked channels equally. Not
  ruled out by this test alone, but implausible as the dominant driver given how precisely
  the deviation matches the small-integer digit-counting mechanism in Finding 4; would need
  Family E's engagement-outlier and duplicate-text tests to investigate further.

### 6. Views and likes are the two quantities closest to genuine Benford conformity

- **Evidence**: first-digit MAD 0.0049 (views) and 0.0049 (likes), both close conformity;
  first-two-digit MAD 0.0008 (views, close) and 0.0040 (likes, acceptable).
  `tables/global_summary.csv`; `a_mantissa_qqpp.png` rows 1-2 (near-diagonal Q-Q).
- **Confidence**: high.
- **Reading**: view and like counts themselves (as opposed to their second/third digit
  positions, or subscriber counts) span enough orders of magnitude with enough genuine
  digit variety that display truncation does not visibly break first-digit conformity at
  the corpus level. This is the closest thing to a "clean" Benford result in the family,
  and is itself worth reporting as a negative/null result against the audit's fraud
  hypothesis space.

### 7. Last-digit uniformity fails hardest, in order, for subscribers > comment_likes > likes > views -- tracking exactly with how aggressively each quantity is rounded

- **Evidence**: chi2 (df=9) -- views 8.2 (p=0.51, does not reject), likes 134 (p<0.001),
  subscribers 10,514 (p<0.001), comment_likes 1,053,633 (p<0.001). `a_lastdigit_ecdf.png`;
  `tables/global_summary.csv` (`kind=last_digit`).
- **Confidence**: high.
- **Reading**: this ordering is exactly what the rounding-severity caveat predicts --
  views (truncated but not rounded to a coarse grid) look uniform on the last digit;
  subscribers (rounded to ~3 sig figs) and comment_likes (dominated by small integers,
  Finding 4) are the least uniform. No Nigrini conformity band applies to this test (see
  README); it is reported as a diagnostic chi2/MAD only.
