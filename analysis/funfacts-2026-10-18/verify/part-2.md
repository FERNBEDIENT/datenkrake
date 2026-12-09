# Verification part 2 (44 facts)

<!-- A002 A-growth -->
### Tipps, Tests & News overtook Spiel und Zeug as the biggest channel
- fact: On 19 June Tipps, Tests & News was 108,000 subscribers behind Spiel und Zeug, the biggest channel in the corpus; on 1 October (first poll ahead 07:29 UTC) it took the lead and now stands at 437,000 vs 417,000. It alone took 38.4 % of all subscribers gained by the 47 channels since 19 June (143,000 of 372,548).
- de: Im Juni lag Tipps, Tests & News noch 108.000 Abonnenten hinter Spiel und Zeug, seit dem 1. Oktober ist es der größte Kanal, den wir beobachten, und allein 38 % aller neuen Abonnenten der 47 Kanäle gingen dorthin.
- number: gap -108,000 -> +20,000; overtake 2026-10-01; 143,000 = 38.4 % of 372,548 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats, channels | sql: sql/08_tipps_tests_overtakes_spiel_und_zeug.sql, sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: figures/mit-hinweisen/abonnenten-ueberholt.png, figures/ohne-hinweise/abonnenten-ueberholt.png (data figures/abonnenten-ueberholt.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Subscriber counts are display-rounded to 3 significant figures (steps of 1,000 here), so the overtaking day is exact only to within about a day. Some channels were onboarded on 19 June, which is why the window starts then.
- verdict:

<!-- B006 B-titles -->
### KI replaced Alexa in titles
- fact: Alexa appeared in 10,1 % of long-form titles in 2017; in 2026 it is in 7 titles (0,4 %, 7 channels), while KI/AI is in 158 (7,9 %, 31 channels); the lines crossed in 2023.
- de: 2017 stand in jedem zehnten Titel Alexa, dieses Jahr nur noch in sieben, und KI steht inzwischen in 158 Titeln von 31 Kanälen.
- number: Alexa 2017 10,1 % (38 titles), 2026 7 titles; KI 2026 158 titles | n: 1.991 long-form uploads in 2026, 378 in 2017 | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: the KI regex also counts ChatGPT, Claude, Gemini, OpenAI and LLM; current titles only, so a retitled old video counts in its publication year.
- verdict:

<!-- D010 D-language -->
### Du channels and Ihr channels
- fact: WeLoveTech addresses its viewers in the plural almost exclusively (155 du-forms against 23 117 ihr-forms, 0,7 % du), Alles Automatisch the opposite way (21 539 against 317, 98,5 % du); across all 23 million words "Ihnen" comes up 1 034 times, "euch" 54 584 times.
- de: WeLoveTech sagt auf über eine Million Wörter nur 155 Mal „du“ und spricht sonst immer „euch“ an, während Alles Automatisch fast nur „du“ sagt, und gesiezt wird praktisch gar nicht.
- number: WeLoveTech 0,7 % du; Alles Automatisch 98,5 % du; "ihnen" 1 034 vs "euch" 54 584 | n: 46 channels with >= 20 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/04_du_vs_ihr.sql | figure: figures/mit-hinweisen/du_vs_ihr.png (also figures/ohne-hinweise/du_vs_ihr.png, data figures/du_vs_ihr.csv, script figures/du_vs_ihr.py)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: forms counted are du, dich, dir, kannst, hast, siehst vs euch, könnt, habt, seht, euer, eure; "hast/kannst" also occur in quoted speech, and "Ihnen" includes "them", so the Sie figure is an upper bound.
- verdict:

<!-- G014 G-rhythm -->
### The niche uploads 63 % more than a year ago, and nearly all of that is Shorts
- fact: From 1 January to 18 October 2026 the 47 channels published 5,772 videos against 3,549 in the same window of 2025 (+63 %), but long-form only went from 1,901 to 1,991 (+5 %). Shorts went from 1,648 to 3,781. Shorts passed half of all uploads for the first time in January 2025 (51.2 %) and reached 75.0 % in September 2026.
- de: Die Kanäle laden dieses Jahr 63 % mehr hoch als im Vorjahr, aber bei den langen Videos sind es nur 5 % mehr, den ganzen Rest machen Shorts aus.
- number: 5.772 vs 3.549 (+63 %); long-form 1.991 vs 1.901 (+5 %); Shorts share 51,2 % (Jan 2025), 75,0 % (Sep 2026) | n: 23 210 | window: 1 Jan to 18 Oct of 2025 and 2026; monthly since 2022
- source: videos | sql: sql/15_niche_growth.sql, sql/06_shorts_majority.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Survivorship. We follow channels that exist and are active today, so earlier years are undercounted relative to "the niche". The 2025 vs 2026 comparison covers 41 vs 45 active channels; pixeledi alone has 1,579 uploads in 2026.
- verdict:

<!-- A018 A-growth -->
### A video's strongest hour is around the eighth, not the first
- fact: For long-form videos with gap-free polling from publication, the hour with the most new views is in the median the 8th hour after upload (9th after 24 Aug); after 24 Aug none of 46 videos had its best hour in the first hour (before: 16 % of 68).
- de: Die stärkste Stunde eines neuen Videos ist meistens nicht die erste nach dem Upload, sondern ungefähr die achte.
- number: median best hour 8 (pre, n=68) and 9 (post, n=46); first hour best in 16 % pre, 0 % post | n: 114 long-form | window: published 2026-06-08 to 2026-10-16
- source: video_stats, videos | sql: sql/15_best_hour_is_not_the_first.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: YouTube validates young videos' counts and sometimes holds them back (audit finding 4), so part of the later peak could be counts released late. With looser coverage rules (gaps <= 2 h, n=325) the median is 7 to 8, so the result holds.
- verdict:

<!-- B022 B-titles -->
### Nearly a third of new long-form videos run a title test
- fact: Of 819 long-form videos published 1 June to 2 October 2026, at least 247 (30,2 %) ran a title A/B test; CTech&Media tested 15 of 16, simon42 18 of 20, c't 3003 27 of 32, while 12 of 44 channels never tested.
- de: Fast jedes dritte neue lange Video läuft mit mehreren Titeln gleichzeitig, bei CTech&Media waren es seit Juni 15 von 16.
- number: 247 / 819 = 30,2 % | n: 819 videos, 44 channels | window: published 2026-06-01 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/09_ab_test_rate_by_channel.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a lower bound: we only see a test if search shows us two titles within 10 searches per poll, so short or lopsided tests are missed.
- verdict:

<!-- C026 C-thumbnails -->
### When two channels share a thumbnail, it is a joint show
- fact: 141 pairs of long-form videos from different channels have near-identical thumbnails (phash Hamming distance ≤ 2, plain or letterbox hashes removed), and 137 of them are joint formats: Smart Home Squad (Smartzeug, Steuer dein Leben, Tristans Smartes Heim), TechTumult (verdrahtet, simon42), the 2018 Smart Home Podcast (haus:automation, verdrahtet) and the Home Assistant Community Showcase, which went up on the same day on 6 channels (2023-07-30) and on 8 channels with 3 thumbnails (2024-09-09).
- de: Wenn zwei Kanäle fast dasselbe Thumbnail haben, steckt in 137 von 141 Fällen ein gemeinsamer Podcast oder der Community-Showcase dahinter. Abgekupfert wird da nichts.
- number: 137 / 141 pairs (51 of them exact equality) | n: 11 928 long-form thumbnails with structured hashes | window: all
- source: thumbnail_features, videos, channels | sql: sql/05_cross_channel_twins.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Joint format" is a title regex (Podcast, TechTumult, Squad, Episode, Showcase, numbered talk). The 4 leftover pairs are listed by the sql and look like chance matches between unrelated videos.
- verdict:

<!-- C030 C-thumbnails -->
### Text on thumbnails peaked in 2018 and is shrinking within channels
- fact: Long-form thumbnails carried 8.1 words on average in 2018 and 4.7 in 2026; within channel (channel and width fixed effects) it is −0.25 words per year (se 0.03), 12 of 30 channels fall significantly and 6 rise, and Smartzeug went from 20.7 words (2022) to 4.1 (2026) at an unchanged width of about 360 px.
- de: Smartzeug hatte 2022 im Schnitt 21 Wörter auf dem Thumbnail, 2026 sind es noch 4.
- number: 8,05 (2018) → 4,71 (2026); FE slope −0,25 per year; Smartzeug 20,7 → 4,1 | n: 11 653 long-form since 2016 | window: 2016-01-01 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/06_text_words_decline_fe.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: textWords is an OCR count with an even-number quirk. Not uniform: Steuer dein Leben and appgefahren went the other way.
- verdict:

<!-- D034 D-language -->
### haus:automation stopped saying hello
- fact: haus:automation opened 359 of 419 long-form videos from 2017 to 2024 with "Hallo und herzlich willkommen", and only 2 of 44 since 2025; the new videos start straight into the topic.
- de: Acht Jahre lang begann fast jedes Video von haus:automation mit „Hallo und herzlich willkommen“, und seit 2025 kommt das nur noch in zwei von 44 Videos vor.
- number: 359 / 419 (86 %) vs 2 / 44 (5 %) | n: 463 long-form videos | window: 2017-01-01 to 2026-10-18
- source: analysis_video (opener), videos, channels | sql: sql/08_openers.sql (last statement) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: the opener field is the transcript start, so a greeting after a cold open of more than ~30 words is not seen; that is the change itself, but it means "no hello at the start", not "no hello at all".
- verdict:

<!-- F038 F-replayed -->
### "Werbung Ende" is c't 3003's most replayed phrase
- fact: c't 3003 says "Werbung Ende" in 113 of its 162 long-form heatmap videos with transcript; in 62 of them (55 %) the replay peak is the marker with those words or the one right after (36 exactly on it). Corpus-wide, the "end of ad" phrases are 41 times more common in peak markers than in other markers.
- de: Bei c't 3003 ist in mehr als der Hälfte der Videos mit Werbung die meistgesehene Stelle genau da, wo „Werbung Ende“ gesagt wird.
- number: 62 of 113 (55 %), 36 exactly on the marker | n: 113 videos | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/02_ct3003_werbung_ende.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Auto captions; a garbled "Werbung Ende" is missed, so 113 is a lower bound. Same mechanism as the first candidate; tell only one of the two on stage. The 41x lift (37 of 916 peak markers vs 90 of 90 684 other markers, long-form videos with transcript) is the last query in the same .sql.
- verdict:

<!-- H042 H-durations -->
### SmarthomeAssistent's videos got eleven times longer
- fact: SmarthomeAssistent's first 50 long videos (Nov 2016 to Aug 2017) had a median of 2,0 minutes, its last 50 (since June 2026) 22,0 minutes, the largest growth among channels with at least 100 long videos and a ten-year history; the yearly median went 2,0 (2017), 11,7 (2019), 12,3 (2025), 20,0 (2026).
- de: SmarthomeAssistent hat 2016 mit Zwei-Minuten-Clips angefangen und macht heute Videos von 22 Minuten, also elfmal so lang.
- number: 2,0 → 22,0 min (ratio 10,96) | n: 1.286 long videos | window: 2016-11-10 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: SmartHomeFox has a slightly higher ratio (1,9 → 22,0, 11,7x) but its first 50 are 2022–2024 clips and n = 229; channel id UCaI0fhScgG93rrjX0J5hr9w.
- verdict:

<!-- I046 I-history -->
### The first "KI" in the corpus was a computer opponent in an iPhone game
- fact: The first spoken "KI" in any transcript is appgefahren's review of the app "Scotland Yard" on 2012-05-19 (iul9yPn2Tq8, 95.8 s: "einmal ein KI Gegner auf schwierig"); the first title with "KI" came ten years later, c't 3003 on 2022-02-25 ("KI-Roboterhund im Test", J9CLtxbccr4).
- de: Das erste Mal, dass in unseren Transkripten jemand KI sagt, war 2012 bei appgefahren, und gemeint war der Computergegner in einem iPhone-Spiel.
- number: 2012-05-19 spoken; 2022-02-25 first title | n: 13 321 transcripts | window: all
- source: transcript_segments, videos | sql: sql/09_ki_first_spoken.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: about half of the 2 026 videos from before 2016 have a transcript; an earlier untranscribed mention is possible.
- verdict:

<!-- J050 J-comments -->
### 97 % of all blue hearts are under simon42
- fact: 👍 is the top emoji on 20 of 47 channels and 😂 on 11. On simon42 the top emoji is 💙 (11,481, then 👋 8,311), which is 97 % of every 💙 in the per-channel top lists. Smartzeug (68 emojis per 100 comments, top 🙂) and simon42 (68) use about 11 times as many emojis as Daniel Klozbücher / IT-ION GmbH (5.9).
- de: Der Daumen hoch ist auf 20 von 47 Kanälen das häufigste Emoji. Unter simon42 ist es aber ein blaues Herz, und 97 % aller blauen Herzen in unseren Kommentaren stehen genau dort.
- number: 20/47; 11.481 of 11.825 💙; 68,1 vs 5,9 emojis per 100 comments | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topEmojis, totalComments) | sql: sql/05_emoji.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The emoji counts include the creator's replies, and 💙 👋 look like simon42's own sign-off. Corpus totals come only from each channel's top-15 list, so they are lower bounds.
- verdict:

<!-- K054 K-network -->
### Steuer dein Leben is the closest audience neighbour of nine channels
- fact: Measured by jaccard overlap of commenters, Steuer dein Leben (38,500 subscribers) is the nearest neighbour of 9 of the 47 channels, more than any other channel (next: T-Flow Smart Home with 4), although the three biggest channels each have about seven to eleven times its subscribers; only 6 of the 47 nearest-neighbour relations are mutual.
- de: Für neun der 47 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat.
- number: 9 of 47; next best 4; 6 mutual pairs | n: 47 channels, 1,019 edges | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, edges.jaccard) | sql: analysis/funfacts-2026-10-18/K-network/sql/01_steuer_dein_leben_hub.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Jaccard rewards channels of similar commenter count; by raw shared commenters the partner is almost always one of the big three instead (Spiel und Zeug 21 times, simon42 16, c't 3003 7, see sql/02). Steuer dein Leben and most of the nine were onboarded on 2026-05-25, so part of the overlap may be fetch timing.
- verdict:

<!-- M058 M-scale -->
### The corpus is longer than the time we have been watching
- fact: The long-form videos in the corpus add up to 3 737,7 hours, while the collector has been running for 3 506,0 hours, so there is 1,07 seconds of video for every second of observation (Shorts not even counted).
- de: Wer am 25. Mai angefangen hätte, alle Videos in unserer Datenbank am Stück zu schauen, wäre heute immer noch nicht fertig, und dabei sind die Shorts noch gar nicht mitgezählt.
- number: 3.737,7 h video vs 3.506,0 h observation, ratio 1,066 | n: 15 383 videos with duration (7 827 without, nearly all Shorts) | window: all videos; observation 2026-05-25 20:06 to 2026-10-18 22:08
- source: videos, channel_stats | sql: sql/01_corpus_longer_than_window.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: It is a lower bound, because Shorts have no `duration_s`; only 308,1 h (2,1 h per day) of it was published during the window, the rest is archive.
- verdict:

<!-- O062 O-what-works -->
### c't 4004 episodes collect a third or less of the views of regular c't 3003 videos
- fact: Inside c't 3003, the roughly 100-minute c't 4004 episodes reach a median 17.354 views at 72 h before 24.08. against 102.002 for the regular ~17-minute videos (5,9x), and 47.478 against 161.649 after (3,4x).
- de: Bei c't 3003 holt eine Folge des anderthalbstündigen c't 4004 in den ersten drei Tagen nur ein Drittel bis ein Sechstel der Aufrufe eines normalen Videos aus demselben Kanal.
- number: pre 17.354 vs 102.002 (9 vs 9 videos); post 47.478 vs 161.649 (6 vs 9) | n: 33 videos | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/04_ct4004_vs_ct3003.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Format is detected by "c't 4004" in the title; "Weltuntergang feat. Detlef D. Slop" (103 min, Thursday) has no tag and counts as regular, which makes the gap smaller, not larger. This is also why c't 3003 is the channel where duration (rho −0,70), colourfulness (+0,71), thumbnail text (−0,57) and sponsor presence (+0,53) "matter most": all of them are this one format split.
- verdict:

<!-- A066 A-growth -->
### simon42: 1,326 new subscribers per upload, pixeledi: 4
- fact: Since 19 June simon42 gained 61,000 subscribers with 46 uploads (1,326 per upload); pixeledi Tech Hub uploaded 654 videos and gained 2,700 (4 per upload).
- de: simon42 hat seit Juni mit 46 Uploads 61.000 Abonnenten dazugewonnen, pixeledi Tech Hub mit 654 Uploads nur 2.700.
- number: 1,326 vs 4 subscribers per upload | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Subscribers come from the whole channel, not from new uploads alone; display rounding (simon42 in steps of 1,000). pixeledi's uploads are 91 % Shorts.
- verdict:

<!-- B070 B-titles -->
### Home Assistant peaked in titles in 2024
- fact: The share of long-form titles naming Home Assistant rose from 0 (2019) to 26,1 % in 2024 and has fallen since, to 20,7 % in 2026.
- de: Home Assistant stand 2024 in mehr als jedem vierten Titel, seitdem geht der Anteil zurück, dieses Jahr sind es knapp 21 %.
- number: 26,1 % (2024) to 20,7 % (2026) | n: 1.963 and 1.991 long-form uploads | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png (right panel)
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: the 2019-2024 rise refreshes the known transcript finding (audit #20, "from the audit, refreshed"); only the 2024 peak and decline are new, and channel mix changes each year (new channels joined in 2025-26).
- verdict:

<!-- C074 C-thumbnails -->
### One Star Citizen thumbnail, 79 videos
- fact: Tipps, Tests & News used the identical thumbnail (phash 00fb1b1f1868e000) for 79 Star Citizen livestreams with 79 different titles, from 14 December 2019 to 10 July 2021: the most reused real image in the corpus.
- de: Tipps, Tests & News hat anderthalb Jahre lang 79 Star-Citizen-Streams mit ein und demselben Thumbnail hochgeladen.
- number: 79 videos, 79 titles | n: 1 channel | window: 2019-12-14 to 2021-07-10
- source: thumbnail_features, videos | sql: sql/13_superlatives.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: All 79 are livestreams (was_livestream), so this is a stream placeholder, not a designed thumbnail.
- verdict:

<!-- D078 D-language -->
### Goodbye in Italian
- fact: The most common last word of a long-form video is "Ciao" (1 892 videos, 22 %, in 36 channels), more than three times as common as "Tschüss" (522, 6 %); channels split into camps, e.g. Daniel Klozbücher / IT-ION GmbH has "Tschüss" in 354 of 369 closers, Techpool "Ciao" in 264 of 382.
- de: Die deutsche Smart-Home-Szene verabschiedet sich auf Italienisch: „Ciao“ ist das häufigste letzte Wort, dreimal so oft wie „Tschüss“.
- number: ciao 1 892 (21,9 %), tschüss 522 (6,1 %), "mal" (as in "bis zum nächsten Mal") 1 131 | n: about 8 640 long-form videos with >= 300 tokens | window: all
- source: analysis_video (closer), videos, channels | sql: sql/11_closers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: ASR may write "tschau" as "ciao"; "tschau" itself occurs 5 times in the whole corpus, so the spelling cannot be checked.
- verdict:

<!-- E082 E-sponsors -->
### The most generous code: 87 % off Internxt
- fact: The highest discount attached to a creator code is 87 % on Internxt cloud storage, spoken or listed by simon42, Daniel Klozbücher / IT-ION GmbH and c't 3003 (each with its own code).
- de: Der großzügigste Rabattcode im ganzen Datensatz bringt 87 % Rabatt, und zwar auf Cloud-Speicher von Internxt, bei drei verschiedenen Kanälen.
- number: 87 % | n: 12 current descriptions on 3 channels, 4 videos spoken in transcripts | window: 2025-12-07 to 2026-09-13 (LLM subset dates)
- source: transcript_segments, video_descriptions, analysis_llm_video | sql: sql/05_internxt_87.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Higher numbers exist but are not codes: "über 90 % Rabatt" on a Refoss trial device (Alles Automatisch) and "90 % günstiger" as a price comparison (CTech&Media). The 87 % is on a first plan or lifetime tariff, not on everything.
- verdict:

<!-- F086 F-replayed -->
### Peak position depends on the channel: 12 % in vs. 60 % in
- fact: The median replay peak of long-form videos sits at 39,5 % of runtime overall, but at 12,5 % for WeLoveTech and 16,5 % for c't 3003, and at 59,5 % for Daniel Klozbücher / IT-ION GmbH and 60,5 % for Alex Kly.
- de: Bei WeLoveTech liegt die meistgesehene Stelle im Mittel nach einem Achtel des Videos, bei Daniel Klozbücher erst nach drei Fünfteln.
- number: overall 0,395; WeLoveTech 0,125 (n 131); c't 3003 0,165 (n 207); Daniel Klozbücher 0,595 (n 72); Alex Kly 0,605 (n 13) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/07_peak_position_by_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Alex Kly has only 13 videos; Daniel Klozbücher (72) is the safer extreme. c't 3003's early peak is not only the sponsor end (15,5 % without a SponsorBlock sponsor, 16,5 % with one).
- verdict:

<!-- G090 G-rhythm -->
### 215 weeks without a gap, and the longest streak still running
- fact: Steuer dein Leben published something in 215 consecutive weeks (27 June 2022 to the week of 3 August 2026), the longest run in the corpus; it broke with a two-week summer gap, after which the channel posted "Nach 6 Jahren ist Schluss" (Y6Y_IEESrWg) and switched to daily motivation Shorts. The longest run still alive is SmarthomeAssistent's: 196 weeks in a row since January 2023.
- de: SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück.
- number: 215 weeks (Steuer dein Leben, ended); 196 weeks (SmarthomeAssistent, alive) | n: 47 channels | window: all, weeks Monday to Sunday Berlin
- source: videos | sql: sql/08_weekly_streaks.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Shorts count as uploads. Without Shorts the streaks are shorter; not computed.
- verdict:

<!-- G094 G-rhythm -->
### Christmas Eve is a SmartHome yourself tradition
- fact: SmartHome yourself published on 24 December in six different years (2017 to 2021 and 2025), more than any other channel; Steuer dein Leben and appgefahren follow with five years each. The whole corpus holds 57 Christmas Eve uploads in 18 years.
- de: SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, meistens zur Mittagszeit.
- number: 6 years, 8 videos | n: 57 Christmas Eve uploads | window: all
- source: videos | sql: sql/14_christmas_eve.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Small numbers; the videos are ordinary tutorials (ESPHome, Arduino), only one is a Christmas video.
- verdict:

<!-- H098 H-durations -->
### SmartHütte: 38 livestreams, more hours than any channel in 2026
- fact: SmartHütte has published only livestreams (38 since 2026-02-24, median 141,5 minutes) and with them 91,4 hours of video in 2026, more than any other channel (next: c't 3003 with 57,9 hours from 155 videos).
- de: SmartHütte hat dieses Jahr nur 38 Livestreams veröffentlicht und kommt damit auf mehr Stunden Video als jeder andere Kanal in der Nische.
- number: 91,4 h from 38 videos vs 57,9 h from 155 | n: 47 channels | window: 2026-01-01 to 2026-10-18
- source: videos, channels | sql: sql/09_smarthuette_live_only.sql | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Relies on `was_livestream` and `duration_s` of stream archives; Shorts hours are not counted for any channel (pixeledi Tech Hub has 1.579 videos in 2026, mostly Shorts). Channel id UCkiS_mf8Y6YkkVThPIn8uDQ.
- verdict:

<!-- I102 I-history -->
### c't 3003 had ChatGPT in a title nine days after launch
- fact: The first title naming ChatGPT is c't 3003's "Warum ChatGPT die Welt verändern wird" (YkhdP9ZYi3s, 2022-12-09, nine days after the 2022-11-30 launch); the second is simon42 on 2022-12-26: "ChatGPT für Home Assistant nutzen - Ist mein Kanal bald überflüssig?" (LWVAiUGfeCs).
- de: Neun Tage nach dem Start von ChatGPT hatte c't 3003 das erste Video dazu, und zweieinhalb Wochen später fragte simon42, ob sein Kanal jetzt überflüssig wird.
- number: 9 days; 26 days | n: 61 ChatGPT titles | window: 2022-11-30 to 2026-10-18
- source: videos | sql: sql/13_chatgpt_first.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: launch date is external knowledge, not in the data.
- verdict:

<!-- I106 I-history -->
### Home Assistant entered the titles as number four of four
- fact: The first title naming Home Assistant is verdrahtet's "ioBroker, FHEM, Homematic, Home Assistant - Kurzer Überblick der Systeme" (eE4psnUSQy4, 2019-12-16), last in a list of four; the first spoken mention is SmartHome yourself on 2020-08-31 (lorZ5mZzTCk), and three weeks later the same channel posted "Ich schaue mir das erste mal Home Assistant an".
- de: Home Assistant taucht im Dezember 2019 zum ersten Mal in einem Titel auf, bei verdrahtet, und zwar an letzter Stelle hinter ioBroker, FHEM und Homematic.
- number: 2019-12-16; 2020-08-31 | n: 3 279 HA titles | window: all
- source: videos, transcript_segments, transcripts | sql: sql/16_home_assistant_first.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: verdrahtet's video has no transcript, so it may have been said earlier in an untranscribed video.
- verdict:

<!-- J110 J-comments -->
### The best tenth of comments gets two thirds of the likes
- fact: On the median video with at least 50 analysed comments, the 10 % most-liked comments hold 68 % of all comment likes. The figure is 87 % on Spiel und Zeug and 26 % on Steuer dein Leben.
- de: Unter einem typischen Video bekommen die besten zehn Prozent der Kommentare zwei Drittel aller Kommentar-Likes, bei Spiel und Zeug sogar 87 %.
- number: 68,1 % (P10 31,8, P90 91,7); 87,0 vs 26,3 | n: 469 videos, 29 channels | window: per-video analyses, 447 of 469 generated May to June 2026
- source: analysis_comments_video (paretoTopDecilePctOfLikes, commentCount) | sql: sql/10_like_concentration.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: The per-video table is an older subset (2,007 videos, mostly analysed in May). Likes per comment are a snapshot at that time.
- verdict:

<!-- K114 K-network -->
### The tightest word pair is one robot vacuum
- fact: Apart from "Assistant" + "Home Assistant", the strongest edge on the keyword map is "OZMO" + "950" (jaccard 0.47), the Ecovacs Deebot OZMO 950, ahead of "Herzlichen Glückwunsch" (0.30) and "Raspberry Pi" (0.27); 18 of the 25 canonical titles naming OZMO are SmarthomeAssistent's.
- de: Das engste Wortpaar auf der ganzen Karte ist kein Fachbegriff, sondern ein Saugroboter: „OZMO“ und „950“ stehen fast immer zusammen.
- number: jaccard 0.47 (ew 47); next non-trivial 0.30 | n: 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, ew), video_titles | sql: analysis/funfacts-2026-10-18/K-network/sql/06_keyword_strongest_edges.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Documents include comments, so the pair is driven by comment threads under a few SmarthomeAssistent videos as much as by titles.
- verdict:

<!-- L118 L-music-posts -->
### The shoe-size poll
- fact: The third most-voted poll in the corpus is not about tech: Spiel und Zeug asked "Hallo, wie ist denn deine Schuhgröße? (Ich versuche mich an Smalltalk)" and got 5 339 votes, behind only its own two Switch 2 polls (14 344 and 6 916).
- de: Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und 5.339 Leute haben bei Spiel und Zeug brav abgestimmt.
- number: 5 339 votes (rank 3 of 136); top poll 14 344 votes = 3,4 % of the channel's 417 000 subscribers | n: 136 polls | window: posts captured up to 2026-10-18, posted "vor 1 Jahr"
- source: channel_posts, channel_stats | sql: sql/01_poll_votes_beat_likes.sql, sql/12_superlatives.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Only 12 posts per channel are visible to the fetcher, so a bigger old poll on another channel could be outside what we captured.
- verdict:

<!-- M122 M-scale -->
### For 1 123 videos we looked more often than people watched
- fact: For 1 123 videos (4,8 % of the corpus) the collector's number of polls is higher than the highest view count YouTube ever reported; Smart Dome's "XP-Pen Pilot Pro Review" was polled 1 222 times and has 98 views.
- de: Bei 1.123 Videos haben wir öfter nachgeschaut, als Menschen sie angesehen haben, zum Beispiel 1.222 Abfragen gegen 98 Aufrufe bei einem Test von Smart Dome.
- number: 1 123 of 23 210 (4,8 %); example y2ETEYAS62M 1 222 polls vs 98 views; extreme OJDhrVzzYMs (SmartHütte livestream) 820 polls vs 4 views | n: 23 210 | window: 2026-05-25 to 2026-10-18
- source: video_stats, videos, channels | sql: sql/04_more_polls_than_views.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Our polls do not count as views. Concentrated in a few channels (pixeledi Tech Hub 407, Tipps, Tests & News 205, Techpool 102), and many are past livestreams, which collect few replay views.
- verdict:

<!-- M126 M-scale -->
### 86 % of the corpus is older than the project
- fact: 19 914 of 23 210 videos (85,8 %) were published before collection began; the oldest is "PointUI Home 1.01b" by Tipps, Tests & News from 2 January 2008, 18,8 years before the export.
- de: Fast neun von zehn Videos in der Datenkrake sind älter als das Projekt selbst, das älteste stammt vom 2. Januar 2008.
- number: 19 914 archive vs 3 296 in window (85,8 %); oldest gpm9kniUshI, 2008-01-02 20:32:05, 18,8 years | n: 23 210 | window: all
- source: videos, channel_stats, channels | sql: sql/12_archive_depth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The archive was loaded during onboarding (trap 13), so its stats start in May/June 2026, and most of it sits in the unpolled cold tier.
- verdict:

<!-- A130 A-growth -->
### One in nine old Shorts still grows more than 1 % a week
- fact: Of 4,231 Shorts that were at least 90 days old in mid-September, 489 (11.6 %) still grew by more than 1 % per week until mid-October; c't 3003's "Das Problem mit Passkeys" from April 2025 grew 10.6 % per week.
- de: Jedes neunte Short, das älter als drei Monate ist, legt pro Woche noch mehr als 1 % Aufrufe zu, ein c't-3003-Short von April 2025 sogar über 10 % pro Woche.
- number: 489 / 4,231 = 11.6 %; median 0.14 %/week; top >= 10,000 views: 4zWrb53-h9w 10.6 %/week (50,284 -> 77,094) | n: 4,231 Shorts | window: 2026-09-15 to 2026-10-15
- source: video_stats, videos | sql: sql/10_still_growing_after_90_days.sql, sql/10b_still_growing_top.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Shorts only; no long-form video of that age is polled at both ends (cold tier dead, cool behind). Window is after 24 Aug, so these rates are under the new counting. Jan Pörtner's bj-HFQQxUYk (18.5 %/week) is faster but only 3 months old.
- verdict:

<!-- C134 C-thumbnails -->
### Real thumbnail swaps outside A/B tests are rare, and Smart Dome did seven in one week
- fact: 312 videos ran a thumbnail A/B test, but only 13 long-form videos got a clearly new thumbnail at the same size without one (Hamming ≥ 18), and 8 of those are Smart Dome, 7 of them older videos from April and May 2026 whose thumbnails changed between 9 and 13 June 2026.
- de: Außerhalb von A/B-Tests tauscht kaum jemand ein Thumbnail aus. Die Ausnahme ist Smart Dome, das im Juni 2026 bei sieben älteren Videos innerhalb von fünf Tagen neue Bilder hochgeladen hat.
- number: 13 videos, 8 Smart Dome (7 between 2026-06-09 and 06-13) | n: 15 same-size transitions without a test | window: 2026-05-25 to 2026-10-18
- source: thumbnails, video_variants, videos, channels | sql: sql/12_silent_redesigns.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Transitions that change size are left out on purpose (resolution re-serving), so 13 is a floor. The 7 June swaps fall in the onboarding ramp-up, so the new thumbnail may have been uploaded a few days before we saw it.
- verdict:

<!-- D138 D-language -->
### Saying your own name
- fact: Alles Automatisch says its channel name in 186 of 187 long-form videos ("Hi, ich bin Daniel und das ist Alles Automatisch"), Stecker Checker in 136 of 143, WeLoveTech in 4 of 527.
- de: Alles Automatisch nennt in 186 von 187 Videos den eigenen Kanalnamen, WeLoveTech nur in vier von 527.
- number: 186 / 187 (99,5 %); 136 / 143 (95,1 %); 4 / 527 (0,8 %) | n: 11 hand-checked channels | window: all
- source: transcript_segments, videos, channels | sql: sql/14_says_own_name.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: depends on how the ASR spells the name; checked for these 11 only, the others are in dead_ends.md.
- verdict:

<!-- E142 E-sponsors -->
### Three in four sponsor brands appear on only one channel
- fact: Of 562 sponsor brands named in descriptions (LLM subset), 416 (74 %) appear on a single channel; Ugreen and SwitchBot reach the most channels, 16 each, ahead of Anker, Aqara and Reolink with 13.
- de: Drei von vier Sponsoren tauchen nur bei einem einzigen Kanal auf, Ugreen und SwitchBot dagegen bei 16 Kanälen.
- number: 416 / 562 = 74 %; Ugreen 16 (55 videos), SwitchBot 16 (51 videos) | n: 2 045 videos, 41 channels | window: all (LLM subset)
- source: analysis_llm_video (description.sponsors) | sql: sql/12_brand_spread.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Brand names are normalised to their first word; LLM "sponsors" include affiliate and product-loan mentions. Amazon (21 channels) is left out as an affiliate store.
- verdict:

<!-- F146 F-replayed -->
### Livestream replays peak later than uploads
- fact: Ended livestreams peak at a median 55,5 % of runtime, uploads at 39,5 %. It holds within all three channels with 10+ of each: WeLoveTech 69,5 % vs 12,5 %, haus:automation 55,5 % vs 46,5 %, Daniel Klozbücher 67,5 % vs 59,5 %.
- de: Bei aufgezeichneten Livestreams liegt die meistgesehene Stelle erst nach mehr als der Hälfte, bei normalen Uploads schon nach rund 40 %.
- number: 0,555 (n 181) vs 0,395 (n 1 652) | n: 1 833 | window: all
- source: heatmap_markers, videos, channels | sql: sql/13_livestream_peak_later.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Only three channels have enough livestreams to compare within channel.
- verdict:

<!-- H150 H-durations -->
### Nobody cuts to the full minute
- fact: Of 12.554 long videos between 2:00 and 60:00, 209 end on a full minute, exactly as many as chance predicts (209,2); exactly 8:00 has 9 videos against an average of 15,6 for its neighbouring seconds.
- de: Videos, die auf die Sekunde genau eine volle Minute lang sind, gibt es nicht öfter als per Zufall, nur die Acht-Minuten-Grenze wird gezielt um ein, zwei Sekunden überschritten.
- number: 209 vs 209,2 expected (ratio 1,00) | n: 12.554 | window: all
- source: videos | sql: sql/10_round_minutes.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 1 visual 0 = 6
- caveat: A null result; it is mainly useful as the foil for the 8:01/8:02 fact.
- verdict:

<!-- J154 J-comments -->
### WeLoveTech's commenters come back, appgefahren's drop by once
- fact: Leaving the creator's replies out, appgefahren has 74 distinct commenters per 100 viewer comments (1.35 comments per person), while WeLoveTech has 32 (3.1 comments per person).
- de: Bei appgefahren schreiben die meisten Leute genau einen Kommentar und sind wieder weg, bei WeLoveTech schreibt jeder Kommentierende im Schnitt drei.
- number: 74,1 vs 31,9 commenters per 100 comments | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (uniqueCommenters, totalComments, creatorReplies) | sql: sql/08_commenters_per_comment.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Back-and-forth threads with an active creator raise repeat comments. appgefahren has 2,032 videos, so its catalogue is spread thin.
- verdict:

<!-- K158 K-network -->
### The map's smallest topic is "positiv überrascht"
- fact: The three smallest communities on the keyword map have two words each: "Positiv / überrascht", "technisch / Optisch" and "schwer / fällt"; all three are review phrases from comments and speech, not products.
- de: Das kleinste Themengebiet auf unserer Wörter-Karte besteht aus genau zwei Wörtern: „positiv überrascht“.
- number: 2 words each (3 communities) | n: 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cl, terms) | sql: analysis/funfacts-2026-10-18/K-network/sql/07_keyword_smallest_communities.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Three-way tie at 2 words; picking "positiv überrascht" is a choice. The map is one connected component, so these are communities, not islands.
- verdict:

<!-- K162 K-network -->
### appgefahren has a commenter for every third subscriber
- fact: appgefahren has 6,188 distinct commenters in our data against 17,000 subscribers (0.36 per subscriber), the highest ratio of all channels; Tipps, Tests & News and Smart Dome are lowest at 0.012.
- de: Bei appgefahren kommt auf jeden dritten Abonnenten ein Mensch, der schon mal kommentiert hat, bei Tipps, Tests & News nur auf jeden achtzigsten.
- number: 0.364; 0.0124 | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes.commenters, nodes.subscribers) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: appgefahren has 2,032 videos going back to 2010, so commenters accumulate over 16 years while subscribers are today's count (display-rounded); coverage differs by channel.
- verdict:

<!-- M166 M-scale -->
### Smartzeug uploaded "Podcast Folge 21" twice, and both disappeared overnight
- fact: 18 of 8 269 hot and warm videos stopped answering the collector before the last 24 h; among them Smartzeug's "Podcast Folge 21", uploaded twice ten minutes apart (_Qh0rw4C0Nk, wt7e0ZS3-H4) and gone the next morning after 139 and 134 polls, and a T-Flow Smart Home video polled once, five minutes after publishing.
- de: Smartzeug hat die Podcast-Folge 21 zweimal hochgeladen, und am nächsten Morgen waren beide wieder verschwunden.
- number: 18 silent hot/warm videos; double upload 2026-06-12 18:03 and 18:13 UTC, last polls 2026-06-13 08:20 and 07:45 | n: 8 269 hot/warm videos | window: 2026-06-12 to 2026-10-18
- source: videos, video_stats, video_titles, channels | sql: sql/10_vanished_videos.sql | figure: none
- score: surprise 2 concreteness 2 robustness 0 tellability 2 visual 0 = 6
- caveat: "Stopped answering" is inferred from `last_polled_at`; deleted, private and unlisted look the same to us, and a collector bug could look like it too. Not checked against YouTube.
- verdict:

<!-- O170 O-what-works -->
### Earlier uploads do a little better within their channel
- fact: In 11 of 14 channels, a later upload hour (Berlin time) goes with fewer views at 72 h (median rho −0,13); uploads before noon sit at the 56th within-channel percentile on average, uploads from 16:00 at the 50th.
- de: Im eigenen Kanal laufen Videos, die vormittags online gehen, etwas besser als die vom späten Nachmittag, in 11 von 14 Kanälen.
- number: 11 for / 3 against; pooled within rho −0,125 (p 0,007); FE OLS −0,9 percentile points per hour (p 0,02, weekday controlled); mean percentile 0,561 (before 12, n 160) vs 0,504 (from 16, n 250) | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/03_upload_hour.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Misses the brief's rule by one channel (3 against, limit is below 2,33). Most channels upload in one or two fixed slots, so the spread inside a channel is small; both sides lean the same way (pre 7 vs 2, post 5 vs 1), min-15 sample 16 vs 4.
- verdict:

<!-- O174 O-what-works -->
### Half the long-form uploads sit in the Streams tab
- fact: 495 of 974 long-form videos published since 25.05.2026 (51 %) carry `was_livestream`, 473 of them are under one hour with a median of 14 minutes, and 15 channels have every single long-form upload there (e.g. Marc testet..., Techpool, SmartHomeFox, appgefahren), so the flag mostly marks premieres, not livestreams.
- de: Gut die Hälfte aller langen Videos seit Ende Mai steht bei YouTube im Live-Bereich, obwohl es ganz normale Videos von rund einer Viertelstunde sind, meist Premieren.
- number: 495 / 974 (50,8 %); 473 under 1 h; 15 channels at 100 %, WeLoveTech 102 of 105 | n: 974 videos | window: 2026-05-25 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/09_streams_tab_premieres.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 0 = 6
- caveat: "Premiere" is inferred from length and timing; it could also be a collector quirk in the Streams-tab discovery (`apps/worker/src/jobs/discover-channel.ts` only ever promotes to livestream). Either way, filtering `not was_livestream` drops whole channels.
- verdict:
