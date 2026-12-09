# Brief: redesign the audit's charts to be simple, small-screen, and readable by anyone

You are redesigning the figures of the Datenkrake database audit
(`analysis/audit-2026-09-12/`). The analysis is finished and correct — **you are not
re-analysing anything.** Your job is presentation only: take 545 figures that were drawn
for a statistician reading a 27" monitor and make them work for a person on a phone who
has never heard of a correlation coefficient.

Read `scripts/AGENT_BRIEF.md` first for the environment and the toolkit, then this file.

---

## 1. Who the charts are for now

Assume the reader is **a smart 11-year-old, or an adult with no statistics training**,
looking at a phone. They are interested, not stupid. They will give each chart about ten
seconds.

For every chart, that reader must be able to answer three questions in those ten seconds:

1. **What am I looking at?** (the title tells them, in plain words)
2. **What do the numbers mean?** (the axes tell them, with units)
3. **What is the point?** (one callout label tells them, pointing at the interesting bit)

If a chart cannot pass that test, simplify it further or cut it.

## 2. Hard constraints — do not break these

These are load-bearing for the audit's integrity. Violating them is worse than an ugly
chart.

* **Every figure must still be saved through `dk.save()`.** That is what writes
  `manifest.csv`, and `scripts/99_verify.py` fails the build if a figure is missing from it.
  You may change what the footer *says* (see §6), not whether provenance is recorded.
* **Do not change a single number, filter, threshold or statistical method.** If a chart's
  claim only survives because the axis was misleading, say so in your report — do not
  quietly fix it by redrawing.
* **Do not invent or round away data.** Rewriting `0.0041` as "4 likes per 1,000 views" is
  good (§4). Rewriting it as "about 5" is not.
* **Write simplified figures to `figures/simple/`, keep the originals in place.**
  `99_verify.py` requires every PNG *directly in* `figures/` to appear in `manifest.csv`; a
  subfolder avoids tripping it. Run the verifier when you are done and confirm it still
  passes.
* **Keep the dark, plain, sysadmin-tool aesthetic** (`dk.py` sets it). No gradients, no
  emoji, no decorative styling, no drop shadows, no 3-D. Simple is not the same as cute.
* **Keep the colour rules** from the `dataviz` skill: `dk.SERIES` in fixed order, max
  3 hues on anything scatter-like (`dk.SERIES_ALLPAIRS`), never colour-code 47 channels,
  one y-axis per panel, a legend whenever there are ≥2 series.

## 3. Highest-leverage work first

Do not start at figure 1 of 545. The figures come from ~35 sources, and the distribution is
extremely uneven:

| source | figures | note |
|---|---:|---|
| `scripts/ch_common.py` — 8 template functions | **377** | **Fix these 8 and 377 figures improve at once. Start here.** |
| `global/` family scripts (C, D, F1, F2, G) | ~94 | many are 2–4 panel composites; these need splitting |
| `groups/scripts/` | 33 | |
| `forensics/` (A, B, E, crosscheck) | 31 | |
| `scripts/02`–`05` (global overview, sunburst, delivery shape) | ~10 | the most complex composites in the audit |

Order of work: `ch_common.py` → the ~12 figures cited directly in `FINDINGS.md` (those are
what people actually look at) → everything else.

## 4. Plain language — the jargon that must go

Every one of these terms currently appears in a figure title, axis label or annotation.
Replace it. The left column is banned from figure text; the right column is what to say.
(The technical term stays in the report markdown and in `METHODS.md` — you are only
changing what is drawn *on* the chart.)

| currently on the chart | say this instead |
|---|---|
| view-rate persistence | how fast views keep coming after the first day |
| persistence ≥ 1.0 | still getting views as fast as on day one |
| linearity R² | how straight the line is (1.0 = perfectly straight) |
| Benford first-digit MAD / conformity band | how often each starting digit shows up, vs expected |
| CCDF (log-log) | how many videos got at least this many views |
| Lorenz curve / Gini coefficient | how unevenly the views are shared out |
| Hill tail index | (cut it — no plain-language version is worth the space) |
| robust z-score / MAD | how unusual this is for that channel |
| Spearman / Kendall correlation | how strongly the two move together (−1 to +1) |
| partial correlation | what's left once you allow for the video's age and channel |
| BH-FDR / q-value / p-value | how likely this is just chance |
| phash Hamming distance | how different the two thumbnails are |
| CUSUM / EWMA control chart | running total of how far off-normal the channel is |
| Kaplan–Meier survival curve | share of videos that reached this many views by day N |
| ECDF / step-ECDF | share of videos at or below this value |
| changepoint | the day the trend broke |
| tier (hot / warm / cool / cold) | how often we checked this video |
| livestream VOD | recording of a livestream |
| left-truncation / right-censoring | videos we started watching too late to measure |
| interquartile range / IQR | the middle half of the videos |
| bootstrap 95% CI | how much the number could wobble |
| n = 27 | 27 videos |

**Numbers, too:**

* Rates become integers per thousand: `0.0041` → **"4 likes per 1,000 views"**;
  `0.0153` → **"15 likes per 1,000 views"**. This single change makes several charts
  instantly legible.
* Scientific notation is banned from chart text: `1.13e-16` → **"less than 1 in a trillion
  chance"**; `p = 8×10⁻¹¹` → **"almost certainly not chance"**.
* Thousands separators everywhere: `22410` → `22,410`.
* Percentages to no more than one decimal: `1.7%`, not `1.716%`.

## 5. Simplify — one chart, one claim

* **Split every multi-panel figure into separate figures.** The 3- and 4-panel composites
  (`gl_delivery_shape`, `gl_sampling_bias`, `gl_inequality`, `ch_*_duration`,
  `ch_*_engagement`, `a_mantissa_qqpp`, and others) are unreadable below about 1,200px.
  Name the pieces `<original>_1`, `<original>_2`, … and give each its own plain-language
  title and its own callout. Where a panel existed only as a control or a caveat, consider
  moving it to the report text instead of drawing it.
* **Cap category charts at 12 rows.** Several charts have 25–47 rows. Keep the top 10 by
  the quantity being shown, plus a row for "all 37 others" where an aggregate makes sense;
  otherwise say "top 10 of 47" in the title and link the full table in the report.
* **Max 4 series per chart.** Above that, facet or fold into "everything else".
* **Delete anything that isn't doing work:** gridlines beyond ~5 per axis, box frames,
  minor tick labels, redundant legends (a single series needs none — the title names it),
  repeated units on every tick, and the multi-line explanatory paragraphs currently sitting
  inside the axes (`gl_delivery_shape`'s lower-left panel has four lines of prose in it —
  that belongs in the report).
* **Cut a chart entirely** if it exists only for completeness and makes no claim. The
  RadViz figure is explicitly documented as showing nothing; the Andrews-curves and
  parallel-coordinates figures are near-unreadable by design. Propose these for removal in
  your report rather than spending effort simplifying them — but **do not delete them
  yourself**, since `DEAD_ENDS.md` and `METHODS.md` reference several by name.

## 6. Small screens — concrete numbers

Target: **fully legible at 900px wide on a laptop, and readable on a 5-inch phone.**

* **Figure size:** max `7.5 × 5.0` inches. Portrait/tall charts (category rows) max
  `7.5 × 7.0`. At `savefig.dpi = 200` that is ≤1,500 × 1,400px.
* **Minimum font sizes** — nothing on a chart may be smaller than **9pt**:

  | element | size |
  |---|---|
  | title | 14 |
  | axis label | 12 |
  | tick label | 11 |
  | callout label | 12 (bold weight) |
  | legend | 11 |
  | provenance footer | 9 |

* **The footer must shrink to one line.** It is currently two lines at 5.6pt — invisible on
  a phone and the single biggest source of clutter. Replace with **one line, ≤90
  characters, 9pt**:

  ```
  datenkrake audit · 2026-09-12 snapshot · 27 videos · video_stats
  ```

  The full provenance (source tables, script path, SQL, N, date range, export timestamp)
  **already lives in `manifest.csv`** and does not need to be on the image. Add a line to
  `figures/README.md` saying so, so the audit trail is still obvious to a reader. Keep
  passing the full `tables=`, `script=`, `n=`, `date_range=` arguments to `dk.save()` —
  only the *rendered* footer changes.
* **No rotated tick labels.** If category names don't fit horizontally, make the chart
  horizontal instead.
* **Test it.** Render each redesigned figure, then look at it downscaled to 400px wide and
  confirm the title, the callout and the axis numbers are all still readable. If you cannot
  read them, the chart is not done.

## 7. Axes — do them properly

* **Label every axis with a plain noun and its unit**: "views", "videos", "days since the
  video was published", "likes per 1,000 views". Never an unlabelled axis, never a bare
  variable name, never a formula. Current offenders read like
  `view-rate persistence — (mean views/h on days 2–7) ÷ (mean views/h on days 0–1), log
  scale.  Lower = normal organic decay.` — that is a sentence, not an axis label. Axis
  label: **"how fast views kept coming after day one"**. The definition moves to the report.
* **Bar charts start at zero.** No exceptions.
* **Kill scientific notation on ticks.** `10⁻¹`, `3×10⁻²`, `1e6` must all become plain
  numbers: `0.1`, `0.03`, `1,000,000`. Use an explicit `FuncFormatter`; matplotlib will not
  do this for you on a log axis.
* **Log scales:** keep one only where the data truly spans decades (view counts, the
  persistence measure). Where you keep one, (a) label the ticks as plain numbers,
  (b) add `(note: each step is 10× the last)` to the axis label, and (c) prefer ~5 labelled
  ticks. Where a log axis is *not* load-bearing, switch to linear.
* **4–6 ticks per axis.** More is noise.
* **Set limits deliberately.** Do not let matplotlib pad a percentage axis to 1.008 or a
  count axis to negative values.
* **Where a reference value matters** (a corpus median, a "no decay" line), draw it as one
  labelled line, with the label *on* the line in words —
  `typical video: views drop to 15% by day two` — not a legend entry.

## 8. Callouts — exactly one per chart

Every chart gets **one** callout naming the finding, placed on or beside the interesting
region.

* Wording: a short plain sentence **containing the number**. Good:
  *"These 25 videos kept getting views a week later — almost no other channel does this."*
  Bad: *"outlier cluster"*, *"note elevated persistence"*.
* Styling: `dk.SERIES[1]` (orange) text, 12pt, with a thin leader line or arrow to the
  region if it is not adjacent. The highlighted data gets `dk.SERIES[1]`; everything else
  becomes `dk.NEUTRAL`. This "one thing lit, rest grey" pattern is already used in
  `gl_delivery_shape_pervideo` and `fx_zero_views_bug` — copy it.
* If a chart has no interesting region, it probably should not be a chart. Note it for
  removal.
* **Never let a callout make a claim the chart doesn't support.** In particular, on the
  delivery-shape and view-removal figures the callout must not imply that views were
  bought — the audit's position is that purchased views and legitimate paid promotion are
  indistinguishable in this data. Say what the shape *is*, not what caused it.

## 9. How to build it

1. Add a **`simple` mode to the toolkit** rather than editing 35 scripts by hand: extend
   `scripts/dk.py` with `dk.simple_style()` (the font sizes and figure sizes from §6), a
   `dk.plain_ticks(ax)` helper (the §7 formatter), and a `dk.callout(ax, text, xy)` helper
   (§8). Then each figure script needs only small edits. **Do not change existing `dk`
   function signatures** — other scripts depend on them, and four concurrent-agent bugs in
   this audit came from shared-tooling changes (see `CORRECTIONS.md`).
2. Work through the priority order in §3.
3. Write `scripts/96_check_simple.py`, an automated acceptance check over
   `figures/simple/`, failing on: any text below 9pt, figure wider than 7.5in or taller than
   7.0in, more than 8 ticks on an axis, scientific notation in any tick label, a title over
   80 characters, more than 12 category rows, more than 4 legend entries, or a missing
   callout. Report the pass rate.
4. Run `scripts/99_verify.py` and confirm the audit still passes all 12 checks.
5. Write `figures/simple/README.md`: a gallery of the redesigned figures, and a table of
   what changed — split, simplified, retitled, or proposed for removal.

## 10. Report back

* How many figures you redesigned, split, and propose cutting.
* The before/after of two or three worst offenders, so the improvement is checkable.
* Any chart where simplifying **changed what it appears to say** — that is the important
  category, and it means the original was misleading. Flag it loudly; do not silently
  improve it.
* Anything in §4's jargon table you could not translate without losing the meaning.

## 11. The test to apply at the end

Pick five redesigned charts at random, show them to someone who has not read the audit, and
ask: *"what does this chart tell you?"* If they can answer all five in a sentence each,
you are done. If not, the remaining ones are still too complicated.
