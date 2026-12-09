# Dead ends

Everything the fifteen explorers tried that came back null, uncomputable or unusable, one entry each with the reason. Snapshot `data/csv-2026-10-18/`, export 2026-10-18 22:08 UTC. The audit's own dead ends (`analysis/audit-2026-09-12/DEAD_ENDS.md`) are not repeated here.

## A-growth

- Long-form videos still gaining > 1 % per week after 90 days: not measurable. No long-form video aged >= 90 days on 2026-09-15 has polls at both 09-13..15 and 10-13..15 (cold tier dead, cool tier behind). Only Shorts remain (sql/10).
- Time to 1 000 views for Shorts: Shorts are not hot-polled; only 3 Shorts have a crossing bracketed by polls <= 30 min apart. Long-form only (sql/04).
- Livestreams in time-to-1 000: published_at is the scheduled start, polls come before it, giving negative times. Excluded.
- Daily subscriber gains / "best subscriber day": display rounding moves channels above 100 000 in steps of 1 000, so single-day numbers are rounding steps, not growth (WeLoveTech shows -2 000 and +6 000 days).
- Hour of day of the best hour (mostly 19-22 UTC): confounded with upload time (best hour is ~7-8 h after upload, uploads cluster 14-18 UTC). Not a separate fact.
- Overtaken by a later video of the same channel: head starts are capped by the four-month window (max ~56 days), and newer videos overtaking stalled older ones within a day is normal. Best case (c't 3003, RTX Spark, 7 videos overtaken in 24 h) scores 5; kept only as a superlative.
- Half-life for channels with fewer than 8 qualifying videos, and per-side (pre/post 24 Aug) half-lives for small channels (n 1-4): too noisy to rank.
- Subscriber losers (Steuer dein Leben -500, TechLicious -100, SmarterAtHome -10): only Steuer dein Leben is larger than a display-rounding step; the others are noise.
- Biggest one-hour gain computed from consecutive poll pairs alone: the top rows are 45-minute gaps after which YouTube's counter caught up (e.g. IyzcgOAgRbY 20:57 -> 21:41). Replaced by a 55-75 min window per video (sql/02); same video on top, so the superlative holds, but the hour is lumpy.
- "Bought views" reading of the silent surges: not testable with public data (traffic source and watch time are not public; audit #11). Reported only as views vs likes.

## B-titles

- Audience's pick vs question mark, number, exclamation mark, ALL-CAPS, emoji, "du", "ich", price: all within noise of 50:50 (sql/01_ab_winner_traits.py). Reported as one candidate ("no recipe"), not as separate effects.
- Audience's pick vs brand name: 43 vs 26 pairs (p = 0.053), per-test 29 vs 24,6 expected. Too weak and too dependent on the hand-built brand list to state as a fact.
- Audience's pick is shorter: no. Winner shorter in 45,7 % of pairs, longer in 51,0 % (p = 0.056 for "longer"). Not robust enough to claim either way.
- Audience's pick = first title we saw: 110 of 279 tests, chance is about 103. The first_seen order is minutes of search sampling, not the creator's original, so meaningless anyway.
- "Longest-running A/B test" from video_variants alone: capped at about 15 days by the collector's variant window (VARIANT_MAX_AGE_DAYS = 15), so the top ten are all 14,6 to 15,0 days. Used video_titles windows instead (sql/03).
- video_titles overlaps that look like 100+ day A/B tests are artefacts: the player renders @mentions as display names, search as handles ("@Malermeister Andy" vs "@MalermeisterAndy"), and creator-supplied English translations appear as a second title (282 of 905 overlapping pairs flagged). Neither is a test.
- is_canonical is not "the winner": the collector ORs it in every time the player returns a title, and the player rotates titles during a test too, so 24 299 of 24 422 rows are canonical. Used videos.title as the audience's pick.
- 111 video_titles rows are NFC/NFD Unicode twins of another title of the same video (e.g. "prüft" composed vs decomposed). Not distinct titles; merged everywhere.
- "Review" in 32 % of 2010-15 long-form titles vs 1,6 % in 2025-26: 557 of 914 Review titles are appgefahren's "Review: ... - appgefahren.de" format. A one-channel artefact, not a niche trend.
- Title length 2026 drop (54 chars, all videos): Shorts made up 66 % of 2026 uploads and have shorter titles. Long-form length is flat at 69 since 2021.
- "Ich habe ... getestet" template: only 6 titles in the whole corpus. Used as a side note, too small to rank.
- "Kein Clickbait" disclaimers: 2 titles, both c't 3003. Too few.
- € prices in titles doubled in 2026 (122 vs 54): 117 of all 362 are SmarthomeAssistent's "| TEST | 1.500€ ..." format. Channel artefact.
- Share of titles naming the channel itself (7,0 %): driven by verdrahtet (65 %) and appgefahren (39 %) appending their domain. Listed in superlatives only.
- Title A/B tests on Shorts: 1 in the decided set. Nothing to say about Shorts tests.
- Tests with a new candidate title added more than 3 days after the first: 59 of 279. Could be search-sampling lag rather than a second round, so not used.
- Tests where only the end of the title varies (common prefix at least half the title): 39 of 279, 27 of them SmarthomeAssistent. One channel's style, not a finding.
- English-language titles (3,4 %): regex-based, mostly appgefahren, pixeledi and Tipps, Tests & News archive. Not interesting enough.

## C-thumbnails

- Face on the thumbnail vs views at 72 h, within channel (long-form, 2026-06-08 to 08-20, n = 380, 42 channels): +0.18 log views, se 0.17. Not significant. Pooled it is 0.00. Text words: −0.014, se 0.012. Nothing to tell. sql/90_deadend_face_views_fe.py
- Text-vs-face trade-off across channels (do faceless channels write more?): Spearman −0.20, p = 0.20 over 42 channels. Not a pattern.
- Face share vs brightness across channels: Spearman −0.24, p = 0.12. Nothing.
- Raw "most reused thumbnail" list: the top hashes (1818181818181818, 3c3c3c3c18181818, ...) are Shorts pillarbox shapes, not shared images. Became candidate "black bars of Shorts" instead.
- Shorts brightness (0.24 vs 0.46 for long-form): an artefact. 61 % of 1280 px Shorts thumbnails are a vertical frame between black bars. Do not report Shorts as "darker".
- Thumbnail changes without an A/B row, first pass: 454 videos had a successive-hash distance >= 18 with no thumbnail test. 361 are Shorts (360 -> 1280 px, YouTube replacing the placeholder frame), and most long-form ones are 1280 -> 480 px size changes, where the letterboxed 480x360 copy can move the hash a lot. Only same-size changes are clean (13 videos).
- Timing of those "swaps" (median 35 days after upload, none within 24 h): it follows the serving size switch, not the creator. Unusable.
- video_variants as an A/B marker: 7 779 of 8 229 videos with a variants row have exactly one thumbnail and one title. A row means "we saw a bundle", not "test". Used count(distinct thumbnail_id) >= 2 or thumbnails.custom_slot instead.
- Feature-level A/B analysis (does the variant with a face win?): thumbnail_features holds only the current thumbnail, so the other variants have no features.
- Colourfulness superlative: capped at 1.0, 64 thumbnails tie. Dropped.
- Most faces (14, Techpool keyboard unboxing PGz-Us3QSzM) and most text words (286, pixeledi 6SrTzvShKoU): with biggestFaceFrac 0.001 the 14 "faces" are almost certainly key caps; 286 words is a terminal screenshot read by OCR. Listed as superlatives with that warning, not as facts.
- textWords comes mostly in even numbers (medians 2, 4, 6, ...). Some counting quirk in the OCR step; averages are fine, claims about single words are not.
- Average colour by year for the whole corpus: it drifts with which channels exist in each year. Only per-channel strips are meaningful (figure).

## D-language

- Readability (fleschGerman) per channel: unusable. Auto captions mostly have no sentence punctuation, so the analysis sees "sentences" of hundreds of words. Median avgSentenceLengthWords is 311 for auto captions vs 14 for manual ones, median fleschGerman −224 vs 66. Only 6 channels have >= 10 manual transcripts, and those all land at 60 to 68.
- analysis_channel.brandTokens: not brands, it lists common words ("natürlich", "einfach", "ganze"). Not usable.
- Most frequent brand in speech vs in titles (own brand list of 36 names): for almost every channel the top brand is the same in both (Apple at appgefahren/Techpool, Home Assistant at simon42 etc.). No story.
- Loanwords per 1 000 words (analysis_video.loanwordsCount): range 3,8 (pixeledi Tech Hub) to 18,0 (Smart Home Nerd), driven by topic words (gateway, update, matter). Nothing a listener would find surprising.
- Prices spoken per hour of transcript: led by TechLicious and deal videos; it measures "deal video share", not a creator habit. Kept only the single-video superlative.
- analysis_video.pronouns.siePolite: heuristic over mostly lowercased auto captions, cannot separate "Sie" (formal) from "sie" (they). Used the token "ihnen" as an upper bound instead (candidate 4).
- analysis_video.fillerRate: uses a broad list ("so", "mal", "ja", "also"), so it mostly measures talk style, not hesitation. Replaced by own counts of the brief's list (sql/13).
- Sound tags ([Gelächter], [Schnauben], [Räuspern]) by channel per hour: only 228 videos have any [Gelächter] tag, because only YouTube's newer ASR writes them. Cross-channel rates mostly measure which ASR version a channel's videos got. Kept only the SmartHütte share (candidate 10) with that caveat.
- Bleeped words "[ __ ]": 32 in the whole corpus, too few to say anything.
- Channel name per video for all channels: ASR spells several names differently (smartrev 0 hits, c't 3003 ambiguous with the number), and generic names (haus:automation, Smart-Live) match ordinary speech. Kept a hand-checked list of 11 channels (sql/14).
- YouTube's ASR started writing punctuation in 2025: share of punctuated auto-caption transcripts is about 1 % for 2018 to 2024 uploads, 79 % for 2025, 100 % for 2026. Not a fun fact, but it is why candidate 5 was checked within the unpunctuated ASR only (still +1,4 wpm per year within channel).
- Single-word segments: 2,65 % of all segments, mostly "[Musik]", "ja", "mhm". Kept as a superlative, nothing more in it.
- Swear words with "verdammt" removed: the top three (SmartHütte, Tristans Smartes Heim, c't 3003) are within 2 per 100 000 words of each other, no clear champion.

## E-sponsors

- Likes per view, sponsored vs not, within channel and one side of 24 Aug: only 357 videos (LLM subset × day-7 stats) and 6 channel-side cells with >= 8 per group. Sponsored lower in 5 of 6 (median ratio 0,87 pre, 0,92 post), too thin to report. `sql/90_dead_end_likes_per_view.py`.
- Same question with ad_segments as the sponsor flag: 1 usable channel-side cell (WeLoveTech post, 8 vs 34). Unusable.
- Same question with a description disclosure regex (Werbung, Anzeige, gesponsert ...): the words sit in each channel's boilerplate, so nearly every video or none matches. 1 usable cell.
- Sponsor share of runtime over publication years: confounded by SponsorBlock submission lag for recent videos and by a few very long 2026 c't videos in the denominator (c't 2026 shows 1,8 % of runtime although 26 of 33 checked videos have a read). Not reportable as a trend.
- c't 3003 sponsor read length by year: flat around 56 to 58 s since 2024 while median video length rose from 15,7 to 20,5 min. True but dull.
- SponsorBlock coverage is 7 channels with any sponsor segment, and 2 channels (c't 3003, Spiel und Zeug) hold 261 of 285 segments (`sql/04_ad_placement_per_channel.sql`). Any "per channel" sponsor comparison is effectively those two.
- Shortest SponsorBlock sponsor segments (1,2 s to 4 s) are fragments or misplaced submissions, not real reads. Reported only as a superlative with that caveat.
- Most frequent URLs across all descriptions are channel boilerplate (subscribe links, own shop, socials), not sponsors.
- Videos with most entries in description.sponsors (15, 11) are Spiel und Zeug gift-guide videos listing product brands, not paid sponsors. LLM over-reads "sponsor".
- analysis_llm_sponsor typicalPlacement (integrated 199 of 276) and disclosureQuality (none 43 of 276) are LLM labels from comments plus descriptions, not checked; not presented as facts.
- "Most replayed second is inside the sponsor read" (strict, peak marker fully inside): only 33 videos, and they turned out to be the end of the read. Folded into candidate 1.
- Spoken "Rabattcode" / "mit dem Code" mentions: no surprising angle beyond the percentages.

## F-replayed

- Longer videos do not have clearly later peaks: Spearman rho 0.11 (n 1 652 long-form), relative peak position 0,34 to 0,45 across duration quintiles with no monotone trend. Too weak to tell. sql/10_duration_vs_peak.sql
- Transcript-detected sponsor points (`ad_segments.source = 'transcript'`, no end time) in videos without SponsorBlock data: only 9 of 57 peaks fall within 120 s after the phrase. The point has no end, so the skip-landing effect cannot be located. Used SponsorBlock ranges only.
- SponsorBlock `selfpromo` and `interaction` segment ends do not attract the peak (1 of 71, 0 of 77, about 0,9 expected each). Kept as the control for candidate 1, not a fact on its own.
- Word lift at the peak marker vs. all other markers (916 long-form videos with transcript): "preis" 0,56x, "euro" 0,93x, "kostet" 0,84x, "test" 0,69x. Prices are not where people replay. "fazit" 3,2x and "wow" 8x rest on 10 and 3 peaks. Only "werbung" (17x, 39 peaks, 38 of them c't 3003) is solid, and that is candidate 2.
- c't 3003's early median peak (16,5 % of runtime) is not just the sponsor end: videos without a SponsorBlock sponsor peak at 15,5 %, those with one at 16,5 %.
- The spikiest curve in the corpus (5r5hggPLRr0, Gini 0,94, peak in the very last marker) has no transcript, so what is said there is unknown.
- "Fail" moments at the top peaks: 1 of the 50 sharpest peaks (TTy3vgLwh-c, talking about crashing the drone). Prices: 2 of 50 mention one. Too few for a fact.
- Absolute "most replayed second in the corpus" cannot be ranked: every curve is normalised to its own peak (score 1), so peaks are not comparable across videos.
- Shorts (204) peak at marker 0 in 80 % of cases. That is the loop start, not a replay moment. Excluded from all long-form numbers.

## G-rhythm

- Channel pairs that upload on the same day more than chance: weekday-stratified Poisson test over 686 pairs (long-form, 2023 to 2026-10-18, channels with >= 40 upload days). Best pair CTech&Media / Techpool, lift 1,44, p = 0,0002, Bonferroni-adjusted 0,16. Nothing survives correction. The only real coordination is the Home Assistant Community Showcase (candidate 01), two single days. Script: sql/dead_pairs_same_day.py.
- Livestream share per channel: `was_livestream` means "listed in the channel's Streams tab", and that tab also holds premieres or scheduled videos for some channels. PowerHausAI (28 of 28), Niels Maseberg (9 of 9), SmartHütte (38 of 38) and Tech:Things (32 of 33) are flagged on every or nearly every video, while PowerHausAI's are plainly scheduled 15-minute tutorials every second Sunday. "Most streams" (Alles Automatisch, 150) is therefore not a livestream count. Not used except as a flagged superlative.
- "First Short in the corpus" as a Shorts-history fact: 269 videos from before 2021 carry `is_short`, the first from 2008 (Tipps, Tests & News, 40 s). YouTube files old short or vertical clips under the Shorts tab after the fact. Listed as a superlative with that caveat, not as a Shorts milestone.
- Upload hour drift as a single fact: real drifts exist (SmartHomeFox median 09:39 in 2022 to 17:45 in 2024 to 2026; Steuer dein Leben 08:30 to 17:00; smarterkram 19:00 to 07:30), but each is a channel switching between two fixed slots or adding a Shorts slot, not a slow drift. Steuer dein Leben's long-form stayed at 08:30; only its Shorts sit at 17:00. Too channel-specific to say in one sentence without a footnote; no niche-wide drift (median hour per year moves 15 to 16:30 with no trend since 2016).
- Busiest single day 2026-09-07 (98 uploads) is not a niche fact: 63 of the 98 are Jan Pörtner's IFA Shorts. Used as a channel superlative instead. By distinct channels the record is 2026-09-06 (24 channels, IFA), which the audit already attributed to an IFA-week surge.
- Busiest week 2026-08-31 (244) and 2026-09-07 (243): IFA weeks, already covered by audit finding 30.
- Summer break as a niche fact: 2026-08-10 to 08-16 had the fewest active channels of the tracked period (25 of 47), and several weekly streaks broke there. That week overlaps our collector blackout (2026-08-07 to 08-15), but `published_at` comes from the channel listing, not from polling, and channel video counts match `channel_stats.video_count` within a few videos, so the dip is real. Still a single week and weak (126 uploads vs 120 to 160 around it); not a candidate.
- Christmas Eve and New Year as niche facts: 57 uploads on 24 December and 53 on 1 January in 18 years. Too small and spread to say more than the channel tradition in candidate 13.
- Shorts in a fixed slot vs long-form in a fixed slot: Shorts are not less scheduled per se; pixeledi's 07:22 slot is all Shorts. No clean contrast.
- Monday effect checked for Shorts too: Shorts are spread more evenly; the effect is a long-form one.

## H-durations

- Storyboard frames per minute as a cut-density proxy: unusable. `interval_ms` is a step function of duration (1 s up to 2:00, 2 s up to 5:00, 5 s up to about 15:00, 10 s above) and `total_frames × interval_ms` matches `duration_s` within 2 % for 1.358 of 1.396 storyboards. Frames per minute say nothing about editing. 211 rows are level 0 with interval 0. sql/13_storyboard_interval.sql
- Duration vs likes per view within channel (June snapshot, before 24 August): no direction. 18 of 35 channels positive, 8 significantly positive, 7 significantly negative, median rho 0,01. sql/06_duration_vs_like_rate.py
- Full-minute durations (mm:00) more often than chance: no. 209 of 12.554 long videos between 2:00 and 60:00 vs 209,2 expected. Exactly 8:00 is even below its neighbours (9 vs 15,6). Kept as a low-ranked candidate because the null is tellable. sql/10_round_minutes.sql
- Bump just above 10:00 before 2020 (old mid-roll threshold): none. 2008–2019: 88 videos at 9:30–9:59, 69 at 10:00–10:29. Only the 8:00 threshold shows up, and only from 2022. sql/02_midroll_bump_8min.sql
- 8:00 bump in 2020–2021, right after YouTube lowered the threshold: not there yet (61 below vs 52 above). It appears in 2022. sql/02_midroll_bump_8min.sql
- Shortest non-Short long-form video: not a real fact. 61 s is the floor by construction because the collector flags anything ≤ 60 s as `is_short` (discover-channel.ts). 16 videos tie at 61 s. Listed as superlative with that caveat only.
- Livestream durations as a "how long do they stream" fact: `was_livestream` includes premieres. Median livestream length is 12–15 min for most channels, which is premiere-sized. Only channel-level extremes (SmartHütte, median 141,5 min) are safe.
- Livestream count 2026 (807 vs 309 in 2025): likely discovery artefact (the Streams tab was added later, see memory) plus new channels. Not used.
- Three channels are 100 % `was_livestream` (SmartHütte 38, PowerHausAI 28, Niels Maseberg 9). PowerHausAI's median is 14 min, so its flag is probably premieres or a discovery quirk. Only SmartHütte used.
- Duration vs views after 24 August: not testable. Long-form videos are almost all in the cold tier (12.397 of 13.189) and were last polled around 2026-06-21, so no clean post-August snapshot exists for them. The candidate uses the 15–22 June snapshot only.
- SmartHomeFox as "got longest" (11,7x, first 50 vs last 50): first 50 are 1–3 minute clips from 2022–2024, n = 229 only. SmarthomeAssistent (11,0x, n = 1.286, ten years) is the sturdier headline.

## I-history

- Spoken brand counts per year (Homematic, FHEM, Zigbee in transcript_segments, sql/05_spoken_terms_by_year.sql): unusable. Homematic drops to 0 per million words in 2024 and Zigbee from 130 to 4, which is ASR spelling, not speech. Only "KI" and "Home Assistant" are stable enough.
- Alexa peak 2017 (14,8 % of pooled titles): one channel. SmarthomeAssistent has 52 of the 61 Alexa titles that year; without it the share is 2,9 %. Only the channel-balanced series is in the chart.
- FHEM and Homematic peaks are single channels too (haus:automation, verdrahtet). Good for the chart, not for a "the niche talked about X" sentence.
- "Who said Matter first" in transcripts: the earliest hits (appgefahren 2019, verdrahtet 2019, WeLoveTech 2021-01) are the adjective "matter" (duller) or English. The first title (Spiel und Zeug, uJhkq9wUrkE) has no transcript. Reported the predecessor name instead.
- First spoken "Home Assistant" vs first title: verdrahtet's first title (eE4psnUSQy4, 2019-12-16) has no transcript, so the first spoken one is SmartHome yourself 2020-08-31. Not a contradiction, just coverage.
- recentVsOldNewTokens in analysis_channel compares the 5 newest with the 5 oldest videos only (see apps/web/src/app/c/[id]/page.tsx); it mostly measures video length. Not usable for "who still adds words".
- vocabularyGrowth, new words per video in the last 50 vs first 50 transcribed videos (sql/14_vocab_plateau.py): the ranking is driven by video length and Shorts share (Heaps' law). Per 1.000 spoken words it ranks Shorts-heavy channels on top. The one readable line: SmarthomeAssistent's last 50 transcribed videos added 9,9 new words each (13 per 1.000 spoken words, lowest of 30 channels with 150+ transcripts), against 55,3 in its first 50. Too technical for stage.
- Channel renames from `channels`: no history columns, descriptions contain no "früher/ehemals/umbenannt". Only the apfelcast case shows up, through video titles. Handles with digits (smarthomefox9323, TechLicious21) are YouTube's auto-generated handles; not a story.
- channels.created_at is NULL for all, so channel age is first public upload; deleted or private early videos would make channels look younger than they are, and gaps longer.
- Hours of video by year: 2020 (396 h) beats 2021 (309 h) and 2022 (267 h), mainly Techpool's podcast start and long Tipps, Tests & News / Spiel und Zeug streams. Explains itself, not a fact.
- Titles naming "Ring" or "Eve" (case-sensitive) are too few (39 and 49) and "Ring" also catches smart rings; "Nest" needed a product-name regex and has 18 titles. No peak year reported for them.

## J-comments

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

## K-network

- Thumbnail graphs (`thumbnails:<channel>`): every one has 0 edges. The job (analyze-thumbnail-network.ts) writes a PCA scatter with 8 style clusters and no edges, so "densest / most self-similar graph" cannot be read from analysis_network. Not pursued with raw features (other theme).
- Channel with the most connections: a seven-way tie at 46 of 46 (Spiel und Zeug, c't 3003, SmarthomeAssistent, simon42, haus:automation, Jan Pörtner, Tristans Smartes Heim). No single winner. 22 more channels sit at 45 (sql/15).
- Highest jaccard pair: effectively a tie, smarterkram | Olli / T-Flow Smart Home 0.117435 vs Steuer dein Leben / simon42 0.117327. Not tellable as "the" pair without naming both.
- Symmetry of nearest neighbours: only 6 mutual pairs among 47 channels. True but dull on its own; folded into candidate "Steuer dein Leben hub".
- Channel communities: 6 Louvain communities, modularity 0.067 (weight) / 0.093 (jaccard), NMI against onboarding wave 0.28, size tercile 0.16, dominant format 0.17. Weak structure that tracks onboarding wave, as the audit said. Scored 5, kept in Notes only.
- Commenters per subscriber vs subscribers: Spearman −0.22, p = 0.13. No size effect to report.
- Comments per video vs subscribers: Spearman 0.62. Expected (bigger channel, more comments), not a fun fact.
- Brand pairs "always together": Home Assistant + ZHA linked on 16 of 16 maps where both appear, ESP32 + Home Assistant 22 of 23. Trivial, ZHA is a Home Assistant integration.
- transcript_terms per channel: the most frequent node is generic speech ("Kommentare" on 4 channels, "Seite" and "Problem" on 3 each); the term on the most channel maps is "vorteil"/"geräten" (40 of 47). Nothing tellable. Two channels' maps contain "assystem", an ASR mishearing of "Assistant"; too small.
- Keyword map most frequent node: "Videos" (31.223 documents), then "Home". Glue words, no story.
- Keyword map "islands": the map is one connected component (1.649 words, 12.704 edges), so there is no true island; "smallest island" is read as smallest community.
- SmartHütte has 2 commenters yet 7 edges. Explaining that would require looking at who those commenters are, which the brief forbids. Left alone.
- OPEN_DATA.md says the keyword map is built from titles and descriptions. The code (apps/worker/src/jobs/analyze-keyword-network.ts) uses canonical titles, transcripts and comments, and explicitly not descriptions. Not a fact, a doc bug.

## L-music-posts

- Poll results (option shares, the most lopsided poll): not in the data. YouTube hides the shares until you vote, so the parser stores only the choice texts and `totalVotesText` (see packages/yt/src/posts.ts).
- `channel_posts.votes_text` is the post's like count, not poll votes. Poll votes are only in `data.poll.totalVotesText`.
- Posts with an attached video: 0 of 537 rows have `data.video`. Either nobody links videos or the parser misses the current attachment format. Not usable, so "posts per video" cannot be built from links.
- Multi-image posts: `max(json_array_length(data.images))` is 1. No multi-image post captured, possibly a parser gap. Not usable.
- Posts per channel as a measure of activity: the posts fetch only gets the first page (sort_index 0 to 11, continuation never adds rows). Channels have 12 to 25 rows only because the top 12 changes over time. Row counts are not post counts. Used the displayed age instead (sql/03).
- `channel_posts.first_seen_at` as a publication date: 139 of the 198 rows first seen more than a day after their channel's first capture carry ages like "vor 2 Jahren". The posts tab reshuffles old posts into the top 12. Not a publish time.
- SmarthomeAssistent's 6 post rows were last captured 2026-08-23. Its posts fetch has not returned rows since; its zero recent posts may be a fetch problem as well as silence.
- Storyboard frames per minute by channel: the interval is a step function of video length only (1 s up to 2 min, 2 s up to 5 min, 5 s up to about 12 to 15 min, 10 s above, overlap 701 to 900 s). Every channel gets the same interval at the same length (692 videos of 15 to 30 min on 33 channels, all 10 s). Nothing channel-specific to find. Used as candidate 9 instead.
- Storyboard `level` (2 or 3): it is YouTube's `recommendedLevel` that the fetcher picks, not a property of the content. No signal.
- `total_frames` vs duration: matches `duration_s / interval + 1` for 1 392 of 1 394 videos (already audit finding 23). Two misfits: 7lOTf1VEJ-U (Tipps, Tests & News, 361 frames at 10 s for a 701 s video, captured 10 min after publishing) and EZ2Jv3BPMlI (Smartzeug, captured 10 min after publishing). Probably a storyboard built from an upload still processing. Too thin for a fact.
- Two storyboard sentinel rows (sheet_count 0) still carry total_frames > 0 because the sentinel upsert only resets sheet_count. Excluded from the frame total.
- Do Shorts with a music credit get more views? Within channel (15 channels, 168 music Shorts), geometric mean ratio 0.91, music higher in 4 of 15 channels. No effect (sql/90_dead_end_shorts_music_views.sql). Long-form has only one channel with enough music videos (T-Flow, 1.88x), which is a single channel, not a result.
- `video_music.captured_at` as "date the credit appeared": it is overwritten on every refresh (24 h gate), 209 of 281 rows were refreshed in the last week. Not a first-seen date.
- Music coverage before 2026-06-25: the credit is only read during a stats poll, and the cold tier stopped on 2026-06-30, so 14 209 videos were never checked. The covered subset (9 001 videos) is mostly hot/warm Shorts (7 827). Any "share of all videos" would be wrong; all shares here are of the covered subset.
- Image vs text posts: image posts get a median 12 likes vs 5 for text, and within channel image posts are higher in 15 of 17 channels (median 1,7x). Real but predictable, scored below 6 (sql/10).
- Poll-only channels: Smart Home Nerd 12 of 12 posts are polls, Alex Kly 22 of 24. True, scored 5, kept out of the candidates (sql/11).

## M-scale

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

## N-records

- Channel age from channels.created_at: NULL for all 47. I used the first video's published_at instead (sql/11), so a channel that deleted its early uploads looks younger than it is.
- Longest Short beyond 60 s: only 371 of 8 198 Shorts have duration_s, all at most 60 s (8 tie at 60). The Shorts up to 3 minutes that YouTube has allowed since 2024 have no duration in our data. No record possible.
- Shortest non-Short as a real record: below 61 s there are only two aborted livestreams (11 s and 29 s, both Smartzeug "Podcast Folge 21"). At 61 s, 16 videos tie, so there is no single winner.
- Gap between upload and publication: uploaded_at equals published_at in every row (trap 9). Not computable.
- Total views per channel: channel_stats.total_views is NULL. No "most viewed channel" record.
- Most comments per video from YouTube's counter: video_stats.comments is always NULL. Only comment_counts.total_fetched (our coverage) exists, and the top 5 are all cold-tier archive videos from the comment sprints.
- Comments per 1 000 views over the whole corpus: cold-tier views stopped on 2026-06-30 while comments kept being fetched, so the ratio mixes dates. I limited it to the hot and warm tiers (sql/24).
- Likes per view, raw leader y1dYJzBBvyA (84,7 %): broken like field (likes stuck at about 10 875 while views rose twelvefold on 2026-07-29, NULL afterwards). Excluded in sql/22.
- Subscriber gain from the first poll: simon42's first poll (2026-05-25 20:06) is a one-row 136 000 before 195 000. The ramp-up and onboarding waves start channels on different days, so I used a common start of 2026-06-20 (sql/25).
- Relative subscriber gain as a headline: FERNBEDIENT (3 → 103) and SmartHütte (13 → 18) win on a tiny base, and subscriber counts are rounded to 3 significant figures. I gave a ">= 500 at start" variant instead.
- Biggest hour from consecutive polls, raw: duplicate polls milliseconds apart give division by zero, and single dip rows (e.g. HNdo6-bDtSc 2026-06-30 16:52, 4 508 between 9 135 and 11 767) make fake jumps. Fixed with a 4-minute minimum interval and a monotonic neighbour check (sql/17). The rate from short intervals still extrapolates, so sql/18 gives the 60-minute gain as well.
- Most community posts ever: channel_posts captures at most 12 posts per pass (sort_index 0 to 11), so totals are bounded by our captures (max 25), not by what the channel posted. Only "most captured" is possible.
- Most-voted poll beyond our captures: only polls still on the community tab at capture time are in channel_posts.
- Most polled channel-day as an interesting fact: the leader (CTech&Media, 393 rows on 2026-06-01) and the rest of the top 4 fall in the 2026-05-31 to 06-01 ramp-up. That reflects collector behaviour, not the channel.
- Highest median heatmap score over all videos: the top 4 are clips under 3 minutes, where 100 markers cover a few seconds each. I added a ">= 10 min" variant.
- Most replayed peak furthest into the video by share: 17 videos peak at the last marker (99 %), usually the end screen. There is no single winner. Tiebroken by video length.
- Longest word from longestWords[0]: c't 3003 uses manual captions with hyphen chains (68 characters). The unhyphenated record (43 characters) comes from auto captions and could be ASR glue, although "zivilisationsuntergangswahrscheinlichkeiten" reads like a real compound.
- Time to notice a new video, longest: published_at of a video that went public late may still be its original upload date, so pixeledi's 38 to 59 day "lags" are probably late publication, not slow detection. The 155 negative gaps are premieres or scheduled uploads.
- Longest silence: only videos that are public now are in the corpus. A deleted video inside Tristans Smartes Heim's 2008 to 2021 gap would shorten it, and we can't see that.
- Longest-running A/B bundle (title+thumbnail pair) as a time span: video_variants first_seen_at/last_seen_at are not tied to the canonical switch, and overlapping bundles have no clean "rotation length". I dropped it and kept only the longest-lived non-canonical title (sql/35).

## O-what-works

All per-channel results use the 507-video sample (14 channels with at least 20 long-form uploads, Streams-tab videos under 1 h kept), outcome = views or likes/view percentile at 72 h within channel and side of 24.08.2026. Scripts in `sql/`.

- Brief's sample as written (drop every `was_livestream`): only 395 videos; 2 channels reach 40 uploads, 5 reach 25. Unusable at the brief's thresholds, because half the long-form uploads sit in the Streams tab (see candidate 09). Used as a robustness check at min 12 instead (`within.py --strict --min 12`, 15 channels, 12 with 15+ videos).
- Threshold 40 (incl. premieres): 5 channels. Threshold 25: 9 channels. Both below 10, so the threshold went to 20 (14 channels). Min 15 (22 channels) checked as a second angle.
- Title length vs views: 9 channels +, 5 −, pooled within-channel rho −0.006 (p 0.89). Null (`02_title_thumbnail_nulls.py`).
- Number in title: 5 +, 8 −, pooled −0.077 (p 0.09). Null.
- Question mark in title: 5 +, 7 −, pooled −0.010 (p 0.82). Null.
- Exclamation mark: 8 +, 4 −, pooled +0.069 (p 0.09). Null.
- ALL-CAPS word (3+ letters): 5 +, 8 −, pooled −0.011. Null.
- Emoji in title: only 3 channels have at least 3 eligible titles with an emoji (WeLoveTech 63, T-Flow Smart Home 19, Tipps, Tests & News 4). All 3 negative for views, but 3 channels is no basis.
- Face on thumbnail (yes/no): only 5 of 14 channels have at least 3 videos on each side; 11 of 14 put a face (or no face) on 90 %+ of thumbnails. Untestable within channel (candidate 05).
- Biggest face fraction: 6 +, 8 −, pooled −0.057 (p 0.20). Null.
- Text words on thumbnail: 5 +, 9 −, pooled −0.077 (p 0.09). Null. In c't 3003 −0.57, but that is the c't 4004 format (text-heavy, long, few views).
- Brightness: 5 +, 9 −, pooled −0.014 (p 0.77). Null.
- Saturation: 6 +, 8 −, pooled −0.028. Null.
- Colorfulness: 6 +, 8 −, pooled +0.076 (p 0.09). Null. c't 3003 +0.71 is format again (c't 4004 thumbnails are greyer).
- Weekend (Sat/Sun only, binary): 9 +, 3 −; weaker than Fri–Sun because Friday carries most of the effect. Folded into candidate 01.
- Weekday as a 0–6 number: 11 +, 3 −, pooled +0.146 (p 0.002). Same signal as candidate 01, coarser.
- Sponsor (SponsorBlock category sponsor): video_ad_segments covers 272 of 507 sample videos; only 33 have a SponsorBlock sponsor segment, in 3 channels (Spiel und Zeug 15 of 17 covered, c't 3003 14, simon42 4). Only c't 3003 has 3+ on each side (rho +0.53), and there the unsponsored videos are mostly c't 4004 episodes (6 of 8). Format, not sponsor. Any-source sponsor flag: 5 channels, 3 +, 2 −. Null/untestable.
- Number of distinct descriptions (all, and first 72 h): 8 channels with variation, 4 +, 4 −, pooled +0.028. Null.
- Number of title versions, all-time count vs first-72-h count: identical picture, 8 −, 1 + of 9 channels; passes the brief's rule formally but fails the per-side split (pre 3 vs 3) and the pooled permutation (p 0.07–0.18). Reported as candidate 06 with that caveat.
- Gap since the previous long-form upload: 8 +, 6 −, pooled +0.009 (p 0.85). Null (candidate 10).
- Other uploads (incl. Shorts) in the 72 h after: 6 +, 7 −, pooled −0.014. Shorts only: 4 +, 6 −, pooled 0.000. Null.
- Likes per view, all 26 features: none passes the rule (`07_likes_per_view_scan.py`). Most consistent: text words on thumbnail (10 +, 4 −, pooled p 0.09) and Shorts in the next 72 h (7 +, 3 −, pooled p 0.015, 10 channels). Neither is strong enough to state.
- "Hits are liked less" (views72 vs likes/view rank within channel): 4 +, 10 −, pooled −0.098 (p 0.04). Dropped: a ratio correlated with its own denominator is biased negative by construction.
- Duration vs views: 10 +, 4 −, pooled +0.142 (p 0.0025), both sides lean positive, min-15 sample 17 vs 5. Fails the rule (4 against ≥ 14/6), and the FE OLS with weekday and hour controls loses it (log duration p 0.41). Scored 5, kept only in Notes and as the c't 3003 superlative.
- Upload hour vs likes/view: 10 +, 4 −, pooled +0.064 (p 0.15). Null.
- Per-side analysis in general: post side has only 6–9 channels with enough videos per feature; most features cannot be tested there alone.
