# Batch 2 notes

Channels: `TippsTestsNews haus_automation verdrahtet Smartzeug smartlivenet smartrev
appgefahren alles-automatisch abereinfach Flotomation carstensworld smarthuette`

Script: `scripts/ch_batch2.py`. Reports: `channels/<slug>/README.md`, one each.
Figures: 96 (8 mandatory keys x 12 channels), all through `ch_common`'s
`channel_pack()` / `dk.save()`. No channel-specific extra figures were added --
everything reportable was either already covered by the mandatory 8 or better
served by prose with exact numbers (see each README's §7).

## 1. `channel_features.csv` "subscribers" is stale for (at least) all 12 channels
in this batch -- likely all 47

**This is the most important finding from this batch and belongs in the
top-level synthesis / a data-pipeline fix ticket, not just a per-channel
footnote.**

`00_recon.py` builds the per-channel "latest subscribers" figure as:

```python
latest_cs = (cs.sort_values("observed_at").groupby("channel_id", as_index=False)
               .agg(subscribers=("subscribers", "last"), ...))
```

`channel_stats.observed_at` has a small number of NULL rows per channel (859
total across the snapshot; 12-30 per channel in this batch). pandas'
`sort_values` puts `NaT` **after every valid timestamp** in an ascending sort
by default, so `.groupby(...).agg(..., "last")` can return the subscriber
value from one of those NULL-timestamp rows instead of the row with the
actual latest `observed_at`. The NULL-timestamp rows are not near "now" in
any reliable sense -- they are just wherever they happened to fall in
insertion order -- so the resulting "latest" value is arbitrary, not simply
"one sample behind."

Recomputed the true latest (and peak) subscriber count per channel directly
from `channel_stats`, dropping the NULL-`observed_at` rows first. All 12
channels in this batch differ, several substantially:

| slug | csv `subscribers` | true latest (NaT dropped) | true peak | true min (window start) |
|---|---:|---:|---:|---:|
| TippsTestsNews | 308,000 | 395,000 | 395,000 | 294,000 |
| appgefahren | 15,900 | 16,800 | 16,800 | 15,700 |
| alles-automatisch | 13,600 | 14,300 | 14,300 | 13,100 |
| haus_automation | 136,000 | 137,000 | 137,000 | 136,000 |
| verdrahtet | 71,100 | 71,300 | 71,300 | 70,900 |
| Smartzeug | 36,400 | 39,500 | 39,500 | 35,500 |
| smartlivenet | 25,700 | 26,600 | 26,600 | 25,300 |
| smartrev | 24,200 | 24,300 | 24,300 | 24,000 |
| abereinfach | 9,240 | 9,390 | 9,390 | 9,200 |
| Flotomation | 3,260 | 3,480 | 3,480 | 3,180 |
| carstensworld | 1,250 | 2,280 | 2,280 | 864 |
| smarthuette | 14 | 17 | 17 | 12 |

Notably, in every one of these 12 channels the true latest value **equals**
the true peak -- i.e. once the NaT-sort artefact is corrected, there is no
real subscriber decline in this batch at all, just monotonic (rounded)
growth. The brief for this batch described smarthuette as having "17
subscribers at peak but only 14 at the latest observation"; that framing
traces back to this same bug and does not hold up once the NaT rows are
excluded (smarthuette's true latest observation, dated to the snapshot's own
2026-09-12 export time, is 17).

`channel_features.csv` is a shared data-snapshot artefact and this batch
follows the brief's instruction not to hand-edit it or `00_recon.py`.
**Recommendation for the synthesis pass / a follow-up**: re-run the
`latest_cs` aggregation in `00_recon.py` with `cs.dropna(subset=["observed_at"])`
before the sort, and re-export `channel_features.csv`. Until that happens,
every report in every batch that quotes `channel_features.csv`'s
"subscribers" column for "latest observed" is likely understating it; this
batch's READMEs report the corrected number in §1 with a note, but the other
batches' reports may not.

## 2. `ch_common.fig_growth` panel-title / tick-label collision

Visually confirmed on `ch_smarthuette_growth.png` and `ch_TippsTestsNews_growth.png`
(a small and a large channel -- so not data-dependent): in the 3x4
small-multiples grid, every panel title below the first row (`{video_id}
n={n}`) visually collides with the x-axis tick labels of the panel directly
above it. The grid (`dk.grid_fig`, `h=1.9` per panel) does not reserve enough
vertical space between rows for a title plus the row above's ticks. Text is
still individually legible with effort but the figure reads as cluttered.
This affects the `growth` figure for every channel across all four batches,
not just this one's 12 -- flagged in each of this batch's READMEs (§3) and
noted here for the synthesis pass. Not fixed here: `ch_common.py` is shared
and explicitly off-limits to batch agents while other agents are running
against it.

## 3. Cross-channel content pattern: giveaways and milestones dominate engagement outliers

Across 8 of this batch's 12 channels (haus_automation, verdrahtet, Smartzeug,
smartlivenet, smartrev, appgefahren, alles-automatisch, and to a lesser
extent abereinfach), the within-channel robust-z comment-rate outlier table
is dominated by videos whose titles explicitly say `Gewinnspiel` (giveaway),
`Verlosung` (drawing/raffle), or mark a subscriber milestone (`1000
Abonnenten`, `10.000 Abonnenten geknackt`, `Danke [Jahr]`). This is the
single most common "anomaly" shape in this batch and it has one consistent,
high-confidence innocent explanation each time: a giveaway that requires a
comment to enter, or a celebration post, mechanically produces a
comment-per-view ratio many multiples of the channel's typical ratio. None of
these co-occur with a view-count spike + collapsing ratio (the PLAN.md §E3
"bought-view signature" joint condition), so none of them fit that screen
either. Worth a line in the top-level synthesis: this pattern alone accounts
for a large share of all "high |z|" cells across the corpus and should not be
treated as suspicious by default.

