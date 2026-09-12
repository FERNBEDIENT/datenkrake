# Family G — the collector itself, plus the kiosk

## Corrections (re-run after the coordinator's loader fix)

The coordinator's shared loader (`scripts/dk.py`) had a bug: Postgres `COPY ... CSV`
trims trailing zeros off fractional seconds, so a `timestamptz` column mixes four
literal shapes (`...11.833+00`, `...11.83+00`, `...11.8+00`, bare `...11+00`). pandas
inferred one format from the first row and, with `errors="coerce"`, silently turned
every bare-second timestamp into `NaT` — **3,592 rows in `video_stats`, 859 in
`channel_stats`**, corpus-wide. Fixed with `format="ISO8601"`; the loader now raises
instead of coercing if it ever drops a value again. This is squarely this family's
subject matter (we measure observation timing), so all four scripts were re-run after
the fix. Result: **every headline number in this report holds.**

* Row counts recovered exactly the missing 3,592 / 859 (video_stats now 3,779,942;
  channel_stats 1,026,109 — matches `table_inventory.csv`).
* **Tier-cadence conformance (Finding #4), the number most exposed to phantom
  gaps from dropped timestamps: warm-tier overshoot ratio moved from 3.746x to
  3.739x** — materially unchanged. `share_within_2x_target` for warm: 8.16% (was
  8.16%). Cool's 0.167x undershoot, hot's 1.835x, cold's 1.0002x: all unchanged to
  three significant figures. Full numbers in `data/tier_cadence_summary.csv`.
* `collector_gaps.csv` and `is_gap_hourly.csv` were regenerated from the corrected
  data as instructed, even though the boundaries were expected to be (and are)
  stable: 91 runs, 466 flagged hours, baseline 1,567.5 samples/h (matches the
  coordinator's re-run of 1,568). The 207h blackout's boundaries, the 205 fully-zero
  interior hours, and the 214-sample boundary split are byte-identical to before —
  none of the missing timestamps fell inside that window in a way that changed the
  hourly bucket classification.
* The corrected corpus-wide decrement figures the coordinator supplied (36,962
  events, 736,872 total magnitude, **15** positive→0 transitions) belong to Family B's
  monotonicity work, not this report — this family never cited the original inflated
  numbers, so there is nothing here to retract. *(The coordinator's own message had
  said 49 transitions, which was a stale pre-fix count; Family B independently
  recomputed 15 and was right. The authoritative figure is in
  `../../forensics/zero-views-bug/zero_views_bug_stats.csv`.)*
* The `api_calls`-dead-table finding, the blackout's migration cause (external VM-
  commit evidence, unaffected by a CSV-loading bug), and the `likes: null`
  hard-coding correction all stand unchanged.

**The irony worth recording:** an audit whose lead finding is "the collector's own
telemetry table was never populated, so we had to reconstruct its health from
observation timestamps" was itself, for one draft, reconstructing that health from
observation timestamps read incorrectly. The fix and the re-run are the right
response to that, not a footnote to bury.

Scope per `PLAN.md` §6G / `AGENT_BRIEF.md`: reconstruct collector health without
`api_calls` (0 rows), characterise the 207h blackout and the ramp-up, deliver a
machine-readable gap table, cover the kiosk human-interaction tables, and pick up the
tables no other family owns.

Scripts (run in order from repo root, `.venv-analysis/Scripts/python <script>`):

1. `scripts/90_calendar_and_gaps.py` — per-table calendar heatmaps, hourly overview,
   likes-NULL characterisation, blackout + ramp-up detail, `collector_gaps.csv` +
   `is_gap_hourly.csv`.
2. `scripts/91_tier_cadence.py` — inter-sample interval ECDF per tier vs target,
   sample-budget waterfall, tier-staleness crosstab.
3. `scripts/92_channel_coverage.py` — per-channel coverage small multiples, coverage
   bar, three BH-FDR tests.
4. `scripts/93_kiosk_and_orphans.py` — kiosk waffle/bullet/session figures,
   `analysis_*` cache staleness, `channel_posts`.
5. `scripts/94_kiosk_seen.py` — `kiosk_seen` engagement-depth/pool-exhaustion
   analysis + waffle figure, `kiosk_balances` explicit justification.

All 22 figures save via `dk.save()` into the shared `figures/` with a `g_` prefix and
are recorded in the shared `manifest.csv`. Intermediate CSVs are in `data/`.

## Finding #1 — `api_calls` is dead, and here is exactly what that costs us

`packages/db/src/schema.ts` declares `apiCalls` (endpoint, units, ok, observed_at) —
looks like it was meant to log every outbound YouTube-scrape/API call. Grep over
`apps/` and `packages/` for `apiCalls` (the Drizzle table binding) finds **exactly one
hit: the schema declaration itself.** No `.insert(apiCalls...)` anywhere in
`apps/worker` or `apps/api`. `git log -S apiCalls` shows the table was added once, in
the `init` commit, and never touched again in 37 local commits or 13 VM-remote
commits. It was never wired up, not even briefly — this isn't a regression, it's a
table that was designed and never connected.

What that costs us: without it we cannot know, per call, which **endpoint**
(`/player` vs `/next`) was hit, whether it **succeeded**, or how many **quota units**
it cost. We cannot distinguish "the poller didn't try" from "the poller tried and
YouTube rejected it" at the request level, we cannot build a request-rate or
error-rate time series independent of what actually landed in the content tables, and
we cannot separate rate-limiting from network failure from parse failure. Every
number in this report is a **proxy reconstructed from observation timestamps and
content-table side effects** (`video_stats.likes IS NULL`, row-arrival gaps), never a
direct measurement of collector behaviour. That distinction matters most for Finding
#2 below.

## Finding #2 — the 207h blackout, precisely

**2026-08-07 00:00:00 UTC → 2026-08-15 14:00:00 UTC.** Not a slow drip: of those 207
flagged hours, **205 are exactly zero** `video_stats` rows corpus-wide (verified
directly against `data-snapshot/coverage_hourly.csv`, not inferred). All 214 "trickle"
samples the gap-detector counted sit in exactly two boundary hours: **103 samples in
the first hour** (08-07 00:00–01:00, the old box's last gasp — 98 distinct videos, no
particular pattern) and **111 samples in the last hour** (08-15 14:00–15:00, the new
box's first tick). Every table with its own timestamp column (channel_stats,
comments, transcripts, thumbnails) shows the identical dead window in its calendar
heatmap (`g_calendar_*.png`) — this was a total collector outage, not a video_stats-
specific bug.

**Cause, at high confidence:** the VM-side git remote (`rathlinus/datenkrake`, no
shared history with this repo — see project memory) has a commit that is not in this
repo's own history:

```
784c033  2026-08-15 14:39:35 +0000  Import datenkrake monorepo; enable maps +
         comment stats on the new server

  Migrated from the 1blu box (8 GB RAM) to the dedicated colo VM (12 GB).
  - MAPS_ENABLED=1 / COMMENT_STATS_ENABLED=1: re-enable the network/channel-graph
    recomputes and comment stats that were switched off for memory pressure.
  - Worker mem_limit 4g -> 8g.
```

That timestamp is **39 minutes after** the flagged recovery hour — well within the
noise of an hourly bucket boundary and a first post-deploy tick. The commit message
itself confirms the blackout's cause: the collector was moved off a memory-
constrained 8 GB box (where `MAPS_ENABLED=0` had *already* been set for memory
pressure, i.e. the box was struggling before the blackout too) to a 12 GB colo VM,
doubling the worker's memory limit. This directly corroborates the project-memory note
about `MAPS_ENABLED=0` — the migration this commit performs is the origin of that
constraint being lifted (and, per current memory, re-imposed again since; see the
`analysis_network` staleness note below for the tension that leaves).

**Recovery shape:** throughput crosses 50% and 90% of the pre-blackout 7-day median
within the very next hour bucket (~2h nominal, limited by hourly granularity), then
**overshoots to ~203% of baseline (4,355 samples/h) around +3h** as the priority queue
(`STATS_PRIORITY_BATCH=600/tick`, hot-tier-first) drains the backlog of videos that
missed their poll, before settling to steady state by about +4h. See
`g_blackout_detail.png`, `g_blackout_recovery.png`.

## Finding #3 — the likes-NULL rate is not one thing across the whole window

`AGENT_BRIEF.md` states `video_stats.likes` is 4.5% NULL, "`/next` fetch failures, not
zero likes." That is only true **from 2026-06-08 14:31:40 UTC onward**. Before that,
`apps/worker/src/jobs/poll-stats.ts` hard-coded `likes: null` — there was no `/next`
call at all. Commit `56a2b2f` (2026-06-08 16:31:40 +02:00) is the one that added
`next(videoId)` + `extractLikes()`. Confirmed directly in the data:
`likes_null_rate` is **100% for the week of 2026-05-25** and **93% for the week of
06-01**, then drops to a stable **0.3–1.7%** for every week after 06-08 (see the
bottom panel of `g_hourly_overview.png`, with the ship date marked). **Any family
using `video_stats.likes` null rate as a failure signal, engagement input, or Benford
population over the full window needs to exclude everything before
2026-06-08 14:31:40 UTC** — before that date, NULL means "the feature didn't exist,"
not "YouTube/`/next` failed." After that date, the genuine failure-rate proxy has a
small but real positive correlation with hourly throughput (Spearman ρ=0.106,
p=1.8e-6, q=7.0e-6, n=2,024 non-gap hours) — busier hours see marginally more `/next`
failures, plausibly rate-limiting or hitting more very-fresh (metadata-not-yet-
stable) hot-tier videos. `[observational+controls]`

## Finding #4 — the "warm" tier: badly under-served, chronically mistiered, and 82% of the whole table

Three things compound here, all directly supported by the data:

1. **Under-served.** `videos.tier` (the column `scheduler.ts` itself reads to decide
   polling deadlines) implies hot=5min / warm=1h / cool=6h / cold=24h. Gap-masked
   inter-sample-interval ECDFs (`g_tier_cadence_ecdf.png`, n=3,271,387 intervals)
   show: hot median 9.2 min (1.84x target), **warm median 224.7 min (3.75x target,
   only 8.2% of intervals land within 2x target)**, cold median 1440.3 min (on
   target). Cool is the outlier in the other direction at 60.3 min (0.17x target,
   i.e. served *faster* than promised) — most plausibly explained by archive-backfill
   fast-track bursts landing multiple close-spaced one-time polls on newly
   discovered cool/cold videos rather than steady 6-hourly re-polling; not provable
   without job-level logs (`api_calls`). `[speculative]`
2. **Chronically mistiered.** `tierFromPublishedTimeText()`
   (`apps/worker/src/jobs/discover-channel.ts`) sets a video's tier once from the
   relative-time text shown at discovery/rediscovery, and **only refreshes it if the
   video reappears in a later `discover-channel` listing pass.** Cross-tabbing stored
   `videos.tier` against an age-implied tier from `published_at`
   (`g_tier_staleness.png`) shows **6,875 of 7,627 stored-"warm" videos (90%) are
   actually >30 days old** — frozen at "warm" (hourly polling) since they aged out of
   their channel's recent-uploads listing and stopped being rediscovered.
3. **82% of the table's entire lifetime sample budget** (3,086,603 of 3,779,942
   `video_stats` rows, all-time) is attributed to videos currently tiered "warm"
   (`g_tier_sample_waterfall.png`) — cool and cold combined are only 18%, hot 0.3%.
   Given point 2, a large share of that 82% is almost certainly hourly polling spent
   on years-old archive videos that should have demoted to cool/cold long ago. This
   is the single largest, most concrete lever on collector capacity in the whole
   audit: fixing tier demotion (re-evaluate tier on a schedule independent of
   rediscovery, not only when a video happens to resurface in a listing) would very
   plausibly free the majority of the collector's real-world throughput ceiling for
   genuinely time-sensitive hot/warm content.

