# Datenkrake open data

The Datenkrake follows 47 German smart-home and tech YouTube channels and has been
recording their videos since 25 May 2026: view and like counts over time, every title and
thumbnail YouTube showed (A/B tests included), descriptions, transcripts, sponsor positions,
the "most replayed" curve, and the analyses built on top of that. All of it except the
comments is open to read, with any SQL client or over HTTP. There is no sign-up.

About 23 000 videos, 4.9 million view-count observations, 1.1 million channel observations.
The data is live: what you query is a few seconds behind the collector.

## Connecting with SQL

| | |
|---|---|
| Host | `open.datenkrake.gastspiel.rath.li` |
| Port | `5432` |
| Database | `datenkrake` |
| User | `open` |
| Password | `open` |
| Schema | `open` (already the default, so `SELECT * FROM videos` works) |
| TLS | offered, not required (`sslmode=require` and `sslmode=disable` both work) |

Connection string:

```
postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake
```

It is a normal PostgreSQL 16 server, so every client that talks to Postgres works: psql,
DBeaver, DataGrip, pgAdmin, TablePlus, Metabase, Grafana, Superset, Excel and Power BI
(PostgreSQL connector), and the Postgres drivers of every language.

```sh
# psql
psql "postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake"
```

```python
# Python: pip install pandas sqlalchemy psycopg[binary]
import pandas as pd
url = "postgresql+psycopg://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake"
videos = pd.read_sql("SELECT * FROM videos WHERE published_at > now() - interval '30 days'", url)
```

```r
# R: install.packages("RPostgres")
con <- DBI::dbConnect(RPostgres::Postgres(), host = "open.datenkrake.gastspiel.rath.li",
                      dbname = "datenkrake", user = "open", password = "open")
channels <- DBI::dbGetQuery(con, "SELECT id, title FROM channels")
```

```sql
-- DuckDB: copy a table locally, then work offline
INSTALL postgres; LOAD postgres;
ATTACH 'host=open.datenkrake.gastspiel.rath.li dbname=datenkrake user=open password=open'
  AS dk (TYPE postgres, READ_ONLY);
CREATE TABLE video_stats AS SELECT * FROM dk.open.video_stats;
```

Every table has a description. In psql, `\d+ videos` shows it with the columns; in DBeaver
and DataGrip it is in the table's comment field.

If you want the whole history of a big table (`video_stats`, `channel_stats`), copy it once
with DuckDB or `\copy` and analyse it locally. That is faster for you and keeps the server
free for everyone else.

```sh
psql "postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake" \
  -c "\copy (SELECT * FROM video_stats) TO 'video_stats.csv' CSV HEADER"
```

## Using the HTTP API

