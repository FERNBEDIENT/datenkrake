# Theme D, language: candidates

Snapshot 2026-10-18 22:08 UTC. 13 321 transcripts, 12 711 of them YouTube auto captions. All word counts come from those auto captions unless stated, so they carry ASR errors. "Long-form" means `not is_short`.

### Each "in the end" word has one owner
- fact: Jan Pörtner says 66 % of all "letztendlich" in the corpus (1 223 of 1 854) while speaking 2,2 % of the words; smarterkram | Olli says 70 % of all "letztlich" (366 of 526) with 1,6 % of the words, and Spiel und Zeug 71 % of all "offenbar" (507 of 711).
- de: Zwei von drei „letztendlich“ in 23 Mio. Wörtern sagt ein einziger Mann, nämlich Jan Pörtner, und das „letztlich“ gehört fast genauso exklusiv Olli von smarterkram.
- number: letztendlich 1.223 / 1.854 (66,0 %), 2,40 vs 0,028 per 1 000 words (86x the rest); letztlich 366 / 526 (69,6 %); offenbar 507 / 711 (71,3 %); schlussendlich Tristans Smartes Heim 153 / 385 (39,7 %) | n: 23 037 047 words, 47 channels | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: ASR could in principle swap "letztlich" and "letztendlich"; the per-channel skew is too large for that to matter, and the word shows up in 204 of Jan Pörtner's 394 videos, so it is not one video.
- verdict: 

### Du channels and Ihr channels
- fact: WeLoveTech addresses its viewers in the plural almost exclusively (155 du-forms against 23 117 ihr-forms, 0,7 % du), Alles Automatisch the opposite way (21 539 against 317, 98,5 % du); across all 23 million words "Ihnen" comes up 1 034 times, "euch" 54 584 times.
- de: WeLoveTech sagt auf über eine Million Wörter nur 155 Mal „du“ und spricht sonst immer „euch“ an, während Alles Automatisch fast nur „du“ sagt, und gesiezt wird praktisch gar nicht.
- number: WeLoveTech 0,7 % du; Alles Automatisch 98,5 % du; "ihnen" 1 034 vs "euch" 54 584 | n: 46 channels with >= 20 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/04_du_vs_ihr.sql | figure: figures/mit-hinweisen/du_vs_ihr.png (also figures/ohne-hinweise/du_vs_ihr.png, data figures/du_vs_ihr.csv, script figures/du_vs_ihr.py)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: forms counted are du, dich, dir, kannst, hast, siehst vs euch, könnt, habt, seht, euer, eure; "hast/kannst" also occur in quoted speech, and "Ihnen" includes "them", so the Sie figure is an upper bound.
- verdict: 

### "Alexa, Kamera aus"
- fact: WeLoveTech ends 469 of its 527 long-form videos with transcripts (89 %) by saying "Alexa, Kamera aus", every year since 2018, including the most recent upload on 18 October 2026.
- de: WeLoveTech beendet neun von zehn Videos mit dem Satz „Alexa, Kamera aus“, und zwar seit 2018, insgesamt 469 Mal.
- number: 469 / 527 (89,0 %); 2026: 115 / 121 | n: 527 long-form videos | window: 2018-01-28 to 2026-10-18
- source: analysis_video (closer), videos, channels, transcript_segments | sql: sql/01_alexa_kamera_aus.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: closer is the last ~30 words, so videos where the phrase comes slightly earlier are missed; the true count is if anything higher (514 segments in 497 videos contain "Kamera aus" anywhere).
- verdict: 

### Twice as fast
- fact: Techpool speaks at a median 213 words per minute, Meine smarte Welt at 98, less than half that speed; measured only over minutes with at least 30 words the gap stays the same (213 vs 97), so it is not silence or screencasts.
- de: Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.
- number: 212,8 vs 98,4 wpm (spoken minutes: 213,0 vs 97,0); next fastest Jan Pörtner 207,9 and TechLicious 207,7 | n: 382 and 95 long-form videos | window: all
- source: analysis_video (wordsPerMinute, tokensPerMinute), videos, channels | sql: sql/06_fastest_slowest_talker.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: words are what the auto captions caught; ASR that drops words in fast or mumbled speech would understate the fast talker, not overstate.
- verdict: 