## Finding #5 — kiosk data is a census of ~42 plays, and a chunk of it looks like staff testing, not visitors

`kiosk_scores` has 42 rows across 6 registered players (`kiosk_players`) plus the
pooled `guest` identity (35 of 42 rows). Activity is **not continuous traffic**: it
falls into 14 tight bursts (`g_kiosk_session_rug.png`, gap>90min = new session),
spanning 2026-06-25 to 2026-08-31 with long silent stretches between. The
2026-08-29 09:58–10:04 burst is distinctive: five plays across four player
codes in six minutes, including a badly-scanned code that is literally the
kiosk's own QR-login URL (`https://kiosk.datenkrake.gastspiel.rath.li/badge/DK-0001`)
and a garbled binary-looking code (`C(Ndate<Y`), both named "Jürgen," alongside a
clean "DK-0001" named "Christian." That date is exactly the `kiosk-electron` shell's
ship window (commits 2026-08-28 23:14 → 2026-08-29 00:04, the unclosable fullscreen
TV app with QR/device-flow login). The likeliest read is hardware/login
troubleshooting by the team standing up the physical kiosk, not public visitors.
`[speculative, medium confidence]` One registered player (`fds`, display name "df")
has zero plays — created an identity and never used it.

## Cross-reference: windows other families should mask or flag

