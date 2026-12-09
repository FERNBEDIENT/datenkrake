# Facts for the chart pass (kiosk edition)

Every verified fact (SURVIVES or WEAKENED, score 6 or more, not dropped by the curator), grouped by theme. `hidden:` lists the kiosk-hidden channels the fact names; `only_hidden` means the fact is about hidden channels alone and cannot be charted for the kiosk. Corrected lines from the verifiers are already applied. Full blocks: `<theme>/CANDIDATES.md`, verifier notes: `verify/v*/VERDICTS.md`.

## A-growth

### A001 | 725,000 views, five new likes | score 10 | SURVIVES
- hidden: none
- fact: Alex Kly's video kiu5DGCIEBw went from 2,254 views and 92 likes on 24 Aug 2026 to 724,629 views and 97 likes at its last poll on 24 Sep: 320 times the views, 5 more likes.
- de: Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.
- number: 2,254 -> 724,629 views; 92 -> 97 likes | n: 1 video | window: 2026-08-24 to 2026-09-24
- source: video_stats, videos | sql: sql/17_alex_kly_views_vs_likes.sql, sql/12_surge_without_likes.sql | figure: figures/mit-hinweisen/aufrufe-ohne-likes.png, figures/ohne-hinweise/aufrufe-ohne-likes.png (data figures/aufrufe-ohne-likes.csv)
- verifier: v1: recount exact (2.254 to 724.629, likes 92 to 97); surge starts 28 Aug; n=1 is the point

### A002 | Tipps, Tests & News overtook Spiel und Zeug as the biggest channel | score 10 | SURVIVES
- hidden: Tipps, Tests & News
- fact: On 19 June Tipps, Tests & News was 108,000 subscribers behind Spiel und Zeug, the biggest channel in the corpus; on 1 October (first poll ahead 07:29 UTC) it took the lead and now stands at 437,000 vs 417,000. It alone took 38.4 % of all subscribers gained by the 47 channels since 19 June (143,000 of 372,548).
- de: Im Juni lag Tipps, Tests & News noch 108.000 Abonnenten hinter Spiel und Zeug, seit dem 1. Oktober ist es der größte Kanal, den wir beobachten, und allein 38 % aller neuen Abonnenten der 47 Kanäle gingen dorthin.
- number: gap -108,000 -> +20,000; overtake 2026-10-01; 143,000 = 38.4 % of 372,548 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats, channels | sql: sql/08_tipps_tests_overtakes_spiel_und_zeug.sql, sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: figures/mit-hinweisen/abonnenten-ueberholt.png, figures/ohne-hinweise/abonnenten-ueberholt.png (data figures/abonnenten-ueberholt.csv)
- verifier: v2: 38 % holds for every start-day choice

### A018 | A video's strongest hour is around the eighth, not the first | score 8 | SURVIVES
- hidden: none
- fact: For long-form videos with gap-free polling from publication (premieres included), the hour with the most new views is in the median the 8th hour after upload (9th after 24 Aug); after 24 Aug only 1 of 74 videos had its best hour in the first hour (before: 21 % of 135).
- de: Die stärkste Stunde eines neuen Videos ist meistens nicht die erste nach dem Upload, sondern ungefähr die achte.
- number: median best hour 8 (pre, n=68) and 9 (post, n=46); first hour best in 16 % pre, 0 % post | n: 114 long-form | window: published 2026-06-08 to 2026-10-16
- source: video_stats, videos | sql: sql/15_best_hour_is_not_the_first.py | figure: none
- verifier: v2: holds with premieres kept (n 209); 'none of 46' becomes 1 of 74

### A020 | simon42 climbed from fifth to third | score 8 | SURVIVES
- hidden: WeLoveTech, c't 3003
- fact: simon42 grew from 208,000 to 269,000 subscribers since 19 June, overtaking WeLoveTech on 4 September and c't 3003 on 4 October, and is now the third-biggest channel in the corpus.
- de: simon42 ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei WeLoveTech und c't 3003 überholt.
- number: 208,000 -> 269,000 (+32.5 % since 06-08: 203,000); overtakes 2026-09-04 and 2026-10-04 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: none
- verifier: v4: daily maxima confirm 208.000 → 269.000 and the two overtakes

### A019 | Shorts fade faster than long videos on every channel | score 7 | WEAKENED
- hidden: appgefahren, c't 3003
- fact: In all 9 channels with at least 8 Shorts and 8 long videos to compare, Shorts reach half of their 30-day views sooner; the median channel's long videos take 2.6 times as long (appgefahren: Shorts 8 h, long videos 69 h; c't 3003 nearly equal, 26 h vs 28 h).
- de: Bei fast jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.
- number: 9 of 9 channels; median ratio 2.6 (pre-24-Aug 8/8 at ratio 3.6, post 4/5 at ratio 3.6) | n: 9 channels, 1,255 videos | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/03_shorts_vs_long_within_channel.py (uses sql/01_half_life_by_channel.py) | figure: none
- verifier: v3: after 24 Aug c't 3003 and Spiel und Zeug go the other way; say "fast jeder Kanal"

### A064 | Half-life: 17 hours at Marc testet..., five days at WeLoveTech | score 7 | SURVIVES
- hidden: WeLoveTech
- fact: The median long-form video of Marc testet... gets half of its 30-day views within 17 hours; at WeLoveTech it takes 124 hours (more than five days), the slowest of 23 channels.
- de: Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei WeLoveTech dauert das mehr als fünf Tage.
- number: 16.8 h (n=18) vs 124.4 h (n=48); WeLoveTech is slowest both before (170 h, n=14) and after 24 Aug (106 h, n=20) | n: 468 long-form videos, 23 channels with >= 8 | window: published 2026-06-08 to 2026-09-18, 30 days each
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- verifier: v4: 16,8 h (n 18) vs 124,5 h (n 46) reproduced with my own interpolation

### A065 | Spiel und Zeug reaches 1,000 views in 19 minutes | score 7 | SURVIVES
- hidden: pixeledi Tech Hub
- fact: A long-form Spiel und Zeug video needs a median 19 minutes for its first 1,000 views; pixeledi Tech Hub needs about 25 hours. The fastest single video is Spiel und Zeug's "Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da!" at 12.7 minutes.
- de: Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei pixeledi Tech Hub dauert das gut einen Tag.
- number: 19.1 min (n=13; 19.1 pre / 19.6 post) vs 1,498 min (n=12); fastest 12.7 min (4JKOQbgOlig) | n: 426 long-form with clean crossing | window: published 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/04_time_to_1000.py | figure: none
- verifier: v1: 19,4 min (n 14) vs 25 h (n 15); fastest 4JKOQbgOlig 12,7 min

### A066 | simon42: 1,326 new subscribers per upload, pixeledi: 4 | score 7 | SURVIVES
- hidden: pixeledi Tech Hub
- fact: Since 19 June simon42 gained 61,000 subscribers with 46 uploads (1,326 per upload); pixeledi Tech Hub uploaded 654 videos and gained 2,700 (4 per upload).
- de: simon42 hat seit Juni mit 46 Uploads 61.000 Abonnenten dazugewonnen, pixeledi Tech Hub mit 654 Uploads nur 2.700.
- number: 1,326 vs 4 subscribers per upload | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql | figure: none
- verifier: v2: exact

### A067 | SmartHomeFox crossed 100,000 subscribers | score 7 | SURVIVES
- hidden: none
- fact: SmartHomeFox grew from 85,600 to 139,000 subscribers (+62 %), crossing 100,000 on 11 July 2026; the biggest relative gain of any channel above 10,000.
- de: SmartHomeFox hatte im Juni 85.600 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000.
- number: 85,600 -> 139,000, +62.4 %; 100,000 crossed 2026-07-11 11:54 UTC | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/06_subscriber_milestones.sql, sql/05_subscriber_growth.sql | figure: none
- verifier: v3: start is 85.800 on daily max (85.600 daily min); 100.000 first read 11 Jul 11:54 UTC

### A068 | Late surges with almost no likes | score 7 | SURVIVES
- hidden: none
- fact: Nine long-form videos had a late 7-day surge (at least 10,000 views, at least two weeks after upload) with under 0.5 likes per 1,000 new views: together 846,604 views and 53 likes. Six of the nine are about home batteries or power tariffs (Anker SOLIX twice, Zendure SolarFlow 2400 Pro twice in the same week on Marc testet... and Smart-Live, Sigenergy, a dynamic tariff).
- de: Neun Videos haben Wochen nach dem Upload plötzlich zusammen 846.604 Aufrufe bekommen, aber nur 53 Likes, und sechs davon handeln von Stromspeichern oder Stromtarifen.
- number: 9 videos, 846,604 views, 53 likes; the other 7 long-form late surges got 2,429 likes on 222,916 views | n: 16 long-form late surges | window: 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/13_silent_surges_list.sql, sql/12_surge_without_likes.sql | figure: none
- verifier: v4: same nine videos and 846.604 views; I count 55 likes (53 in the block)

### A131 | Steuer dein Leben lost subscribers despite 75 uploads | score 6 | SURVIVES
- hidden: none
- fact: Steuer dein Leben went from 39,000 to 38,500 subscribers since 19 June while publishing 75 videos; it is the only channel with at least 10 uploads in the window that shrank.
- de: Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren.
- number: 39,000 -> 38,500 (-500, -1.3 %); 75 uploads (62 Shorts) | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql, sql/05_subscriber_growth.sql | figure: none
- verifier: v3: exact; the only other shrinking channels uploaded nothing

## B-titles

### B005 | The most common title length is the maximum: 100 characters | score 9 | SURVIVES
- hidden: none
- fact: ... 32 of 47 channels have a long-form title at exactly 100 characters (34 counting Shorts).
- de: Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also exakt das Maximum, das YouTube überhaupt zulässt.
- number: 340 at 100, 298 at 99, 289 at 67 | n: 14.962 long-form titles without "@" | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/06_hundred_char_wall.sql | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/hundred-wall.png
- verifier: v1: 340/298/289 exact; long-form only 32 channels hit 100 (34 incl. Shorts); two channels carry the spike

### B006 | KI replaced Alexa in titles | score 8 | WEAKENED
- hidden: none
- fact: Alexa appeared in 10,1 % of long-form titles in 2017; in 2026 it is in 7 titles (0,4 %, 7 channels), while KI/AI is in 158 (7,9 %, 31 channels); the lines crossed in 2023.
- de: 2017 stand vor allem bei SmarthomeAssistent ständig Alexa im Titel, dieses Jahr nur noch in acht Titeln, und KI steht inzwischen in 160 Titeln von 31 Kanälen.
- number: Alexa 2017 10,1 % (38 titles), 2026 7 titles; KI 2026 158 titles | n: 1.991 long-form uploads in 2026, 378 in 2017 | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png
- verifier: v2: 2017 Alexa share is mostly SmarthomeAssistent; KI side heavy on WeLoveTech product labels

### B021 | Questions, numbers, exclamation marks: no recipe wins title tests | score 8 | SURVIVES
- hidden: none
- fact: In 279 decided title A/B tests (33 channels), the audience picked the version with a question mark 76 times and the version without 74 times; for numbers it is 45 to 49, for exclamation marks 61 to 53, and the shorter title won 45,7 % of 529 pairs.
- de: In 150 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 76-mal die Frage gewählt und 74-mal die ohne, das ist reiner Zufall.
- number: question 76:74, digit 45:49, exclamation 61:53, shorter wins 45,7 % | n: 279 tests, 529 winner-loser pairs | window: published 2026-05 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/01_ab_winner_traits.py | figure: none
- verifier: v1: question-mark null replicates (80:75 with my own test definition); don't quote 'shorter wins'

### B022 | Nearly a third of new long-form videos run a title test | score 8 | SURVIVES
- hidden: c't 3003
- fact: Of 819 long-form videos published 1 June to 2 October 2026, at least 247 (30,2 %) ran a title A/B test; CTech&Media tested 15 of 16, simon42 18 of 20, c't 3003 27 of 32, while 12 of 44 channels never tested.
- de: Fast jedes dritte neue lange Video läuft mit mehreren Titeln gleichzeitig, bei CTech&Media waren es seit Juni 15 von 16.
- number: 247 / 819 = 30,2 % | n: 819 videos, 44 channels | window: published 2026-06-01 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/09_ab_test_rate_by_channel.py | figure: none
- verifier: v2: 234-255 of 819 depending on definition, 29-31 %

### B023 | Titles of long videos almost doubled in length, then stopped | score 8 | SURVIVES
- hidden: none
- fact: The average long-form title grew from 37 characters (2010) to 69 (2026), +26 characters within the same channel; it has been flat at 66 to 70 since 2021.
- de: Ein Videotitel war 2010 im Schnitt 37 Zeichen lang, heute sind es 69, aber seit 2021 wachsen die Titel nicht mehr.
- number: 37,3 to 69,2 chars; within-channel +26,5 | n: 14.932 long-form videos | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/07_title_length_by_year.py | figure: none
- verifier: v3: exact recount; plateau since 2021 holds within channel (+0,6)

