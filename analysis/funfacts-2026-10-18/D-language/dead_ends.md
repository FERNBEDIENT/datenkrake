# Dead ends, theme D (language)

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
