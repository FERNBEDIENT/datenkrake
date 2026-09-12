# Per-channel report spec

47 channel reports are written by four agents. They must be **comparable**, which means
identical structure, identical figure set, identical naming — a reader flipping between
`channels/spielundzeug/` and `channels/smarthuette/` should find the same things in the
same places. Deviate only to *add* a channel-specific section at the end.

Read `AGENT_BRIEF.md` first; everything in it applies.

## Output location and naming

```
analysis/audit-2026-09-12/channels/<slug>/README.md
```

`<slug>` is the `slug` column of `data-snapshot/channel_features.csv` (already filesystem-safe).

Figures go through `dk.save()` with:

* `name  = "ch_<slug>_<key>"` (the `<key>`s are fixed below)
* `level = "channel"`, `scope = "<handle>"`
* `script`, `tables`, `n`, `date_range` as always

## Mandatory sections, in this order

### 1. Identity
Handle, title (verbatim), channel id, tracked since, onboarding cohort, its group
membership on all six a-priori dimensions, subscribers (latest observed), videos tracked,
shorts / livestream counts. A short table, no prose.

State the two structural caveats that apply to every channel: `channels.country` and
`channels.created_at` are NULL for all 47, and archive videos were backfilled at
onboarding so `videos.first_seen_at` is not publication time.

### 2. Corpus shape
* `<key>=archive` — publication timeline: videos per month over the channel's whole
  archive, with the tracking-start line marked. Mark the pre-tracking region clearly: we
  know those videos exist but never observed their growth.
* `<key>=duration` — duration distribution (note the 32.5% corpus-wide NULL rate; report
  this channel's own NULL rate).
* `<key>=viewtail` — view distribution: CCDF on log-log **and** a Lorenz curve with the
  Gini coefficient. One figure, two panels.

### 3. Growth and dynamics
* `<key>=growth` — small-multiples grid of view trajectories for the channel's most-
  sampled videos (pick by sample count, state the rule), gap-masked.
* `<key>=velocity` — view-rate distribution, and the channel's median decay shape.
* `<key>=cadence` — upload rhythm: weekday × hour publishing heatmap for the archive.

### 4. Engagement
* `<key>=engagement` — like-rate and comment-rate (our fetch coverage, labelled as such)
  against views, hexbin or 2-D density, with the channel's own median marked and the
  corpus median for contrast.
* Robust-z outliers **within this channel** — the top few videos by |z| on each ratio, as
  a table with the video id, the title verbatim, the ratio and the z.

### 5. Editorial behaviour
* `<key>=edits` — title / description / thumbnail edit history: how many videos were
  edited, the publish→edit lag distribution, and whether `video_variants` shows YouTube
  was rotating A/B bundles on this channel (separate the two causes; a rotation is not an
  edit). If the channel has no edits, say so — that is a finding too.
* Titles: length / caps / emoji / marker profile versus the corpus, with CIs.

### 6. Data quality for this channel
Coverage: days with samples, sample density per video, tier composition, `likes` NULL
rate, and which flagged gaps from `data-snapshot/coverage_gaps.csv` hit this channel.
**Always name the 207-hour August blackout if it overlaps this channel's window** (it
overlaps nearly all of them). Anything in §3–5 that falls inside a gap is marked.

### 7. Anomalies and open questions
Ranked, each with a confidence level (high / medium / low / speculative) and **at least
one written innocent explanation**. If there is nothing anomalous, write that plainly —
"no anomaly survived the within-channel robust-z screen at |z|>3.5" is a real result.

Never accuse. These are identifiable people. `[quasi-experimental]` /
`[observational+controls]` / `[speculative]` tags on any causal sentence.

### 8. Kurzfassung (German)
One paragraph, plain German, for the kiosk. What is interesting about this channel in the
data. No marketing tone, no superlatives that the numbers do not support.

## Minimum-N gates

Binding, from `PLAN.md` §1. A channel with few videos or few samples gets the section
heading with `n too small (n=…)` under it, not a fabricated chart. `smarthuette` (37
videos, 17 subscribers, 1 comment) and `niles-maseberg`/`PowerHausAI`/`richardpolzer`
(9–28 videos) will hit these gates repeatedly — that is correct behaviour.

## Shared helper — already written, do not edit it

`scripts/ch_common.py` exists and computes everything the spec requires. **No batch agent
may edit it** (four agents run concurrently; an edit would corrupt the others' runs). Use:

```python
import sys; sys.path.insert(0, r"analysis/audit-2026-09-12/scripts")
from ch_common import load_corpus, channel_pack
corpus = load_corpus()                                   # ~5 s, once per process
pack = channel_pack("spielundzeug", corpus, script="scripts/ch_batch1.py")
```

`pack` is a dict with:

* `pack["stats"]` — every number §1–§6 needs (subscribers, videos, shorts/livestream
  shares, uploads_per_week, median duration + this channel's `duration_s` NULL rate,
  median views, `gini_views`, like/comment-rate medians **and the corpus medians for
  contrast**, sample counts, `day_coverage`, `likes_null_rate`, `tier_counts`,
  `comments_fetched`/`comments_disabled`, group memberships, and the `edit_*` block).
* `pack["outliers"]` — the within-channel robust-z table for §4 (video_id, title
  verbatim, views, value, metric, z; |z| ≥ 3.5).
* `pack["figures"]` — `{key: Path or None}` for the eight mandatory keys. Already saved
  and already in `manifest.csv`.
* `pack["gates"]` — `{key: "n too small (n=…)"}`. **Paste the gate string verbatim** under
  the section heading when a figure is None. Do not invent a substitute chart.

Note two things `ch_common` handles that you must describe correctly in prose:

1. `edit_median_lag_days` covers **only videos published after tracking began**.
   `edit_archive_edits_lag_unobservable` counts archive videos whose edit lag cannot be
   measured, because our first title observation is the onboarding backfill rather than
   the publication. Say this wherever you quote a lag.
2. `edit_edited_not_ab` vs `edit_retitled_while_ab` — the second group had YouTube
   rotating A/B bundles, which is not the creator editing anything. Keep them separate.

Your batch script (`scripts/ch_batch<N>.py`) loops your slugs, calls `channel_pack`, and
writes each `channels/<slug>/README.md`. Any channel-specific extra figure you add goes
through `dk.save` with `name="ch_<slug>_x_<yourkey>"` so it cannot collide.