| Window (UTC) | What | Who should care |
|---|---|---|
| 2026-05-25 20:06 → ~2026-06-08 | Ramp-up: onboarding-wave bursts + true zero-sample stalls interleaved (see `collector_gaps.csv`, severity `moderate`/`serious` rows) | Any velocity/changepoint test starting near the beginning of the window (C, D) |
| 2026-05-25 20:06 → 2026-06-08 14:31:40 | `video_stats.likes` is 100%/93%-then-declining NULL **by construction** (feature not yet shipped), not a failure signal | Anyone using `likes` NULL rate, like-ratio Benford, or engagement ratios over the full window (A, E) |
| **2026-08-07 00:00 → 2026-08-15 14:00** | **207h total blackout, 205 fully-zero hours** — hard-exclude from every velocity/changepoint/"counter went backwards" test | Everyone (A, B, C, D, E) — this is `PLAN.md`'s own mandated exclusion window, confirmed precisely here |
| 2026-08-15 14:00 → ~18:00 | Catch-up overshoot to ~204% of baseline throughput as the backlog drains | C (changepoint/velocity tests should expect a real, innocent spike here) |
| Recurring single hours at ~01:00/04:00/07:00/22:00 UTC, 2026-08-17 onward | Low-severity recurring troughs (`collector_gaps.csv` severity=`minor`, confidence=`low`), consistent with tier-composition/queue periodicity, not incidents | Anyone doing hour-of-day seasonality analysis (C, F) — don't read these as anomalies |
| Any window | Stored `videos.tier` is frequently 1-3 tiers stale relative to video age (90% of "warm") | Anyone conditioning on `videos.tier` as an age proxy (D's partial correlations, C's tier-stratified analyses) |
| 2026-09-12 (export day) | `analysis_network` (147 rows) generated within a 41-minute window that day, in tension with `MAPS_ENABLED=0` currently reported — see Part 3 below | E/§5.3 network analyses relying on `analysis_network` freshness |

