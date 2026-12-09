# Prompt: find more outliers and interesting statistics in the Datenkrake data

Paste everything below the line into Claude Code, from the repo root.

---

## Mission

Hunt the Datenkrake database for **outliers** (the one video, channel, hour, word or
moment that does not fit) and for **statistics that were not in the first fun-facts run**.
The output is the same kind of ranked, verified, German-sentence collection as
`analysis/funfacts-2026-10-18/`, plus a chart for every fact that earns one, in two
editions: all 47 channels, and the kiosk edition without the hidden channels.

Read `analysis/funfacts-2026-10-18/README.md`, `FACTS.md`, `SUPERLATIVES.md` and
`DEAD_ENDS.md` before anything else. Those 148 facts, 63 records and 206 nulls are
**done**. Do not find them again. A fact that is a refresh of one of them must say so and
bring a sharper angle, otherwise it is not a result.

Use many subagents in parallel, all on `opus`: about twelve explorers, four verifiers,
one chart pass, one curator (you). Breadth first, verification second, charts third.

## 1. Data access

Same as the fun-facts run; the scripts exist and take a date:

```sh
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/export_csv.py data/csv-<date>
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/load_duckdb.py data/csv-<date>
.venv-analysis/Scripts/python.exe -I analysis/funfacts-2026-10-18/scripts/flatten_json.py data/csv-<date>
```

That gives `data/csv-<date>/datenkrake.duckdb` with the 23 open-schema tables and the
helper tables `transcript_segments`, `heatmap_markers`, `ad_segments`, `music_tracks`,
`video_stats_latest`. Record the export timestamp from `EXPORT.txt`; every number cites it.
`data/csv-2026-10-18/` is the previous snapshot, keep it for before/after comparisons.

Then add the kiosk's hidden-channel list as a table, so every query can exclude it:

```sh
# read-only on production; the table is not in the open schema
ssh -i ~/.ssh/id_colo_ed25519 ubuntu@62.176.249.205 "sudo docker exec datenkrake-postgres-1 psql -U datenkrake -d datenkrake -At -F',' -c \"select k.channel_id, c.title from kiosk_channel_config k join channels c on c.id=k.channel_id where not k.visible\"" > analysis/outliers-<date>/kiosk_hidden_channels.csv
```

Load it into the DuckDB file as `kiosk_hidden_channels(channel_id, title)` (one read-write
open, before any agent starts; afterwards every agent opens read-only). On 2026-10-03 the
hidden set was Daniel Klozbücher / IT-ION GmbH, SmarterAtHome, TechLicious, Tipps, Tests &
News, WeLoveTech, appgefahren, c't 3003 and pixeledi Tech Hub; check again, it changes.

Environment: `.venv-analysis/` has numpy, pandas, scipy, matplotlib, statsmodels,
networkx, duckdb, psycopg. Run Python with `-X utf8` (the console is cp1252). Do not pip
install. Never connect to the replica once the snapshot exists. Never write to production.

## 2. What you must know before you believe a number

All of `analysis/funfacts-2026-10-18/BRIEF.md` §Traps and `VERIFY_BRIEF.md` §Traps the
explorers found. The short list, because every one of them produced a false outlier last
time:

- Views changed meaning on 24 August 2026 (count from the first frame). Split there.
- The cold tier has not been polled since 2026-06-30; most of cool is behind. Check
  `videos.last_polled_at` before calling a value current.
- `was_livestream` includes premieres: 15 channels have every long-form upload flagged.
  Never filter it out without checking what you lose.
- A zero in `video_stats.views` can be a missing field; NULL likes is a failed fetch; a
  poll below 90 % of the running maximum is a stale replica (Tipps, Tests & News).
- A big jump right after a polling gap (the 207-hour blackout 2026-08-07 to 08-15, the
  ramp-up 2026-05-28 to 06-08, or any gap over 2 h on that video) is the counter
  catching up, not an event.
- `channel_stats` first polls can be glitches (simon42: 136 000, then 195 000 three
  minutes later). Use daily maxima from a common start day.
- Subscribers are display-rounded; views are truncated.
- `uploaded_at` equals `published_at`; `first_seen_at` is our fetch time; videos seen
  before `published_at` are scheduled premieres with 0 views, not detection lag.
- Transcripts are auto captions; `[Musik]` and `[Gelächter]` are tags; YouTube's ASR
  switched to punctuated output for 2025+ uploads; DuckDB `\b` fails next to umlauts;
  DuckDB's session TimeZone on this machine is Europe/Berlin (`SET TimeZone='UTC'` first).
- `analysis_comments_channel` counts the creator's own replies inside every aggregate
  (22 % of all collected comments are creator replies; WeLoveTech 173 per 100).
- `thumbnail_features` is the current thumbnail only; Shorts thumbnails hash to pillarbox
  stripes; the face detector counts keycaps.
