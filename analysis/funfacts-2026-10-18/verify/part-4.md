# Verification part 4 (44 facts)

<!-- J004 J-comments -->
### WeLoveTech answers more often than its viewers comment
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech stehen 21.361 Antworten des Kanals, aber nur 12.348 Kommentare von Zuschauern. Der Kanal schreibt also fast doppelt so viel wie sein Publikum, bei c't 3003 sind es 4 Antworten auf 100 Kommentare.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Only fetched replies are counted, and the creator is identified by authorIsCreator. If reply fetching was incomplete, the true ratio would be higher, not lower.
- verdict:

<!-- C008 C-thumbnails -->
### Daniel Klozbücher put his face on the thumbnail from June 2025
- fact: Daniel Klozbücher / IT-ION GmbH showed a face on 15 % of its long-form thumbnails up to 6 June 2025 (n = 530) and on 92 % from 10 June 2025 (n = 59); at 1280 px only, 15 % → 87 %. The same scan finds SmartHome yourself 11 % → 89 % (March 2020), appgefahren 30 % → 98 % (January 2026) and Techpool 66 % → 37 % (September 2021).
- de: Daniel Klozbücher hat seit 2010 fast nie sein Gesicht aufs Thumbnail gesetzt, und seit Juni 2025 ist es auf neun von zehn Thumbnails zu sehen.
- number: 0,149 → 0,915 (1280 px: 0,150 → 0,865); 40 uploads before vs 40 after: 0,150 → 0,875 | n: 530 / 59 | window: 2010-06-03 to 2026-10-15, split 2025-06-10
- source: thumbnail_features, videos, channels | sql: sql/02_face_switch.sql, sql/02_face_switch_scan.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The split date is where a scan found the biggest jump in a 60-upload window, so the date is chosen to fit. The size of the jump is not in doubt.
- verdict:

<!-- F012 F-replayed -->
### Nobody wants the last five percent
- fact: Averaged over 1 652 long-form videos, the replay curve is a hump: the middle (45 to 55 % of runtime) scores 0,26, the last 5 % scores 0,08, about a third of the video's average (0,22). Only 41 videos (2,5 %) have their peak in the last tenth, where a random peak would land 10 % of the time.
- de: Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,5 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.
- number: last 5 % 0,083 vs mean 0,222 (ratio 0,37), middle 0,263; peak in last 10 %: 41 of 1 652 (2,5 %) | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/05_average_curve.sql, sql/06_peak_in_last10.sql | figure: figures/mit-hinweisen/durchschnittskurve.png, figures/ohne-hinweise/durchschnittskurve.png (data figures/durchschnittskurve.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Scores are relative to each video's own peak, so the curve shows where people watch relative to the hotspot, not absolute retention. Equal-channel weighting gives the same shape (0,32 middle, 0,09 last 5 %).
- verdict:

<!-- H016 H-durations -->
### Videos jump over the 8-minute mid-roll line
- fact: Since 2022, 248 long videos run 8:00–8:29 but only 138 run 7:30–7:59 (1,8x); before 2020 it was the other way round (128 below, 105 above), and 16 of 27 channels have more videos just above 8:00 than just below (5 the other way).
- de: Seit 2022 gibt es fast doppelt so viele Videos mit acht Minuten und ein paar Sekunden wie mit sieben Minuten und ein paar Sekunden, denn ab acht Minuten darf YouTube mitten im Video Werbung schalten.
- number: 248 vs 138 (2022–2026), 105 vs 128 (2008–2019), 16 of 27 channels | n: 7.365 long videos 2022–2026 | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql, sql/02b_figure_midroll_bump.py | figure: figures/mit-hinweisen/midroll-8-minuten.png, figures/ohne-hinweise/midroll-8-minuten.png (data figures/midroll-8-minuten.csv)
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 2 = 9
- caveat: Three channels carry most of the jump (Tipps, Tests & News 7 → 34, Steuer dein Leben 3 → 30, pixeledi Tech Hub 14 → 28); the bump only appears from 2022, not right after YouTube's 2020 change (2020–2021: 61 below, 52 above).
- verdict:

<!-- A020 A-growth -->
### simon42 climbed from fifth to third
- fact: simon42 grew from 208,000 to 269,000 subscribers since 19 June, overtaking WeLoveTech on 4 September and c't 3003 on 4 October, and is now the third-biggest channel in the corpus.
- de: simon42 ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei WeLoveTech und c't 3003 überholt.
- number: 208,000 -> 269,000 (+32.5 % since 06-08: 203,000); overtakes 2026-09-04 and 2026-10-04 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Display rounding; the overtake dates are the first day of a lasting lead in daily maxima.
- verdict:

<!-- B024 B-titles -->
### Only two titles were ever used twice by accident
- fact: 23.210 videos carry 23.072 different titles; only 7 titles appear on two or more channels, and 5 of those are joint uploads of the same collab video on the same day; the two accidental twins are "Wie geht es weiter?" (Spiel und Zeug 2020, Stecker Checker 2024) and "Homeserver von außen erreichbar machen!" (c't 3003 2025, Niels Maseberg 2026).
- de: Unter 23.210 Videos haben nur zwei Kanäle zufällig denselben Titel benutzt, alle anderen Doppelungen sind abgesprochene Gemeinschaftsvideos.
- number: 7 shared titles, 2 accidental | n: 23.210 videos, 47 channels | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: exact match after lowercasing; near-duplicates (one character apart) are not counted.
- verdict:

<!-- C028 C-thumbnails -->
### Most "duplicate" thumbnails are just the black bars of Shorts
- fact: 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts; on 1280 px, 61 % of Shorts hashes have nothing in the outer columns of the 8x8 grid (a bright vertical stripe between black bars) against 0.9 % for long-form, and the most common hash, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts.
- de: Fast drei Viertel der angeblich doppelten Thumbnails sind Shorts. Die Bildsuche sieht dort nur einen hellen Streifen zwischen zwei schwarzen Balken, und deshalb sehen 70 Shorts von 18 Kanälen für sie gleich aus.
- number: 1 473 / 2 037 (0,723); stripe share 0,611 vs 0,009; 70 videos, 18 channels | n: 20 297 | window: all
- source: thumbnail_features, videos | sql: sql/04_shorts_hash_is_black_bars.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 1 visual 1 = 8
- caveat: This explains the audit's "10 % share an exact duplicate" (trap 15). The stripe mask is a heuristic; the Shorts share of the duplicate groups is a plain count.
- verdict:

<!-- D032 D-language -->
### "Alexa, Kamera aus"
- fact: WeLoveTech ends 469 of its 527 long-form videos with transcripts (89 %) by saying "Alexa, Kamera aus", every year since 2018, including the most recent upload on 18 October 2026.
- de: WeLoveTech beendet neun von zehn Videos mit dem Satz „Alexa, Kamera aus“, und zwar seit 2018, insgesamt 469 Mal.
- number: 469 / 527 (89,0 %); 2026: 115 / 121 | n: 527 long-form videos | window: 2018-01-28 to 2026-10-18
- source: analysis_video (closer), videos, channels, transcript_segments | sql: sql/01_alexa_kamera_aus.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: closer is the last ~30 words, so videos where the phrase comes slightly earlier are missed; the true count is if anything higher (514 segments in 497 videos contain "Kamera aus" anywhere).
- verdict:

<!-- E036 E-sponsors -->
### c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle
- fact: 78.1 % of c't 3003's sponsor reads start in the first 10 % of the video (median start 75 s, half of them between 60 and 94 s), against 8.3 % for Spiel und Zeug (median start 361 s, 31 % into the video).
- de: Bei c't 3003 kommt die Werbung fast immer nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- number: c't 3003 78,1 % in first 10 %, median 75 s (n 128 segments); Spiel und Zeug 8,3 %, median 361 s (n 133); all channels 41,8 % / 54,4 % middle / 3,9 % last 10 % (n 285) | n: 285 segments, 257 videos | window: all
- source: ad_segments, videos, channels | sql: sql/04_ad_placement_per_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only two channels have enough SponsorBlock data; "per channel preference" beyond them is n < 15.
- verdict:

<!-- G040 G-rhythm -->
### CTech&Media: eleven years at 16:30 on Wednesdays, now 10:00 on Sundays
- fact: From 2013 to 2023, 255 of CTech&Media's 528 videos went online at exactly 16:30, 285 of them on a Wednesday. Since late 2024 the slot is Sunday 10:00: in 2026, 35 of 41 videos at exactly 10:00 and 40 of 41 on a Sunday. Over the last two years it is the most predictable channel in the set (hour entropy 0.83 bits, next best 1.25).
- de: CTech&Media hat elf Jahre lang mittwochs um halb fünf hochgeladen und kommt heute fast nur noch sonntags um Punkt zehn.
- number: 255/528 at 16:30 (2013–2023); 35/41 at 10:00 and 40/41 Sundays (2026) | n: 679 | window: 2013 to 2026-10-18
- source: videos | sql: sql/04_ctech_1630_to_1000.sql, sql/17_hour_entropy.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The switch took a year (first 10:00 upload 2024-09-29, last 16:30 2025-05-30); "since 2025" is the clean statement.
- verdict:

<!-- I044 I-history -->
### "KI" went from rare to every 1,800 spoken words, in every channel
- fact: Spoken "KI" / "künstliche Intelligenz" rose from 8 per million transcript words in 2021 (once every 119,440 words) to 562 per million in 2026 (once every 1,778 words), and the rate went up from 2024 to 2026 in all 28 channels with at least 20,000 transcribed words in both years (median 49 → 433 per million).
- de: 2021 fiel in den Videos ungefähr alle 119.400 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- number: 8 → 562 per million words; 28 of 28 channels up | n: 13 321 transcripts, 22,9 M words; 28 channels | window: 2018 to 2026-10-18
- source: transcript_segments, videos | sql: sql/02_ki_spoken_rise.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: auto captions; "ki" could rarely be ASR noise (two hits in haus:automation 2016/2017 are), but the 2026 count is 3 074 hits, so noise does not carry it.
- verdict:

<!-- J048 J-comments -->
### simon42's comment section is signed "Beste Grüße und bis ..."
- fact: The most frequent phrase under simon42's videos is "beste grüße" (8,424 times on 322 of 394 videos), next to "für dein feedback" (7,630). These are the sign-offs in the channel's 30,376 replies. Under smart home & more, the most frequent capitalised word in the comments is the first name the creator signs with ("vg tobias" 4,000 times, 4,815 creator replies), and under smarterkram it is "Olli".
- de: Die häufigste Wortgruppe unter den Videos von simon42 ist „Beste Grüße“, über 8.400 Mal. Das schreibt aber nicht das Publikum, sondern Simon selbst, der seine 30.000 Antworten so unterschreibt.
- number: 8.424 / 7.630 / 4.000 | n: 3 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topBrandPhrases, topEntities, creatorReplies) | sql: sql/02_signoff_fingerprint.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: That these phrases are the creator's is inferred: each count is below the creator's reply count and appears on almost every video. The raw texts are not in the snapshot.
- verdict:

<!-- K052 K-network -->
### The biggest channel has the most isolated audience
- fact: Tipps, Tests & News has the most subscribers of all 47 channels (437,000) but at most 4.3 % of its 5,439 commenters also commented on any single other channel (c't 3003, 232 people), the lowest share of all; at the other end, 60.5 % of T-Flow Smart Home's commenters also commented at simon42; it also has only 1.2 % commenters per subscriber and 4.9 comments per video, against 235 at c't 3003.
- de: Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber von seinen Kommentierenden tauchen höchstens 4,3 % bei irgendeinem anderen Kanal wieder auf.
- number: 4.3 % (232 / 5,439); 60.5 % (838 / 1,384) for T-Flow Smart Home at simon42; 0.0124 commenters per subscriber; 4.9 comments per video | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes + edges) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Comment coverage is uneven per channel (908 of 2,301 Tipps videos have any collected comment); the share is about the people we saw commenting, and a news-style audience that comments rarely will look isolated for that reason alone.
- verdict:

<!-- L056 L-music-posts -->
### T-Flow Smart Home has a sound logo
- fact: The most credited track in the corpus is "Charm" by Anno Domini Beats, and all 38 credits belong to T-Flow Smart Home: 38 of its 45 covered long-form videos since 26 April 2026 carry it, none of its 96 covered Shorts do, which makes it one in seven of all 263 videos with a music credit.
- de: Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.
- number: 38 of 45 long-form videos; 38 of 263 credited videos (14 %) | n: 45 T-Flow long-form videos in the covered subset, 263 credited videos | window: published 2026-04-26 to 2026-10-18, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/05_tflow_charm_sound_logo.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Older T-Flow videos were never re-polled after the music credit was introduced, so we cannot say when "Charm" started; "since April" is the start of our coverage, not of the habit.
- verdict:

<!-- M060 M-scale -->
### The collector asks half as often per video as it did in July
- fact: In July the collector polled each video it touched 7,0 times a day on average; in October it is 3,7, and the warm tier, hourly on paper, gets a poll about every 7,2 hours.
- de: Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober sind es nicht einmal mehr vier Abfragen, weil immer mehr Videos um dieselbe Zeit konkurrieren.
- number: 7,0 (July) to 3,7 (October) polls per video per day; 46 999 to 30 038 polls per day; warm tier median 3,35 polls per day = every 7,2 h | n: 122 clean days; 8 211 warm videos | window: 2026-06-09 to 2026-10-17, without 2026-08-07 to 2026-08-15
- source: video_stats, videos | sql: sql/05_polls_per_video_per_day.sql, sql/05_polls_per_video_per_day_figure.py | figure: figures/mit-hinweisen/polls-per-day.png, figures/ohne-hinweise/polls-per-day.png (data figures/polls-per-day.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: The warm-tier backlog is known from the audit (finding 6, warm tier 90 % mistiered); this is the refreshed number plus the trend. `poll_tier` is the current tier, not the tier at the time of each poll.
- verdict:

<!-- A064 A-growth -->
### Half-life: 17 hours at Marc testet..., five days at WeLoveTech
- fact: The median long-form video of Marc testet... gets half of its 30-day views within 17 hours; at WeLoveTech it takes 124 hours (more than five days), the slowest of 23 channels.
- de: Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei WeLoveTech dauert das mehr als fünf Tage.
- number: 16.8 h (n=18) vs 124.4 h (n=48); WeLoveTech is slowest both before (170 h, n=14) and after 24 Aug (106 h, n=20) | n: 468 long-form videos, 23 channels with >= 8 | window: published 2026-06-08 to 2026-09-18, 30 days each
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Marc testet... has only 3 qualifying videos after 24 Aug (20 h); its rank rests on the pre-August videos.
- verdict:

<!-- A068 A-growth -->
### Late surges with almost no likes
- fact: Nine long-form videos had a late 7-day surge (at least 10,000 views, at least two weeks after upload) with under 0.5 likes per 1,000 new views: together 846,604 views and 53 likes. Six of the nine are about home batteries or power tariffs (Anker SOLIX twice, Zendure SolarFlow 2400 Pro twice in the same week on Marc testet... and Smart-Live, Sigenergy, a dynamic tariff).
- de: Neun Videos haben Wochen nach dem Upload plötzlich zusammen 846.604 Aufrufe bekommen, aber nur 53 Likes, und sechs davon handeln von Stromspeichern oder Stromtarifen.
- number: 9 videos, 846,604 views, 53 likes; the other 7 long-form late surges got 2,429 likes on 222,916 views | n: 16 long-form late surges | window: 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/13_silent_surges_list.sql, sql/12_surge_without_likes.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: The 0.5-per-1,000 and 10,000-view thresholds are a choice; "likes lag views" is a known mechanism (audit #11). Traffic source is not public, so no claim about where the views came from. The Zendure timing (26/27 Jun on two channels) is a coincidence in the data, not an explanation.
- verdict:

<!-- B072 B-titles -->
### The YouTube cliché "Ich habe X getestet" barely exists here
- fact: "im Test" is in 1.112 titles across 35 channels, but the pattern "Ich habe ... getestet" appears in just 6 of 23.210 titles, and "Ich" at all in 2,7 %.
- de: Der typische YouTube-Titel "Ich habe X getestet" kommt in über 23.000 Videos nur sechsmal vor, hier heißt es fast immer nüchtern "im Test".
- number: 6 vs 1.112 | n: 23.210 | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/04_templates.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: regex-based; "Ich hab ... getestet" or "getestet: ..." variants are not counted ("getestet" alone: 82 titles).
- verdict:

<!-- D076 D-language -->
### Everyone got faster
- fact: 25 of 27 creators with at least four years of transcripts talk faster in their latest year than in their first, by a median 15 %; appgefahren went from 116 to 170 words per minute (+47 %), Techpool from 177 to 217.
- de: Fast alle Kanäle reden heute schneller als am Anfang, im Schnitt um 15 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert.
- number: 25 / 27 faster, median +15,0 %; appgefahren 2010 → 2026 +46,5 %; Techpool 2020 → 2026 +22,8 % | n: 27 channels, >= 8 videos per end year | window: 2009 to 2026
- source: analysis_video, transcripts, videos, channels | sql: sql/05_talking_faster_over_time.sql, sql/05b_faster_within_old_asr.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: words per minute also rise with tighter editing (fewer pauses), which is part of the story; YouTube's ASR changed in 2025 (punctuation). Within the old, unpunctuated ASR only, the within-channel trend is still +1,4 wpm per year (OLS with channel fixed effects, sql/05b_faster_within_old_asr.py), so it is not the ASR switch. One of the 25 (Smart Home Nerd) is flat at +0,0 %.
- verdict:

<!-- D080 D-language -->
### Smart Home Nerd talks like print
- fact: Smart Home Nerd says "jedoch" 75 times as often as the rest of the corpus (2,27 vs 0,03 per 1 000 words) and "zudem" 43 times as often, and not a single "äh" or "ähm" in 45 286 words.
- de: Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt wie vorgelesen.
- number: jedoch 103 (2,27 vs 0,030 per 1 000), zudem 59 (1,30 vs 0,030), äh/ähm 0 | n: 63 videos, 45 286 words | window: all
- source: transcript_segments, videos, transcripts, channels | sql: sql/12_written_register.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: auto captions drop many hesitations anyway (TechLicious has 1 in 135 208 words), so the zero alone proves little; the "jedoch/zudem" skew is the solid part. No claim about how the narration is produced.
- verdict:

<!-- E084 E-sponsors -->
### Jan Pörtner's descriptions carry 56 links each
- fact: Jan Pörtner - Smart Home | Heimnetzwerk | Technik has the most links per description (median 56 for long videos, against 6 across all descriptions); his "Jans Netzwerk News #3" holds the record with 79 links in 4 988 characters.
- de: Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79.
- number: median 56 links (n 191 long videos), record 79 (elPoCEJrubI); runner-up Smartzeug median 35 | n: 21 399 descriptions | window: all, current description
- source: video_descriptions, videos, channels | sql: sql/13_description_links.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Counts every http(s) link, affiliate and own-shop links alike; descriptions are capped at 5 000 characters (7 descriptions hit the cap exactly).
- verdict:

<!-- G088 G-rhythm -->
### Sunday channels and weekday channels
- fact: Steuer dein Leben publishes 43.3 % of its videos on a Sunday; c't 3003 publishes 1.8 % (9 of 487), the lowest of the 37 channels with at least 100 videos, followed by Stecker Checker at 2.1 %.
- de: Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, c't 3003 lädt dagegen sonntags so gut wie nie hoch, nur 9 von 487 Videos.
- number: 43,3 % vs 1,8 % (9/487) | n: 37 channels with >= 100 videos | window: all
- source: videos, channels | sql: sql/16_superlatives.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Weekday in Berlin time; Sunday shares for channels with few uploads per week swing with a single schedule change (see CTech&Media).
- verdict:

<!-- G092 G-rhythm -->
### pixeledi publishes at 07:22
- fact: pixeledi Tech Hub has put 364 Shorts online at exactly 07:22, 266 of its 1,441 Shorts in 2026, an odd minute that only a scheduler produces this often. It is the most-used single clock time of any channel in the corpus.
- de: pixeledi Tech Hub hat 364 Shorts auf die Minute genau um 7:22 Uhr veröffentlicht.
- number: 364 (13,1 % of 2.777); 266 of 1.441 Shorts in 2026 | n: 2 777 | window: 2025-07-08 to 2026-10-18
- source: videos | sql: sql/11_odd_minute_schedule.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The time is constant in Berlin time (05:22 UTC in summer), so it is a local schedule. smattex does the same at 07:31 (72 Shorts).
- verdict:

<!-- H096 H-durations -->
### Longer videos get more views, in 34 of 35 channels
- fact: Within channel, longer long videos had more views in 34 of 35 channels (Spearman rho > 0, significant in 21, significantly negative in none, median rho 0,20), and the result holds after controlling for video age.
- de: In 34 von 35 Kanälen gilt: Je länger das Video, desto mehr Aufrufe hat es, kein einziger Kanal zeigt das Gegenteil.
- number: 34 of 35 channels, median rho 0,20 (partial for age 0,20) | n: 5.481 long videos published 2023-01-01 to 2026-03-31 | window: views snapshot 2026-06-15 to 2026-06-22
- source: videos, channels, video_stats | sql: sql/05_duration_vs_views_spearman.py | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 0 = 7
- caveat: Correlation, not cause: long videos tend to be the big tests and tutorials; views are from the last week the cold tier was polled, before 24 August, so the post-August counting is not covered.
- verdict:

<!-- I100 I-history -->
### Home Assistant in titles peaked in 2024
- fact: The share of long-form titles naming Home Assistant rose to 26.1 % in 2024 and fell to 20.7 % in 2026; of the 14 channels that named it in at least 25 % of their 2024 long-form titles, 11 name it less often in 2026 (e.g. Alex Kly 68.8 % → 6.1 %), and in speech it fell from 1,098 to 822 mentions per million words.
- de: Home Assistant stand 2024 in mehr als jedem vierten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel.
- number: 26,1 % → 20,7 % long-form; 11 of 14; 1 098 → 822 per million words | n: 23 210 titles, 14 channels | window: 2019 to 2026-10-18 (2026 partial)
- source: videos, transcript_segments | sql: sql/03_home_assistant_title_retreat.py, sql/05_spoken_terms_by_year.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: may be title style (the topic is implied on a Home Assistant channel), not less Home Assistant content; including Shorts the pooled drop (27,1 % → 10,7 %) is mostly Shorts and should not be quoted. Refreshes audit finding 20 from the other side.
- verdict:

<!-- I104 I-history -->
### SmartHütte has more videos than subscribers
- fact: SmartHütte has 38 videos and 18 subscribers, 0.5 subscribers per video, while its 38 videos add up to 91.4 hours; the other end is simon42 with 269,000 subscribers for 401 videos (671 per video).
- de: SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten.
- number: 18 subs / 38 videos / 91,4 h; simon42 670,8 per video | n: 47 channels | window: channel_stats latest row, 2026-10-18
- source: channel_stats, videos | sql: sql/11_subs_per_video.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: subscriber counts are display-rounded by YouTube; SmartHütte started in February 2026, so "per video" is unfair to young channels.
- verdict:

<!-- J108 J-comments -->
### At IT-ION, a third of the comments are questions
- fact: Daniel Klozbücher / IT-ION GmbH has the highest question share (33.8 % of comments contain "?") and 7.5 how-to phrases per 100 comments, 3.2 times the median channel (2.36). The channel itself answers only 9.5 times per 100 top-level comments.
- de: Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen dreimal so oft vor wie beim typischen Kanal.
- number: 33,8 %; 7,5 vs 2,36 per 100 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (questionRate, intentsRatePer100.howToQuestion) | sql: sql/07_questions_howto.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Question share is "contains a question mark". Channels where the creator replies a lot have their share diluted by the creator's replies.
- verdict:

<!-- K112 K-network -->
### On the word map, balcony solar is a bigger topic than Home Assistant
- fact: The largest of the 45 communities on the keyword map is "PV · DELTA · PowerStream" (balcony solar, EcoFlow, Wechselrichter) with 99 words, ahead of "Home Assistant · Assistant · Home" with 93, although "Home Assistant" itself appears in 25,010 documents and "PV" in 4,438.
- de: Auf unserer Wörter-Karte ist das größte Themengebiet nicht Home Assistant, sondern Balkonkraftwerk und Speicher, mit 99 Wörtern gegen 93.
- number: 99 vs 93 words; 25,010 vs 4,438 documents | n: 1,649 words, 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cohorts, terms, n) | sql: analysis/funfacts-2026-10-18/K-network/sql/04_keyword_largest_community.sql | figure: none
- score: surprise 2 concreteness 2 robustness 0 tellability 2 visual 1 = 7
- caveat: Community sizes come from Louvain at resolution 4 on a pruned backbone; a margin of 6 words can flip on the next rebuild. It says how many distinct words the topic has, not how often it is talked about.
- verdict:

<!-- L116 L-music-posts -->
### The biggest channels are silent in the Posts tab
- fact: Tipps, Tests & News, the largest channel (437 000 subscribers), has three community posts and the newest is "vor 5 Jahren"; c't 3003 (261 000) and appgefahren (2 032 videos) have no post at all.
- de: Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und c't 3003 hat dort noch nie etwas gepostet.
- number: 3 posts, newest "vor 5 Jahren"; 0 posts for c't 3003 and appgefahren | n: 47 channels, 9 with zero rows | window: captured 2026-06-24 to 2026-10-18
- source: channel_posts, channel_stats, channels, videos | sql: sql/02_big_channels_silent_posts.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Zero rows can also mean the hourly posts fetch never succeeded for that channel; Tipps, Tests & News was fetched fine on 2026-10-18, so its "5 years" is solid, the zeros are slightly weaker.
- verdict:

<!-- L120 L-music-posts -->
### YouTube's preview frames come on a fixed clock
- fact: The scrubber preview takes one frame per second for videos up to 2 minutes, every 2 s up to 5 minutes, every 5 s up to about 12 to 15 minutes and every 10 s above, the same on every channel; across 1 394 videos that is 197 607 preview frames.
- de: Wenn man über die Zeitleiste fährt, sieht man bei kurzen Videos jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden.
- number: 1 s / 2 s / 5 s / 10 s steps; 197 607 frames, 18 436 sheets | n: 1 394 long-form videos with a storyboard | window: captured 2026-06-22 to 2026-10-18
- source: video_storyboard, videos | sql: sql/09_storyboard_interval_steps.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Storyboards are fetched only for hot or >100 000-view long-form videos; the 1 s step rests on 6 videos (95 to 120 s), the boundary between 5 s and 10 s overlaps (701 to 900 s).
- verdict:

<!-- M124 M-scale -->
### Transcripts are 0,4 % of the rows but 36 % of the bytes
- fact: The 23 exported tables hold 6 297 579 rows and 966 MB of CSV; video_stats is 78,6 % of all rows, but the biggest file is transcripts with 346,8 MB (35,9 % of the bytes) from only 23 207 rows.
- de: Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten.
- number: 6 297 579 rows; 966 170 940 bytes CSV; video_stats 4 948 131 rows (78,6 %), 236,4 MB; transcripts 23 207 rows (0,4 %), 346,8 MB (35,9 %) | n: 23 tables | window: snapshot 2026-10-18
- source: all tables, data/csv-2026-10-18/*.csv | sql: sql/07_dataset_size.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: CSV size depends on the export format (JSON text, 6-digit timestamps); the DuckDB file is 808 MB. Helper tables (transcript_segments etc.) are not counted.
- verdict:

<!-- M128 M-scale -->
### Seven descriptions hit YouTube's 5 000-character wall, five from WeLoveTech
- fact: The longest description in the corpus is exactly 5 000 characters, YouTube's limit, and seven videos hit it; five of them are WeLoveTech's; the median description has 1 102 characters.
- de: Sieben Videobeschreibungen sind genau 5.000 Zeichen lang, so viel wie YouTube überhaupt erlaubt, und fünf davon kommen von WeLoveTech.
- number: 7 at 5 000 chars (WeLoveTech 5, Smartzeug 1, SmartHütte 1); median 1 102 | n: 22 056 description versions | window: all
- source: video_descriptions, videos, channels | sql: sql/14_description_cap.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The 5 000 limit is from YouTube's documentation, not from our data; that all maxima are exactly 5 000 supports it.
- verdict:

<!-- C132 C-thumbnails -->
### Shorts thumbnails have almost no text
- fact: Text covers 2.3 % of a Shorts thumbnail against 16.1 % for long-form, and 55 % of Shorts thumbnails have no text against 28 %, while faces are almost equally common (52 % vs 54 %).
- de: Auf Shorts-Thumbnails steht fast nie Text, die Textfläche ist siebenmal kleiner als bei langen Videos, aber ein Gesicht ist genauso oft drauf.
- number: text coverage 0,023 vs 0,161; no text 0,553 vs 0,276; face 0,516 vs 0,544 | n: 7 902 Shorts / 12 395 long-form | window: all
- source: thumbnail_features, videos | sql: sql/10_shorts_vs_longform.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Most Shorts thumbnails are a video frame between black bars, so part of the smaller text area is geometry. The brightness gap (0,24 vs 0,46) is that artefact and is not reported.
- verdict:

<!-- D136 D-language -->
### The ähm champion
- fact: SmartHütte puts an "äh" or "ähm" in every 76th word and Marc testet... in every 79th, while TechLicious has exactly one in 135 208 words.
- de: Bei Marc testet ist jedes 79. Wort ein „äh“, bei TechLicious kommt auf 135.000 Wörter ein einziges.
- number: SmartHütte 10 552 (13,18 per 1 000), Marc testet... 4 743 (12,61), TechLicious 1 | n: 36 channels with >= 100 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/13_aehm_champion.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: whether the ASR writes hesitations at all differs by caption version and by edited vs raw audio; the low end is mostly that. The second query lists each channel's top word from the brief's filler list (äh/ähm leads in 19 channels, "eigentlich" in 11, "halt" in 8, "genau" in 7, "quasi" in 2).
- verdict:

<!-- E140 E-sponsors -->
### 10 % is the standard discount
- fact: 10 % is the most common discount, both in the description codes (263 of 702 LLM-subset videos with a percentage, on 22 channels) and spoken as "<n> % Rabatt" in transcripts (66 videos, ahead of 20 % with 40).
- de: Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl.
- number: 10 %: 263 videos (descriptions), 66 videos (spoken) | n: 702 / 5 074 LLM videos, all transcripts | window: all
- source: analysis_llm_video (description.affiliateOrDiscountCodes), transcript_segments | sql: sql/06_code_percentages.py | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Percentages in the code field include store sales (50 %, 60 % deals) that are not creator codes.
- verdict:

<!-- F144 F-replayed -->
### Most "first 30 seconds" peaks are just the first marker
- fact: 17,7 % of long-form videos peak in the first 30 s, but 76 % of those are marker 0, the opening seconds. Channels differ a lot: Spiel und Zeug 32 %, simon42 2,2 %, five channels 0 %. WeLoveTech's 45 % is the one case where the early peak is not the start.
- de: Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135.
- number: 292 of 1 652 (17,7 %), 222 of them marker 0; Spiel und Zeug 0,325 (n 428), simon42 0,022 (n 135) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/08_peak_first30s.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A high marker 0 may mean "people start here and leave" rather than "replay"; YouTube does not document how the curve is built.
- verdict:

<!-- H148 H-durations -->
### 156 days of video, nonstop
- fact: The corpus holds 3.737,7 hours of video with a known duration, 155,7 days nonstop; Tipps, Tests & News alone has 331,3 hours (13,8 days, 8,9 % of the total).
- de: Wer alle Videos der Nische am Stück schauen will, sitzt gut fünf Monate davor, allein für Tipps, Tests & News fast zwei Wochen.
- number: 3.737,7 h = 155,7 days; 331,3 h for Tipps, Tests & News | n: 15.383 videos with duration | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/03_total_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 0 = 6
- caveat: Excludes most Shorts (no duration, at most 346 h more), and the archive covers only what the channels still have online.
- verdict:

<!-- I152 I-history -->
### Matter was talked about 14 months before it had its name
- fact: smartrev mentioned the "Connected Home over IP" alliance on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" in 2020; the first title with the new name "Matter" is Spiel und Zeug's "Ist Matter das Ende von HomeKit, Alexa Smarthome und Google Home?" on 2021-05-15 (uJhkq9wUrkE), followed by smartrev four days later.
- de: Über Matter haben die Kanäle schon im März 2020 geredet, nur hieß es da noch Connected Home over IP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.
- number: 2020-03-01 vs 2021-05-15 (440 days) | n: 623 Matter titles | window: all
- source: transcript_segments, videos | sql: sql/07_matter_before_matter.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: the rename date (May 2021) is outside knowledge; transcripts cover under half of the 2020 videos (419 of 981).
- verdict:

<!-- J156 J-comments -->
### haus:automation's commenters write essays
- fact: Comments under haus:automation average 47.2 words, against 21.7 under Steuer dein Leben and 23.5 under CTech&Media.
- de: Wer bei haus:automation kommentiert, schreibt im Schnitt 47 Wörter, also mehr als doppelt so viel wie bei Steuer dein Leben.
- number: 47,2 vs 21,7 words | n: 16 channels with ≥ 1,000 analysed comments (2,333 comments on 44 videos for haus:automation) | window: per-video analyses, mostly May to June 2026
- source: analysis_comments_video (avgLength, commentCount) | sql: sql/13_comment_length.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Older per-video subset, and creator replies are included in the average.
- verdict:

<!-- K160 K-network -->
### Home Assistant is on 44 of 47 brand maps (from the audit, refreshed)
- fact: Home Assistant is a node on 44 of the 47 per-channel brand maps (missing only at TechLicious, FERNBEDIENT and SmarterAtHome) and is the most connected brand on 29 of the 46 maps that have edges; next is Alexa with 6.
- de: Home Assistant taucht auf 44 von 47 Marken-Karten auf und ist bei 29 Kanälen die Marke, um die sich alles dreht.
- number: 44 / 47; 29 / 46 | n: 47 brand maps | window: all transcripts
- source: analysis_network (scope brands:<channel>) | sql: analysis/funfacts-2026-10-18/K-network/sql/09_brand_maps.sql, analysis/funfacts-2026-10-18/K-network/sql/10_brand_most_central.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Known direction (Home Assistant dominance is an audit finding); the brand lexicon is curated, so brands outside it cannot compete.
- verdict:

<!-- L164 L-music-posts -->
### "Friendships" is the niche's shared song
- fact: Of 161 credited tracks only four appear on more than one channel, and "Friendships" by Pascal Letoublon is the only one on more than two: six channels used it in 11 Shorts between 2021 and 2025.
- de: Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen.
- number: 6 channels, 11 videos; 4 of 161 tracks on ≥ 2 channels | n: 161 distinct tracks, 263 videos | window: videos published 2021-11-25 to 2025-06-10, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/07_track_across_channels.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Track identity is matched on title plus artist text; a remix with a different title would count separately.
- verdict:

<!-- M168 M-scale -->
### The subtitles hold 22,8 million words, 63 days of reading
- fact: The 13 321 usable transcripts contain 22 779 510 words; read at 250 words a minute without a break that is 63,3 days.
- de: In den Untertiteln stecken fast 23 Mio. Wörter, wer das ohne Pause lesen wollte, wäre gut zwei Monate beschäftigt.
- number: 22 779 510 words; 63,3 days at 250 wpm; 3 691 576 caption segments | n: 13 321 transcripts | window: all
- source: analysis_video, transcript_segments | sql: sql/13_transcript_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: 12 711 of 13 321 transcripts are auto captions, so word counts inherit ASR errors; 250 wpm is an assumed reading speed.
- verdict:

<!-- O172 O-what-works -->
### Nothing we measured predicts likes per view within a channel
- fact: For likes per view at 72 h, none of 26 features passes the rule across the 14 channels; the most consistent, text words on the thumbnail, is + in 10 and − in 4 channels with a pooled correlation of +0,08 (p 0,09).
- de: Ob ein Video im Verhältnis viele Likes bekommt, lässt sich innerhalb eines Kanals weder am Titel, am Thumbnail, an der Länge noch an der Uhrzeit ablesen.
- number: 0 of 26 features pass; median likes per 100 views at 72 h 4,08 (before 24.08.) and 1,91 (after) | n: 491 videos with likes, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_titles, video_descriptions, video_ad_segments | sql: analysis/funfacts-2026-10-18/O-what-works/sql/07_likes_per_view_scan.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Likes start in June and likes NULL rows are dropped (16 videos). The pre/post halving of likes per view is the known 24.08. counting change (refreshed), not a finding here.
- verdict:

<!-- F176 F-replayed -->
### What is said at the 50 sharpest peaks: the product name
- fact: Of the 50 peaks with the lowest median score (sharpest spikes; videos with transcript, no Shorts), 25 fall on the moment the product is named or introduced, 15 on a demo or tutorial step, 2 on a sponsor read, 1 on a crash story, 7 other; 2 mention a price. 26 of the 50 are WeLoveTech, 22 of those are product reveals at a median of 11 s. Without WeLoveTech, demo and tutorial steps lead (11 of 24).
- de: Bei den schärfsten Spitzen wird meistens gerade gesagt, welches Gerät heute getestet wird, erst danach kommen Vorführungen und Anleitungsschritte.
- number: reveal 25 (50 %), demo 15 (30 %), other 7 (14 %), sponsor 2 (4 %), fail 1 (2 %); price mentioned 2 (4 %) | n: 50 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/04_top50_peak_words.py (coding in sql/04_top50_codes.csv) | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5
- caveat: Hand coding of ASR text by one coder; half the list is one channel, so this is mostly the WeLoveTech candidate again. Returned because the brief asked for it.
- verdict:
