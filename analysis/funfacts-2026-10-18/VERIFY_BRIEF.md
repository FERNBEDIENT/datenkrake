# Verifier brief: break the facts

You are one of four verifiers. You get a quarter of the candidate facts the explorers
produced. Your job is to break each one. A fact that survives you goes on stage at a CCC
talk and onto a public kiosk, so be the person in the audience who checks.

Repo root: `C:\Users\info\Downloads\smart home dataminig`. Read
`analysis/funfacts-2026-10-18/BRIEF.md` first: it has the data access rules (DuckDB
read-only, helper tables, JSON keys) and, in its "Traps" section, the eighteen known
properties of the data that most often make a number wrong. Then `OPEN_DATA.md`.

Snapshot: `data/csv-2026-10-18/datenkrake.duckdb`, export 2026-10-18 22:08 UTC. Open it
`read_only=True`. Python: `.venv-analysis/Scripts/python.exe`.

## Procedure per fact

1. **Recompute the number from the raw tables with your own SQL, before you look at the
   explorer's query.** Only after you have your own number, open the explorer's `.sql`
   and compare. If you differ, work out who is right and why.
2. **Check n.** Is it one video, one channel, one week? Is a "per channel" statement
   driven by a channel with five videos? Is the top result a single outlier (fine only if
   the outlier is the fact)?
3. **If the fact touches views, likes, likes per view or growth:** apply the 24 August
   2026 split (compare only within one side, or show both sides agree), and the poll-tier
   filter (`videos.last_polled_at`, cold tier dead since 2026-06-30). Exclude intervals
   spanning the 2026-08-07 to 08-15 blackout and the ramp-up 2026-05-28 to 06-08. Treat
   isolated zero views and NULL likes as missing.
4. **If the fact compares across channels:** add a channel fixed effect. Does the
   comparison survive when each channel is normalised to itself (within-channel ranks,
   medians, or per-channel correlations)? If the fact is "channel X has the most Y", is
   that because X has the most videos, the most observation, or the most Y?
5. **Could a collector gap produce it?** The list is in
   `analysis/audit-2026-09-12/DATA_DICTIONARY.md` under "Known collection gaps", plus:
   `first_seen_at` is our fetch time, comment coverage is sprint-like, transcripts are
   auto captions, `thumbnail_features` covers the current thumbnail only, heatmaps cover
   a hot subset, LLM analyses cover 5 074 videos, SponsorBlock is sparse.
6. **Check the German sentence** against the number (same value, same unit, same
   direction, correct channel title from `channels.title`), and check it is one spoken
   sentence without a footnote. Fix wording if the number forced a change; otherwise
   leave it.
7. **Verdict:** `SURVIVES`, `WEAKENED` (with the corrected number and sentence), or
   `BROKEN` (with the reason in one sentence). When you weaken, lower the robustness
   score and recompute the sum. When your recomputation disagrees by more than rounding
   and you cannot resolve it, that is WEAKENED with both numbers shown.

Spend your time in proportion to the stakes: a superlative with an exact row id needs a
recount and a sanity check of the row, not a fixed-effect model. A cross-channel
behavioural claim needs the full treatment.

## Output

Write to `analysis/funfacts-2026-10-18/verify/<your-name>/`:

- `VERDICTS.md`: for every fact, the original block copied verbatim with the `verdict`
  line filled in: `verdict: SURVIVES` / `verdict: WEAKENED: <corrected number>; <why>` /
  `verdict: BROKEN: <why>`. Under the block, two to five lines: your number, your method,
  what you checked in steps 2 to 5. If you changed the fact or de line, put the corrected
  lines directly in the block and mark them `(corrected)`.
- `sql/`: your recomputation queries, `v<NN>_<slug>.sql` or `.py`, one per fact.
- At the end of `VERDICTS.md`, a table: fact title | explorer score | verdict | corrected
  score.

Do not read the other verifiers' folders. Do not write into the explorers' folders. Do
not touch the Postgres replica or production. Nothing that identifies a commenter.

Reply with only the final table (fact title | verdict | corrected score | one-line note).

## Traps the explorers found (apply these too)

- **DuckDB session TimeZone on this machine is Europe/Berlin.** A naive TIMESTAMP cast to
  TIMESTAMPTZ is read as Berlin time, so `timezone('Europe/Berlin', ts::timestamptz)`
  returns the UTC value unchanged. Start every session with `SET TimeZone='UTC'`, then
  convert. Hour-of-day and weekday facts hinge on this.
- **`was_livestream` marks the Streams tab, which includes premieres.** 15 channels have
  every long-form upload flagged (WeLoveTech 102 of 105, Marc testet..., Techpool,
  SmartHomeFox, appgefahren ...). Filtering `not was_livestream` drops half the long-form
  corpus since May. When an explorer did that, check whether the fact survives with the
  premieres kept (streams under one hour treated as normal uploads).
- **`is_short`** = listed in the Shorts tab or duration ≤ 60 s. 269 pre-2021 clips carry it.
- **channel_stats has first-poll glitches.** simon42's first row (2026-05-25 20:06) reads
  136 000, three minutes later 195 000. Use a common start date (2026-06-20) or daily
  maxima for subscriber comparisons; first-to-last comparisons can be fake.
- **Tipps, Tests & News returns different view counts within the same minute** (stale
  replicas). Clean by dropping polls below 90 % of the running maximum.
- **YouTube's ASR switched to punctuated output for 2025+ uploads.** fleschGerman and
  sentence statistics break across that line; word rates do not.
- **`analysis_comments_channel` was regenerated on export day** over the full comment
  store, `analysis_comments_video` is a stale subset (mostly May 2026). `totalComments`
  includes replies and the creator's own replies.
- **`music_tracks` holds people and objects too** (17 rows with empty artist). Filter
  `artist <> ''`.
- **Two explorers found the same fact with different numbers.** "The most replayed moment
  is the end of the sponsor read": F counts the marker containing end_ms (97 of 244,
  40 %), E counts that marker or the next (117 of 231, 51 %). If you get either, settle
  the definition and give one number for both. Same for "22 % of collected comments are
  creator replies" (J and K, same number, fine).
- Each explorer's `sql/` paths in a block are relative to that explorer's folder
  (`analysis/funfacts-2026-10-18/<theme>/`). Several themes have a `run.py` or
  `run_sql.py` that runs a multi-statement .sql read-only. Run scripts from the repo root.
- With 44 facts each, budget by stakes: a superlative or a count gets a recount; a
  behavioural claim with score 8+ gets the full treatment. Every fact gets a verdict.