- The LLM analyses cover 5 074 videos, SponsorBlock mostly two channels, heatmaps 2 037
  hot videos, music credits only videos polled since 2026-06-25.
- `unnest(from_json())` over the whole transcripts table spills 14 GB. Use the helpers.

## 3. What counts as an outlier

An outlier is a row whose value is far from what its own context predicts, **after** the
traps above are ruled out. Every outlier candidate carries four things:

1. **The expectation.** What the value "should" be: the channel's own median, the
   channel-and-side-of-24-August median, the video's own earlier polls, the niche that
   week. Never the pooled corpus (that is the channel-effect trap from the audit).
2. **The residual.** How far off, in a unit a person understands: "14 times the channel's
   median", "the only one of 704", "3 500 views in a 10-minute poll while the previous
   hour had 200". Robust z (median and MAD) is fine for ranking, not for the sentence.
3. **The mechanism check.** Which of the traps could produce it, and the query that shows
   it does not: the poll before and after, likes moving with views, the premiere flag,
   the tier, the re-upload, the ASR tag.
4. **The story, if the data has one.** The title, the date, the sponsor, the comment
   themes from `analysis_llm_video`, an event (IFA, Prime Day, a product launch, a
   YouTube policy change) that is visible in other channels the same week. If the data
   does not say why, the sentence does not say why.

Score outliers on the five axes from the fun-facts run (surprise, concreteness,
robustness, tellability, visual, 0 to 2 each); robustness here means "the mechanism
check passed and the outlier persists across polls or across the next snapshot". Under 6
is out. Also keep "anti-outliers": the most typical video of a channel, the median
everything, for the kiosk's sense of scale.

## 4. The explorers

One `opus` subagent per theme, all at once, each with this file, the DuckDB path, the
export timestamp, the previous run's FACTS.md as the list of what not to repeat, its own
folder `analysis/outliers-<date>/<theme>/`, at most 15 candidates in the format of §6,
sql per number, `dead_ends.md`. Not reading each other's folders.

**P. Video outliers in views.** For every long-form video published in the window with
polls through 72 h: views at 72 h vs the channel-and-side median; the top and bottom
residuals per channel; the video that is the biggest share of its channel's views in the
window; the video that reached its channel's median in the shortest and the longest
time; videos that lost views (true decrements over 1 % that persist), videos whose
counter froze for a day and then moved. Within channel only. Both sides of 24 August.

**Q. Engagement outliers.** Likes per view, comments collected per view and (where the
LLM covers it) sentiment, all as residuals from the channel-and-side median. The video
with the most likes relative to its channel, the one with the fewest. Shorts vs
long-form separately. Videos where likes stopped moving while views kept going (A001 was
one; find the full list and the distribution). The giveaway and the "100 000 Abonnenten"
videos as a class: do they always top likes per view?

**R. Moments.** The biggest valid single-poll gains (gap under 2 h, likes moving, not
after a blackout) per channel; the hour of the week with the most niche-wide view gain;
days when more than a third of the channels gained above their median (events); the day
with the most new videos per visible channel; the quietest full week. Compare each
moment against the upload calendar and the LLM topics of that week.

**S. Channel outliers.** Residuals of growth vs size (subscribers gained per 1 000 vs the
niche's fit on log size); cadence breaks (changepoints in uploads per week, median
duration, speaking rate, thumbnail text, title length; PELT with a penalty sweep, the
audit's open follow-up); the channel with the most videos that are its own channel's
outliers; format switches (podcast to video, Shorts pivot) with the date and the before
and after medians. The channel whose videos vary the most in length and the one that
never varies.

**T. Replay-curve outliers.** Among the 2 037 heatmaps: the curve with the latest peak
that is not the end screen, the spikiest curve not explained by an ad end, the curve
with two equal peaks furthest apart, the video whose peak is a price (join the
transcript), the channel whose curves are least like each other. Everything with
premieres kept.

**U. Language outliers.** Extend "each word has one owner" (D009): the full list of words
that one channel says more than half of, above 200 occurrences, ranked by exclusivity;
the video with the most unusual vocabulary for its channel (TF-IDF against the channel);
the channel whose speaking rate varies most video to video; the longest stretch of a
video without a word; the transcript that is one long sentence; the first and last
spoken occurrence of this year's product names (Matter 1.4, Thread, the iPhone 17 ...).

**V. Title, thumbnail and description outliers.** The title that is least like its
channel's other titles (character n-grams); the video that got the most title versions
relative to its channel; the thumbnail that is furthest from its channel's palette
(avgHex distance); the description that changed most often; the description with the
most codes; the video whose title and transcript share the fewest words (`analysis_channel.
titleTranscriptOverlap` per video, recomputed); emoji-only titles; titles that are a
question the transcript answers with "nein".

**W. Cross-table contradictions.** Sponsor in the description but no ad segment and the
reverse; LLM `topics` that do not appear in the title; videos the heatmap says people
replay at the sponsor read (the 2 of 244); a title with "Test" and no product in the LLM
products list; `comment_counts.comments_disabled` on a video with collected comments;
`video_count` in channel_stats vs our count per channel, over time (did a channel delete
videos in the window, and which).

**X. Second-snapshot facts.** With `data/csv-2026-10-18/` as the earlier snapshot: which
videos gained the most since then relative to their channel, which titles changed between
snapshots (creator edits, not A/B), which thumbnails were replaced, which channels crossed
a milestone, which old videos woke up (cold-tier videos re-polled only if the tier was
fixed; otherwise say the cold tier is still dead and skip).

**Y. Distributions worth a chart.** Statistics, not single rows: Gini of views per channel
within the window; the share of a channel's window views that its top video holds;
median views at 72 h per channel on each side of 24 August as a slope chart; the
duration histogram per channel as ridges; the time-of-day of comment collection (ours,
to show it is ours); the spacing between uploads per channel as a strip; the A/B test
length distribution; the replay-peak position distribution per channel. Each one with
the number that makes it a sentence.

**Z. Records, second pass.** The superlatives the first run did not compute: most
consecutive days with an upload; longest title run of one word; the most expensive
product mentioned (from `analysis_llm_video.products` with prices in the transcript);
most brands in one video; the longest sponsor read relative to runtime; the biggest
subscriber gain in one week; the video with the most distinct commenters per comment;
the most "Danke" per comment on a visible channel; the thumbnail with the most faces that
are faces (biggestFaceFrac above 0,02). One long table, exact row ids, no scoring.

**K2. Kiosk edition.** Not an explorer: a rule. Every explorer reports each number twice
where a hidden channel is involved: all 47, and without the hidden channels. The
German sentence in the candidate block is the kiosk edition (no hidden channel named).

## 5. The verifiers

Four `opus` verifiers, a quarter of the candidates each, as in
`analysis/funfacts-2026-10-18/VERIFY_BRIEF.md`, plus for outliers:

- Re-derive the expectation and the residual with a different baseline (channel median
  vs channel-and-month median vs the video's own history) and report whether the rank
  holds.
- Pull the five polls before and after the moment and paste them in the verdict.
- For every "biggest" check the runner-up: if the gap to second place is inside the
  rounding or the poll spacing, the sentence says "one of the biggest".
- Verdicts SURVIVES, WEAKENED (corrected residual), BROKEN (the mechanism).

## 6. Candidate format

The fun-facts block, with two more lines:

```
### <short English title>
- fact: <one sentence, English, with the number>
- de: <one spoken German sentence, kiosk edition, no hidden channel named>
- number: <value> | expected: <baseline and its value> | residual: <ratio or z> | n: <size> | window: <range>
- mechanism: <which traps were checked and how they were ruled out>
- source: <tables> | sql: <path> | figure: <path or none>
- score: surprise <0-2> concreteness <0-2> robustness <0-2> tellability <0-2> visual <0-2> = <sum>
- caveat: <the one thing that could make this wrong>
- verdict:
```

## 7. Charts

One chart pass after verification, by theme, following
`analysis/funfacts-2026-10-18/charts-kiosk/CHART_BRIEF.md` and using
`analysis/funfacts-2026-10-18/charts-kiosk/chartstyle.py` (dark, German, NAKO numbers,
no title in the image, metadata in the PNG, `mit-hinweisen/` and `ohne-hinweise/`, CSV
and script next to each PNG). For an outlier the chart is the context plus the one point:
the channel's videos as muted dots, the outlier in the accent colour, the expectation as
a line. Kiosk edition only (hidden channels removed); draw the all-47 version only when
the fact is about a hidden channel and the talk needs it, into `charts-all/`.

## 8. The curator

1. Drop BROKEN, apply WEAKENED corrections, rank by score, then by distance from the
   kiosk and from the first run.
2. `analysis/outliers-<date>/OUTLIERS.md`: top 40 outlier cards; `STATS.md`: the
   distribution facts from theme Y with their charts; `RECORDS.md`: theme Z after
   verification; `FACTS_DE.md`: the German sentences, numbered, grouped; `facts.json`
   for the kiosk with `hidden_channels` and `kiosk_safe` fields; `DEAD_ENDS.md`;
   `README.md` with the snapshot timestamp, the hidden set used, who did what, what to
   look at next.
3. Append the new traps to the memory and to
   `analysis/funfacts-2026-10-18/VERIFY_BRIEF.md`'s trap list for the next run.

## 9. Rules

As before: every number has a `.sql` or `.py` that reproduces it from the snapshot;
nothing identifies a commenter; creators by channel title, no speculation about income,
health or private life; sponsor facts are about the ads; no invented names for things;
plain prose, short sentences, no em dashes, no "fascinating", no "delve". The hidden
channels are never named in a kiosk-edition sentence, chart, CSV or README.
