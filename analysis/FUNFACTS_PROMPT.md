# Prompt: find the most interesting facts, stats and diagrams in the Datenkrake data

Paste everything below the line into Claude Code, from the repo root.

---

## Mission

Mine the whole Datenkrake database for the things people will actually repeat: surprising
numbers, superlatives, odd patterns, clean comparisons and diagrams that explain themselves
in three seconds. The output is a ranked collection of facts for the CCC talk, the kiosk
and the open-data page, each one with the SQL that produced it, a figure where a figure
helps, and a one-line German version.

This is **not** another forensic audit. `analysis/audit-2026-09-12/` already did the fraud
hunt, the Benford tests, the collector bug list and the data dictionary. Read it, reuse its
corrections and caveats, and do not re-run it. The question this time is simply:
**what in here is interesting, and is it true?**

Use many subagents in parallel. Run every subagent on the `opus` model. The plan below
assumes about fifteen explorers, four verifiers and one curator. Spend tokens on breadth
first and on verification second. Do not spend them on polishing one chart.

## 1. Data access

Prefer the public read replica. No tunnel, no secrets, no risk to the worker:

```
postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake
```

Schema `open` is the default. `OPEN_DATA.md` in the repo root documents every table, the
JSON column shapes and twenty example queries. Read it in full before writing SQL.

Limits on the replica: 60 s per query, 40 connections for everyone, read-only. So do this
once at the start, before the explorers launch:

- Export every table to `data/csv-<YYYY-MM-DD>/` with `\copy ... CSV HEADER`. Record the
  export timestamp from the DB clock in `data/csv-<date>/EXPORT.txt`. Every number in the
  final report cites that timestamp.
- Load the CSVs into a local DuckDB file `data/csv-<date>/datenkrake.duckdb` so the
  explorers can run heavy joins and window functions without touching the server.
  Parse timestamps with an explicit ISO 8601 format. Postgres CSV trims fractional seconds,
  and `errors="coerce"` style parsing silently drops rows.
- `data/csv/` and `data/datenkrake.dump` are a stale May 2026 snapshot. `data/csv-2026-09-12/`
  is the audit snapshot, a month old. Neither is current. Pull fresh.

The comments table itself is not in the open schema (privacy). Everything else is. If a
fact needs the raw comments, use the production tunnel from `scripts/local-dev.sh`
(read-only, `SET default_transaction_read_only = on`, `SET statement_timeout`), and keep
the output aggregate: no author names, no comment texts, in anything that leaves the folder.

Environment: `.venv-analysis/` exists at the repo root with the scientific stack
(numpy, pandas, scipy, matplotlib, statsmodels, networkx, psycopg). It does not have
`duckdb` yet, so run `.venv-analysis\Scripts\pip install duckdb` first. If the venv is
broken, recreate it as described in `analysis/DEEP_AUDIT_PROMPT.md` §2.

## 2. Things you must know about the data before you believe any number

These are established. Do not rediscover them, apply them.

- **View counts changed meaning on 24 August 2026.** YouTube counts from the first frame
  since then. Long-form uploads after that date get about 2x views and about 0.4x likes per
  view at 72 h. Split every time series there or compare only within one side.
- **Polling is tiered.** `hot` every 5 min, `warm` hourly, `cool` every 6 h, `cold` daily
  on paper. In practice the cold tier (about 14 000 older videos) has not been polled since
  late June 2026 and most of the cool tier is behind. Check `videos.last_polled_at` before
  treating a video's last stats row as current. `channel_stats` is current.
- **A zero in `video_stats.views` can mean "field missing".** The collector wrote
  `viewCount ?? "0"`. Treat isolated zeros inside a rising series as nulls.
- **`video_stats.comments` is always empty.** Use `comment_counts.total_fetched`.
- **Likes start in June 2026.** May rows have views only.
- **Subscriber counts are display-rounded by YouTube.** Round-number clustering there is
  YouTube, not the audience. Views are truncated, not rounded.
- **`duration_s` is missing mostly for Shorts.** Use `is_short`, not `duration_s < 60`.
- **Most title "edits" are A/B rotation, not the creator.** `video_titles` and
  `video_variants` record every version YouTube showed us. A/B winners are decided by the
  audience through clicks and watch time. YouTube only adjusts how much each version is
  shown. Write it that way.