### haus:automation stopped saying hello
- fact: haus:automation opened 359 of 419 long-form videos from 2017 to 2024 with "Hallo und herzlich willkommen", and only 2 of 44 since 2025; the new videos start straight into the topic.
- de: Acht Jahre lang begann fast jedes Video von haus:automation mit „Hallo und herzlich willkommen“, und seit 2025 kommt das nur noch in zwei von 44 Videos vor.
- number: 359 / 419 (86 %) vs 2 / 44 (5 %) | n: 463 long-form videos | window: 2017-01-01 to 2026-10-18
- source: analysis_video (opener), videos, channels | sql: sql/08_openers.sql (last statement) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: the opener field is the transcript start, so a greeting after a cold open of more than ~30 words is not seen; that is the change itself, but it means "no hello at the start", not "no hello at all".
- verdict: 

### Everyone got faster
- fact: 25 of 27 creators with at least four years of transcripts talk faster in their latest year than in their first, by a median 15 %; appgefahren went from 116 to 170 words per minute (+47 %), Techpool from 177 to 217.
- de: Fast alle Kanäle reden heute schneller als am Anfang, im Schnitt um 15 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert.
- number: 25 / 27 faster, median +15,0 %; appgefahren 2010 → 2026 +46,5 %; Techpool 2020 → 2026 +22,8 % | n: 27 channels, >= 8 videos per end year | window: 2009 to 2026
- source: analysis_video, transcripts, videos, channels | sql: sql/05_talking_faster_over_time.sql, sql/05b_faster_within_old_asr.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: words per minute also rise with tighter editing (fewer pauses), which is part of the story; YouTube's ASR changed in 2025 (punctuation). Within the old, unpunctuated ASR only, the within-channel trend is still +1,4 wpm per year (OLS with channel fixed effects, sql/05b_faster_within_old_asr.py), so it is not the ASR switch. One of the 25 (Smart Home Nerd) is flat at +0,0 %.
- verdict: 

### Verbal tics: "halt" and "natürlich"
- fact: verdrahtet says "halt" once every 95 words (10,5 per 1 000, five times the rest of the corpus), smartrev says "natürlich" once every 82 words (12,2 per 1 000, the rest 3,7).
- de: Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“.
- number: verdrahtet "halt" 9 250 times, 10,53 vs 2,01 per 1 000; smartrev "natürlich" 9 444 times, 12,23 vs 3,74 per 1 000 | n: 878 068 and 772 309 words | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: "halt" also means "stop"; in tech how-to speech that use is rare.
- verdict: 

### Goodbye in Italian
- fact: The most common last word of a long-form video is "Ciao" (1 892 videos, 22 %, in 36 channels), more than three times as common as "Tschüss" (522, 6 %); channels split into camps, e.g. Daniel Klozbücher / IT-ION GmbH has "Tschüss" in 354 of 369 closers, Techpool "Ciao" in 264 of 382.
- de: Die deutsche Smart-Home-Szene verabschiedet sich auf Italienisch: „Ciao“ ist das häufigste letzte Wort, dreimal so oft wie „Tschüss“.
- number: ciao 1 892 (21,9 %), tschüss 522 (6,1 %), "mal" (as in "bis zum nächsten Mal") 1 131 | n: about 8 640 long-form videos with >= 300 tokens | window: all
- source: analysis_video (closer), videos, channels | sql: sql/11_closers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: ASR may write "tschau" as "ciao"; "tschau" itself occurs 5 times in the whole corpus, so the spelling cannot be checked.
- verdict: 

### SmartHütte laughs for the whole scene
- fact: Of all 2 322 "[Gelächter]" tags YouTube's captions put into the corpus, 1 100 (47 %) come from SmartHütte's 33 videos, 14 per hour of talk.
- de: Fast die Hälfte aller Lacher, die YouTube in unseren 13.300 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte.
- number: 1 100 / 2 322; 14,2 per hour; 22 of 33 videos | n: 2 322 tags in 228 videos | window: all
- source: transcript_segments, analysis_video, videos, channels | sql: sql/07_laughter_tags.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: only YouTube's newer auto captions write sound tags, so channels whose videos got the old ASR cannot score; SmartHütte is also a multi-person talk format.
- verdict: 

### Smart Home Nerd talks like print
- fact: Smart Home Nerd says "jedoch" 75 times as often as the rest of the corpus (2,27 vs 0,03 per 1 000 words) and "zudem" 43 times as often, and not a single "äh" or "ähm" in 45 286 words.
- de: Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt wie vorgelesen.
- number: jedoch 103 (2,27 vs 0,030 per 1 000), zudem 59 (1,30 vs 0,030), äh/ähm 0 | n: 63 videos, 45 286 words | window: all
- source: transcript_segments, videos, transcripts, channels | sql: sql/12_written_register.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: auto captions drop many hesitations anyway (TechLicious has 1 in 135 208 words), so the zero alone proves little; the "jedoch/zudem" skew is the solid part. No claim about how the narration is produced.
- verdict: 

