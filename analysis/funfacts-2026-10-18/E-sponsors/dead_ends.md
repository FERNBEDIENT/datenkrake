# Dead ends, theme E (sponsors)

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