### B024 | Only two titles were ever used twice by accident | score 8 | SURVIVES
- hidden: c't 3003
- fact: 23.210 videos carry 23.072 different titles; only 7 titles appear on two or more channels, and 5 of those are joint uploads of the same collab video on the same day; the two accidental twins are "Wie geht es weiter?" (Spiel und Zeug 2020, Stecker Checker 2024) and "Homeserver von außen erreichbar machen!" (c't 3003 2025, Niels Maseberg 2026).
- de: Unter 23.210 Videos haben nur zweimal zwei Kanäle zufällig denselben Titel gewählt, alle anderen kanalübergreifenden Doppelungen sind abgesprochene Gemeinschaftsvideos.
- number: 7 shared titles, 2 accidental | n: 23.210 videos, 47 channels | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- verifier: v4: 7 shared titles, 2 accidental confirmed; de said 'zwei Kanäle', it is two pairs

### B025 | 246 Star Citizen videos in a smart-home corpus | score 8 | SURVIVES
- hidden: Tipps, Tests & News | only_hidden
- fact: The second most common two-word title opening, after "Home Assistant" (728), is "Star Citizen" (246), all from Tipps, Tests & News between December 2018 and August 2021.
- de: Nach Home Assistant beginnen die meisten Titel mit Star Citizen, 246 Videos, alle vom Kanal Tipps, Tests & News.
- number: 246 | n: 23.210 | window: 2018-12-23 to 2021-08-22
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: none
- verifier: v1: 246, all Tipps, Tests & News; second opening under two tokenizers

### B069 | Exclamation marks went from rare to every third title | score 7 | SURVIVES
- hidden: none
- fact: 0,7 % of long-form titles in 2010 had an exclamation mark, 32,4 % in 2025 (27,3 % in 2026); within the same channels the rise is +26,6 points; question marks went from 1,4 % to 26,0 %.
- de: 2010 hatte kaum ein Titel ein Ausrufezeichen, 2025 jeder dritte, und das liegt nicht an neuen Kanälen, sondern die alten schreiben selbst so.
- number: 0,7 % to 32,4 %; within-channel +26,6 pp | n: 14.932 long-form videos, 11 channels in the FE comparison | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/08_title_features_by_year.py | figure: none
- verifier: v1: by-year shares exact; 8 of 9 old channels rose, +23 points

### B072 | The YouTube cliché "Ich habe X getestet" barely exists here | score 7 | SURVIVES
- hidden: none
- fact: "im Test" is in 1.112 titles across 35 channels, but the pattern "Ich habe ... getestet" appears in just 6 of 23.210 titles, and "Ich" at all in 2,7 %.
- de: Der typische YouTube-Titel "Ich habe X getestet" kommt in über 23.000 Videos nur sechsmal vor, hier heißt es fast immer nüchtern "im Test".
- number: 6 vs 1.112 | n: 23.210 | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/04_templates.py | figure: none
- verifier: v4: 6 vs 1.112 exact

## C-thumbnails

### C007 | WeLoveTech redesigned its thumbnails overnight in February 2025 | score 9 | SURVIVES
- hidden: WeLoveTech | only_hidden
- fact: In the 12 months before February 2025, 86.5 % of WeLoveTech's long-form thumbnails showed a face, with 34 words of text on average; in the 12 months from February 2025 it is 6.0 % with 9.5 words (at 1280 px only, all-time: 82 % → 5 %).
- de: Bis Januar 2025 war auf 87 % der WeLoveTech-Thumbnails ein Gesicht zu sehen, seit Februar 2025 nur noch auf 6 %, und der Text ist von 34 auf 10 Wörter geschrumpft.
- number: face 0,865 → 0,060; words 34,3 → 9,5 | n: 133 / 217 long-form (12 months each side); all-time 509 / 399 | window: 2024-02-01 to 2026-01-31 (all-time split 2025-02-10)
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/02_face_switch.sql (scan: sql/02_face_switch_scan.py) | figure: none
- verifier: v3: exact recount; drop "at 1280 px only", the headline numbers are all widths

### C008 | Daniel Klozbücher put his face on the thumbnail from June 2025 | score 9 | SURVIVES
- hidden: Daniel Klozbücher / IT-ION GmbH, appgefahren
- fact: Daniel Klozbücher / IT-ION GmbH showed a face on 15 % of its long-form thumbnails up to 6 June 2025 (n = 530) and on 92 % from 10 June 2025 (n = 59); at 1280 px only, 15 % → 87 %. The same scan finds SmartHome yourself 11 % → 89 % (March 2020), appgefahren 30 % → 98 % (January 2026) and Techpool 66 % → 37 % (September 2021).
- de: Daniel Klozbücher hatte seit 2010 nur auf jedem siebten Thumbnail ein Gesicht, seit Juni 2025 ist auf neun von zehn eins zu sehen.
- number: 0,149 → 0,915 (1280 px: 0,150 → 0,865); 40 uploads before vs 40 after: 0,150 → 0,875 | n: 530 / 59 | window: 2010-06-03 to 2026-10-15, split 2025-06-10
- source: thumbnail_features, videos, channels | sql: sql/02_face_switch.sql, sql/02_face_switch_scan.py | figure: none
- verifier: v4: recount exact (0,149 → 0,915); de softened, the detector does not know whose face it is

### C027 | Some channels A/B test nearly every thumbnail, others never | score 8 | SURVIVES
- hidden: Tipps, Tests & News, WeLoveTech
- fact: Of the long-form videos uploaded since 25 May 2026, CTech&Media ran a thumbnail A/B test on 19 of 20 and simon42 on 23 of 25, while Tipps, Tests & News tested 0 of 73, SmarthomeAssistent 0 of 60 and T-Flow Smart Home 0 of 38; WeLoveTech, the busiest uploader, tested 7 of 105.
- de: CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, Tipps, Tests & News hat das bei 73 neuen Videos kein einziges Mal gemacht.
- number: 19/20, 23/25 vs 0/73, 0/60, 0/38; WeLoveTech 7/105 | n: 33 channels with ≥ 8 long-form uploads since 2026-05-25 | window: 2026-05-25 to 2026-10-18
- source: thumbnails (custom_slot), videos, channels | sql: sql/01_thumbnail_ab_testers.sql | figure: none
- verifier: v3: exact recount from custom_slot; video_variants agrees

### C028 | Most "duplicate" thumbnails are just the black bars of Shorts | score 8 | SURVIVES
- hidden: Tipps, Tests & News
- fact: 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts, against 39 % Shorts among all thumbnails; the most common hash across channels, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts. (The most common hash overall, 00fb1b1f1868e000, is 79 long-form Tipps, Tests & News videos from 2019–2021 sharing one template.)
- de: Fast drei Viertel der angeblich doppelten Thumbnails sind Shorts. Die Bildsuche sieht dort nur einen hellen Streifen zwischen zwei schwarzen Balken, und deshalb sehen 70 Shorts von 18 Kanälen für sie gleich aus.
- number: 1 473 / 2 037 (0,723); stripe share 0,611 vs 0,009; 70 videos, 18 channels | n: 20 297 | window: all
- source: thumbnail_features, videos | sql: sql/04_shorts_hash_is_black_bars.sql | figure: none
- verifier: v4: 72 % confirmed; the 'most common hash' clause is wrong (00fb1b1f1868e000, 79 Tipps, Tests & News videos)

### C029 | Face or no face is a channel decision | score 8 | SURVIVES
- hidden: c't 3003
- fact: T-Flow Smart Home shows a face on 97.9 % of its long-form thumbnails and c't 3003 on 97.5 %, Aber Einfach on 5.0 % and Meine smarte Welt on 5.5 %; corpus-wide it is 53 %, and 5.3 % of all thumbnails show two or more faces (most often at achNina, 22.5 %, and Techpool, 21.9 %).
- de: Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und über alle Thumbnails gerechnet auf gut der Hälfte.
- number: 0,979 (185/189), 0,975 (306/314) vs 0,050 (8/161), 0,055 (4/73); corpus 0,533; two or more 0,053 | n: 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/07_face_always_never.sql | figure: none
- verifier: v1: exact; 53 % is per thumbnail, channel mean is 60 %, wording fixed

### C031 | The palette: verdrahtet is two and a half times brighter than Tech_Sweety | score 8 | SURVIVES
- hidden: Daniel Klozbücher / IT-ION GmbH, SmarterAtHome
- fact: The darkest channel by mean long-form thumbnail brightness is Tech_Sweety I Svetlana (0.25, average colour #493d36) and the brightest is verdrahtet (0.62, #a49e94), just ahead of Kleines Zuhause (0.61) and Daniel Klozbücher (0.60); the warmest is SmarterAtHome (warmRatio 0.52), the coolest Meine smarte Welt (0.12), and Smart-Live drifted from grey-blue (#889eac, 2019) to dark green (#536252, 2026) with brightness falling from 0.60 to 0.36.
- de: Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.
- number: 0,250 vs 0,621; Smart-Live 0,601 → 0,360 | n: 91 / 632; 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/09_channel_palette.sql, sql/09_palette_figure.py | figure: figures/mit-hinweisen/thumbnail-farben.png, figures/ohne-hinweise/thumbnail-farben.png (data: figures/thumbnail-farben.csv)
- verifier: v3: exact recount; medians give the same order

### C026 | When two channels share a thumbnail, it is a joint show | score 7 | WEAKENED
- hidden: none
- fact: 141 pairs of long-form videos from different channels have near-identical thumbnails (phash Hamming distance ≤ 2, plain or letterbox hashes removed), and 137 of them are joint formats: Smart Home Squad (Smartzeug, Steuer dein Leben, Tristans Smartes Heim), TechTumult (verdrahtet, simon42), the 2018 Smart Home Podcast (haus:automation, verdrahtet) and the Home Assistant Community Showcase, which went up on the same day on 6 channels (2023-07-30) and on 8 channels with 3 thumbnails (2024-09-09).
- de: Wenn zwei Kanäle fast dasselbe Thumbnail haben, steckt in mehr als neun von zehn Fällen ein gemeinsamer Podcast oder der Community-Showcase dahinter.
- number: 137 / 141 pairs (51 of them exact equality) | n: 11 928 long-form thumbnails with structured hashes | window: all
- source: thumbnail_features, videos, channels | sql: sql/05_cross_channel_twins.sql | figure: none
- verifier: v2: 149 pairs not 141 (12 chance matches); say 'mehr als neun von zehn'

### C030 | Text on thumbnails peaked in 2018 and is shrinking within channels | score 7 | WEAKENED
- hidden: none
- fact: Smartzeug's long-form thumbnails carried 20,7 words on average in 2022 and 4,1 in 2026 at an unchanged width of 360 px; across the corpus the mean fell from 8,1 (2018) to 4,7 (2026), but within channels the trend is mixed (15 of 36 channels down, 7 up).
- de: Smartzeug hatte 2022 im Schnitt 21 Wörter auf dem Thumbnail, 2026 sind es noch 4.
- number: 8,05 (2018) → 4,71 (2026); FE slope −0,25 per year; Smartzeug 20,7 → 4,1 | n: 11 653 long-form since 2016 | window: 2016-01-01 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/06_text_words_decline_fe.py | figure: none
- verifier: v2: Smartzeug sentence holds; the corpus-wide within-channel decline does not

### C073 | SmartHütte uses one image for every video | score 7 | SURVIVES
- hidden: none
- fact: All 22 SmartHütte videos with a thumbnail have the same current phash (3c3c3c24243c3c3c), and the only other hash in its history is a 480 px copy of that cover (3 rows); saturation 0.08, no faces.
- de: SmartHütte hat für alle 22 Folgen, die wir kennen, genau dasselbe Thumbnail, eine graue Podcast-Kachel.
- number: 22 videos, 1 phash | n: 22 of 38 SmartHütte videos have a thumbnail | window: 2026-02-24 to 2026-09-26
- source: thumbnail_features, thumbnails, videos, channels | sql: sql/03_smarthuette_one_image.sql | figure: none
- verifier: v1: exact; second hash is 3 rows at 480 px, Hamming 18

### C074 | One Star Citizen thumbnail, 79 videos | score 7 | SURVIVES
- hidden: Tipps, Tests & News
- fact: Tipps, Tests & News used the identical thumbnail (phash 00fb1b1f1868e000) for 79 Star Citizen livestreams with 79 different titles, from 14 December 2019 to 10 July 2021: the most reused real image in the corpus.
- de: Tipps, Tests & News hat anderthalb Jahre lang 79 Star-Citizen-Streams mit ein und demselben Thumbnail hochgeladen.
- number: 79 videos, 79 titles | n: 1 channel | window: 2019-12-14 to 2021-07-10
- source: thumbnail_features, videos | sql: sql/13_superlatives.sql | figure: none
- verifier: v2: superlative confirmed

### C075 | The wordiest and the most wordless thumbnails | score 7 | SURVIVES
- hidden: SmarterAtHome
- fact: SmarterAtHome puts 19 words on an average long-form thumbnail and never leaves one blank (0 of 77), while SmarthomeAssistent averages 1.1 words and leaves 65 % of its 548 long-form thumbnails without any text.
- de: SmarterAtHome schreibt im Schnitt 19 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text.
- number: 19,0 vs 1,1 words; no-text share 0,000 vs 0,648 | n: 77 / 548 | window: all
- source: thumbnail_features, videos, channels | sql: sql/08_text_most_least.sql | figure: none
- verifier: v3: exact recount (OCR word counts, images not checked)

### C132 | Shorts thumbnails have almost no text | score 6 | WEAKENED
- hidden: none
- fact: Text covers 2.3 % of a Shorts thumbnail against 16.1 % for long-form, and 55 % of Shorts thumbnails have no text against 28 %, while faces are almost equally common (52 % vs 54 %).
- de: Auf Shorts-Thumbnails steht kaum Text: Mehr als die Hälfte hat gar keinen, bei langen Videos ist es gut ein Viertel.
- number: text coverage 0,023 vs 0,161; no text 0,553 vs 0,276; face 0,516 vs 0,544 | n: 7 902 Shorts / 12 395 long-form | window: all
- source: thumbnail_features, videos | sql: sql/10_shorts_vs_longform.sql | figure: none
- verifier: v4: pooled face equality is channel mix

### C133 | One in eleven thumbnails is mostly one colour | score 6 | SURVIVES
- hidden: Tipps, Tests & News
- fact: On 1 870 of 20 297 thumbnails (9.2 %) a single colour covers more than half the image (7.1 % of long-form); Meine smarte Welt has the highest share (40 of 73 long-form, 55 %), and the record is a night "Timelapse 25. August 2016" by Tipps, Tests & News at 93.7 % near-black.
- de: Auf fast jedem zehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten.
- number: 1 870 (0,092); long-form 880 (0,071); Meine smarte Welt 0,548 | n: 20 297 | window: all
- source: thumbnail_features, videos, channels | sql: sql/11_mostly_one_colour.sql | figure: none
- verifier: v1: exact

## D-language

### D009 | Each "in the end" word has one owner | score 9 | SURVIVES
- hidden: none
- fact: Jan Pörtner says 66 % of all "letztendlich" in the corpus (1 223 of 1 854) while speaking 2,2 % of the words; smarterkram | Olli says 70 % of all "letztlich" (366 of 526) with 1,6 % of the words, and Spiel und Zeug 71 % of all "offenbar" (507 of 711).
- de: Zwei von drei „letztendlich“ in 23 Mio. Wörtern sagt ein einziger Mann, nämlich Jan Pörtner, und das „letztlich“ gehört fast genauso exklusiv Olli von smarterkram.
- number: letztendlich 1.223 / 1.854 (66,0 %), 2,40 vs 0,028 per 1 000 words (86x the rest); letztlich 366 / 526 (69,6 %); offenbar 507 / 711 (71,3 %); schlussendlich Tristans Smartes Heim 153 / 385 (39,7 %) | n: 23 037 047 words, 47 channels | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- verifier: v1: all four word counts exact; spread over 204 videos

### D010 | Du channels and Ihr channels | score 9 | SURVIVES
- hidden: WeLoveTech
- fact: WeLoveTech addresses its viewers in the plural almost exclusively (155 du-forms against 23 117 ihr-forms, 0,7 % du), Alles Automatisch the opposite way (21 539 against 317, 98,5 % du); across all 23 million words "Ihnen" comes up 1 034 times, "euch" 54 584 times.
- de: WeLoveTech sagt auf über eine Million Wörter nur 76 Mal „du“ und spricht sonst immer „euch“ an, während Alles Automatisch fast nur „du“ sagt, und gesiezt wird praktisch gar nicht.
- number: WeLoveTech 0,7 % du; Alles Automatisch 98,5 % du; "ihnen" 1 034 vs "euch" 54 584 | n: 46 channels with >= 20 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/04_du_vs_ihr.sql | figure: figures/mit-hinweisen/du_vs_ihr.png (also figures/ohne-hinweise/du_vs_ihr.png, data figures/du_vs_ihr.csv, script figures/du_vs_ihr.py)
- verifier: v2: numbers exact; de line said 155 'du', literal 'du' is 76 (155 = all du-forms)

### D032 | "Alexa, Kamera aus" | score 8 | SURVIVES
- hidden: WeLoveTech | only_hidden
- fact: WeLoveTech ends 469 of its 527 long-form videos with transcripts (89 %) by saying "Alexa, Kamera aus", every year since 2018, including the most recent upload on 18 October 2026.
- de: WeLoveTech beendet neun von zehn Videos mit dem Satz „Alexa, Kamera aus“, und zwar seit 2018, insgesamt 469 Mal.
- number: 469 / 527 (89,0 %); 2026: 115 / 121 | n: 527 long-form videos | window: 2018-01-28 to 2026-10-18
- source: analysis_video (closer), videos, channels, transcript_segments | sql: sql/01_alexa_kamera_aus.sql | figure: none
- verifier: v4: 469 of 527 exact; 2026 115 of 121

### D033 | Twice as fast | score 8 | SURVIVES
- hidden: TechLicious
- fact: Techpool speaks at a median 213 words per minute, Meine smarte Welt at 98, less than half that speed; measured only over minutes with at least 30 words the gap stays the same (213 vs 97), so it is not silence or screencasts.
- de: Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.
- number: 212,8 vs 98,4 wpm (spoken minutes: 213,0 vs 97,0); next fastest Jan Pörtner 207,9 and TechLicious 207,7 | n: 382 and 95 long-form videos | window: all
- source: analysis_video (wordsPerMinute, tokensPerMinute), videos, channels | sql: sql/06_fastest_slowest_talker.sql | figure: none
- verifier: v1: 212,7 vs 98,4 wpm; tokens/duration agrees

### D034 | haus:automation stopped saying hello | score 8 | SURVIVES
- hidden: none
- fact: haus:automation opened 359 of 419 long-form videos from 2017 to 2024 with "Hallo und herzlich willkommen", and only 2 of 44 since 2025; the new videos start straight into the topic.
- de: Acht Jahre lang begann fast jedes Video von haus:automation mit „Hallo und herzlich willkommen“, und seit 2025 kommt das nur noch in zwei von 44 Videos vor.
- number: 359 / 419 (86 %) vs 2 / 44 (5 %) | n: 463 long-form videos | window: 2017-01-01 to 2026-10-18
- source: analysis_video (opener), videos, channels | sql: sql/08_openers.sql (last statement) | figure: none
- verifier: v2: exact; greeting is gone from the first 3 minutes too

### D077 | Verbal tics: "halt" and "natürlich" | score 7 | SURVIVES
- hidden: none
- fact: verdrahtet says "halt" once every 95 words (10,5 per 1 000, five times the rest of the corpus), smartrev says "natürlich" once every 82 words (12,2 per 1 000, the rest 3,7).
- de: Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“.
- number: verdrahtet "halt" 9 250 times, 10,53 vs 2,01 per 1 000; smartrev "natürlich" 9 444 times, 12,23 vs 3,74 per 1 000 | n: 878 068 and 772 309 words | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- verifier: v1: exact; both channels rank first for their word

### D079 | SmartHütte laughs for the whole scene | score 7 | SURVIVES
- hidden: none
- fact: Of all 2 322 "[Gelächter]" tags YouTube's captions put into the corpus, 1 100 (47 %) come from SmartHütte's 33 videos, 14 per hour of talk.
- de: Fast die Hälfte aller Lacher, die YouTube in unseren 13.300 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte.
- number: 1 100 / 2 322; 14,2 per hour; 22 of 33 videos | n: 2 322 tags in 228 videos | window: all
- source: transcript_segments, analysis_video, videos, channels | sql: sql/07_laughter_tags.sql | figure: none
- verifier: v3: exact recount (1.100 of 2.322, 14,2 per hour)

### D080 | Smart Home Nerd talks like print | score 7 | SURVIVES
- hidden: none
- fact: Smart Home Nerd says "jedoch" 75 times as often as the rest of the corpus (2,27 vs 0,03 per 1 000 words) and "zudem" 43 times as often, and not a single "äh" or "ähm" in 45 286 words.
- de: Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt eher nach Schriftdeutsch als nach Plaudern.
- number: jedoch 103 (2,27 vs 0,030 per 1 000), zudem 59 (1,30 vs 0,030), äh/ähm 0 | n: 63 videos, 45 286 words | window: all
- source: transcript_segments, videos, transcripts, channels | sql: sql/12_written_register.sql | figure: none
- verifier: v4: jedoch 103 (2,29 vs 0,03 per 1.000) exact; zero 'äh' is not unique (Meine smarte Welt also 0)

### D081 | 39 times War and Peace | score 7 | SURVIVES
- hidden: none
- fact: The 13 321 transcripts hold 23,0 million spoken words, about 39 copies of Tolstoy's "War and Peace" (587 287 words in the Maude translation), or 2 356 hours, 98 days of non-stop talking.
- de: In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Video am Stück.
- number: 23 037 047 words (analysis tokenCount: 22 779 510), 2 356 h, 39,2 copies | n: 13 321 transcripts | window: all
- source: transcript_segments, analysis_video, transcripts | sql: sql/09_total_words.sql | figure: none
- verifier: v1: 23 Mio. words, 2.356 h exact; hours are video runtime, not talking, wording fixed

### D076 | Everyone got faster | score 6 | WEAKENED
- hidden: appgefahren
- fact: 25 of 27 creators with at least four years of transcripts talk faster in their latest year than in their first, by a median 15 %; appgefahren went from 116 to 170 words per minute (+47 %), Techpool from 177 to 217.
- de: Die meisten Kanäle reden heute schneller als am Anfang, im Mittel um 14 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert.
- number: 25 / 27 faster, median +15,0 %; appgefahren 2010 → 2026 +46,5 %; Techpool 2020 → 2026 +22,8 % | n: 27 channels, >= 8 videos per end year | window: 2009 to 2026
- source: analysis_video, transcripts, videos, channels | sql: sql/05_talking_faster_over_time.sql, sql/05b_faster_within_old_asr.py | figure: none
- verifier: v4: direction holds, 'fast alle' is too strong, ASR quality over the years cannot be ruled out

### D078 | Goodbye in Italian | score 6 | WEAKENED
- hidden: Daniel Klozbücher / IT-ION GmbH
- fact: The most common last word of a long-form video is "Ciao" (1 892 videos, 22 %, in 36 channels), more than three times as common as "Tschüss" (522, 6 %); channels split into camps, e.g. Daniel Klozbücher / IT-ION GmbH has "Tschüss" in 354 of 369 closers, Techpool "Ciao" in 264 of 382.
- de: Die deutsche Smart-Home-Szene verabschiedet sich am liebsten auf Italienisch: „Ciao“ kommt am Ende von mehr Videos vor als „Tschüss“.
- number: ciao 1 892 (21,9 %), tschüss 522 (6,1 %), "mal" (as in "bis zum nächsten Mal") 1 131 | n: about 8 640 long-form videos with >= 300 tokens | window: all
- source: analysis_video (closer), videos, channels | sql: sql/11_closers.sql | figure: none
- verifier: v2: 'three times Tschüss' is a last-word artefact; 1,5x anywhere in the closer

### D135 | "Hallo" opens a third of all videos | score 6 | SURVIVES
- hidden: WeLoveTech
- fact: 35 % of long-form videos start with "Hallo" (3 043), and the caption line "Hallo und herzlich willkommen zu einem" appears word for word in 670 videos across 12 channels, the most repeated line in the corpus.
- de: Jedes dritte Video fängt mit „Hallo“ an, und der Satz „Hallo und herzlich willkommen zu einem“ steht wortgleich in 670 Videos von zwölf Kanälen.
- number: 3 043 (35,3 %); 670 videos, 12 channels; WeLoveTech since 2024: 318 of 324 open with "Hallo und herzlich willkommen" | n: about 8 600 long-form videos with >= 300 tokens | window: all
- source: analysis_video (opener), transcript_segments, videos | sql: sql/08_openers.sql, sql/s02_most_repeated_segment.sql | figure: none
- verifier: v3: 30 to 38 % depending on tag handling, "jedes dritte" holds; 670 / 12 exact

### D136 | The ähm champion | score 6 | SURVIVES
- hidden: TechLicious
- fact: SmartHütte puts an "äh" or "ähm" in every 76th word and Marc testet... in every 79th, while TechLicious has exactly one in 135 208 words.
- de: Bei SmartHütte ist jedes 77. Wort ein „äh“, bei Marc testet... jedes 79., und bei TechLicious kommt auf 135.000 Wörter ein einziges.
- number: SmartHütte 10 552 (13,18 per 1 000), Marc testet... 4 743 (12,61), TechLicious 1 | n: 36 channels with >= 100 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/13_aehm_champion.sql | figure: none
- verifier: v4: SmartHütte every 77th word, Marc testet... every 79th, TechLicious 1 in 135.007

### D138 | Saying your own name | score 6 | SURVIVES
- hidden: WeLoveTech
- fact: Alles Automatisch says its channel name in 186 of 187 long-form videos ("Hi, ich bin Daniel und das ist Alles Automatisch"), Stecker Checker in 136 of 143, WeLoveTech in 4 of 527.
- de: Alles Automatisch nennt in 186 von 187 Videos den eigenen Kanalnamen, WeLoveTech nur in vier von 527.
- number: 186 / 187 (99,5 %); 136 / 143 (95,1 %); 4 / 527 (0,8 %) | n: 11 hand-checked channels | window: all
- source: transcript_segments, videos, channels | sql: sql/14_says_own_name.sql | figure: none
- verifier: v2: 186/187 and 136/143 exact; WeLoveTech 4-10 of 527

## E-sponsors

### E003 | The end of the ad is the most replayed moment | score 9 | WEAKENED
- hidden: c't 3003
- fact: In 117 of 231 videos with a SponsorBlock sponsor segment and a heatmap (50.6 %), the single most replayed marker sits at the end of the sponsor read (marker containing end_ms ±1); chance would be about 3 %. For self-promotion it is 2 of 32, for like/subscribe reminders 0 of 9.
- de: Bei fast jedem zweiten Video mit markierter Werbung ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- number: 117 / 244 = 48 % (c't 3003 69/116 = 59 %, Spiel und Zeug 46/109 = 42 %); expected by chance 5,4 videos (2,2 %) | n: 244 videos | window: all (heatmaps captured to 2026-10-18)
- source: ad_segments, heatmap_markers | sql: sql/01_peak_at_ad_end.sql, sql/01_peak_at_ad_end_figure.py | figure: figures/mit-hinweisen/werbung-ende-replay.png, figures/ohne-hinweise/werbung-ende-replay.png
- verifier: v3: settled with F011; two-channel fact (c't 3003, Spiel und Zeug)

### E036 | c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle | score 8 | SURVIVES
- hidden: c't 3003
- fact: 78.1 % of c't 3003's sponsor reads start in the first 10 % of the video (median start 75 s, half of them between 60 and 94 s), against 8.3 % for Spiel und Zeug (median start 361 s, 31 % into the video).
- de: Bei c't 3003 kommt die Werbung meistens nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- number: c't 3003 78,1 % in first 10 %, median 75 s (n 128 segments); Spiel und Zeug 8,3 %, median 361 s (n 133); all channels 41,8 % / 54,4 % middle / 3,9 % last 10 % (n 285) | n: 285 segments, 257 videos | window: all
- source: ad_segments, videos, channels | sql: sql/04_ad_placement_per_channel.sql | figure: none
- verifier: v4: 78,1 % / 75 s vs 8,3 % / 361 s exact; per video 81 % vs 10 %

### E037 | Six channels, one brand, three days: Aqara at the Prime Deal Days | score 8 | WEAKENED
- hidden: none
- fact: Between 4 Oct 2026 21:10 and 7 Oct 2026 13:49 UTC six channels (T-Flow Smart Home, SmartHome yourself, simon42, smartrev, Tristans Smartes Heim, Alex Kly) published a video naming Aqara as sponsor in the description, the widest one-week sponsor wave in the LLM subset; the next widest is four channels (Anker, Ecovacs).
- de: Zu den Prime Deal Days im Oktober hatten mindestens sieben Kanäle innerhalb von drei Tagen Aqara-Werbung in der Videobeschreibung.
- number: 6 channels in 2 days 16 hours | n: 2 045 LLM videos with a sponsor entry | window: 2026-10-04 to 2026-10-07
- source: analysis_llm_video (description.sponsors), videos, channels | sql: sql/07_brand_waves.py | figure: none
- verifier: v1: raw descriptions add haus:automation '(Werbung) Aqara'; say 'mindestens sieben'

### E082 | The most generous code: 87 % off Internxt | score 7 | SURVIVES
- hidden: Daniel Klozbücher / IT-ION GmbH, c't 3003
- fact: The highest discount attached to a creator code is 87 % on Internxt cloud storage, spoken or listed by simon42, Daniel Klozbücher / IT-ION GmbH and c't 3003 (each with its own code).
- de: Der großzügigste Rabattcode im ganzen Datensatz bringt 87 % Rabatt, und zwar auf Cloud-Speicher von Internxt, bei drei verschiedenen Kanälen.
- number: 87 % | n: 12 current descriptions on 3 channels, 4 videos spoken in transcripts | window: 2025-12-07 to 2026-09-13 (LLM subset dates)
- source: transcript_segments, video_descriptions, analysis_llm_video | sql: sql/05_internxt_87.sql | figure: none
- verifier: v2: 12 descriptions, 3 channels confirmed

### E084 | Jan Pörtner's descriptions carry 56 links each | score 7 | SURVIVES
- hidden: none
- fact: Jan Pörtner - Smart Home | Heimnetzwerk | Technik has the most links per description (median 56 for long videos, against 6 across all descriptions); his "Jans Netzwerk News #3" holds the record with 79 links in 4 988 characters.
- de: Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79.
- number: median 56 links (n 191 long videos), record 79 (elPoCEJrubI); runner-up Smartzeug median 35 | n: 21 399 descriptions | window: all, current description
- source: video_descriptions, videos, channels | sql: sql/13_description_links.sql | figure: none
- verifier: v4: median 56 (n 191), record 79 on elPoCEJrubI exact

### E083 | One e-bike insurance link in 516 descriptions since 2020 | score 6 | WEAKENED
- hidden: Tipps, Tests & News
- fact: The sponsor link bit.ly/helden-bike (Helden E-Bike-Versicherung) is in the current description of 516 Tipps, Tests & News videos, published from 11 Mar 2020 to 18 Oct 2026; in the LLM subset Helden is the most frequent sponsor of all (147 of 323 analysed videos of the channel).
- de: Der häufigste Sponsor in unseren KI-Auswertungen ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, deren Link bei Tipps, Tests & News in 516 Videobeschreibungen steht.
- number: 516 descriptions, 1 channel, 6,5 years | n: 2 282 descriptions of the channel, 21 399 overall | window: 2020-03-11 to 2026-10-18
- source: video_descriptions, analysis_llm_video | sql: sql/09_helden_link.sql | figure: none
- verifier: v3: 516 right; "seit 2020" unprovable (likely bulk paste); "most frequent" is LLM subset only

### E140 | 10 % is the standard discount | score 6 | SURVIVES
- hidden: none
- fact: 10 % is the most common discount, both in the description codes (263 of 702 LLM-subset videos with a percentage, on 22 channels) and spoken as "<n> % Rabatt" in transcripts (66 videos, ahead of 20 % with 40).
- de: Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl.
- number: 10 %: 263 videos (descriptions), 66 videos (spoken) | n: 702 / 5 074 LLM videos, all transcripts | window: all
- source: analysis_llm_video (description.affiliateOrDiscountCodes), transcript_segments | sql: sql/06_code_percentages.py | figure: none
- verifier: v4: 10 % leads in the LLM code field (263 of 702), raw descriptions (958 of 1.780) and speech (66)

### E142 | Three in four sponsor brands appear on only one channel | score 6 | SURVIVES
- hidden: none
- fact: Of 562 sponsor brands named in descriptions (LLM subset), 416 (74 %) appear on a single channel; Ugreen and SwitchBot reach the most channels, 16 each, ahead of Anker, Aqara and Reolink with 13.
- de: Drei von vier Sponsoren tauchen nur bei einem einzigen Kanal auf, Ugreen und SwitchBot dagegen bei 16 Kanälen.
- number: 416 / 562 = 74 %; Ugreen 16 (55 videos), SwitchBot 16 (51 videos) | n: 2 045 videos, 41 channels | window: all (LLM subset)
- source: analysis_llm_video (description.sponsors) | sql: sql/12_brand_spread.py | figure: none
- verifier: v2: 73,6 % reproduced

## F-replayed

### F012 | Nobody wants the last five percent | score 9 | SURVIVES
- hidden: none
- fact: Averaged over 1 652 long-form videos, the replay curve is a hump: the middle (45 to 55 % of runtime) scores 0,26, the last 5 % scores 0,08, about a third of the video's average (0,22). Only 41 videos (2,5 %) have their peak in the last tenth, where a random peak would land 10 % of the time.
- de: Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,5 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.
- number: with Streams-tab premieres kept, n = 1 833: last 5 % 0,085 vs mean 0,227 (0,37), middle 0,268; peak in last 10 %: 44 of 1 833 (2,4 %)
- source: heatmap_markers, videos | sql: sql/05_average_curve.sql, sql/06_peak_in_last10.sql | figure: figures/mit-hinweisen/durchschnittskurve.png, figures/ohne-hinweise/durchschnittskurve.png (data figures/durchschnittskurve.csv)
- verifier: v4: same shape with premieres kept: last 5 % 0,085 vs mean 0,227, peak in last tenth 2,4 %

### F038 | "Werbung Ende" is c't 3003's most replayed phrase | score 7 | WEAKENED
- hidden: c't 3003 | only_hidden
- fact: c't 3003 says "Werbung Ende" in 113 of its 162 long-form heatmap videos with transcript; in 62 of them (55 %) the replay peak is the marker with those words or the one right after (36 exactly on it). Corpus-wide, the "end of ad" phrases are 41 times more common in peak markers than in other markers.
- de: Bei c't 3003 liegt in rund der Hälfte der Videos mit Werbung die meistgesehene Stelle genau da, wo „Werbung Ende“ gesagt wird.
- number: 62 of 113 (55 %), 36 exactly on the marker | n: 113 videos | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/02_ct3003_werbung_ende.sql | figure: none
- verifier: v2: 50-54 % depending on caption timing; 'rund die Hälfte' instead of 'mehr als die Hälfte'

### F085 | WeLoveTech's viewers skip the greeting and land on the product name | score 7 | SURVIVES
- hidden: WeLoveTech | only_hidden
- fact: In 62 % of WeLoveTech's 131 long-form heatmap videos the second marker (from about 8 s) scores higher than the first; across all long-form videos that happens in 6,7 %, and in no other channel with 10+ videos above 19 %. The WeLoveTech peak is never the first marker (0 of 131, corpus 13 %). 96 % of its videos open with "Hallo und herzlich willkommen", and the product name follows at about 8 to 15 s.
- de: Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, ungefähr da, wo der Produktname fällt.
- number: 62 % vs 6,7 % (all long-form); peak at marker 0: 0 of 131 | n: 131 / 1 652 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/03_welovetech_marker1.sql | figure: none
- verifier: v1: with premieres kept 61 % of 170, peak at marker 0 never; 'genau da' softened

### F086 | Peak position depends on the channel: 12 % in vs. 60 % in | score 6 | WEAKENED
- hidden: Daniel Klozbücher / IT-ION GmbH, WeLoveTech, c't 3003
- fact: The median replay peak of long-form videos sits at 39,5 % of runtime overall, but at 12,5 % for WeLoveTech and 16,5 % for c't 3003, and at 59,5 % for Daniel Klozbücher / IT-ION GmbH and 60,5 % for Alex Kly.
- de: Bei c't 3003 liegt die meistgesehene Stelle im Mittel nach einem Sechstel des Videos, bei Daniel Klozbücher erst nach drei Fünfteln.
- number: overall 0,395; WeLoveTech 0,125 (n 131); c't 3003 0,165 (n 207); Daniel Klozbücher 0,595 (n 72); Alex Kly 0,605 (n 13) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/07_peak_position_by_channel.sql | figure: none
- verifier: v2: WeLoveTech extreme is a first-marker/premiere artefact; swap in c't 3003

### F087 | How-to videos are watched more evenly | score 6 | WEAKENED
- hidden: none
- fact: Long-form videos with "Anleitung", "Tutorial", "einrichten", "So geht's" and similar in the title have a median marker score of 0,25 vs 0,16 for the rest, and more than twice the share of markers above 0,5 (17 % vs 7 %). With a channel fixed effect and log duration the gap is +0,04 (p < 0,001); within channel, how-tos are flatter in 8 of 10 channels.
- de: Anleitungen werden gleichmäßiger angeschaut: Bei ihnen sind mehr Stellen wenigstens halb so beliebt wie die Spitze als bei anderen Videos desselben Kanals.
- number: median score 0,25 vs 0,16; markers above 0,5: 17 % vs 7 %; FE +0,043 | n: 147 how-to vs 1 505 | window: all
- source: heatmap_markers, videos, channels | sql: sql/11_howto_flatter.py | figure: none
- verifier: v3: direction holds with channel FE (+0,04), the doubling is pooled; de misread the 0,5 threshold

### F144 | Most "first 30 seconds" peaks are just the first marker | score 6 | SURVIVES
- hidden: WeLoveTech
- fact: 17,7 % of long-form videos peak in the first 30 s, but 76 % of those are marker 0, the opening seconds. Channels differ a lot: Spiel und Zeug 32 %, simon42 2,2 %, five channels 0 %. WeLoveTech's 45 % is the one case where the early peak is not the start.
- de: Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135.
- number: with premieres kept: 311 of 1 833 (17,0 %), 240 of them marker 0; Spiel und Zeug 0,325 (n 431), simon42 0,022 (n 135), WeLoveTech 0,347 (n 170, none at marker 0)
- source: heatmap_markers, videos, channels | sql: sql/08_peak_first30s.sql | figure: none
- verifier: v4: Spiel und Zeug 32,5 % vs simon42 3 of 135 hold; WeLoveTech is 35 % (n 170), not 45 %, once premieres are kept

### F145 | The second hotspot is four and a half minutes away | score 6 | SURVIVES
- hidden: none
- fact: The second-highest point of a long-form curve (at least 6 markers from the peak) lies a median 30 % of runtime, 274 s, away from the peak; in 22 % of videos it reaches 0,9 or more, so about one video in five has two near-equal hotspots. It comes before the main peak in 46 % of videos.
- de: Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel knapp fünf Minuten auseinander.
- number: gap median 30 markers / 274 s; second peak ≥ 0,9: 22,4 %; before main peak 46 % | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/09_second_peak.sql | figure: none
- verifier: v1: reproduced; gap among the near-equal pairs is 290 s, wording 'knapp fünf Minuten'

## G-rhythm

### G013 | Monday is the dead day for long videos | score 9 | SURVIVES
- hidden: none
- fact: Across the 38 channels with at least 50 long-form videos, Monday carries on average 7.9 % of a channel's long-form uploads, against 21.9 % on Friday and 21.7 % on Sunday; 32 of the 38 channels publish less than one seventh of their long videos on Mondays. Shorts are flat (Monday 14.3 %).
- de: Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 8 % pro Kanal, am Freitag und am Sonntag dagegen jeweils 22 %.
- number: 7,9 % Mo vs 21,9 % Fr / 21,7 % So (channel-weighted); pooled 9,1 % vs 18,4 % / 19,1 %; since 2024-10-18 pooled 9,6 % vs 18,6 % / 20,8 % | n: 15 012 long-form videos, 38 channels | window: all, checked again for 2024-10-18 to 2026-10-18
- source: videos | sql: sql/02_monday_dead_day.sql | figure: none
- verifier: v1: 7,9 / 21,9 / 21,7 % reproduced (zero-filled grid), holds in UTC and last two years; contradicts audit §25 wording

### G014 | The niche uploads 63 % more than a year ago, and nearly all of that is Shorts | score 9 | SURVIVES
- hidden: none
- fact: From 1 January to 18 October 2026 the 47 channels published 5,772 videos against 3,549 in the same window of 2025 (+63 %), but long-form only went from 1,901 to 1,991 (+5 %). Shorts went from 1,648 to 3,781. Shorts passed half of all uploads for the first time in January 2025 (51.2 %) and reached 75.0 % in September 2026.
- de: Die Kanäle laden dieses Jahr 63 % mehr hoch als im Vorjahr, aber bei den langen Videos sind es nur 5 % mehr, den ganzen Rest machen Shorts aus.
- number: 5.772 vs 3.549 (+63 %); long-form 1.991 vs 1.901 (+5 %); Shorts share 51,2 % (Jan 2025), 75,0 % (Sep 2026) | n: 23 210 | window: 1 Jan to 18 Oct of 2025 and 2026; monthly since 2022
- source: videos | sql: sql/15_niche_growth.sql, sql/06_shorts_majority.sql | figure: none
- verifier: v2: holds without pixeledi (+43 % total, +4 % long-form)

### G015 | Scheduled uploads went from rare to almost half | score 9 | SURVIVES
- hidden: none
- fact: In 2011 only 1.6 % of long-form uploads went live at minute :00 (the mark of a scheduled publish); by 2024 it was 46.6 %. The per-channel average (channels with >= 20 long videos that year) rose from 2.2 % to 49.0 % over the same years, so this is channels changing their habits, not only new channels.
- de: 2011 ging nicht einmal jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- number: 1,6 % (2011) → 46,6 % (2024); 38,2 % in 2026 so far | n: 15 012 long-form videos | window: 2010 to 2026-10-18
- source: videos | sql: sql/03_full_hour_rise.sql, sql/03_full_hour_rise_figure.py | figure: figures/mit-hinweisen/volle-stunde.png, figures/ohne-hinweise/volle-stunde.png (data figures/volle-stunde.csv)
- verifier: v3: 10 of 11 long-running channels raised their :00 share; de: "nicht einmal jedes fünfzigste"

### G039 | Ten channels, one minute: the Home Assistant Community Showcase | score 8 | SURVIVES
- hidden: pixeledi Tech Hub
- fact: On 9 September 2024 at 17:00, ten channels published their contribution to the joint "Home Assistant Community Showcase Sommer 2024" within 44 seconds (17:00:05 to 17:00:49); two more followed that evening. The record for most channels in one minute (11, with one unrelated pixeledi Short) belongs to that minute. The 2023 edition put six channels online between 20:00:00 and 20:00:30 on 30 July 2023.
- de: Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.
- number: 10 channels in 44 s (11 channels in the minute); 6 channels in 30 s in 2023 | n: 23 210 videos, all minutes | window: all
- source: videos, channels | sql: sql/01_showcase_same_minute.sql | figure: none
- verifier: v3: exact recount; times are Berlin time (15:00 UTC in the data)

### G040 | CTech&Media: eleven years at 16:30 on Wednesdays, now 10:00 on Sundays | score 7 | WEAKENED
- hidden: none
- fact: From 2013 to 2023, 255 of CTech&Media's 528 videos went online at exactly 16:30, 285 of them on a Wednesday. Since late 2024 the slot is Sunday 10:00: in 2026, 35 of 41 videos at exactly 10:00 and 40 of 41 on a Sunday. Over the last two years it is the most predictable channel in the set (hour entropy 0.83 bits, next best 1.25).
- de: CTech&Media hat elf Jahre lang fast jedes zweite Video um Punkt halb fünf veröffentlicht und kommt heute fast nur noch sonntags um Punkt zehn.
- number: 255/528 at 16:30 (2013–2023); 35/41 at 10:00 and 40/41 Sundays (2026) | n: 679 | window: 2013 to 2026-10-18
- source: videos | sql: sql/04_ctech_1630_to_1000.sql, sql/17_hour_entropy.py | figure: none
- verifier: v4: the 16:30 and Sunday 10:00 numbers hold, 'eleven years on Wednesdays at 16:30' does not

### G088 | Sunday channels and weekday channels | score 7 | SURVIVES
- hidden: c't 3003
- fact: Steuer dein Leben publishes 43.3 % of its videos on a Sunday; c't 3003 publishes 1.8 % (9 of 487), the lowest of the 37 channels with at least 100 videos, followed by Stecker Checker at 2.1 %.
- de: Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, c't 3003 lädt dagegen sonntags so gut wie nie hoch, nur 9 von 487 Videos.
- number: 43,3 % vs 1,8 % (9/487) | n: 37 channels with >= 100 videos | window: all
- source: videos, channels | sql: sql/16_superlatives.sql | figure: none
- verifier: v4: 43,3 % vs 1,8 % (9/487) exact

### G089 | PowerHausAI: every second Sunday, like clockwork | score 7 | SURVIVES
- hidden: none
- fact: 27 of PowerHausAI's 28 videos appeared on a Sunday, and 24 of the 27 gaps between uploads are exactly 14 days; 25 of 28 went live at 17:00 or 18:00 local time.
- de: PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen.
- number: 27/28 Sundays; 24/27 gaps = 14 days | n: 28 | window: 2025-05-11 to 2026-06-14
- source: videos | sql: sql/05_powerhausai_biweekly_sunday.sql | figure: none
- verifier: v1: exact

### G090 | 215 weeks without a gap, and the longest streak still running | score 7 | SURVIVES
- hidden: none
- fact: Steuer dein Leben published something in 215 consecutive weeks (27 June 2022 to the week of 3 August 2026), the longest run in the corpus; it broke with a two-week summer gap, after which the channel posted "Nach 6 Jahren ist Schluss" (Y6Y_IEESrWg) and switched to daily motivation Shorts. The longest run still alive is SmarthomeAssistent's: 196 weeks in a row since January 2023.
- de: SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück.
- number: 215 weeks (Steuer dein Leben, ended); 196 weeks (SmarthomeAssistent, alive) | n: 47 channels | window: all, weeks Monday to Sunday Berlin
- source: videos | sql: sql/08_weekly_streaks.sql | figure: none
- verifier: v2: holds with Shorts; long-form-only alive record is simon42 (156 weeks)

### G091 | 63 Shorts in one day from the IFA floor | score 7 | SURVIVES
- hidden: none
- fact: On 7 September 2026, Jan Pörtner published 63 Shorts between 06:30 and 19:05, nearly all titled "… | IFA 2026". It is the most uploads by one channel in one day and makes that day the busiest in the corpus (98 uploads).
- de: Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen.
- number: 63 | n: 23 210 | window: all
- source: videos, channels | sql: sql/07_busiest_day.sql | figure: none
- verifier: v3: exact recount; runner-up is 30 by UTC day, 29 by Berlin day

### G092 | pixeledi publishes at 07:22 | score 7 | SURVIVES
- hidden: pixeledi Tech Hub | only_hidden
- fact: pixeledi Tech Hub has put 364 Shorts online at exactly 07:22, 266 of its 1,441 Shorts in 2026, an odd minute that only a scheduler produces this often. It is the most-used single clock time of any channel in the corpus.
- de: pixeledi Tech Hub hat 364 Shorts auf die Minute genau um 7:22 Uhr veröffentlicht.
- number: 364 (13,1 % of 2.777); 266 of 1.441 Shorts in 2026 | n: 2 777 | window: 2025-07-08 to 2026-10-18
- source: videos | sql: sql/11_odd_minute_schedule.sql | figure: none
- verifier: v4: 364 Shorts at 07:22 Berlin, 266 of 1.441 in 2026, most-used clock minute of any channel

### G093 | The 3 am channel | score 7 | SURVIVES
- hidden: Tipps, Tests & News | only_hidden
- fact: 48 of the 61 uploads in the corpus that went live between 03:00 and 03:59 local time are from Tipps, Tests & News, as are 230 of the 464 uploads between midnight and 5 am; 18 of the 48 are from 2026.
- de: Wenn um drei Uhr nachts ein neues Video erscheint, ist es fast immer von Tipps, Tests & News: 48 von 61.
- number: 48/61 (3 am), 230/464 (0–5 am) | n: 23 210 | window: all
- source: videos | sql: sql/10_three_am.sql | figure: none
- verifier: v1: exact in Berlin time, also holds in UTC

### G094 | Christmas Eve is a SmartHome yourself tradition | score 7 | SURVIVES
- hidden: appgefahren
- fact: SmartHome yourself published on 24 December in six different years (2017 to 2021 and 2025), more than any other channel; Steuer dein Leben and appgefahren follow with five years each. The whole corpus holds 57 Christmas Eve uploads in 18 years.
- de: SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, meistens zur Mittagszeit.
- number: 6 years, 8 videos | n: 57 Christmas Eve uploads | window: all
- source: videos | sql: sql/14_christmas_eve.sql | figure: none
- verifier: v2: exact

### G147 | Back after twelve years | score 6 | SURVIVES
- hidden: none
- fact: Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; Richard Polzer (1,617 days) and achNina (1,476 days, 2016 to 2020) follow.
- de: Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video.
- number: 4.698 days (12 years 10 months) | n: 47 channels | window: all
- source: videos | sql: sql/09_longest_comeback.sql | figure: none
- verifier: v3: exact; runners-up were in the wrong order (Richard Polzer 1.617 before achNina 1.476)

## H-durations

### H016 | Videos jump over the 8-minute mid-roll line | score 9 | SURVIVES
- hidden: none
- fact: Since 2022, 248 long videos run 8:00–8:29 but only 138 run 7:30–7:59 (1,8x); before 2020 it was the other way round (128 below, 105 above), and 16 of 27 channels have more videos just above 8:00 than just below (5 the other way).
- de: Seit 2022 gibt es fast doppelt so viele Videos, die knapp über acht Minuten lang sind, wie solche knapp darunter, denn ab acht Minuten kann man Werbung mitten ins Video setzen.
- number: 288 (8:00–8:29) vs 157 (7:30–7:59) since 2022 with premieres kept; 24 of 41 channels more above, 7 more below
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql, sql/02b_figure_midroll_bump.py | figure: figures/mit-hinweisen/midroll-8-minuten.png, figures/ohne-hinweise/midroll-8-minuten.png (data figures/midroll-8-minuten.csv)
- verifier: v4: 288 vs 157 with premieres kept, 7:00–7:29 has 200 so the dip sits right under 8:00; de wording fixed

### H041 | Shorts are a third of the uploads but a sliver of the airtime | score 8 | SURVIVES
- hidden: none
- fact: 8.198 of 23.210 videos (35,3 %) are Shorts, but even at the maximum allowed length they add at most 346 hours to the 3.734 hours of long videos (8,5 % of all airtime); at the 34-second median of the Shorts we can measure it is about 77 hours (2,0 %).
- de: Jedes dritte Video in der Nische ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, machten sie weniger als ein Zehntel der gesamten Sendezeit aus.
- number: 35,3 % of uploads, ≤ 8,5 % of hours (≈ 2,0 % at 34 s) | n: 23.210 videos | window: all
- source: videos | sql: sql/07_shorts_share_vs_hours.sql | figure: none
- verifier: v1: exact

### H042 | SmarthomeAssistent's videos got eleven times longer | score 8 | SURVIVES
- hidden: none
- fact: SmarthomeAssistent's first 50 long videos (Nov 2016 to Aug 2017) had a median of 2,0 minutes, its last 50 (since June 2026) 22,0 minutes, the largest growth among channels with at least 100 long videos and a ten-year history; the yearly median went 2,0 (2017), 11,7 (2019), 12,3 (2025), 20,0 (2026).
- de: SmarthomeAssistent hat 2016 mit Zwei-Minuten-Clips angefangen und macht heute Videos von 22 Minuten, also elfmal so lang.
- number: 2,0 → 22,0 min (ratio 10,96) | n: 1.286 long videos | window: 2016-11-10 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- verifier: v2: 10,96x reproduced

### H043 | Techpool went from hour-long podcast to twelve-minute videos | score 8 | SURVIVES
- hidden: none
- fact: Techpool's first 50 long videos (Feb to Nov 2020, numbered podcast episodes) had a median of 78,5 minutes, its last 50 have 12,7 minutes, the only channel with at least 100 long videos whose videos got clearly shorter (ratio 0,16).
- de: Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.
- number: 78,5 → 12,7 min | n: 493 long videos | window: 2020-02-08 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- verifier: v3: with premieres kept 534 long videos, last 50 at 12,1 min; same story

### H097 | Steuer dein Leben never lands just under eight minutes | score 7 | SURVIVES
- hidden: none
- fact: Since 2024, Steuer dein Leben has published 15 long videos between 8:00 and 8:29 and none between 7:30 and 7:59; 9 of the 15 end within the first five seconds after 8:00.
- de: Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.
- number: 15 vs 0, 9 within 8:00–8:05 | n: 160 long videos | window: 2024-01-01 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql (last query) | figure: none
- verifier: v1: 15 vs 0 and 9 in 8:00-8:05 exact (n 166); whole 7:00-7:59 is empty

### H098 | SmartHütte: 38 livestreams, more hours than any channel in 2026 | score 7 | SURVIVES
- hidden: c't 3003
- fact: SmartHütte has published only livestreams (38 since 2026-02-24, median 141,5 minutes) and with them 91,4 hours of video in 2026, more than any other channel (next: c't 3003 with 57,9 hours from 155 videos).
- de: SmartHütte hat dieses Jahr nur 38 Livestreams veröffentlicht und kommt damit auf mehr Stunden Video als jeder andere Kanal in der Nische.
- number: 91,4 h from 38 videos vs 57,9 h from 155 | n: 47 channels | window: 2026-01-01 to 2026-10-18
- source: videos, channels | sql: sql/09_smarthuette_live_only.sql | figure: none
- verifier: v2: exact; real streams

### H099 | Long videos got five times longer since 2010, and a quarter longer within channels | score 7 | SURVIVES
- hidden: none
- fact: The median long video went from 3,1 minutes (2010) to 15,0 minutes (2026), and the share of 10-minute-plus videos from 9,7 % (2015) to 77,7 % (2026); within the same channels the median grew by 26 % from 2019–2021 to 2025–2026 (15 of 16 channels longer, all 16 with a higher 10-minute share).
- de: Ein typisches langes Video in der Nische dauerte 2010 drei Minuten und heute fünfzehn, und drei von vier sind inzwischen länger als zehn Minuten.
- number: 3,1 → 15,0 min, 9,7 % → 77,7 % ≥ 10:00, within channel ×1,26 | n: 13.109 long videos since 2010, 16 channels for the within check | window: 2010-01-01 to 2026-10-18
- source: videos | sql: sql/04_median_duration_by_year.sql | figure: none
- verifier: v3: 14,7 min / 76,5 % with premieres kept; within channel 16 of 18 longer

### H095 | The most common exact length is 8:02 | score 6 | WEAKENED
- hidden: none
- fact: Among 13.189 long videos, the most common exact duration is 482 seconds (8:02, 25 videos), 481 seconds (8:01, 24) is third, while exactly 8:00 has only 9; the 49 videos at 8:01 or 8:02 come from 19 channels.
- de: Genau acht Minuten lang sind nur elf Videos, acht Minuten und eine oder zwei Sekunden dagegen fünfzig, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt.
- number: 481 s = 24, 482 s = 26, 480 s = 11; 609 s = 25 | n: 15 012 long videos (premieres kept) | window: all
- source: videos | sql: sql/01_most_common_duration.sql | figure: none
- verifier: v3: superlative wins by one video; tell the 8:00 step (11 vs 50) instead

### H096 | Longer videos get more views, in 34 of 35 channels | score 6 | WEAKENED
- hidden: none
- fact: Within channel, longer long videos had more views in 34 of 35 channels (Spearman rho > 0, significant in 21, significantly negative in none, median rho 0,20), and the result holds after controlling for video age.
- de: In fast allen Kanälen gilt: Je länger das Video, desto mehr Aufrufe, und bei keinem Kanal ist es deutlich umgekehrt.
- number: 34 of 35 channels, median rho 0,20 (partial for age 0,20) | n: 5.481 long videos published 2023-01-01 to 2026-03-31 | window: views snapshot 2026-06-15 to 2026-06-22
- source: videos, channels, video_stats | sql: sql/05_duration_vs_views_spearman.py | figure: none
- verifier: v4: direction holds, 'kein einziger Kanal zeigt das Gegenteil' is too strong

### H149 | The pandemic livestream year | score 6 | SURVIVES
- hidden: none
- fact: In 2020 the niche streamed 155 hours (137 streams, median 54 minutes), against 33 hours in 2019 and 42 hours in 2021.
- de: Im Corona-Jahr 2020 waren die Kanäle fast fünfmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück.
- number: 33 h (2019), 155 h (2020), 42 h (2021) | n: 253 livestreams 2019–2021 | window: 2019–2021
- source: videos | sql: sql/11_livestream_2020.sql | figure: none
- verifier: v1: exact; streams over 1 h alone go 17 to 124 to 30 h, so not premieres

### H150 | Nobody cuts to the full minute | score 6 | SURVIVES
- hidden: none
- fact: Of 12.554 long videos between 2:00 and 60:00, 209 end on a full minute, exactly as many as chance predicts (209,2); exactly 8:00 has 9 videos against an average of 15,6 for its neighbouring seconds.
- de: Videos, die auf die Sekunde genau eine volle Minute lang sind, gibt es nicht öfter als per Zufall, nur die Acht-Minuten-Grenze wird gezielt um ein, zwei Sekunden überschritten.
- number: 209 vs 209,2 expected (ratio 1,00) | n: 12.554 | window: all
- source: videos | sql: sql/10_round_minutes.sql | figure: none
- verifier: v2: null reproduced on a larger set

## I-history

### I044 | "KI" went from rare to every 1,800 spoken words, in every channel | score 8 | SURVIVES
- hidden: none
- fact: Spoken "KI" / "künstliche Intelligenz" rose from 8 per million transcript words in 2021 (once every 119,440 words) to 562 per million in 2026 (once every 1,778 words), and the rate went up from 2024 to 2026 in all 28 channels with at least 20,000 transcribed words in both years (median 49 → 433 per million).
- de: 2021 fiel in den Videos ungefähr alle 110.000 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- number: 8 → 562 per million words; 28 of 28 channels up | n: 13 321 transcripts, 22,9 M words; 28 channels | window: 2018 to 2026-10-18
- source: transcript_segments, videos | sql: sql/02_ki_spoken_rise.sql | figure: none
- verifier: v4: 562 per million in 2026 and 28 of 28 channels up confirmed; 2021 rate is every ~110.000 words with my tokeniser

### I046 | The first "KI" in the corpus was a computer opponent in an iPhone game | score 8 | SURVIVES
- hidden: appgefahren, c't 3003 | only_hidden
- fact: The first spoken "KI" in any transcript is appgefahren's review of the app "Scotland Yard" on 2012-05-19 (iul9yPn2Tq8, 95.8 s: "einmal ein KI Gegner auf schwierig"); the first title with "KI" came ten years later, c't 3003 on 2022-02-25 ("KI-Roboterhund im Test", J9CLtxbccr4).
- de: Das erste Mal, dass in unseren Transkripten jemand KI sagt, war 2012 bei appgefahren, und gemeint war der Computergegner in einem iPhone-Spiel.
- number: 2012-05-19 spoken; 2022-02-25 first title | n: 13 321 transcripts | window: all
- source: transcript_segments, videos | sql: sql/09_ki_first_spoken.sql | figure: none
- verifier: v2: exact row confirmed

### I045 | The biggest channel spent 16 years on everything but smart home | score 7 | WEAKENED
- hidden: Tipps, Tests & News | only_hidden
- fact: Tipps, Tests & News (437,000 subscribers, the largest in the corpus) uploaded 1,254 videos over 15.9 years, 247 of them Star Citizen, before its first smart-home device test (Q6Dv4fKPQc8, an INKBIRD radiator thermostat, 2023-11-13); TStGaXJl7x0 (2024-10-09) is only the first title with #smarthome, after a smart plug (ZBGqubNcB6k, 2024-08-03) and a smart lock (4H9Pvsw0lBs, 2024-08-09).
- de: Der größte Kanal im Datensatz, Tipps, Tests & News, hat fast 16 Jahre lang alles Mögliche hochgeladen, darunter 247 Videos zu Star Citizen, bevor Ende 2023 das erste Smart-Home-Gerät getestet wurde.
- number: 1 392 uploads before; 247 Star Citizen; 437 000 subscribers | n: 2 301 videos | window: 2008-01-02 to 2026-10-18
- source: videos, channel_stats | sql: sql/10_tipps_tests_history.sql, sql/08_found_topic.py | figure: none
- verifier: v1: 1.392 is only to the first #smarthome title; a thermostat (2023-11), smart plug and smart lock (2024-08) came earlier

### I100 | Home Assistant in titles peaked in 2024 | score 7 | SURVIVES
- hidden: none
- fact: The share of long-form titles naming Home Assistant rose to 26.1 % in 2024 and fell to 20.7 % in 2026; of the 14 channels that named it in at least 25 % of their 2024 long-form titles, 11 name it less often in 2026 (e.g. Alex Kly 68.8 % → 6.1 %), and in speech it fell from 1,098 to 822 mentions per million words.
- de: Home Assistant stand 2024 in mehr als jedem vierten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel.
- number: 26,1 % → 20,7 % long-form; 11 of 14; 1 098 → 822 per million words | n: 23 210 titles, 14 channels | window: 2019 to 2026-10-18 (2026 partial)
- source: videos, transcript_segments | sql: sql/03_home_assistant_title_retreat.py, sql/05_spoken_terms_by_year.sql | figure: none
- verifier: v4: 26,1 % → 20,8 %, 11 of 14 and 1.098 → 822 per million reproduced

### I101 | Tristans Smartes Heim was silent for 12.9 years | score 7 | SURVIVES
- hidden: none
- fact: Tristans Smartes Heim's first public video is "EEE Pc Touchscreen Kalibrierung & Tests" (vvME8t9jKos, 2008-02-21); the next one, a Home Assistant installation guide (fs_qyQEm5Xo), came on 2021-01-01, 4,698 days later, the longest gap between two uploads of any channel (next: Richard Polzer 1,617 days, achNina 1,475 days).
- de: Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.
- number: 4 698 days (12,9 years) | n: 47 channels | window: all
- source: videos | sql: sql/06_longest_silence.sql | figure: none
- verifier: v1: exact, 4.698 days

### I102 | c't 3003 had ChatGPT in a title nine days after launch | score 7 | SURVIVES
- hidden: c't 3003
- fact: The first title naming ChatGPT is c't 3003's "Warum ChatGPT die Welt verändern wird" (YkhdP9ZYi3s, 2022-12-09, nine days after the 2022-11-30 launch); the second is simon42 on 2022-12-26: "ChatGPT für Home Assistant nutzen - Ist mein Kanal bald überflüssig?" (LWVAiUGfeCs).
- de: Neun Tage nach dem Start von ChatGPT hatte c't 3003 das erste Video dazu, und zweieinhalb Wochen später fragte simon42, ob sein Kanal jetzt überflüssig wird.
- number: 9 days; 26 days | n: 61 ChatGPT titles | window: 2022-11-30 to 2026-10-18
- source: videos | sql: sql/13_chatgpt_first.sql | figure: none
- verifier: v2: exact

### I104 | SmartHütte has more videos than subscribers | score 7 | SURVIVES
- hidden: none
- fact: SmartHütte has 38 videos and 18 subscribers, 0.5 subscribers per video, while its 38 videos add up to 91.4 hours; the other end is simon42 with 269,000 subscribers for 401 videos (671 per video).
- de: SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten.
- number: 18 subs / 38 videos / 91,4 h; simon42 670,8 per video | n: 47 channels | window: channel_stats latest row, 2026-10-18
- source: channel_stats, videos | sql: sql/11_subs_per_video.sql | figure: none
- verifier: v4: 18 subscribers, 38 videos, 91,4 h; simon42 670,8 per video

### I105 | Half of all videos are younger than September 2024 | score 7 | SURVIVES
- hidden: none
- fact: The median publish date of all 23,210 videos is 2024-09-07; the 5,772 uploads from 2026 (to 18 October) outnumber all 5,187 uploads from 2008 to 2020 together, and 2026's 680 hours of known-duration video exceed 2008 to 2019 combined (597 hours).
- de: Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen.
- number: median 2024-09-07; 5 772 vs 5 187; 680 h vs 597 h | n: 23 210 | window: 2008-01-02 to 2026-10-18
- source: videos | sql: sql/15_corpus_is_young.sql | figure: none
- verifier: v1: exact; the upload comparison rests on Shorts (long-form 1.991 vs 4.918)

### I107 | Tipps, Tests & News went from 19 to 223 uploads a month | score 7 | SURVIVES
- hidden: Tipps, Tests & News | only_hidden
- fact: Tipps, Tests & News uploaded 19 videos in May 2026 and 223 in June 2026, 200 of them Shorts, and has stayed above 120 a month through September; it had uploaded in every one of the 19 years from 2008 to 2026, the only channel to do so.
- de: Tipps, Tests & News hat im Mai 2026 noch 19 Videos hochgeladen und im Juni 223, fast alles Shorts.
- number: 19 → 223 per month; 19 of 19 years | n: 2 301 videos | window: 2026-04 to 2026-10-18
- source: videos | sql: sql/10_tipps_tests_history.sql, sql/06_longest_silence.sql | figure: none
- verifier: v3: exact; the Shorts run starts 3 June, before our onboarding on 19 June

### I103 | Daniel Klozbücher's channel was "apfelcast" for 15 years | score 6 | WEAKENED
- hidden: Daniel Klozbücher / IT-ION GmbH | only_hidden
- fact: The channel now titled "Daniel Klozbücher / IT-ION GmbH" (handle it-ion) opened on 2010-06-01 with "Über Apfelcast..." (uGZgITd2RoI) and announced the change on 2025-06-22 with "Das Ende von apfelcast… der Beginn von etwas Neuem!" (cTvtF4Hc80A); in between it posted 75 videos in 2010 and none in 2017.
- de: Der Kanal von Daniel Klozbücher hieß bis Juni 2025 apfelcast und hat 2010 mit Mac-Tipps angefangen.
- number: 2010-06-01 to 2025-06-22 | n: 620 videos | window: all
- source: videos, channels | sql: sql/12_apfelcast_rename.sql | figure: none
- verifier: v3: Mac channel only until about 2014, not for fifteen years

### I106 | Home Assistant entered the titles as number four of four | score 6 | WEAKENED
- hidden: none
- fact: The first title naming Home Assistant is verdrahtet's "ioBroker, FHEM, Homematic, Home Assistant - Kurzer Überblick der Systeme" (eE4psnUSQy4, 2019-12-16), last in a list of four; it was spoken two years earlier, when haus:automation promised videos on other systems "wie FHEM, Home Assistant" (BkJRS9Z-tgY, 2017-12-12, caption "fan home assistance").
- de: Home Assistant taucht im Dezember 2019 zum ersten Mal in einem Titel auf, bei verdrahtet, und zwar an letzter Stelle hinter ioBroker, FHEM und Homematic.
- number: 2019-12-16; 2020-08-31 | n: 3 279 HA titles | window: all
- source: videos, transcript_segments, transcripts | sql: sql/16_home_assistant_first.sql | figure: none
- verifier: v2: title claim right; spoken first is 2017 (ASR 'home assistance'), not 2020

### I152 | Matter was talked about 14 months before it had its name | score 6 | WEAKENED
- hidden: none
- fact: smartrev talked about the new smart-home alliance on 2019-12-24 (UfbNaRbzBoA, "Rückblick / SmarthomeAllianz", around 600 s: Zigbee Alliance, Amazon, Google, an open IP-based protocol), named "Connected Home over IP" on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" from May 2020; the first title with "Matter" is Spiel und Zeug's on 2021-05-15 (uJhkq9wUrkE), smartrev four days later.
- de: Über Matter haben die Kanäle schon im Dezember 2019 geredet, nur hieß es da noch Smarthome-Allianz oder Projekt CHIP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.
- number: 2020-03-01 vs 2021-05-15 (440 days) | n: 623 Matter titles | window: all
- source: transcript_segments, videos | sql: sql/07_matter_before_matter.sql | figure: none
- verifier: v4: the fact gets stronger, but the date in the block is wrong

### I153 | 20 of 47 channels started with smart home, SmartHomeFox with vacuum cleaners | score 6 | SURVIVES
- hidden: c't 3003
- fact: 20 of the 47 channels had a smart-home keyword in their very first title; the others had a past first: SmartHomeFox posted 178 videos (starting with a Vorwerk mite vacuum, rODkrUhI6nA) before its first smart-home keyword title on 2024-05-15, and 176 of its 965 titles are about vacuums; c't 3003 needed 204 videos until "Du WILLST Home Assistant (glaub mir)" (2024-10-09).
- de: Nur 20 von 47 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet.
- number: 20 of 47; 178 uploads; 176 vacuum titles | n: 47 channels | window: all
- source: videos, channels | sql: sql/08_found_topic.py | figure: none
- verifier: v1: 20 of 47 (22 with a broader list); '176 vacuum titles' undercounts, 'vor allem Staubsauger' holds

## J-comments

### J004 | WeLoveTech answers more often than its viewers comment | score 10 | SURVIVES
- hidden: WeLoveTech, c't 3003
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech hat der Kanal selbst 21.361 Mal geantwortet, auf nur 12.348 Kommentare von Zuschauern. Das sind 173 Antworten auf 100 Kommentare, bei c't 3003 sind es 4.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- verifier: v4: numbers exact; de line said viewers wrote only 12.348 comments, they also wrote 12.273 replies

### J047 | One in five collected comments is written by the creator | score 8 | SURVIVES
- hidden: none
- fact: 182,916 of the 824,675 comments we collected (22.2 %) are replies by the channel owner under their own videos.
- de: Mehr als jeder fünfte Kommentar, den wir gesammelt haben, stammt gar nicht von Zuschauern, sondern vom Creator selbst, der unter seinen eigenen Videos antwortet.
- number: 22,2 % (182.916 / 824.675) | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel | sql: sql/15_superlatives.sql (pooled query) | figure: none
- verifier: v3: exact; per-channel median is 34 %, so pooled is conservative; duplicate of K055

### J051 | Half of Smartzeug's comments get a heart, appgefahren's almost none | score 8 | SURVIVES
- hidden: appgefahren
- fact: 48.6 % of the comments collected under Smartzeug carry a creator heart (Flotomation | Flo 49.5 %), against 0.4 % on appgefahren, 0.7 % on SmartHomeFox and 0.9 % on Alles Automatisch.
- de: Bei Smartzeug bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei appgefahren nur jeder 250ste.
- number: 48,6 % vs 0,4 % | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (heartedCount, totalComments) | sql: sql/04_hearted_share.sql | figure: none
- verifier: v3: exact recount (appgefahren 1 in 254)

### J050 | 97 % of all blue hearts are under simon42 | score 7 | WEAKENED
- hidden: Daniel Klozbücher / IT-ION GmbH
- fact: 👍 is the top emoji on 20 of 47 channels and 😂 on 11. On simon42 the top emoji is 💙 (11,481, then 👋 8,311), which is 97 % of every 💙 in the per-channel top lists. Smartzeug (68 emojis per 100 comments, top 🙂) and simon42 (68) use about 11 times as many emojis as Daniel Klozbücher / IT-ION GmbH (5.9).
- de: Der Daumen hoch ist auf 20 von 47 Kanälen das häufigste Emoji, unter simon42 ist es ein blaues Herz, und dort stammen vier von zehn Kommentaren vom Kanal selbst.
- number: 20/47; 11.481 of 11.825 💙; 68,1 vs 5,9 emojis per 100 comments | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topEmojis, totalComments) | sql: sql/05_emoji.sql | figure: none
- verifier: v2: exact, but simon42's own replies are 40 % of its comments; the heart is probably his

### J109 | 28 people commented under at least 49 c't 3003 videos | score 7 | SURVIVES
- hidden: c't 3003
- fact: c't 3003 has 28 superfans (identifiable commenters, not the creator, who commented on at least 49 of its 485 videos with comments). simon42 also has 28, at a threshold of 40 of 394 videos.
- de: Bei c't 3003 gibt es 28 Leute, die unter mindestens 49 verschiedenen Videos kommentiert haben, also unter jedem zehnten.
- number: 28 (≥ 49 videos) | n: 43,443 commenters | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (superfanCount, superfanMinVideos, videosWithComments) | sql: sql/09_superfans.sql | figure: none
- verifier: v1: exact from analysis_comments_channel

### J111 | Tipps, Tests & News: 25 comments on 239,000 views | score 7 | SURVIVES
- hidden: Tipps, Tests & News
- fact: Across 18 long-form uploads from 24 August to 3 October 2026, Tipps, Tests & News collected 25 comments on 238,672 views (0.1 per 1,000). Marc testet... gets 4.6 per 1,000 and Techpool 3.5 in the same window.
- de: Unter den 18 neuen Testvideos von Tipps, Tests & News seit Ende August mit zusammen fast 240.000 Aufrufen haben wir gerade einmal 25 Kommentare gefunden.
- number: 0,08 median, 25 / 238.672 | n: 225 videos on 35 channels (18 for this channel) | window: published 2026-08-24 to 2026-10-03, views as of 2026-10-17/18
- source: comment_counts, videos, video_stats_latest | sql: sql/12_comments_per_1000_views.sql | figure: none
- verifier: v3: exact; all 18 fetched 11 to 18 Oct; de says "gefunden"

### J108 | At IT-ION, a third of the comments are questions | score 6 | WEAKENED
- hidden: Daniel Klozbücher / IT-ION GmbH
- fact: Daniel Klozbücher / IT-ION GmbH has the highest question share (33.8 % of comments contain "?") and 7.5 how-to phrases per 100 comments, 3.2 times the median channel (2.36). The channel itself answers only 9.5 times per 100 top-level comments.
- de: Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen gut doppelt so oft vor wie beim typischen Kanal.
- number: 33,8 %; 7,5 vs 2,36 per 100 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (questionRate, intentsRatePer100.howToQuestion) | sql: sql/07_questions_howto.sql | figure: none
- verifier: v4: raw numbers exact; both comparisons are inflated by creator replies in the denominator of other channels

### J110 | The best tenth of comments gets two thirds of the likes | score 6 | WEAKENED
- hidden: none
- fact: On the median video with at least 50 analysed comments, the 10 % most-liked comments hold 68 % of all comment likes. The figure is 87 % on Spiel und Zeug and 26 % on Steuer dein Leben.
- de: Unter einem typischen Video bekommen die besten zehn Prozent der Kommentare gut die Hälfte aller Kommentar-Likes, bei Spiel und Zeug sogar 87 %.
- number: 68,1 % (P10 31,8, P90 91,7); 87,0 vs 26,3 | n: 469 videos, 29 channels | window: per-video analyses, 447 of 469 generated May to June 2026
- source: analysis_comments_video (paretoTopDecilePctOfLikes, commentCount) | sql: sql/10_like_concentration.sql | figure: none
- verifier: v2: 'zwei Drittel' is Spiel und Zeug's weight; channel-balanced about half

### J154 | WeLoveTech's commenters come back, appgefahren's drop by once | score 6 | SURVIVES
- hidden: WeLoveTech, appgefahren
- fact: Leaving the creator's replies out, appgefahren has 74 distinct commenters per 100 viewer comments (1.35 comments per person), while WeLoveTech has 32 (3.1 comments per person).
- de: Bei appgefahren schreiben die meisten Leute genau einen Kommentar und sind wieder weg, bei WeLoveTech schreibt jeder Kommentierende im Schnitt drei.
- number: 74,1 vs 31,9 commenters per 100 comments | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (uniqueCommenters, totalComments, creatorReplies) | sql: sql/08_commenters_per_comment.sql | figure: none
- verifier: v2: exact

### J155 | A third of "comments disabled" just hadn't gone live yet | score 6 | SURVIVES
- hidden: none
- fact: 425 videos are flagged comments_disabled, but for 140 of them our last fetch happened before the video went public (premieres and scheduled streams) and was never repeated. With those removed, livestreams have comments off 3.4 % of the time, normal videos 1.2 % and Shorts 0.7 %.
- de: Von 425 Videos mit abgeschalteten Kommentaren waren 140 in Wahrheit nur noch nicht online, als wir nachgesehen haben.
- number: 140 / 425; 3,4 % / 1,2 % / 0,7 % | n: 23,210 videos | window: all
- source: comment_counts (comments_disabled, last_fetched_at), videos | sql: sql/11_comments_disabled.sql | figure: none
- verifier: v3: exact 140 of 425; rates 3,6 / 1,2 / 0,7 %

### J157 | Only one comment in 350 corrects the creator | score 6 | SURVIVES
- hidden: none
- fact: Across 824,675 collected comments the correction phrases ("stimmt nicht", "kleine Korrektur", "kleiner Hinweis" …) match 2,361 times (0.29 per 100), 57 times rarer than "Danke" (16.4 per 100). No channel goes above 0.43.
- de: Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 57-mal häufiger vor.
- number: 0,29 per 100; 1 in 349; 57x | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsTotal) | sql: sql/14_corrections_rare.sql | figure: none
- verifier: v1: exact; 824.675 here vs 793.456 in M169 are different counts

## K-network

### K052 | The biggest channel has the most isolated audience | score 8 | SURVIVES
- hidden: Tipps, Tests & News, c't 3003
- fact: Tipps, Tests & News has the most subscribers of all 47 channels (437,000) but at most 4.3 % of its 5,439 commenters also commented on any single other channel (c't 3003, 232 people), the lowest share of all; at the other end, 60.5 % of T-Flow Smart Home's commenters also commented at simon42; it also has only 1.2 % commenters per subscriber and 4.9 comments per video, against 235 at c't 3003.
- de: Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber selbst beim nächstverwandten Kanal, c't 3003, kommentieren nur 4,3 % seiner Kommentierenden ebenfalls.
- number: 4.3 % (232 / 5,439); 60.5 % (838 / 1,384) for T-Flow Smart Home at simon42; 0.0124 commenters per subscriber; 4.9 comments per video | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes + edges) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- verifier: v4: 4,3 % (232 / 5.439) exact; de line read as 'any other channel at all', it is the best single channel

### K053 | The most common noun in the transcripts is a caption tag | score 8 | WEAKENED
- hidden: none
- fact: The most frequent capitalized term across all transcripts is "Musik" (4,254 videos), because YouTube's auto captions write "[Musik]": the tag appears in 3,901 of 13,321 transcripts (10,810 segments), while the word is spoken outside the tag in only 605 videos.
- de: Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 4.673 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- number: 4,254 videos with term "Musik"; 3,901 with "[Musik]"; 605 with spoken "Musik" | n: 13,321 transcripts | window: all
- source: analysis_network (scope transcript_terms), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/12_transcript_term_musik.sql | figure: none
- verifier: v1: case-sensitive LIKE missed 772 '[musik]' transcripts; 605 spoken is right

### K054 | Steuer dein Leben is the closest audience neighbour of nine channels | score 8 | SURVIVES
- hidden: none
- fact: Measured by jaccard overlap of commenters, Steuer dein Leben (38,500 subscribers) is the nearest neighbour of 9 of the 47 channels, more than any other channel (next: T-Flow Smart Home with 4), although the three biggest channels each have about seven to eleven times its subscribers; only 6 of the 47 nearest-neighbour relations are mutual.
- de: Für neun der 47 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat.
- number: 9 of 47; next best 4; 6 mutual pairs | n: 47 channels, 1,019 edges | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, edges.jaccard) | sql: analysis/funfacts-2026-10-18/K-network/sql/01_steuer_dein_leben_hub.sql | figure: none
- verifier: v2: 9 of 47 reproduced; similar-size channels are not hubs, so not a jaccard artefact

### K112 | On the word map, balcony solar is a bigger topic than Home Assistant | score 7 | SURVIVES
- hidden: none
- fact: The largest of the 45 communities on the keyword map is "PV · DELTA · PowerStream" (balcony solar, EcoFlow, Wechselrichter) with 99 words, ahead of "Home Assistant · Assistant · Home" with 93, although "Home Assistant" itself appears in 25,010 documents and "PV" in 4,438.
- de: Auf unserer Wörter-Karte ist das größte Themengebiet nicht Home Assistant, sondern Balkonkraftwerk und Speicher, mit 99 Wörtern gegen 93.
- number: 99 vs 93 words; 25,010 vs 4,438 documents | n: 1,649 words, 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cohorts, terms, n) | sql: analysis/funfacts-2026-10-18/K-network/sql/04_keyword_largest_community.sql | figure: none
- verifier: v4: 99 vs 93 words confirmed from the map; robustness 0 as stated

### K113 | The most connected word on the map is "Unterseite" | score 7 | SURVIVES
- hidden: none
- fact: On the keyword map the word with the most neighbours is "Unterseite" (183 neighbours, spread over 27 communities), followed by "wähle" (166) and "Lieferumfang" (149); unboxing and click-instruction words tie the topics together, not brand names.
- de: Das am besten vernetzte Wort auf unserer Wörter-Karte ist „Unterseite“, mit 183 Nachbarn, noch vor jedem Markennamen.
- number: 183 neighbours; 905 documents | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, es/et) | sql: analysis/funfacts-2026-10-18/K-network/sql/05_keyword_degree.sql | figure: none
- verifier: v1: degree 183/166/149 exact; the words come from transcripts

