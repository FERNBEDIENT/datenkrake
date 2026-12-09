# Explorer brief: Datenkrake fun facts, snapshot 2026-10-18

You are one of fifteen explorers mining one theme of the Datenkrake database for facts
people will repeat on stage, on the kiosk and on the open-data page. Read this file in
full, then `OPEN_DATA.md` in the repo root (table and JSON documentation), then start.

Repo root: `C:\Users\info\Downloads\smart home dataminig` (Windows; use the Bash tool
with forward slashes, or PowerShell). Run Python with
`.venv-analysis/Scripts/python.exe` from the repo root. It has duckdb, pandas, numpy,
scipy, matplotlib, statsmodels, networkx. Do not pip install anything.

## Data

- Snapshot: `data/csv-2026-10-18/datenkrake.duckdb`. Export timestamp from the DB clock:
  **2026-10-18 22:08 UTC** (exact value in `data/csv-2026-10-18/EXPORT.txt`). Every
  number you report is "as of" that moment.
- **Open the DuckDB file read-only, always:**
  `duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)`.
  Fourteen other agents read the same file at the same time. A read-write open locks
  everyone else out. Never write into it; create temp tables in memory or write CSVs.
- Do **not** connect to the Postgres replica or to production. Everything is in the file.
- All timestamps are TIMESTAMP in UTC (naive). `video_stats` has 4.95 million rows
  (2026-05-25 to 2026-10-18), `channel_stats` 1.15 million, `videos` 23 210 rows for 47
  channels, `transcripts` 13 321 usable (the rest are `no_transcript` sentinels).
- jsonb columns are DuckDB `JSON`. Read fields with `data->>'$.fillerRate'`,
  `json_extract_string(data, '$.pronouns.du')`, `json_extract(data,'$.topics')`,
  `json_array_length(...)`. `data->>'$.x'` returns VARCHAR, cast as needed. Example:
  `select v.title, (a.data->>'$.fillerRate')::DOUBLE from analysis_video a join videos v on v.id=a.video_id`.
- **Do not `unnest(from_json(...))` over a whole large JSON table.** It spilled 14 GB and
  crashed. Use the pre-flattened helper tables instead:
  - `transcript_segments(video_id, idx, start_s, duration_s, text)`: 3.69 M rows, one per caption segment.
  - `heatmap_markers(video_id, duration_ms, idx, start_ms, marker_duration_ms, score)`: 203 700 rows, 100 per video, score 1 = most replayed.
  - `ad_segments(video_id, duration_ms, idx, source, category, start_ms, end_ms)`: 1 114 rows, 464 videos; `source` is `sponsorblock` (exact range) or `transcript` (point, end_ms null).
  - `music_tracks(video_id, idx, title, artist, album, track_video_id)`: 288 rows.
  - `video_stats_latest(video_id, observed_at, views, likes, n_obs, first_observed_at)`: last stats row per video. Check `videos.last_polled_at` before calling it current.
  For small JSON tables (analysis_*, thumbnail_features, channel_posts, analysis_network,
  video_music) unnesting is fine. For arrays inside `analysis_*` rows use
  `unnest(from_json(data->'$.topBigrams', '[{"n":"INTEGER","phrase":"VARCHAR"}]'))` or
  pull the row into Python and `json.loads` it. If a DuckDB query gets slow or big, pull
  the needed columns into pandas and work there. `SET memory_limit='3GB'` on your connection.
