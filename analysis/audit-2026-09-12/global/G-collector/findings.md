# Family G -- findings, ranked by evidence x surprise

Each entry: evidence (figure + table + N), confidence, at least one alternative
explanation. Causal sentences tagged per AGENT_BRIEF.md section 7.

## 1. api_calls was never wired up -- collector telemetry is a proxy exercise, corpus-wide

Evidence: grep -rn apiCalls apps/ packages/ returns exactly one hit (the pgTable
declaration in packages/db/src/schema.ts). git log -S apiCalls shows one commit
(init), never touched again across 37 local + 13 VM-remote commits. Table has 0 rows
(table_inventory.csv).
Confidence: high (direct code/history evidence, not inferred).
Alternative explanation: none needed -- this is a verified absence, not an anomaly
requiring an innocent-cause search. Its consequence (every other finding here is a
timestamp-derived proxy, not a direct measurement) is the actual finding.

## 2. The 207h blackout is a server migration off a memory-constrained box, not a crash or bug

Evidence: g_blackout_detail.png, g_blackout_recovery.png,
data/blackout_trickle_samples.csv / blackout_trickle_by_channel.csv,
data/collector_gaps.csv (severity=critical row). Corroborating VM-remote commit
784c033 (2026-08-15 14:39:35 UTC, 39 min after the flagged recovery hour):
"Migrated from the 1blu box (8 GB RAM) to the dedicated colo VM (12 GB) ... switched
off for memory pressure ... Worker mem_limit 4g->8g."
Confidence: high.
Alternative explanation considered and rejected: a code bug causing a crash loop --
rejected because (a) the local repo has zero commits between 2026-07-26 23:31 and
2026-08-24 22:54, so no code changed during the blackout; (b) the VM-remote commit
directly documents an infrastructure migration with an explicit memory-pressure
rationale, not a bugfix; (c) recovery is a clean, monotonic ramp with a backlog-drain
overshoot, the signature of a fresh process start against a stale-deadline queue, not
of a repeatedly-crashing process (which would show a sawtooth of partial recoveries).
[speculative] on the precise mechanism (nobody logged the OOM kill itself --
api_calls would have, had it existed), [observational+controls] on the timing
correlation itself.

## 3. video_stats.likes NULL is two different things depending on date -- a correction to a pre-registered constraint

Evidence: g_hourly_overview.png bottom panel; weekly aggregation (2026-05-25 week:
100% NULL, 2026-06-01 week: 93% NULL, every week from 06-08 on: 0.3-1.7% NULL).
git show 56a2b2f -- apps/worker/src/jobs/poll-stats.ts shows the diff adding
next()+extractLikes() in place of a hard-coded likes: null.
Confidence: high (direct code diff + exact timestamp match to the data discontinuity).
Alternative explanation: could the pre-06-08 100% NULL instead reflect a different
problem (e.g. all early videos genuinely having likes disabled)? Rejected -- the code
diff is unambiguous: no /next call existed before that commit, so likes could not
have been anything but NULL regardless of the video.

## 4. The "warm" tier absorbs 82% of the entire video_stats table and is 90% mistiered

Evidence: g_tier_sample_waterfall.png (3,086,603/3,779,942 rows, all-time),
g_tier_staleness.png + data/tier_staleness_crosstab.csv (6,875/7,627 stored-warm
videos imply cool/cold by published_at age), g_tier_cadence_ecdf.png +
data/tier_cadence_summary.csv (warm median interval 224.7 min vs 60 min target,
n=2,716,839 gap-masked intervals).
Confidence: high on the measurements; medium on the causal chain "mistiering ->
budget waste" (plausible and mechanically consistent with scheduler.ts's tier-based
make_interval query, but not directly proven without a counterfactual re-run).
Alternative explanation: the 82% figure could instead reflect that "warm" is
correctly the largest population by design (channels simply have more moderately-aged
videos than very old ones) -- rejected as the primary explanation because the
staleness crosstab shows the "warm" population is dominated (90%) by videos whose own
published_at age implies cool/cold, meaning the bucket is inflated by tier staleness,
not by an intentionally large true-warm population. [observational+controls]

## 5. Cool-tier videos are sampled ~6x faster than their target, opposite of what priority order predicts

Evidence: g_tier_cadence_ecdf.png: cool median interval 60.3 min vs 360 min target
(ratio 0.17). The poll-stats SQL priority order is hot > warm > cool > cold, so if
anything cool should be starved relative to warm, not served faster.
Confidence: medium (pattern is clear; causal mechanism is inferred, not observed).
Alternative explanation offered: archive-backfill fast-tracking. discoverChannel
fast-tracks every newly-discovered video ID for an immediate stats poll
(statsQueue.add in the newVideoIds loop); a channel's deep catalogue is often
backfilled across several discover-channel passes as pagination goes deeper, so a
cool/cold-tier video can pick up several close-spaced one-time polls during
onboarding that have nothing to do with its steady-state 6-hourly cadence, pulling
the median interval down even though most of a cool video's lifetime is spent waiting
the full 6h. Not provable without job-level logs (api_calls, absent per Finding 1).
[speculative]

## 6. Ramp-up (2026-05-25 -> ~06-08) mixes true stalls with onboarding-wave contention

Evidence: g_rampup_detail.png, data/collector_gaps.csv rows before 2026-06-09 (14
flagged runs; all_hours_zero=True for e.g. 2026-05-28 01:00-16:00, 16h fully dead, vs
all_hours_zero=False reduced-but-nonzero runs elsewhere).
Confidence: medium -- the zero/nonzero split is a clean observed fact; attributing
the zero runs specifically to "worker restart/crash" (vs. a deliberate maintenance
window) is inference, since api_calls/logs are unavailable.
Alternative explanation: the zero-hour runs could instead be genuine, deliberate
maintenance windows (e.g. a manual restart to deploy config) rather than crashes --
both are consistent with the data; dead_ends.md records this as unresolvable from the
snapshot.

## 7. Per-channel day-coverage is high and uniform (median 93%); the tail is explained by size/cadence/onboarding order, not selective neglect

Evidence: g_channel_coverage_fraction.png, g_coverage_vs_cadence.png,
data/channel_coverage_summary.csv, data/test_battery.csv: Spearman coverage-fraction
vs catalogue size rho=0.517 (q=0.0002), vs upload cadence rho=0.527 (q=0.0002), vs
onboarding order rho=-0.583 (q=0.00003); all n=47, all BH-FDR significant.
Confidence: high on the correlations themselves (small but clean, well-powered for
n=47 given the effect sizes); medium on interpretation.
Alternative explanation: the negative correlation with onboarding order could reflect
the blackout mechanically eating a larger share of a shorter tracked-window for
later-onboarded channels, rather than the collector actively neglecting them -- both
mechanisms point the same direction and are not distinguished by this analysis.
[observational+controls]

## 8. The 2026-08-29 kiosk session cluster looks like staff hardware-testing, not visitors

Evidence: data/kiosk_sessions.csv (the 09:58-10:04 burst), kiosk_players
created_at/name fields: two accounts both named "Jurgen" created 32 seconds apart
(one from a literally-mis-scanned QR-login URL, one from a garbled code), a third
"Christian"/DK-0001 six minutes later. Matches the kiosk-electron shell's ship
window (commits 2026-08-28 23:14 -> 2026-08-29 00:04, per repo history).
Confidence: medium -- plausible and well-timed, but there is no direct "staff" flag
in the data; convention visitors mis-scanning a QR code is also possible, just less
likely given the double-same-name, same-minute pattern.
Alternative explanation: could be real attendees struggling with the badge scanner
at a live event that happened to start the same day the kiosk software shipped --
timing coincidence, not proof. [speculative]

## 9. analysis_network's freshness is in tension with the current MAPS_ENABLED=0 state

Evidence: data/orphan_tables_staleness.csv: all 147 analysis_network rows generated
within a 41-minute window on 2026-09-12 (the export day itself). Project memory
records MAPS_ENABLED=0 as the current operating state (disabled to stop OOM spikes).
Confidence: low -- two facts that don't obviously reconcile from the snapshot alone.
Alternative explanation: the flag could have been briefly re-enabled specifically to
refresh the maps ahead of this audit and then turned back off (consistent with
"kiosk keeps serving the last computed maps from cache" language elsewhere), or this
generation could predate whenever the current disablement took effect. Not
resolvable without server-side logs outside this snapshot. [speculative]

## 10. sponsor_quiz_config has 0 rows -- the quiz has never been customised, ever

Evidence: table_inventory.csv (0 rows), schema comment in packages/db/src/schema.ts
("A sponsor with no row counts as enabled..."), apps/api/src/sponsors-config.ts
(59-brand SPONSORS whitelist).
Confidence: high (direct schema semantics, not inferred from noisy data).
Alternative explanation: none needed -- this is a functional statement, not an
anomaly.