### K114 | The tightest word pair is one robot vacuum | score 7 | SURVIVES
- hidden: none
- fact: Apart from "Assistant" + "Home Assistant", the strongest edge on the keyword map is "OZMO" + "950" (jaccard 0.47), the Ecovacs Deebot OZMO 950, ahead of "Herzlichen Glückwunsch" (0.30) and "Raspberry Pi" (0.27); 18 of the 25 canonical titles naming OZMO are SmarthomeAssistent's.
- de: Abgesehen von Home Assistant ist das engste Wortpaar auf der ganzen Karte kein Fachbegriff, sondern ein Saugroboter: „OZMO“ und „950“ stehen fast immer zusammen.
- number: jaccard 0.47 (ew 47); next non-trivial 0.30 | n: 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, ew), video_titles | sql: analysis/funfacts-2026-10-18/K-network/sql/06_keyword_strongest_edges.sql | figure: none
- verifier: v2: exact; de needs the Home Assistant exception

### K115 | 94 % of all channel pairs share a commenter | score 7 | SURVIVES
- hidden: none
- fact: 1,019 of the 1,081 possible channel pairs (94.3 %) share at least one commenter; without the two channels with the fewest collected commenters (SmartHütte 2, FERNBEDIENT 23) it is 981 of 990 (99.1 %).
- de: Von allen möglichen Kanal-Paaren teilen sich 94 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %.
- number: 94.3 %; 99.1 % | n: 47 channels, 1,081 pairs | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels) | sql: analysis/funfacts-2026-10-18/K-network/sql/03_pairs_connected.sql | figure: none
- verifier: v3: exact; 77 % of pairs share 10 or more commenters