A related, smaller pattern: several channels (abereinfach, carstensworld)
show multiple videos tied for an identical, negative `reply_rate` z (e.g.
-5.429, -5.396) in their outlier tables. This is a MAD-floor artefact of
`robust_z`: when most videos in a channel get zero creator/community
replies, `reply_rate = 0` is the *typical* case, and every zero-reply video
gets flagged as equally far below the (small, non-zero) channel median. It
looks like several independent anomalies in the table but is one structural
fact restated multiple times. Worth documenting once at the top level rather
than letting every channel report rediscover it independently.

## 4. Shorts-discovery duration NULL rate

`Flotomation` (87.4% Shorts, 87.1% `duration_s` NULL) and, to a lesser
extent, `TippsTestsNews` (42.9% Shorts, 37.1% NULL) show a duration-NULL
rate that tracks their Shorts share closely. Per
`apps/worker/src/jobs/discover-channel.ts`, Shorts are discovered via a
separate shelf that "carr[ies] no duration badge, so the duration heuristic
can't catch them" -- this is a structural property of the discovery source,
not a channel-specific collector failure. Worth stating once at the
top level so individual channel reports don't each need to re-derive it:
**a channel's Shorts share is a lower bound on how much of its duration-NULL
rate is explained by discovery mechanics, not missing collection effort.**

## 5. `alles-automatisch`: a genuine, dateable bulk description rewrite

Not a `ch_common` limitation, a real finding: 265 of alles-automatisch's 427
video descriptions (62%) were rewritten within a 2-day window
(2026-06-10/11), confirmed by text diff to add links to a companion website
(`alles-automatisch.de/videos/...`). This is the most distinctive
editorial-behaviour finding in this batch -- see that channel's README §5/§7
for detail. Flagging here in case the synthesis pass wants to check whether
other channels in the corpus show a similar dated bulk-edit signature (this
batch did not find one elsewhere; the next-highest description-multi-edit
share in this batch is TippsTestsNews at 0.6%).

## 6. Minimum-N gates in this batch

Only `smarthuette` hit a gate: `outlier_reply_rate: n too small (n=1; need
20)` (comments_fetched=1 for the whole channel). All 8 mandatory figures
(`archive`, `duration`, `viewtail`, `growth`, `velocity`, `cadence`,
`engagement`) cleared their minimum-N thresholds for all 12 channels,
including the two smallest (`carstensworld` at 54 videos, `smarthuette` at
37) -- `carstensworld` in particular clears every single gate despite being
almost as small as `smarthuette`, because its per-video sample density
(348/video) and comment coverage are both much higher.

## 7. Other things worth knowing

* `appgefahren`'s comment-rate outlier table includes three videos with
  `Hueblog` in the title (a Philips-Hue-focused sub-brand identity) alongside
  appgefahren's own advent-calendar giveaway. Speculative, but worth the
  synthesis pass checking whether any other channel in the corpus shares
  cross-posted content with a differently-named sub-brand.
* `carstensworld` has the highest A/B-rotation share by proportion in this
  batch (11/54 = 20.4%) while its own manual retitling (outside rotation) is
  zero -- all observed title churn on that channel is YouTube's doing.
* Video-count-to-true-subscriber ratio was checked across all 47 channels
  (not just this batch) to place `appgefahren` (0.119) correctly: it ranks
  4th in the full corpus, behind `smarthuette`, `pixeledi`, and the 12-video
  `FERN.BEDIENT` -- not the corpus maximum as the batch brief suggested, but
  clearly the most extreme among channels with more than 500 videos.