The same tables are available as JSON or CSV through [PostgREST](https://postgrest.org/en/v12/):

```
https://open.datenkrake.gastspiel.rath.li/api/<table>
```

The machine-readable description (OpenAPI 2.0) is at
`https://open.datenkrake.gastspiel.rath.li/api/`; you can import it into Postman, Insomnia
or a code generator.

Query parameters do the work of SQL:

```sh
API=https://open.datenkrake.gastspiel.rath.li/api

# pick columns, filter, sort, limit
curl "$API/videos?select=id,title,published_at&channel_id=eq.UCM1jNA8DM90LE4ywxBe8RmA&order=published_at.desc&limit=20"

# text search on a column (* is the wildcard)
curl "$API/videos?title=ilike.*matter*&select=id,title"

# ranges and several filters
curl "$API/video_stats?video_id=eq.477CEt8lR-s&observed_at=gte.2026-10-01&order=observed_at"

# a video together with its stats (joins follow the foreign keys)
curl "$API/videos?id=eq.477CEt8lR-s&select=title,video_stats(observed_at,views,likes)"

# CSV instead of JSON
curl "$API/channels" -H "Accept: text/csv" -o channels.csv

# total row count of a result, without downloading it
curl -I "$API/video_stats?video_id=eq.477CEt8lR-s" -H "Prefer: count=exact" -H "Range: 0-0"
#   Content-Range: 0-0/1234
```

Operators: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `like`, `ilike`, `in.(a,b)`, `is.null`,
`not.`. JSON fields can be read with `->` and `->>` in `select` and filters, for example
`select=video_id,data->summary`. The full syntax is in the
[PostgREST docs](https://postgrest.org/en/v12/references/api/tables_views.html).

A response holds at most 10 000 rows. Page through larger results with `limit` and `offset`
(or the `Range` header), or use SQL.

## Tables

All timestamps are `timestamptz` in UTC. Video ids are YouTube's 11-character ids
(`https://www.youtube.com/watch?v=<id>`), channel ids are the `UC…` ids
(`https://www.youtube.com/channel/<id>`).

### Channels and videos

| Table | One row per | Columns |
|---|---|---|
| `channels` | channel | `id`, `handle`, `title`, `description`, `country`, `avatar_url`, `banner_url`, `created_at` (on YouTube), `first_seen_at` (by us) |
| `channel_stats` | channel and poll | `channel_id`, `observed_at`, `subscribers`, `total_views`, `video_count` |
| `videos` | video | `id`, `channel_id`, `title` (current title), `published_at`, `uploaded_at`, `duration_s`, `is_short`, `was_livestream`, `poll_tier`, `first_seen_at`, `last_polled_at` |
| `video_stats` | video and poll | `video_id`, `observed_at`, `views`, `likes`, `comments` |
| `comment_counts` | video | `video_id`, `total_fetched` (comments we collected), `last_fetched_at`, `comments_disabled` |

### Titles, thumbnails and A/B tests

YouTube lets creators test several titles and thumbnails at once and shows different viewers
different versions. We record every version we were shown.

| Table | One row per | Columns |
|---|---|---|
| `video_titles` | distinct title of a video | `id`, `video_id`, `title`, `is_canonical`, `first_seen_at`, `last_seen_at`, `observation_n` (how often we saw it) |
| `thumbnails` | distinct thumbnail of a video | `id`, `video_id`, `phash` (perceptual hash, hex), `width`, `height`, `bytes`, `custom_slot`, `first_seen_at`, `last_seen_at`, `observation_n` |
| `video_variants` | title + thumbnail pair shown together | `id`, `video_id`, `title_id` → `video_titles.id`, `thumbnail_id` → `thumbnails.id`, `custom_slot`, `first_seen_at`, `last_seen_at`, `observation_n` |
| `thumbnail_features` | video (current thumbnail) | `video_id`, `source_phash`, `generated_at`, `data` |

The thumbnail images themselves are not public, only their metadata and features.

### Video content

| Table | One row per | Columns |
|---|---|---|
| `video_descriptions` | distinct description of a video | `id`, `video_id`, `description`, `first_seen_at`, `last_seen_at` |
| `transcripts` | video | `video_id`, `lang`, `is_generated` (auto captions), `is_translated`, `segments`, `fetched_at`, `no_transcript` |
| `video_heatmap` | video | `video_id`, `captured_at`, `duration_ms`, `markers` ("most replayed" curve) |
| `video_ad_segments` | video | `video_id`, `captured_at`, `duration_ms`, `segments` (sponsor reads, self-promotion, intro/outro) |
| `video_storyboard` | video | `video_id`, `captured_at`, `level`, `frame_width`, `frame_height`, `cols`, `rows`, `interval_ms`, `total_frames`, `sheet_count` |
| `video_music` | video with credited songs | `video_id`, `captured_at`, `tracks` |
| `channel_posts` | community post | `id`, `channel_id`, `sort_index` (0 = newest at capture), `published_text`, `votes_text`, `data`, `first_seen_at`, `captured_at` |

### Analyses

| Table | One row per | What `data` holds |
|---|---|---|
| `analysis_video` | video with transcript | language statistics of the transcript: words per minute, fillers, readability (`fleschGerman`), vocabulary, pronouns (du/Sie), calls to action, sponsor mentions, opener/closer, frequent words and phrases |
| `analysis_channel` | channel | the same, aggregated per channel, plus brand words, style fingerprint, vocabulary growth |
| `analysis_llm_video` | video (a subset) | summary by an LLM (Claude): `summary`, `topics`, `products`, `brands`, `targetAudience`, `videoTone`, `keyTakeaways`, `notableClaims`, `discounts`, paraphrased comment themes |
| `analysis_llm_sponsor` | sponsor brand | how creators present the brand and how the community reacts: `summary`, `verdict`, `overallScore`, `creator`, `community`, `promotedProduct` |
| `analysis_comments_video` | video with comments | comment statistics: count, sentiment, intents (praise, questions, purchase intent, …), frequent words, emojis, unique authors |
| `analysis_comments_channel` | channel | the same per channel, plus the videos with most praise, critique, questions |
| `analysis_network` | graph | precomputed graphs with `nodes`, `edges`, `communities` and a layout, see below |

`analysis_network.scope` is one of:

- `channels`: channels as nodes, an edge where the same people comment on both
  (`weight` = shared commenters, `jaccard` = overlap).
- `keywords`: word co-occurrence across all titles and descriptions.
- `brands:<channel id>`, `transcript_terms:<channel id>`, `thumbnails:<channel id>`:
  per-channel graphs of brands, transcript terms and similar thumbnails.

## JSON columns

```jsonc
// transcripts.segments: seconds
[{ "text": "Nur gute Nachrichten. Ich glaube, das", "start": 0.28, "duration": 2.919 }, ...]

// video_heatmap.markers: score 0..1, 1 = most replayed moment
[{ "startMs": 0, "durationMs": 6310, "score": 1 }, ...]

// video_ad_segments.segments: source "sponsorblock" (exact range) or "transcript"
// (point where a sponsor phrase starts, endMs null). An empty array = checked, nothing found.
[{ "source": "sponsorblock", "category": "sponsor", "startMs": 1275430, "endMs": 1286294 }, ...]

// video_music.tracks
[{ "title": "…", "artist": "…", "album": "…", "videoId": "…", "coverUrl": "…" }, ...]

// thumbnail_features.data
{ "faces": 1, "biggestFaceFrac": …, "brightness": 0.38, "contrast": …, "colorfulness": …,
  "saturation": …, "warmRatio": …, "busyness": …, "textCoverage": …, "textWords": 4,
  "dominant": …, "avgHex": "#68432e", "width": 1280, "height": 720 }

// channel_posts.data
{ "id": "…", "text": "…", "images": [...], "poll": null, "video": null, "publishedText": "…", "votesText": "…" }
```

In SQL, `jsonb_array_elements` turns an array into rows and `->>` reads a field as text;
the examples below show both.

## Example queries

Latest numbers for every video of a channel:

```sql
SELECT DISTINCT ON (s.video_id) v.title, s.observed_at, s.views, s.likes
FROM video_stats s JOIN videos v ON v.id = s.video_id
WHERE v.channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA'
ORDER BY s.video_id, s.observed_at DESC;
```

Views after the first 24 hours, for long videos of the last 30 days:

```sql
SELECT v.id, v.title, c.title AS channel,
       (SELECT s.views FROM video_stats s
         WHERE s.video_id = v.id AND s.observed_at <= v.published_at + interval '24 hours'
         ORDER BY s.observed_at DESC LIMIT 1) AS views_24h
FROM videos v JOIN channels c ON c.id = v.channel_id
WHERE v.published_at > now() - interval '30 days' AND NOT v.is_short
ORDER BY views_24h DESC NULLS LAST;
```

Subscribers per day:

```sql
SELECT date_trunc('day', observed_at) AS day, max(subscribers) AS subscribers
FROM channel_stats
WHERE channel_id = 'UCM1jNA8DM90LE4ywxBe8RmA'
GROUP BY 1 ORDER BY 1;
```

Videos with the most title tests, and the titles of one of them:

```sql
SELECT v.id, v.title, count(*) AS titles_seen
FROM video_titles t JOIN videos v ON v.id = t.video_id
GROUP BY v.id, v.title HAVING count(*) > 1
ORDER BY titles_seen DESC LIMIT 20;

SELECT title, first_seen_at, last_seen_at, observation_n
FROM video_titles WHERE video_id = 'nzUDV-gLJQo' ORDER BY first_seen_at;
```

Where a word is said in the transcripts:

```sql
SELECT v.title, (seg->>'start')::numeric AS second, seg->>'text' AS text
FROM transcripts tr
JOIN videos v ON v.id = tr.video_id
CROSS JOIN LATERAL jsonb_array_elements(tr.segments) AS seg
WHERE seg->>'text' ILIKE '%matter%';
```

Sponsor reads with their position:

```sql
SELECT v.title, seg->>'source' AS source,
       (seg->>'startMs')::int / 1000 AS start_s, (seg->>'endMs')::int / 1000 AS end_s
FROM video_ad_segments a
JOIN videos v ON v.id = a.video_id
CROSS JOIN LATERAL jsonb_array_elements(a.segments) AS seg
WHERE seg->>'category' = 'sponsor';
```

The most replayed moments of a video:

```sql
SELECT (m->>'startMs')::int / 1000 AS second, (m->>'score')::numeric AS score
FROM video_heatmap h CROSS JOIN LATERAL jsonb_array_elements(h.markers) AS m
WHERE h.video_id = '<video id>'
ORDER BY score DESC LIMIT 5;
```

Most common topics in the LLM summaries:

```sql
SELECT topic, count(*) AS videos
FROM analysis_llm_video, jsonb_array_elements_text(data->'topics') AS topic
GROUP BY 1 ORDER BY 2 DESC;
```

Channels whose audiences overlap most:

```sql
SELECT a.title AS channel_a, b.title AS channel_b, (e->>'jaccard')::numeric AS overlap
FROM analysis_network n
CROSS JOIN LATERAL jsonb_array_elements(n.data->'edges') AS e
JOIN channels a ON a.id = e->>'source'
JOIN channels b ON b.id = e->>'target'
WHERE n.scope = 'channels'
ORDER BY overlap DESC LIMIT 20;
```

## Things to know about the data

- **View counts changed meaning on 24 August 2026.** Since then YouTube counts a view from
  the first frame. Long videos uploaded after that date get roughly twice the views and about
  0.4 times the likes per view at 72 hours. Don't compare view counts across that date
  without splitting the series there.
- **How often a video is polled depends on its `poll_tier`:** `hot` (new videos) every
  5 minutes, `warm` hourly, `cool` every 6 hours, `cold` daily. In practice the cold tier
  (about 14 000 older videos) has not been polled since late June 2026 and most of the cool
  tier is behind too. Check `videos.last_polled_at` before you treat a video's last
  `video_stats` row as current. For a channel's total views, `channel_stats` is up to date.
- **`video_stats.comments` is always empty.** The collector doesn't fill it. Use
  `comment_counts.total_fetched` for the number of comments we collected.
- **Likes start in June 2026.** Rows from May have views only.
- **Stats rows are snapshots, not daily values.** The spacing between rows varies with the
  tier. For daily series, group by `date_trunc('day', observed_at)` and take the `max`.
- **`videos.title` is the current title.** The history and the A/B test versions are in
  `video_titles`.
- **Not every video has every analysis.** Transcripts, heatmaps, storyboards and the LLM
  summaries cover a subset (the LLM one about 900 videos).
- **The LLM fields are model output,** not checked by hand. `model` says which model wrote it.

## Limits

- A query stops after 60 seconds. An idle session closes after 15 minutes.
- There are 40 SQL connections in total, shared by everyone. Close your connection when you
  are done and don't run many queries in parallel.
- The HTTP API allows 10 requests per second per IP address; above that it answers `429`.
- Everything is read-only.
- The data comes from a replica. Rarely, a long query is cancelled while the replica applies
  changes (`canceling statement due to conflict with recovery`). Run it again.

## What is not included

The comments themselves and anything that identifies the people who wrote them: author names
and channel ids, comment texts, the commenter network, and the lists of single comments and
top commenters inside the analyses. The aggregate comment statistics are included.