### K158 | The map's smallest topic is "positiv überrascht" | score 6 | SURVIVES
- hidden: none
- fact: The three smallest communities on the keyword map have two words each: "Positiv / überrascht", "technisch / Optisch" and "schwer / fällt"; all three are review phrases from comments and speech, not products.
- de: Das kleinste Themengebiet auf unserer Wörter-Karte besteht aus genau zwei Wörtern: „positiv überrascht“.
- number: 2 words each (3 communities) | n: 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cl, terms) | sql: analysis/funfacts-2026-10-18/K-network/sql/07_keyword_smallest_communities.sql | figure: none
- verifier: v2: exact; three-way tie as noted

### K160 | Home Assistant is on 44 of 47 brand maps (from the audit, refreshed) | score 6 | SURVIVES
- hidden: SmarterAtHome, TechLicious
- fact: Home Assistant is a node on 44 of the 47 per-channel brand maps (missing only at TechLicious, FERNBEDIENT and SmarterAtHome) and is the most connected brand on 29 of the 46 maps that have edges; next is Alexa with 6.
- de: Home Assistant taucht auf 44 von 47 Marken-Karten auf und ist bei 29 Kanälen die Marke, um die sich alles dreht.
- number: 44 / 47; 29 / 46 | n: 47 brand maps | window: all transcripts
- source: analysis_network (scope brands:<channel>) | sql: analysis/funfacts-2026-10-18/K-network/sql/09_brand_maps.sql, analysis/funfacts-2026-10-18/K-network/sql/10_brand_most_central.sql | figure: none
- verifier: v4: 44 of 47 maps, most connected on 29 of 46

### K161 | The bridge word is "HA", not "Home Assistant" | score 6 | SURVIVES
- hidden: none
- fact: On the keyword map the word with the highest betweenness (the best bridge between topic groups) is the abbreviation "HA" (0.050, 93 neighbours in 17 communities), while the full name "Home Assistant" ranks only 72nd (0.007).
- de: Die wichtigste Brücke zwischen den Themen auf unserer Wörter-Karte ist die Abkürzung „HA“, der ausgeschriebene Name Home Assistant landet erst auf Platz 72.
- number: 0.0496 vs 0.007; rank 1 vs 72 | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords) | sql: analysis/funfacts-2026-10-18/K-network/sql/08_keyword_bridge.py | figure: none
- verifier: v1: exact betweenness recount

### K162 | appgefahren has a commenter for every third subscriber | score 6 | SURVIVES
- hidden: Tipps, Tests & News, appgefahren
- fact: appgefahren has 6,188 distinct commenters in our data against 17,000 subscribers (0.36 per subscriber), the highest ratio of all channels; Tipps, Tests & News and Smart Dome are lowest at 0.012.
- de: Bei appgefahren kommt auf jeden dritten Abonnenten ein Mensch, der schon mal kommentiert hat, bei Tipps, Tests & News nur auf jeden achtzigsten.
- number: 0.364; 0.0124 | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes.commenters, nodes.subscribers) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- verifier: v2: exact

