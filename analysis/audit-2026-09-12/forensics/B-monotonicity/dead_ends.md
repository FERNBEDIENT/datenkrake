# Family B dead ends

What was tested and came back null, or could not be computed as specified.
Recorded so the next person does not re-run these.

## 1. Title-edit velocity paired test: underpowered, not reported

`20_editvelocity.py` found 140 clean (non-rotation-linked) title-edit
events; after requiring >=4 samples and no flagged coverage gap in both the
-24h and +24h windows, only 18 events remain — below the n=30 minimum from
PLAN.md Sec.1. Printed as "n too small" and excluded from the figure and
from findings.md. The underlying reason: the median clean-edit lag is
~673h (28 days) after publish, by which point most videos have moved from
hot (5-min) to warm/cool (1h/6h) tier, so a dense +-24h window around a
title edit is uncommon. Re-running this with a looser density gate (e.g.
>=2 samples) would recover more N but at the cost of a much noisier
per-window velocity estimate; not attempted.

## 2. [RESOLVED] Positive->0 transition count: 15 is the confirmed, canonical figure

Originally logged here as an unreconciled discrepancy (this family's 15 vs.
a "49" cited by the audit lead). Resolved: the "49" was a stale figure the
audit lead had computed on the pre-fix, NaT-corrupted data, sent alongside
already-corrected magnitude figures from a later run — the two halves of
that message came from different runs and never should have been compared.
The audit lead re-ran `03_zero_views_bug.py` after the `dk.py` loader fix
and confirmed **15** as canonical, matching this family's independent
recomputation exactly (`20_zero_sentinel.py` and `20_decrements.py`'s
masking step): 15 positive-views -> views=0 adjacent-sample transitions,
11 distinct videos, 1,753 total implied magnitude, largest 1,282, median 2.
See `forensics/zero-views-bug/README.md` and
`forensics/zero-views-bug/zero_views_bug_stats.csv` for the audit lead's
canonical writeup (fake-decrement share: 0.041% of decrement events,
0.238% of decrement magnitude). No conclusion in this family changes; this
entry is kept only as a record that the discrepancy was chased down and
closed, not left dangling.

## 3. Raw-scale MAD ceiling is unusable for the "impossible jump" screen

The first implementation of the per-channel robust ceiling in
`20_jumps.py` used `dk.robust_z` directly on `views/hour`. Because that
rate is extremely heavy-tailed (most pairs near-zero growth, a few viral
spikes), the MAD collapses toward zero and the resulting z-score flags
14.1% of all growth pairs at z>20 -- useless as an "impossible jump"
screen (it would flag roughly one in seven ordinary pairs). Switched to
`log1p(rate)` before the robust z-score (a standard heavy-tail
correction), which brings the flagged share down to a defensible 0.11% at
z>15. Recorded here as a methodology note / trap for the next person who
reaches for `dk.robust_z` on a raw rate column.

## 4. `00_recon.py` / `channel_features.csv` / `channel_groups.csv` were not re-verified after the dk.py NaT fix

`00_recon.py`'s `channel_features()` computes each channel's "latest"
subscriber count via `cs.sort_values('observed_at').groupby('channel_id')
.agg(subscribers=('subscribers','last'), ...)` without first dropping
`NaT` `observed_at` rows. Before the dk.py fix (see README.md
Corrections), that pattern was exactly the one that produced wrong
"latest" values elsewhere (confirmed by the audit lead's examples:
TippsTestsNews 308,000 -> 395,000, smarthomefox9323 99,700 -> 129,000
after the fix). This family did not re-run `00_recon.py` (out of scope --
it is shared infrastructure, not a Family B file, and PLAN.md/AGENT_BRIEF.md
both instruct against editing shared files) and did not verify whether
`channel_features.csv` / `channel_groups.csv` (used for `grp_size`
bucketing) were regenerated after the fix. This family's own scripts do
not read those files for anything reported, so nothing here is affected,
but any OTHER family relying on `grp_size` for a pre-fix-generated channel
should confirm the recon output postdates the dk.py fix.

## 5. Did not fully map which real channel each purged subscriber reading belongs to

`20_purged_provenance.py` found one exact cross-channel match
(`Smarthomeyourself`'s purged 136,000 = `simon42`'s real starting
subscriber count) supporting a cross-attribution bug hypothesis, but did
not attempt to find the "true owner" of the other purged values (349,
7,800-7,840, 530, 119) among all 47 channels' subscriber histories --
only checked the 5 affected channels against each other. A full 47-channel
value-matching pass might identify the remaining swaps (or show they do
not exist, weakening the cross-attribution hypothesis in favour of "just
wrong", e.g. a stale cache or a dev/test channel_id). Not attempted for
time; the practical conclusion (purged data is untrustworthy, correctly
excluded) does not depend on resolving this.

## 6. Mid-to-late-August CUSUM alarm cluster not explained

Several of the top-8 CUSUM channels (see `b_cusum_smallmultiples.png`)
show a second, smaller alarm excursion around 2026-08-25 to 2026-09-02, in
addition to the large onboarding-week excursion in June. The June cluster
is well explained by archive backfill at onboarding (finding #3). The
August cluster was not investigated -- it could be a real shared traffic
event, a second, smaller backfill (e.g. new videos discovered via a
different tier/search sweep), or another collector artefact. Left as an
open item for Family C (which runs the full changepoint detector) or a
follow-up pass.

## 7. Description edits have no `video_variants`-style rotation signal to check against

`video_variants` links only `title_id` and `thumbnail_id`, never a
description. Every description change in `20_retroedits.py` is therefore
counted as a "creator edit" with no way to separate a platform-side cause
(if one exists) from a genuine edit, unlike titles and thumbnails. Not a
null result exactly, but a real analytical gap worth naming: the
"description edit" numbers in this family's findings should be read as an
upper bound on genuine creator edits, not a fully cleaned figure.
