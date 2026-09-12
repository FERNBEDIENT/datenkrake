# Family A dead ends

What was tested and came back null, uncomputable, or not worth pursuing further. Recorded
so nobody re-runs these.

## Per-channel subscriber Benford is structurally impossible with this data

Every one of the 1,425 battery cells for `quantity=subscribers, level=channel` is
`n too small`. The n>=300 gate can never be met: the channel with the most distinct
subscriber values in the whole snapshot has 243 (`UCDkSQpc1PUXPY0ipXTDUKjA`), and the
median channel has only 15. This isn't a sampling problem we could fix by collecting
longer -- it's a direct consequence of Finding 2 (subscriber counts are rounded to ~3 sig
figs, so a channel has to grow by a large multiplicative step before the *displayed* count
even changes). Pooling across channels (global and group level) is the only way to get a
usable n for this quantity; that's what we did.

## Group-level cells for small a-priori groups

`grp_cohort=cohort_20260601`, `cohort_20260604`, `cohort_20260628` (each a single channel
that entered tracking on an isolated date -- see PLAN.md Sec 0's cohort wave table) mostly
come back `n too small` even at global-quantity scale, because they're 1-channel groups
with a small video count. Visible as blank/`n/a` rows in `a_mad_heatmap_groups.png` and in
`tables/digit_battery.csv`. Not a bug -- these cohorts are just too small to test alone;
`grp_cohort` in general has less power than the other five a-priori dimensions for exactly
this reason, and any cohort-level Benford claim should be read with that in mind.

## Round-number clustering for likes and comment_likes at large multiples

`likes` at m=10,000 and `comment_likes` at m=1,000 and m=10,000 are `n too small`
(`tables/round_number_clustering.csv`) -- there simply aren't enough likes/comment-likes
values that large in this corpus (max likes observed is 45,932; max comment like count is
4,834) to test whether they cluster at those coarse multiples. Not computable from this
snapshot regardless of method.

## Views round-number clustering shows no excess at any tested multiple

Unlike subscribers, `views` shows excess-vs-neighbourhood ratios close to 1.0x at
multiples of 10, 100, and 1,000 (1.00x, 1.01x, 0.92x) and 1.39x (not significant, p=0.51,
one exact-multiple occurrence among n=7,187 eligible videos with views>=10,000) at
multiples of 10,000 (`tables/round_number_clustering.csv`). [Corrected after the
2026-09-12 timestamp-bug fix: the pre-fix run happened to show a literal zero-count at
10,000 (n=7,133 then); the corrected run has one occurrence and the same conclusion --
still not remotely near the 53x-327x excess seen for subscribers.] Recorded as a genuine
null: views do not show the round-number clustering that subscribers do, consistent with
views being truncated (digits dropped) rather than rounded (digits replaced with zeros to
a fixed grid) -- two different YouTube display mechanisms with two different digit-level
signatures.

## `subscribers` at `grp_size=size_30k_100k` newly fails the n-gate post-correction

Before the 2026-09-12 timestamp-bug fix, this group cell had n=357 distinct subscriber
values and was testable (nonconformity, MAD=0.108). After the fix, smarthomefox9323's
corrected latest-subscriber figure (99,700 -> 129,000) moved it across the `grp_size`
100k boundary into `size_over100k`, dropping `size_30k_100k` to n=260 -- below the 300
gate. `size_over100k` gained the channel and crossed the gate the other way (n=201 ->
373, now nonconformity, MAD=0.101). Not a loss of information: the two cells simply
swapped which one was testable, and both readings are consistent with Finding 2. See
`README.md`'s Corrections section for the full mechanism.

## Second/first-two-digit Q-Q/P-P panels per quantity, individually

We considered rendering a separate Q-Q/P-P figure for every (quantity x digit-position)
combination -- 5 quantities x 3 positions = 15 panels-worth beyond what
`a_mantissa_qqpp.png` already shows. Dropped: the continuous mantissa Q-Q panel already
already encodes all digit positions simultaneously (first, second, third digit are all
functions of the same `frac(log10(x))` value), so a first-digit-only P-P plus the full
mantissa Q-Q was judged sufficient visual evidence without duplicating the same
information nine more times. Numeric second-digit and first-two-digit results for every
quantity/level/group/channel are still fully present in `tables/digit_battery.csv`.

## Group-level and channel-level round-number clustering and last-digit tests beyond global

Scoped to global level only for round-number clustering (PLAN.md item 4's "neighbourhood
baseline" comparison), given the marginal value of repeating it 75 more times once the
governing mechanism (display rounding, quantified precisely in Finding 2's magnitude-binned
figure) is already established at global level. Last-digit uniformity chi2 *is* computed at
group and channel level too (present in `tables/digit_battery.csv`, `kind=last_digit`) but
not individually plotted beyond the global step-ECDF.