## L-music-posts

### L056 | T-Flow Smart Home has a sound logo | score 8 | SURVIVES
- hidden: none
- fact: The most credited track in the corpus is "Charm" by Anno Domini Beats, and all 38 credits belong to T-Flow Smart Home: 38 of its 45 covered long-form videos since 26 April 2026 carry it, none of its 96 covered Shorts do, which makes it one in seven of all 263 videos with a music credit.
- de: Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.
- number: 38 of 45 long-form videos; 38 of 263 credited videos (14 %) | n: 45 T-Flow long-form videos in the covered subset, 263 credited videos | window: published 2026-04-26 to 2026-10-18, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/05_tflow_charm_sound_logo.sql | figure: none
- verifier: v4: 38 credits, all T-Flow, 38 of 45 polled long-form; 38 of 264 credited videos

### L057 | Poll votes beat likes every single time | score 8 | SURVIVES
- hidden: none
- fact: All 116 polls with a like count got more votes than likes, at a median of 20 votes per like (66 044 votes vs 1 319 likes in total); within each of 22 channels the median poll gets more votes than that channel's other posts get likes (median 9,3x).
- de: Eine Umfrage im Community-Tab bekommt im Mittel 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 116 Umfragen, die wir haben.
- number: 116 of 116; median 20,5 votes per like; within channel 22 of 22, median 9,3x | n: 136 polls (116 with likes), 22 channels with ≥ 2 polls and ≥ 2 other posts | window: posts as captured 2026-06-24 to 2026-10-18 (post ages up to 6 years)
- source: channel_posts | sql: sql/01_poll_votes_beat_likes.sql | figure: none
- verifier: v1: 116 of 116, median 20,5, within channel 22 of 22 reproduced