### 39 times War and Peace
- fact: The 13 321 transcripts hold 23,0 million spoken words, about 39 copies of Tolstoy's "War and Peace" (587 287 words in the Maude translation), or 2 356 hours, 98 days of non-stop talking.
- de: In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Reden ohne Pause.
- number: 23 037 047 words (analysis tokenCount: 22 779 510), 2 356 h, 39,2 copies | n: 13 321 transcripts | window: all
- source: transcript_segments, analysis_video, transcripts | sql: sql/09_total_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: the book's word count is the English translation; German editions differ. Videos without transcript (9 886) are not in it.
- verdict: 

### "Hallo" opens a third of all videos
- fact: 35 % of long-form videos start with "Hallo" (3 043), and the caption line "Hallo und herzlich willkommen zu einem" appears word for word in 670 videos across 12 channels, the most repeated line in the corpus.
- de: Jedes dritte Video fängt mit „Hallo“ an, und der Satz „Hallo und herzlich willkommen zu einem“ steht wortgleich in 670 Videos von zwölf Kanälen.
- number: 3 043 (35,3 %); 670 videos, 12 channels; WeLoveTech since 2024: 318 of 324 open with "Hallo und herzlich willkommen" | n: about 8 600 long-form videos with >= 300 tokens | window: all
- source: analysis_video (opener), transcript_segments, videos | sql: sql/08_openers.sql, sql/s02_most_repeated_segment.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: segment boundaries follow caption timing, so the exact-line count undercounts. c't 3003's "Guckt mal hier" (119 of 229 videos) is in the same sql but known to fans.
- verdict: 

### The ähm champion
- fact: SmartHütte puts an "äh" or "ähm" in every 76th word and Marc testet... in every 79th, while TechLicious has exactly one in 135 208 words.
- de: Bei Marc testet ist jedes 79. Wort ein „äh“, bei TechLicious kommt auf 135.000 Wörter ein einziges.
- number: SmartHütte 10 552 (13,18 per 1 000), Marc testet... 4 743 (12,61), TechLicious 1 | n: 36 channels with >= 100 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/13_aehm_champion.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: whether the ASR writes hesitations at all differs by caption version and by edited vs raw audio; the low end is mostly that. The second query lists each channel's top word from the brief's filler list (äh/ähm leads in 19 channels, "eigentlich" in 11, "halt" in 8, "genau" in 7, "quasi" in 2).
- verdict: 

### Hardly any swearing, and when, it's "verdammt gut"
- fact: In 23 million words there are 1 571 swear words, one per 14 700 words, against 14 220 times "super"; the most swearing channel, T-Flow Smart Home (28 per 100 000 words), mostly says "verdammt", 42 times in "verdammt gut", and Daniel Klozbücher / IT-ION GmbH has 4 in 905 613 words.
- de: Die Szene flucht kaum, ein Schimpfwort auf 14.700 Wörter, und beim Spitzenreiter T-Flow ist es meistens „verdammt gut“.
- number: 1 571 / 23 037 047; super 14 220; T-Flow 159 (28,3 per 100 000); IT-ION 4 | n: all words | window: all
- source: transcript_segments, videos, channels | sql: sql/10_swearing.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: list is scheiße/scheiß*/verdammt*/mist/kacke/shit/fuck*; "verdammt" is mostly an intensifier, without it the top three are within 2 per 100 000 of each other. The "verdammt gut" count (42) is the last statement of the sql. YouTube bleeps some words as "[ __ ]" (32 in the corpus).
- verdict: 

