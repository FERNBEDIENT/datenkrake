# Family G — dead ends

What was tried and came back null, ambiguous, or unresolvable from the snapshot.
Recorded so nobody re-runs these.

## Age-reconstructed tier as the primary cadence denominator — abandoned

First attempt at the tier-cadence analysis reconstructed each video's tier from
`published_at` age at sample time (hot<=48h/warm<=30d/cool<=180d/cold, the same
thresholds `discover-channel.ts` uses) instead of using the stored `videos.tier`
column, on the theory that stored tier is stale (see Finding #4) and therefore
"wrong." Abandoned as the *primary* metric: the scheduler's own SQL reads the
*stored* column to decide polling deadlines, so conformance has to be measured
against what the code actually used, not against an idealized age-based tier. Both
are reported (`g_tier_cadence_ecdf.png` uses stored tier; `g_tier_staleness.png`
reports the divergence between the two), but a full second ECDF against the
age-implied tier was not produced — would be a straightforward follow-up if anyone
wants it (`91_tier_cadence.py`'s `implied_tier` column already has what's needed).

## Attributing the ramp-up's true-zero hours to a specific cause — unresolved

`data/collector_gaps.csv` distinguishes zero-throughput ramp-up runs from
reduced-but-nonzero ones, but cannot say *why* a given zero run happened (worker
crash vs. deliberate restart vs. something else) — `api_calls` (Finding #1) is what
would have settled this, and it does not exist. Left as `confidence: medium` in the
gap table rather than guessed at further.

## `analysis_network`'s 2026-09-12 freshness vs. `MAPS_ENABLED=0` — unresolved

See Finding #9. Tried: checking git history for a `MAPS_ENABLED` flip near the
snapshot date — nothing found, because `MAPS_ENABLED` is an environment variable set
on the server (`.env`, not committed), so a toggle leaves no trace in either git
repo. No way to date the flag's on/off history from anything in this snapshot.

## `kiosk_scores.label` mojibake — not investigated further

`label` values contain replacement-character mojibake (e.g. `"846`�`? -15%"`,
`"Gel`�`st `?` 0 Fehler"` — almost certainly "846€ ... -15%" and "Gelöst — 0 Fehler"
with an encoding mismatch somewhere between however the label was written and however
the CSV was exported). Did not attempt to guess-decode it, since `score`/`max` carry
the same information numerically and were used instead throughout this family's
kiosk analysis. Flagging for whichever family or pass touches `label` text directly.

## Per-channel coverage vs. tier composition — not run as a fourth test

Considered a fourth BH-FDR test (coverage_fraction vs. each channel's share of
hot/warm-tier videos, as a further control on the cadence/coverage relationship
already found in Finding #7) but did not add it: it would be highly collinear with
the cadence test already run (uploads_per_week and hot/warm share are mechanically
linked through `tierFromPublishedTimeText`'s recency thresholds), and PLAN.md's
pre-registration did not call for it. Noted here rather than run post hoc.

## Exact worker-concurrency capacity ceiling — estimated, not measured

`apps/worker/src/scheduler.ts` runs the `poll-stats` BullMQ worker at
`concurrency: 4`. Back-of-envelope: observed corpus-wide median throughput
(1,567 samples/h, `coverage_hourly.csv`) implies ~9.2s per job at full occupancy,
plausible for two sequential YouTube-scrape HTTP round-trips (`/player` + `/next`)
with parsing. This is offered in the README as context for why tier targets are
systematically under-met, but it is an arithmetic plausibility check, not a
measurement — `api_calls` would have given actual per-job latencies.