- **`uploaded_at` equals `published_at` in every row.** Do not build a fact on the gap.
- **The LLM analyses cover a subset** (about 900 videos). Facts from them are facts about
  that subset. Say so.
- **The audit's own corrections** are in `analysis/audit-2026-09-12/CORRECTIONS.md` and its
  nulls in `DEAD_ENDS.md`. No weekly rhythm in views, no bought views, no bot network,
  transcript topics do not cluster. Do not present any of these as new.

## 3. Prior art to go past, not repeat

- `analysis/audit-2026-09-12/FINDINGS.md`: 32 ranked findings. The Tier 3 ones (Home
  Assistant vocabulary takeover from 2021, 10 % duplicate thumbnails, two daily upload
  windows, thumbnails getting more face-forward) are fun-fact material. You may re-tell
  them with fresh numbers, but mark them as "from the audit, refreshed".
- `analysis/plots/`: 30 older charts (view tails, growth archetypes, Zipf, phash map,
  publishing heatmap). Look at the gallery PNGs so you don't redraw them.
- `analysis/woerter-karte/`: the word and network maps (the deploy repo on the VM calls the folder `analysis/karten/`). Facts about the maps are welcome
  ("the two words that co-occur most", "the channel pair with the largest shared audience").
  Do not render maps again.
- The kiosk already shows: per-channel repeat curve with ad overlay, A/B variants, heatmap
  and storyboard on the video page, the Connections game, the sponsor quiz. A fact that is
  already a kiosk tile is less valuable than one that isn't.

## 4. What counts as interesting

Score every candidate on these five, 0 to 2 each. Report the score. Anything under 6 does
not make the final list.

1. **Surprise.** Would a creator, a viewer or a journalist guess it wrong? "Videos get most
   views on day one" scores 0. "The most replayed second in the corpus is a sponsor read"
   scores 2.
2. **Concreteness.** One number, one comparison, one name. Not a distribution shape.
3. **Robustness.** Survives a channel fixed effect, survives the 24 August split, isn't a
   polling gap, n is large enough that the top result isn't a single outlier unless the
   outlier is the fact.
4. **Tellability.** Fits in one spoken German sentence without a footnote.
5. **Visual.** Would a chart make it land faster than the sentence? (0 is fine. Many good
   facts are a sentence.)

Also collect **superlatives** separately. They need no surprise score, only to be correct:
longest video, shortest non-Short, fastest talker in words per minute, longest title, most
title variants on one video, oldest channel, longest upload streak, longest silence,
longest sponsor read, biggest single-hour view jump, most credited songs, and so on.

## 5. The explorers

Spawn one `opus` subagent per theme, all at once. Each gets: this file, the path to the
DuckDB file, the export timestamp, its own output folder `analysis/funfacts-<date>/<theme>/`,
and the instruction to come back with **at most 15 ranked candidates** in a fixed format
(see §7). Each explorer writes its SQL to `<theme>/sql/`, its figures to `<theme>/figures/`,
and its nulls to `<theme>/dead_ends.md`. Tell them not to read each other's folders.

Themes, with starting questions. The explorers should go beyond these, not just answer them.

**A. Growth and dynamics** (`video_stats`, `channel_stats`). Half-life of a video: hours
until half of its 30-day views. Which channel's videos age slowest? The single biggest hour.
The video that was overtaken by a video published later from the same channel. Time to the
first 1 000 views, per channel. Subscriber milestones and who crossed one in the window.
Videos still gaining more than 1 % per week after 90 days. Shorts vs long-form decay.
Everything split at 24 August.

**B. Titles and A/B tests** (`video_titles`, `video_variants`, `videos`). Title length by
year since 2010. Share of titles with a number, a question mark, an exclamation mark, ALL
CAPS words, an emoji, a brand name, "Ich", "Du", "Test", "Review". Longest-running A/B
test. Videos with the most variants. What changed between the versions: did the audience's
pick (the one that ended canonical) tend to be shorter, have a number, drop a brand? Two
channels that used the same title. The most reused title template ("X vs Y", "Ich habe ...
getestet").

**C. Thumbnails** (`thumbnails`, `thumbnail_features`, `video_variants`). Faces per
thumbnail per channel. Text words on thumbnails over the years. Brightness and saturation
per channel as a palette. The most reused thumbnail across videos. Near-duplicate
thumbnails across two different channels (phash Hamming distance). Thumbnail changes that
were not A/B tests. Average thumbnail colour per channel as a swatch strip.

**D. Language** (`transcripts`, `analysis_video`, `analysis_channel`). Words per minute per
creator and over a creator's history. Filler words ("ähm", "quasi", "sozusagen",
"eigentlich") per 1 000 words. Du vs Sie. The first word of a video, per channel. How
videos open ("Hallo", "Moin", "Servus", "Hi", "Willkommen") and close. English loanwords
per 1 000 words. Longest word. Most frequent brand in speech vs in titles. Readability.
How often a creator says their own name. Swearing. Numbers spoken as words. The sentence
that appears in the most videos.

**E. Sponsors and money** (`video_ad_segments`, `analysis_llm_sponsor`,
`video_descriptions`, `analysis_llm_video.discounts`). Share of runtime that is sponsor
read, per channel and over time. Where in the video the ad sits, as a fraction of runtime.
Longest single sponsor read. Most frequent sponsor brand. Sponsor reads vs the repeat
curve: how deep is the dip, who skips the least. Discount codes and their percentages.
Videos with more than one sponsor. Self-promotion vs sponsor. Does a video with a sponsor
get more or fewer likes per view, within channel.

**F. Most replayed** (`video_heatmap`). Where the replay peak sits as a fraction of
runtime, per channel. Share of videos whose peak is in the first 30 s. The video with the
flattest curve and the spikiest. What is said at the top 50 peaks in the corpus (join the
transcript at that second). Peaks that coincide with a product reveal, a price, a fail.
Do longer videos have later peaks.

**G. Publishing rhythm** (`videos.published_at`, `was_livestream`, `is_short`). Hour and
weekday heatmap per channel, and which channel is most and least regular (entropy of the
hour). Longest streak of weekly uploads. Longest silence of a still-active channel. Upload
time drifting over the years. Shorts share over time. Livestream share. The channel that
publishes at the oddest hour. Who uploads on Christmas, New Year, Sundays.

**H. Durations and format** (`videos.duration_s`, `video_storyboard`). Median duration by
year since 2010 across the niche. The channel whose videos got longest and the one that
got shortest. Share of 10-minute-plus videos over time (the mid-roll threshold) and whether
there is a bump just above 8:00 or 10:00. Longest video. Longest livestream. Duration vs
views within channel.

**I. Channel history** (`channels.created_at`, `videos` back to the first upload,
`analysis_channel` vocabulary growth). Oldest channel and its first video. The year each
channel found its topic (first video with "Smart Home" or "Home Assistant" in the title).
Which product names rose and fell in titles by year (Alexa, Google Home, HomeKit, Matter,
Zigbee, Philips Hue, Shelly, Homematic, KNX, Loxone, Home Assistant, ioBroker, openHAB,
FHEM). Who said "Matter" first. Total hours of video in the corpus. Total words in the
transcripts, in copies of a well-known long book.

**J. Comments, aggregate only** (`analysis_comments_video`, `analysis_comments_channel`,
`comment_counts`). Sentiment per channel. Question share per channel. Purchase intent share.
Emoji share and the top emoji per channel. Unique authors per 100 comments. The video with
the most praise, the most critique, the most questions. Comments disabled: who and when.
Comments per 1 000 views within channel. All of it stays at the aggregate level.

**K. Network and audience** (`analysis_network`). The channel pair with the largest shared
audience and the pair with none. Communities and what they have in common. The keyword
map: the strongest co-occurrence, the word with the most neighbours, the smallest island.
Brand graphs per channel: which brand pair is never mentioned together, which always.

**L. Music, storyboards, community posts** (`video_music`, `video_storyboard`,
`channel_posts`). Most credited track and artist. Channels that credit music vs not.
Storyboard frame count as a proxy for cuts. Community posts: who posts, polls and their
vote counts, posts per video, the most-voted poll.

**M. Scale and meta** (every table). Rows, bytes, polls per day, snapshots per video,
the most observed video, the day with the most data. Fun comparisons: how many seconds of
video the corpus holds per second since collection started, how many title variants per
day YouTube shows, how often the collector asked YouTube about one video. Also the data's
own oddities: the most edited description, the description that is longest, the video
seen with the most distinct descriptions.

**N. Cross-cutting records.** The superlatives list from §4, across all tables, with the
exact row id for each. One agent, long list, no scoring.

**O. Within-channel what-works.** For each channel with at least 40 long-form videos in
the window: which of title length, number in title, question, face on thumbnail, text on
thumbnail, brightness, duration, hour of upload, weekday, sponsor present correlates with
views at 72 h and likes per view, **inside** that channel. Report only effects that hold
in at least a third of the channels in the same direction. The audit showed that pooled
effects here are channel effects in disguise. Do not pool.

## 6. The verifiers

When the explorers return, collect all candidates into one list. Spawn four `opus`
verifiers, each with a quarter of the list, the DuckDB file and the §2 traps. Their job is
to break each fact:

- Recompute the number from the raw snapshot with different SQL, without reading the
  explorer's query first.
- Check n. Check whether it is one video, one channel or one week.
- Apply the 24 August split and the poll-tier filter if the fact touches views or likes.
- Add a channel fixed effect if the fact compares across channels.
- Check whether a collector gap (`analysis/audit-2026-09-12/DATA_DICTIONARY.md` lists
  them) could produce it.
- Verdict per fact: SURVIVES, WEAKENED (with the corrected number), BROKEN (with why).

Verifiers write to `analysis/funfacts-<date>/verify/` and return the verdict table.

## 7. Candidate format

Every explorer and verifier uses exactly this block per fact, in Markdown:

```
### <short English title>
- fact: <one sentence, English, with the number>
- de: <one spoken German sentence, the way you would say it on stage>
- number: <the number(s)> | n: <sample size> | window: <date range or "all">
- source: <tables> | sql: <path to .sql> | figure: <path or none>
- score: surprise <0-2> concreteness <0-2> robustness <0-2> tellability <0-2> visual <0-2> = <sum>
- caveat: <the one thing that could make this wrong>
- verdict: <empty until verification>
```

## 8. Figures

Only draw a figure when the visual score is 2. Conventions from the repo:

- Labels in German. No title, subtitle or source text inside the image. Those go into the
  PNG metadata (`Title`, `Description`, `Source`) and into the Markdown next to it.
- Two variants of every chart: `figures/mit-hinweisen/` with annotations and
  `figures/ohne-hinweise/` without. Annotate only what the sentence needs.
- Dark background, plain colours, no gradients, no emoji, no decorative anything. It should
  look like a sysadmin made it.
- Number formatting follows `kiosk_nako.md` in the repo root (German thousands separator,
  "Mio." not "M", no "T" or "Tsd.").
- Save at 2400 px wide, PNG, plus the data behind it as CSV next to it.

## 9. The curator (you, the main agent)

After verification:

1. Drop every BROKEN fact. Apply the corrected number of every WEAKENED one and lower its
   robustness score.
2. Rank by score, then by how far it is from what the kiosk already shows.
3. Write `analysis/funfacts-<date>/FACTS.md`: the top 50, in the §7 format, plus the
   superlatives table from theme N, plus a "from the audit, refreshed" section.
4. Write `analysis/funfacts-<date>/FACTS_DE.md`: only the German sentences, grouped by
   theme, numbered, ready to paste into a slide or a kiosk tile. Natural spoken German,
   full sentences, no punchline fragments.
5. Write `analysis/funfacts-<date>/facts.json`: one object per fact with `id`, `theme`,
   `de`, `en`, `number`, `n`, `window`, `sql`, `figure`, `score`, `verdict`, for the kiosk.
6. Write `DEAD_ENDS.md`: every null from every explorer, one line each with the reason.
7. Write `README.md`: snapshot timestamp, how to reproduce, which agent did what, what
   you would look at next with more time.

Do not pad. Fifty verified facts beat two hundred unverified ones. If a theme produced
nothing above 6, say so in the README and move on.

## 10. Rules

- Every number has a `.sql` file that reproduces it from the snapshot. No exceptions.
- Never write to the production database. Never run long queries against the public
  replica once the snapshot exists.
- Nothing that identifies a commenter leaves the folder.
- Name creators by their channel title. They are public figures on their own channels.
  Don't speculate about their income, health or private life. Sponsor facts are about the
  ads, not about the person.
- Don't invent names for things. Use the table and column names as they are.
- Plain prose, short sentences, no em dashes, no "fascinating", no "delve".
