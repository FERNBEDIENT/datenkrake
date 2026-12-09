# Dead ends, B-titles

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
