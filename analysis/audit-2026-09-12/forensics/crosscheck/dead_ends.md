# Cross-check dead ends

Attacks tried that came back inconclusive rather than SURVIVES/WEAKENED/BROKEN. Logged so
the next pass does not re-run them expecting a cleaner answer.

## 1. E1 — is the ratio-collapse-on-a-big-jump signature Shorts-specific? (inconclusive)

Attempted to test whether the one bought-view survivor's pattern (big view jump +
falling like ratio) is a routine Shorts-shelf artefact by comparing the rate of
`ratio_after/ratio_before <= 0.7` among ALL big-view-jump intervals (>=200 views,
age>3d), split Shorts vs. long-form. Result: 0.1% of Shorts intervals (n=2,880, ~3 raw
hits) vs 0.3% of long-form intervals (n=8,936, ~27 raw hits) meet the threshold — both
directions are low-single-to-low-double-digit raw counts, too small to say with any
confidence whether the pattern is more or less common on Shorts than long-form. The
underlying phenomenon (big jump + genuine ratio collapse, not just lag-and-recover) is
simply rare in both formats at this threshold. A cleaner test would need either a much
larger corpus or a softer threshold (e.g. ratio<=0.85) to get workable counts on both
sides — logged here rather than forced into a verdict.

## 2. D1 — joint channel-AND-age control, matching D's exact control set

D's partial correlation controls age, publish hour, channel identity, and channel size
simultaneously via OLS/Frisch-Waugh-Lovell. My three cross-check methods (per-channel
Spearman, age-decile stratification, within-channel rank-demeaning) each control at most
one or two of those dimensions at a time, which is why none of them lands anywhere near
D's reported partial ρ=0.016 even though all three show a large, real collapse from the
raw 0.318. A double-stratified version (channel × age-decile jointly, rank-demeaned on
both) was considered but not implemented within this pass's time budget — it would be
the fairest apples-to-apples comparison to D's own number and is the natural next step
if this finding needs tighter calibration. Not run; logged rather than guessed at.

## 3. G4 — was scheduler capacity ever actually saturated during onboarding waves?

The capacity-ceiling calculation (Attack 7 in `README.md`) uses the *current* snapshot's
`videos.tier` population as a proxy for demand across the whole 110-day window. The
margin is large enough (current demand at ~12% of ceiling even under full target
conformance) that a transient historical spike during one of the 8 onboarding waves is an
unlikely full explanation for a persistent 3.7x median overshoot — but it is not fully
excluded, because historical tier populations are not directly observable from this
snapshot (tier is a current-state column, not a history). `api_calls` being empty (Family
G finding 1) means there is no way to check actual per-tick queue depth over time. Logged
as an acknowledged gap rather than a resolved question.

## 4. B5 — the `_20260619` suffix meaning

Not independently re-attacked here; B's own write-up already states plainly that
`git log --all -S"channel_stats_purged"` and a full-history `git grep` for the table name
both return nothing, so the suffix's meaning is unresolved from any angle available to
this snapshot. No new attempt made — re-confirmed only that the coincidence-match part of
the same finding (which this pass did attack) is separable from the suffix-dating
question (which nobody in this audit can resolve from the data).