### Saying your own name
- fact: Alles Automatisch says its channel name in 186 of 187 long-form videos ("Hi, ich bin Daniel und das ist Alles Automatisch"), Stecker Checker in 136 of 143, WeLoveTech in 4 of 527.
- de: Alles Automatisch nennt in 186 von 187 Videos den eigenen Kanalnamen, WeLoveTech nur in vier von 527.
- number: 186 / 187 (99,5 %); 136 / 143 (95,1 %); 4 / 527 (0,8 %) | n: 11 hand-checked channels | window: all
- source: transcript_segments, videos, channels | sql: sql/14_says_own_name.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: depends on how the ASR spells the name; checked for these 11 only, the others are in dead_ends.md.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| longest word without hyphen (auto captions) | "Zivilisationsuntergangswahrscheinlichkeiten", 43 letters, at 0:03 | aOVxZRGzab8 (c't 3003) | Weltuntergang feat. Detlef D. Slop | sql/s01_longest_word.sql |
| longest hyphenated chain (manual captions) | "Projektmanagement-Privatorganisations-Tools-Wissensmanagement-Dinger", 68 characters | MKvDdsa6oyY (c't 3003) | Endlich Leben im Griff 🤓 \| Anytype | sql/s01_longest_word.sql |
| fastest talker (channel median, long-form) | 212,8 words/min | Techpool | | sql/06_fastest_slowest_talker.sql |
| slowest talker (channel median, long-form) | 98,4 words/min | Meine smarte Welt | | sql/06_fastest_slowest_talker.sql |
| fastest long-form video (transcript >= 5 min) | 254,8 words/min, 3 357 words in 13:10 | 9N27K5dpE18 (Techpool) | 2 spannende Zubehör-Tipps für das iPad! | sql/06_fastest_slowest_talker.sql |
| fastest Short | 285,9 words/min, 292 words in 61 s | ex2Va3Jpr_s (SmartHomeFox) | Yazio: Die Ernährung, die DU VERDIENST #yazio ... | sql/06_fastest_slowest_talker.sql |
| most prices spoken in one video | 59 | xK03dCCiF3U (simon42) | Nur bis morgen: Die echten Smart Home Deals im Amazon Herbst-Sale (Home Assistant) | sql/s03_most_prices.sql |
| most numbers spoken in one video | 406 | F6PbNb9wZ-M (verdrahtet) | Live PV-Quartett - Wer gewinnt im Oktober? | sql/s03_most_prices.sql |
| longest gap between captions (livestream) | 906 s (15:06), at minute 38 | lorZ5mZzTCk (SmartHome yourself) | KiCad Feedback, User-Fragen, Ausblick, Home Assistant (was ist möglich?) | sql/s04_longest_pause.sql |
| longest gap between captions (not a livestream) | 268 s, at 8:16 | lTiFSxiAIfk (Tipps, Tests & News) | E - BIKE TUNING - SpeedChip - Bosch CX | sql/s04_longest_pause.sql |
| caption line in most videos | "hallo und herzlich willkommen zu einem", 670 videos, 12 channels | | | sql/s02_most_repeated_segment.sql |
| caption line in most channels | "bis zum nächsten mal", 20 channels, 141 videos | | | sql/s02_most_repeated_segment.sql |
| share of one-word caption segments | 2,65 % (97 885 of 3 691 576), most common "[Musik]" | | | sql/s05_one_word_segments.sql |
| most "[Gelächter]" tags | 1 100 in 33 videos | SmartHütte | | sql/07_laughter_tags.sql |
| most common opening word | "Hallo", 3 043 long-form videos (35,3 %) | | | sql/08_openers.sql |
| most common last word | "Ciao", 1 892 long-form videos (21,9 %) | | | sql/11_closers.sql |
| most fixed opener (4 words, channels with >= 20 videos) | "hallo und herzlich willkommen", 428 of 525 (81,5 %) | WeLoveTech | | sql/08_openers.sql |
| total spoken words | 23 037 047 | | | sql/09_total_words.sql |

## Notes

- Tokenisation in every .sql: lowercase the segment text, remove bracket tags like [Musik] (up to 30 characters), split on anything that is not a-z, ä, ö, ü, ß or a digit. This gives 23 037 047 words; analysis_video.tokenCount sums to 22 779 510.
- run.py in this folder runs a .sql file statement by statement against the read-only snapshot. From the repo root: `.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/D-language/run.py analysis/funfacts-2026-10-18/D-language/sql/<file>.sql`. Comments in the .sql files contain no semicolons for that reason.
- Openers and closers come from analysis_video.data.opener/closer (~30 words each). The tag words "musik", "applaus", "gelächter" are dropped before taking the first or last words.
- "Long-form with >= 300 tokens" gives about 8 600 videos (the exact denominator is in each sql via the pct column) for the opener and closer counts. WeLoveTech's Alexa count uses all 527 long-form transcripts (no token floor).
- YouTube's ASR switched to punctuated output for 2025+ uploads (79 % of 2025, 100 % of 2026). This breaks fleschGerman and sentence statistics; see dead_ends.md.
- No view counts are used, so the 24 August change and the polling tiers do not affect anything here.
- The ASR-era check for "Everyone got faster" is a .py (sql/05b_faster_within_old_asr.py) because it needs a regression.
