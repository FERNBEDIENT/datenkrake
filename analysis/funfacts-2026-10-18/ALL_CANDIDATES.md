# All candidates (176)

<!-- A001 A-growth -->
### 725,000 views, five new likes
- fact: Alex Kly's video kiu5DGCIEBw went from 2,254 views and 92 likes on 24 Aug 2026 to 724,629 views and 97 likes at its last poll on 24 Sep: 320 times the views, 5 more likes.
- de: Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.
- number: 2,254 -> 724,629 views; 92 -> 97 likes | n: 1 video | window: 2026-08-24 to 2026-09-24
- source: video_stats, videos | sql: sql/17_alex_kly_views_vs_likes.sql, sql/12_surge_without_likes.sql | figure: figures/mit-hinweisen/aufrufe-ohne-likes.png, figures/ohne-hinweise/aufrufe-ohne-likes.png (data figures/aufrufe-ohne-likes.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Where the views came from is not public (no traffic source, no watch time); do not say or imply "bought". The video is cool tier and was last polled 2026-09-24, so the count today is higher. The surge starts four days after the 24 Aug counting change, but a ×320 jump is far beyond the ~2× that change explains.
- verdict:

<!-- A002 A-growth -->
### Tipps, Tests & News overtook Spiel und Zeug as the biggest channel
- fact: On 19 June Tipps, Tests & News was 108,000 subscribers behind Spiel und Zeug, the biggest channel in the corpus; on 1 October (first poll ahead 07:29 UTC) it took the lead and now stands at 437,000 vs 417,000. It alone took 38.4 % of all subscribers gained by the 47 channels since 19 June (143,000 of 372,548).
- de: Im Juni lag Tipps, Tests & News noch 108.000 Abonnenten hinter Spiel und Zeug, seit dem 1. Oktober ist es der größte Kanal, den wir beobachten, und allein 38 % aller neuen Abonnenten der 47 Kanäle gingen dorthin.
- number: gap -108,000 -> +20,000; overtake 2026-10-01; 143,000 = 38.4 % of 372,548 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats, channels | sql: sql/08_tipps_tests_overtakes_spiel_und_zeug.sql, sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: figures/mit-hinweisen/abonnenten-ueberholt.png, figures/ohne-hinweise/abonnenten-ueberholt.png (data figures/abonnenten-ueberholt.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Subscriber counts are display-rounded to 3 significant figures (steps of 1,000 here), so the overtaking day is exact only to within about a day. Some channels were onboarded on 19 June, which is why the window starts then.
- verdict:

<!-- E003 E-sponsors -->
### The end of the ad is the most replayed moment
- fact: In 117 of 231 videos with a SponsorBlock sponsor segment and a heatmap (50.6 %), the single most replayed marker sits at the end of the sponsor read (marker containing end_ms ±1); chance would be about 3 %. For self-promotion it is 2 of 32, for like/subscribe reminders 0 of 9.
- de: In jedem zweiten Video mit Werbeblock ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- number: 117 / 231 = 50,6 % (c't 3003 69/112 = 61,6 %, Spiel und Zeug 46/104 = 44,2 %); median score in the 5 s after the end = 1,0 | n: 231 videos | window: all (heatmaps captured to 2026-10-18)
- source: ad_segments, heatmap_markers | sql: sql/01_peak_at_ad_end.sql, sql/01_peak_at_ad_end_figure.py | figure: figures/mit-hinweisen/werbung-ende-replay.png, figures/ohne-hinweise/werbung-ende-replay.png
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: "Most replayed" counts seek landings; the mechanism (manual skip or SponsorBlock auto-skip, which by default skips only the sponsor category) is inferred, not observed. The kiosk's per-channel repeat curve with ad overlay may already show the spike.
- verdict:

<!-- J004 J-comments -->
### WeLoveTech answers more often than its viewers comment
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech stehen 21.361 Antworten des Kanals, aber nur 12.348 Kommentare von Zuschauern. Der Kanal schreibt also fast doppelt so viel wie sein Publikum, bei c't 3003 sind es 4 Antworten auf 100 Kommentare.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Only fetched replies are counted, and the creator is identified by authorIsCreator. If reply fetching was incomplete, the true ratio would be higher, not lower.
- verdict:

<!-- B005 B-titles -->
### The most common title length is the maximum: 100 characters
- fact: Among long-form videos the single most frequent title length is exactly 100 characters, YouTube's limit (340 titles), ahead of 99 (298) and every "natural" length (best: 67 characters, 289); 34 of 47 channels have hit the limit at least once.
- de: Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also exakt das Maximum, das YouTube überhaupt zulässt.
- number: 340 at 100, 298 at 99, 289 at 67 | n: 14.962 long-form titles without "@" | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/06_hundred_char_wall.sql | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/hundred-wall.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: two channels carry the spike (WeLoveTech 100 of 942 titles at exactly 100, smartrev 82 of 734); without them 100 characters (163) is no longer the mode (59 characters, 282). Say "two channels write to the wall" if asked.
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

<!-- C007 C-thumbnails -->
### WeLoveTech redesigned its thumbnails overnight in February 2025
- fact: In the 12 months before February 2025, 86.5 % of WeLoveTech's long-form thumbnails showed a face, with 34 words of text on average; in the 12 months from February 2025 it is 6.0 % with 9.5 words (at 1280 px only, all-time: 82 % → 5 %).
- de: Bis Januar 2025 war auf 87 % der WeLoveTech-Thumbnails ein Gesicht zu sehen, seit Februar 2025 nur noch auf 6 %, und der Text ist von 34 auf 10 Wörter geschrumpft.
- number: face 0,865 → 0,060; words 34,3 → 9,5 | n: 133 / 217 long-form (12 months each side); all-time 509 / 399 | window: 2024-02-01 to 2026-01-31 (all-time split 2025-02-10)
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/02_face_switch.sql (scan: sql/02_face_switch_scan.py) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The faces detected before the switch were small (mean biggestFaceFrac 0,011), so some of the old "faces" may be small inset photos. The text drop does not depend on that.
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

<!-- D009 D-language -->
### Each "in the end" word has one owner
- fact: Jan Pörtner says 66 % of all "letztendlich" in the corpus (1 223 of 1 854) while speaking 2,2 % of the words; smarterkram | Olli says 70 % of all "letztlich" (366 of 526) with 1,6 % of the words, and Spiel und Zeug 71 % of all "offenbar" (507 of 711).
- de: Zwei von drei „letztendlich“ in 23 Mio. Wörtern sagt ein einziger Mann, nämlich Jan Pörtner, und das „letztlich“ gehört fast genauso exklusiv Olli von smarterkram.
- number: letztendlich 1.223 / 1.854 (66,0 %), 2,40 vs 0,028 per 1 000 words (86x the rest); letztlich 366 / 526 (69,6 %); offenbar 507 / 711 (71,3 %); schlussendlich Tristans Smartes Heim 153 / 385 (39,7 %) | n: 23 037 047 words, 47 channels | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: ASR could in principle swap "letztlich" and "letztendlich"; the per-channel skew is too large for that to matter, and the word shows up in 204 of Jan Pörtner's 394 videos, so it is not one video.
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

<!-- F011 F-replayed -->
### The most replayed moment is the second the ad ends
- fact: In 97 of 244 heatmap videos with a SponsorBlock-marked sponsor read (40 %), the replay peak is the marker in which the sponsor read ends; a random marker would hit that point 2,7 times. Self-promo and "interaction" segment ends get the peak 1 of 71 and 0 of 77 times. Aligned on the ad end, the mean score jumps from 0,12 during the read to 0,68 at its end.
- de: Bei 97 von 244 Videos mit markierter Werbung ist die meistgesehene Stelle genau der Moment, in dem die Werbung aufhört, also da, wo alle landen, die vorspulen.
- number: 97 of 244 (39,8 %), expected 2,7; selfpromo 1/71, interaction 0/77; aligned mean 0,12 before vs 0,68 at the end | n: 244 videos (270 sponsor segments in the aligned curve) | window: all
- source: heatmap_markers, ad_segments, videos, channels | sql: sql/01_sponsor_end_peak.sql, sql/01b_sponsor_end_aligned_curve.sql | figure: figures/mit-hinweisen/werbeende.png, figures/ohne-hinweise/werbeende.png (data figures/werbeende.csv)
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: 225 of the 244 videos are c't 3003 (59 of 116 hit) and Spiel und Zeug (36 of 109), because SponsorBlock data exists mostly for those two; it is a two-channel fact. "Vorspulen" is the plausible reading (manual skip or SponsorBlock auto-skip landing there), the data does not show the skip itself.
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

<!-- G013 G-rhythm -->
### Monday is the dead day for long videos
- fact: Across the 38 channels with at least 50 long-form videos, Monday carries on average 7.9 % of a channel's long-form uploads, against 21.9 % on Friday and 21.7 % on Sunday; 32 of the 38 channels publish less than one seventh of their long videos on Mondays. Shorts are flat (Monday 14.3 %).
- de: Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 8 % pro Kanal, am Freitag und am Sonntag dagegen jeweils 22 %.
- number: 7,9 % Mo vs 21,9 % Fr / 21,7 % So (channel-weighted); pooled 9,1 % vs 18,4 % / 19,1 %; since 2024-10-18 pooled 9,6 % vs 18,6 % / 20,8 % | n: 15 012 long-form videos, 38 channels | window: all, checked again for 2024-10-18 to 2026-10-18
- source: videos | sql: sql/02_monday_dead_day.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Weekday is taken in Berlin time from `published_at`. The audit says "no consistent days of the week"; that was about views, and this is upload volume, so it does not contradict it.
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

<!-- G015 G-rhythm -->
### Scheduled uploads went from rare to almost half
- fact: In 2011 only 1.6 % of long-form uploads went live at minute :00 (the mark of a scheduled publish); by 2024 it was 46.6 %. The per-channel average (channels with >= 20 long videos that year) rose from 2.2 % to 49.0 % over the same years, so this is channels changing their habits, not only new channels.
- de: 2011 ging nur jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- number: 1,6 % (2011) → 46,6 % (2024); 38,2 % in 2026 so far | n: 15 012 long-form videos | window: 2010 to 2026-10-18
- source: videos | sql: sql/03_full_hour_rise.sql, sql/03_full_hour_rise_figure.py | figure: figures/mit-hinweisen/volle-stunde.png, figures/ohne-hinweise/volle-stunde.png (data figures/volle-stunde.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Minute :00 is a proxy; a creator can schedule 16:30 (CTech&Media) or 07:22 (pixeledi), and a manual upload can land on :00 by chance (expected 1.7 %). 2025 dips to 33 %, and the per-channel mean dips the same way (32.8 %); I have not found why.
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

<!-- O017 O-what-works -->
### Within a channel, title and thumbnail tell you nothing about views
- fact: None of 13 title and thumbnail features (title length, number, question mark, exclamation mark, CAPS word, emoji, face, face size, text words, brightness, saturation, colourfulness, description versions) goes the same way in a third of channels without going the other way in a sixth; title length is +/− in 9 vs 5 channels with a pooled within-channel correlation of −0,006.
- de: Innerhalb eines Kanals sagt die Titellänge nichts über die Aufrufe: In neun Kanälen laufen längere Titel etwas besser, in fünf etwas schlechter, und zusammen kommt praktisch null heraus.
- number: title length 9+/5−, pooled rho −0,006 (p 0,89); question mark 5+/7−, pooled −0,010 (p 0,82); brightness 5+/9−, pooled −0,014 (p 0,77); best of the 13 pooled |rho| 0,077 (number in title, text words) | n: 505–507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_descriptions | sql: analysis/funfacts-2026-10-18/O-what-works/sql/02_title_thumbnail_nulls.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 1 robustness 2 tellability 2 visual 2 = 9
- caveat: 14 channels of 20–89 videos each; a per-channel effect of rho ≈ 0,2 would be hard to see in one channel, so "nothing" means "no shared effect larger than about 0,1", not "zero everywhere". The thumbnail features describe the current thumbnail only.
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

<!-- A019 A-growth -->
### Shorts fade faster than long videos on every channel
- fact: In all 9 channels with at least 8 Shorts and 8 long videos to compare, Shorts reach half of their 30-day views sooner; the median channel's long videos take 2.6 times as long (appgefahren: Shorts 8 h, long videos 69 h; c't 3003 nearly equal, 26 h vs 28 h).
- de: Bei jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.
- number: 9 of 9 channels; median ratio 2.6 (pre-24-Aug 8/8 at ratio 3.6, post 4/5 at ratio 3.6) | n: 9 channels, 1,255 videos | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/03_shorts_vs_long_within_channel.py (uses sql/01_half_life_by_channel.py) | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Shorts and long videos are polled in different tiers; the half point is interpolated between polls up to 6 h apart, which blurs Shorts more.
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

<!-- B021 B-titles -->
### Questions, numbers, exclamation marks: no recipe wins title tests
- fact: In 279 decided title A/B tests (33 channels), the audience picked the version with a question mark 76 times and the version without 74 times; for numbers it is 45 to 49, for exclamation marks 61 to 53, and the shorter title won 45,7 % of 529 pairs.
- de: In 150 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 76-mal die Frage gewählt und 74-mal die ohne, das ist reiner Zufall.
- number: question 76:74, digit 45:49, exclamation 61:53, shorter wins 45,7 % | n: 279 tests, 529 winner-loser pairs | window: published 2026-05 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/01_ab_winner_traits.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a few channels make up most pairs (simon42 77, SmarthomeAssistent 64, c't 3003 60), and a null at n = 150 cannot rule out small effects; brand names in the pick come closest to an effect (43:26, p = 0,053).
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

<!-- B023 B-titles -->
### Titles of long videos almost doubled in length, then stopped
- fact: The average long-form title grew from 37 characters (2010) to 69 (2026), +26 characters within the same channel; it has been flat at 66 to 70 since 2021.
- de: Ein Videotitel war 2010 im Schnitt 37 Zeichen lang, heute sind es 69, aber seit 2021 wachsen die Titel nicht mehr.
- number: 37,3 to 69,2 chars; within-channel +26,5 | n: 14.932 long-form videos | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/07_title_length_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: 2010 has only 3 channels and 140 videos; these are today's titles of videos that still exist, so old titles may have been edited later.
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

<!-- B025 B-titles -->
### 246 Star Citizen videos in a smart-home corpus
- fact: The second most common two-word title opening, after "Home Assistant" (728), is "Star Citizen" (246), all from Tipps, Tests & News between December 2018 and August 2021.
- de: Nach Home Assistant beginnen die meisten Titel mit Star Citizen, 246 Videos, alle vom Kanal Tipps, Tests & News.
- number: 246 | n: 23.210 | window: 2018-12-23 to 2021-08-22
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: one channel by construction; that is the point.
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

<!-- C027 C-thumbnails -->
### Some channels A/B test nearly every thumbnail, others never
- fact: Of the long-form videos uploaded since 25 May 2026, CTech&Media ran a thumbnail A/B test on 19 of 20 and simon42 on 23 of 25, while Tipps, Tests & News tested 0 of 73, SmarthomeAssistent 0 of 60 and T-Flow Smart Home 0 of 38; WeLoveTech, the busiest uploader, tested 7 of 105.
- de: CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, Tipps, Tests & News hat das bei 73 neuen Videos kein einziges Mal gemacht.
- number: 19/20, 23/25 vs 0/73, 0/60, 0/38; WeLoveTech 7/105 | n: 33 channels with ≥ 8 long-form uploads since 2026-05-25 | window: 2026-05-25 to 2026-10-18
- source: thumbnails (custom_slot), videos, channels | sql: sql/01_thumbnail_ab_testers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: A test counts only if we saw a custom_slot. New videos are polled every 5 minutes, so few tests should be missed, but a test that ended before our first poll would be. The kiosk shows A/B variants per video; this per-channel rate is not a tile.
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

<!-- C029 C-thumbnails -->
### Face or no face is a channel decision
- fact: T-Flow Smart Home shows a face on 97.9 % of its long-form thumbnails and c't 3003 on 97.5 %, Aber Einfach on 5.0 % and Meine smarte Welt on 5.5 %; corpus-wide it is 53 %, and 5.3 % of all thumbnails show two or more faces (most often at achNina, 22.5 %, and Techpool, 21.9 %).
- de: Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und im Schnitt aller Kanäle auf gut der Hälfte.
- number: 0,979 (185/189), 0,975 (306/314) vs 0,050 (8/161), 0,055 (4/73); corpus 0,533; two or more 0,053 | n: 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/07_face_always_never.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Detector false positives mean "5 %" may be close to "never". Pooled, the detector finds more faces at 360 px, but T-Flow, c't 3003 and Aber Einfach all sit mostly at high resolution.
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

<!-- C031 C-thumbnails -->
### The palette: verdrahtet is two and a half times brighter than Tech_Sweety
- fact: The darkest channel by mean long-form thumbnail brightness is Tech_Sweety I Svetlana (0.25, average colour #493d36) and the brightest is verdrahtet (0.62, #a49e94), just ahead of Kleines Zuhause (0.61) and Daniel Klozbücher (0.60); the warmest is SmarterAtHome (warmRatio 0.52), the coolest Meine smarte Welt (0.12), and Smart-Live drifted from grey-blue (#889eac, 2019) to dark green (#536252, 2026) with brightness falling from 0.60 to 0.36.
- de: Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.
- number: 0,250 vs 0,621; Smart-Live 0,601 → 0,360 | n: 91 / 632; 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/09_channel_palette.sql, sql/09_palette_figure.py | figure: figures/mit-hinweisen/thumbnail-farben.png, figures/ohne-hinweise/thumbnail-farben.png (data: figures/thumbnail-farben.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: Pooled brightness effects are channel effects (audit). This describes the channels and says nothing about views. Averaged avgHex colours come out muddy by nature.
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

<!-- D033 D-language -->
### Twice as fast
- fact: Techpool speaks at a median 213 words per minute, Meine smarte Welt at 98, less than half that speed; measured only over minutes with at least 30 words the gap stays the same (213 vs 97), so it is not silence or screencasts.
- de: Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.
- number: 212,8 vs 98,4 wpm (spoken minutes: 213,0 vs 97,0); next fastest Jan Pörtner 207,9 and TechLicious 207,7 | n: 382 and 95 long-form videos | window: all
- source: analysis_video (wordsPerMinute, tokensPerMinute), videos, channels | sql: sql/06_fastest_slowest_talker.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: words are what the auto captions caught; ASR that drops words in fast or mumbled speech would understate the fast talker, not overstate.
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

<!-- E035 E-sponsors -->
### Like-and-subscribe reminders are skipped harder than the ads
- fact: Inside SponsorBlock "interaction" segments (like/subscribe reminders) the replay score drops to 0.44 of the surrounding 60 s, deeper than inside sponsor reads (0.63) and self-promotion (0.79); in the 30 videos that have both, the reminder dips deeper than the ad in 21.
- de: Die Bitte um Like und Abo wird stärker übersprungen als die Werbung selbst: Im selben Video fällt die Wiederholungskurve bei der Abo-Bitte in 21 von 30 Fällen tiefer als beim Sponsor.
- number: median ratio inside/around: interaction 0,44 (n 70), sponsor 0,63 (n 242), selfpromo 0,79 (n 63); paired 21 of 30 | n: 30 paired videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Interaction segments are short (median 10 s, about one heatmap marker) and often near the end of the video, where the curve falls anyway; the 60 s window controls only partly for that.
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

<!-- E037 E-sponsors -->
### Six channels, one brand, three days: Aqara at the Prime Deal Days
- fact: Between 4 Oct 2026 21:10 and 7 Oct 2026 13:49 UTC six channels (T-Flow Smart Home, SmartHome yourself, simon42, smartrev, Tristans Smartes Heim, Alex Kly) published a video naming Aqara as sponsor in the description, the widest one-week sponsor wave in the LLM subset; the next widest is four channels (Anker, Ecovacs).
- de: Zu den Prime Deal Days im Oktober hatten sechs Kanäle innerhalb von drei Tagen Aqara als Sponsor in der Videobeschreibung.
- number: 6 channels in 2 days 16 hours | n: 2 045 LLM videos with a sponsor entry | window: 2026-10-04 to 2026-10-07
- source: analysis_llm_video (description.sponsors), videos, channels | sql: sql/07_brand_waves.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: LLM subset only; videos outside it (for example Jan Pörtner's and Smart-Live's Aqara videos the same week) are not counted, so the wave may be larger. "Sponsor" is the LLM's reading of the description.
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

<!-- G039 G-rhythm -->
### Ten channels, one minute: the Home Assistant Community Showcase
- fact: On 9 September 2024 at 17:00, ten channels published their contribution to the joint "Home Assistant Community Showcase Sommer 2024" within 44 seconds (17:00:05 to 17:00:49); two more followed that evening. The record for most channels in one minute (11, with one unrelated pixeledi Short) belongs to that minute. The 2023 edition put six channels online between 20:00:00 and 20:00:30 on 30 July 2023.
- de: Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.
- number: 10 channels in 44 s (11 channels in the minute); 6 channels in 30 s in 2023 | n: 23 210 videos, all minutes | window: all
- source: videos, channels | sql: sql/01_showcase_same_minute.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: The pixeledi Short (ri9-cDsazeI, "Woran erkennt man, dass man ein #nerd ist?") in that minute is unrelated, so say ten, not eleven.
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

<!-- H041 H-durations -->
### Shorts are a third of the uploads but a sliver of the airtime
- fact: 8.198 of 23.210 videos (35,3 %) are Shorts, but even at the maximum allowed length they add at most 346 hours to the 3.734 hours of long videos (8,5 % of all airtime); at the 34-second median of the Shorts we can measure it is about 77 hours (2,0 %).
- de: Jedes dritte Video in der Nische ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, machten sie weniger als ein Zehntel der gesamten Sendezeit aus.
- number: 35,3 % of uploads, ≤ 8,5 % of hours (≈ 2,0 % at 34 s) | n: 23.210 videos | window: all
- source: videos | sql: sql/07_shorts_share_vs_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: `duration_s` is NULL for 7.827 Shorts, so Shorts hours are a bound (60 s before 2024-10-15, 180 s after), not a measurement; the 34-second median comes from the 371 Shorts with a duration, which are all ≤ 60 s.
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

<!-- H043 H-durations -->
### Techpool went from hour-long podcast to twelve-minute videos
- fact: Techpool's first 50 long videos (Feb to Nov 2020, numbered podcast episodes) had a median of 78,5 minutes, its last 50 have 12,7 minutes, the only channel with at least 100 long videos whose videos got clearly shorter (ratio 0,16).
- de: Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.
- number: 78,5 → 12,7 min | n: 493 long videos | window: 2020-02-08 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 2 concrete 2 robust 2 tellability 2 visual 0 = 8
- caveat: The break is one format switch at the turn of 2021 (2020 median 78,5, 2021 12,3), not a gradual trend; channel id UCGhqHo8Qfv1WSqFvK2eLugA.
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

<!-- I045 I-history -->
### The biggest channel spent 16 years on everything but smart home
- fact: Tipps, Tests & News (437,000 subscribers today, the largest in the corpus) uploaded 1,392 videos over 16.8 years, 247 of them Star Citizen gameplay (2018-12 to 2022-03), before its first smart-home title on 2024-10-09 (TStGaXJl7x0, a SwitchBot Lock Pro test); its oldest video is "PointUI Home 1.01b" from 2008-01-02 (gpm9kniUshI).
- de: Der größte Kanal im Datensatz, Tipps, Tests & News, hat 1.392 Videos hochgeladen, darunter 247 zu Star Citizen, bevor im Oktober 2024 zum ersten Mal Smart Home im Titel stand.
- number: 1 392 uploads before; 247 Star Citizen; 437 000 subscribers | n: 2 301 videos | window: 2008-01-02 to 2026-10-18
- source: videos, channel_stats | sql: sql/10_tipps_tests_history.sql, sql/08_found_topic.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "smart-home title" is a keyword regex (Smart Home, Home Assistant, Alexa, Hue, Zigbee, Shelly, ...); an earlier gadget test without those words would not count.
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

<!-- J047 J-comments -->
### One in five collected comments is written by the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) are replies by the channel owner under their own videos.
- de: Mehr als jeder fünfte Kommentar, den wir gesammelt haben, stammt gar nicht von Zuschauern, sondern vom Creator selbst, der unter seinen eigenen Videos antwortet.
- number: 22,2 % (182.916 / 824.675) | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel | sql: sql/15_superlatives.sql (pooled query) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Pooled across channels, so it is weighted toward channels whose comments we collected most completely.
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

<!-- J049 J-comments -->
### The "Danke" culture follows the creator who answers
- fact: smart home & more has the most gratitude phrases (49.3 per 100 comments), achNina the fewest (2.5). Across 39 channels the Danke rate rises with the creator's share of replies (Spearman 0.63), and the top four all have creators writing 40 to 45 % of the comments (simon42 39.8 %).
- de: Am meisten bedankt wird sich unter smart home & more, mit 49 Danke auf 100 Kommentare, bei achNina sind es nur 2,5. Und wo viel gedankt wird, antwortet fast immer auch der Creator selbst sehr viel.
- number: 49,3 vs 2,5 per 100; rho 0,63 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsRatePer100.gratitude, creatorReplies) | sql: sql/03_danke_culture.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The gratitude regex also counts the creator's own "Danke für dein Feedback", so part of the effect is mechanical. We cannot split the two without the raw texts.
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

<!-- J051 J-comments -->
### Half of Smartzeug's comments get a heart, appgefahren's almost none
- fact: 48.6 % of the comments collected under Smartzeug carry a creator heart (Flotomation | Flo 49.5 %), against 0.4 % on appgefahren, 0.7 % on SmartHomeFox and 0.9 % on Alles Automatisch.
- de: Bei Smartzeug bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei appgefahren nur jeder 250ste.
- number: 48,6 % vs 0,4 % | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (heartedCount, totalComments) | sql: sql/04_hearted_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The denominator includes replies, and on high-reply channels hearts can also sit on replies.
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

<!-- K053 K-network -->
### The most common noun in the transcripts is a caption tag
- fact: The most frequent capitalized term across all transcripts is "Musik" (4,254 videos), because YouTube's auto captions write "[Musik]": the tag appears in 3,901 of 13,321 transcripts (10,810 segments), while the word is spoken outside the tag in only 605 videos.
- de: Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 3.901 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- number: 4,254 videos with term "Musik"; 3,901 with "[Musik]"; 605 with spoken "Musik" | n: 13,321 transcripts | window: all
- source: analysis_network (scope transcript_terms), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/12_transcript_term_musik.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Spoken" is a regex for "Musik" as a standalone word outside brackets; compounds like "Musikstreaming" are not counted, and 12,711 of the transcripts are ASR anyway.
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

<!-- K055 K-network -->
### Every fifth collected comment is from the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) were written by the channel's own creator; at Smartzeug (46.8 %) and WeLoveTech (46.5 %, 21,361 comments) it is almost every second comment, at c't 3003 only 2.9 %.
- de: Fast jeder fünfte Kommentar, den wir gesammelt haben, kommt vom Kanal selbst, bei Smartzeug und WeLoveTech sogar fast jeder zweite.
- number: 22.2 % corpus; 46.8 % Smartzeug; 46.5 % WeLoveTech; 2.9 % c't 3003 | n: 824,675 comments, 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_comments_channel (data.creatorReplies, data.totalComments) | sql: analysis/funfacts-2026-10-18/K-network/sql/13_creator_comment_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: creatorReplies counts comments flagged author_is_creator by YouTube, replies included; if our fetch caught replies more completely on some channels, their share is inflated. Also overlaps with the comments theme; check for duplicates.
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

<!-- L057 L-music-posts -->
### Poll votes beat likes every single time
- fact: All 116 polls with a like count got more votes than likes, at a median of 20 votes per like (66 044 votes vs 1 319 likes in total); within each of 22 channels the median poll gets more votes than that channel's other posts get likes (median 9,3x).
- de: Eine Umfrage im Community-Tab bekommt im Mittel 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 116 Umfragen, die wir haben.
- number: 116 of 116; median 20,5 votes per like; within channel 22 of 22, median 9,3x | n: 136 polls (116 with likes), 22 channels with ≥ 2 polls and ≥ 2 other posts | window: posts as captured 2026-06-24 to 2026-10-18 (post ages up to 6 years)
- source: channel_posts | sql: sql/01_poll_votes_beat_likes.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Votes and likes are YouTube's display strings parsed to numbers; 20 polls show no like count at all and are left out.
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

<!-- M059 M-scale -->
### A quarter of new long videos get their description rewritten after upload
- fact: Of 949 long-form videos published since 29 May, 255 (26,9 %) changed their description at least once after we first saw it, against 1,2 % of Shorts; the median first change comes 7,1 hours after publishing, and 34,5 % of first edits add a link.
- de: Gut jedes vierte neue lange Video bekommt nach dem Hochladen noch eine neue Beschreibung, meistens innerhalb der ersten sieben Stunden, und oft kommt dabei ein Link dazu.
- number: 26,9 % (255 of 949); without Alles Automatisch 23,7 % (213 of 899, 35 channels); Shorts 1,2 % (26 of 2 170); median 7,1 h; 34,5 % add a link | n: 949 long-form videos | window: published 2026-05-29 to 2026-10-18
- source: video_descriptions, videos, channels | sql: sql/03_description_edits.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Edits are only visible while a video is still being polled; an edit after polling slowed down would be missed, so 26,9 % is a lower bound. Alles Automatisch (84 %) pre-schedules uploads and edits before release, which is why it is reported with and without.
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

<!-- O061 O-what-works -->
### Friday-to-Sunday uploads do better inside their own channel
- fact: In 12 of 14 channels, uploads published Friday to Sunday (Berlin time) rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads (1 against, 1 tie); median gain +12 percentile points, median per-channel rho +0.19.
- de: Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt zwölf Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 12 von 14 Kanälen.
- number: 12 for / 1 against / 1 zero of 14 channels; median mean percentile difference +0,12; FE OLS (channel × side, controls hour and log duration, SE clustered by channel) +0,095, p 0,008 | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/01_friday_to_sunday.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Carried by the pre-24.08. side (12 vs 1); after 24.08. only 9 channels can be tested and they split 5 vs 4. Also correlation: creators may hold their stronger videos for Friday (c't 3003 puts its regular videos on Friday and its c't 4004 episodes on Thursday). Without c't 3003 it is still 11 vs 1; strict sample without any Streams-tab video 10 vs 2.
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

<!-- O063 O-what-works -->
### Face or no face is a channel decision, not a video decision
- fact: In 11 of the 14 channels, at least 90 % of the eligible uploads have the same face status on the thumbnail (face, or no face); over the last twelve months it is 19 of 34 channels with at least 20 long-form thumbnails, so a face effect cannot be measured inside most channels.
- de: Ob ein Gesicht aufs Thumbnail kommt, entscheidet der Kanal und nicht das einzelne Video: In 11 von 14 Kanälen sehen neun von zehn Thumbnails in diesem Punkt gleich aus.
- number: 11 of 14 (sample); 19 of 34 (last 12 months, ≥ 20 thumbnails); all-face channels SmarthomeAssistent, simon42, Daniel Klozbücher / IT-ION GmbH (100 %); nearly faceless WeLoveTech (8 %) | n: 507 / 34 channels | window: 2026-05-25 to 2026-10-18; 2025-10-18 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/05_face_is_channel_constant.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Depends on the face detector in thumbnail_features (faces > 0); a mascot or a hand could be counted or missed. It explains why the audit's pooled face/brightness effects turned into channel effects.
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

<!-- A065 A-growth -->
### Spiel und Zeug reaches 1,000 views in 19 minutes
- fact: A long-form Spiel und Zeug video needs a median 19 minutes for its first 1,000 views; pixeledi Tech Hub needs about 25 hours. The fastest single video is Spiel und Zeug's "Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da!" at 12.7 minutes.
- de: Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei pixeledi Tech Hub dauert das gut einen Tag.
- number: 19.1 min (n=13; 19.1 pre / 19.6 post) vs 1,498 min (n=12); fastest 12.7 min (4JKOQbgOlig) | n: 426 long-form with clean crossing | window: published 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/04_time_to_1000.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Mostly channel size (Spiel und Zeug has 30 times pixeledi's subscribers); the fun part is the absolute speed, not a comparison of quality.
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

<!-- A067 A-growth -->
### SmartHomeFox crossed 100,000 subscribers
- fact: SmartHomeFox grew from 85,600 to 139,000 subscribers (+62 %), crossing 100,000 on 11 July 2026; the biggest relative gain of any channel above 10,000.
- de: SmartHomeFox hatte im Juni 85.600 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000.
- number: 85,600 -> 139,000, +62.4 %; 100,000 crossed 2026-07-11 11:54 UTC | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/06_subscriber_milestones.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Other milestones in the window: Tipps, Tests & News 300,000 (21 Jun) and 400,000 (17 Sep), simon42 250,000 (12 Sep), WeLoveTech 250,000 (5 Oct), Stecker Checker 50,000 (14 Jun), technik inside 30,000 (23 Aug), smattex 10,000 (21 Sep). Only channels above 10,000 compared, since Carsten's world (+233 %) and FERNBEDIENT (3 -> 103) start tiny.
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

<!-- B069 B-titles -->
### Exclamation marks went from rare to every third title
- fact: 0,7 % of long-form titles in 2010 had an exclamation mark, 32,4 % in 2025 (27,3 % in 2026); within the same channels the rise is +26,6 points; question marks went from 1,4 % to 26,0 %.
- de: 2010 hatte kaum ein Titel ein Ausrufezeichen, 2025 jeder dritte, und das liegt nicht an neuen Kanälen, sondern die alten schreiben selbst so.
- number: 0,7 % to 32,4 %; within-channel +26,6 pp | n: 14.932 long-form videos, 11 channels in the FE comparison | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/08_title_features_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: the fixed-effect check rests on 11 channels active both before 2018 and after 2023.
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

<!-- B071 B-titles -->
### One collab, two wordings: "11 Profis" vs "11 Experten"
- fact: On 15 December 2024 four channels uploaded the same forum announcement; Steuer dein Leben and Smart-Live titled it "Mehr SmartHome geht nicht – 11 Profis, ein neues Forum!", smart home & more and SmartHome yourself wrote "11 Experten".
- de: Vier Kanäle haben am selben Tag dasselbe Video hochgeladen, zwei nannten sich darin Profis und zwei Experten.
- number: 4 videos, 2 wordings | n: 4 | window: 2024-12-15
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: anecdote; video ids pjhGfJZDKkA, SDFzbZRtE0w (Profis), 5gVrhBsHcX8, 1hBYIShBWi8 (Experten).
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

<!-- C073 C-thumbnails -->
### SmartHütte uses one image for every video
- fact: All 22 SmartHütte videos with a thumbnail have the same current phash (3c3c3c24243c3c3c), and the only other hash in its history is a 480 px copy of that cover (3 rows); saturation 0.08, no faces.
- de: SmartHütte hat für alle 22 Folgen, die wir kennen, genau dasselbe Thumbnail, eine graue Podcast-Kachel.
- number: 22 videos, 1 phash | n: 22 of 38 SmartHütte videos have a thumbnail | window: 2026-02-24 to 2026-09-26
- source: thumbnail_features, thumbnails, videos, channels | sql: sql/03_smarthuette_one_image.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: 16 SmartHütte videos have no thumbnail row, so "all" means all we have. The second hash is 18 bits away and at a different width; I read it as a re-encode, which I could not check without the images.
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

<!-- C075 C-thumbnails -->
### The wordiest and the most wordless thumbnails
- fact: SmarterAtHome puts 19 words on an average long-form thumbnail and never leaves one blank (0 of 77), while SmarthomeAssistent averages 1.1 words and leaves 65 % of its 548 long-form thumbnails without any text.
- de: SmarterAtHome schreibt im Schnitt 19 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text.
- number: 19,0 vs 1,1 words; no-text share 0,000 vs 0,648 | n: 77 / 548 | window: all
- source: thumbnail_features, videos, channels | sql: sql/08_text_most_least.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: WeLoveTech (20,3) tops the all-time average only because of its design before 2025 (first candidate); Aber Einfach (18,2) is the other steady high scorer.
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

<!-- D077 D-language -->
### Verbal tics: "halt" and "natürlich"
- fact: verdrahtet says "halt" once every 95 words (10,5 per 1 000, five times the rest of the corpus), smartrev says "natürlich" once every 82 words (12,2 per 1 000, the rest 3,7).
- de: Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“.
- number: verdrahtet "halt" 9 250 times, 10,53 vs 2,01 per 1 000; smartrev "natürlich" 9 444 times, 12,23 vs 3,74 per 1 000 | n: 878 068 and 772 309 words | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: "halt" also means "stop"; in tech how-to speech that use is rare.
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

<!-- D079 D-language -->
### SmartHütte laughs for the whole scene
- fact: Of all 2 322 "[Gelächter]" tags YouTube's captions put into the corpus, 1 100 (47 %) come from SmartHütte's 33 videos, 14 per hour of talk.
- de: Fast die Hälfte aller Lacher, die YouTube in unseren 13.300 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte.
- number: 1 100 / 2 322; 14,2 per hour; 22 of 33 videos | n: 2 322 tags in 228 videos | window: all
- source: transcript_segments, analysis_video, videos, channels | sql: sql/07_laughter_tags.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: only YouTube's newer auto captions write sound tags, so channels whose videos got the old ASR cannot score; SmartHütte is also a multi-person talk format.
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

<!-- D081 D-language -->
### 39 times War and Peace
- fact: The 13 321 transcripts hold 23,0 million spoken words, about 39 copies of Tolstoy's "War and Peace" (587 287 words in the Maude translation), or 2 356 hours, 98 days of non-stop talking.
- de: In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Reden ohne Pause.
- number: 23 037 047 words (analysis tokenCount: 22 779 510), 2 356 h, 39,2 copies | n: 13 321 transcripts | window: all
- source: transcript_segments, analysis_video, transcripts | sql: sql/09_total_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: the book's word count is the English translation; German editions differ. Videos without transcript (9 886) are not in it.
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

<!-- E083 E-sponsors -->
### One e-bike insurance link in 516 descriptions since 2020
- fact: The sponsor link bit.ly/helden-bike (Helden E-Bike-Versicherung) is in the current description of 516 Tipps, Tests & News videos, published from 11 Mar 2020 to 18 Oct 2026; in the LLM subset Helden is the most frequent sponsor of all (147 of 323 analysed videos of the channel).
- de: Der häufigste Sponsor im Datensatz ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, die bei Tipps, Tests & News seit 2020 in 516 Videobeschreibungen steht.
- number: 516 descriptions, 1 channel, 6,5 years | n: 2 282 descriptions of the channel, 21 399 overall | window: 2020-03-11 to 2026-10-18
- source: video_descriptions, analysis_llm_video | sql: sql/09_helden_link.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: A link in a description template is not a spoken ad read; the channel may have pasted it into old descriptions in bulk.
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

<!-- F085 F-replayed -->
### WeLoveTech's viewers skip the greeting and land on the product name
- fact: In 62 % of WeLoveTech's 131 long-form heatmap videos the second marker (from about 8 s) scores higher than the first; across all long-form videos that happens in 6,7 %, and in no other channel with 10+ videos above 19 %. The WeLoveTech peak is never the first marker (0 of 131, corpus 13 %). 96 % of its videos open with "Hallo und herzlich willkommen", and the product name follows at about 8 to 15 s.
- de: Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, genau da, wo der Produktname fällt.
- number: 62 % vs 6,7 % (all long-form); peak at marker 0: 0 of 131 | n: 131 / 1 652 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/03_welovetech_marker1.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: One channel. Why viewers start at second 8 (skipping, or links that start there) is not visible in the data; say what happens, not why.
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

<!-- F087 F-replayed -->
### How-to videos are watched more evenly
- fact: Long-form videos with "Anleitung", "Tutorial", "einrichten", "So geht's" and similar in the title have a median marker score of 0,25 vs 0,16 for the rest, and more than twice the share of markers above 0,5 (17 % vs 7 %). With a channel fixed effect and log duration the gap is +0,04 (p < 0,001); within channel, how-tos are flatter in 8 of 10 channels.
- de: Anleitungen werden gleichmäßiger angeschaut, bei ihnen sind mehr als doppelt so viele Stellen fast so beliebt wie die Spitze wie bei anderen Videos.
- number: median score 0,25 vs 0,16; markers above 0,5: 17 % vs 7 %; FE +0,043 | n: 147 how-to vs 1 505 | window: all
- source: heatmap_markers, videos, channels | sql: sql/11_howto_flatter.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: How-to is a title regex, not a label; the within-channel gap is small in most channels and large in SmarthomeAssistent and Jan Pörtner.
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

<!-- G089 G-rhythm -->
### PowerHausAI: every second Sunday, like clockwork
- fact: 27 of PowerHausAI's 28 videos appeared on a Sunday, and 24 of the 27 gaps between uploads are exactly 14 days; 25 of 28 went live at 17:00 or 18:00 local time.
- de: PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen.
- number: 27/28 Sundays; 24/27 gaps = 14 days | n: 28 | window: 2025-05-11 to 2026-06-14
- source: videos | sql: sql/05_powerhausai_biweekly_sunday.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Small channel, and silent since 2026-06-14 (126 days at export), so it is a fact about the past rhythm.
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

<!-- G091 G-rhythm -->
### 63 Shorts in one day from the IFA floor
- fact: On 7 September 2026, Jan Pörtner published 63 Shorts between 06:30 and 19:05, nearly all titled "… | IFA 2026". It is the most uploads by one channel in one day and makes that day the busiest in the corpus (98 uploads).
- de: Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen.
- number: 63 | n: 23 210 | window: all
- source: videos, channels | sql: sql/07_busiest_day.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Second place is Tipps, Tests & News with 29 on 2026-06-05. Jan Pörtner's Shorts share went from 14 % (2022) to 83 % (2026), so this fits a trend, not a one-off.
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

<!-- G093 G-rhythm -->
### The 3 am channel
- fact: 48 of the 61 uploads in the corpus that went live between 03:00 and 03:59 local time are from Tipps, Tests & News, as are 230 of the 464 uploads between midnight and 5 am; 18 of the 48 are from 2026.
- de: Wenn um drei Uhr nachts ein neues Video erscheint, ist es fast immer von Tipps, Tests & News: 48 von 61.
- number: 48/61 (3 am), 230/464 (0–5 am) | n: 23 210 | window: all
- source: videos | sql: sql/10_three_am.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Publish time is not when someone was awake; a scheduled or processing-delayed upload can land at 3 am. Tipps, Tests & News is also the least regular channel by upload hour (entropy 4.46 of 4.58 bits).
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

<!-- H095 H-durations -->
### The most common exact length is 8:02
- fact: Among 13.189 long videos, the most common exact duration is 482 seconds (8:02, 25 videos), 481 seconds (8:01, 24) is third, while exactly 8:00 has only 9; the 49 videos at 8:01 or 8:02 come from 19 channels.
- de: Die häufigste Videolänge in der ganzen Nische ist genau acht Minuten und zwei Sekunden, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt.
- number: 482 s = 25 videos, 481 s = 24, 480 s = 9 | n: 13.189 long videos | window: all
- source: videos | sql: sql/01_most_common_duration.sql | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Counts per second are small; 609 s (10:09) has 24 too, so 8:02 wins by one video. Steuer dein Leben alone has 12 of the 49.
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

<!-- H097 H-durations -->
### Steuer dein Leben never lands just under eight minutes
- fact: Since 2024, Steuer dein Leben has published 15 long videos between 8:00 and 8:29 and none between 7:30 and 7:59; 9 of the 15 end within the first five seconds after 8:00.
- de: Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.
- number: 15 vs 0, 9 within 8:00–8:05 | n: 160 long videos | window: 2024-01-01 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql (last query) | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Small n per window; intent is inferred from the pattern, not stated by the creator. Channel id UC6tOdC66bmw1PTYZ9Mxup0g.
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

<!-- H099 H-durations -->
### Long videos got five times longer since 2010, and a quarter longer within channels
- fact: The median long video went from 3,1 minutes (2010) to 15,0 minutes (2026), and the share of 10-minute-plus videos from 9,7 % (2015) to 77,7 % (2026); within the same channels the median grew by 26 % from 2019–2021 to 2025–2026 (15 of 16 channels longer, all 16 with a higher 10-minute share).
- de: Ein typisches langes Video in der Nische dauerte 2010 drei Minuten und heute fünfzehn, und drei von vier sind inzwischen länger als zehn Minuten.
- number: 3,1 → 15,0 min, 9,7 % → 77,7 % ≥ 10:00, within channel ×1,26 | n: 13.109 long videos since 2010, 16 channels for the within check | window: 2010-01-01 to 2026-10-18
- source: videos | sql: sql/04_median_duration_by_year.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 1 = 7
- caveat: Most of the long-run rise is composition (3 channels in 2010, 31–38 since 2023); only the +26 % within-channel number survives a channel fixed effect.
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

<!-- I101 I-history -->
### Tristans Smartes Heim was silent for 12.9 years
- fact: Tristans Smartes Heim's first public video is "EEE Pc Touchscreen Kalibrierung & Tests" (vvME8t9jKos, 2008-02-21); the next one, a Home Assistant installation guide (fs_qyQEm5Xo), came on 2021-01-01, 4,698 days later, the longest gap between two uploads of any channel (next: Richard Polzer 1,617 days, achNina 1,475 days).
- de: Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.
- number: 4 698 days (12,9 years) | n: 47 channels | window: all
- source: videos | sql: sql/06_longest_silence.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: we only see public videos; deleted or private uploads in between would shorten the gap.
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

<!-- I103 I-history -->
### Daniel Klozbücher's channel was "apfelcast" for 15 years
- fact: The channel now titled "Daniel Klozbücher / IT-ION GmbH" (handle it-ion) opened on 2010-06-01 with "Über Apfelcast..." (uGZgITd2RoI) and announced the change on 2025-06-22 with "Das Ende von apfelcast… der Beginn von etwas Neuem!" (cTvtF4Hc80A); in between it posted 75 videos in 2010 and none in 2017.
- de: Der Kanal von Daniel Klozbücher hieß fünfzehn Jahre lang apfelcast und war ein Mac-Kanal, bevor er sich im Juni 2025 neu benannt hat.
- number: 2010-06-01 to 2025-06-22 | n: 620 videos | window: all
- source: videos, channels | sql: sql/12_apfelcast_rename.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: the rename is read from video titles; `channels` keeps no name history, so the exact rename date on YouTube is not in the data.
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

<!-- I105 I-history -->
### Half of all videos are younger than September 2024
- fact: The median publish date of all 23,210 videos is 2024-09-07; the 5,772 uploads from 2026 (to 18 October) outnumber all 5,187 uploads from 2008 to 2020 together, and 2026's 680 hours of known-duration video exceed 2008 to 2019 combined (597 hours).
- de: Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen.
- number: median 2024-09-07; 5 772 vs 5 187; 680 h vs 597 h | n: 23 210 | window: 2008-01-02 to 2026-10-18
- source: videos | sql: sql/15_corpus_is_young.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: 3 781 of the 2026 uploads are Shorts, channels were picked because they are active now, and deleted old videos are invisible (survivorship).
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

<!-- I107 I-history -->
### Tipps, Tests & News went from 19 to 223 uploads a month
- fact: Tipps, Tests & News uploaded 19 videos in May 2026 and 223 in June 2026, 200 of them Shorts, and has stayed above 120 a month through September; it had uploaded in every one of the 19 years from 2008 to 2026, the only channel to do so.
- de: Tipps, Tests & News hat im Mai 2026 noch 19 Videos hochgeladen und im Juni 223, fast alles Shorts.
- number: 19 → 223 per month; 19 of 19 years | n: 2 301 videos | window: 2026-04 to 2026-10-18
- source: videos | sql: sql/10_tipps_tests_history.sql, sql/06_longest_silence.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: June 2026 is also when we onboarded the channel (Shorts first_seen 2026-06-19 to 06-22); other channels show no Shorts step that month, so it looks real, but it overlaps the upload-behaviour theme.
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

<!-- J109 J-comments -->
### 28 people commented under at least 49 c't 3003 videos
- fact: c't 3003 has 28 superfans (identifiable commenters, not the creator, who commented on at least 49 of its 485 videos with comments). simon42 also has 28, at a threshold of 40 of 394 videos.
- de: Bei c't 3003 gibt es 28 Leute, die unter mindestens 49 verschiedenen Videos kommentiert haben, also unter jedem zehnten.
- number: 28 (≥ 49 videos) | n: 43,443 commenters | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (superfanCount, superfanMinVideos, videosWithComments) | sql: sql/09_superfans.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The threshold is 10 % of the videos we have comments for, so it differs between channels. Do not compare the raw counts with small channels (Niels Maseberg's 32 come from a threshold of 2).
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

<!-- J111 J-comments -->
### Tipps, Tests & News: 25 comments on 239,000 views
- fact: Across 18 long-form uploads from 24 August to 3 October 2026, Tipps, Tests & News collected 25 comments on 238,672 views (0.1 per 1,000). Marc testet... gets 4.6 per 1,000 and Techpool 3.5 in the same window.
- de: Die 18 neuen Testvideos von Tipps, Tests & News seit Ende August haben zusammen fast 240.000 Aufrufe und gerade einmal 25 Kommentare.
- number: 0,08 median, 25 / 238.672 | n: 225 videos on 35 channels (18 for this channel) | window: published 2026-08-24 to 2026-10-03, views as of 2026-10-17/18
- source: comment_counts, videos, video_stats_latest | sql: sql/12_comments_per_1000_views.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: This compares channels, which trap 12 warns about. It rests on the October fetch sprint being complete for these videos, and most channels have fewer than 5 videos in the window.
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

<!-- K113 K-network -->
### The most connected word on the map is "Unterseite"
- fact: On the keyword map the word with the most neighbours is "Unterseite" (183 neighbours, spread over 27 communities), followed by "wähle" (166) and "Lieferumfang" (149); unboxing and click-instruction words tie the topics together, not brand names.
- de: Das am besten vernetzte Wort auf unserer Wörter-Karte ist „Unterseite“, mit 183 Nachbarn, noch vor jedem Markennamen.
- number: 183 neighbours; 905 documents | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, es/et) | sql: analysis/funfacts-2026-10-18/K-network/sql/05_keyword_degree.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Degree is on the stored backbone (each word keeps its strongest 28 edges, and others may link to it); why these words connect so widely is not measured here.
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

<!-- K115 K-network -->
### 94 % of all channel pairs share a commenter
- fact: 1,019 of the 1,081 possible channel pairs (94.3 %) share at least one commenter; without the two channels with the fewest collected commenters (SmartHütte 2, FERNBEDIENT 23) it is 981 of 990 (99.1 %).
- de: Von allen möglichen Kanal-Paaren teilen sich 94 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %.
- number: 94.3 %; 99.1 % | n: 47 channels, 1,081 pairs | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels) | sql: analysis/funfacts-2026-10-18/K-network/sql/03_pairs_connected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: One shared commenter is a low bar; a creator commenting on a colleague's channel counts too.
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

<!-- L117 L-music-posts -->
### One post for every 42 uploads
- fact: In the last three months the 47 channels published 2 059 uploads (596 long-form) but only 49 community posts, and 27 of the 47 channels posted nothing at all.
- de: In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts, und 27 der 47 Kanäle haben gar nichts gepostet.
- number: 49 posts vs 2 059 uploads (42 per post) or 596 long-form (12 per post); 27 of 47 silent | n: 47 channels | window: 2026-07-19 to 2026-10-18 (91 days)
- source: channel_posts, videos | sql: sql/03_posts_vs_uploads_3_months.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Post age comes from YouTube's rounded "vor 2 Monaten" text and only the first 12 posts per channel are fetched; no channel reaches 12 posts in the window (max 9, Smartzeug), so the cap does not bite.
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

<!-- L119 L-music-posts -->
### Shorts credit music less often than long videos
- fact: Of the 9 001 videos we checked for music credits, 263 (2,9 %) have one, and Shorts (2,4 %) credit music less often than long-form videos (6,6 %, still 3,5 % without T-Flow's "Charm").
- de: Man würde denken, Shorts sind voller Musik, aber nur 2,4 % der Shorts nennen überhaupt einen Song, bei langen Videos sind es 6,6 %.
- number: 263 of 9 001 (2,9 %); Shorts 186 of 7 827 (2,4 %); long-form 77 of 1 174 (6,6 %), ex T-Flow 39 of 1 129 (3,5 %) | n: 9 001 covered videos | window: videos polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos | sql: sql/04_music_credit_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 1 = 7
- caveat: YouTube only shows "Music" when it recognises a track (Content ID or its audio library); original or unrecognised background music is invisible, so this is "credited", not "used".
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

<!-- M121 M-scale -->
### We polled a video for 56 days before it went online
- fact: 129 videos were found by the collector before their publish time and polled at zero views 50 499 times in total; the record is Alles Automatisch's "Home Assistant Grundriss erstellen" (3oMev9BNcYA), seen 56,1 days early and asked about 795 times before release.
- de: Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.
- number: 129 videos, 50 499 polls at zero views; record 56,1 days, 795 polls | n: 151 videos seen > 1 h before published_at | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: sql/02_polled_before_published.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: We read this as scheduled uploads (premieres) listed in advance; the other 22 early videos had views before published_at, which points to videos that were public earlier and had their date reset. Four channels make up most of it (pixeledi Tech Hub 45, Alles Automatisch 35, smarterkram | Olli 19, T-Flow Smart Home 9).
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

<!-- M123 M-scale -->
### A new long video gets 130 check-ins on day one, a new Short five
- fact: Since the August blackout a new long-form video is polled about every 9,1 minutes in its first 24 hours (131 polls), a new Short about every 4,9 hours (5 polls); in June the long-form cadence was 5,4 minutes.
- de: Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal.
- number: long-form 131 polls, median gap 9,1 min; Shorts 5 polls, median gap 291,2 min (2026-08-16 to 2026-10-16); June long-form 5,4 min, 217 polls | n: 402 long-form, 1 015 Shorts | window: published 2026-08-16 to 2026-10-16 (monthly breakdown in the SQL from June)
- source: video_stats, videos | sql: sql/06_day_one_long_vs_short.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Only videos discovered within 1 h of publishing; the nominal hot cadence is 5 min, so long-form is now polled at roughly half the nominal rate.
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

<!-- M125 M-scale -->
### One new data point every two seconds, for 146 days
- fact: video_stats and channel_stats together got 6 099 303 rows in 146,08 days, one row every 2,07 seconds or 41 752 a day.
- de: Seit dem 25. Mai hat die Datenkrake im Schnitt alle zwei Sekunden einen neuen Messwert gespeichert, über 146 Tage lang.
- number: 6 099 303 rows, 2,07 s per row, 41 752 per day | n: 4 948 131 + 1 151 172 | window: 2026-05-25 20:06 to 2026-10-18 22:08
- source: video_stats, channel_stats | sql: sql/08_one_row_every_two_seconds.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: An average over the 207-hour blackout and the ramp-up; the busiest day (2026-07-05) had 55 988 video polls alone.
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

<!-- M127 M-scale -->
### No video has everything
- fact: Not one of 23 210 videos appears in all 15 per-video tables; 88 appear in 14 (all missing only `video_music`), with c't 3003's "RAM-Krise: Was übrig bleibt" (0A45pj7V7H0) the most polled of them; coverage is 57,4 % transcript, 21,9 % LLM analysis, 8,8 % heatmap, 6,9 % storyboard.
- de: Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 88 Videos, denen nur die Musikliste fehlt.
- number: 0 with 15/15; 88 with 14/15; transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 %, ad segments 4,0 %, music 1,2 % | n: 23 210 | window: snapshot
- source: videos plus 15 per-video tables | sql: sql/11_coverage.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 1 = 7
- caveat: `video_music` only exists for videos that credit songs, so "everything" is a slightly unfair bar; long-form coverage is higher (transcript 59,0 %, LLM 33,5 %).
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

<!-- A129 A-growth -->
### Only 9 % of the first month on day one at Tipps, Tests & News
- fact: Long-form videos of Marc testet... get 61 % of their 30-day views in the first 24 hours; at Tipps, Tests & News it is 9 %, at WeLoveTech 12 %.
- de: Bei Marc testet... kommen 61 % der Aufrufe des ersten Monats schon am ersten Tag, bei Tipps, Tests & News nur 9 %.
- number: 61 % (n=18) vs 9 % (n=25) vs 12 % (n=48) | n: 468 long-form | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Tipps, Tests & News view counts are noisy in the first hours (different values at the same minute); the 24 h value is interpolated between polls up to 6 h apart. Overlaps the half-life candidate; use one of the two.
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

<!-- A131 A-growth -->
### Steuer dein Leben lost subscribers despite 75 uploads
- fact: Steuer dein Leben went from 39,000 to 38,500 subscribers since 19 June while publishing 75 videos; it is the only channel with at least 10 uploads in the window that shrank.
- de: Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren.
- number: 39,000 -> 38,500 (-500, -1.3 %); 75 uploads (62 Shorts) | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Display rounding is 100 at this size, so -500 is five steps, small but real. Its peak in the window was 39,500.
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

<!-- C133 C-thumbnails -->
### One in eleven thumbnails is mostly one colour
- fact: On 1 870 of 20 297 thumbnails (9.2 %) a single colour covers more than half the image (7.1 % of long-form); Meine smarte Welt has the highest share (40 of 73 long-form, 55 %), and the record is a night "Timelapse 25. August 2016" by Tipps, Tests & News at 93.7 % near-black.
- de: Auf fast jedem zehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten.
- number: 1 870 (0,092); long-form 880 (0,071); Meine smarte Welt 0,548 | n: 20 297 | window: all
- source: thumbnail_features, videos, channels | sql: sql/11_mostly_one_colour.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: For Shorts (12,5 %) much of it is black bars. dominant[] is sorted largest first (checked, 0 misordered rows).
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

<!-- D135 D-language -->
### "Hallo" opens a third of all videos
- fact: 35 % of long-form videos start with "Hallo" (3 043), and the caption line "Hallo und herzlich willkommen zu einem" appears word for word in 670 videos across 12 channels, the most repeated line in the corpus.
- de: Jedes dritte Video fängt mit „Hallo“ an, und der Satz „Hallo und herzlich willkommen zu einem“ steht wortgleich in 670 Videos von zwölf Kanälen.
- number: 3 043 (35,3 %); 670 videos, 12 channels; WeLoveTech since 2024: 318 of 324 open with "Hallo und herzlich willkommen" | n: about 8 600 long-form videos with >= 300 tokens | window: all
- source: analysis_video (opener), transcript_segments, videos | sql: sql/08_openers.sql, sql/s02_most_repeated_segment.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: segment boundaries follow caption timing, so the exact-line count undercounts. c't 3003's "Guckt mal hier" (119 of 229 videos) is in the same sql but known to fans.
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

<!-- D137 D-language -->
### Hardly any swearing, and when, it's "verdammt gut"
- fact: In 23 million words there are 1 571 swear words, one per 14 700 words, against 14 220 times "super"; the most swearing channel, T-Flow Smart Home (28 per 100 000 words), mostly says "verdammt", 42 times in "verdammt gut", and Daniel Klozbücher / IT-ION GmbH has 4 in 905 613 words.
- de: Die Szene flucht kaum, ein Schimpfwort auf 14.700 Wörter, und beim Spitzenreiter T-Flow ist es meistens „verdammt gut“.
- number: 1 571 / 23 037 047; super 14 220; T-Flow 159 (28,3 per 100 000); IT-ION 4 | n: all words | window: all
- source: transcript_segments, videos, channels | sql: sql/10_swearing.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: list is scheiße/scheiß*/verdammt*/mist/kacke/shit/fuck*; "verdammt" is mostly an intensifier, without it the top three are within 2 per 100 000 of each other. The "verdammt gut" count (42) is the last statement of the sql. YouTube bleeps some words as "[ __ ]" (32 in the corpus).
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

<!-- E139 E-sponsors -->
### c't 3003 viewers skip the ad harder than Spiel und Zeug viewers
- fact: Inside sponsor reads the replay score is 0.55 of the surrounding minute for c't 3003 (n 115) but 0.73 for Spiel und Zeug (n 108); the spike at the end of the ad is also higher at c't (59 of 112 vs 46 of 104 videos have their peak there).
- de: Das Publikum von c't 3003 spult deutlich häufiger über die Werbung als das von Spiel und Zeug.
- number: 0,55 vs 0,73 median ratio; 61,6 % vs 44,2 % peak at ad end | n: 115 / 108 videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py, sql/01_peak_at_ad_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 1 = 6
- caveat: Placement differs (c't at 75 s, Spiel und Zeug at 6 min), and the heatmap is normalised per video, so part of the gap may be position, not audience.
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

<!-- E141 E-sponsors -->
### About a minute of ad per sponsored video
- fact: A video with a SponsorBlock sponsor segment spends a median 70 s on it, 5.7 % of its runtime; at Spiel und Zeug it is 7.0 %, at c't 3003 4.6 %. Across all 932 checked videos it is 1.8 %.
- de: Wenn ein Video Werbung hat, dauert sie im Mittel 70 Sekunden, das sind knapp 6 % der Laufzeit.
- number: median 70 s per video, 65,5 s per segment, 5,72 % of sponsored runtime, 5,1 hours in total | n: 257 videos, 285 segments | window: all
- source: ad_segments, video_ad_segments | sql: sql/10_sponsor_runtime_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: SponsorBlock covers mostly two channels and depends on volunteer submissions; "1,8 % of all checked runtime" is a floor, not a rate.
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

<!-- F143 F-replayed -->
### The ending is the peak in almost no channel
- fact: In 8 of 18 channels with 10+ long-form heatmap videos, not a single video has its peak in the last 10 % (WeLoveTech 0 of 131, haus:automation 0 of 97, appgefahren 0 of 44). The highest share is Jan Pörtner with 1 of 12.
- de: Bei haus:automation und WeLoveTech ist in keinem einzigen von zusammen 228 Videos das Ende die meistgesehene Stelle.
- number: WeLoveTech 0/131, haus:automation 0/97, appgefahren 0/44; corpus 41/1 652 | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/06_peak_in_last10.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: Overlaps with "Nobody wants the last five percent"; use it as the per-channel follow-up, not on its own.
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

<!-- F145 F-replayed -->
### The second hotspot is four and a half minutes away
- fact: The second-highest point of a long-form curve (at least 6 markers from the peak) lies a median 30 % of runtime, 274 s, away from the peak; in 22 % of videos it reaches 0,9 or more, so about one video in five has two near-equal hotspots. It comes before the main peak in 46 % of videos.
- de: Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel viereinhalb Minuten auseinander.
- number: gap median 30 markers / 274 s; second peak ≥ 0,9: 22,4 %; before main peak 46 % | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/09_second_peak.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: The gap depends on the "at least 6 markers apart" rule; per channel it ranges from 16 % (Daniel Klozbücher) to 39 % (Spiel und Zeug).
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

<!-- G147 G-rhythm -->
### Back after twelve years
- fact: Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; achNina (1,475 days, 2016 to 2020) and Richard Polzer (1,617 days) follow.
- de: Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video.
- number: 4.698 days (12 years 10 months) | n: 47 channels | window: all
- source: videos | sql: sql/09_longest_comeback.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Only public videos are visible; deleted or private videos from the gap would not show up.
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

<!-- H149 H-durations -->
### The pandemic livestream year
- fact: In 2020 the niche streamed 155 hours (137 streams, median 54 minutes), against 33 hours in 2019 and 42 hours in 2021.
- de: Im Corona-Jahr 2020 waren die Kanäle fast fünfmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück.
- number: 33 h (2019), 155 h (2020), 42 h (2021) | n: 253 livestreams 2019–2021 | window: 2019–2021
- source: videos | sql: sql/11_livestream_2020.sql | figure: none
- score: surprise 1 concrete 2 robust 0 tellability 2 visual 1 = 6
- caveat: Three channels make 130 of the 155 hours (Tipps, Tests & News 60 h, mostly Star Citizen; Spiel und Zeug 44 h; SmartHome yourself 26 h); `was_livestream` also counts premieres; the pandemic link is a reading, not tested.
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

<!-- I151 I-history -->
### Rise and fall of smart-home brands in titles, 2015 to 2026
- fact: Averaged over channels, FHEM peaked in 2016 (14.3 % of titles) and has had no title since a smartrev news episode on 2023-02-15; Homematic fell from 17.6 % (2015) to 0.2 %, Alexa from 9.7 % (2017) to 0.3 %; Matter, Thread and KI all hit their highest share in 2026; KI grew fastest (1.0 % → 3.3 % of titles from 2024 to 2026, in 30 channels). The last openHAB title is CTech&Media's "openHAB nach über 2 Jahren - besser als Home Assistant?" (nFVQD3l18J4, 2023-09-04).
- de: FHEM stand 2016 in jedem siebten Titel, seit Februar 2023 in keinem mehr, und der letzte openHAB-Titel im ganzen Datensatz fragt, ob es besser als Home Assistant ist.
- number: FHEM 14,3 % → 0; Homematic 17,6 % → 0,2 %; Alexa 9,7 % → 0,3 %; KI 1,0 % → 3,3 % | n: 23 210 titles, 4 to 41 channels per year | window: 2015 to 2026-10-18
- source: videos, channels | sql: sql/01_brand_rise_and_fall.py, sql/04_brand_first_last.py | figure: figures/mit-hinweisen/brand_rise_and_fall.png, figures/ohne-hinweise/brand_rise_and_fall.png (data figures/brand_rise_and_fall.csv)
- score: surprise 1 concreteness 1 robustness 1 tellability 1 visual 2 = 6
- caveat: early years have 4 to 9 channels and single channels drive peaks (FHEM = haus:automation, Homematic = verdrahtet, Alexa 2017 = SmarthomeAssistent); hence the channel-balanced mean (channels with ≥ 10 uploads that year).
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

<!-- I153 I-history -->
### 20 of 47 channels started with smart home, SmartHomeFox with vacuum cleaners
- fact: 20 of the 47 channels had a smart-home keyword in their very first title; the others had a past first: SmartHomeFox posted 178 videos (starting with a Vorwerk mite vacuum, rODkrUhI6nA) before its first smart-home keyword title on 2024-05-15, and 176 of its 965 titles are about vacuums; c't 3003 needed 204 videos until "Du WILLST Home Assistant (glaub mir)" (2024-10-09).
- de: Nur 20 von 47 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet.
- number: 20 of 47; 178 uploads; 176 vacuum titles | n: 47 channels | window: all
- source: videos, channels | sql: sql/08_found_topic.py | figure: none
- score: surprise 1 concreteness 1 robustness 1 tellability 2 visual 1 = 6
- caveat: keyword regex; a robot vacuum is arguably smart home, so "found its topic" depends on the word list.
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

<!-- J155 J-comments -->
### A third of "comments disabled" just hadn't gone live yet
- fact: 425 videos are flagged comments_disabled, but for 140 of them our last fetch happened before the video went public (premieres and scheduled streams) and was never repeated. With those removed, livestreams have comments off 3.4 % of the time, normal videos 1.2 % and Shorts 0.7 %.
- de: Von 425 Videos mit abgeschalteten Kommentaren waren 140 in Wahrheit nur noch nicht online, als wir nachgesehen haben.
- number: 140 / 425; 3,4 % / 1,2 % / 0,7 % | n: 23,210 videos | window: all
- source: comment_counts (comments_disabled, last_fetched_at), videos | sql: sql/11_comments_disabled.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: This is a fact about our collector more than about creators. Spiel und Zeug's 48 remaining videos are mostly old livestreams and 0-view (probably members-only) videos.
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

<!-- J157 J-comments -->
### Only one comment in 350 corrects the creator
- fact: Across 824,675 collected comments the correction phrases ("stimmt nicht", "kleine Korrektur", "kleiner Hinweis" …) match 2,361 times (0.29 per 100), 57 times rarer than "Danke" (16.4 per 100). No channel goes above 0.43.
- de: Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 57-mal häufiger vor.
- number: 0,29 per 100; 1 in 349; 57x | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsTotal) | sql: sql/14_corrections_rare.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Regex-based, so it misses corrections without these phrases. The Danke count includes the creators' own thanks.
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

<!-- K159 K-network -->
### Intel and Reolink: on 20 channel maps, never together
- fact: Intel and Reolink are both nodes on 20 channels' brand maps but are never linked on any of them; across all transcripts Intel is named in 261 videos and Reolink in 195, together in only 2.
- de: Intel und Reolink kommen bei 20 Kanälen vor, aber praktisch nie im selben Video, von über 450 Videos nennen nur zwei beide.
- number: 20 maps, 0 edges; 261 / 195 / 2 videos | n: 47 brand maps, 13,321 transcripts | window: all
- source: analysis_network (scope brands:<channel>), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/11_brand_never_together.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A brand-map edge needs 2 co-mentioning videos of the same channel; the two are probably unrelated product worlds (processors vs cameras) rather than rivals, which makes this weaker than it sounds; I did not check what the Intel mentions are about.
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

<!-- K161 K-network -->
### The bridge word is "HA", not "Home Assistant"
- fact: On the keyword map the word with the highest betweenness (the best bridge between topic groups) is the abbreviation "HA" (0.050, 93 neighbours in 17 communities), while the full name "Home Assistant" ranks only 72nd (0.007).
- de: Die wichtigste Brücke zwischen den Themen auf unserer Wörter-Karte ist die Abkürzung „HA“, der ausgeschriebene Name Home Assistant landet erst auf Platz 72.
- number: 0.0496 vs 0.007; rank 1 vs 72 | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords) | sql: analysis/funfacts-2026-10-18/K-network/sql/08_keyword_bridge.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 0 = 6
- caveat: Unweighted betweenness on the pruned backbone; "Home Assistant" is a curated brand node merged from aliases, "HA" is a plain token, so the two are built differently.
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

<!-- L163 L-music-posts -->
### The channels that never credit a song
- fact: pixeledi Tech Hub has 2 334 videos in the covered subset (2 255 of them Shorts) and exactly one carries a music credit; Tipps, Tests & News has two in 1 015, and haus:automation none in 123.
- de: pixeledi Tech Hub hat über 2.300 Videos, die wir auf Musik geprüft haben, und genau eins davon nennt einen Song.
- number: 1 of 2 334 (pixeledi); 2 of 1 015 (Tipps, Tests & News); 0 of 123 (haus:automation) | n: 9 001 covered videos, 47 channels | window: polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos, channels | sql: sql/06_channels_never_credit_music.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Absence of a credit means YouTube recognised no track, not that the video is silent.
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

<!-- L165 L-music-posts -->
### Chart hits in a smart-home corpus
- fact: Among the credits are Mariah Carey twice (Christmas Shorts by Spiel und Zeug and Alex Kly), Oimara's "Wackelkontakt" under a Home Assistant Short by Tech_Sweety I Svetlana, Mozart's Lacrimosa under c't 3003's ChatGPT image generator Short, and Daft Punk twice.
- de: Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und c't 3003 hat den ChatGPT-Bildgenerator mit Mozarts Requiem unterlegt.
- number: 12 credits from 8 mainstream artists | n: 270 music credits | window: videos 2022-04-07 to 2026-09-08
- source: music_tracks, videos, channels | sql: sql/08_chart_hits_in_smart_home.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Hand-picked list of well-known artists, so it is an anecdote, not a statistic.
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

<!-- M167 M-scale -->
### We have practically every video these channels ever published
- fact: YouTube lists 23 177 videos for the 47 channels and we hold 23 210; for 45 channels we have as many or more (28 exactly), only T-Flow Smart Home (−6) and appgefahren (−3) are short.
- de: Von den 47 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 28 Kanälen stimmt die Zahl auf das Video genau.
- number: 23 210 held vs 23 177 listed; 45 of 47 complete or more, 28 exact | n: 47 channels | window: latest channel_stats
- source: videos, channel_stats, channels | sql: sql/09_completeness.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: The extras are probably deleted, private or scheduled videos, so "complete" means count-complete, not checked id by id.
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

<!-- M169 M-scale -->
### 793 456 comments collected, none of them published
- fact: The collector has fetched 793 456 comments on 17 083 videos; the open data has only aggregates of them.
- de: Wir haben fast 800.000 Kommentare eingesammelt, veröffentlicht werden davon aber nur Statistiken, kein einziger Kommentar selbst.
- number: 793 456 comments, 17 083 videos | n: 23 210 | window: fetches to 2026-10-18
- source: comment_counts | sql: sql/15_comments_collected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: This is our fetch coverage, sprint-like and uneven (trap 12), not YouTube's comment counter.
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

<!-- O171 O-what-works -->
### A title A/B test does not buy a head start inside the channel
- fact: 36 % of the sample ran a title A/B test (second title seen within 72 h, median 13 minutes after publication), and in 10 of 12 channels the tested uploads rank slightly lower in views at 72 h than the untested ones (median −13 percentile points), but the pooled within-channel test finds nothing (rho −0,057, p 0,18).
- de: Ein Titeltest verschafft einem Video im eigenen Kanal keinen Vorsprung: Getestete Videos liegen in 10 von 12 Kanälen sogar leicht hinter den ungetesteten.
- number: 10 against / 2 for of 12 channels; median per-channel difference −0,13; pooled p 0,18; number of title versions 8 − / 1 + of 9 | n: 507 videos (183 with a test) | window: 2026-05-25 to 2026-10-18
- source: video_titles, videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/06_ab_title_test.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 0 = 6
- caveat: Fails the per-side split (pre 3 vs 3). Compares tested vs untested videos, not one variant vs another; a creator may test the titles they are least sure of. Say "no head start", never "tests hurt".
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

<!-- O173 O-what-works -->
### A longer break before an upload does not help
- fact: Within a channel, the number of days since the previous long-form upload has no relation to views at 72 h (8 channels +, 6 −, pooled rho +0,009, p 0,85), and neither do other uploads, Shorts included, in the following 72 h (pooled −0,014).
- de: Eine längere Pause vor dem nächsten Video bringt im eigenen Kanal keine zusätzlichen Aufrufe, und ein Short kurz danach nimmt dem Video auch keine weg.
- number: gap 8+/6−, pooled +0,009 (p 0,85); uploads in next 72 h 6+/7−, pooled −0,014 (p 0,75); Shorts in next 72 h 4+/6−, pooled 0,000; median gap 2,8 days | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/10_upload_spacing_nulls.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Gap counts long-form uploads of any date, including Streams-tab ones; channels with a strict schedule have little spread.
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

<!-- B175 B-titles -->
### A three-way title test that ran five weeks, and then a fourth title won
- fact: simon42's video x9T9Ap491KQ showed three titles side by side for 32 days (16 Aug to 17 Sep 2026); none of them is the title today, which is a new one that merges the leading hook "Fremde IPs" with the promise "so machst du ... sicher".
- de: Bei simon42 liefen drei Titel fünf Wochen lang gegeneinander, und am Ende kam ein vierter, der aus den beiden besten zusammengebaut ist.
- number: 32,0 days, 3 titles live, 4th title since 17 Sep | n: 1 video | window: 2026-08-16 to 2026-10-18
- source: video_titles, video_variants, videos | sql: analysis/funfacts-2026-10-18/B-titles/sql/03_longest_overlap_titles.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5 (kept as the "longest test" superlative)
- caveat: overlap is measured from video_titles seen-windows (player plus search); the fourth title is a creator edit, not an audience pick.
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
