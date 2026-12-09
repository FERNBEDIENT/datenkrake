# Dead ends, theme J (comments)

- Separating the creator's own emojis and "Danke" from the audience's: analysis_comments_channel mixes creator replies into topEmojis, intents and sentiment. analysis_comments_video has creatorReplies for only 433 of 2 007 rows (the rest are the old May schema), so a per-video test of "💙 comes from simon42's replies" had n = 10 and was not usable. The link stays an inference from the phrase lists.
- Correction intent per channel: flat, 0,1 to 0,43 per 100 comments on every channel with at least 1 000 comments. No channel stands out. Only the pooled rarity is kept (candidate 13).
- Product inquiry per channel: 0,2 to 1,0 per 100, top values on channels with 1 000 to 10 000 comments, too close together to rank.
- Comments per 1 000 views for giveaway titles within channel: with fresh views (last_polled_at >= 2026-10-17) only one giveaway video is left (technik inside, qI7Be57Dvdw). Not a pattern, kept only as a superlative.
- Comments per 1 000 views across all eras: views for the cold tier are frozen at June while comments were fetched in October, so the ratio is biased. Restricted to post-24-August uploads with fresh views, leaving 225 videos on 35 channels, most channels n < 5.
- Videos-by-critique or by-purchase as rates: the lists hold regex-match counts over the stored comment corpus, but comment_counts.total_fetched is the last fetch only (c't 3003 k0dGYzO9Ib0: 1 363 stored vs 859 last fetch). The denominators don't match, so only raw counts are reported.
- Comments disabled clustering in time: the rise to 5 to 7 % of uploads from June 2026 is our own artefact. Most of those were fetched before the video went public (premieres and scheduled streams) and never re-fetched. With those removed, 2026 is at about 1 %, like earlier years.
- Comments disabled on Spiel und Zeug: 48 videos, but most are old livestreams and videos with 0 views in video_stats_latest (probably members-only or unlisted). This is not a creator switching off comments, so it is not used as a fact.
- avgLength at channel level: not present in analysis_comments_channel. Only the stale per-video subset has it (candidate 12).
- superfanCount on small channels: Niels Maseberg's 32 superfans come from a threshold of only 2 videos (9 videos with comments). That says nothing about loyalty.
- Sentiment "most critical audience": negativePct ranges only from 2,9 to 12,1 %, and positivePct correlates with the creator-reply share (Spearman 0,51 over 39 channels). The friendliest audience is partly the friendliest creator.
- Unique authors per comment raw (uniqueCommenters / totalComments) mostly measures creator replies (Spearman −0,71 with creator share). Replaced by the version without creator replies (candidate 8).
