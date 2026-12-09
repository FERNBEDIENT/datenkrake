# Verifier v1: verdicts for part 1 (44 facts)

Snapshot data/csv-2026-10-18/datenkrake.duckdb, opened read-only, TimeZone UTC. Queries in sql/, run from the repo root (.py directly; .sql files are multi-statement and need a runner that splits on semicolons). v_base72.py builds the shared 72 h view sample that v10 and v11 read.

<!-- A001 A-growth -->
### 725,000 views, five new likes
- fact: Alex Kly's video kiu5DGCIEBw went from 2,254 views and 92 likes on 24 Aug 2026 to 724,629 views and 97 likes at its last poll on 24 Sep: 320 times the views, 5 more likes.
- de: Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.
- number: 2,254 -> 724,629 views; 92 -> 97 likes | n: 1 video | window: 2026-08-24 to 2026-09-24
- source: video_stats, videos | sql: sql/17_alex_kly_views_vs_likes.sql, sql/12_surge_without_likes.sql | figure: figures/mit-hinweisen/aufrufe-ohne-likes.png, figures/ohne-hinweise/aufrufe-ohne-likes.png (data figures/aufrufe-ohne-likes.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Where the views came from is not public (no traffic source, no watch time); do not say or imply "bought". The video is cool tier and was last polled 2026-09-24, so the count today is higher. The surge starts four days after the 24 Aug counting change, but a ×320 jump is far beyond the ~2× that change explains.
- verdict: SURVIVES

Recount: 2.254 views / 92 likes at 2026-08-24 22:06, 724.629 / 97 at the last poll 2026-09-24 09:59 (321x). The climb starts 2026-08-28 (2.277 to 2.712) and is smooth over 40 daily maxima, no blackout interval involved.
n = 1, but the outlier is the fact. Alex Kly's next biggest video has 255.000. Likes dip to 93 on 09-20/21 (display noise); the endpoints hold. Cool tier, so the current count is higher, as the caveat says.
sql: v01_alex_kly_surge.sql

<!-- B005 B-titles -->
### The most common title length is the maximum: 100 characters
- fact: Among long-form videos the single most frequent title length is exactly 100 characters, YouTube's limit (340 titles), ahead of 99 (298) and every "natural" length (best: 67 characters, 289); 34 of 47 channels have hit the limit at least once.
- de: Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also exakt das Maximum, das YouTube überhaupt zulässt.
- number: 340 at 100, 298 at 99, 289 at 67 | n: 14.962 long-form titles without "@" | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/06_hundred_char_wall.sql | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/hundred-wall.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: two channels carry the spike (WeLoveTech 100 of 942 titles at exactly 100, smartrev 82 of 734); without them 100 characters (163) is no longer the mode (59 characters, 282). Say "two channels write to the wall" if asked.
- fact (corrected): ... 32 of 47 channels have a long-form title at exactly 100 characters (34 counting Shorts).
- verdict: SURVIVES

Recount with Python len() over videos.title, long-form, no '@': 340 at 100, 298 at 99, 289 at 67. Same in video_titles (every version: 365 at 100).
The 34 channels and the caveat's 100/82 include Shorts; long-form only it is 32 channels, WeLoveTech 98, smartrev 79. Without those two the mode is 59 (282). Only 4 channels have 100 as their own most common length, so robustness 1 is right. The German sentence is literally true.
sql: v02_title_length_100.py

<!-- D009 D-language -->
### Each "in the end" word has one owner
- fact: Jan Pörtner says 66 % of all "letztendlich" in the corpus (1 223 of 1 854) while speaking 2,2 % of the words; smarterkram | Olli says 70 % of all "letztlich" (366 of 526) with 1,6 % of the words, and Spiel und Zeug 71 % of all "offenbar" (507 of 711).
- de: Zwei von drei „letztendlich“ in 23 Mio. Wörtern sagt ein einziger Mann, nämlich Jan Pörtner, und das „letztlich“ gehört fast genauso exklusiv Olli von smarterkram.
- number: letztendlich 1.223 / 1.854 (66,0 %), 2,40 vs 0,028 per 1 000 words (86x the rest); letztlich 366 / 526 (69,6 %); offenbar 507 / 711 (71,3 %); schlussendlich Tristans Smartes Heim 153 / 385 (39,7 %) | n: 23 037 047 words, 47 channels | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: ASR could in principle swap "letztlich" and "letztendlich"; the per-channel skew is too large for that to matter, and the word shows up in 204 of Jan Pörtner's 394 videos, so it is not one video.
- verdict: SURVIVES

Own tokenizer over transcript_segments ([Musik] tags stripped, 22,96 Mio. words): letztendlich 1.223 of 1.854 (66,0 %) at Jan Pörtner, who has 2,21 % of the words and uses it in 204 videos; letztlich 366/526 at smarterkram | Olli; offenbar 507/711 at Spiel und Zeug; schlussendlich 153/385 at Tristans Smartes Heim. All exact.
Spread over hundreds of videos, so not one outlier. The channel title is 'Jan Pörtner - Smart Home | Heimnetzwerk | Technik'; 'Jan Pörtner' on stage is fine.
sql: v06_word_counts.py

<!-- G013 G-rhythm -->
### Monday is the dead day for long videos
- fact: Across the 38 channels with at least 50 long-form videos, Monday carries on average 7.9 % of a channel's long-form uploads, against 21.9 % on Friday and 21.7 % on Sunday; 32 of the 38 channels publish less than one seventh of their long videos on Mondays. Shorts are flat (Monday 14.3 %).
- de: Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 8 % pro Kanal, am Freitag und am Sonntag dagegen jeweils 22 %.
- number: 7,9 % Mo vs 21,9 % Fr / 21,7 % So (channel-weighted); pooled 9,1 % vs 18,4 % / 19,1 %; since 2024-10-18 pooled 9,6 % vs 18,6 % / 20,8 % | n: 15 012 long-form videos, 38 channels | window: all, checked again for 2024-10-18 to 2026-10-18
- source: videos | sql: sql/02_monday_dead_day.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Weekday is taken in Berlin time from `published_at`. The audit says "no consistent days of the week"; that was about views, and this is upload volume, so it does not contradict it.
- verdict: SURVIVES

Recount in Berlin time with TimeZone=UTC: with the zero-filled channel x weekday grid I get the explorer's 7,9 % / 21,9 % / 21,7 %; without zero-fill 8,3 / 21,9 / 22,3. In UTC the same. Last two years, channel-weighted: Monday 10,8 % vs Friday 21,7 %, Sunday 24,2 %. Tuesday is second lowest (10,6 %).
Channel-weighted, 38 channels, so it is not one big uploader. Not a polling question (publish dates only).
The audit's FINDINGS §25 says the niche publishes 'not on consistent days of the week'. That line is about uploads, and this fact contradicts it; the caveat's 'that was about views' is not quite right. Present it as a correction of the audit.
sql: v09_weekday_uploads.sql

<!-- O017 O-what-works -->
### Within a channel, title and thumbnail tell you nothing about views
- fact: None of 13 title and thumbnail features (title length, number, question mark, exclamation mark, CAPS word, emoji, face, face size, text words, brightness, saturation, colourfulness, description versions) goes the same way in a third of channels without going the other way in a sixth; title length is +/− in 9 vs 5 channels with a pooled within-channel correlation of −0,006.
- de: Innerhalb eines Kanals sagt die Titellänge nichts über die Aufrufe: In neun Kanälen laufen längere Titel etwas besser, in fünf etwas schlechter, und zusammen kommt praktisch null heraus.
- number: title length 9+/5−, pooled rho −0,006 (p 0,89); question mark 5+/7−, pooled −0,010 (p 0,82); brightness 5+/9−, pooled −0,014 (p 0,77); best of the 13 pooled |rho| 0,077 (number in title, text words) | n: 505–507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_descriptions | sql: analysis/funfacts-2026-10-18/O-what-works/sql/02_title_thumbnail_nulls.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 1 robustness 2 tellability 2 visual 2 = 9
- caveat: 14 channels of 20–89 videos each; a per-channel effect of rho ≈ 0,2 would be hard to see in one channel, so "nothing" means "no shared effect larger than about 0,1", not "zero everywhere". The thumbnail features describe the current thumbnail only.
- verdict: SURVIVES

Own 72 h sample (v_base72.py): long-form published 2026-06-08 to 10-15, views interpolated at 72 h between polls at most 12 h apart, blackout excluded, Streams-tab videos under 1 h kept, Tipps, Tests & News cleaned at 90 % of running max, ranked within channel x 24-Aug side. 737 videos, 13 channels with >= 20.
Title length +8/-5, pooled within-channel rho -0,010 (p 0,83); question mark +7/-6, +0,005; brightness +6/-7, +0,008; saturation, face, digit, exclamation all |rho| < 0,06. Only textWords reaches p 0,04 (rho -0,10), one of eight tests. Null replicates.
sql: v_base72.py, v11_title_thumb_nulls.py

<!-- B021 B-titles -->
### Questions, numbers, exclamation marks: no recipe wins title tests
- fact: In 279 decided title A/B tests (33 channels), the audience picked the version with a question mark 76 times and the version without 74 times; for numbers it is 45 to 49, for exclamation marks 61 to 53, and the shorter title won 45,7 % of 529 pairs.
- de: In 150 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 76-mal die Frage gewählt und 74-mal die ohne, das ist reiner Zufall.
- number: question 76:74, digit 45:49, exclamation 61:53, shorter wins 45,7 % | n: 279 tests, 529 winner-loser pairs | window: published 2026-05 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/01_ab_winner_traits.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a few channels make up most pairs (simon42 77, SmarthomeAssistent 64, c't 3003 60), and a null at n = 150 cannot rule out small effects; brand names in the pick come closest to an effect (43:26, p = 0,053).
- verdict: SURVIVES

Own definition from video_titles (titles that overlapped in time, current title = audience's pick, decided = losers gone for 3+ days): 398 tests, question 80:75, digit 48:43, exclamation 66:60. The null replicates.
The explorer's definition (video_variants, search bundles) is the cleaner one for real A/B tests; mine also catches creator edits. My 'shorter wins' is 38,9 % of 628 against their 45,7 %, so do not quote the shorter-title number. The question-mark sentence stands.
sql: v12_ab_title_traits.py

<!-- B025 B-titles -->
### 246 Star Citizen videos in a smart-home corpus
- fact: The second most common two-word title opening, after "Home Assistant" (728), is "Star Citizen" (246), all from Tipps, Tests & News between December 2018 and August 2021.
- de: Nach Home Assistant beginnen die meisten Titel mit Star Citizen, 246 Videos, alle vom Kanal Tipps, Tests & News.
- number: 246 | n: 23.210 | window: 2018-12-23 to 2021-08-22
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: one channel by construction; that is the point.
- verdict: SURVIVES

246 titles open with 'Star Citizen', all Tipps, Tests & News, 2018-12-23 to 2021-08-22. Second after Home Assistant under two tokenizers (all videos 839, long-form 626; the explorer's 728 is another count, the order holds). 247 titles contain it anywhere, the last 2022-03-19.
sql: v03_star_citizen_openers.py

<!-- C029 C-thumbnails -->
### Face or no face is a channel decision
- fact: T-Flow Smart Home shows a face on 97.9 % of its long-form thumbnails and c't 3003 on 97.5 %, Aber Einfach on 5.0 % and Meine smarte Welt on 5.5 %; corpus-wide it is 53 %, and 5.3 % of all thumbnails show two or more faces (most often at achNina, 22.5 %, and Techpool, 21.9 %).
- de: Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und im Schnitt aller Kanäle auf gut der Hälfte.
- number: 0,979 (185/189), 0,975 (306/314) vs 0,050 (8/161), 0,055 (4/73); corpus 0,533; two or more 0,053 | n: 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/07_face_always_never.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Detector false positives mean "5 %" may be close to "never". Pooled, the detector finds more faces at 360 px, but T-Flow, c't 3003 and Aber Einfach all sit mostly at high resolution.
- de (corrected): Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und über alle Thumbnails gerechnet auf gut der Hälfte.
- verdict: SURVIVES

Exact recount: T-Flow 185/189, c't 3003 306/314, Aber Einfach 8/161, Meine smarte Welt 4/73; pooled 53,3 %; two or more faces 5,3 %, long-form top achNina 22,5 %, Techpool 21,9 %.
53 % is per thumbnail. The mean of the channel shares is 59,6 %, the median 68,7 %, so 'im Schnitt aller Kanäle' would be wrong; wording fixed.
sql: v13_thumbnails.sql

<!-- D033 D-language -->
### Twice as fast
- fact: Techpool speaks at a median 213 words per minute, Meine smarte Welt at 98, less than half that speed; measured only over minutes with at least 30 words the gap stays the same (213 vs 97), so it is not silence or screencasts.
- de: Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.
- number: 212,8 vs 98,4 wpm (spoken minutes: 213,0 vs 97,0); next fastest Jan Pörtner 207,9 and TechLicious 207,7 | n: 382 and 95 long-form videos | window: all
- source: analysis_video (wordsPerMinute, tokensPerMinute), videos, channels | sql: sql/06_fastest_slowest_talker.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: words are what the auto captions caught; ASR that drops words in fast or mumbled speech would understate the fast talker, not overstate.
- verdict: SURVIVES

analysis_video wordsPerMinute, long-form medians: Techpool 212,7 (383 videos), Meine smarte Welt 98,4 (99); tokenCount / duration gives 212,5 and 97,4. Next fastest Jan Pörtner 207,9, TechLicious 207,7. Channel-level, both n large.
sql: v08_wpm.sql

<!-- E037 E-sponsors -->
### Six channels, one brand, three days: Aqara at the Prime Deal Days
- fact: Between 4 Oct 2026 21:10 and 7 Oct 2026 13:49 UTC six channels (T-Flow Smart Home, SmartHome yourself, simon42, smartrev, Tristans Smartes Heim, Alex Kly) published a video naming Aqara as sponsor in the description, the widest one-week sponsor wave in the LLM subset; the next widest is four channels (Anker, Ecovacs).
- de: Zu den Prime Deal Days im Oktober hatten sechs Kanäle innerhalb von drei Tagen Aqara als Sponsor in der Videobeschreibung.
- number: 6 channels in 2 days 16 hours | n: 2 045 LLM videos with a sponsor entry | window: 2026-10-04 to 2026-10-07
- source: analysis_llm_video (description.sponsors), videos, channels | sql: sql/07_brand_waves.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: LLM subset only; videos outside it (for example Jan Pörtner's and Smart-Live's Aqara videos the same week) are not counted, so the wave may be larger. "Sponsor" is the LLM's reading of the description.
- de (corrected): Zu den Prime Deal Days im Oktober hatten mindestens sieben Kanäle innerhalb von drei Tagen Aqara-Werbung in der Videobeschreibung.
- verdict: WEAKENED: at least 7 channels, not 6; the LLM subset undercounts the wave

LLM subset: my brand normalisation gives 5 channels, 6 once simon42's entry 'Aqara (Gutscheincode)' is merged. Still the widest one-week wave in the subset.
Raw video_descriptions in the same window add haus:automation, '(Werbung) Aqara Prime Deal Days' (lbsV_LKzWaw, 2026-10-06), not in the LLM subset. Techpool posted Aqara Prime-Day links six hours before the window (uuCSsRalg0s), Jan Pörtner an Aqara FP400 affiliate link. So the wave is at least seven channels in three days.
Score left at 8: the correction makes the number bigger, not shakier. Say 'mindestens'.
sql: v14_sponsor_waves.py

<!-- H041 H-durations -->
### Shorts are a third of the uploads but a sliver of the airtime
- fact: 8.198 of 23.210 videos (35,3 %) are Shorts, but even at the maximum allowed length they add at most 346 hours to the 3.734 hours of long videos (8,5 % of all airtime); at the 34-second median of the Shorts we can measure it is about 77 hours (2,0 %).
- de: Jedes dritte Video in der Nische ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, machten sie weniger als ein Zehntel der gesamten Sendezeit aus.
- number: 35,3 % of uploads, ≤ 8,5 % of hours (≈ 2,0 % at 34 s) | n: 23.210 videos | window: all
- source: videos | sql: sql/07_shorts_share_vs_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: `duration_s` is NULL for 7.827 Shorts, so Shorts hours are a bound (60 s before 2024-10-15, 180 s after), not a measurement; the 34-second median comes from the 371 Shorts with a duration, which are all ≤ 60 s.
- verdict: SURVIVES

Exact: 8.198 Shorts of 23.210 (35,3 %), 7.827 without duration, 371 known all at most 60 s, median 34 s; long-form 3.734 h, no long-form NULL durations; Shorts at maximum length 345,7 h.
sql: v05_durations_scale.sql

<!-- I045 I-history -->
### The biggest channel spent 16 years on everything but smart home
- fact: Tipps, Tests & News (437,000 subscribers today, the largest in the corpus) uploaded 1,392 videos over 16.8 years, 247 of them Star Citizen gameplay (2018-12 to 2022-03), before its first smart-home title on 2024-10-09 (TStGaXJl7x0, a SwitchBot Lock Pro test); its oldest video is "PointUI Home 1.01b" from 2008-01-02 (gpm9kniUshI).
- de: Der größte Kanal im Datensatz, Tipps, Tests & News, hat 1.392 Videos hochgeladen, darunter 247 zu Star Citizen, bevor im Oktober 2024 zum ersten Mal Smart Home im Titel stand.
- number: 1 392 uploads before; 247 Star Citizen; 437 000 subscribers | n: 2 301 videos | window: 2008-01-02 to 2026-10-18
- source: videos, channel_stats | sql: sql/10_tipps_tests_history.sql, sql/08_found_topic.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "smart-home title" is a keyword regex (Smart Home, Home Assistant, Alexa, Hue, Zigbee, Shelly, ...); an earlier gadget test without those words would not count.
- fact (corrected): Tipps, Tests & News (437,000 subscribers, the largest in the corpus) uploaded 1,254 videos over 15.9 years, 247 of them Star Citizen, before its first smart-home device test (Q6Dv4fKPQc8, an INKBIRD radiator thermostat, 2023-11-13); TStGaXJl7x0 (2024-10-09) is only the first title with #smarthome, after a smart plug (ZBGqubNcB6k, 2024-08-03) and a smart lock (4H9Pvsw0lBs, 2024-08-09).
- de (corrected): Der größte Kanal im Datensatz, Tipps, Tests & News, hat fast 16 Jahre lang alles Mögliche hochgeladen, darunter 247 Videos zu Star Citizen, bevor Ende 2023 das erste Smart-Home-Gerät getestet wurde.
- score (corrected): surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- verdict: WEAKENED: the first smart-home device came in late 2023, not October 2024

1.392 uploads before TStGaXJl7x0 is exact, and so are 247 Star Citizen titles and 437.000 subscribers (Spiel und Zeug 417.000). But the keyword list misses titles that say 'Smarte Steckdose', 'smartes Schloss', 'Heizkörperthermostat', 'Überwachungskamera' (Tapo, 2024-03-19). Counted to the thermostat it is 1.254 uploads; to the smart plug 1.353.
sql: v03_star_citizen_openers.py

<!-- J049 J-comments -->
### The "Danke" culture follows the creator who answers
- fact: smart home & more has the most gratitude phrases (49.3 per 100 comments), achNina the fewest (2.5). Across 39 channels the Danke rate rises with the creator's share of replies (Spearman 0.63), and the top four all have creators writing 40 to 45 % of the comments (simon42 39.8 %).
- de: Am meisten bedankt wird sich unter smart home & more, mit 49 Danke auf 100 Kommentare, bei achNina sind es nur 2,5. Und wo viel gedankt wird, antwortet fast immer auch der Creator selbst sehr viel.
- number: 49,3 vs 2,5 per 100; rho 0,63 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsRatePer100.gratitude, creatorReplies) | sql: sql/03_danke_culture.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The gratitude regex also counts the creator's own "Danke für dein Feedback", so part of the effect is mechanical. We cannot split the two without the raw texts.
- de (corrected): Unter den Videos von smart home & more steht in fast jedem zweiten Kommentar ein Danke, allerdings schreibt der Creator dort auch 41 % der Kommentare selbst.
- score (corrected): surprise 2 concreteness 2 robustness 0 tellability 2 visual 1 = 7
- verdict: WEAKENED: the top of the Danke ranking can be entirely the creators' own thanks

Numbers recount: smart home & more 49,3 per 100, achNina 2,5; Spearman 0,63 over the 39 channels with >= 1.000 comments (PowerHausAI 51,3 and SmartHütte are left out by that cut).
Worst case if every creator reply contains a thanks: at simon42, Alles Automatisch, Meine smarte Welt and Smart-Live creatorReplies exceeds the gratitude matches, so their audience rate could be zero; smart home & more drops to 14 per 100, and the audience-only worst-case rate correlates -0,40 with creator share. The correlation is at least partly the regex counting the creator. Without comment texts we cannot split it, so the sentence must not credit the audience.
sql: v17_comments_channel.sql, v18_danke_culture.py

<!-- K053 K-network -->
### The most common noun in the transcripts is a caption tag
- fact: The most frequent capitalized term across all transcripts is "Musik" (4,254 videos), because YouTube's auto captions write "[Musik]": the tag appears in 3,901 of 13,321 transcripts (10,810 segments), while the word is spoken outside the tag in only 605 videos.
- de: Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 3.901 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- number: 4,254 videos with term "Musik"; 3,901 with "[Musik]"; 605 with spoken "Musik" | n: 13,321 transcripts | window: all
- source: analysis_network (scope transcript_terms), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/12_transcript_term_musik.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Spoken" is a regex for "Musik" as a standalone word outside brackets; compounds like "Musikstreaming" are not counted, and 12,711 of the transcripts are ASR anyway.
- de (corrected): Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 4.673 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- verdict: WEAKENED: 4,673 videos carry the tag, not 3,901 (772 have a lower-case "[musik]")

The explorer's LIKE '%[Musik]%' is case-sensitive; 772 transcripts use '[musik]'. With both: 4.673 videos, 14.455 segments. Spoken 'Musik' outside brackets: 605 (same). transcript_terms top node is 'Musik' (4.254), ahead of 'Gerät' (4.050).
Score kept: the correction strengthens the point.
sql: v19_keyword_map.py, v20_keyword_sources.sql

<!-- L057 L-music-posts -->
### Poll votes beat likes every single time
- fact: All 116 polls with a like count got more votes than likes, at a median of 20 votes per like (66 044 votes vs 1 319 likes in total); within each of 22 channels the median poll gets more votes than that channel's other posts get likes (median 9,3x).
- de: Eine Umfrage im Community-Tab bekommt im Mittel 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 116 Umfragen, die wir haben.
- number: 116 of 116; median 20,5 votes per like; within channel 22 of 22, median 9,3x | n: 136 polls (116 with likes), 22 channels with ≥ 2 polls and ≥ 2 other posts | window: posts as captured 2026-06-24 to 2026-10-18 (post ages up to 6 years)
- source: channel_posts | sql: sql/01_poll_votes_beat_likes.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Votes and likes are YouTube's display strings parsed to numbers; 20 polls show no like count at all and are left out.
- verdict: SURVIVES

Own parse of votes_text (likes) and poll.totalVotesText: 136 polls, 116 with likes, 116 of 116 more votes than likes, median 20,5; within channel 22 of 22, median 9,3x. Vote total 65.739 with my parser vs 66.044 (a few 'Tsd.' strings), immaterial.
sql: v21_posts.py

<!-- O061 O-what-works -->
### Friday-to-Sunday uploads do better inside their own channel
- fact: In 12 of 14 channels, uploads published Friday to Sunday (Berlin time) rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads (1 against, 1 tie); median gain +12 percentile points, median per-channel rho +0.19.
- de: Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt zwölf Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 12 von 14 Kanälen.
- number: 12 for / 1 against / 1 zero of 14 channels; median mean percentile difference +0,12; FE OLS (channel × side, controls hour and log duration, SE clustered by channel) +0,095, p 0,008 | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/01_friday_to_sunday.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Carried by the pre-24.08. side (12 vs 1); after 24.08. only 9 channels can be tested and they split 5 vs 4. Also correlation: creators may hold their stronger videos for Friday (c't 3003 puts its regular videos on Friday and its c't 4004 episodes on Thursday). Without c't 3003 it is still 11 vs 1; strict sample without any Streams-tab video 10 vs 2.
- de (corrected): Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt etwa neun Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 11 von 13 Kanälen.
- score (corrected): surprise 2 concreteness 2 robustness 0 tellability 2 visual 1 = 7
- verdict: WEAKENED: 11 of 13 channels, +9 points; holds before 24 Aug, not after

Own 72 h sample (see O017), percentile within channel x side: 11 for, 2 against (appgefahren, WeLoveTech ~0) of 13 channels with >= 20 videos, median +0,09 (sign p 0,02); FE OLS channel x side with hour and log duration, clustered: +0,074 (p 0,036); on log views +0,27 (p 0,011). Without Streams-tab videos 10 vs 1.
Split: before 24 Aug FE +0,11 (p 0,001), 9 of 9 channels; after 24 Aug +0,035 (p 0,52), 5 vs 3. It survives the channel fixed effect but not the 24 August split, and c't 3003 (+0,40) is the biggest single contributor. Say it is summer data.
sql: v_base72.py, v10_fri_sun.py

<!-- A065 A-growth -->
### Spiel und Zeug reaches 1,000 views in 19 minutes
- fact: A long-form Spiel und Zeug video needs a median 19 minutes for its first 1,000 views; pixeledi Tech Hub needs about 25 hours. The fastest single video is Spiel und Zeug's "Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da!" at 12.7 minutes.
- de: Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei pixeledi Tech Hub dauert das gut einen Tag.
- number: 19.1 min (n=13; 19.1 pre / 19.6 post) vs 1,498 min (n=12); fastest 12.7 min (4JKOQbgOlig) | n: 426 long-form with clean crossing | window: published 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/04_time_to_1000.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Mostly channel size (Spiel und Zeug has 30 times pixeledi's subscribers); the fun part is the absolute speed, not a comparison of quality.
- verdict: SURVIVES

Own crossing: last poll below and first poll at or above 1.000 at most 60 min apart, first poll within 2 h of publish, interpolated, blackout excluded. Spiel und Zeug median 19,4 min (n 14; 19,4 before / 19,6 after 24 Aug), pixeledi Tech Hub 1.506 min = 25 h (n 15). Fastest positive crossing 4JKOQbgOlig, 12,7 min. Streams with a scheduled start can cross before published_at; I dropped those (3).
sql: v24_time_to_1000.py

<!-- B069 B-titles -->
### Exclamation marks went from rare to every third title
- fact: 0,7 % of long-form titles in 2010 had an exclamation mark, 32,4 % in 2025 (27,3 % in 2026); within the same channels the rise is +26,6 points; question marks went from 1,4 % to 26,0 %.
- de: 2010 hatte kaum ein Titel ein Ausrufezeichen, 2025 jeder dritte, und das liegt nicht an neuen Kanälen, sondern die alten schreiben selbst so.
- number: 0,7 % to 32,4 %; within-channel +26,6 pp | n: 14.932 long-form videos, 11 channels in the FE comparison | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/08_title_features_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: the fixed-effect check rests on 11 channels active both before 2018 and after 2023.
- verdict: SURVIVES

By year: 2010 0,7 % (140 titles, three channels), 2025 32,4 %, 2026 27,3 %; question marks 1,4 % to 26,0 %. Within channel: 8 of the 9 channels with >= 10 long titles both up to 2017 and from 2024 rose, mean +23 points (explorer +26,6 with 11 channels); SmarthomeAssistent fell (39,5 % to 21,5 %).
sql: v29_exclamation_years.py

<!-- C073 C-thumbnails -->
### SmartHütte uses one image for every video
- fact: All 22 SmartHütte videos with a thumbnail have the same current phash (3c3c3c24243c3c3c), and the only other hash in its history is a 480 px copy of that cover (3 rows); saturation 0.08, no faces.
- de: SmartHütte hat für alle 22 Folgen, die wir kennen, genau dasselbe Thumbnail, eine graue Podcast-Kachel.
- number: 22 videos, 1 phash | n: 22 of 38 SmartHütte videos have a thumbnail | window: 2026-02-24 to 2026-09-26
- source: thumbnail_features, thumbnails, videos, channels | sql: sql/03_smarthuette_one_image.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: 16 SmartHütte videos have no thumbnail row, so "all" means all we have. The second hash is 18 bits away and at a different width; I read it as a re-encode, which I could not check without the images.
- verdict: SURVIVES

38 SmartHütte videos, 22 with thumbnail_features, one source_phash 3c3c3c24243c3c3c; thumbnails table: 22 rows at 360 px with that hash, 3 rows 7e7e7e6666667e7e at 480 px (Hamming 18). Saturation 0,076, faces 0.
sql: v13_thumbnails.sql

<!-- D077 D-language -->
### Verbal tics: "halt" and "natürlich"
- fact: verdrahtet says "halt" once every 95 words (10,5 per 1 000, five times the rest of the corpus), smartrev says "natürlich" once every 82 words (12,2 per 1 000, the rest 3,7).
- de: Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“.
- number: verdrahtet "halt" 9 250 times, 10,53 vs 2,01 per 1 000; smartrev "natürlich" 9 444 times, 12,23 vs 3,74 per 1 000 | n: 878 068 and 772 309 words | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: "halt" also means "stop"; in tech how-to speech that use is rare.
- verdict: SURVIVES

verdrahtet 'halt' 9.250 times, 10,56 vs 2,01 per 1.000 (1 in 95); smartrev 'natürlich' 9.444, 12,25 vs 3,75 (1 in 82). Both are first for their word among channels with > 50.000 words.
sql: v06_word_counts.py

<!-- D081 D-language -->
### 39 times War and Peace
- fact: The 13 321 transcripts hold 23,0 million spoken words, about 39 copies of Tolstoy's "War and Peace" (587 287 words in the Maude translation), or 2 356 hours, 98 days of non-stop talking.
- de: In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Reden ohne Pause.
- number: 23 037 047 words (analysis tokenCount: 22 779 510), 2 356 h, 39,2 copies | n: 13 321 transcripts | window: all
- source: transcript_segments, analysis_video, transcripts | sql: sql/09_total_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: the book's word count is the English translation; German editions differ. Videos without transcript (9 886) are not in it.
- de (corrected): In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Video am Stück.
- verdict: SURVIVES

22,96 Mio. words with my tokenizer (23,04 with the [Musik] tags), analysis tokenCount 22,78 Mio. 2.356 h is the caption span; sum of duration_s for the transcribed videos is 2.303 h.
The hours include pauses, music and screencasts, so 'Reden ohne Pause' overstates; wording fixed, numbers unchanged.
sql: v06_word_counts.py, v07_total_words_hours.sql

<!-- F085 F-replayed -->
### WeLoveTech's viewers skip the greeting and land on the product name
- fact: In 62 % of WeLoveTech's 131 long-form heatmap videos the second marker (from about 8 s) scores higher than the first; across all long-form videos that happens in 6,7 %, and in no other channel with 10+ videos above 19 %. The WeLoveTech peak is never the first marker (0 of 131, corpus 13 %). 96 % of its videos open with "Hallo und herzlich willkommen", and the product name follows at about 8 to 15 s.
- de: Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, genau da, wo der Produktname fällt.
- number: 62 % vs 6,7 % (all long-form); peak at marker 0: 0 of 131 | n: 131 / 1 652 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/03_welovetech_marker1.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: One channel. Why viewers start at second 8 (skipping, or links that start there) is not visible in the data; say what happens, not why.
- de (corrected): Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, ungefähr da, wo der Produktname fällt.
- verdict: SURVIVES

With premieres kept (trap): 170 WeLoveTech heatmap videos, marker 1 above marker 0 in 61,2 %, peak at marker 0 in 0 of 170; all long-form 7,4 % of 1.833; next channel Tipps, Tests & News 18,8 % (n 16). The explorer's numbers (131 videos, 62 %) come from dropping Streams-tab videos; both agree.
Marker 1 starts at a median 7,8 s. 93 % of WeLoveTech transcripts say 'herzlich willkommen' in the first 4 s. In the openings I read, the product name falls between about 4 and 11 s, so 'genau da' is too precise.
sql: v15_heatmap.sql, v16_welovetech_opening.sql

<!-- G089 G-rhythm -->
### PowerHausAI: every second Sunday, like clockwork
- fact: 27 of PowerHausAI's 28 videos appeared on a Sunday, and 24 of the 27 gaps between uploads are exactly 14 days; 25 of 28 went live at 17:00 or 18:00 local time.
- de: PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen.
- number: 27/28 Sundays; 24/27 gaps = 14 days | n: 28 | window: 2025-05-11 to 2026-06-14
- source: videos | sql: sql/05_powerhausai_biweekly_sunday.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Small channel, and silent since 2026-06-14 (126 days at export), so it is a fact about the past rhythm.
- verdict: SURVIVES

Exact: 27 of 28 on Sunday (Berlin), gaps 24 x 14 days, 15/21/27 once; 25 of 28 at 17 or 18 h. sql: v04_history_rhythm.sql

<!-- G093 G-rhythm -->
### The 3 am channel
- fact: 48 of the 61 uploads in the corpus that went live between 03:00 and 03:59 local time are from Tipps, Tests & News, as are 230 of the 464 uploads between midnight and 5 am; 18 of the 48 are from 2026.
- de: Wenn um drei Uhr nachts ein neues Video erscheint, ist es fast immer von Tipps, Tests & News: 48 von 61.
- number: 48/61 (3 am), 230/464 (0–5 am) | n: 23 210 | window: all
- source: videos | sql: sql/10_three_am.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Publish time is not when someone was awake; a scheduled or processing-delayed upload can land at 3 am. Tipps, Tests & News is also the least regular channel by upload hour (entropy 4.46 of 4.58 bits).
- verdict: SURVIVES

Exact in Berlin time: 48 of 61 at 03 h, 230 of 464 between 0 and 5 h, 18 of the 48 from 2026; Tipps, Tests & News is 9,9 % of all videos. In UTC it is 73 of 83, so it holds either way. sql: v04_history_rhythm.sql

<!-- H097 H-durations -->
### Steuer dein Leben never lands just under eight minutes
- fact: Since 2024, Steuer dein Leben has published 15 long videos between 8:00 and 8:29 and none between 7:30 and 7:59; 9 of the 15 end within the first five seconds after 8:00.
- de: Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.
- number: 15 vs 0, 9 within 8:00–8:05 | n: 160 long videos | window: 2024-01-01 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql (last query) | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Small n per window; intent is inferred from the pattern, not stated by the creator. Channel id UC6tOdC66bmw1PTYZ9Mxup0g.
- verdict: SURVIVES

Since 2024: 15 long videos at 8:00-8:29, 0 at 7:30-7:59, 9 at 8:00-8:05. I count 166 long videos in the window (explorer 160).
The empty range is all of 7:00-7:59 (6:30-6:59 holds 5), so the sharp part is the pile-up in the first five seconds after 8:00, 9 of the 15 in a 30-second bin. Before 2024 it was 7 vs 19, so the habit starts in 2024. The sentence is correct as written.
sql: v05_durations_scale.sql

<!-- I101 I-history -->
### Tristans Smartes Heim was silent for 12.9 years
- fact: Tristans Smartes Heim's first public video is "EEE Pc Touchscreen Kalibrierung & Tests" (vvME8t9jKos, 2008-02-21); the next one, a Home Assistant installation guide (fs_qyQEm5Xo), came on 2021-01-01, 4,698 days later, the longest gap between two uploads of any channel (next: Richard Polzer 1,617 days, achNina 1,475 days).
- de: Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.
- number: 4 698 days (12,9 years) | n: 47 channels | window: all
- source: videos | sql: sql/06_longest_silence.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: we only see public videos; deleted or private uploads in between would shorten the gap.
- verdict: SURVIVES

Exact: vvME8t9jKos (2008-02-21) to fs_qyQEm5Xo (2021-01-01), 4.698 days; next Richard Polzer 1.617, achNina 1.475. sql: v04_history_rhythm.sql

<!-- I105 I-history -->
### Half of all videos are younger than September 2024
- fact: The median publish date of all 23,210 videos is 2024-09-07; the 5,772 uploads from 2026 (to 18 October) outnumber all 5,187 uploads from 2008 to 2020 together, and 2026's 680 hours of known-duration video exceed 2008 to 2019 combined (597 hours).
- de: Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen.
- number: median 2024-09-07; 5 772 vs 5 187; 680 h vs 597 h | n: 23 210 | window: 2008-01-02 to 2026-10-18
- source: videos | sql: sql/15_corpus_is_young.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: 3 781 of the 2026 uploads are Shorts, channels were picked because they are active now, and deleted old videos are invisible (survivorship).
- verdict: SURVIVES

Exact: median 2024-09-07, 5.772 vs 5.187, 680 h vs 597 h. Long-form only it is 1.991 (2026) vs 4.918 (2008-2020), so the upload comparison rests on Shorts; the sentence says 'Uploads' and stays true, robustness 1 is right.
sql: v04_history_rhythm.sql

<!-- J109 J-comments -->
### 28 people commented under at least 49 c't 3003 videos
- fact: c't 3003 has 28 superfans (identifiable commenters, not the creator, who commented on at least 49 of its 485 videos with comments). simon42 also has 28, at a threshold of 40 of 394 videos.
- de: Bei c't 3003 gibt es 28 Leute, die unter mindestens 49 verschiedenen Videos kommentiert haben, also unter jedem zehnten.
- number: 28 (≥ 49 videos) | n: 43,443 commenters | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (superfanCount, superfanMinVideos, videosWithComments) | sql: sql/09_superfans.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The threshold is 10 % of the videos we have comments for, so it differs between channels. Do not compare the raw counts with small channels (Niels Maseberg's 32 come from a threshold of 2).
- verdict: SURVIVES

analysis_comments_channel: c't 3003 superfanCount 28, superfanMinVideos 49, videosWithComments 485; simon42 28 / 40 / 394. Aggregate only, nothing identifies a commenter. sql: v17_comments_channel.sql

<!-- K113 K-network -->
### The most connected word on the map is "Unterseite"
- fact: On the keyword map the word with the most neighbours is "Unterseite" (183 neighbours, spread over 27 communities), followed by "wähle" (166) and "Lieferumfang" (149); unboxing and click-instruction words tie the topics together, not brand names.
- de: Das am besten vernetzte Wort auf unserer Wörter-Karte ist „Unterseite“, mit 183 Nachbarn, noch vor jedem Markennamen.
- number: 183 neighbours; 905 documents | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, es/et) | sql: analysis/funfacts-2026-10-18/K-network/sql/05_keyword_degree.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Degree is on the stored backbone (each word keeps its strongest 28 edges, and others may link to it); why these words connect so widely is not measured here.
- verdict: SURVIVES

Degree recount on the stored edge list: Unterseite 183, wähle 166, Lieferumfang 149 (1.649 words, 12.704 edges).
These words come from the transcripts: 'Unterseite' is in 790 transcripts, 20 descriptions and no title. So it is spoken unboxing vocabulary; fine for 'Wörter-Karte'.
sql: v19_keyword_map.py, v20_keyword_sources.sql

<!-- L117 L-music-posts -->
### One post for every 42 uploads
- fact: In the last three months the 47 channels published 2 059 uploads (596 long-form) but only 49 community posts, and 27 of the 47 channels posted nothing at all.
- de: In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts, und 27 der 47 Kanäle haben gar nichts gepostet.
- number: 49 posts vs 2 059 uploads (42 per post) or 596 long-form (12 per post); 27 of 47 silent | n: 47 channels | window: 2026-07-19 to 2026-10-18 (91 days)
- source: channel_posts, videos | sql: sql/03_posts_vs_uploads_3_months.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Post age comes from YouTube's rounded "vor 2 Monaten" text and only the first 12 posts per channel are fetched; no channel reaches 12 posts in the window (max 9, Smartzeug), so the cap does not bite.
- de (corrected): In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts.
- score (corrected): surprise 1 concreteness 2 robustness 0 tellability 2 visual 1 = 6
- verdict: WEAKENED: 9 of the 27 "silent" channels have no captured posts at all, so silence is unverified for them

Recount from published_text: 49 posts in the 91 days, 20 channels posting; uploads 2.059 (596 long-form). No post sits on the 'vor 3 Monaten' boundary inside the window.
Of the 27 channels without a recent post, 9 have no channel_posts row at all (FERNBEDIENT, Carsten's world, c't 3003, PowerHausAI, SmartHütte, smattex, Tech:Things, appgefahren, Niels Maseberg) and SmarthomeAssistent's list was last captured 2026-08-23. We cannot tell 'no community tab' from 'not collected' for these, so the 27 is a collector question; 17 are verified silent.
sql: v21_posts.py, v22_posts_capture.sql

<!-- M121 M-scale -->
### We polled a video for 56 days before it went online
- fact: 129 videos were found by the collector before their publish time and polled at zero views 50 499 times in total; the record is Alles Automatisch's "Home Assistant Grundriss erstellen" (3oMev9BNcYA), seen 56,1 days early and asked about 795 times before release.
- de: Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.
- number: 129 videos, 50 499 polls at zero views; record 56,1 days, 795 polls | n: 151 videos seen > 1 h before published_at | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: sql/02_polled_before_published.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: We read this as scheduled uploads (premieres) listed in advance; the other 22 early videos had views before published_at, which points to videos that were public earlier and had their date reset. Four channels make up most of it (pixeledi Tech Hub 45, Alles Automatisch 35, smarterkram | Olli 19, T-Flow Smart Home 9).
- verdict: SURVIVES

Exact: 151 videos seen > 1 h early, 129 with only zero views before publish, 50.499 such polls; record 3oMev9BNcYA, 56,1 days, 795 polls. (8oce0n_bmzY had more polls, 1.253, over 46 days.) sql: v05_durations_scale.sql

<!-- M125 M-scale -->
### One new data point every two seconds, for 146 days
- fact: video_stats and channel_stats together got 6 099 303 rows in 146,08 days, one row every 2,07 seconds or 41 752 a day.
- de: Seit dem 25. Mai hat die Datenkrake im Schnitt alle zwei Sekunden einen neuen Messwert gespeichert, über 146 Tage lang.
- number: 6 099 303 rows, 2,07 s per row, 41 752 per day | n: 4 948 131 + 1 151 172 | window: 2026-05-25 20:06 to 2026-10-18 22:08
- source: video_stats, channel_stats | sql: sql/08_one_row_every_two_seconds.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: An average over the 207-hour blackout and the ramp-up; the busiest day (2026-07-05) had 55 988 video polls alone.
- verdict: SURVIVES

Exact: 4.948.131 + 1.151.172 = 6.099.303 rows, 2026-05-25 20:06 to 2026-10-18 22:08 (146,08 days), 2,07 s per row. sql: v05_durations_scale.sql

<!-- A129 A-growth -->
### Only 9 % of the first month on day one at Tipps, Tests & News
- fact: Long-form videos of Marc testet... get 61 % of their 30-day views in the first 24 hours; at Tipps, Tests & News it is 9 %, at WeLoveTech 12 %.
- de: Bei Marc testet... kommen 61 % der Aufrufe des ersten Monats schon am ersten Tag, bei Tipps, Tests & News nur 9 %.
- number: 61 % (n=18) vs 9 % (n=25) vs 12 % (n=48) | n: 468 long-form | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Tipps, Tests & News view counts are noisy in the first hours (different values at the same minute); the 24 h value is interpolated between polls up to 6 h apart. Overlaps the half-life candidate; use one of the two.
- verdict: SURVIVES

Own interpolation (24 h bracket at most 6 h, 30 d bracket at most 24 h, blackout excluded, Tipps cleaned, streams over 1 h dropped): Marc testet... 61,1 % (n 17), Tipps, Tests & News 8,8 % (28), WeLoveTech 11,6 % (63). Holds on each side of 24 Aug (Marc 61/56, Tipps 7/10, WeLoveTech 13/12).
sql: v25_day_one_share.py

<!-- C133 C-thumbnails -->
### One in eleven thumbnails is mostly one colour
- fact: On 1 870 of 20 297 thumbnails (9.2 %) a single colour covers more than half the image (7.1 % of long-form); Meine smarte Welt has the highest share (40 of 73 long-form, 55 %), and the record is a night "Timelapse 25. August 2016" by Tipps, Tests & News at 93.7 % near-black.
- de: Auf fast jedem zehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten.
- number: 1 870 (0,092); long-form 880 (0,071); Meine smarte Welt 0,548 | n: 20 297 | window: all
- source: thumbnail_features, videos, channels | sql: sql/11_mostly_one_colour.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: For Shorts (12,5 %) much of it is black bars. dominant[] is sorted largest first (checked, 0 misordered rows).
- verdict: SURVIVES

Exact: 1.870 of 20.297 (9,2 %), long-form 880 (7,1 %), Shorts 12,5 %; Meine smarte Welt 40 of 73; record srvkVLW_ZEo at 0,937 #010101. sql: v13_thumbnails.sql

<!-- D137 D-language -->
### Hardly any swearing, and when, it's "verdammt gut"
- fact: In 23 million words there are 1 571 swear words, one per 14 700 words, against 14 220 times "super"; the most swearing channel, T-Flow Smart Home (28 per 100 000 words), mostly says "verdammt", 42 times in "verdammt gut", and Daniel Klozbücher / IT-ION GmbH has 4 in 905 613 words.
- de: Die Szene flucht kaum, ein Schimpfwort auf 14.700 Wörter, und beim Spitzenreiter T-Flow ist es meistens „verdammt gut“.
- number: 1 571 / 23 037 047; super 14 220; T-Flow 159 (28,3 per 100 000); IT-ION 4 | n: all words | window: all
- source: transcript_segments, videos, channels | sql: sql/10_swearing.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: list is scheiße/scheiß*/verdammt*/mist/kacke/shit/fuck*; "verdammt" is mostly an intensifier, without it the top three are within 2 per 100 000 of each other. The "verdammt gut" count (42) is the last statement of the sql. YouTube bleeps some words as "[ __ ]" (32 in the corpus).
- de (corrected): Die Szene flucht kaum, ein Schimpfwort auf 14.700 Wörter, und bei T-Flow Smart Home, das am meisten flucht, ist es fast immer ein „verdammt“.
- score (corrected): surprise 1 concreteness 2 robustness 0 tellability 2 visual 0 = 5
- verdict: WEAKENED: T-Flow ties with Tristans Smartes Heim, and only a quarter of its swearing is "verdammt gut"

Own count: 1.568 swear words (explorer 1.571), one per 14.644 words; 'super' 14.197. T-Flow 159 = 28,4 per 100.000, Tristans Smartes Heim 28,2, SmartHütte 24,9: a tie at the top.
T-Flow's 159: 117 'verdammt', 18 'mist'; 'verdammt gut' 42 (26 %). 'Meistens verdammt gut' is wrong, 'meistens verdammt' is right. IT-ION 4 in 902.089 words.
sql: v06_word_counts.py

<!-- E141 E-sponsors -->
### About a minute of ad per sponsored video
- fact: A video with a SponsorBlock sponsor segment spends a median 70 s on it, 5.7 % of its runtime; at Spiel und Zeug it is 7.0 %, at c't 3003 4.6 %. Across all 932 checked videos it is 1.8 %.
- de: Wenn ein Video Werbung hat, dauert sie im Mittel 70 Sekunden, das sind knapp 6 % der Laufzeit.
- number: median 70 s per video, 65,5 s per segment, 5,72 % of sponsored runtime, 5,1 hours in total | n: 257 videos, 285 segments | window: all
- source: ad_segments, video_ad_segments | sql: sql/10_sponsor_runtime_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: SponsorBlock covers mostly two channels and depends on volunteer submissions; "1,8 % of all checked runtime" is a floor, not a rate.
- de (corrected): Wenn bei c't 3003 oder Spiel und Zeug Werbung im Video läuft, dauert sie im Mittel gut eine Minute, das sind knapp 6 % der Laufzeit.
- score (corrected): surprise 1 concreteness 2 robustness 0 tellability 2 visual 0 = 5
- verdict: WEAKENED: two channels make 235 of the 257 videos; the sentence must name them

Exact: 285 SponsorBlock sponsor segments, 257 videos, median 70,0 s per video, 5,72 % pooled, 1,8 % of all 932 checked videos.
c't 3003 123 and Spiel und Zeug 112 of the 257 videos; next simon42 12. The original sentence generalises SponsorBlock volunteers' coverage of two channels to every video with an ad.
sql: v28_sponsor_runtime.sql

<!-- F145 F-replayed -->
### The second hotspot is four and a half minutes away
- fact: The second-highest point of a long-form curve (at least 6 markers from the peak) lies a median 30 % of runtime, 274 s, away from the peak; in 22 % of videos it reaches 0,9 or more, so about one video in five has two near-equal hotspots. It comes before the main peak in 46 % of videos.
- de: Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel viereinhalb Minuten auseinander.
- number: gap median 30 markers / 274 s; second peak ≥ 0,9: 22,4 %; before main peak 46 % | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/09_second_peak.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: The gap depends on the "at least 6 markers apart" rule; per channel it ranges from 16 % (Daniel Klozbücher) to 39 % (Spiel und Zeug).
- de (corrected): Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel knapp fünf Minuten auseinander.
- verdict: SURVIVES

Premieres kept: 1.833 videos, gap median 31 markers / 272 s, second peak >= 0,9 in 23,3 %, before the main peak 46,3 %. The sentence pairs 'jedes fünfte' with the gap, and among those 427 videos the gap is 290 s, so 'knapp fünf Minuten'.
sql: v15_heatmap.sql

<!-- H149 H-durations -->
### The pandemic livestream year
- fact: In 2020 the niche streamed 155 hours (137 streams, median 54 minutes), against 33 hours in 2019 and 42 hours in 2021.
- de: Im Corona-Jahr 2020 waren die Kanäle fast fünfmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück.
- number: 33 h (2019), 155 h (2020), 42 h (2021) | n: 253 livestreams 2019–2021 | window: 2019–2021
- source: videos | sql: sql/11_livestream_2020.sql | figure: none
- score: surprise 1 concrete 2 robust 0 tellability 2 visual 1 = 6
- caveat: Three channels make 130 of the 155 hours (Tipps, Tests & News 60 h, mostly Star Citizen; Spiel und Zeug 44 h; SmartHome yourself 26 h); `was_livestream` also counts premieres; the pandemic link is a reading, not tested.
- verdict: SURVIVES

Exact: 2019 32,8 h (55), 2020 155,3 h (137, median 54 min), 2021 42,3 h. Streams of at least 1 h only: 16,7 / 124,2 / 30,1 h, so it is not premieres. All long-form hours doubled too (204 to 396 h), the livestream share still goes 16 % to 39 % to 14 %. Three channels carry it, robustness 0 stays.
sql: v26_livestream_2020.sql

<!-- I153 I-history -->
### 20 of 47 channels started with smart home, SmartHomeFox with vacuum cleaners
- fact: 20 of the 47 channels had a smart-home keyword in their very first title; the others had a past first: SmartHomeFox posted 178 videos (starting with a Vorwerk mite vacuum, rODkrUhI6nA) before its first smart-home keyword title on 2024-05-15, and 176 of its 965 titles are about vacuums; c't 3003 needed 204 videos until "Du WILLST Home Assistant (glaub mir)" (2024-10-09).
- de: Nur 20 von 47 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet.
- number: 20 of 47; 178 uploads; 176 vacuum titles | n: 47 channels | window: all
- source: videos, channels | sql: sql/08_found_topic.py | figure: none
- score: surprise 1 concreteness 1 robustness 1 tellability 2 visual 1 = 6
- caveat: keyword regex; a robot vacuum is arguably smart home, so "found its topic" depends on the word list.
- verdict: SURVIVES

20 of 47 with the explorer's keyword list, 22 with a broader one (smarte, Saugroboter, Steckdose, Thermostat, WLAN ...). c't 3003 index 204 confirmed.
SmartHomeFox's first keyword hit is itself a robot-vacuum video tagged #smarthome, so the line is the word list. The '176 vacuum titles' undercounts: most of its first 178 titles are brand-only cleaning-device tests (Dyson, Tineco, Dreame, Roborock), so 'vor allem Staubsauger' holds.
sql: v27_found_topic.py

<!-- J157 J-comments -->
### Only one comment in 350 corrects the creator
- fact: Across 824,675 collected comments the correction phrases ("stimmt nicht", "kleine Korrektur", "kleiner Hinweis" …) match 2,361 times (0.29 per 100), 57 times rarer than "Danke" (16.4 per 100). No channel goes above 0.43.
- de: Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 57-mal häufiger vor.
- number: 0,29 per 100; 1 in 349; 57x | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsTotal) | sql: sql/14_corrections_rare.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Regex-based, so it misses corrections without these phrases. The Danke count includes the creators' own thanks.
- verdict: SURVIVES

Exact: 2.361 correction matches / 824.675 = 0,29 per 100, 1 in 349; gratitude 135.396 = 57x; highest channel with >= 1.000 comments 0,43 (smart home & more).
For the curator: 824.675 (analysis totalComments, includes replies) and M169's 793.456 (comment_counts) are different counts; do not show both.
sql: v18_danke_culture.py

<!-- K161 K-network -->
### The bridge word is "HA", not "Home Assistant"
- fact: On the keyword map the word with the highest betweenness (the best bridge between topic groups) is the abbreviation "HA" (0.050, 93 neighbours in 17 communities), while the full name "Home Assistant" ranks only 72nd (0.007).
- de: Die wichtigste Brücke zwischen den Themen auf unserer Wörter-Karte ist die Abkürzung „HA“, der ausgeschriebene Name Home Assistant landet erst auf Platz 72.
- number: 0.0496 vs 0.007; rank 1 vs 72 | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords) | sql: analysis/funfacts-2026-10-18/K-network/sql/08_keyword_bridge.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 0 = 6
- caveat: Unweighted betweenness on the pruned backbone; "Home Assistant" is a curated brand node merged from aliases, "HA" is a plain token, so the two are built differently.
- verdict: SURVIVES

Exact betweenness recount: HA 0,0496 (degree 93), Unterseite second 0,0448; Home Assistant 0,007, rank 72. sql: v19_keyword_map.py

<!-- L165 L-music-posts -->
### Chart hits in a smart-home corpus
- fact: Among the credits are Mariah Carey twice (Christmas Shorts by Spiel und Zeug and Alex Kly), Oimara's "Wackelkontakt" under a Home Assistant Short by Tech_Sweety I Svetlana, Mozart's Lacrimosa under c't 3003's ChatGPT image generator Short, and Daft Punk twice.
- de: Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und c't 3003 hat den ChatGPT-Bildgenerator mit Mozarts Requiem unterlegt.
- number: 12 credits from 8 mainstream artists | n: 270 music credits | window: videos 2022-04-07 to 2026-09-08
- source: music_tracks, videos, channels | sql: sql/08_chart_hits_in_smart_home.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Hand-picked list of well-known artists, so it is an anecdote, not a statistic.
- verdict: SURVIVES

Rows confirmed: Daft Punk under SmartHomeFox and Flotomation Shorts; Oimara 'Wackelkontakt' under Tech_Sweety I Svetlana IIK0xsExyiY; Mozart Lacrimosa (Requiem KV 626) under c't 3003 kdg3t1ZGW5o; Mariah Carey under Alex Kly 00sG2xMgAn8 and Spiel und Zeug sGup_z6QsFk. 271 credits with an artist. sql: v23_music.sql

<!-- M169 M-scale -->
### 793 456 comments collected, none of them published
- fact: The collector has fetched 793 456 comments on 17 083 videos; the open data has only aggregates of them.
- de: Wir haben fast 800.000 Kommentare eingesammelt, veröffentlicht werden davon aber nur Statistiken, kein einziger Kommentar selbst.
- number: 793 456 comments, 17 083 videos | n: 23 210 | window: fetches to 2026-10-18
- source: comment_counts | sql: sql/15_comments_collected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: This is our fetch coverage, sprint-like and uneven (trap 12), not YouTube's comment counter.
- verdict: SURVIVES

Exact: sum(comment_counts.total_fetched) 793.456 over 17.083 videos. See J157 for the 824.675 figure. sql: v05_durations_scale.sql

<!-- O173 O-what-works -->
### A longer break before an upload does not help
- fact: Within a channel, the number of days since the previous long-form upload has no relation to views at 72 h (8 channels +, 6 −, pooled rho +0,009, p 0,85), and neither do other uploads, Shorts included, in the following 72 h (pooled −0,014).
- de: Eine längere Pause vor dem nächsten Video bringt im eigenen Kanal keine zusätzlichen Aufrufe, und ein Short kurz danach nimmt dem Video auch keine weg.
- number: gap 8+/6−, pooled +0,009 (p 0,85); uploads in next 72 h 6+/7−, pooled −0,014 (p 0,75); Shorts in next 72 h 4+/6−, pooled 0,000; median gap 2,8 days | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/10_upload_spacing_nulls.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Gap counts long-form uploads of any date, including Streams-tab ones; channels with a strict schedule have little spread.
- verdict: SURVIVES

Own 72 h sample (see O017): days since previous long-form +8/-5, pooled within rho +0,028 (p 0,55); uploads in the next 72 h +6/-7, -0,014; Shorts in the next 72 h +6/-7, -0,022. Median gap in my sample 4,0 days (explorer 2,8; not in the sentence).
sql: v11_title_thumb_nulls.py

## Summary

| id | fact title | explorer score | verdict | corrected score | note |
|---|---|---|---|---|---|
| A001 | 725,000 views, five new likes | 10 | SURVIVES | 10 | recount exact (2.254 to 724.629, likes 92 to 97); surge starts 28 Aug; n=1 is the point |
| B005 | The most common title length is the maximum: 100 characters | 9 | SURVIVES | 9 | 340/298/289 exact; long-form only 32 channels hit 100 (34 incl. Shorts); two channels carry the spike |
| D009 | Each "in the end" word has one owner | 9 | SURVIVES | 9 | all four word counts exact; spread over 204 videos |
| G013 | Monday is the dead day for long videos | 9 | SURVIVES | 9 | 7,9 / 21,9 / 21,7 % reproduced (zero-filled grid), holds in UTC and last two years; contradicts audit §25 wording |
| O017 | Within a channel, title and thumbnail tell you nothing about views | 9 | SURVIVES | 9 | own 72 h sample: title length +8/-5, pooled rho -0,01; null replicates |
| B021 | Questions, numbers, exclamation marks: no recipe wins title tests | 8 | SURVIVES | 8 | question-mark null replicates (80:75 with my own test definition); don't quote 'shorter wins' |
| B025 | 246 Star Citizen videos in a smart-home corpus | 8 | SURVIVES | 8 | 246, all Tipps, Tests & News; second opening under two tokenizers |
| C029 | Face or no face is a channel decision | 8 | SURVIVES | 8 | exact; 53 % is per thumbnail, channel mean is 60 %, wording fixed |
| D033 | Twice as fast | 8 | SURVIVES | 8 | 212,7 vs 98,4 wpm; tokens/duration agrees |
| E037 | Six channels, one brand, three days: Aqara at the Prime Deal Days | 8 | WEAKENED | 8 | raw descriptions add haus:automation '(Werbung) Aqara'; say 'mindestens sieben' |
| H041 | Shorts are a third of the uploads but a sliver of the airtime | 8 | SURVIVES | 8 | exact |
| I045 | The biggest channel spent 16 years on everything but smart home | 8 | WEAKENED | 7 | 1.392 is only to the first #smarthome title; a thermostat (2023-11), smart plug and smart lock (2024-08) came earlier |
| J049 | The "Danke" culture follows the creator who answers | 8 | WEAKENED | 7 | numbers exact, but creator replies exceed the Danke matches at simon42 and others; the sentence must not credit the audience |
| K053 | The most common noun in the transcripts is a caption tag | 8 | WEAKENED | 8 | case-sensitive LIKE missed 772 '[musik]' transcripts; 605 spoken is right |
| L057 | Poll votes beat likes every single time | 8 | SURVIVES | 8 | 116 of 116, median 20,5, within channel 22 of 22 reproduced |
| O061 | Friday-to-Sunday uploads do better inside their own channel | 8 | WEAKENED | 7 | own sample 11 vs 2, FE +0,074 p 0,04; pre-24.08 strong, post-24.08 +0,035 p 0,52 |
| A065 | Spiel und Zeug reaches 1,000 views in 19 minutes | 7 | SURVIVES | 7 | 19,4 min (n 14) vs 25 h (n 15); fastest 4JKOQbgOlig 12,7 min |
| B069 | Exclamation marks went from rare to every third title | 7 | SURVIVES | 7 | by-year shares exact; 8 of 9 old channels rose, +23 points |
| C073 | SmartHütte uses one image for every video | 7 | SURVIVES | 7 | exact; second hash is 3 rows at 480 px, Hamming 18 |
| D077 | Verbal tics: "halt" and "natürlich" | 7 | SURVIVES | 7 | exact; both channels rank first for their word |
| D081 | 39 times War and Peace | 7 | SURVIVES | 7 | 23 Mio. words, 2.356 h exact; hours are video runtime, not talking, wording fixed |
| F085 | WeLoveTech's viewers skip the greeting and land on the product name | 7 | SURVIVES | 7 | with premieres kept 61 % of 170, peak at marker 0 never; 'genau da' softened |
| G089 | PowerHausAI: every second Sunday, like clockwork | 7 | SURVIVES | 7 | exact |
| G093 | The 3 am channel | 7 | SURVIVES | 7 | exact in Berlin time, also holds in UTC |
| H097 | Steuer dein Leben never lands just under eight minutes | 7 | SURVIVES | 7 | 15 vs 0 and 9 in 8:00-8:05 exact (n 166); whole 7:00-7:59 is empty |
| I101 | Tristans Smartes Heim was silent for 12.9 years | 7 | SURVIVES | 7 | exact, 4.698 days |
| I105 | Half of all videos are younger than September 2024 | 7 | SURVIVES | 7 | exact; the upload comparison rests on Shorts (long-form 1.991 vs 4.918) |
| J109 | 28 people commented under at least 49 c't 3003 videos | 7 | SURVIVES | 7 | exact from analysis_comments_channel |
| K113 | The most connected word on the map is "Unterseite" | 7 | SURVIVES | 7 | degree 183/166/149 exact; the words come from transcripts |
| L117 | One post for every 42 uploads | 7 | WEAKENED | 6 | 49 posts exact; drop '27 silent' (9 never captured, 1 stale since 23 Aug) |
| M121 | We polled a video for 56 days before it went online | 7 | SURVIVES | 7 | exact (151 / 129 / 50.499; record 56,1 days, 795 polls) |
| M125 | One new data point every two seconds, for 146 days | 7 | SURVIVES | 7 | exact |
| A129 | Only 9 % of the first month on day one at Tipps, Tests & News | 6 | SURVIVES | 6 | 61 / 9 / 12 % reproduced, holds on both sides of 24 Aug |
| C133 | One in eleven thumbnails is mostly one colour | 6 | SURVIVES | 6 | exact |
| D137 | Hardly any swearing, and when, it's "verdammt gut" | 6 | WEAKENED | 5 | T-Flow 28,4 vs Tristans 28,2 per 100.000 is a tie; 42 of 159 are 'verdammt gut', 117 'verdammt' |
| E141 | About a minute of ad per sponsored video | 6 | WEAKENED | 5 | numbers exact, but c't 3003 + Spiel und Zeug are 235 of 257 videos |
| F145 | The second hotspot is four and a half minutes away | 6 | SURVIVES | 6 | reproduced; gap among the near-equal pairs is 290 s, wording 'knapp fünf Minuten' |
| H149 | The pandemic livestream year | 6 | SURVIVES | 6 | exact; streams over 1 h alone go 17 to 124 to 30 h, so not premieres |
| I153 | 20 of 47 channels started with smart home, SmartHomeFox with vacuum cleaners | 6 | SURVIVES | 6 | 20 of 47 (22 with a broader list); '176 vacuum titles' undercounts, 'vor allem Staubsauger' holds |
| J157 | Only one comment in 350 corrects the creator | 6 | SURVIVES | 6 | exact; 824.675 here vs 793.456 in M169 are different counts |
| K161 | The bridge word is "HA", not "Home Assistant" | 6 | SURVIVES | 6 | exact betweenness recount |
| L165 | Chart hits in a smart-home corpus | 6 | SURVIVES | 6 | all credits confirmed |
| M169 | 793 456 comments collected, none of them published | 6 | SURVIVES | 6 | exact |
| O173 | A longer break before an upload does not help | 6 | SURVIVES | 6 | own sample: gap +8/-5, pooled +0,03; next-72h uploads null |