- JSON key names you will meet (not all documented in OPEN_DATA.md):
  - `analysis_video.data`: paceStats{meanWpm,maxWpm,minWpm,stdWpm}, fillerRate, fillerCount, topFillers, tokenCount, uniqueTokens, typeTokenRatio, mtld, hapaxCount, fleschGerman, lexicalDensity, avgWordLength, longestWords[{len,word}], pronouns{du,ich,wir,siePolite,ihrPlural,duToSieRatio}, ctas{like,subscribe,comment,bell,share,link,total}, opener, closer, sentiment, pauseStats, numbersSpoken, pricesSpoken, percentSpoken, questionMarks, loanwordsCount, loanwordsRatio, topUnigrams/topBigrams/topTrigrams/topQuadgrams[{n,phrase}], catchphrases, topCapitalized, sponsorSamples, segmentCount, sentenceCount, language.
  - `analysis_channel.data`: videoCount, totalTokens, totalDurationSeconds, vocabularySize, avgWordsPerMinute, avgFillerRate, fillerProfile, pronounProfile, brandTokens[{token,total,videos}], brandPhrases, topCapitalizedEntities, registerLabel, styleFingerprint, vocabularyGrowth[{videoIndex,cumulativeUnique}], recentVsOldNewTokens, englishMixRatio, ctaProfile, ctaPerVideo, sponsorVideoCount, sponsorVideos, hapaxLeaders, titleTranscriptOverlap, topChannelCoOccurrence.
  - `analysis_comments_video.data`: commentCount, uniqueAuthors, questionRate, questionCount, sentiment{normalizedScore,...}, positiveCount, negativeCount, intents{praise,gratitude,howToQuestion,purchaseIntent,productInquiry,disappointment,correction,comparison,contentRequest,affiliation}, intentRates, topEmojis[{n,emoji}], topUnigrams, topEntities, avgLength, avgLikes, totalLikes, heartedCount, totalReplies, paretoTopDecilePctOfLikes, urlCount.
  - `analysis_comments_channel.data`: totalComments, uniqueCommenters, videoCount, videosWithComments, questionRate, positivePct, negativePct, intentsTotal, intentsRatePer100, topEmojis, topEntities, topBrandPhrases, creatorReplies, superfanCount, videosByPraise/videosByCritique/videosByQuestions/videosByPurchase/videosByComments [{videoId,title,...}].
  - `analysis_llm_video.data`: summary, topics[], products[{name,brand,category,source,context}], videoTone, targetAudience, keyTakeaways[], notableClaims[], description{sponsors[],affiliateOrDiscountCodes[],links[],callsToAction[]}, comments{themes,praise,criticism,...}, crossSource. 5 074 videos, three models (`model` column), generated 2026-06-07 to 2026-10-17. It is a subset; say so.
  - `analysis_llm_sponsor.data`: summary, verdict, overallScore, creator{stance,adReadStyle,typicalPlacement,disclosureQuality,recurringSponsor,promotedProducts,claimsMade}, community{trustLevel,skepticismLevel,netRecommendation,priceSentiment,overallReception,controversy,...}. Plus columns brand, videos_analyzed, comments_analyzed.
  - `thumbnail_features.data`: faces, biggestFaceFrac, brightness, contrast, saturation, colorfulness, warmRatio, busyness, textCoverage, textWords, avgHex, dominant[{hex,frac}], width, height. One row per video (current thumbnail), 20 297 rows.
  - `analysis_network.data`: nodes[{id,title,handle,videos,comments,commenters,subscribers,community,x,y}], edges[{source,target,weight,jaccard}], communities, layout, palette. Scopes: `channels`, `keywords`, `brands:<channel id>`, `transcript_terms:<channel id>`, `thumbnails:<channel id>`.
  - `channel_posts.data`: id, text, images[], poll (null or object), video, publishedText, votesText.

## Traps. Established facts; apply them, do not rediscover them

1. **View counts changed meaning on 24 August 2026.** YouTube counts from the first frame
   since then. Long-form uploads after that date get about 2x views and about 0.4x likes
   per view at 72 h. Split every time series there, or compare only within one side.
2. **Polling is tiered and the cold tier is dead.** `hot` 5 min, `warm` hourly, `cool` 6 h,
   `cold` daily on paper. The cold tier (13 929 videos) has not been polled since
   2026-06-30. Most of cool is behind. Check `videos.last_polled_at` before treating the
   last stats row as current. `channel_stats` is current.
3. **A zero in `video_stats.views` can mean "field missing".** Treat isolated zeros inside
   a rising series as nulls. `likes` NULL marks a failed fetch, not zero likes.
4. **`video_stats.comments` is always NULL.** Use `comment_counts.total_fetched`, and know
   that it is our fetch coverage, not YouTube's counter.
5. **Likes start in June 2026.** May rows have views only.
6. **Subscriber counts are display-rounded by YouTube** (3 significant figures). Round
   numbers there are YouTube. Views are truncated, not rounded.
7. **`duration_s` is NULL mostly for Shorts.** Use `is_short`, not `duration_s < 60`.
8. **Most title "edits" are A/B rotation, not the creator.** `video_titles` and
   `video_variants` hold every version YouTube showed us. The audience decides an A/B
   test through clicks and watch time; YouTube only adjusts how much each version is
   shown. Write it that way, never "YouTube picked".
9. **`uploaded_at` equals `published_at` in every row.** No fact on the gap.
10. **`channels.created_at` and `channels.country` are NULL for all 47.** Channel age =
    first video's `published_at`. `channel_stats.total_views` is NULL too.
11. **Collector gaps:** a 207-hour blackout 2026-08-07 00:00 to 2026-08-15 14:00 UTC, and
    ragged coverage 2026-05-28 to 2026-06-08 (ramp-up). Anything about "the biggest hour"
    or "jumps" must exclude intervals spanning these.
12. **Comment fetch coverage is uneven and sprint-like,** not a measure of engagement.
    Compare comment rates only within channel, or say "of the comments we collected".
13. **`first_seen_at` is when we saw it,** not when it happened. Archive videos were
    seen during onboarding (eight waves, 2026-05-25 to 2026-06-28).
14. **Transcripts are mostly auto captions** (12 711 of 13 321 `is_generated`). Speaking
    rate, fillers and vocabulary inherit ASR error. `lang` has one value.
15. **Thumbnail duplicates:** 10 % of videos share an exact phash with another video;
    pixeledi's thumbnail churn is resolution-serving artefacts. Hamming distance
    between successive hashes separates re-encodes from redesigns. Do not use a
    binomial null for phash distances; use exact equality or a chaining-checked threshold.
16. **Already known, do not present as new:** no weekly rhythm in views, no bought views,
    no bot network, transcript topics do not cluster, Home Assistant took over the
    vocabulary from 2021, two daily upload windows (05–08 and 14–18 UTC), thumbnails get
    more face-forward over the years, pooled thumbnail-brightness effects are channel
    effects. You may refresh these with new numbers, marked "from the audit, refreshed".
    The audit lives in `analysis/audit-2026-09-12/` (FINDINGS.md, DEAD_ENDS.md,
    DATA_DICTIONARY.md). Skim FINDINGS.md's headings so you do not repeat it.
17. Old charts live in `analysis/plots/*.png` (view tails, growth archetypes, Zipf,
    phash map, publishing heatmap). Do not redraw those.
18. The kiosk already shows: per-channel repeat curve with ad overlay, A/B variants,
    heatmap and storyboard per video, a Connections game, a sponsor quiz. A fact that is
    already a kiosk tile is worth less.

## What counts as interesting

Score every candidate 0 to 2 on each of five axes and report the sum. Below 6 is not
worth returning unless it is a superlative.

1. **Surprise.** Would a creator, a viewer or a journalist guess it wrong? "Videos get
   most views on day one" is 0. "The most replayed second in the corpus is a sponsor
   read" is 2.
2. **Concreteness.** One number, one comparison, one name. Not a distribution shape.
3. **Robustness.** Survives a channel fixed effect, survives the 24 August split, is not
   a polling gap, n is large enough that the top result is not one outlier unless the
   outlier is the fact.
4. **Tellability.** Fits in one spoken German sentence without a footnote.
5. **Visual.** Would a chart make it land faster than the sentence? 0 is fine.

**Superlatives** (longest, most, first, oldest, ...) need no score, only to be correct,
with the exact row id.

## Output

Your folder: `analysis/funfacts-2026-10-18/<theme>/`. Create it. Inside:

- `CANDIDATES.md`: at most 15 ranked candidates in exactly this block format, best first,
  then a `## Superlatives` section (table: what, value, video/channel id, title, sql file),
  then a `## Notes` section with anything the verifier should know.
- `sql/`: one `.sql` (or `.py` when SQL alone cannot do it) per candidate, named
  `01_<slug>.sql`, that reproduces the number from the DuckDB file. **Every number needs
  one. No exceptions.** Run it before you cite it.
- `figures/`: only when visual score is 2. See conventions below.
- `dead_ends.md`: everything you tried that came back null or unusable, one line each
  with the reason. A null result is a result; write it down.

Do not read other explorers' folders. Do not write outside your folder.

Candidate block:

```
### <short English title>
- fact: <one sentence, English, with the number>
- de: <one spoken German sentence, the way you would say it on stage>
- number: <the number(s)> | n: <sample size> | window: <date range or "all">
- source: <tables> | sql: <path to .sql> | figure: <path or none>
- score: surprise <0-2> concreteness <0-2> robustness <0-2> tellability <0-2> visual <0-2> = <sum>
- caveat: <the one thing that could make this wrong>
- verdict: 
```

Leave `verdict` empty. Name creators by their channel title (`channels.title`); they are
public figures on their own channels. No speculation about income, health or private
life. Sponsor facts are about the ads, not the person. Nothing that identifies a
commenter. Use table and column names as they are; do not invent names for things.

German sentences: natural spoken German, full sentences, no punchline fragments, no
em dashes. Numbers follow `kiosk_nako.md` in the repo root: German thousands separator
(`12.300`), comma decimal (`2,4`), `Mio.` from one million (`1,2 Mio.`), no `k`, no
`Tsd.`, `%` with a space (`38 %`), minus is `−`. Use "Aufrufe", "Abonnenten", "Kanal",
"Shorts", "Uploads".

## Figures (only for visual = 2)

- matplotlib, dark background (`#111`), plain colours, no gradients, no emoji, no
  decoration. It should look like a sysadmin made it.
- Labels in German. **No title, subtitle or source text inside the image.** Put them in
  the PNG metadata (`Title`, `Description`, `Source`) via `plt.savefig(..., metadata={...})`
  and in a Markdown line next to it.
- Two variants: `figures/mit-hinweisen/<slug>.png` with annotations and
  `figures/ohne-hinweise/<slug>.png` without. Annotate only what the sentence needs.
- 2400 px wide (e.g. `figsize=(12, 6.75), dpi=200`), PNG. Save the data behind it as
  `figures/<slug>.csv`.
- Number formatting as above.

## Working style

Breadth first. Answer the starting questions, then go past them: look at the data and
ask what would make someone say "wirklich?". Check each promising number once from a
second angle (different SQL, or a per-channel breakdown) before writing it down. Spend
your effort on finding and checking, not on polishing a chart. When you are done, reply
with the full content of your CANDIDATES.md and nothing else.