## Part 2 — kiosk summary

See `findings.md` for the ranked list. Headline numbers: 6 players, 42 scored plays
(boerse 23, aufrufe 10, varianten 5, verbindungen 2, sponsoren 1, kanal 1 —
`g_kiosk_waffle_games.png`).

### `kiosk_seen` (343 rows) — the depth-of-play table, not a duplicate of kiosk_scores

`kiosk_seen` records every item (`videos.id` for most games, a curated-group string
for `verbindungen`, a `videoId::Name` product tag for `preise`/`friedhof`) a player was
ever *shown* in a game, so the kiosk can deal only fresh rounds cross-device. It is
the only record of how much content a player got through, independent of whether they
finished the round with a score — and turns out to be the largest and most
informative of the four kiosk tables. `g_kiosk_waffle_seen.png` breaks all 343 rows
down by game (boerse 184, aufrufe 63, varianten 43, verbindungen 21, kanal 17,
sponsoren 9, preise 5, friedhof 1 — the last two never produced a `kiosk_scores` row
at all, i.e. `preise`/`friedhof` are browse-only tabs with no completion event to
record). `data/kiosk_seen_per_player_game.csv` and
`data/kiosk_seen_vs_plays_by_game.csv` have the full breakdown; three things are
honestly computable at n=343:

* **Engagement depth** (items seen ÷ plays recorded, per game):
  boerse 8.0 items/play, verbindungen 10.5, kanal 17.0, sponsoren 9.0, varianten 8.6,
  aufrufe 6.3 — every scored game shows multiple items browsed per completed round,
  consistent with a "guess/react per round, several rounds per play" game shape
  rather than one item per play.
* **Pool exhaustion — was the anti-repeat mechanism ever actually exercised?** No.
  Comparing the most items any single player saw in a game against an estimated item
  pool (`data/kiosk_seen_pool_exhaustion.csv`): boerse 163/~22,410 corpus videos
  (0.7%), aufrufe 63/~22,410 (0.3%), varianten 19/7,823 videos-with-a-variant (0.2%),
  verbindungen 21/~196 `connections-groups.ts` entries (10.7%, the closest anyone
  got). Every game's true in-app candidate pool is very likely a curated subset
  smaller than these ceilings, so even verbindungen's 10.7% is an upper bound on how
  close anyone came to running out of fresh items. Nobody exhausted anything.
* **Session alignment:** 320/343 rows (93%) fall within ±30 minutes of one of the 14
  `kiosk_scores` session bursts identified in Part 1; the remaining 23 are items shown
  without a matching completed round nearby (someone browsing without finishing).

### `kiosk_balances` (3 rows) — explicit justification (n too small for inference)

Three rows cannot support any distributional or trend claim, and this report does not
attempt one. What the table's *structure* supports, as a functional statement: it is
keyed on `(player_code, game)` with no device or session column
(`packages/db/src/schema.ts`), so a Video-Börse balance is attached to a player
identity, not to a physical kiosk terminal — confirming the depot is designed to
follow a badge across kiosk units rather than reset per-device, per the schema
comment ("kept in the DB ... so the depot follows the player across kiosk devices").
The three values themselves: Christian/DK-0001 1818, Jürgen/C(Ndate<Y 1763,
Gast/guest 45 (whole euros, `data/kiosk_balances.csv`). The data cannot independently
confirm two *different* physical terminals were actually used — no device identifier
is recorded — only that the design does not preclude it; that would take a
device/terminal column to become a measured claim rather than a design one.

`sponsor_quiz_config` has 0 rows: per the schema comment ("A sponsor with no row
counts as enabled...") and `apps/api/src/sponsors-config.ts`'s 59-brand `SPONSORS`
whitelist, this means nobody has ever saved a customised selection — the sponsor quiz
has run with the full default whitelist, unmodified, for its entire life.

## Part 3 — orphan tables

`g_orphan_tables_staleness.png` + `data/orphan_tables_staleness.csv` cover all eight:
`analysis_video` (57% of videos, continuously updated), `analysis_channel` /
`analysis_comments_channel` (100% of channels, a rolling ~10-minute cache per
`scheduler.ts`'s "channel aggregates every ~10 min" job — always fresh, not a
backfill), `analysis_comments_video` (9% of comment-eligible videos, continuously
growing backlog, not frozen), `analysis_llm_video` (890 rows / 4.0% of videos, frozen
2026-06-07→09, a one-off manual backfill per project memory — falls further behind
every day the corpus grows), `analysis_llm_sponsor` (201 `brand_key` rows, frozen to a
single day 2026-06-10, keyed on raw detected brand mentions — a broader, different set
than the 59-brand curated whitelist), `analysis_network` (147 rows across
`brands`/`thumbnails`/`transcript_terms` ×47 channels + 1 global each, plus one each of
`channels`/`commenters`/`keywords` — all generated within 41 minutes on the export day
itself, oddly fresh given `MAPS_ENABLED=0` is the current state per project memory;
either briefly re-enabled for this audit or this generation predates the current
disablement, not resolvable from the snapshot), `comments_meta` (100% by construction,
continuously refreshed bookkeeping, not a derived cache). `channel_posts` (437 rows,
38/47 channels use the Community tab at all; `published_text` is a relative-age string
at capture time, e.g. "vor 1 Jahr" ×144 — no absolute date recoverable; `votes_text`
parses numerically for 93% of rows, median 8 votes, max 635 — `g_channel_posts_published_text.png`).

## Statistical hygiene

4 hypothesis tests total (1 in script 90, 3 in script 92), BH-FDR at q=0.05
(`data/test_battery.csv`) — all 4 reject. Bootstrap CIs (`dk.boot_ci`, n=2000,
seed=0) used for tier-interval medians. No Benford/monotonicity work here — that is
Families A/B's territory; this family only touches collector-timestamp and kiosk
data.

## Kiosk-worthy finding, German

Der 207-Stunden-Ausfall vom 7. bis 15. August war kein Programmierfehler, sondern ein
Serverumzug: Der Sammel-Dienst lief vorher auf einer Maschine mit nur 8 GB Arbeits-
speicher, die schon vorher an ihre Grenzen stieß. Beim Umzug auf einen neuen Server
mit 12 GB stand die Datensammlung komplett still — 205 von 207 Stunden lang kam buch-
stäblich keine einzige neue Messung herein. Direkt nach dem Umzug wurde in wenigen
Stunden nachgeholt, was verpasst wurde: Die Sammelrate schoss kurzzeitig auf das
Doppelte des Normalwerts, bevor sie sich wieder einpendelte.