### L116 | The biggest channels are silent in the Posts tab | score 7 | SURVIVES
- hidden: Tipps, Tests & News, appgefahren, c't 3003
- fact: Tipps, Tests & News, the largest channel (437 000 subscribers), has three community posts and the newest is "vor 5 Jahren"; c't 3003 (261 000) and appgefahren (2 032 videos) have no post at all.
- de: Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und bei c't 3003 steht dort gar nichts.
- number: 3 posts, newest "vor 5 Jahren"; 0 posts for c't 3003 and appgefahren | n: 47 channels, 9 with zero rows | window: captured 2026-06-24 to 2026-10-18
- source: channel_posts, channel_stats, channels, videos | sql: sql/02_big_channels_silent_posts.sql | figure: none
- verifier: v4: 3 posts, newest 'vor 5 Jahren'; c't 3003 and appgefahren 0

### L118 | The shoe-size poll | score 7 | SURVIVES
- hidden: none
- fact: The third most-voted poll in the corpus is not about tech: Spiel und Zeug asked "Hallo, wie ist denn deine Schuhgröße? (Ich versuche mich an Smalltalk)" and got 5 339 votes, behind only its own two Switch 2 polls (14 344 and 6 916).
- de: Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und 5.339 Leute haben bei Spiel und Zeug brav abgestimmt.
- number: 5 339 votes (rank 3 of 136); top poll 14 344 votes = 3,4 % of the channel's 417 000 subscribers | n: 136 polls | window: posts captured up to 2026-10-18, posted "vor 1 Jahr"
- source: channel_posts, channel_stats | sql: sql/01_poll_votes_beat_likes.sql, sql/12_superlatives.sql | figure: none
- verifier: v2: rank 3 confirmed

### L120 | YouTube's preview frames come on a fixed clock | score 7 | SURVIVES
- hidden: none
- fact: The scrubber preview takes one frame per second for videos up to 2 minutes, every 2 s up to 5 minutes, every 5 s up to about 12 to 15 minutes and every 10 s above, the same on every channel; across 1 394 videos that is 197 607 preview frames.
- de: Wenn man über die Zeitleiste fährt, sieht man bei kurzen Videos jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden.
- number: 1 s / 2 s / 5 s / 10 s steps; 197 607 frames, 18 436 sheets | n: 1 394 long-form videos with a storyboard | window: captured 2026-06-22 to 2026-10-18
- source: video_storyboard, videos | sql: sql/09_storyboard_interval_steps.sql | figure: none
- verifier: v4: 1/2/5/10 s steps confirmed; 1 396 videos, 197 930 frames (block: 197 607)

### L117 | One post for every 42 uploads | score 6 | WEAKENED
- hidden: none
- fact: In the last three months the 47 channels published 2 059 uploads (596 long-form) but only 49 community posts, and 27 of the 47 channels posted nothing at all.
- de: In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts.
- number: 49 posts vs 2 059 uploads (42 per post) or 596 long-form (12 per post); 27 of 47 silent | n: 47 channels | window: 2026-07-19 to 2026-10-18 (91 days)
- source: channel_posts, videos | sql: sql/03_posts_vs_uploads_3_months.sql | figure: none
- verifier: v1: 49 posts exact; drop '27 silent' (9 never captured, 1 stale since 23 Aug)

### L163 | The channels that never credit a song | score 6 | SURVIVES
- hidden: Tipps, Tests & News, pixeledi Tech Hub
- fact: pixeledi Tech Hub has 2 334 videos in the covered subset (2 255 of them Shorts) and exactly one carries a music credit; Tipps, Tests & News has two in 1 015, and haus:automation none in 123.
- de: pixeledi Tech Hub hat über 2.300 Videos, die wir auf Musik geprüft haben, und genau eins davon nennt einen Song.
- number: 1 of 2 334 (pixeledi); 2 of 1 015 (Tipps, Tests & News); 0 of 123 (haus:automation) | n: 9 001 covered videos, 47 channels | window: polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos, channels | sql: sql/06_channels_never_credit_music.sql | figure: none
- verifier: v3: exact; Shorts and long use the same /next payload, so not a parser gap

### L164 | "Friendships" is the niche's shared song | score 6 | SURVIVES
- hidden: none
- fact: Of 161 credited tracks only four appear on more than one channel, and "Friendships" by Pascal Letoublon is the only one on more than two: six channels used it in 11 Shorts between 2021 and 2025.
- de: Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen.
- number: 6 channels, 11 videos; 4 of 161 tracks on ≥ 2 channels | n: 161 distinct tracks, 263 videos | window: videos published 2021-11-25 to 2025-06-10, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/07_track_across_channels.sql | figure: none
- verifier: v4: Friendships on 6 channels, 11 Shorts; 4 tracks on >= 2 channels

### L165 | Chart hits in a smart-home corpus | score 6 | SURVIVES
- hidden: c't 3003
- fact: Among the credits are Mariah Carey twice (Christmas Shorts by Spiel und Zeug and Alex Kly), Oimara's "Wackelkontakt" under a Home Assistant Short by Tech_Sweety I Svetlana, Mozart's Lacrimosa under c't 3003's ChatGPT image generator Short, and Daft Punk twice.
- de: Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und c't 3003 hat den ChatGPT-Bildgenerator mit Mozarts Requiem unterlegt.
- number: 12 credits from 8 mainstream artists | n: 270 music credits | window: videos 2022-04-07 to 2026-09-08
- source: music_tracks, videos, channels | sql: sql/08_chart_hits_in_smart_home.sql | figure: none
- verifier: v1: all credits confirmed

## M-scale

### M058 | The corpus is longer than the time we have been watching | score 8 | SURVIVES
- hidden: none
- fact: The long-form videos in the corpus add up to 3 737,7 hours, while the collector has been running for 3 506,0 hours, so there is 1,07 seconds of video for every second of observation (Shorts not even counted).
- de: Wer am 25. Mai angefangen hätte, alle Videos in unserer Datenbank am Stück zu schauen, wäre heute immer noch nicht fertig, und dabei sind die Shorts noch gar nicht mitgezählt.
- number: 3.737,7 h video vs 3.506,0 h observation, ratio 1,066 | n: 15 383 videos with duration (7 827 without, nearly all Shorts) | window: all videos; observation 2026-05-25 20:06 to 2026-10-18 22:08
- source: videos, channel_stats | sql: sql/01_corpus_longer_than_window.sql | figure: none
- verifier: v2: exact

### M060 | The collector asks half as often per video as it did in July | score 8 | SURVIVES
- hidden: none
- fact: In July the collector polled each video it touched 7,0 times a day on average; in October it is 3,7, and the warm tier, hourly on paper, gets a poll about every 7,2 hours.
- de: Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober nicht einmal mehr viermal.
- number: 7,0 (July) to 3,7 (October) polls per video per day; 46 999 to 30 038 polls per day; warm tier median 3,35 polls per day = every 7,2 h | n: 122 clean days; 8 211 warm videos | window: 2026-06-09 to 2026-10-17, without 2026-08-07 to 2026-08-15
- source: video_stats, videos | sql: sql/05_polls_per_video_per_day.sql, sql/05_polls_per_video_per_day_figure.py | figure: figures/mit-hinweisen/polls-per-day.png, figures/ohne-hinweise/polls-per-day.png (data figures/polls-per-day.csv)
- verifier: v4: 7,0 → 3,7 and warm every 7,2 h exact; the de line's reason is not supported, polls per day fell 36 % while videos rose 20 %

### M059 | A quarter of new long videos get their description rewritten after upload | score 7 | WEAKENED
- hidden: none
- fact: Of 949 long-form videos published since 29 May, 255 (26,9 %) changed their description at least once after we first saw it, against 1,2 % of Shorts; the median first change comes 7,1 hours after publishing, and 34,5 % of first edits add a link.
- de: Gut jedes fünfte neue lange Video bekommt nach der Veröffentlichung noch eine neue Beschreibung, und oft kommt dabei ein Link dazu.
- number: 26,9 % (255 of 949); without Alles Automatisch 23,7 % (213 of 899, 35 channels); Shorts 1,2 % (26 of 2 170); median 7,1 h; 34,5 % add a link | n: 949 long-form videos | window: published 2026-05-29 to 2026-10-18
- source: video_descriptions, videos, channels | sql: sql/03_description_edits.sql | figure: none
- verifier: v3: 33 first edits are pre-release; after release the median first edit is 14 h, not 7 h

### M121 | We polled a video for 56 days before it went online | score 7 | SURVIVES
- hidden: none
- fact: 129 videos were found by the collector before their publish time and polled at zero views 50 499 times in total; the record is Alles Automatisch's "Home Assistant Grundriss erstellen" (3oMev9BNcYA), seen 56,1 days early and asked about 795 times before release.
- de: Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.
- number: 129 videos, 50 499 polls at zero views; record 56,1 days, 795 polls | n: 151 videos seen > 1 h before published_at | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: sql/02_polled_before_published.sql | figure: none
- verifier: v1: exact (151 / 129 / 50.499; record 56,1 days, 795 polls)

### M122 | For 1 123 videos we looked more often than people watched | score 7 | SURVIVES
- hidden: none
- fact: For 1 123 videos (4,8 % of the corpus) the collector's number of polls is higher than the highest view count YouTube ever reported; Smart Dome's "XP-Pen Pilot Pro Review" was polled 1 222 times and has 98 views.
- de: Bei 1.123 Videos haben wir öfter nachgeschaut, als Menschen sie angesehen haben, zum Beispiel 1.222 Abfragen gegen 98 Aufrufe bei einem Test von Smart Dome.
- number: 1 123 of 23 210 (4,8 %); example y2ETEYAS62M 1 222 polls vs 98 views; extreme OJDhrVzzYMs (SmartHütte livestream) 820 polls vs 4 views | n: 23 210 | window: 2026-05-25 to 2026-10-18
- source: video_stats, videos, channels | sql: sql/04_more_polls_than_views.sql | figure: none
- verifier: v2: 1.123 after dropping all-zero series

### M123 | A new long video gets 130 check-ins on day one, a new Short five | score 7 | SURVIVES
- hidden: none
- fact: Since the August blackout a new long-form video is polled about every 9,1 minutes in its first 24 hours (131 polls), a new Short about every 4,9 hours (5 polls); in June the long-form cadence was 5,4 minutes.
- de: Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal.
- number: long-form 131 polls, median gap 9,1 min; Shorts 5 polls, median gap 291,2 min (2026-08-16 to 2026-10-16); June long-form 5,4 min, 217 polls | n: 402 long-form, 1 015 Shorts | window: published 2026-08-16 to 2026-10-16 (monthly breakdown in the SQL from June)
- source: video_stats, videos | sql: sql/06_day_one_long_vs_short.sql | figure: none
- verifier: v3: 136 vs 5 polls, gap 9,1 min vs 291 min

### M124 | Transcripts are 0,4 % of the rows but 36 % of the bytes | score 7 | SURVIVES
- hidden: none
- fact: The 23 exported tables hold 6 297 579 rows and 966 MB of CSV; video_stats is 78,6 % of all rows, but the biggest file is transcripts with 346,8 MB (35,9 % of the bytes) from only 23 207 rows.
- de: Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten.
- number: 6 297 579 rows; 966 170 940 bytes CSV; video_stats 4 948 131 rows (78,6 %), 236,4 MB; transcripts 23 207 rows (0,4 %), 346,8 MB (35,9 %) | n: 23 tables | window: snapshot 2026-10-18
- source: all tables, data/csv-2026-10-18/*.csv | sql: sql/07_dataset_size.sql | figure: none
- verifier: v4: 6.297.579 rows, transcripts 346,8 MB (35,9 %) exact

### M125 | One new data point every two seconds, for 146 days | score 7 | SURVIVES
- hidden: none
- fact: video_stats and channel_stats together got 6 099 303 rows in 146,08 days, one row every 2,07 seconds or 41 752 a day.
- de: Seit dem 25. Mai hat die Datenkrake im Schnitt alle zwei Sekunden einen neuen Messwert gespeichert, über 146 Tage lang.
- number: 6 099 303 rows, 2,07 s per row, 41 752 per day | n: 4 948 131 + 1 151 172 | window: 2026-05-25 20:06 to 2026-10-18 22:08
- source: video_stats, channel_stats | sql: sql/08_one_row_every_two_seconds.sql | figure: none
- verifier: v1: exact

### M126 | 86 % of the corpus is older than the project | score 7 | SURVIVES
- hidden: Tipps, Tests & News | only_hidden
- fact: 19 914 of 23 210 videos (85,8 %) were published before collection began; the oldest is "PointUI Home 1.01b" by Tipps, Tests & News from 2 January 2008, 18,8 years before the export.
- de: Fast neun von zehn Videos in der Datenkrake sind älter als das Projekt selbst, das älteste stammt vom 2. Januar 2008.
- number: 19 914 archive vs 3 296 in window (85,8 %); oldest gpm9kniUshI, 2008-01-02 20:32:05, 18,8 years | n: 23 210 | window: all
- source: videos, channel_stats, channels | sql: sql/12_archive_depth.sql | figure: none
- verifier: v2: exact

### M127 | No video has everything | score 7 | SURVIVES
- hidden: c't 3003 | only_hidden
- fact: Not one of 23 210 videos appears in all 15 per-video tables; 88 appear in 14 (all missing only `video_music`), with c't 3003's "RAM-Krise: Was übrig bleibt" (0A45pj7V7H0) the most polled of them; coverage is 57,4 % transcript, 21,9 % LLM analysis, 8,8 % heatmap, 6,9 % storyboard.
- de: Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 88 Videos, denen nur die Musikliste fehlt.
- number: 0 with 15/15; 88 with 14/15; transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 %, ad segments 4,0 %, music 1,2 % | n: 23 210 | window: snapshot
- source: videos plus 15 per-video tables | sql: sql/11_coverage.sql | figure: none
- verifier: v3: exact recount (0 / 88)

### M128 | Seven descriptions hit YouTube's 5 000-character wall, five from WeLoveTech | score 7 | SURVIVES
- hidden: WeLoveTech
- fact: The longest description in the corpus is exactly 5 000 characters, YouTube's limit, and seven videos hit it; five of them are WeLoveTech's; the median description has 1 102 characters.
- de: Sieben Videobeschreibungen sind genau 5.000 Zeichen lang, so viel wie YouTube überhaupt erlaubt, und fünf davon kommen von WeLoveTech.
- number: 7 at 5 000 chars (WeLoveTech 5, Smartzeug 1, SmartHütte 1); median 1 102 | n: 22 056 description versions | window: all
- source: video_descriptions, videos, channels | sql: sql/14_description_cap.sql | figure: none
- verifier: v4: 7 descriptions at exactly 5.000 characters, 5 WeLoveTech

### M166 | Smartzeug uploaded "Podcast Folge 21" twice, and both disappeared overnight | score 6 | SURVIVES
- hidden: none
- fact: 18 of 8 269 hot and warm videos stopped answering the collector before the last 24 h; among them Smartzeug's "Podcast Folge 21", uploaded twice ten minutes apart (_Qh0rw4C0Nk, wt7e0ZS3-H4) and gone the next morning after 139 and 134 polls, and a T-Flow Smart Home video polled once, five minutes after publishing.
- de: Smartzeug hat die Podcast-Folge 21 zweimal hochgeladen, und am nächsten Morgen waren beide wieder verschwunden.
- number: 18 silent hot/warm videos; double upload 2026-06-12 18:03 and 18:13 UTC, last polls 2026-06-13 08:20 and 07:45 | n: 8 269 hot/warm videos | window: 2026-06-12 to 2026-10-18
- source: videos, video_stats, video_titles, channels | sql: sql/10_vanished_videos.sql | figure: none
- verifier: v2: exact; collector was alive at the time

### M167 | We have practically every video these channels ever published | score 6 | SURVIVES
- hidden: appgefahren
- fact: YouTube lists 23 177 videos for the 47 channels and we hold 23 210; for 45 channels we have as many or more (28 exactly), only T-Flow Smart Home (−6) and appgefahren (−3) are short.
- de: Von den 47 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 28 Kanälen stimmt die Zahl auf das Video genau.
- number: 23 210 held vs 23 177 listed; 45 of 47 complete or more, 28 exact | n: 47 channels | window: latest channel_stats
- source: videos, channel_stats, channels | sql: sql/09_completeness.sql | figure: none
- verifier: v3: exact recount

## O-what-works

### O017 | Within a channel, title and thumbnail tell you nothing about views | score 9 | SURVIVES
- hidden: none
- fact: None of 13 title and thumbnail features (title length, number, question mark, exclamation mark, CAPS word, emoji, face, face size, text words, brightness, saturation, colourfulness, description versions) goes the same way in a third of channels without going the other way in a sixth; title length is +/− in 9 vs 5 channels with a pooled within-channel correlation of −0,006.
- de: Innerhalb eines Kanals sagt die Titellänge nichts über die Aufrufe: In neun Kanälen laufen längere Titel etwas besser, in fünf etwas schlechter, und zusammen kommt praktisch null heraus.
- number: title length 9+/5−, pooled rho −0,006 (p 0,89); question mark 5+/7−, pooled −0,010 (p 0,82); brightness 5+/9−, pooled −0,014 (p 0,77); best of the 13 pooled |rho| 0,077 (number in title, text words) | n: 505–507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_descriptions | sql: analysis/funfacts-2026-10-18/O-what-works/sql/02_title_thumbnail_nulls.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- verifier: v1: own 72 h sample: title length +8/-5, pooled rho -0,01; null replicates

### O061 | Friday-to-Sunday uploads do better inside their own channel | score 7 | WEAKENED
- hidden: none
- fact: In 12 of 14 channels, uploads published Friday to Sunday (Berlin time) rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads (1 against, 1 tie); median gain +12 percentile points, median per-channel rho +0.19.
- de: Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt etwa neun Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 11 von 13 Kanälen.
- number: 12 for / 1 against / 1 zero of 14 channels; median mean percentile difference +0,12; FE OLS (channel × side, controls hour and log duration, SE clustered by channel) +0,095, p 0,008 | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/01_friday_to_sunday.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- verifier: v1: own sample 11 vs 2, FE +0,074 p 0,04; pre-24.08 strong, post-24.08 +0,035 p 0,52

### O062 | c't 4004 episodes collect a third or less of the views of regular c't 3003 videos | score 7 | WEAKENED
- hidden: c't 3003 | only_hidden
- fact: Inside c't 3003, the roughly 100-minute c't 4004 episodes reach a median 17.354 views at 72 h before 24.08. against 102.002 for the regular ~17-minute videos (5,9x), and 47.478 against 161.649 after (3,4x).
- de: Bei c't 3003 holt eine Folge des anderthalbstündigen c't 4004 in den ersten drei Tagen nur ein Drittel bis ein Viertel der Aufrufe eines normalen Videos aus demselben Kanal.
- number: pre 17.354 vs 102.002 (9 vs 9 videos); post 47.478 vs 161.649 (6 vs 9) | n: 33 videos | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/04_ct4004_vs_ct3003.sql | figure: none
- verifier: v2: ratio 3,4x to 4,6x, not up to 5,9x; tiny n

### O170 | Earlier uploads do a little better within their channel | score 6 | SURVIVES
- hidden: none
- fact: In 11 of 14 channels, a later upload hour (Berlin time) goes with fewer views at 72 h (median rho −0,13); uploads before noon sit at the 56th within-channel percentile on average, uploads from 16:00 at the 50th.
- de: Im eigenen Kanal laufen Videos, die vormittags online gehen, etwas besser als die vom späten Nachmittag, in 11 von 14 Kanälen.
- number: 11 for / 3 against; pooled within rho −0,125 (p 0,007); FE OLS −0,9 percentile points per hour (p 0,02, weekday controlled); mean percentile 0,561 (before 12, n 160) vs 0,504 (from 16, n 250) | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/03_upload_hour.py | figure: none
- verifier: v2: stronger with premieres kept: 16 of 20 channels

### O173 | A longer break before an upload does not help | score 6 | SURVIVES
- hidden: none
- fact: Within a channel, the number of days since the previous long-form upload has no relation to views at 72 h (8 channels +, 6 −, pooled rho +0,009, p 0,85), and neither do other uploads, Shorts included, in the following 72 h (pooled −0,014).
- de: Eine längere Pause vor dem nächsten Video bringt im eigenen Kanal keine zusätzlichen Aufrufe, und ein Short kurz danach nimmt dem Video auch keine weg.
- number: gap 8+/6−, pooled +0,009 (p 0,85); uploads in next 72 h 6+/7−, pooled −0,014 (p 0,75); Shorts in next 72 h 4+/6−, pooled 0,000; median gap 2,8 days | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/10_upload_spacing_nulls.py | figure: none
- verifier: v1: own sample: gap +8/-5, pooled +0,03; next-72h uploads null
