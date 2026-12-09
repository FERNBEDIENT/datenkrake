# Dead ends, theme M (scale)

- Row counts in `data/csv-2026-10-18/EXPORT.txt` ("~445 rows" for channels, "~676834" for video_descriptions) are Postgres planner estimates, not counts. Real counts: 47 and 22 056. Cite the DuckDB counts only.
- Caption hours from `transcript_segments.duration_s` (4 365 h) exceed the hours of video behind the transcripts (2 303 h). Auto-caption segments overlap, so summed segment durations mean nothing. Dropped.
- Caption segments per minute of observation (17,5) is arithmetic without meaning: the transcripts are mostly archive videos, not produced during the window. Kept only in superlatives as asked, not as a candidate.
- "Video that has everything": no video appears in all 15 per-video tables. The 88 videos with 14 of 15 all lack `video_music`. Reported as "nobody has everything", not as a single winner.
- Hot-tier cadence from `videos.poll_tier`: the tier column is the current tier only, so it cannot give historical cadence. Used "first 24 h after publish, discovered within 1 h" instead.
- Polls in the first 24 h after publish looked like 1 400 for some Alles Automatisch videos (every minute). That was pre-publish polling of scheduled videos, not a fast poller. Became candidate 03.
- Share of descriptions that never changed over all videos (97,4 %) is mostly a polling artefact: cold-tier archive videos were not re-fetched after June, so they could not show a change. Only the in-window long-form share (26,9 %) is used.
- 1 811 videos have no `video_descriptions` row at all (1 766 of them warm-tier Shorts). Probably empty descriptions not stored; not checked against the collector. Shortest description therefore means shortest non-empty one.
- Sum of latest view counts (465,7 Mio.) as "total views of the corpus": stale for 13 929 cold videos and mixes both sides of the 24 August view-count change. Not used.
- Sum of latest subscriber counts (2,85 Mio.): double counts people subscribed to several channels and is display-rounded. Not used.
- Videos per channel above YouTube's `video_count` (33 extra in total): could be deleted, private or scheduled videos. Could not separate them; kept as a weak candidate only.
- 32 % of thumbnails are 360x202: looks like the serving size the collector got for older videos, not the creators' choice. Not a fact about the channels.
