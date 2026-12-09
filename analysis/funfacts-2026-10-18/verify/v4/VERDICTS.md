# Verdicts, verifier v4 (part 4, 44 facts)

Snapshot data/csv-2026-10-18/datenkrake.duckdb, opened read-only, session TimeZone UTC. Queries in sql/ (run .sql files with
`.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/verify/v4/sql/_run.py <file>` from the repo root, .py files directly).

<!-- J004 J-comments -->
### WeLoveTech answers more often than its viewers comment
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech stehen 21.361 Antworten des Kanals, aber nur 12.348 Kommentare von Zuschauern. Der Kanal schreibt also fast doppelt so viel wie sein Publikum, bei c't 3003 sind es 4 Antworten auf 100 Kommentare.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Only fetched replies are counted, and the creator is identified by authorIsCreator. If reply fetching was incomplete, the true ratio would be higher, not lower.
- de (corrected): Unter den Videos von WeLoveTech hat der Kanal selbst 21.361 Mal geantwortet, auf nur 12.348 Kommentare von Zuschauern. Das sind 173 Antworten auf 100 Kommentare, bei c't 3003 sind es 4.
- verdict: SURVIVES

Mine: WeLoveTech 21.361 creator replies / 12.348 top-level (45.982 total − 33.634 fetched replies) = 173,0 per 100; c't 3003 4,2. Nine channels at >= 100 among the 39 with >= 1.000 comments (ten without that floor, Carsten's world 115). sql/v01_creator_replies.sql.
The old de line was wrong: viewers wrote 12.348 top-level comments plus 12.273 replies (33.634 − 21.361), so the channel does not write 'fast doppelt so viel wie sein Publikum'. The per-100-top-level ratio is fine.
Within-channel ratio, so uneven comment coverage across channels does not drive it.

<!-- C008 C-thumbnails -->
### Daniel Klozbücher put his face on the thumbnail from June 2025
- fact: Daniel Klozbücher / IT-ION GmbH showed a face on 15 % of its long-form thumbnails up to 6 June 2025 (n = 530) and on 92 % from 10 June 2025 (n = 59); at 1280 px only, 15 % → 87 %. The same scan finds SmartHome yourself 11 % → 89 % (March 2020), appgefahren 30 % → 98 % (January 2026) and Techpool 66 % → 37 % (September 2021).
- de: Daniel Klozbücher hat seit 2010 fast nie sein Gesicht aufs Thumbnail gesetzt, und seit Juni 2025 ist es auf neun von zehn Thumbnails zu sehen.
- number: 0,149 → 0,915 (1280 px: 0,150 → 0,865); 40 uploads before vs 40 after: 0,150 → 0,875 | n: 530 / 59 | window: 2010-06-03 to 2026-10-15, split 2025-06-10
- source: thumbnail_features, videos, channels | sql: sql/02_face_switch.sql, sql/02_face_switch_scan.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The split date is where a scan found the biggest jump in a 60-upload window, so the date is chosen to fit. The size of the jump is not in doubt.
- de (corrected): Daniel Klozbücher hatte seit 2010 nur auf jedem siebten Thumbnail ein Gesicht, seit Juni 2025 ist auf neun von zehn eins zu sehen.
- verdict: SURVIVES

Mine: 79 of 530 (0,149) before 2025-06-08, 54 of 59 (0,915) after; 1280 px 0,150 → 0,865. By year: 2010–2024 between 0,00 and 0,36, 2025 0,50, 2026 38 of 38. sql/v02_face_switch.sql.
Other channels reproduce: SmartHome yourself 0,11 → 0,88, appgefahren 0,30 → 0,98, Techpool 0,65 → 0,38.
'fast nie' overstated 2011–2014 (19–36 %), and 'sein Gesicht' is not something the face count can show.

<!-- F012 F-replayed -->
### Nobody wants the last five percent
- fact: Averaged over 1 652 long-form videos, the replay curve is a hump: the middle (45 to 55 % of runtime) scores 0,26, the last 5 % scores 0,08, about a third of the video's average (0,22). Only 41 videos (2,5 %) have their peak in the last tenth, where a random peak would land 10 % of the time.
- de: Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,5 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.
- number: last 5 % 0,083 vs mean 0,222 (ratio 0,37), middle 0,263; peak in last 10 %: 41 of 1 652 (2,5 %) | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/05_average_curve.sql, sql/06_peak_in_last10.sql | figure: figures/mit-hinweisen/durchschnittskurve.png, figures/ohne-hinweise/durchschnittskurve.png (data figures/durchschnittskurve.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Scores are relative to each video's own peak, so the curve shows where people watch relative to the hotspot, not absolute retention. Equal-channel weighting gives the same shape (0,32 middle, 0,09 last 5 %).
- number (corrected): with Streams-tab premieres kept, n = 1 833: last 5 % 0,085 vs mean 0,227 (0,37), middle 0,268; peak in last 10 %: 44 of 1 833 (2,4 %)
- verdict: SURVIVES

Explorer dropped was_livestream (premieres). Kept: n 1 833, ratio 0,37, peak in last 10 % 44 (2,4 %); dropping streams over 1 h gives 44 of 1 827. sql/v03_average_curve.sql.
Channel-equal: 33 of 34 channels have the last 5 % below their own mean. The decline is smooth from marker 88 (0,21) to 99 (0,05).
Heatmaps cover a hot/popular subset; fine for a relative shape.

<!-- H016 H-durations -->
### Videos jump over the 8-minute mid-roll line
- fact: Since 2022, 248 long videos run 8:00–8:29 but only 138 run 7:30–7:59 (1,8x); before 2020 it was the other way round (128 below, 105 above), and 16 of 27 channels have more videos just above 8:00 than just below (5 the other way).
- de: Seit 2022 gibt es fast doppelt so viele Videos mit acht Minuten und ein paar Sekunden wie mit sieben Minuten und ein paar Sekunden, denn ab acht Minuten darf YouTube mitten im Video Werbung schalten.
- number: 248 vs 138 (2022–2026), 105 vs 128 (2008–2019), 16 of 27 channels | n: 7.365 long videos 2022–2026 | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql, sql/02b_figure_midroll_bump.py | figure: figures/mit-hinweisen/midroll-8-minuten.png, figures/ohne-hinweise/midroll-8-minuten.png (data figures/midroll-8-minuten.csv)
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 2 = 9
- caveat: Three channels carry most of the jump (Tipps, Tests & News 7 → 34, Steuer dein Leben 3 → 30, pixeledi Tech Hub 14 → 28); the bump only appears from 2022, not right after YouTube's 2020 change (2020–2021: 61 below, 52 above).
- number (corrected): 288 (8:00–8:29) vs 157 (7:30–7:59) since 2022 with premieres kept; 24 of 41 channels more above, 7 more below
- de (corrected): Seit 2022 gibt es fast doppelt so viele Videos, die knapp über acht Minuten lang sind, wie solche knapp darunter, denn ab acht Minuten kann man Werbung mitten ins Video setzen.
- verdict: SURVIVES

Mine (premieres kept): 2022+ 157 below vs 288 above (1,83x); 2020–21 64 vs 53; pre-2020 128 vs 107. The bins next door (7:00–7:29 200, 8:30–8:59 279) show the gap is a dip just under 8:00. sql/v04_midroll_8min.sql.
Control at other minute marks (5–12 min) shows no comparable jump. Without the three big contributors still 195 vs 132.
Old de 'sieben Minuten und ein paar Sekunden' describes 7:00–7:10, not the 7:30–7:59 bin.

<!-- A020 A-growth -->
### simon42 climbed from fifth to third
- fact: simon42 grew from 208,000 to 269,000 subscribers since 19 June, overtaking WeLoveTech on 4 September and c't 3003 on 4 October, and is now the third-biggest channel in the corpus.
- de: simon42 ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei WeLoveTech und c't 3003 überholt.
- number: 208,000 -> 269,000 (+32.5 % since 06-08: 203,000); overtakes 2026-09-04 and 2026-10-04 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Display rounding; the overtake dates are the first day of a lasting lead in daily maxima.
- verdict: SURVIVES

Daily max subscribers: 2026-06-20 rank 5 (208.000), 2026-10-18 rank 3 (269.000). Last day not ahead of WeLoveTech 09-03, of c't 3003 10-03 (tie at 260.000). sql/v05_simon42_rank.sql.
The 06-08 rank of 3 is an onboarding artefact (WeLoveTech and Tipps, Tests & News joined on 06-19), so the 06-19/20 start is right.
Side note: Tipps, Tests & News went 298.000 → 437.000 in the same window and overtook Spiel und Zeug (405.000 → 417.000).

<!-- B024 B-titles -->
### Only two titles were ever used twice by accident
- fact: 23.210 videos carry 23.072 different titles; only 7 titles appear on two or more channels, and 5 of those are joint uploads of the same collab video on the same day; the two accidental twins are "Wie geht es weiter?" (Spiel und Zeug 2020, Stecker Checker 2024) and "Homeserver von außen erreichbar machen!" (c't 3003 2025, Niels Maseberg 2026).
- de: Unter 23.210 Videos haben nur zwei Kanäle zufällig denselben Titel benutzt, alle anderen Doppelungen sind abgesprochene Gemeinschaftsvideos.
- number: 7 shared titles, 2 accidental | n: 23.210 videos, 47 channels | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: exact match after lowercasing; near-duplicates (one character apart) are not counted.
- de (corrected): Unter 23.210 Videos haben nur zweimal zwei Kanäle zufällig denselben Titel gewählt, alle anderen kanalübergreifenden Doppelungen sind abgesprochene Gemeinschaftsvideos.
- verdict: SURVIVES

Mine: 23 074 exact / 23 072 lowercased distinct titles; 7 titles on >= 2 channels, 5 same-day collabs, 2 accidental. Historical titles in video_titles add nothing. sql/v06_shared_titles.sql.
Within-channel repeats (138) exist, so 'Doppelungen' must say kanalübergreifend.

<!-- C028 C-thumbnails -->
### Most "duplicate" thumbnails are just the black bars of Shorts
- fact: 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts; on 1280 px, 61 % of Shorts hashes have nothing in the outer columns of the 8x8 grid (a bright vertical stripe between black bars) against 0.9 % for long-form, and the most common hash, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts.
- de: Fast drei Viertel der angeblich doppelten Thumbnails sind Shorts. Die Bildsuche sieht dort nur einen hellen Streifen zwischen zwei schwarzen Balken, und deshalb sehen 70 Shorts von 18 Kanälen für sie gleich aus.
- number: 1 473 / 2 037 (0,723); stripe share 0,611 vs 0,009; 70 videos, 18 channels | n: 20 297 | window: all
- source: thumbnail_features, videos | sql: sql/04_shorts_hash_is_black_bars.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 1 visual 1 = 8
- caveat: This explains the audit's "10 % share an exact duplicate" (trap 15). The stripe mask is a heuristic; the Shorts share of the duplicate groups is a plain count.
- fact (corrected): 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts, against 39 % Shorts among all thumbnails; the most common hash across channels, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts. (The most common hash overall, 00fb1b1f1868e000, is 79 long-form Tipps, Tests & News videos from 2019–2021 sharing one template.)
- verdict: SURVIVES

Mine: 1 473 / 2 037 = 0,723 (base rate of Shorts 0,389). 895 of the 2 037 are duplicates within one channel. sql/v07_shorts_hash.sql.
Stripe share depends on the mask: explorer's two outer columns (C3) give 61 % vs 0,9 %; one column each side gives 70 % vs 5,7 %. The de line does not use it.

<!-- D032 D-language -->
### "Alexa, Kamera aus"
- fact: WeLoveTech ends 469 of its 527 long-form videos with transcripts (89 %) by saying "Alexa, Kamera aus", every year since 2018, including the most recent upload on 18 October 2026.
- de: WeLoveTech beendet neun von zehn Videos mit dem Satz „Alexa, Kamera aus“, und zwar seit 2018, insgesamt 469 Mal.
- number: 469 / 527 (89,0 %); 2026: 115 / 121 | n: 527 long-form videos | window: 2018-01-28 to 2026-10-18
- source: analysis_video (closer), videos, channels, transcript_segments | sql: sql/01_alexa_kamera_aus.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: closer is the last ~30 words, so videos where the phrase comes slightly earlier are missed; the true count is if anything higher (514 segments in 497 videos contain "Kamera aus" anywhere).
- verdict: SURVIVES

Mine: closer contains 'alexa … kamera aus' in 469 of 527 long-form WeLoveTech transcripts (475 with 'kamera aus'), first 2018-01-28, latest upload 2026-10-18 included. sql/v08_alexa_kamera_aus.sql.
ASR misses some ('alexa kamera okay' on hz24f3sW8P4), so the true count is higher. No other channel has the phrase in a closer.

<!-- E036 E-sponsors -->
### c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle
- fact: 78.1 % of c't 3003's sponsor reads start in the first 10 % of the video (median start 75 s, half of them between 60 and 94 s), against 8.3 % for Spiel und Zeug (median start 361 s, 31 % into the video).
- de: Bei c't 3003 kommt die Werbung fast immer nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- number: c't 3003 78,1 % in first 10 %, median 75 s (n 128 segments); Spiel und Zeug 8,3 %, median 361 s (n 133); all channels 41,8 % / 54,4 % middle / 3,9 % last 10 % (n 285) | n: 285 segments, 257 videos | window: all
- source: ad_segments, videos, channels | sql: sql/04_ad_placement_per_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only two channels have enough SponsorBlock data; "per channel preference" beyond them is n < 15.
- de (corrected): Bei c't 3003 kommt die Werbung meistens nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- verdict: SURVIVES

Mine: SponsorBlock sponsor segments, c't 3003 n 128 (123 videos) 78,1 % in first 10 %, median 75 s, IQR 60–94 s; Spiel und Zeug n 133, 8,3 %, median 361 s, 31 % in. First segment per video: 81 % vs 10 %. sql/v09_ad_placement.sql.
c't 3003 is stable every year 2022–2026 (68–85 %). Transcript-detected points agree in direction (33 % vs 7 % in the first tenth).
'fast immer' → 'meistens' for 78 %.

<!-- G040 G-rhythm -->
### CTech&Media: eleven years at 16:30 on Wednesdays, now 10:00 on Sundays
- fact: From 2013 to 2023, 255 of CTech&Media's 528 videos went online at exactly 16:30, 285 of them on a Wednesday. Since late 2024 the slot is Sunday 10:00: in 2026, 35 of 41 videos at exactly 10:00 and 40 of 41 on a Sunday. Over the last two years it is the most predictable channel in the set (hour entropy 0.83 bits, next best 1.25).
- de: CTech&Media hat elf Jahre lang mittwochs um halb fünf hochgeladen und kommt heute fast nur noch sonntags um Punkt zehn.
- number: 255/528 at 16:30 (2013–2023); 35/41 at 10:00 and 40/41 Sundays (2026) | n: 679 | window: 2013 to 2026-10-18
- source: videos | sql: sql/04_ctech_1630_to_1000.sql, sql/17_hour_entropy.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The switch took a year (first 10:00 upload 2024-09-29, last 16:30 2025-05-30); "since 2025" is the clean statement.
- de (corrected): CTech&Media hat elf Jahre lang fast jedes zweite Video um Punkt halb fünf veröffentlicht und kommt heute fast nur noch sonntags um Punkt zehn.
- score (corrected): 7 (was 8)
- verdict: WEAKENED: 16:30 on 255 of 528 and Wednesday on 285 of 528, but both together only 177 (34 %); Wednesdays faded after 2017

Mine (Berlin time): 2013–2023 255 of 528 at 16:30, 285 on Wednesday, 177 Wednesday at 16:30. Wednesday share by year: 2013–2016 57–65 %, 2018 27 %, 2022 15 %, 2023 29 %. 2026: 35 of 41 at 10:00, 40 of 41 Sunday. sql/v10_ctech_slot.sql.
Hour entropy over the last two years: CTech&Media 0,83 bits, Steuer dein Leben 1,25: confirmed.
Robustness 2 → 1 because the original de line overstated the old slot.

<!-- I044 I-history -->
### "KI" went from rare to every 1,800 spoken words, in every channel
- fact: Spoken "KI" / "künstliche Intelligenz" rose from 8 per million transcript words in 2021 (once every 119,440 words) to 562 per million in 2026 (once every 1,778 words), and the rate went up from 2024 to 2026 in all 28 channels with at least 20,000 transcribed words in both years (median 49 → 433 per million).
- de: 2021 fiel in den Videos ungefähr alle 119.400 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- number: 8 → 562 per million words; 28 of 28 channels up | n: 13 321 transcripts, 22,9 M words; 28 channels | window: 2018 to 2026-10-18
- source: transcript_segments, videos | sql: sql/02_ki_spoken_rise.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: auto captions; "ki" could rarely be ASR noise (two hits in haus:automation 2016/2017 are), but the 2026 count is 3 074 hits, so noise does not carry it.
- de (corrected): 2021 fiel in den Videos ungefähr alle 110.000 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- verdict: SURVIVES

Mine: 2021 13 hits in 1,43 M words (9,1 per million, every 110 252), 2026 3 073 in 5,47 M (562, every 1 778). 28 channels with >= 20 000 words in 2024 and 2026, all 28 up, median 51 → 433. sql/v11_ki_spoken.sql.
The 2021 figure rests on 13 hits; the 119.440 vs 110.252 difference is tokenisation. c't 3003 is 26 % of 2026 hits and barely moved (1 879 → 1 981 per million), so the within-channel test is what carries the claim.

<!-- J048 J-comments -->
### simon42's comment section is signed "Beste Grüße und bis ..."
- fact: The most frequent phrase under simon42's videos is "beste grüße" (8,424 times on 322 of 394 videos), next to "für dein feedback" (7,630). These are the sign-offs in the channel's 30,376 replies. Under smart home & more, the most frequent capitalised word in the comments is the first name the creator signs with ("vg tobias" 4,000 times, 4,815 creator replies), and under smarterkram it is "Olli".
- de: Die häufigste Wortgruppe unter den Videos von simon42 ist „Beste Grüße“, über 8.400 Mal. Das schreibt aber nicht das Publikum, sondern Simon selbst, der seine 30.000 Antworten so unterschreibt.
- number: 8.424 / 7.630 / 4.000 | n: 3 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topBrandPhrases, topEntities, creatorReplies) | sql: sql/02_signoff_fingerprint.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: That these phrases are the creator's is inferred: each count is below the creator's reply count and appears on almost every video. The raw texts are not in the snapshot.
- fact (corrected): The second most frequent phrase under simon42's videos is "beste grüße" (8,424 times on 322 of 394 videos), after "vielen dank" (10,209); "grüße und bis" (7,777) and "für dein feedback" (7,630) follow. Under smart home & more the top phrase is "vg tobias" (4,000 on 131 of 132 videos), under smarterkram "vg olli" (1,481).
- de (corrected): Unter den Videos von simon42 steht „Beste Grüße“ über 8.400 Mal, und das schreibt nicht das Publikum, sondern der Kanal selbst unter seine gut 30.000 Antworten.
- score (corrected): 7 (was 8)
- verdict: WEAKENED: 'beste grüße' (8.424) is the second most frequent phrase, 'vielen dank' (10.209) is first

Read topBrandPhrases sorted by total: vielen dank 10 209, beste grüße 8 424, und bis 7 899, grüße und bis 7 777, dein feedback 7 715, für dein feedback 7 630. sql/v12_signoff.py.
Attribution to the creator is still inference (counts below creatorReplies 30 376, on almost every video); raw texts are not in the snapshot. Robustness 2 → 1.
Changed 'Simon selbst' to 'der Kanal selbst' to stay with the channel title.

<!-- K052 K-network -->
### The biggest channel has the most isolated audience
- fact: Tipps, Tests & News has the most subscribers of all 47 channels (437,000) but at most 4.3 % of its 5,439 commenters also commented on any single other channel (c't 3003, 232 people), the lowest share of all; at the other end, 60.5 % of T-Flow Smart Home's commenters also commented at simon42; it also has only 1.2 % commenters per subscriber and 4.9 comments per video, against 235 at c't 3003.
- de: Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber von seinen Kommentierenden tauchen höchstens 4,3 % bei irgendeinem anderen Kanal wieder auf.
- number: 4.3 % (232 / 5,439); 60.5 % (838 / 1,384) for T-Flow Smart Home at simon42; 0.0124 commenters per subscriber; 4.9 comments per video | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes + edges) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Comment coverage is uneven per channel (908 of 2,301 Tipps videos have any collected comment); the share is about the people we saw commenting, and a news-style audience that comments rarely will look isolated for that reason alone.
- de (corrected): Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber selbst beim nächstverwandten Kanal, c't 3003, kommentieren nur 4,3 % seiner Kommentierenden ebenfalls.
- verdict: SURVIVES

Recomputed from analysis_network scope channels: max edge weight / node commenters. Tipps 232 / 5 439 = 0,043 (lowest of 47), next WeLoveTech 0,098; T-Flow 838 / 1 384 = 0,605 at simon42 (highest). sql/v13_isolated_audience.py.
Comment coverage (4,8 fetched comments per Tipps video) can make an audience look isolated; robustness 1 stays. The 1,2 % commenters per subscriber ties with Smart Dome and is coverage-driven; do not quote it.

<!-- L056 L-music-posts -->
### T-Flow Smart Home has a sound logo
- fact: The most credited track in the corpus is "Charm" by Anno Domini Beats, and all 38 credits belong to T-Flow Smart Home: 38 of its 45 covered long-form videos since 26 April 2026 carry it, none of its 96 covered Shorts do, which makes it one in seven of all 263 videos with a music credit.
- de: Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.
- number: 38 of 45 long-form videos; 38 of 263 credited videos (14 %) | n: 45 T-Flow long-form videos in the covered subset, 263 credited videos | window: published 2026-04-26 to 2026-10-18, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/05_tflow_charm_sound_logo.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Older T-Flow videos were never re-polled after the music credit was introduced, so we cannot say when "Charm" started; "since April" is the start of our coverage, not of the habit.
- verdict: SURVIVES

Mine: Charm / Anno Domini Beats 38 credits on 38 videos, only T-Flow Smart Home. T-Flow long-form since 2026-04-26: 46, polled after 06-25: 45, Charm 38; Shorts 27, none. 264 videos with a credit where artist <> '' (281 with any row). sql/v14_charm.sql.
Music credits exist only for 281 videos captured since 2026-06-25, so 'im ganzen Datensatz' means among captured credits.

<!-- M060 M-scale -->
### The collector asks half as often per video as it did in July
- fact: In July the collector polled each video it touched 7,0 times a day on average; in October it is 3,7, and the warm tier, hourly on paper, gets a poll about every 7,2 hours.
- de: Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober sind es nicht einmal mehr vier Abfragen, weil immer mehr Videos um dieselbe Zeit konkurrieren.
- number: 7,0 (July) to 3,7 (October) polls per video per day; 46 999 to 30 038 polls per day; warm tier median 3,35 polls per day = every 7,2 h | n: 122 clean days; 8 211 warm videos | window: 2026-06-09 to 2026-10-17, without 2026-08-07 to 2026-08-15
- source: video_stats, videos | sql: sql/05_polls_per_video_per_day.sql, sql/05_polls_per_video_per_day_figure.py | figure: figures/mit-hinweisen/polls-per-day.png, figures/ohne-hinweise/polls-per-day.png (data figures/polls-per-day.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: The warm-tier backlog is known from the audit (finding 6, warm tier 90 % mistiered); this is the refreshed number plus the trend. `poll_tier` is the current tier, not the tier at the time of each poll.
- de (corrected): Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober nicht einmal mehr viermal.
- verdict: SURVIVES

Mine: July 46 999 polls / 6 756 videos per day = 6,96; October 30 038 / 8 109 = 3,70; June 4,34, so July is the peak. Warm tier in October: median 3,35 polls per day, median gap 7,26 h. sql/v15_polls_per_video.sql.
Total polls per day dropped 36 % while touched videos rose 20 %, so 'weil immer mehr Videos konkurrieren' is at most half the story; dropped from the de line.

<!-- A064 A-growth -->
### Half-life: 17 hours at Marc testet..., five days at WeLoveTech
- fact: The median long-form video of Marc testet... gets half of its 30-day views within 17 hours; at WeLoveTech it takes 124 hours (more than five days), the slowest of 23 channels.
- de: Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei WeLoveTech dauert das mehr als fünf Tage.
- number: 16.8 h (n=18) vs 124.4 h (n=48); WeLoveTech is slowest both before (170 h, n=14) and after 24 Aug (106 h, n=20) | n: 468 long-form videos, 23 channels with >= 8 | window: published 2026-06-08 to 2026-09-18, 30 days each
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Marc testet... has only 3 qualifying videos after 24 Aug (20 h); its rank rests on the pre-August videos.
- verdict: SURVIVES

Own script (monotone max, first poll <= 3 h, day-30 bracket <= 24 h, half bracket <= 6 h): Marc testet... 16,8 h, WeLoveTech 124,5 h; WeLoveTech slowest pre (170 h) and post (117 h, next 77 h). 22 channels with >= 8. sql/v16_half_life.py.
WeLoveTech is premiere-flagged; its counts sit near zero for ~3 h after published_at (sql/v16c_wlt_series.sql), but at 24 h it has only 12 % of its 30-day views (Marc testet... 61 %), so the slow curve is real (sql/v16b_premiere_check.sql).

<!-- A068 A-growth -->
### Late surges with almost no likes
- fact: Nine long-form videos had a late 7-day surge (at least 10,000 views, at least two weeks after upload) with under 0.5 likes per 1,000 new views: together 846,604 views and 53 likes. Six of the nine are about home batteries or power tariffs (Anker SOLIX twice, Zendure SolarFlow 2400 Pro twice in the same week on Marc testet... and Smart-Live, Sigenergy, a dynamic tariff).
- de: Neun Videos haben Wochen nach dem Upload plötzlich zusammen 846.604 Aufrufe bekommen, aber nur 53 Likes, und sechs davon handeln von Stromspeichern oder Stromtarifen.
- number: 9 videos, 846,604 views, 53 likes; the other 7 long-form late surges got 2,429 likes on 222,916 views | n: 16 long-form late surges | window: 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/13_silent_surges_list.sql, sql/12_surge_without_likes.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: The 0.5-per-1,000 and 10,000-view thresholds are a choice; "likes lag views" is a known mechanism (audit #11). Traffic source is not public, so no claim about where the views came from. The Zendure timing (26/27 Jun on two channels) is a coincidence in the data, not an explanation.
- verdict: SURVIVES

Own query, daily max, best 7-day window per video, start >= 14 days, >= 10 000 views, not spanning the blackout: the same nine with < 0,5 likes per 1 000. Views sum 846 604, likes 55. sql/v17_silent_surges.sql.
One video (Alex Kly, kiu5DGCIEBw, 473 257 views, 0 likes) is 56 % of the views, and on two videos the like counter did not move at all during the surge. Six of nine are batteries or tariffs, confirmed.

<!-- B072 B-titles -->
### The YouTube cliché "Ich habe X getestet" barely exists here
- fact: "im Test" is in 1.112 titles across 35 channels, but the pattern "Ich habe ... getestet" appears in just 6 of 23.210 titles, and "Ich" at all in 2,7 %.
- de: Der typische YouTube-Titel "Ich habe X getestet" kommt in über 23.000 Videos nur sechsmal vor, hier heißt es fast immer nüchtern "im Test".
- number: 6 vs 1.112 | n: 23.210 | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/04_templates.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: regex-based; "Ich hab ... getestet" or "getestet: ..." variants are not counted ("getestet" alone: 82 titles).
- verdict: SURVIVES

Mine: 'ich hab(e) … getestet' 6, 'im Test' 1 112 on 35 channels, 'ich' 630 (2,7 %), 'getestet' anywhere 75. Allowing 'ausprobiert' and 'wir haben' gives 20, still tiny. sql/v18_ich_habe_getestet.sql.

<!-- D076 D-language -->
### Everyone got faster
- fact: 25 of 27 creators with at least four years of transcripts talk faster in their latest year than in their first, by a median 15 %; appgefahren went from 116 to 170 words per minute (+47 %), Techpool from 177 to 217.
- de: Fast alle Kanäle reden heute schneller als am Anfang, im Schnitt um 15 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert.
- number: 25 / 27 faster, median +15,0 %; appgefahren 2010 → 2026 +46,5 %; Techpool 2020 → 2026 +22,8 % | n: 27 channels, >= 8 videos per end year | window: 2009 to 2026
- source: analysis_video, transcripts, videos, channels | sql: sql/05_talking_faster_over_time.sql, sql/05b_faster_within_old_asr.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: words per minute also rise with tighter editing (fewer pauses), which is part of the story; YouTube's ASR changed in 2025 (punctuation). Within the old, unpunctuated ASR only, the within-channel trend is still +1,4 wpm per year (OLS with channel fixed effects, sql/05b_faster_within_old_asr.py), so it is not the ASR switch. One of the 25 (Smart Home Nerd) is flat at +0,0 %.
- de (corrected): Die meisten Kanäle reden heute schneller als am Anfang, im Mittel um 14 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert.
- score (corrected): 6 (was 7)
- verdict: WEAKENED: 24 of 27 faster, median +14 % (my wpm from caption timing); 5 channels move less than ±2,5 %

Mine: words / caption span, auto captions, long-form, >= 8 videos per year, first vs last year >= 3 apart: 24 of 27 faster, 3 slower (c't 3003 −0,4 %, TechLicious −4,5 %, Daniel Klozbücher −7,0 %), median +14,1 %. appgefahren 117 → 172. sql/v19_talking_faster.sql.
Capped at 2024 (old ASR only): 15 of 17 faster, +16 %. That rules out the 2025 switch, not a gradual ASR improvement that recognises more words in newer audio. Robustness 1 → 0.

<!-- D080 D-language -->
### Smart Home Nerd talks like print
- fact: Smart Home Nerd says "jedoch" 75 times as often as the rest of the corpus (2,27 vs 0,03 per 1 000 words) and "zudem" 43 times as often, and not a single "äh" or "ähm" in 45 286 words.
- de: Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt wie vorgelesen.
- number: jedoch 103 (2,27 vs 0,030 per 1 000), zudem 59 (1,30 vs 0,030), äh/ähm 0 | n: 63 videos, 45 286 words | window: all
- source: transcript_segments, videos, transcripts, channels | sql: sql/12_written_register.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: auto captions drop many hesitations anyway (TechLicious has 1 in 135 208 words), so the zero alone proves little; the "jedoch/zudem" skew is the solid part. No claim about how the narration is produced.
- de (corrected): Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt eher nach Schriftdeutsch als nach Plaudern.
- verdict: SURVIVES

Mine: jedoch 103 in 45 062 words (2,286 per 1 000), rest 0,030; zudem 59 (1,31 vs 0,03). äh/ähm 0, but Meine smarte Welt also 0 in 95 493 words and TechLicious 1 in 135 007. All 63 transcripts are auto captions. sql/v20_written_register.sql.
Next highest jedoch rate is Richard Polzer at 0,67, so the gap is real. Softened 'vorgelesen', which hints at how the narration is made.

<!-- E084 E-sponsors -->
### Jan Pörtner's descriptions carry 56 links each
- fact: Jan Pörtner - Smart Home | Heimnetzwerk | Technik has the most links per description (median 56 for long videos, against 6 across all descriptions); his "Jans Netzwerk News #3" holds the record with 79 links in 4 988 characters.
- de: Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79.
- number: median 56 links (n 191 long videos), record 79 (elPoCEJrubI); runner-up Smartzeug median 35 | n: 21 399 descriptions | window: all, current description
- source: video_descriptions, videos, channels | sql: sql/13_description_links.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Counts every http(s) link, affiliate and own-shop links alike; descriptions are capped at 5 000 characters (7 descriptions hit the cap exactly).
- verdict: SURVIVES

Mine: latest description per video, count of http(s)://: Jan Pörtner long-form median 56 (n 191), Smartzeug 35, all descriptions 6, long-form 8; record elPoCEJrubI 79 links in 4 988 characters. sql/v21_description_links.sql.

<!-- G088 G-rhythm -->
### Sunday channels and weekday channels
- fact: Steuer dein Leben publishes 43.3 % of its videos on a Sunday; c't 3003 publishes 1.8 % (9 of 487), the lowest of the 37 channels with at least 100 videos, followed by Stecker Checker at 2.1 %.
- de: Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, c't 3003 lädt dagegen sonntags so gut wie nie hoch, nur 9 von 487 Videos.
- number: 43,3 % vs 1,8 % (9/487) | n: 37 channels with >= 100 videos | window: all
- source: videos, channels | sql: sql/16_superlatives.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Weekday in Berlin time; Sunday shares for channels with few uploads per week swing with a single schedule change (see CTech&Media).
- verdict: SURVIVES

Mine (Berlin weekday): Steuer dein Leben 264 of 610 (43,3 %), T-Flow 42,2 % close behind; c't 3003 9 of 487 (1,8 %), Stecker Checker 2,1 %. sql/v22_sunday_share.sql.
Long-form only is even starker: Jan Pörtner 79,6 % and Steuer dein Leben 68,3 % of long videos on Sundays.

<!-- G092 G-rhythm -->
### pixeledi publishes at 07:22
- fact: pixeledi Tech Hub has put 364 Shorts online at exactly 07:22, 266 of its 1,441 Shorts in 2026, an odd minute that only a scheduler produces this often. It is the most-used single clock time of any channel in the corpus.
- de: pixeledi Tech Hub hat 364 Shorts auf die Minute genau um 7:22 Uhr veröffentlicht.
- number: 364 (13,1 % of 2.777); 266 of 1.441 Shorts in 2026 | n: 2 777 | window: 2025-07-08 to 2026-10-18
- source: videos | sql: sql/11_odd_minute_schedule.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The time is constant in Berlin time (05:22 UTC in summer), so it is a local schedule. smattex does the same at 07:31 (72 Shorts).
- verdict: SURVIVES

Mine: 364 at 07:22 local (05:22 UTC in summer, 06:22 in winter, all 364 accounted for), next is Spiel und Zeug 09:00 with 304. sql/v23_odd_minute.sql.

<!-- H096 H-durations -->
### Longer videos get more views, in 34 of 35 channels
- fact: Within channel, longer long videos had more views in 34 of 35 channels (Spearman rho > 0, significant in 21, significantly negative in none, median rho 0,20), and the result holds after controlling for video age.
- de: In 34 von 35 Kanälen gilt: Je länger das Video, desto mehr Aufrufe hat es, kein einziger Kanal zeigt das Gegenteil.
- number: 34 of 35 channels, median rho 0,20 (partial for age 0,20) | n: 5.481 long videos published 2023-01-01 to 2026-03-31 | window: views snapshot 2026-06-15 to 2026-06-22
- source: videos, channels, video_stats | sql: sql/05_duration_vs_views_spearman.py | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 0 = 7
- caveat: Correlation, not cause: long videos tend to be the big tests and tutorials; views are from the last week the cold tier was polled, before 24 August, so the post-August counting is not covered.
- de (corrected): In fast allen Kanälen gilt: Je länger das Video, desto mehr Aufrufe, und bei keinem Kanal ist es deutlich umgekehrt.
- score (corrected): 6 (was 7)
- verdict: WEAKENED: 39 of 44 channels positive (41 of 43 without streams over 1 h), none significantly negative; a few channels are negative

Mine: long-form 2023-01-01 to 2026-03-31, views = max in 2026-06-15..06-23, channels with >= 20 videos: 44 channels, 39 rho > 0, 25 significant +, 0 significant −, median rho 0,19, age-partial 0,18. Without streams over 1 h: 41 of 43, median 0,20. sql/v24_duration_views.py.
Negative but not significant: Alex Kly −0,23 (p 0,06), Smart Home Nerd −0,25, verdrahtet −0,13. Robustness 2 → 1.

<!-- I100 I-history -->
### Home Assistant in titles peaked in 2024
- fact: The share of long-form titles naming Home Assistant rose to 26.1 % in 2024 and fell to 20.7 % in 2026; of the 14 channels that named it in at least 25 % of their 2024 long-form titles, 11 name it less often in 2026 (e.g. Alex Kly 68.8 % → 6.1 %), and in speech it fell from 1,098 to 822 mentions per million words.
- de: Home Assistant stand 2024 in mehr als jedem vierten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel.
- number: 26,1 % → 20,7 % long-form; 11 of 14; 1 098 → 822 per million words | n: 23 210 titles, 14 channels | window: 2019 to 2026-10-18 (2026 partial)
- source: videos, transcript_segments | sql: sql/03_home_assistant_title_retreat.py, sql/05_spoken_terms_by_year.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: may be title style (the topic is implied on a Home Assistant channel), not less Home Assistant content; including Shorts the pooled drop (27,1 % → 10,7 %) is mostly Shorts and should not be quoted. Refreshes audit finding 20 from the other side.
- verdict: SURVIVES

Mine: long-form titles naming Home Assistant 2024 26,1 %, 2025 24,2 %, 2026 20,8 %. With >= 10 long titles in both years, 14 channels at >= 25 % in 2024, 11 lower in 2026; without the floor 14 of 18. Equal channel weighting 29,0 → 21,7 %. Spoken 1 098 → 968 → 822 per million. sql/v25_ha_titles.sql.
Spoken rate is pooled and may carry channel mix; the title part has the per-channel check.

<!-- I104 I-history -->
### SmartHütte has more videos than subscribers
- fact: SmartHütte has 38 videos and 18 subscribers, 0.5 subscribers per video, while its 38 videos add up to 91.4 hours; the other end is simon42 with 269,000 subscribers for 401 videos (671 per video).
- de: SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten.
- number: 18 subs / 38 videos / 91,4 h; simon42 670,8 per video | n: 47 channels | window: channel_stats latest row, 2026-10-18
- source: channel_stats, videos | sql: sql/11_subs_per_video.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: subscriber counts are display-rounded by YouTube; SmartHütte started in February 2026, so "per video" is unfair to young channels.
- verdict: SURVIVES

Mine: latest channel_stats row, SmartHütte 18 subs, YouTube video_count 38 = our 38, 91,4 h, first upload 2026-02-24. simon42 269 000 / 401 = 670,8, top. sql/v26_subs_per_video.sql.

<!-- J108 J-comments -->
### At IT-ION, a third of the comments are questions
- fact: Daniel Klozbücher / IT-ION GmbH has the highest question share (33.8 % of comments contain "?") and 7.5 how-to phrases per 100 comments, 3.2 times the median channel (2.36). The channel itself answers only 9.5 times per 100 top-level comments.
- de: Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen dreimal so oft vor wie beim typischen Kanal.
- number: 33,8 %; 7,5 vs 2,36 per 100 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (questionRate, intentsRatePer100.howToQuestion) | sql: sql/07_questions_howto.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Question share is "contains a question mark". Channels where the creator replies a lot have their share diluted by the creator's replies.
- de (corrected): Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen gut doppelt so oft vor wie beim typischen Kanal.
- score (corrected): 6 (was 7)
- verdict: WEAKENED: how-to rate 7,5 vs median 2,36 (3,2x) raw, but 8,1 vs 3,5 (2,3x) per viewer comment; question share is highest only because other channels' answers dilute theirs

Raw: questionRate 33,8 % (highest of 39), howTo 7,55 per 100 vs median 2,36. sql/v27_questions_howto.sql.
IT-ION answers 9,5 times per 100 top-level comments, the median channel ~65, so other channels' rates are diluted by creator replies. Rescaled to viewer comments (assuming creator replies hold no questions): how-to 8,07 vs median 3,51 (2,3x, one channel higher), and 20 channels would have a higher question share. Robustness 2 → 1.

<!-- K112 K-network -->
### On the word map, balcony solar is a bigger topic than Home Assistant
- fact: The largest of the 45 communities on the keyword map is "PV · DELTA · PowerStream" (balcony solar, EcoFlow, Wechselrichter) with 99 words, ahead of "Home Assistant · Assistant · Home" with 93, although "Home Assistant" itself appears in 25,010 documents and "PV" in 4,438.
- de: Auf unserer Wörter-Karte ist das größte Themengebiet nicht Home Assistant, sondern Balkonkraftwerk und Speicher, mit 99 Wörtern gegen 93.
- number: 99 vs 93 words; 25,010 vs 4,438 documents | n: 1,649 words, 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cohorts, terms, n) | sql: analysis/funfacts-2026-10-18/K-network/sql/04_keyword_largest_community.sql | figure: none
- score: surprise 2 concreteness 2 robustness 0 tellability 2 visual 1 = 7
- caveat: Community sizes come from Louvain at resolution 4 on a pruned backbone; a margin of 6 words can flip on the next rebuild. It says how many distinct words the topic has, not how often it is talked about.
- verdict: SURVIVES

Counted terms per community in analysis_network scope keywords: 45 communities, 0 'PV · DELTA · PowerStream' 99, 1 'Home Assistant' 93, next 82. sql/v28_keyword_communities.py.
By summed document frequency the Home Assistant community is 2,6x bigger (671 722 vs 262 677), so the fact only holds for 'Anzahl Wörter', as the de line says. A rebuild can flip a 6-word margin.

<!-- L116 L-music-posts -->
### The biggest channels are silent in the Posts tab
- fact: Tipps, Tests & News, the largest channel (437 000 subscribers), has three community posts and the newest is "vor 5 Jahren"; c't 3003 (261 000) and appgefahren (2 032 videos) have no post at all.
- de: Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und c't 3003 hat dort noch nie etwas gepostet.
- number: 3 posts, newest "vor 5 Jahren"; 0 posts for c't 3003 and appgefahren | n: 47 channels, 9 with zero rows | window: captured 2026-06-24 to 2026-10-18
- source: channel_posts, channel_stats, channels, videos | sql: sql/02_big_channels_silent_posts.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Zero rows can also mean the hourly posts fetch never succeeded for that channel; Tipps, Tests & News was fetched fine on 2026-10-18, so its "5 years" is solid, the zeros are slightly weaker.
- de (corrected): Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und bei c't 3003 steht dort gar nichts.
- verdict: SURVIVES

Mine: Tipps 3 rows ('vor 5 Jahren', one 'bearbeitet'), captured 2026-10-18 21:03; 9 channels with zero rows incl. c't 3003 and appgefahren. sql/v29_posts_silent.sql.
'noch nie gepostet' cannot be shown (deleted posts, failed fetch); 'steht dort gar nichts' can.

<!-- L120 L-music-posts -->
### YouTube's preview frames come on a fixed clock
- fact: The scrubber preview takes one frame per second for videos up to 2 minutes, every 2 s up to 5 minutes, every 5 s up to about 12 to 15 minutes and every 10 s above, the same on every channel; across 1 394 videos that is 197 607 preview frames.
- de: Wenn man über die Zeitleiste fährt, sieht man bei kurzen Videos jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden.
- number: 1 s / 2 s / 5 s / 10 s steps; 197 607 frames, 18 436 sheets | n: 1 394 long-form videos with a storyboard | window: captured 2026-06-22 to 2026-10-18
- source: video_storyboard, videos | sql: sql/09_storyboard_interval_steps.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Storyboards are fetched only for hot or >100 000-view long-form videos; the 1 s step rests on 6 videos (95 to 120 s), the boundary between 5 s and 10 s overlaps (701 to 900 s).
- verdict: SURVIVES

Mine: highest storyboard level per video, long-form: 1 s 95–120 s (6), 2 s 123–298 s (20), 5 s 306–900 s (574), 10 s 701 s+ (796); 211 rows with only level 0 have interval 0 and are excluded. Frames 197 930, sheets 18 436. sql/v30_storyboard_steps.sql.

<!-- M124 M-scale -->
### Transcripts are 0,4 % of the rows but 36 % of the bytes
- fact: The 23 exported tables hold 6 297 579 rows and 966 MB of CSV; video_stats is 78,6 % of all rows, but the biggest file is transcripts with 346,8 MB (35,9 % of the bytes) from only 23 207 rows.
- de: Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten.
- number: 6 297 579 rows; 966 170 940 bytes CSV; video_stats 4 948 131 rows (78,6 %), 236,4 MB; transcripts 23 207 rows (0,4 %), 346,8 MB (35,9 %) | n: 23 tables | window: snapshot 2026-10-18
- source: all tables, data/csv-2026-10-18/*.csv | sql: sql/07_dataset_size.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: CSV size depends on the export format (JSON text, 6-digit timestamps); the DuckDB file is 808 MB. Helper tables (transcript_segments etc.) are not counted.
- verdict: SURVIVES

Mine: 23 tables + columns.csv; rows 6 297 579, CSV 966 170 940 bytes without columns.csv; video_stats 78,6 % of rows, transcripts 23 207 rows (0,4 %), 35,9 % of bytes. sql/v31_dataset_size.py.
23 207 transcript rows include 9 886 no_transcript sentinels; fine for a size fact.

<!-- M128 M-scale -->
### Seven descriptions hit YouTube's 5 000-character wall, five from WeLoveTech
- fact: The longest description in the corpus is exactly 5 000 characters, YouTube's limit, and seven videos hit it; five of them are WeLoveTech's; the median description has 1 102 characters.
- de: Sieben Videobeschreibungen sind genau 5.000 Zeichen lang, so viel wie YouTube überhaupt erlaubt, und fünf davon kommen von WeLoveTech.
- number: 7 at 5 000 chars (WeLoveTech 5, Smartzeug 1, SmartHütte 1); median 1 102 | n: 22 056 description versions | window: all
- source: video_descriptions, videos, channels | sql: sql/14_description_cap.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The 5 000 limit is from YouTube's documentation, not from our data; that all maxima are exactly 5 000 supports it.
- verdict: SURVIVES

Mine: 22 056 versions, max 5 000, 7 at 5 000 (WeLoveTech 5, Smartzeug 1, SmartHütte 1), 121 versions at 4 950–4 999, median 1 102 (current versions only: 1 062). 324 versions exceed 5 000 bytes, so the wall is characters. sql/v32_description_cap.sql.

<!-- C132 C-thumbnails -->
### Shorts thumbnails have almost no text
- fact: Text covers 2.3 % of a Shorts thumbnail against 16.1 % for long-form, and 55 % of Shorts thumbnails have no text against 28 %, while faces are almost equally common (52 % vs 54 %).
- de: Auf Shorts-Thumbnails steht fast nie Text, die Textfläche ist siebenmal kleiner als bei langen Videos, aber ein Gesicht ist genauso oft drauf.
- number: text coverage 0,023 vs 0,161; no text 0,553 vs 0,276; face 0,516 vs 0,544 | n: 7 902 Shorts / 12 395 long-form | window: all
- source: thumbnail_features, videos | sql: sql/10_shorts_vs_longform.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Most Shorts thumbnails are a video frame between black bars, so part of the smaller text area is geometry. The brightness gap (0,24 vs 0,46) is that artefact and is not reported.
- de (corrected): Auf Shorts-Thumbnails steht kaum Text: Mehr als die Hälfte hat gar keinen, bei langen Videos ist es gut ein Viertel.
- verdict: WEAKENED: text part holds (smaller text area in 32 of 32 channels, median 6,1x); the face clause breaks, Shorts have fewer faces in 23 of 32 channels (median −18 points)

Mine: text coverage 0,023 vs 0,161, no text 0,553 vs 0,276, face 0,516 vs 0,544 pooled, all exact. sql/v33_shorts_text.sql.
Within channel (>= 30 of each): Shorts less text in 32 of 32, median ratio 6,1; fewer faces in 23 of 32, median −0,18. Dropped 'genauso oft ein Gesicht'. The black-bar geometry still shrinks the text area, so the no-text share is the safer number.

<!-- D136 D-language -->
### The ähm champion
- fact: SmartHütte puts an "äh" or "ähm" in every 76th word and Marc testet... in every 79th, while TechLicious has exactly one in 135 208 words.
- de: Bei Marc testet ist jedes 79. Wort ein „äh“, bei TechLicious kommt auf 135.000 Wörter ein einziges.
- number: SmartHütte 10 552 (13,18 per 1 000), Marc testet... 4 743 (12,61), TechLicious 1 | n: 36 channels with >= 100 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/13_aehm_champion.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: whether the ASR writes hesitations at all differs by caption version and by edited vs raw audio; the low end is mostly that. The second query lists each channel's top word from the brief's filler list (äh/ähm leads in 19 channels, "eigentlich" in 11, "halt" in 8, "genau" in 7, "quasi" in 2).
- de (corrected): Bei SmartHütte ist jedes 77. Wort ein „äh“, bei Marc testet... jedes 79., und bei TechLicious kommt auf 135.000 Wörter ein einziges.
- verdict: SURVIVES

Mine (36 channels with >= 100 000 words): SmartHütte 10 405 (13,04 per 1 000), Marc testet... 4 735 (12,65), TechLicious 1 in 135 007. sql/v44_aehm_champion.sql (note: DuckDB's \b is ASCII-only and silently misses 'äh'; use explicit edges).
The champion is SmartHütte; the old de line named only Marc testet..., which a listener would hear as the record.

<!-- E140 E-sponsors -->
### 10 % is the standard discount
- fact: 10 % is the most common discount, both in the description codes (263 of 702 LLM-subset videos with a percentage, on 22 channels) and spoken as "<n> % Rabatt" in transcripts (66 videos, ahead of 20 % with 40).
- de: Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl.
- number: 10 %: 263 videos (descriptions), 66 videos (spoken) | n: 702 / 5 074 LLM videos, all transcripts | window: all
- source: analysis_llm_video (description.affiliateOrDiscountCodes), transcript_segments | sql: sql/06_code_percentages.py | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Percentages in the code field include store sales (50 %, 60 % deals) that are not creator codes.
- verdict: SURVIVES

Mine: LLM affiliateOrDiscountCodes 263 of 702 videos with a percentage, 22 channels; spoken '<n> % Rabatt' 10 % in 66 videos, 20 % in 40. sql/v34_discount_pct.py.
Second angle without the LLM subset: percentages on description lines mentioning code/rabatt/gutschein/spar, 10 % in 958 of 1 780 videos, then 5 % (218). Stronger than the block's number.

<!-- F144 F-replayed -->
### Most "first 30 seconds" peaks are just the first marker
- fact: 17,7 % of long-form videos peak in the first 30 s, but 76 % of those are marker 0, the opening seconds. Channels differ a lot: Spiel und Zeug 32 %, simon42 2,2 %, five channels 0 %. WeLoveTech's 45 % is the one case where the early peak is not the start.
- de: Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135.
- number: 292 of 1 652 (17,7 %), 222 of them marker 0; Spiel und Zeug 0,325 (n 428), simon42 0,022 (n 135) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/08_peak_first30s.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A high marker 0 may mean "people start here and leave" rather than "replay"; YouTube does not document how the curve is built.
- number (corrected): with premieres kept: 311 of 1 833 (17,0 %), 240 of them marker 0; Spiel und Zeug 0,325 (n 431), simon42 0,022 (n 135), WeLoveTech 0,347 (n 170, none at marker 0)
- verdict: SURVIVES

Mine: first score-1 marker starting before 30 s. Without was_livestream: 292 of 1 652, 222 marker 0 (exact). Keeping premieres changes WeLoveTech most, because 102 of its 105 recent uploads carry the flag. sql/v35_peak_first30s.sql.

<!-- H148 H-durations -->
### 156 days of video, nonstop
- fact: The corpus holds 3.737,7 hours of video with a known duration, 155,7 days nonstop; Tipps, Tests & News alone has 331,3 hours (13,8 days, 8,9 % of the total).
- de: Wer alle Videos der Nische am Stück schauen will, sitzt gut fünf Monate davor, allein für Tipps, Tests & News fast zwei Wochen.
- number: 3.737,7 h = 155,7 days; 331,3 h for Tipps, Tests & News | n: 15.383 videos with duration | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/03_total_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 0 = 6
- caveat: Excludes most Shorts (no duration, at most 346 h more), and the archive covers only what the channels still have online.
- verdict: SURVIVES

Mine: sum of duration_s over 15 383 videos, 7 827 NULL (all Shorts). Includes 418,7 h of streams over 1 h. sql/v36_total_hours.sql.

<!-- I152 I-history -->
### Matter was talked about 14 months before it had its name
- fact: smartrev mentioned the "Connected Home over IP" alliance on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" in 2020; the first title with the new name "Matter" is Spiel und Zeug's "Ist Matter das Ende von HomeKit, Alexa Smarthome und Google Home?" on 2021-05-15 (uJhkq9wUrkE), followed by smartrev four days later.
- de: Über Matter haben die Kanäle schon im März 2020 geredet, nur hieß es da noch Connected Home over IP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.
- number: 2020-03-01 vs 2021-05-15 (440 days) | n: 623 Matter titles | window: all
- source: transcript_segments, videos | sql: sql/07_matter_before_matter.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: the rename date (May 2021) is outside knowledge; transcripts cover under half of the 2020 videos (419 of 981).
- fact (corrected): smartrev talked about the new smart-home alliance on 2019-12-24 (UfbNaRbzBoA, "Rückblick / SmarthomeAllianz", around 600 s: Zigbee Alliance, Amazon, Google, an open IP-based protocol), named "Connected Home over IP" on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" from May 2020; the first title with "Matter" is Spiel und Zeug's on 2021-05-15 (uJhkq9wUrkE), smartrev four days later.
- de (corrected): Über Matter haben die Kanäle schon im Dezember 2019 geredet, nur hieß es da noch Smarthome-Allianz oder Projekt CHIP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.
- verdict: WEAKENED: earliest mention is 2019-12-24, not 2020-03-01; 508 days (about 17 months) before the first Matter title

Searched transcripts 2019-12 to 2021-05 for the alliance terms: smartrev 2019-12-24 discusses the alliance in a video titled 'SmarthomeAllianz'; Spiel und Zeug says 'project chip' on 2020-05-04 and 2020-06-24. First Matter title 2021-05-15, also in video_titles history. sql/v37_matter_before.sql.
Earlier 'matter' hits (2019–2021) are the German adjective.

<!-- J156 J-comments -->
### haus:automation's commenters write essays
- fact: Comments under haus:automation average 47.2 words, against 21.7 under Steuer dein Leben and 23.5 under CTech&Media.
- de: Wer bei haus:automation kommentiert, schreibt im Schnitt 47 Wörter, also mehr als doppelt so viel wie bei Steuer dein Leben.
- number: 47,2 vs 21,7 words | n: 16 channels with ≥ 1,000 analysed comments (2,333 comments on 44 videos for haus:automation) | window: per-video analyses, mostly May to June 2026
- source: analysis_comments_video (avgLength, commentCount) | sql: sql/13_comment_length.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Older per-video subset, and creator replies are included in the average.
- de (corrected): Wer bei haus:automation kommentiert, schreibt im Schnitt 47 Wörter, bei Steuer dein Leben sind es 22.
- score (corrected): 5 (was 6)
- verdict: WEAKENED: 47,2 is the comment-weighted mean; by per-video median haus:automation (35,8) is behind smart home & more (38,5) and simon42 (36,1)

Mine: comment-weighted avgLength (words, per the web UI's 'W' label) haus:automation 47,2 on 2 333 comments in 44 videos, Alex Kly 43,4, Steuer dein Leben 21,7. sql/v38_comment_length.sql.
Per-video medians reorder the top; creator replies are inside the average and haus:automation answers 64 times per 100 comments. Old per-video subset (2 007 videos). Robustness 1 → 0.

<!-- K160 K-network -->
### Home Assistant is on 44 of 47 brand maps (from the audit, refreshed)
- fact: Home Assistant is a node on 44 of the 47 per-channel brand maps (missing only at TechLicious, FERNBEDIENT and SmarterAtHome) and is the most connected brand on 29 of the 46 maps that have edges; next is Alexa with 6.
- de: Home Assistant taucht auf 44 von 47 Marken-Karten auf und ist bei 29 Kanälen die Marke, um die sich alles dreht.
- number: 44 / 47; 29 / 46 | n: 47 brand maps | window: all transcripts
- source: analysis_network (scope brands:<channel>) | sql: analysis/funfacts-2026-10-18/K-network/sql/09_brand_maps.sql, analysis/funfacts-2026-10-18/K-network/sql/10_brand_most_central.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Known direction (Home Assistant dominance is an audit finding); the brand lexicon is curated, so brands outside it cannot compete.
- verdict: SURVIVES

Mine: Home Assistant missing on FERNBEDIENT, SmarterAtHome, TechLicious; top weighted degree on 29 of 46 maps with edges (Alexa 6); by plain degree 28. sql/v39_brand_maps.py.

<!-- L164 L-music-posts -->
### "Friendships" is the niche's shared song
- fact: Of 161 credited tracks only four appear on more than one channel, and "Friendships" by Pascal Letoublon is the only one on more than two: six channels used it in 11 Shorts between 2021 and 2025.
- de: Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen.
- number: 6 channels, 11 videos; 4 of 161 tracks on ≥ 2 channels | n: 161 distinct tracks, 263 videos | window: videos published 2021-11-25 to 2025-06-10, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/07_track_across_channels.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Track identity is matched on title plus artist text; a remix with a different title would count separately.
- verdict: SURVIVES

Mine: 162 distinct title+artist pairs (161 in the block, case), 4 on two or more channels, only Friendships on more than two; same result matching on title alone. sql/v40_shared_track.sql.
Only among the 281 videos whose music credit we captured.

<!-- M168 M-scale -->
### The subtitles hold 22,8 million words, 63 days of reading
- fact: The 13 321 usable transcripts contain 22 779 510 words; read at 250 words a minute without a break that is 63,3 days.
- de: In den Untertiteln stecken fast 23 Mio. Wörter, wer das ohne Pause lesen wollte, wäre gut zwei Monate beschäftigt.
- number: 22 779 510 words; 63,3 days at 250 wpm; 3 691 576 caption segments | n: 13 321 transcripts | window: all
- source: analysis_video, transcript_segments | sql: sql/13_transcript_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: 12 711 of 13 321 transcripts are auto captions, so word counts inherit ASR errors; 250 wpm is an assumed reading speed.
- verdict: SURVIVES

Mine: sum of tokenCount 22 779 510 over 13 321 analyses; whitespace split of the segments gives 22 937 585. 3 691 576 segments. sql/v41_transcript_words.sql.

<!-- O172 O-what-works -->
### Nothing we measured predicts likes per view within a channel
- fact: For likes per view at 72 h, none of 26 features passes the rule across the 14 channels; the most consistent, text words on the thumbnail, is + in 10 and − in 4 channels with a pooled correlation of +0,08 (p 0,09).
- de: Ob ein Video im Verhältnis viele Likes bekommt, lässt sich innerhalb eines Kanals weder am Titel, am Thumbnail, an der Länge noch an der Uhrzeit ablesen.
- number: 0 of 26 features pass; median likes per 100 views at 72 h 4,08 (before 24.08.) and 1,91 (after) | n: 491 videos with likes, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_titles, video_descriptions, video_ad_segments | sql: analysis/funfacts-2026-10-18/O-what-works/sql/07_likes_per_view_scan.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Likes start in June and likes NULL rows are dropped (16 videos). The pre/post halving of likes per view is the known 24.08. counting change (refreshed), not a finding here.
- de (corrected): Ob ein Video im Verhältnis viele Likes bekommt, lässt sich innerhalb eines Kanals weder am Titel, an der Länge noch an der Uhrzeit ablesen.
- score (corrected): 5 (was 6)
- verdict: WEAKENED: low power (n 491 / 14 channels); in my sample thumbnail text words is + in 10 of 11 channels with pooled within-channel p 0,04

Own test (long-form, 72 h value within 6 h, first poll <= 3 h, outcome percentile within channel and side, 338 videos, 11 channels): duration, title length, brightness flat; hour + in 8 of 11 (p 0,11); thumbnail text words + in 10 of 11, p 0,04; views at 72 h −0,13 (p 0,02). sql/v42_likes_per_view_within.py.
Explorer's scan had text words at + 10 / − 4, p 0,09, so the result hinges on the sample. Dropped 'am Thumbnail'. Robustness 2 → 1.

<!-- F176 F-replayed -->
### What is said at the 50 sharpest peaks: the product name
- fact: Of the 50 peaks with the lowest median score (sharpest spikes; videos with transcript, no Shorts), 25 fall on the moment the product is named or introduced, 15 on a demo or tutorial step, 2 on a sponsor read, 1 on a crash story, 7 other; 2 mention a price. 26 of the 50 are WeLoveTech, 22 of those are product reveals at a median of 11 s. Without WeLoveTech, demo and tutorial steps lead (11 of 24).
- de: Bei den schärfsten Spitzen wird meistens gerade gesagt, welches Gerät heute getestet wird, erst danach kommen Vorführungen und Anleitungsschritte.
- number: reveal 25 (50 %), demo 15 (30 %), other 7 (14 %), sponsor 2 (4 %), fail 1 (2 %); price mentioned 2 (4 %) | n: 50 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/04_top50_peak_words.py (coding in sql/04_top50_codes.csv) | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5
- caveat: Hand coding of ASR text by one coder; half the list is one channel, so this is mostly the WeLoveTech candidate again. Returned because the brief asked for it.
- de (corrected): Bei den schärfsten Spitzen sieht man meistens gerade eine Vorführung oder einen Anleitungsschritt, nur bei WeLoveTech ist es der Moment, in dem das Gerät des Tages genannt wird.
- score (corrected): 4 (was 5)
- verdict: WEAKENED: 22 of the 25 'product reveal' peaks are WeLoveTech at 8–15 s; outside WeLoveTech demos lead (11 of 24)

Re-ran the selection (50 lowest median marker score, long-form with transcript): same 50, 26 WeLoveTech. Spot-checked six WeLoveTech peaks: the marker text is the greeting plus the product name. sql/v43_top50_spotcheck.sql.
WeLoveTech's peak is at marker 1 or 2 in 54 of its 170 long-form videos with a heatmap, so it is a fixed position, not a content moment found per video. The 'Name des Geräts' reading cannot be separated from 'viewers start here'. Hand coding not re-done.

## Summary

| id | fact title | explorer score | verdict | corrected score | note |
|---|---|---|---|---|---|
| J004 | WeLoveTech answers more often than its viewers comment | 10 | SURVIVES | 10 | numbers exact; de line said viewers wrote only 12.348 comments, they also wrote 12.273 replies |
| C008 | Daniel Klozbücher put his face on the thumbnail from June 2025 | 9 | SURVIVES | 9 | recount exact (0,149 → 0,915); de softened, the detector does not know whose face it is |
| F012 | Nobody wants the last five percent | 9 | SURVIVES | 9 | same shape with premieres kept: last 5 % 0,085 vs mean 0,227, peak in last tenth 2,4 % |
| H016 | Videos jump over the 8-minute mid-roll line | 9 | SURVIVES | 9 | 288 vs 157 with premieres kept, 7:00–7:29 has 200 so the dip sits right under 8:00; de wording fixed |
| A020 | simon42 climbed from fifth to third | 8 | SURVIVES | 8 | daily maxima confirm 208.000 → 269.000 and the two overtakes |
| B024 | Only two titles were ever used twice by accident | 8 | SURVIVES | 8 | 7 shared titles, 2 accidental confirmed; de said 'zwei Kanäle', it is two pairs |
| C028 | Most "duplicate" thumbnails are just the black bars of Shorts | 8 | SURVIVES | 8 | 72 % confirmed; the 'most common hash' clause is wrong (00fb1b1f1868e000, 79 Tipps, Tests & News videos) |
| D032 | "Alexa, Kamera aus" | 8 | SURVIVES | 8 | 469 of 527 exact; 2026 115 of 121 |
| E036 | c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle | 8 | SURVIVES | 8 | 78,1 % / 75 s vs 8,3 % / 361 s exact; per video 81 % vs 10 % |
| G040 | CTech&Media: eleven years at 16:30 on Wednesdays, now 10:00 on Sundays | 8 | WEAKENED | 7 | the 16:30 and Sunday 10:00 numbers hold, 'eleven years on Wednesdays at 16:30' does not |
| I044 | "KI" went from rare to every 1,800 spoken words, in every channel | 8 | SURVIVES | 8 | 562 per million in 2026 and 28 of 28 channels up confirmed; 2021 rate is every ~110.000 words with my tokeniser |
| J048 | simon42's comment section is signed "Beste Grüße und bis ..." | 8 | WEAKENED | 7 | superlative wrong; that the creator writes it is inferred, not shown |
| K052 | The biggest channel has the most isolated audience | 8 | SURVIVES | 8 | 4,3 % (232 / 5.439) exact; de line read as 'any other channel at all', it is the best single channel |
| L056 | T-Flow Smart Home has a sound logo | 8 | SURVIVES | 8 | 38 credits, all T-Flow, 38 of 45 polled long-form; 38 of 264 credited videos |
| M060 | The collector asks half as often per video as it did in July | 8 | SURVIVES | 8 | 7,0 → 3,7 and warm every 7,2 h exact; the de line's reason is not supported, polls per day fell 36 % while videos rose 20 % |
| A064 | Half-life: 17 hours at Marc testet..., five days at WeLoveTech | 7 | SURVIVES | 7 | 16,8 h (n 18) vs 124,5 h (n 46) reproduced with my own interpolation |
| A068 | Late surges with almost no likes | 7 | SURVIVES | 7 | same nine videos and 846.604 views; I count 55 likes (53 in the block) |
| B072 | The YouTube cliché "Ich habe X getestet" barely exists here | 7 | SURVIVES | 7 | 6 vs 1.112 exact |
| D076 | Everyone got faster | 7 | WEAKENED | 6 | direction holds, 'fast alle' is too strong, ASR quality over the years cannot be ruled out |
| D080 | Smart Home Nerd talks like print | 7 | SURVIVES | 7 | jedoch 103 (2,29 vs 0,03 per 1.000) exact; zero 'äh' is not unique (Meine smarte Welt also 0) |
| E084 | Jan Pörtner's descriptions carry 56 links each | 7 | SURVIVES | 7 | median 56 (n 191), record 79 on elPoCEJrubI exact |
| G088 | Sunday channels and weekday channels | 7 | SURVIVES | 7 | 43,3 % vs 1,8 % (9/487) exact |
| G092 | pixeledi publishes at 07:22 | 7 | SURVIVES | 7 | 364 Shorts at 07:22 Berlin, 266 of 1.441 in 2026, most-used clock minute of any channel |
| H096 | Longer videos get more views, in 34 of 35 channels | 7 | WEAKENED | 6 | direction holds, 'kein einziger Kanal zeigt das Gegenteil' is too strong |
| I100 | Home Assistant in titles peaked in 2024 | 7 | SURVIVES | 7 | 26,1 % → 20,8 %, 11 of 14 and 1.098 → 822 per million reproduced |
| I104 | SmartHütte has more videos than subscribers | 7 | SURVIVES | 7 | 18 subscribers, 38 videos, 91,4 h; simon42 670,8 per video |
| J108 | At IT-ION, a third of the comments are questions | 7 | WEAKENED | 6 | raw numbers exact; both comparisons are inflated by creator replies in the denominator of other channels |
| K112 | On the word map, balcony solar is a bigger topic than Home Assistant | 7 | SURVIVES | 7 | 99 vs 93 words confirmed from the map; robustness 0 as stated |
| L116 | The biggest channels are silent in the Posts tab | 7 | SURVIVES | 7 | 3 posts, newest 'vor 5 Jahren'; c't 3003 and appgefahren 0 |
| L120 | YouTube's preview frames come on a fixed clock | 7 | SURVIVES | 7 | 1/2/5/10 s steps confirmed; 1 396 videos, 197 930 frames (block: 197 607) |
| M124 | Transcripts are 0,4 % of the rows but 36 % of the bytes | 7 | SURVIVES | 7 | 6.297.579 rows, transcripts 346,8 MB (35,9 %) exact |
| M128 | Seven descriptions hit YouTube's 5 000-character wall, five from WeLoveTech | 7 | SURVIVES | 7 | 7 descriptions at exactly 5.000 characters, 5 WeLoveTech |
| C132 | Shorts thumbnails have almost no text | 6 | WEAKENED | 6 | pooled face equality is channel mix |
| D136 | The ähm champion | 6 | SURVIVES | 6 | SmartHütte every 77th word, Marc testet... every 79th, TechLicious 1 in 135.007 |
| E140 | 10 % is the standard discount | 6 | SURVIVES | 6 | 10 % leads in the LLM code field (263 of 702), raw descriptions (958 of 1.780) and speech (66) |
| F144 | Most "first 30 seconds" peaks are just the first marker | 6 | SURVIVES | 6 | Spiel und Zeug 32,5 % vs simon42 3 of 135 hold; WeLoveTech is 35 % (n 170), not 45 %, once premieres are kept |
| H148 | 156 days of video, nonstop | 6 | SURVIVES | 6 | 3.737,7 h = 155,7 days; Tipps, Tests & News 331,3 h (8,9 %) |
| I152 | Matter was talked about 14 months before it had its name | 6 | WEAKENED | 6 | the fact gets stronger, but the date in the block is wrong |
| J156 | haus:automation's commenters write essays | 6 | WEAKENED | 5 | the gap to Steuer dein Leben holds, 'longest comments' does not |
| K160 | Home Assistant is on 44 of 47 brand maps (from the audit, refreshed) | 6 | SURVIVES | 6 | 44 of 47 maps, most connected on 29 of 46 |
| L164 | "Friendships" is the niche's shared song | 6 | SURVIVES | 6 | Friendships on 6 channels, 11 Shorts; 4 tracks on >= 2 channels |
| M168 | The subtitles hold 22,8 million words, 63 days of reading | 6 | SURVIVES | 6 | 22.779.510 tokens, 63,3 days at 250 wpm |
| O172 | Nothing we measured predicts likes per view within a channel | 6 | WEAKENED | 5 | the null is not robust for the thumbnail clause |
| F176 | What is said at the 50 sharpest peaks: the product name | 5 | WEAKENED | 4 | one channel's intro timing, and a peak 10 s in may be where viewing starts, not a replay |
