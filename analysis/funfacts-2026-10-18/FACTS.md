# Datenkrake fun facts, snapshot 2026-10-18 22:08 UTC

The top 50 verified facts, ranked by score and by distance from what the kiosk already shows, then the superlatives table and the facts that refresh an audit finding. Every number comes from `data/csv-2026-10-18/datenkrake.duckdb` (export from the DB clock: 2026-10-18 22:08:04 UTC) and has a `.sql` or `.py` next to it in the explorer's folder (paths in `sql:` are relative to `<theme>/`). Verdicts come from four independent verifiers (`verify/v1..v4/VERDICTS.md`); WEAKENED facts carry the verifier's corrected number.

Scores: surprise, concreteness, robustness, tellability, visual, 0 to 2 each (see BRIEF.md).

## Top 50

### 1. 725,000 views, five new likes
- fact: Alex Kly's video kiu5DGCIEBw went from 2,254 views and 92 likes on 24 Aug 2026 to 724,629 views and 97 likes at its last poll on 24 Sep: 320 times the views, 5 more likes.
- de: Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.
- number: 2,254 -> 724,629 views; 92 -> 97 likes | n: 1 video | window: 2026-08-24 to 2026-09-24
- source: video_stats, videos | sql: sql/17_alex_kly_views_vs_likes.sql, sql/12_surge_without_likes.sql | figure: figures/mit-hinweisen/aufrufe-ohne-likes.png, figures/ohne-hinweise/aufrufe-ohne-likes.png (data figures/aufrufe-ohne-likes.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Where the views came from is not public (no traffic source, no watch time); do not say or imply "bought". The video is cool tier and was last polled 2026-09-24, so the count today is higher. The surge starts four days after the 24 Aug counting change, but a ×320 jump is far beyond the ~2× that change explains.
- verdict: SURVIVES
- id: A001 | theme: A-growth | verifier: v1

### 2. Tipps, Tests & News overtook Spiel und Zeug as the biggest channel
- fact: On 19 June Tipps, Tests & News was 108,000 subscribers behind Spiel und Zeug, the biggest channel in the corpus; on 1 October (first poll ahead 07:29 UTC) it took the lead and now stands at 437,000 vs 417,000. It alone took 38.4 % of all subscribers gained by the 47 channels since 19 June (143,000 of 372,548).
- de: Im Juni lag Tipps, Tests & News noch 108.000 Abonnenten hinter Spiel und Zeug, seit dem 1. Oktober ist es der größte Kanal, den wir beobachten, und allein 38 % aller neuen Abonnenten der 47 Kanäle gingen dorthin.
- number: gap -108,000 -> +20,000; overtake 2026-10-01; 143,000 = 38.4 % of 372,548 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats, channels | sql: sql/08_tipps_tests_overtakes_spiel_und_zeug.sql, sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: figures/mit-hinweisen/abonnenten-ueberholt.png, figures/ohne-hinweise/abonnenten-ueberholt.png (data figures/abonnenten-ueberholt.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Subscriber counts are display-rounded to 3 significant figures (steps of 1,000 here), so the overtaking day is exact only to within about a day. Some channels were onboarded on 19 June, which is why the window starts then.
- verdict: SURVIVES
- id: A002 | theme: A-growth | verifier: v2

### 3. WeLoveTech answers more often than its viewers comment
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech stehen auf 100 Zuschauerkommentare 173 Antworten des Kanals selbst, bei c't 3003 sind es 4.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Only fetched replies are counted, and the creator is identified by authorIsCreator. If reply fetching was incomplete, the true ratio would be higher, not lower.
- verdict: SURVIVES
- id: J004 | theme: J-comments | verifier: v4

### 4. The most common title length is the maximum: 100 characters
- fact: Among long-form videos the single most frequent title length is exactly 100 characters, YouTube's limit (340 titles), ahead of 99 (298) and every "natural" length (best: 67 characters, 289); 32 of 47 channels have a long-form title at exactly 100 characters (34 counting Shorts).
- de: Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also exakt das Maximum, das YouTube überhaupt zulässt.
- number: 340 at 100, 298 at 99, 289 at 67 | n: 14.962 long-form titles without "@" | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/06_hundred_char_wall.sql | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/hundred-wall.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: two channels carry the spike (WeLoveTech 100 of 942 titles at exactly 100, smartrev 82 of 734); without them 100 characters (163) is no longer the mode (59 characters, 282). Say "two channels write to the wall" if asked.
- verdict: SURVIVES
- id: B005 | theme: B-titles | verifier: v1

### 5. WeLoveTech redesigned its thumbnails overnight in February 2025
- fact: In the 12 months before February 2025, 86.5 % of WeLoveTech's long-form thumbnails showed a face, with 34 words of text on average; in the 12 months from February 2025 it is 6.0 % with 9.5 words (at 1280 px only, all-time: 82 % → 5 %).
- de: Bis Januar 2025 war auf 87 % der WeLoveTech-Thumbnails ein Gesicht zu sehen, seit Februar 2025 nur noch auf 6 %, und der Text ist von 34 auf 10 Wörter geschrumpft.
- number: face 0,865 → 0,060; words 34,3 → 9,5 | n: 133 / 217 long-form (12 months each side); all-time 509 / 399 | window: 2024-02-01 to 2026-01-31 (all-time split 2025-02-10)
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/02_face_switch.sql (scan: sql/02_face_switch_scan.py) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The faces detected before the switch were small (mean biggestFaceFrac 0,011), so some of the old "faces" may be small inset photos. The text drop does not depend on that.
- verdict: SURVIVES
- id: C007 | theme: C-thumbnails | verifier: v3

### 6. Daniel Klozbücher put his face on the thumbnail from June 2025
- fact: Daniel Klozbücher / IT-ION GmbH showed a face on 15 % of its long-form thumbnails up to 6 June 2025 (n = 530) and on 92 % from 10 June 2025 (n = 59); at 1280 px only, 15 % → 87 %. The same scan finds SmartHome yourself 11 % → 89 % (March 2020), appgefahren 30 % → 98 % (January 2026) and Techpool 66 % → 37 % (September 2021).
- de: Daniel Klozbücher hatte seit 2010 nur auf jedem siebten Thumbnail ein Gesicht, seit Juni 2025 ist auf neun von zehn eins zu sehen.
- number: 0,149 → 0,915 (1280 px: 0,150 → 0,865); 40 uploads before vs 40 after: 0,150 → 0,875 | n: 530 / 59 | window: 2010-06-03 to 2026-10-15, split 2025-06-10
- source: thumbnail_features, videos, channels | sql: sql/02_face_switch.sql, sql/02_face_switch_scan.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The split date is where a scan found the biggest jump in a 60-upload window, so the date is chosen to fit. The size of the jump is not in doubt.
- verdict: SURVIVES
- id: C008 | theme: C-thumbnails | verifier: v4

### 7. Each "in the end" word has one owner
- fact: Jan Pörtner says 66 % of all "letztendlich" in the corpus (1 223 of 1 854) while speaking 2,2 % of the words; smarterkram | Olli says 70 % of all "letztlich" (366 of 526) with 1,6 % of the words, and Spiel und Zeug 71 % of all "offenbar" (507 of 711).
- de: Zwei von drei „letztendlich“ in 23 Mio. Wörtern kommen von einem einzigen Kanal, nämlich Jan Pörtner, und das „letztlich“ gehört fast genauso exklusiv Olli von smarterkram.
- number: letztendlich 1.223 / 1.854 (66,0 %), 2,40 vs 0,028 per 1 000 words (86x the rest); letztlich 366 / 526 (69,6 %); offenbar 507 / 711 (71,3 %); schlussendlich Tristans Smartes Heim 153 / 385 (39,7 %) | n: 23 037 047 words, 47 channels | window: all
- source: transcript_segments, videos, channels | sql: sql/02_signature_words_in_the_end.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: ASR could in principle swap "letztlich" and "letztendlich"; the per-channel skew is too large for that to matter, and the word shows up in 204 of Jan Pörtner's 394 videos, so it is not one video.
- verdict: SURVIVES
- id: D009 | theme: D-language | verifier: v1

### 8. The end of the ad is the most replayed moment
- fact: In 117 of 231 videos with a SponsorBlock sponsor segment and a heatmap (50.6 %), the single most replayed marker sits at the end of the sponsor read (marker containing end_ms ±1); chance would be about 3 %. For self-promotion it is 2 of 32, for like/subscribe reminders 0 of 9.
- de: Bei fast jedem zweiten Video mit markierter Werbung ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- number: 117 / 244 = 48 % (c't 3003 69/116 = 59 %, Spiel und Zeug 46/109 = 42 %); expected by chance 5,4 videos (2,2 %) | n: 244 videos | window: all (heatmaps captured to 2026-10-18)
- source: ad_segments, heatmap_markers | sql: sql/01_peak_at_ad_end.sql, sql/01_peak_at_ad_end_figure.py | figure: figures/mit-hinweisen/werbung-ende-replay.png, figures/ohne-hinweise/werbung-ende-replay.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: "Most replayed" counts seek landings; the mechanism (manual skip or SponsorBlock auto-skip, which by default skips only the sponsor category) is inferred, not observed. The kiosk's per-channel repeat curve with ad overlay may already show the spike.
- verdict: WEAKENED: 117 of 244 (48 %); settled definition shared with F011, and it is a two-channel fact
- id: E003 | theme: E-sponsors | verifier: v3

### 9. Monday is the dead day for long videos
- fact: Across the 38 channels with at least 50 long-form videos, Monday carries on average 7.9 % of a channel's long-form uploads, against 21.9 % on Friday and 21.7 % on Sunday; 32 of the 38 channels publish less than one seventh of their long videos on Mondays. Shorts are flat (Monday 14.3 %).
- de: Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 8 % pro Kanal, am Freitag und am Sonntag dagegen jeweils 22 %.
- number: 7,9 % Mo vs 21,9 % Fr / 21,7 % So (channel-weighted); pooled 9,1 % vs 18,4 % / 19,1 %; since 2024-10-18 pooled 9,6 % vs 18,6 % / 20,8 % | n: 15 012 long-form videos, 38 channels | window: all, checked again for 2024-10-18 to 2026-10-18
- source: videos | sql: sql/02_monday_dead_day.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Weekday is taken in Berlin time from `published_at`. The audit says "no consistent days of the week"; that was about views, and this is upload volume, so it does not contradict it.
- verdict: SURVIVES
- id: G013 | theme: G-rhythm | verifier: v1

### 10. The niche uploads 63 % more than a year ago, and nearly all of that is Shorts
- fact: From 1 January to 18 October 2026 the 47 channels published 5,772 videos against 3,549 in the same window of 2025 (+63 %), but long-form only went from 1,901 to 1,991 (+5 %). Shorts went from 1,648 to 3,781. Shorts passed half of all uploads for the first time in January 2025 (51.2 %) and reached 75.0 % in September 2026.
- de: Die Kanäle laden dieses Jahr 63 % mehr hoch als im Vorjahr, aber bei den langen Videos sind es nur 5 % mehr, den ganzen Rest machen Shorts aus.
- number: 5.772 vs 3.549 (+63 %); long-form 1.991 vs 1.901 (+5 %); Shorts share 51,2 % (Jan 2025), 75,0 % (Sep 2026) | n: 23 210 | window: 1 Jan to 18 Oct of 2025 and 2026; monthly since 2022
- source: videos | sql: sql/15_niche_growth.sql, sql/06_shorts_majority.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Survivorship. We follow channels that exist and are active today, so earlier years are undercounted relative to "the niche". The 2025 vs 2026 comparison covers 41 vs 45 active channels; pixeledi alone has 1,579 uploads in 2026.
- verdict: SURVIVES
- id: G014 | theme: G-rhythm | verifier: v2

### 11. Within a channel, title and thumbnail tell you nothing about views
- fact: None of 13 title and thumbnail features (title length, number, question mark, exclamation mark, CAPS word, emoji, face, face size, text words, brightness, saturation, colourfulness, description versions) goes the same way in a third of channels without going the other way in a sixth; title length is +/− in 9 vs 5 channels with a pooled within-channel correlation of −0,006.
- de: Innerhalb eines Kanals sagt die Titellänge nichts über die Aufrufe, in neun Kanälen laufen längere Titel etwas besser, in fünf etwas schlechter, und zusammen kommt praktisch null heraus.
- number: title length 9+/5−, pooled rho −0,006 (p 0,89); question mark 5+/7−, pooled −0,010 (p 0,82); brightness 5+/9−, pooled −0,014 (p 0,77); best of the 13 pooled |rho| 0,077 (number in title, text words) | n: 505–507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_descriptions | sql: analysis/funfacts-2026-10-18/O-what-works/sql/02_title_thumbnail_nulls.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 1 robustness 2 tellability 2 visual 2 = 9
- caveat: 14 channels of 20–89 videos each; a per-channel effect of rho ≈ 0,2 would be hard to see in one channel, so "nothing" means "no shared effect larger than about 0,1", not "zero everywhere". The thumbnail features describe the current thumbnail only.
- verdict: SURVIVES
- id: O017 | theme: O-what-works | verifier: v1

### 12. Du channels and Ihr channels
- fact: WeLoveTech addresses its viewers in the plural almost exclusively (155 du-forms against 23 117 ihr-forms, 0,7 % du), Alles Automatisch the opposite way (21 539 against 317, 98,5 % du); across all 23 million words "Ihnen" comes up 1 034 times, "euch" 54 584 times.
- de: WeLoveTech sagt auf über eine Million Wörter nur 76 Mal „du“ und spricht sonst immer „euch“ an, während Alles Automatisch fast nur „du“ sagt, und gesiezt wird praktisch gar nicht.
- number: WeLoveTech 0,7 % du; Alles Automatisch 98,5 % du; "ihnen" 1 034 vs "euch" 54 584 | n: 46 channels with >= 20 000 words | window: all
- source: transcript_segments, videos, channels | sql: sql/04_du_vs_ihr.sql | figure: figures/mit-hinweisen/du_vs_ihr.png (also figures/ohne-hinweise/du_vs_ihr.png, data figures/du_vs_ihr.csv, script figures/du_vs_ihr.py)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: forms counted are du, dich, dir, kannst, hast, siehst vs euch, könnt, habt, seht, euer, eure; "hast/kannst" also occur in quoted speech, and "Ihnen" includes "them", so the Sie figure is an upper bound.
- verdict: SURVIVES
- id: D010 | theme: D-language | verifier: v2

### 13. Scheduled uploads went from rare to almost half
- fact: In 2011 only 1.6 % of long-form uploads went live at minute :00 (the mark of a scheduled publish); by 2024 it was 46.6 %. The per-channel average (channels with >= 20 long videos that year) rose from 2.2 % to 49.0 % over the same years, so this is channels changing their habits, not only new channels.
- de: 2011 ging nicht einmal jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- number: 1,6 % (2011) → 46,6 % (2024); 38,2 % in 2026 so far | n: 15 012 long-form videos | window: 2010 to 2026-10-18
- source: videos | sql: sql/03_full_hour_rise.sql, sql/03_full_hour_rise_figure.py | figure: figures/mit-hinweisen/volle-stunde.png, figures/ohne-hinweise/volle-stunde.png (data figures/volle-stunde.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Minute :00 is a proxy; a creator can schedule 16:30 (CTech&Media) or 07:22 (pixeledi), and a manual upload can land on :00 by chance (expected 1.7 %). 2025 dips to 33 %, and the per-channel mean dips the same way (32.8 %); I have not found why.
- verdict: SURVIVES
- id: G015 | theme: G-rhythm | verifier: v3

### 14. Videos jump over the 8-minute mid-roll line
- fact: Since 2022, 248 long videos run 8:00–8:29 but only 138 run 7:30–7:59 (1,8x); before 2020 it was the other way round (128 below, 105 above), and 16 of 27 channels have more videos just above 8:00 than just below (5 the other way).
- de: Seit 2022 gibt es fast doppelt so viele Videos, die knapp über acht Minuten lang sind, wie solche knapp darunter, denn ab acht Minuten kann man Werbung mitten ins Video setzen.
- number: 288 (8:00–8:29) vs 157 (7:30–7:59) since 2022 with premieres kept; 24 of 41 channels more above, 7 more below
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql, sql/02b_figure_midroll_bump.py | figure: figures/mit-hinweisen/midroll-8-minuten.png, figures/ohne-hinweise/midroll-8-minuten.png (data figures/midroll-8-minuten.csv)
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 2 = 9
- caveat: Three channels carry most of the jump (Tipps, Tests & News 7 → 34, Steuer dein Leben 3 → 30, pixeledi Tech Hub 14 → 28); the bump only appears from 2022, not right after YouTube's 2020 change (2020–2021: 61 below, 52 above).
- verdict: SURVIVES
- id: H016 | theme: H-durations | verifier: v4

### 15. Nobody wants the last five percent
- fact: Averaged over 1 652 long-form videos, the replay curve is a hump: the middle (45 to 55 % of runtime) scores 0,26, the last 5 % scores 0,08, about a third of the video's average (0,22). Only 41 videos (2,5 %) have their peak in the last tenth, where a random peak would land 10 % of the time.
- de: Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,5 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.
- number: with Streams-tab premieres kept, n = 1 833: last 5 % 0,085 vs mean 0,227 (0,37), middle 0,268; peak in last 10 %: 44 of 1 833 (2,4 %)
- source: heatmap_markers, videos | sql: sql/05_average_curve.sql, sql/06_peak_in_last10.sql | figure: figures/mit-hinweisen/durchschnittskurve.png, figures/ohne-hinweise/durchschnittskurve.png (data figures/durchschnittskurve.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Scores are relative to each video's own peak, so the curve shows where people watch relative to the hotspot, not absolute retention. Equal-channel weighting gives the same shape (0,32 middle, 0,09 last 5 %).
- verdict: SURVIVES
- id: F012 | theme: F-replayed | verifier: v4

### 16. A video's strongest hour is around the eighth, not the first
- fact: For long-form videos with gap-free polling from publication (premieres included), the hour with the most new views is in the median the 8th hour after upload (9th after 24 Aug); after 24 Aug only 1 of 74 videos had its best hour in the first hour (before: 21 % of 135).
- de: Die stärkste Stunde eines neuen Videos ist meistens nicht die erste nach dem Upload, sondern ungefähr die achte.
- number: median best hour 8 (pre, n=68) and 9 (post, n=46); first hour best in 16 % pre, 0 % post | n: 114 long-form | window: published 2026-06-08 to 2026-10-16
- source: video_stats, videos | sql: sql/15_best_hour_is_not_the_first.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: YouTube validates young videos' counts and sometimes holds them back (audit finding 4), so part of the later peak could be counts released late. With looser coverage rules (gaps <= 2 h, n=325) the median is 7 to 8, so the result holds.
- verdict: SURVIVES
- id: A018 | theme: A-growth | verifier: v2

### 17. Questions, numbers, exclamation marks: no recipe wins title tests
- fact: In 279 decided title A/B tests (33 channels), the audience picked the version with a question mark 76 times and the version without 74 times; for numbers it is 45 to 49, for exclamation marks 61 to 53, and the shorter title won 45,7 % of 529 pairs.
- de: In 150 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 76-mal die Frage gewählt und 74-mal die ohne, das ist reiner Zufall.
- number: question 76:74, digit 45:49, exclamation 61:53, shorter wins 45,7 % | n: 279 tests, 529 winner-loser pairs | window: published 2026-05 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/01_ab_winner_traits.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a few channels make up most pairs (simon42 77, SmarthomeAssistent 64, c't 3003 60), and a null at n = 150 cannot rule out small effects; brand names in the pick come closest to an effect (43:26, p = 0,053).
- verdict: SURVIVES
- id: B021 | theme: B-titles | verifier: v1

### 18. Nearly a third of new long-form videos run a title test
- fact: Of 819 long-form videos published 1 June to 2 October 2026, at least 247 (30,2 %) ran a title A/B test; CTech&Media tested 15 of 16, simon42 18 of 20, c't 3003 27 of 32, while 12 of 44 channels never tested.
- de: Fast jedes dritte neue lange Video läuft mit mehreren Titeln gleichzeitig, bei CTech&Media waren es seit Juni 15 von 16.
- number: 247 / 819 = 30,2 % | n: 819 videos, 44 channels | window: published 2026-06-01 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/09_ab_test_rate_by_channel.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a lower bound: we only see a test if search shows us two titles within 10 searches per poll, so short or lopsided tests are missed.
- verdict: SURVIVES
- id: B022 | theme: B-titles | verifier: v2

### 19. Only two titles were ever used twice by accident
- fact: 23.210 videos carry 23.072 different titles; only 7 titles appear on two or more channels, and 5 of those are joint uploads of the same collab video on the same day; the two accidental twins are "Wie geht es weiter?" (Spiel und Zeug 2020, Stecker Checker 2024) and "Homeserver von außen erreichbar machen!" (c't 3003 2025, Niels Maseberg 2026).
- de: Unter 23.210 Videos haben nur zweimal zwei Kanäle zufällig denselben Titel gewählt, alle anderen kanalübergreifenden Doppelungen sind abgesprochene Gemeinschaftsvideos.
- number: 7 shared titles, 2 accidental | n: 23.210 videos, 47 channels | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: exact match after lowercasing; near-duplicates (one character apart) are not counted.
- verdict: SURVIVES
- id: B024 | theme: B-titles | verifier: v4

### 20. 246 Star Citizen videos in a smart-home corpus
- fact: The second most common two-word title opening, after "Home Assistant" (728), is "Star Citizen" (246), all from Tipps, Tests & News between December 2018 and August 2021.
- de: Nach Home Assistant beginnen die meisten Titel mit Star Citizen, 246 Videos, alle vom Kanal Tipps, Tests & News.
- number: 246 | n: 23.210 | window: 2018-12-23 to 2021-08-22
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: one channel by construction; that is the point.
- verdict: SURVIVES
- id: B025 | theme: B-titles | verifier: v1

### 21. Most "duplicate" thumbnails are just the black bars of Shorts
- fact: 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts, against 39 % Shorts among all thumbnails; the most common hash across channels, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts. (The most common hash overall, 00fb1b1f1868e000, is 79 long-form Tipps, Tests & News videos from 2019–2021 sharing one template.)
- de: Fast drei Viertel der angeblich doppelten Thumbnails sind Shorts, bei denen die Bildsuche nur einen hellen Streifen zwischen zwei schwarzen Balken sieht, und deshalb sehen 70 Shorts von 18 Kanälen für sie gleich aus.
- number: 1 473 / 2 037 (0,723); stripe share 0,611 vs 0,009; 70 videos, 18 channels | n: 20 297 | window: all
- source: thumbnail_features, videos | sql: sql/04_shorts_hash_is_black_bars.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 1 visual 1 = 8
- caveat: This explains the audit's "10 % share an exact duplicate" (trap 15). The stripe mask is a heuristic; the Shorts share of the duplicate groups is a plain count.
- verdict: SURVIVES
- id: C028 | theme: C-thumbnails | verifier: v4

### 22. "Alexa, Kamera aus"
- fact: WeLoveTech ends 469 of its 527 long-form videos with transcripts (89 %) by saying "Alexa, Kamera aus", every year since 2018, including the most recent upload on 18 October 2026.
- de: WeLoveTech beendet neun von zehn Videos mit dem Satz „Alexa, Kamera aus“, und zwar seit 2018, insgesamt 469 Mal.
- number: 469 / 527 (89,0 %); 2026: 115 / 121 | n: 527 long-form videos | window: 2018-01-28 to 2026-10-18
- source: analysis_video (closer), videos, channels, transcript_segments | sql: sql/01_alexa_kamera_aus.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: closer is the last ~30 words, so videos where the phrase comes slightly earlier are missed; the true count is if anything higher (514 segments in 497 videos contain "Kamera aus" anywhere).
- verdict: SURVIVES
- id: D032 | theme: D-language | verifier: v4

### 23. haus:automation stopped saying hello
- fact: haus:automation opened 359 of 419 long-form videos from 2017 to 2024 with "Hallo und herzlich willkommen", and only 2 of 44 since 2025; the new videos start straight into the topic.
- de: Acht Jahre lang begann fast jedes Video von haus:automation mit „Hallo und herzlich willkommen“, und seit 2025 kommt das nur noch in zwei von 44 Videos vor.
- number: 359 / 419 (86 %) vs 2 / 44 (5 %) | n: 463 long-form videos | window: 2017-01-01 to 2026-10-18
- source: analysis_video (opener), videos, channels | sql: sql/08_openers.sql (last statement) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: the opener field is the transcript start, so a greeting after a cold open of more than ~30 words is not seen; that is the change itself, but it means "no hello at the start", not "no hello at all".
- verdict: SURVIVES
- id: D034 | theme: D-language | verifier: v2

### 24. Six channels, one brand, three days: Aqara at the Prime Deal Days
- fact: Between 4 Oct 2026 21:10 and 7 Oct 2026 13:49 UTC six channels (T-Flow Smart Home, SmartHome yourself, simon42, smartrev, Tristans Smartes Heim, Alex Kly) published a video naming Aqara as sponsor in the description, the widest one-week sponsor wave in the LLM subset; the next widest is four channels (Anker, Ecovacs).
- de: Zu den Prime Deal Days im Oktober hatten mindestens sieben Kanäle innerhalb von drei Tagen Aqara-Werbung in der Videobeschreibung.
- number: 6 channels in 2 days 16 hours | n: 2 045 LLM videos with a sponsor entry | window: 2026-10-04 to 2026-10-07
- source: analysis_llm_video (description.sponsors), videos, channels | sql: sql/07_brand_waves.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: LLM subset only; videos outside it (for example Jan Pörtner's and Smart-Live's Aqara videos the same week) are not counted, so the wave may be larger. "Sponsor" is the LLM's reading of the description.
- verdict: WEAKENED: at least 7 channels, not 6; the LLM subset undercounts the wave
- id: E037 | theme: E-sponsors | verifier: v1

### 25. Ten channels, one minute: the Home Assistant Community Showcase
- fact: On 9 September 2024 at 17:00, ten channels published their contribution to the joint "Home Assistant Community Showcase Sommer 2024" within 44 seconds (17:00:05 to 17:00:49); two more followed that evening. The record for most channels in one minute (11, with one unrelated pixeledi Short) belongs to that minute. The 2023 edition put six channels online between 20:00:00 and 20:00:30 on 30 July 2023.
- de: Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.
- number: 10 channels in 44 s (11 channels in the minute); 6 channels in 30 s in 2023 | n: 23 210 videos, all minutes | window: all
- source: videos, channels | sql: sql/01_showcase_same_minute.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: The pixeledi Short (ri9-cDsazeI, "Woran erkennt man, dass man ein #nerd ist?") in that minute is unrelated, so say ten, not eleven.
- verdict: SURVIVES
- id: G039 | theme: G-rhythm | verifier: v3

### 26. Techpool went from hour-long podcast to twelve-minute videos
- fact: Techpool's first 50 long videos (Feb to Nov 2020, numbered podcast episodes) had a median of 78,5 minutes, its last 50 have 12,7 minutes, the only channel with at least 100 long videos whose videos got clearly shorter (ratio 0,16).
- de: Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.
- number: 78,5 → 12,7 min | n: 493 long videos | window: 2020-02-08 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 2 concrete 2 robust 2 tellability 2 visual 0 = 8
- caveat: The break is one format switch at the turn of 2021 (2020 median 78,5, 2021 12,3), not a gradual trend; channel id UCGhqHo8Qfv1WSqFvK2eLugA.
- verdict: SURVIVES
- id: H043 | theme: H-durations | verifier: v3

### 27. The first "KI" in the corpus was a computer opponent in an iPhone game
- fact: The first spoken "KI" in any transcript is appgefahren's review of the app "Scotland Yard" on 2012-05-19 (iul9yPn2Tq8, 95.8 s: "einmal ein KI Gegner auf schwierig"); the first title with "KI" came ten years later, c't 3003 on 2022-02-25 ("KI-Roboterhund im Test", J9CLtxbccr4).
- de: Das erste Mal, dass in unseren Transkripten jemand KI sagt, war 2012 bei appgefahren, und gemeint war der Computergegner in einem iPhone-Spiel.
- number: 2012-05-19 spoken; 2022-02-25 first title | n: 13 321 transcripts | window: all
- source: transcript_segments, videos | sql: sql/09_ki_first_spoken.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: about half of the 2 026 videos from before 2016 have a transcript; an earlier untranscribed mention is possible.
- verdict: SURVIVES
- id: I046 | theme: I-history | verifier: v2

### 28. One in five collected comments is written by the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) are replies by the channel owner under their own videos.
- de: Mehr als jeder fünfte Kommentar, den wir gesammelt haben, stammt gar nicht von Zuschauern, sondern vom Creator selbst, der unter seinen eigenen Videos antwortet.
- number: 22,2 % (182.916 / 824.675) | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel | sql: sql/15_superlatives.sql (pooled query) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Pooled across channels, so it is weighted toward channels whose comments we collected most completely.
- verdict: SURVIVES
- id: J047 | theme: J-comments | verifier: v3

### 29. The biggest channel has the most isolated audience
- fact: Tipps, Tests & News has the most subscribers of all 47 channels (437,000) but at most 4.3 % of its 5,439 commenters also commented on any single other channel (c't 3003, 232 people), the lowest share of all; at the other end, 60.5 % of T-Flow Smart Home's commenters also commented at simon42; it also has only 1.2 % commenters per subscriber and 4.9 comments per video, against 235 at c't 3003.
- de: Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber selbst beim nächstverwandten Kanal, c't 3003, kommentieren nur 4,3 % seiner Kommentierenden ebenfalls.
- number: 4.3 % (232 / 5,439); 60.5 % (838 / 1,384) for T-Flow Smart Home at simon42; 0.0124 commenters per subscriber; 4.9 comments per video | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes + edges) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Comment coverage is uneven per channel (908 of 2,301 Tipps videos have any collected comment); the share is about the people we saw commenting, and a news-style audience that comments rarely will look isolated for that reason alone.
- verdict: SURVIVES
- id: K052 | theme: K-network | verifier: v4

### 30. The most common noun in the transcripts is a caption tag
- fact: The most frequent capitalized term across all transcripts is "Musik" (4,254 videos), because YouTube's auto captions write "[Musik]": the tag appears in 3,901 of 13,321 transcripts (10,810 segments), while the word is spoken outside the tag in only 605 videos.
- de: Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 4.673 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- number: 4,254 videos with term "Musik"; 3,901 with "[Musik]"; 605 with spoken "Musik" | n: 13,321 transcripts | window: all
- source: analysis_network (scope transcript_terms), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/12_transcript_term_musik.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Spoken" is a regex for "Musik" as a standalone word outside brackets; compounds like "Musikstreaming" are not counted, and 12,711 of the transcripts are ASR anyway.
- verdict: WEAKENED: 4,673 videos carry the tag, not 3,901 (772 have a lower-case "[musik]")
- id: K053 | theme: K-network | verifier: v1

### 31. Steuer dein Leben is the closest audience neighbour of nine channels
- fact: Measured by jaccard overlap of commenters, Steuer dein Leben (38,500 subscribers) is the nearest neighbour of 9 of the 47 channels, more than any other channel (next: T-Flow Smart Home with 4), although the three biggest channels each have about seven to eleven times its subscribers; only 6 of the 47 nearest-neighbour relations are mutual.
- de: Für neun der 47 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat.
- number: 9 of 47; next best 4; 6 mutual pairs | n: 47 channels, 1,019 edges | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, edges.jaccard) | sql: analysis/funfacts-2026-10-18/K-network/sql/01_steuer_dein_leben_hub.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Jaccard rewards channels of similar commenter count; by raw shared commenters the partner is almost always one of the big three instead (Spiel und Zeug 21 times, simon42 16, c't 3003 7, see sql/02). Steuer dein Leben and most of the nine were onboarded on 2026-05-25, so part of the overlap may be fetch timing.
- verdict: SURVIVES
- id: K054 | theme: K-network | verifier: v2

### 32. T-Flow Smart Home has a sound logo
- fact: The most credited track in the corpus is "Charm" by Anno Domini Beats, and all 38 credits belong to T-Flow Smart Home: 38 of its 45 covered long-form videos since 26 April 2026 carry it, none of its 96 covered Shorts do, which makes it one in seven of all 263 videos with a music credit.
- de: Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.
- number: 38 of 45 long-form videos; 38 of 263 credited videos (14 %) | n: 45 T-Flow long-form videos in the covered subset, 263 credited videos | window: published 2026-04-26 to 2026-10-18, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/05_tflow_charm_sound_logo.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Older T-Flow videos were never re-polled after the music credit was introduced, so we cannot say when "Charm" started; "since April" is the start of our coverage, not of the habit.
- verdict: SURVIVES
- id: L056 | theme: L-music-posts | verifier: v4

### 33. The corpus is longer than the time we have been watching
- fact: The long-form videos in the corpus add up to 3 737,7 hours, while the collector has been running for 3 506,0 hours, so there is 1,07 seconds of video for every second of observation (Shorts not even counted).
- de: Wer am 25. Mai angefangen hätte, alle Videos in unserer Datenbank am Stück zu schauen, wäre heute immer noch nicht fertig, und dabei sind die Shorts noch gar nicht mitgezählt.
- number: 3.737,7 h video vs 3.506,0 h observation, ratio 1,066 | n: 15 383 videos with duration (7 827 without, nearly all Shorts) | window: all videos; observation 2026-05-25 20:06 to 2026-10-18 22:08
- source: videos, channel_stats | sql: sql/01_corpus_longer_than_window.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: It is a lower bound, because Shorts have no `duration_s`; only 308,1 h (2,1 h per day) of it was published during the window, the rest is archive.
- verdict: SURVIVES
- id: M058 | theme: M-scale | verifier: v2

### 34. Some channels A/B test nearly every thumbnail, others never
- fact: Of the long-form videos uploaded since 25 May 2026, CTech&Media ran a thumbnail A/B test on 19 of 20 and simon42 on 23 of 25, while Tipps, Tests & News tested 0 of 73, SmarthomeAssistent 0 of 60 and T-Flow Smart Home 0 of 38; WeLoveTech, the busiest uploader, tested 7 of 105.
- de: CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, Tipps, Tests & News hat das bei 73 neuen Videos kein einziges Mal gemacht.
- number: 19/20, 23/25 vs 0/73, 0/60, 0/38; WeLoveTech 7/105 | n: 33 channels with ≥ 8 long-form uploads since 2026-05-25 | window: 2026-05-25 to 2026-10-18
- source: thumbnails (custom_slot), videos, channels | sql: sql/01_thumbnail_ab_testers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: A test counts only if we saw a custom_slot. New videos are polled every 5 minutes, so few tests should be missed, but a test that ended before our first poll would be. The kiosk shows A/B variants per video; this per-channel rate is not a tile.
- verdict: SURVIVES
- id: C027 | theme: C-thumbnails | verifier: v3

### 35. Face or no face is a channel decision
- fact: T-Flow Smart Home shows a face on 97.9 % of its long-form thumbnails and c't 3003 on 97.5 %, Aber Einfach on 5.0 % and Meine smarte Welt on 5.5 %; corpus-wide it is 53 %, and 5.3 % of all thumbnails show two or more faces (most often at achNina, 22.5 %, and Techpool, 21.9 %).
- de: Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und über alle Thumbnails gerechnet auf gut der Hälfte.
- number: 0,979 (185/189), 0,975 (306/314) vs 0,050 (8/161), 0,055 (4/73); corpus 0,533; two or more 0,053 | n: 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/07_face_always_never.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Detector false positives mean "5 %" may be close to "never". Pooled, the detector finds more faces at 360 px, but T-Flow, c't 3003 and Aber Einfach all sit mostly at high resolution.
- verdict: SURVIVES
- id: C029 | theme: C-thumbnails | verifier: v1

### 36. The palette: verdrahtet is two and a half times brighter than Tech_Sweety
- fact: The darkest channel by mean long-form thumbnail brightness is Tech_Sweety I Svetlana (0.25, average colour #493d36) and the brightest is verdrahtet (0.62, #a49e94), just ahead of Kleines Zuhause (0.61) and Daniel Klozbücher (0.60); the warmest is SmarterAtHome (warmRatio 0.52), the coolest Meine smarte Welt (0.12), and Smart-Live drifted from grey-blue (#889eac, 2019) to dark green (#536252, 2026) with brightness falling from 0.60 to 0.36.
- de: Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.
- number: 0,250 vs 0,621; Smart-Live 0,601 → 0,360 | n: 91 / 632; 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/09_channel_palette.sql, sql/09_palette_figure.py | figure: figures/mit-hinweisen/thumbnail-farben.png, figures/ohne-hinweise/thumbnail-farben.png (data: figures/thumbnail-farben.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: Pooled brightness effects are channel effects (audit). This describes the channels and says nothing about views. Averaged avgHex colours come out muddy by nature.
- verdict: SURVIVES
- id: C031 | theme: C-thumbnails | verifier: v3

### 37. Twice as fast
- fact: Techpool speaks at a median 213 words per minute, Meine smarte Welt at 98, less than half that speed; measured only over minutes with at least 30 words the gap stays the same (213 vs 97), so it is not silence or screencasts.
- de: Bei Techpool kommen in einer Minute 213 Wörter, bei Meine smarte Welt nur 98, also redet Techpool mehr als doppelt so schnell.
- number: 212,8 vs 98,4 wpm (spoken minutes: 213,0 vs 97,0); next fastest Jan Pörtner 207,9 and TechLicious 207,7 | n: 382 and 95 long-form videos | window: all
- source: analysis_video (wordsPerMinute, tokensPerMinute), videos, channels | sql: sql/06_fastest_slowest_talker.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: words are what the auto captions caught; ASR that drops words in fast or mumbled speech would understate the fast talker, not overstate.
- verdict: SURVIVES
- id: D033 | theme: D-language | verifier: v1

### 38. Shorts are a third of the uploads but a sliver of the airtime
- fact: 8.198 of 23.210 videos (35,3 %) are Shorts, but even at the maximum allowed length they add at most 346 hours to the 3.734 hours of long videos (8,5 % of all airtime); at the 34-second median of the Shorts we can measure it is about 77 hours (2,0 %).
- de: Jedes dritte Video in der Nische ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, machten sie weniger als ein Zehntel der gesamten Sendezeit aus.
- number: 35,3 % of uploads, ≤ 8,5 % of hours (≈ 2,0 % at 34 s) | n: 23.210 videos | window: all
- source: videos | sql: sql/07_shorts_share_vs_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: `duration_s` is NULL for 7.827 Shorts, so Shorts hours are a bound (60 s before 2024-10-15, 180 s after), not a measurement; the 34-second median comes from the 371 Shorts with a duration, which are all ≤ 60 s.
- verdict: SURVIVES
- id: H041 | theme: H-durations | verifier: v1

### 39. SmarthomeAssistent's videos got eleven times longer
- fact: SmarthomeAssistent's first 50 long videos (Nov 2016 to Aug 2017) had a median of 2,0 minutes, its last 50 (since June 2026) 22,0 minutes, the largest growth among channels with at least 100 long videos and a ten-year history; the yearly median went 2,0 (2017), 11,7 (2019), 12,3 (2025), 20,0 (2026).
- de: SmarthomeAssistent hat 2016 mit Zwei-Minuten-Clips angefangen und macht heute Videos von 22 Minuten, also elfmal so lang.
- number: 2,0 → 22,0 min (ratio 10,96) | n: 1.286 long videos | window: 2016-11-10 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: SmartHomeFox has a slightly higher ratio (1,9 → 22,0, 11,7x) but its first 50 are 2022–2024 clips and n = 229; channel id UCaI0fhScgG93rrjX0J5hr9w.
- verdict: SURVIVES
- id: H042 | theme: H-durations | verifier: v2

### 40. "KI" went from rare to every 1,800 spoken words, in every channel
- fact: Spoken "KI" / "künstliche Intelligenz" rose from 8 per million transcript words in 2021 (once every 119,440 words) to 562 per million in 2026 (once every 1,778 words), and the rate went up from 2024 to 2026 in all 28 channels with at least 20,000 transcribed words in both years (median 49 → 433 per million).
- de: 2021 fiel in den Videos ungefähr alle 110.000 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- number: 8 → 562 per million words; 28 of 28 channels up | n: 13 321 transcripts, 22,9 M words; 28 channels | window: 2018 to 2026-10-18
- source: transcript_segments, videos | sql: sql/02_ki_spoken_rise.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: auto captions; "ki" could rarely be ASR noise (two hits in haus:automation 2016/2017 are), but the 2026 count is 3 074 hits, so noise does not carry it.
- verdict: SURVIVES
- id: I044 | theme: I-history | verifier: v4

### 41. Half of Smartzeug's comments get a heart, appgefahren's almost none
- fact: 48.6 % of the comments collected under Smartzeug carry a creator heart (Flotomation | Flo 49.5 %), against 0.4 % on appgefahren, 0.7 % on SmartHomeFox and 0.9 % on Alles Automatisch.
- de: Bei Smartzeug bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei appgefahren nur einer von 250.
- number: 48,6 % vs 0,4 % | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (heartedCount, totalComments) | sql: sql/04_hearted_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The denominator includes replies, and on high-reply channels hearts can also sit on replies.
- verdict: SURVIVES
- id: J051 | theme: J-comments | verifier: v3

### 42. Poll votes beat likes every single time
- fact: All 116 polls with a like count got more votes than likes, at a median of 20 votes per like (66 044 votes vs 1 319 likes in total); within each of 22 channels the median poll gets more votes than that channel's other posts get likes (median 9,3x).
- de: Eine Umfrage im Community-Tab bekommt im Mittel 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 116 Umfragen, die wir haben.
- number: 116 of 116; median 20,5 votes per like; within channel 22 of 22, median 9,3x | n: 136 polls (116 with likes), 22 channels with ≥ 2 polls and ≥ 2 other posts | window: posts as captured 2026-06-24 to 2026-10-18 (post ages up to 6 years)
- source: channel_posts | sql: sql/01_poll_votes_beat_likes.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Votes and likes are YouTube's display strings parsed to numbers; 20 polls show no like count at all and are left out.
- verdict: SURVIVES
- id: L057 | theme: L-music-posts | verifier: v1

### 43. The most generous code: 87 % off Internxt
- fact: The highest discount attached to a creator code is 87 % on Internxt cloud storage, spoken or listed by simon42, Daniel Klozbücher / IT-ION GmbH and c't 3003 (each with its own code).
- de: Der großzügigste Rabattcode im ganzen Datensatz bringt 87 % Rabatt, und zwar auf Cloud-Speicher von Internxt, bei drei verschiedenen Kanälen.
- number: 87 % | n: 12 current descriptions on 3 channels, 4 videos spoken in transcripts | window: 2025-12-07 to 2026-09-13 (LLM subset dates)
- source: transcript_segments, video_descriptions, analysis_llm_video | sql: sql/05_internxt_87.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Higher numbers exist but are not codes: "über 90 % Rabatt" on a Refoss trial device (Alles Automatisch) and "90 % günstiger" as a price comparison (CTech&Media). The 87 % is on a first plan or lifetime tariff, not on everything.
- verdict: SURVIVES
- id: E082 | theme: E-sponsors | verifier: v2

### 44. Steuer dein Leben never lands just under eight minutes
- fact: Since 2024, Steuer dein Leben has published 15 long videos between 8:00 and 8:29 and none between 7:30 and 7:59; 9 of the 15 end within the first five seconds after 8:00.
- de: Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.
- number: 15 vs 0, 9 within 8:00–8:05 | n: 160 long videos | window: 2024-01-01 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql (last query) | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Small n per window; intent is inferred from the pattern, not stated by the creator. Channel id UC6tOdC66bmw1PTYZ9Mxup0g.
- verdict: SURVIVES
- id: H097 | theme: H-durations | verifier: v1

### 45. Tristans Smartes Heim was silent for 12.9 years
- fact: Tristans Smartes Heim's first public video is "EEE Pc Touchscreen Kalibrierung & Tests" (vvME8t9jKos, 2008-02-21); the next one, a Home Assistant installation guide (fs_qyQEm5Xo), came on 2021-01-01, 4,698 days later, the longest gap between two uploads of any channel (next: Richard Polzer 1,617 days, achNina 1,475 days).
- de: Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.
- number: 4 698 days (12,9 years) | n: 47 channels | window: all
- source: videos | sql: sql/06_longest_silence.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: we only see public videos; deleted or private uploads in between would shorten the gap.
- verdict: SURVIVES
- id: I101 | theme: I-history | verifier: v1

### 46. The tightest word pair is one robot vacuum
- fact: Apart from "Assistant" + "Home Assistant", the strongest edge on the keyword map is "OZMO" + "950" (jaccard 0.47), the Ecovacs Deebot OZMO 950, ahead of "Herzlichen Glückwunsch" (0.30) and "Raspberry Pi" (0.27); 18 of the 25 canonical titles naming OZMO are SmarthomeAssistent's.
- de: Abgesehen von Home Assistant ist das engste Wortpaar auf der ganzen Karte kein Fachbegriff, sondern ein Saugroboter: „OZMO“ und „950“ stehen fast immer zusammen.
- number: jaccard 0.47 (ew 47); next non-trivial 0.30 | n: 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, ew), video_titles | sql: analysis/funfacts-2026-10-18/K-network/sql/06_keyword_strongest_edges.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Documents include comments, so the pair is driven by comment threads under a few SmarthomeAssistent videos as much as by titles.
- verdict: SURVIVES
- id: K114 | theme: K-network | verifier: v2

### 47. We polled a video for 56 days before it went online
- fact: 129 videos were found by the collector before their publish time and polled at zero views 50 499 times in total; the record is Alles Automatisch's "Home Assistant Grundriss erstellen" (3oMev9BNcYA), seen 56,1 days early and asked about 795 times before release.
- de: Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.
- number: 129 videos, 50 499 polls at zero views; record 56,1 days, 795 polls | n: 151 videos seen > 1 h before published_at | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: sql/02_polled_before_published.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: We read this as scheduled uploads (premieres) listed in advance; the other 22 early videos had views before published_at, which points to videos that were public earlier and had their date reset. Four channels make up most of it (pixeledi Tech Hub 45, Alles Automatisch 35, smarterkram | Olli 19, T-Flow Smart Home 9).
- verdict: SURVIVES
- id: M121 | theme: M-scale | verifier: v1

### 48. simon42 climbed from fifth to third
- fact: simon42 grew from 208,000 to 269,000 subscribers since 19 June, overtaking WeLoveTech on 4 September and c't 3003 on 4 October, and is now the third-biggest channel in the corpus.
- de: simon42 ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei WeLoveTech und c't 3003 überholt.
- number: 208,000 -> 269,000 (+32.5 % since 06-08: 203,000); overtakes 2026-09-04 and 2026-10-04 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Display rounding; the overtake dates are the first day of a lasting lead in daily maxima.
- verdict: SURVIVES
- id: A020 | theme: A-growth | verifier: v4

### 49. KI replaced Alexa in titles
- fact: Alexa appeared in 10,1 % of long-form titles in 2017; in 2026 it is in 7 titles (0,4 %, 7 channels), while KI/AI is in 158 (7,9 %, 31 channels); the lines crossed in 2023.
- de: 2017 stand in jedem zehnten Titel Alexa, meist bei SmarthomeAssistent, dieses Jahr nur noch in acht Titeln, und KI steht inzwischen in 160 Titeln von 31 Kanälen.
- number: Alexa 2017 10,1 % (38 titles), 2026 7 titles; KI 2026 158 titles | n: 1.991 long-form uploads in 2026, 378 in 2017 | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: the KI regex also counts ChatGPT, Claude, Gemini, OpenAI and LLM; current titles only, so a retitled old video counts in its publication year.
- verdict: WEAKENED: Alexa 2017 39 of 378 (10,3 %), 30 of them from SmarthomeAssistent; KI 2026 160 (8,0 %), 64 from WeLoveTech; the 'every tenth title' is one channel
- id: B006 | theme: B-titles | verifier: v2

### 50. c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle
- fact: 78.1 % of c't 3003's sponsor reads start in the first 10 % of the video (median start 75 s, half of them between 60 and 94 s), against 8.3 % for Spiel und Zeug (median start 361 s, 31 % into the video).
- de: Bei c't 3003 kommt die Werbung meistens nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- number: c't 3003 78,1 % in first 10 %, median 75 s (n 128 segments); Spiel und Zeug 8,3 %, median 361 s (n 133); all channels 41,8 % / 54,4 % middle / 3,9 % last 10 % (n 285) | n: 285 segments, 257 videos | window: all
- source: ad_segments, videos, channels | sql: sql/04_ad_placement_per_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only two channels have enough SponsorBlock data; "per channel preference" beyond them is n < 15.
- verdict: SURVIVES
- id: E036 | theme: E-sponsors | verifier: v4

## Superlatives

# Superlatives, snapshot 2026-10-18 22:08 UTC

Records across all tables, with the exact row id. Found by explorer N (`N-records/CANDIDATES.md`, queries in `N-records/sql/`) and recounted by verifier 5 (`verify/v5-superlatives/VERDICTS.md`, queries in `verify/v5-superlatives/sql/`). The value column is the one to put on stage: verifier 5's recount where it differs from N. Window and tier notes are in N's table; verifier notes are here. Views and likes records are 'since the 24 August counting change' unless the note says otherwise; cold-tier values stop at 2026-06-30.

| what | value | id | channel | video | verdict | note |
|---|---|---|---|---|---|---|
| Longest video (not Short, not livestream) | 36 001 s (10 h 0 min) | GUcQGlYtX7Q | Stecker Checker | White Noise - Stecker Checker Studio Edition | SURVIVES | A 10-hour white-noise loop (Stecker Checker). Runner-up non-livestream 11 822 s (WOGezrWV_d0). H agrees. v01 |
| Longest livestream (was_livestream) | 21 491 s (5 h 58 min) | _dD0Bj2k2gU | SmartHome yourself | Das erste mal Home Assistant installieren (Teil 2) | SURVIVES | H agrees. v01 |
| Shortest non-Short | 11 s (an ended livestream) | _Qh0rw4C0Nk | Smartzeug | Podcast Folge 21 | SURVIVES | An ended stream stub (Smartzeug "Podcast Folge 21", a second stub is 29 s). H agrees. v01 |
| Shortest non-Short, not a livestream | 61 s, 16 videos tie (e.g. SS4OXBCy3GY) | SS4OXBCy3GY | Smart-Live | Philips Hue Bridge per Matter mit Home Assistant verbinden und Geräte steuern | SURVIVES | Floor by construction (≤ 60 s is flagged is_short), so not a stage fact. Earliest of the 16 is Rd9G8HpWrVk (H's pick). v01 |
| Fastest talker, video (paceStats.meanWpm) | 250,1 words/min | v4w7psGUG-Y | Techpool | Weihnachten wird Smart! - Govee Weihnachtsbeleuchtung mit Matter im Test | SURVIVES | D's 254,8 is words ÷ duration (9N27K5dpE18). Same channel, top 5 all Techpool either way. Stage meanWpm ("rund 250 Wörter pro Minute"), since it measures pace while talking. v11 |
| Slowest talker, video | 32,9 words/min | LGJYBIEP1k0 | Tipps, Tests & News | Star Citizen - in Lorville "no fly" Zone fliegen #3 - PU 3.4.3.1049749 | SURVIVES | Star Citizen gameplay with little talking; bottom 3 all gameplay. A curiosity, not "the slowest speaker". v11 |
| Fastest talker, channel (avgWordsPerMinute) | 206,2 words/min | UCGhqHo8Qfv1WSqFvK2eLugA | Techpool | | 416 transcribed videos; 47 channels | SURVIVES | D: 212,8 median long-form, same channel. On median meanWpm Jan Pörtner ties Techpool (204,7), so say "Techpool, gut 200 Wörter pro Minute", no decimal. v11, v12 |
| Slowest talker, channel | Meine smarte Welt, 98,4 wpm (D) (N: 107,7 words/min) | UC5skEvfXKjNRnxtd5M5Yv9Q | Aber Einfach | | 202 transcribed videos | WEAKENED | avgWordsPerMinute mixes in Shorts. On long-form, Meine smarte Welt is slowest on both pace definitions, Aber Einfach second (104–108). Stage D's value. v12 |
| Longest current title | 115 characters | tbmr-BivL3g | pixeledi Tech Hub | TechTalk#8 Linux Mint, Distro Hopping, digitale Souveränität und Open Source mit @Nicht der Weisheit letzter Schluß | SURVIVES | v02 |
| Shortest current title | 3 characters | sm_UA6qSk30 | appgefahren | SEQ | SURVIVES | v02 |
| Most distinct titles shown for one video | 11 | nzUDV-gLJQo | simon42 | Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅 | SURVIVES | 24 422 rows. v02 |
| Most thumbnails for one video | 8 (8 distinct phash) | _HkbCXATNGY | simon42 | Die KI hat mein Garten-Dashboard gebaut - und es kann mehr als deins | SURVIVES | v02 |
| Most title+thumbnail bundles for one video | 12 (7 titles, 5 thumbnails) | uiyfxtosuCk | simon42 | Ich habe 3 Monate mit Claude in Home Assistant gelebt — Das sind meine Erfahrungen | SURVIVES | v02 |
| Oldest channel (first upload) | 2008-01-02 20:32 UTC | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | PointUI Home 1.01b (gpm9kniUshI) | SURVIVES | First upload, not channel creation (created_at is NULL). v03 |
| Youngest channel (first upload) | 2026-07-24 13:00 UTC | UCXHn09U_ix_Lk4URSoAiDig | FERNBEDIENT | Für 9 € schlägt IKEA alle: Smarte Steckdosen im Messtest (eYwGMY90Bow) | SURVIVES | It is FERNBEDIENT, our own channel; say so on stage or skip it. v03 |
| Oldest video in the corpus | 2008-01-02 20:32:05 UTC | gpm9kniUshI | Tipps, Tests & News | PointUI Home 1.01b | SURVIVES | v03 |
| Longest upload streak (consecutive weeks with an upload) | 215 weeks, 2022-06-27 to week of 2026-08-03 | UC6tOdC66bmw1PTYZ9Mxup0g | Steuer dein Leben | | corpus, Shorts included, Monday-start UTC weeks | SURVIVES | Long-form only gives the same 215. The break (weeks of 08-10, 08-17) overlaps the blackout, but the video list is crawled, not polled: other channels' 08-07..08-15 uploads were found afterwards. v04 |
| Longest upload streak still running | 196 weeks, 2023-01-16 to week of 2026-10-12 | UCaI0fhScgG93rrjX0J5hr9w | SmarthomeAssistent | | same | SURVIVES | Only with Shorts; long-form only it ended 2026-03-30 (168). Keep "Shorts included" in the sentence. v04 |
| Longest silence between two uploads | 4 698 days (12,9 years), 2008-02-21 to 2021-01-01 | UCe06G4hqXjUlYhB-rDmns4g | Tristans Smartes Heim | from vvME8t9jKos (EEE Pc Touchscreen Kalibrierung & Tests) to fs_qyQEm5Xo (01 Schritt-für-Schritt Installation von Home Assistant im Jahr 2022) | SURVIVES | vvME8t9jKos to fs_qyQEm5Xo. Only public videos count. v04 |
| Longest current silence (last upload to export) | last video is dTTxPPjv9Sw ("3 unterschätzte HomeKit-Produkte für unter 100 EUR", 2023-07-30) (N: 1 176,6 days, last upload 2023-07-30) | UCrtm7z0VFSjLSMMgjHTOcGA | SmarterAtHome | last video ztCAdqanyTg | WEAKENED | N's query takes max(id), the alphabetically last id, not the latest video. The days are right. v04 |
| Longest single sponsor read (SponsorBlock) | 220,3 s, starts at 605 s of 2 379 s | ANR74_6UY2Y | simon42 | Dieses Dashboard ist bestimmt nicht perfekt, aber es ist verdammt nah dran 🤫 | SURVIVES | 285 sponsor segments on 257 videos. v05 |
| Biggest gain over one hour | +46 915 views in 60 min (N: +49 591 views (43 955 → 93 546, 2026-09-06 20:57–22:08 UTC)) | IyzcgOAgRbY | Spiel und Zeug | IFA 2026 - Die ultimative Zusammenfassung | WEAKENED | N's window is 71 min long. A's 46 190/h (55–75 min, scaled to 60) and my exact hour agree. Stage "rund 47.000 Aufrufe in einer Stunde". Pre-24-Aug best: O1q2prpYuDA (verdrahtet) +46 661 in 62 min on 2026-06-12 (A: 44 952/h), one sparse interval. v17, v18 |
| Biggest 24 h gain | +207 946 views in 24 h (N: +213 092 views (20 980 → 234 072, 2026-10-13 20:59 → 10-14 21:45 UTC)) | KW1zuOAfiaQ | Spiel und Zeug | Apples neue Smarthome-Geräte | WEAKENED | N's window is 24,8 h. Scaled 23–25 h windows give 208 526. Say "rund 208.000". After 24 Aug; pre-split best is O1q2prpYuDA +146 847. v17, v18 |
| Most viewed video overall | 3 666 831 views (Short) | kem6EjHg8Og | achNina | Viraler Magic Kartenscanner kommentiert Karten 💀🐟 | SURVIVES | Warm tier, polled on export day. v15 |
| Most viewed long-form video | 908 609 as of 21 June (N: 908 609 views) | EC2WJcTMYiY | c't 3003 | Die Wahrheit über Temu \| Unsere Test-Bestellung | WEAKENED | Cold tier, last poll 2026-06-21. Runner-up ezQ8E6u-4s8 (Spiel und Zeug, published Nov 2025) stood at 892 896 that day and was still young, so the leader may have changed. Say "Stand Juni". v15 |
| Most viewed video published in the window | 852 083 views (Short) | g5WdodZbky4 | appgefahren | Warum habe ich das erst jetzt entdeckt? | SURVIVES | Published 2026-08-06, warm tier, current. v15 |
| Most viewed long-form video published in the window | 724 629 views | kiu5DGCIEBw | Alex Kly | Schaffe ich EXTREM Stromkosten mit dynamischen Stromtarif zu sparen? | SURVIVES | Cool tier, last poll 2026-09-24: lower bound. Published before 24 Aug. v15 |
| Most liked video | 45 990 likes (Short) | BwTSTivF8sQ | Spiel und Zeug | Das 10.000 EUR Waschbecken 🌊 #shorts | SURVIVES | Long-form leader: LKBHjAg-hus 26 010 (cold, June). v15 |
| Highest likes per view (>= 10 000 views) | 20,13 % (2 028 / 10 073, Short) | 0TdeEhG05q0 | WeLoveTech | Airseekers Tron \| Der Mulchroboter von einem anderen Stern \| Teaser | SURVIVES | 582 polls, views 10 041–10 073, so not a glitch. Agree with dropping y1dYJzBBvyA (frozen likes). WeLoveTech holds 4 of the top 6, a channel trait. v15 |
| Highest likes per view, long-form | 17,90 % (2 135 / 11 930) | a2TFdIoT7qE | Spiel und Zeug | 20.000 Abonnenten 🎉 VERLOSUNG | SURVIVES | A giveaway video, polled 2026-06-20. v15 |
| Most credited songs on one video | 5 | QvfBKasKCwM | Spiel und Zeug | Watchparty: Apples „Weiter voraus" Event mit iPhones 14 & Co. | SURVIVES | L agrees. v07 |
| Most credited artist | Anno Domini Beats, 38 tracks on 38 videos | | T-Flow Smart Home (all 38) | | music_tracks | sql/23_music.sql | SURVIVES | L's "Charm, 38 videos" is the same record. v07 |
| Most comments collected on one video | 1 363, c't 3003 "Windows ist ein kompletter Verkehrsunfall" (N: 1 312) | rg2kWAtSZ7Y | CTech&Media | Pokemon Go GPS Hack ANDROID (NO ROOT)(Einfachste Methode) \| German \| CTechTV \| 4K | WEAKENED | comment_counts.total_fetched is the size of the last fetch only (859 for k0dGYzO9Ib0). The export-day analysis_comments_channel counts every stored comment: k0dGYzO9Ib0 1 363, JnNBnRzxrYY 1 359, rg2kWAtSZ7Y 1 321. J's definition is right; the lead is 4, so say "rund 1.360". v08, v20 |
| Most collected comments per 1 000 views | 160,9 per 1 000 (giVT1Cn5968, haus:automation, 2018 giveaway, 242 on 1 504) (N: 33,0 (49 on 1 483 views)) | 06kK3Cs0dnI | Alles Automatisch | Ein Kommentar, ein Zertifikat und eine Bitte an euch | WEAKENED | The tier filter only matters when views still move. giVT1Cn5968 is eight years old, its June views are as good as current. If the line is "since 24 August, current views", J's and N's 33,0 stands. v08 |
| Most subscribers | 437 000 | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | latest channel_stats | SURVIVES | v10 |
| Biggest channel changed hands | Tipps, Tests & News ahead of Spiel und Zeug for good from 2026-10-01 (417 000 vs 415 000) | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | daily max, 2026-06-19 to 10-18 | SURVIVES | Daily max; Spiel und Zeug never back in front. v10 |
| Fewest subscribers | 18 | UCkiS_mf8Y6YkkVThPIn8uDQ | SmartHütte | | latest channel_stats | SURVIVES | Flat 18 over the last 9 days. v10 |
| Biggest subscriber gain, absolute | +141 000 (296 000 → 437 000, +47,6 %) | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | 2026-06-20 to 2026-10-18 | SURVIVES | A's +143 000 starts from an earlier reading (294 000). All display-rounded; stage "rund 140.000". v10 |
| Biggest subscriber gain, relative | drop it (N: +3 333 % (3 → 103)) | UCXHn09U_ix_Lk4URSoAiDig | FERNBEDIENT | | 2026-06-28 to 2026-10-18 | WEAKENED | FERNBEDIENT is our own channel and started from 3. Use the ≥ 500 row. v10 |
| Biggest subscriber gain, relative, >= 500 subscribers at start | +212,7 % (921 → 2 880) | UC66phreQvczj6k74rwLCqLQ | Carsten's world | | 2026-06-20 to 2026-10-18 | SURVIVES | Carsten's world grew by 50 on 06-20 alone. Stage "hat sich verdreifacht". v10 |
| Most videos per channel | 2 777 (2 256 Shorts) | UCJyUUL1IvGZCMTKK_nAIINA | pixeledi Tech Hub | | videos table | SURVIVES | v06 |
| Fewest videos per channel | 9 | UCUCb8xPz36YBQrwlixHrZfw | Niels Maseberg | | videos table | SURVIVES | v06 |
| Most uploads by one channel on one day | 63 Shorts on 2026-09-07 | UCmFmdM1ZMo0xJW-A4vMrcfw | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | | corpus, UTC day; seen live between 04:37 and 17:10 | SURVIVES | First seen spread over 04:37–17:10, so live uploads, not an archive dump. v06 |
| Longest description | 5 000 characters (YouTube's cap), 7 videos tie | K334Q0EBLt4 | WeLoveTech | DJI Osmo Mobile 8P Test \| Osmo FrameTap & KI Tracking für perfekte Smartphone Videos im Check | SURVIVES | YouTube's cap; trivia. v07 |
| Most distinct descriptions on one video | 7 | wUQBquBVnCY | Alex Kly | Schluss mit Cloud: Die Wahrheit der IFA 2026 | SURVIVES | v07 |
| Most links in one description | 79 URLs | elPoCEJrubI | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 \| Jans Netzwerk News #3 | SURVIVES | v07 |
| Most transcript words in one video | 51 996 tokens | mP6Gorp-uaU | Alles Automatisch | Home Assistant ABC - Das komplette Einsteiger Tutorial für Home Assistant | SURVIVES | 4,6 h livestream. v11 |
| Most filler words per 1 000 words | 145,4 (949 of 6 529) | kBmjrF60ZPg | verdrahtet | WsDDSh - Kuber .... WAS ?!?  \| verdrahtet.info [4K] | SURVIVES | Auto captions. v11 |
| Longest word spoken (hyphen chain, manual captions) | 68 characters: projektmanagement-privatorganisations-tools-wissensmanagement-dinger | MKvDdsa6oyY | c't 3003 | Endlich Leben im Griff 🤓 \| Anytype | SURVIVES | Manual captions. D agrees. v19 |
| Longest word spoken without hyphen | 43 characters: zivilisationsuntergangswahrscheinlichkeiten | aOVxZRGzab8 | c't 3003 | Weltuntergang feat. Detlef D. Slop | SURVIVES | Rescanned all 3,69 Mio. segments with Unicode \pL so umlauts stay inside words: runner-up 40 chars. D agrees. v19 |
| Longest pause (pauseStats.maxGapS) | 906,1 s (15 min) at second 2 279 | lorZ5mZzTCk | SmartHome yourself | KiCad Feedback,  User-Fragen, Ausblick, Home Assistant (was ist möglich?) | SURVIVES | A livestream. D agrees; D's non-livestream 268 s is the better line if "pause" means a normal video. v11 |
| Most replayed peak furthest into a video (share) | last marker (99 %), 57,4 of 58,0 min; 17 of 2 037 videos peak at the last marker, this is the longest of them | 5r5hggPLRr0 | SmarthomeAssistent | iRobot, Vorwerk & Dyson - Warum es NICHT DIE BESTEN SAUGROBOTER sind! | SURVIVES | Tie of 17 broken by length, and last-marker peaks are usually the end screen. Weak stage fact. v13 |
| Most replayed peak furthest into a video (minutes) | minute 156,5 of 184,1 | vNkwpJFkBa4 | c't 3003 | Wir beantworten eure Fragen zu Homeservern (und bauen welche) | SURVIVES | v13 |
| Highest median heatmap score | 0,788 (a 49-second video) | SaL87kEqZ4Y | Tipps, Tests & News | HTC One vs. Samsung S3 - Audio recording comparison | SURVIVES | A 49-second video. v13 |
| Highest median heatmap score, video >= 10 min | 0,574 | GMOyTYCfovU | haus:automation | KNX - MDT-Glastaster II (#6) | SURVIVES | v13 |
| Biggest thumbnail file | 535 060 bytes (1280x720) | TzSa1LfclGw | WeLoveTech | NAVEE XT5 Max Test – Offroad E-Scooter mit 12-Zoll Reifen, Federung & 2.200 Peak Leistung | SURVIVES | v13 |
| Most text words on a thumbnail | 286 | 6SrTzvShKoU | pixeledi Tech Hub | Visidata das Tool für schnelle Analysen und Datenbearbeitung im Terminal | SURVIVES | OCR on a terminal screenshot; top 6 all pixeledi. v13 |
| Most community posts captured | not a record (N: 25, tie) | UC6tOdC66bmw1PTYZ9Mxup0g / UC9rJWdu8-jyyxo73DPevpKg | Steuer dein Leben / Smart-Live | | channel_posts, 537 posts, 38 channels; capture-capped | WEAKENED | 25 is where capture stops (next: 24, 23). It measures the scraper. v07 |
| Most-voted poll | 14 344 votes | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (post) | Spiel und Zeug | post: "Bist du interessiert an der Switch 2?" | SURVIVES | Parsed poll.totalVotesText; the largest "Antworten" poll has 2 004. L agrees. v09 |
| Most observed video (video_stats rows) | 3 390 rows | VDdIIwX_ayg | smartrev | FP400 Presence in Home Assistant / Apple ohne Aqara Hub? Sowie FAQ von euch etc. | SURVIVES | Hot tier, current. v08 |
| Most polled channel-day (channel_stats rows) | 393 rows on 2026-06-01 | UCoOZ8x60iJYz8aqpKZJ5Mkw | CTech&Media | | 1,15 Mio. rows; inside the ramp-up | SURVIVES | Ramp-up collector trivia. v08 |
| Shortest time until noticed | 12,9 s (N: 12,6 s) | z-1XkmIvQmY | Alex Kly | 30 Pflanzen gießen ohne Wasserhahn: So läuft die perfekte Bewässerung | WEAKENED | N rounded lag_min to 0,21 before converting to seconds. v14 |
| Longest-lived non-canonical title | 14,9 days, 66 sightings | MG0QDxCwWZo | Marc testet... | Eine App für alles !!! CONOW und Tuya: Alle Geräte im Smart Home vernetzt! | SURVIVES | The two titles differ only in "Smarthome" vs "Smart Home" and spacing around ":" and "!!!". Shown 66 times against 13 602 for the canonical one. v02 |

## Not records after the recount

| what | N value | id | verdict | why |
|---|---|---|---|---|
| Longest Short | 60 s, 8 videos tie (e.g. fWSasylXYbE) | fWSasylXYbE | BROKEN | Only 371 of 8 198 Shorts have duration_s, and 60 s is the cap the flag itself uses; tab-listed Shorts can run to 3 min and we can't see their length. v01 |
| Most ad segments on one video | 10 (2 SponsorBlock sponsor + 8 transcript points) | j5ZpnZKAZJs | BROKEN | Rows are not ads: the transcript points at 190,7 s and 244,4 s are the start and end of the SponsorBlock read 189–246 s, and transcript points top out at 8 per video (5 videos tie at 8, looks like a cap). Clean alternative: most SponsorBlock sponsor segments = 3 (YBZ8nEqh4RU, Spiel und Zeug). v05 |
| Biggest view rate between two consecutive polls | 77 761 views/h (+9 362 in 7,2 min, 79 016 → 88 378, 2026-09-06 21:42–21:49 UTC) | IyzcgOAgRbY | BROKEN (for stage) | Reproduces, but it is a 7-minute interval right after a 44-minute polling gap, and likes did not jump with it (+33 in those minutes): most likely YouTube's counter catching up. Use the one-hour row. v16, v17 |
| Most faces on a thumbnail | 14 | PGz-Us3QSzM | BROKEN | The biggest "face" is 0,1 % of the image on a keyboard thumbnail: detector hits on keycaps. A plausible real record is Sd3-08GvUZ8 (smartrev, "9 YT Kollegen gefragt", 9 faces, largest 1,4 %), but someone has to look at the image first. v22 |
| Longest time until we noticed a new video | 59,0 days (published 2026-08-14 during the blackout, seen 2026-10-12) | CWdQZ1HNbcQ | BROKEN | 447 polls, every one at 0 views and 0 likes. It was never publicly watchable while we saw it, so published_at is not when it went out. Same for all top 6 (pixeledi, 0 views forever). v14 |
| Longest time until noticed, published outside the blackout | 46,4 days (published 2026-08-24, seen 2026-10-09) | 9q32mSBmYYM | BROKEN | Same: 0 views in every poll. Among videos with real views published after onboarding (from 06-28), the longest lags are the blackout itself (IRMdN2ZtqLE, 8,6 days). v14 |

## From the audit, refreshed

### R1. Titles of long videos almost doubled in length, then stopped
- fact: The average long-form title grew from 37 characters (2010) to 69 (2026), +26 characters within the same channel; it has been flat at 66 to 70 since 2021.
- de: Ein Videotitel war 2010 im Schnitt 37 Zeichen lang, heute sind es 69, aber seit 2021 wachsen die Titel nicht mehr.
- number: 37,3 to 69,2 chars; within-channel +26,5 | n: 14.932 long-form videos | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/07_title_length_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: 2010 has only 3 channels and 140 videos; these are today's titles of videos that still exist, so old titles may have been edited later.
- verdict: SURVIVES
- id: B023 | theme: B-titles | verifier: v3

### R2. The collector asks half as often per video as it did in July
- fact: In July the collector polled each video it touched 7,0 times a day on average; in October it is 3,7, and the warm tier, hourly on paper, gets a poll about every 7,2 hours.
- de: Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober nicht einmal mehr viermal.
- number: 7,0 (July) to 3,7 (October) polls per video per day; 46 999 to 30 038 polls per day; warm tier median 3,35 polls per day = every 7,2 h | n: 122 clean days; 8 211 warm videos | window: 2026-06-09 to 2026-10-17, without 2026-08-07 to 2026-08-15
- source: video_stats, videos | sql: sql/05_polls_per_video_per_day.sql, sql/05_polls_per_video_per_day_figure.py | figure: figures/mit-hinweisen/polls-per-day.png, figures/ohne-hinweise/polls-per-day.png (data figures/polls-per-day.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: The warm-tier backlog is known from the audit (finding 6, warm tier 90 % mistiered); this is the refreshed number plus the trend. `poll_tier` is the current tier, not the tier at the time of each poll.
- verdict: SURVIVES
- id: M060 | theme: M-scale | verifier: v4

### R3. Long videos got five times longer since 2010, and a quarter longer within channels
- fact: The median long video went from 3,1 minutes (2010) to 15,0 minutes (2026), and the share of 10-minute-plus videos from 9,7 % (2015) to 77,7 % (2026); within the same channels the median grew by 26 % from 2019–2021 to 2025–2026 (15 of 16 channels longer, all 16 with a higher 10-minute share).
- de: Ein typisches langes Video in der Nische dauerte 2010 drei Minuten und heute fünfzehn, und drei von vier sind inzwischen länger als zehn Minuten.
- number: 3,1 → 15,0 min, 9,7 % → 77,7 % ≥ 10:00, within channel ×1,26 | n: 13.109 long videos since 2010, 16 channels for the within check | window: 2010-01-01 to 2026-10-18
- source: videos | sql: sql/04_median_duration_by_year.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 1 = 7
- caveat: Most of the long-run rise is composition (3 channels in 2010, 31–38 since 2023); only the +26 % within-channel number survives a channel fixed effect.
- verdict: SURVIVES
- id: H099 | theme: H-durations | verifier: v3

### R4. Home Assistant is on 44 of 47 brand maps (from the audit, refreshed)
- fact: Home Assistant is a node on 44 of the 47 per-channel brand maps (missing only at TechLicious, FERNBEDIENT and SmarterAtHome) and is the most connected brand on 29 of the 46 maps that have edges; next is Alexa with 6.
- de: Home Assistant taucht auf 44 von 47 Marken-Karten auf und ist bei 29 Kanälen die Marke, um die sich alles dreht.
- number: 44 / 47; 29 / 46 | n: 47 brand maps | window: all transcripts
- source: analysis_network (scope brands:<channel>) | sql: analysis/funfacts-2026-10-18/K-network/sql/09_brand_maps.sql, analysis/funfacts-2026-10-18/K-network/sql/10_brand_most_central.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Known direction (Home Assistant dominance is an audit finding); the brand lexicon is curated, so brands outside it cannot compete.
- verdict: SURVIVES
- id: K160 | theme: K-network | verifier: v4

## Also verified, below the top 50

One line each, same evidence standard (verdict SURVIVES or WEAKENED, score 6 or more). Full blocks in the explorer's CANDIDATES.md and the verifier's VERDICTS.md.

| rank | id | score | verdict | fact | de |
|---|---|---|---|---|---|
| 51 | A066 | 7 | SURVIVES | Since 19 June simon42 gained 61,000 subscribers with 46 uploads (1,326 per upload); pixeledi Tech Hub uploaded 654 videos and gained 2,700 (4 per upload). | simon42 hat seit Juni mit 46 Uploads 61.000 Abonnenten dazugewonnen, pixeledi Tech Hub mit 654 Uploads nur 2.700. |
| 52 | A068 | 7 | SURVIVES | Nine long-form videos had a late 7-day surge (at least 10,000 views, at least two weeks after upload) with under 0.5 likes per 1,000 new views: together 846,604 views and 53 likes. Six of the nine are about home batteries or power tariffs (Anker SOLIX twice, Zendure SolarFlow 2400 Pro twice in the same week on Marc testet... and Smart-Live, Sigenergy, a dynamic tariff). | Neun Videos haben Wochen nach dem Upload plötzlich zusammen 846.604 Aufrufe bekommen, aber nur 53 Likes, und sechs davon handeln von Stromspeichern oder Stromtarifen. |
| 53 | B072 | 7 | SURVIVES | "im Test" is in 1.112 titles across 35 channels, but the pattern "Ich habe ... getestet" appears in just 6 of 23.210 titles, and "Ich" at all in 2,7 %. | Der typische YouTube-Titel "Ich habe X getestet" kommt in über 23.000 Videos nur sechsmal vor, hier heißt es fast immer nüchtern "im Test". |
| 54 | C026 | 7 | WEAKENED | 141 pairs of long-form videos from different channels have near-identical thumbnails (phash Hamming distance ≤ 2, plain or letterbox hashes removed), and 137 of them are joint formats: Smart Home Squad (Smartzeug, Steuer dein Leben, Tristans Smartes Heim), TechTumult (verdrahtet, simon42), the 2018 Smart Home Podcast (haus:automation, verdrahtet) and the Home Assistant Community Showcase, which went up on the same day on 6 channels (2023-07-30) and on 8 channels with 3 thumbnails (2024-09-09). | Wenn zwei Kanäle fast dasselbe Thumbnail haben, steckt in mehr als neun von zehn Fällen ein gemeinsamer Podcast oder der Community-Showcase dahinter. |
| 55 | D079 | 7 | SURVIVES | Of all 2 322 "[Gelächter]" tags YouTube's captions put into the corpus, 1 100 (47 %) come from SmartHütte's 33 videos, 14 per hour of talk. | Fast die Hälfte aller Lacher, die YouTube in unseren 13.300 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte. |
| 56 | D080 | 7 | SURVIVES | Smart Home Nerd says "jedoch" 75 times as often as the rest of the corpus (2,27 vs 0,03 per 1 000 words) and "zudem" 43 times as often, and not a single "äh" or "ähm" in 45 286 words. | Smart Home Nerd sagt „jedoch“ 75 Mal so oft wie alle anderen und kein einziges „äh“, das klingt eher nach Schriftdeutsch als nach Plaudern. |
| 57 | F038 | 7 | WEAKENED | c't 3003 says "Werbung Ende" in 113 of its 162 long-form heatmap videos with transcript; in 62 of them (55 %) the replay peak is the marker with those words or the one right after (36 exactly on it). Corpus-wide, the "end of ad" phrases are 41 times more common in peak markers than in other markers. | Bei c't 3003 liegt in rund der Hälfte der Videos mit Werbung die meistgesehene Stelle genau da, wo „Werbung Ende“ gesagt wird. |
| 58 | F085 | 7 | SURVIVES | In 62 % of WeLoveTech's 131 long-form heatmap videos the second marker (from about 8 s) scores higher than the first; across all long-form videos that happens in 6,7 %, and in no other channel with 10+ videos above 19 %. The WeLoveTech peak is never the first marker (0 of 131, corpus 13 %). 96 % of its videos open with "Hallo und herzlich willkommen", and the product name follows at about 8 to 15 s. | Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, ungefähr da, wo der Produktname fällt. |
| 59 | H098 | 7 | SURVIVES | SmartHütte has published only livestreams (38 since 2026-02-24, median 141,5 minutes) and with them 91,4 hours of video in 2026, more than any other channel (next: c't 3003 with 57,9 hours from 155 videos). | SmartHütte hat dieses Jahr nur 38 Livestreams veröffentlicht und kommt damit auf mehr Stunden Video als jeder andere Kanal in der Nische. |
| 60 | I045 | 7 | WEAKENED | Tipps, Tests & News (437,000 subscribers, the largest in the corpus) uploaded 1,254 videos over 15.9 years, 247 of them Star Citizen, before its first smart-home device test (Q6Dv4fKPQc8, an INKBIRD radiator thermostat, 2023-11-13); TStGaXJl7x0 (2024-10-09) is only the first title with #smarthome, after a smart plug (ZBGqubNcB6k, 2024-08-03) and a smart lock (4H9Pvsw0lBs, 2024-08-09). | Der größte Kanal im Datensatz, Tipps, Tests & News, hat fast 16 Jahre lang alles Mögliche hochgeladen, darunter 247 Videos zu Star Citizen, bevor Ende 2023 das erste Smart-Home-Gerät getestet wurde. |
| 61 | J050 | 7 | WEAKENED | 👍 is the top emoji on 20 of 47 channels and 😂 on 11. On simon42 the top emoji is 💙 (11,481, then 👋 8,311), which is 97 % of every 💙 in the per-channel top lists. Smartzeug (68 emojis per 100 comments, top 🙂) and simon42 (68) use about 11 times as many emojis as Daniel Klozbücher / IT-ION GmbH (5.9). | Der Daumen hoch ist auf 20 von 47 Kanälen das häufigste Emoji, unter simon42 ist es ein blaues Herz, und dort stammen vier von zehn Kommentaren vom Kanal selbst. |
| 62 | J111 | 7 | SURVIVES | Across 18 long-form uploads from 24 August to 3 October 2026, Tipps, Tests & News collected 25 comments on 238,672 views (0.1 per 1,000). Marc testet... gets 4.6 per 1,000 and Techpool 3.5 in the same window. | Unter den 18 neuen Testvideos von Tipps, Tests & News seit Ende August mit zusammen fast 240.000 Aufrufen haben wir gerade einmal 25 Kommentare gefunden. |
| 63 | K112 | 7 | SURVIVES | The largest of the 45 communities on the keyword map is "PV · DELTA · PowerStream" (balcony solar, EcoFlow, Wechselrichter) with 99 words, ahead of "Home Assistant · Assistant · Home" with 93, although "Home Assistant" itself appears in 25,010 documents and "PV" in 4,438. | Auf unserer Wörter-Karte ist das größte Themengebiet nicht Home Assistant, sondern Balkonkraftwerk und Speicher, mit 99 Wörtern gegen 93. |
| 64 | K113 | 7 | SURVIVES | On the keyword map the word with the most neighbours is "Unterseite" (183 neighbours, spread over 27 communities), followed by "wähle" (166) and "Lieferumfang" (149); unboxing and click-instruction words tie the topics together, not brand names. | Das am besten vernetzte Wort auf unserer Wörter-Karte ist „Unterseite“, mit 183 Nachbarn, noch vor jedem Markennamen. |
| 65 | L116 | 7 | SURVIVES | Tipps, Tests & News, the largest channel (437 000 subscribers), has three community posts and the newest is "vor 5 Jahren"; c't 3003 (261 000) and appgefahren (2 032 videos) have no post at all. | Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und bei c't 3003 steht dort gar nichts. |
| 66 | L118 | 7 | SURVIVES | The third most-voted poll in the corpus is not about tech: Spiel und Zeug asked "Hallo, wie ist denn deine Schuhgröße? (Ich versuche mich an Smalltalk)" and got 5 339 votes, behind only its own two Switch 2 polls (14 344 and 6 916). | Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und 5.339 Leute haben bei Spiel und Zeug brav abgestimmt. |
| 67 | M059 | 7 | WEAKENED | Of 949 long-form videos published since 29 May, 255 (26,9 %) changed their description at least once after we first saw it, against 1,2 % of Shorts; the median first change comes 7,1 hours after publishing, and 34,5 % of first edits add a link. | Gut jedes fünfte neue lange Video bekommt nach der Veröffentlichung noch eine neue Beschreibung, und oft kommt dabei ein Link dazu. |
| 68 | M122 | 7 | SURVIVES | For 1 123 videos (4,8 % of the corpus) the collector's number of polls is higher than the highest view count YouTube ever reported; Smart Dome's "XP-Pen Pilot Pro Review" was polled 1 222 times and has 98 views. | Bei 1.123 Videos haben wir öfter nachgeschaut, als Menschen sie angesehen haben, zum Beispiel 1.222 Abfragen gegen 98 Aufrufe bei einem Test von Smart Dome. |
| 69 | A019 | 7 | WEAKENED | In all 9 channels with at least 8 Shorts and 8 long videos to compare, Shorts reach half of their 30-day views sooner; the median channel's long videos take 2.6 times as long (appgefahren: Shorts 8 h, long videos 69 h; c't 3003 nearly equal, 26 h vs 28 h). | Bei fast jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist. |
| 70 | A065 | 7 | SURVIVES | A long-form Spiel und Zeug video needs a median 19 minutes for its first 1,000 views; pixeledi Tech Hub needs about 25 hours. The fastest single video is Spiel und Zeug's "Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da!" at 12.7 minutes. | Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei pixeledi Tech Hub dauert das gut einen Tag. |
| 71 | B069 | 7 | SURVIVES | 0,7 % of long-form titles in 2010 had an exclamation mark, 32,4 % in 2025 (27,3 % in 2026); within the same channels the rise is +26,6 points; question marks went from 1,4 % to 26,0 %. | 2010 hatte kaum ein Titel ein Ausrufezeichen, 2025 jeder dritte, und das liegt nicht an neuen Kanälen, sondern die alten schreiben selbst so. |
| 72 | C030 | 7 | WEAKENED | Smartzeug's long-form thumbnails carried 20,7 words on average in 2022 and 4,1 in 2026 at an unchanged width of 360 px; across the corpus the mean fell from 8,1 (2018) to 4,7 (2026), but within channels the trend is mixed (15 of 36 channels down, 7 up). | Smartzeug hatte 2022 im Schnitt 21 Wörter auf dem Thumbnail, 2026 sind es noch 4. |
| 73 | C073 | 7 | SURVIVES | All 22 SmartHütte videos with a thumbnail have the same current phash (3c3c3c24243c3c3c), and the only other hash in its history is a 480 px copy of that cover (3 rows); saturation 0.08, no faces. | SmartHütte hat für alle 22 Folgen, die wir kennen, genau dasselbe Thumbnail, eine graue Podcast-Kachel. |
| 74 | C074 | 7 | SURVIVES | Tipps, Tests & News used the identical thumbnail (phash 00fb1b1f1868e000) for 79 Star Citizen livestreams with 79 different titles, from 14 December 2019 to 10 July 2021: the most reused real image in the corpus. | Tipps, Tests & News hat anderthalb Jahre lang 79 Star-Citizen-Streams mit ein und demselben Thumbnail hochgeladen. |
| 75 | C075 | 7 | SURVIVES | SmarterAtHome puts 19 words on an average long-form thumbnail and never leaves one blank (0 of 77), while SmarthomeAssistent averages 1.1 words and leaves 65 % of its 548 long-form thumbnails without any text. | SmarterAtHome schreibt im Schnitt 19 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text. |
| 76 | D077 | 7 | SURVIVES | verdrahtet says "halt" once every 95 words (10,5 per 1 000, five times the rest of the corpus), smartrev says "natürlich" once every 82 words (12,2 per 1 000, the rest 3,7). | Bei verdrahtet ist jedes 95. Wort ein „halt“, und bei smartrev ist jedes 82. Wort ein „natürlich“. |
| 77 | D081 | 7 | SURVIVES | The 13 321 transcripts hold 23,0 million spoken words, about 39 copies of Tolstoy's "War and Peace" (587 287 words in the Maude translation), or 2 356 hours, 98 days of non-stop talking. | In unseren Transkripten stecken 23 Mio. gesprochene Wörter, das ist 39 Mal „Krieg und Frieden“ oder 98 Tage Video am Stück. |
| 78 | E084 | 7 | SURVIVES | Jan Pörtner - Smart Home / Heimnetzwerk / Technik has the most links per description (median 56 for long videos, against 6 across all descriptions); his "Jans Netzwerk News #3" holds the record with 79 links in 4 988 characters. | Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79. |
| 79 | G088 | 7 | SURVIVES | Steuer dein Leben publishes 43.3 % of its videos on a Sunday; c't 3003 publishes 1.8 % (9 of 487), the lowest of the 37 channels with at least 100 videos, followed by Stecker Checker at 2.1 %. | Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, c't 3003 lädt dagegen sonntags so gut wie nie hoch, nur 9 von 487 Videos. |
| 80 | G090 | 7 | SURVIVES | Steuer dein Leben published something in 215 consecutive weeks (27 June 2022 to the week of 3 August 2026), the longest run in the corpus; it broke with a two-week summer gap, after which the channel posted "Nach 6 Jahren ist Schluss" (Y6Y_IEESrWg) and switched to daily motivation Shorts. The longest run still alive is SmarthomeAssistent's: 196 weeks in a row since January 2023. | SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück. |
| 81 | G091 | 7 | SURVIVES | On 7 September 2026, Jan Pörtner published 63 Shorts between 06:30 and 19:05, nearly all titled "… / IFA 2026". It is the most uploads by one channel in one day and makes that day the busiest in the corpus (98 uploads). | Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen. |
| 82 | G093 | 7 | SURVIVES | 48 of the 61 uploads in the corpus that went live between 03:00 and 03:59 local time are from Tipps, Tests & News, as are 230 of the 464 uploads between midnight and 5 am; 18 of the 48 are from 2026. | Wenn um drei Uhr nachts ein neues Video erscheint, ist es fast immer von Tipps, Tests & News: 48 von 61. |
| 83 | G094 | 7 | SURVIVES | SmartHome yourself published on 24 December in six different years (2017 to 2021 and 2025), more than any other channel; Steuer dein Leben and appgefahren follow with five years each. The whole corpus holds 57 Christmas Eve uploads in 18 years. | SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, meistens zur Mittagszeit. |
| 84 | I102 | 7 | SURVIVES | The first title naming ChatGPT is c't 3003's "Warum ChatGPT die Welt verändern wird" (YkhdP9ZYi3s, 2022-12-09, nine days after the 2022-11-30 launch); the second is simon42 on 2022-12-26: "ChatGPT für Home Assistant nutzen - Ist mein Kanal bald überflüssig?" (LWVAiUGfeCs). | Neun Tage nach dem Start von ChatGPT hatte c't 3003 das erste Video dazu, und zweieinhalb Wochen später fragte simon42, ob sein Kanal jetzt überflüssig wird. |
| 85 | I104 | 7 | SURVIVES | SmartHütte has 38 videos and 18 subscribers, 0.5 subscribers per video, while its 38 videos add up to 91.4 hours; the other end is simon42 with 269,000 subscribers for 401 videos (671 per video). | SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten. |
| 86 | I105 | 7 | SURVIVES | The median publish date of all 23,210 videos is 2024-09-07; the 5,772 uploads from 2026 (to 18 October) outnumber all 5,187 uploads from 2008 to 2020 together, and 2026's 680 hours of known-duration video exceed 2008 to 2019 combined (597 hours). | Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen. |
| 87 | I107 | 7 | SURVIVES | Tipps, Tests & News uploaded 19 videos in May 2026 and 223 in June 2026, 200 of them Shorts, and has stayed above 120 a month through September; it had uploaded in every one of the 19 years from 2008 to 2026, the only channel to do so. | Tipps, Tests & News hat im Mai 2026 noch 19 Videos hochgeladen und im Juni 223, fast alles Shorts. |
| 88 | J109 | 7 | SURVIVES | c't 3003 has 28 superfans (identifiable commenters, not the creator, who commented on at least 49 of its 485 videos with comments). simon42 also has 28, at a threshold of 40 of 394 videos. | Bei c't 3003 gibt es 28 Leute, die unter mindestens 49 verschiedenen Videos kommentiert haben, also unter jedem zehnten. |
| 89 | K115 | 7 | SURVIVES | 1,019 of the 1,081 possible channel pairs (94.3 %) share at least one commenter; without the two channels with the fewest collected commenters (SmartHütte 2, FERNBEDIENT 23) it is 981 of 990 (99.1 %). | Von allen möglichen Kanal-Paaren teilen sich 94 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %. |
| 90 | L120 | 7 | SURVIVES | The scrubber preview takes one frame per second for videos up to 2 minutes, every 2 s up to 5 minutes, every 5 s up to about 12 to 15 minutes and every 10 s above, the same on every channel; across 1 394 videos that is 197 607 preview frames. | Wenn man über die Zeitleiste fährt, sieht man bei kurzen Videos jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden. |
| 91 | M123 | 7 | SURVIVES | Since the August blackout a new long-form video is polled about every 9,1 minutes in its first 24 hours (131 polls), a new Short about every 4,9 hours (5 polls); in June the long-form cadence was 5,4 minutes. | Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal. |
| 92 | M124 | 7 | SURVIVES | The 23 exported tables hold 6 297 579 rows and 966 MB of CSV; video_stats is 78,6 % of all rows, but the biggest file is transcripts with 346,8 MB (35,9 % of the bytes) from only 23 207 rows. | Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten. |
| 93 | M125 | 7 | SURVIVES | video_stats and channel_stats together got 6 099 303 rows in 146,08 days, one row every 2,07 seconds or 41 752 a day. | Seit dem 25. Mai hat die Datenkrake im Schnitt alle zwei Sekunden einen neuen Messwert gespeichert, über 146 Tage lang. |
| 94 | M126 | 7 | SURVIVES | 19 914 of 23 210 videos (85,8 %) were published before collection began; the oldest is "PointUI Home 1.01b" by Tipps, Tests & News from 2 January 2008, 18,8 years before the export. | Fast neun von zehn Videos in der Datenkrake sind älter als das Projekt selbst, das älteste stammt vom 2. Januar 2008. |
| 95 | M127 | 7 | SURVIVES | Not one of 23 210 videos appears in all 15 per-video tables; 88 appear in 14 (all missing only `video_music`), with c't 3003's "RAM-Krise: Was übrig bleibt" (0A45pj7V7H0) the most polled of them; coverage is 57,4 % transcript, 21,9 % LLM analysis, 8,8 % heatmap, 6,9 % storyboard. | Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 88 Videos, denen nur die Musikliste fehlt. |
| 96 | M128 | 7 | SURVIVES | The longest description in the corpus is exactly 5 000 characters, YouTube's limit, and seven videos hit it; five of them are WeLoveTech's; the median description has 1 102 characters. | Sieben Videobeschreibungen sind genau 5.000 Zeichen lang, so viel wie YouTube überhaupt erlaubt, und fünf davon kommen von WeLoveTech. |
| 97 | O062 | 7 | WEAKENED | Inside c't 3003, the roughly 100-minute c't 4004 episodes reach a median 17.354 views at 72 h before 24.08. against 102.002 for the regular ~17-minute videos (5,9x), and 47.478 against 161.649 after (3,4x). | Bei c't 3003 holt eine Folge des anderthalbstündigen c't 4004 in den ersten drei Tagen nur ein Drittel bis ein Viertel der Aufrufe eines normalen Videos aus demselben Kanal. |
| 98 | I100 | 7 | SURVIVES | The share of long-form titles naming Home Assistant rose to 26.1 % in 2024 and fell to 20.7 % in 2026; of the 14 channels that named it in at least 25 % of their 2024 long-form titles, 11 name it less often in 2026 (e.g. Alex Kly 68.8 % → 6.1 %), and in speech it fell from 1,098 to 822 mentions per million words. | Home Assistant stand 2024 in mehr als jedem vierten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel. |
| 99 | O061 | 7 | WEAKENED | In 12 of 14 channels, uploads published Friday to Sunday (Berlin time) rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads (1 against, 1 tie); median gain +12 percentile points, median per-channel rho +0.19. | Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt etwa neun Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 11 von 13 Kanälen. |
| 100 | A067 | 7 | SURVIVES | SmartHomeFox grew from 85,600 to 139,000 subscribers (+62 %), crossing 100,000 on 11 July 2026; the biggest relative gain of any channel above 10,000. | SmartHomeFox hatte im Juni 85.600 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000. |
| 101 | G089 | 7 | SURVIVES | 27 of PowerHausAI's 28 videos appeared on a Sunday, and 24 of the 27 gaps between uploads are exactly 14 days; 25 of 28 went live at 17:00 or 18:00 local time. | PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen. |
| 102 | G092 | 7 | SURVIVES | pixeledi Tech Hub has put 364 Shorts online at exactly 07:22, 266 of its 1,441 Shorts in 2026, an odd minute that only a scheduler produces this often. It is the most-used single clock time of any channel in the corpus. | pixeledi Tech Hub hat 364 Shorts auf die Minute genau um 7:22 Uhr veröffentlicht. |
| 103 | G040 | 7 | WEAKENED | From 2013 to 2023, 255 of CTech&Media's 528 videos went online at exactly 16:30, 285 of them on a Wednesday. Since late 2024 the slot is Sunday 10:00: in 2026, 35 of 41 videos at exactly 10:00 and 40 of 41 on a Sunday. Over the last two years it is the most predictable channel in the set (hour entropy 0.83 bits, next best 1.25). | CTech&Media hat elf Jahre lang fast jedes zweite Video um Punkt halb fünf veröffentlicht und kommt heute fast nur noch sonntags um Punkt zehn. |
| 104 | H095 | 6 | WEAKENED | Among 13.189 long videos, the most common exact duration is 482 seconds (8:02, 25 videos), 481 seconds (8:01, 24) is third, while exactly 8:00 has only 9; the 49 videos at 8:01 or 8:02 come from 19 channels. | Genau acht Minuten lang sind nur elf Videos, acht Minuten und eine oder zwei Sekunden dagegen fünfzig, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt. |
| 105 | K161 | 6 | SURVIVES | On the keyword map the word with the highest betweenness (the best bridge between topic groups) is the abbreviation "HA" (0.050, 93 neighbours in 17 communities), while the full name "Home Assistant" ranks only 72nd (0.007). | Die wichtigste Brücke zwischen den Themen auf unserer Wörter-Karte ist die Abkürzung „HA“, der ausgeschriebene Name Home Assistant landet erst auf Platz 72. |
| 106 | M166 | 6 | SURVIVES | 18 of 8 269 hot and warm videos stopped answering the collector before the last 24 h; among them Smartzeug's "Podcast Folge 21", uploaded twice ten minutes apart (_Qh0rw4C0Nk, wt7e0ZS3-H4) and gone the next morning after 139 and 134 polls, and a T-Flow Smart Home video polled once, five minutes after publishing. | Smartzeug hat die Podcast-Folge 21 zweimal hochgeladen, und am nächsten Morgen waren beide wieder verschwunden. |
| 107 | A131 | 6 | SURVIVES | Steuer dein Leben went from 39,000 to 38,500 subscribers since 19 June while publishing 75 videos; it is the only channel with at least 10 uploads in the window that shrank. | Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren. |
| 108 | C132 | 6 | WEAKENED | Text covers 2.3 % of a Shorts thumbnail against 16.1 % for long-form, and 55 % of Shorts thumbnails have no text against 28 %, while faces are almost equally common (52 % vs 54 %). | Auf Shorts-Thumbnails steht kaum Text: Mehr als die Hälfte hat gar keinen, bei langen Videos ist es gut ein Viertel. |
| 109 | C133 | 6 | SURVIVES | On 1 870 of 20 297 thumbnails (9.2 %) a single colour covers more than half the image (7.1 % of long-form); Meine smarte Welt has the highest share (40 of 73 long-form, 55 %), and the record is a night "Timelapse 25. August 2016" by Tipps, Tests & News at 93.7 % near-black. | Auf fast jedem zehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten. |
| 110 | D078 | 6 | WEAKENED | The most common last word of a long-form video is "Ciao" (1 892 videos, 22 %, in 36 channels), more than three times as common as "Tschüss" (522, 6 %); channels split into camps, e.g. Daniel Klozbücher / IT-ION GmbH has "Tschüss" in 354 of 369 closers, Techpool "Ciao" in 264 of 382. | Die deutsche Smart-Home-Szene verabschiedet sich am liebsten auf Italienisch: „Ciao“ kommt am Ende von mehr Videos vor als „Tschüss“. |
| 111 | D136 | 6 | SURVIVES | SmartHütte puts an "äh" or "ähm" in every 76th word and Marc testet... in every 79th, while TechLicious has exactly one in 135 208 words. | Bei SmartHütte ist jedes 77. Wort ein „äh“, bei Marc testet... jedes 79., und bei TechLicious kommt auf 135.000 Wörter ein einziges. |
| 112 | D138 | 6 | SURVIVES | Alles Automatisch says its channel name in 186 of 187 long-form videos ("Hi, ich bin Daniel und das ist Alles Automatisch"), Stecker Checker in 136 of 143, WeLoveTech in 4 of 527. | Alles Automatisch nennt in 186 von 187 Videos den eigenen Kanalnamen, WeLoveTech nur in vier von 527. |
| 113 | E083 | 6 | WEAKENED | The sponsor link bit.ly/helden-bike (Helden E-Bike-Versicherung) is in the current description of 516 Tipps, Tests & News videos, published from 11 Mar 2020 to 18 Oct 2026; in the LLM subset Helden is the most frequent sponsor of all (147 of 323 analysed videos of the channel). | Der häufigste Sponsor in unseren KI-Auswertungen ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, deren Link bei Tipps, Tests & News in 516 Videobeschreibungen steht. |
| 114 | E142 | 6 | SURVIVES | Of 562 sponsor brands named in descriptions (LLM subset), 416 (74 %) appear on a single channel; Ugreen and SwitchBot reach the most channels, 16 each, ahead of Anker, Aqara and Reolink with 13. | Drei von vier Sponsoren tauchen nur bei einem einzigen Kanal auf, Ugreen und SwitchBot dagegen bei 16 Kanälen. |
| 115 | F086 | 6 | WEAKENED | The median replay peak of long-form videos sits at 39,5 % of runtime overall, but at 12,5 % for WeLoveTech and 16,5 % for c't 3003, and at 59,5 % for Daniel Klozbücher / IT-ION GmbH and 60,5 % for Alex Kly. | Bei c't 3003 liegt die meistgesehene Stelle im Mittel nach einem Sechstel des Videos, bei Daniel Klozbücher erst nach drei Fünfteln. |
| 116 | F087 | 6 | WEAKENED | Long-form videos with "Anleitung", "Tutorial", "einrichten", "So geht's" and similar in the title have a median marker score of 0,25 vs 0,16 for the rest, and more than twice the share of markers above 0,5 (17 % vs 7 %). With a channel fixed effect and log duration the gap is +0,04 (p < 0,001); within channel, how-tos are flatter in 8 of 10 channels. | Anleitungen werden gleichmäßiger angeschaut: Bei ihnen sind mehr Stellen wenigstens halb so beliebt wie die Spitze als bei anderen Videos desselben Kanals. |
| 117 | F144 | 6 | SURVIVES | 17,7 % of long-form videos peak in the first 30 s, but 76 % of those are marker 0, the opening seconds. Channels differ a lot: Spiel und Zeug 32 %, simon42 2,2 %, five channels 0 %. WeLoveTech's 45 % is the one case where the early peak is not the start. | Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135. |
| 118 | F145 | 6 | SURVIVES | The second-highest point of a long-form curve (at least 6 markers from the peak) lies a median 30 % of runtime, 274 s, away from the peak; in 22 % of videos it reaches 0,9 or more, so about one video in five has two near-equal hotspots. It comes before the main peak in 46 % of videos. | Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel knapp fünf Minuten auseinander. |
| 119 | G147 | 6 | SURVIVES | Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; Richard Polzer (1,617 days) and achNina (1,476 days, 2016 to 2020) follow. | Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video. |
| 120 | H149 | 6 | SURVIVES | In 2020 the niche streamed 155 hours (137 streams, median 54 minutes), against 33 hours in 2019 and 42 hours in 2021. | Im Corona-Jahr 2020 waren die Kanäle fast fünfmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück. |
| 121 | H150 | 6 | SURVIVES | Of 12.554 long videos between 2:00 and 60:00, 209 end on a full minute, exactly as many as chance predicts (209,2); exactly 8:00 has 9 videos against an average of 15,6 for its neighbouring seconds. | Videos, die auf die Sekunde genau eine volle Minute lang sind, gibt es nicht öfter als per Zufall, nur die Acht-Minuten-Grenze wird gezielt um ein, zwei Sekunden überschritten. |
| 122 | I103 | 6 | WEAKENED | The channel now titled "Daniel Klozbücher / IT-ION GmbH" (handle it-ion) opened on 2010-06-01 with "Über Apfelcast..." (uGZgITd2RoI) and announced the change on 2025-06-22 with "Das Ende von apfelcast… der Beginn von etwas Neuem!" (cTvtF4Hc80A); in between it posted 75 videos in 2010 and none in 2017. | Der Kanal von Daniel Klozbücher hieß bis Juni 2025 apfelcast und hat 2010 mit Mac-Tipps angefangen. |
| 123 | I106 | 6 | WEAKENED | The first title naming Home Assistant is verdrahtet's "ioBroker, FHEM, Homematic, Home Assistant - Kurzer Überblick der Systeme" (eE4psnUSQy4, 2019-12-16), last in a list of four; it was spoken two years earlier, when haus:automation promised videos on other systems "wie FHEM, Home Assistant" (BkJRS9Z-tgY, 2017-12-12, caption "fan home assistance"). | Home Assistant taucht im Dezember 2019 zum ersten Mal in einem Titel auf, bei verdrahtet, und zwar an letzter Stelle hinter ioBroker, FHEM und Homematic. |
| 124 | I152 | 6 | WEAKENED | smartrev talked about the new smart-home alliance on 2019-12-24 (UfbNaRbzBoA, "Rückblick / SmarthomeAllianz", around 600 s: Zigbee Alliance, Amazon, Google, an open IP-based protocol), named "Connected Home over IP" on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" from May 2020; the first title with "Matter" is Spiel und Zeug's on 2021-05-15 (uJhkq9wUrkE), smartrev four days later. | Über Matter haben die Kanäle schon im Dezember 2019 geredet, nur hieß es da noch Smarthome-Allianz oder Projekt CHIP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug. |
| 125 | I153 | 6 | SURVIVES | 20 of the 47 channels had a smart-home keyword in their very first title; the others had a past first: SmartHomeFox posted 178 videos (starting with a Vorwerk mite vacuum, rODkrUhI6nA) before its first smart-home keyword title on 2024-05-15, and 176 of its 965 titles are about vacuums; c't 3003 needed 204 videos until "Du WILLST Home Assistant (glaub mir)" (2024-10-09). | Nur 20 von 47 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet. |
| 126 | J110 | 6 | WEAKENED | On the median video with at least 50 analysed comments, the 10 % most-liked comments hold 68 % of all comment likes. The figure is 87 % on Spiel und Zeug and 26 % on Steuer dein Leben. | Unter einem typischen Video bekommen die besten zehn Prozent der Kommentare gut die Hälfte aller Kommentar-Likes, bei Spiel und Zeug sogar 87 %. |
| 127 | J154 | 6 | SURVIVES | Leaving the creator's replies out, appgefahren has 74 distinct commenters per 100 viewer comments (1.35 comments per person), while WeLoveTech has 32 (3.1 comments per person). | Bei appgefahren schreiben die meisten Leute genau einen Kommentar und sind wieder weg, bei WeLoveTech schreibt jeder Kommentierende im Schnitt drei. |
| 128 | J155 | 6 | SURVIVES | 425 videos are flagged comments_disabled, but for 140 of them our last fetch happened before the video went public (premieres and scheduled streams) and was never repeated. With those removed, livestreams have comments off 3.4 % of the time, normal videos 1.2 % and Shorts 0.7 %. | Von 425 Videos mit abgeschalteten Kommentaren waren 140 in Wahrheit nur noch nicht online, als wir nachgesehen haben. |
| 129 | J157 | 6 | SURVIVES | Across 824,675 collected comments the correction phrases ("stimmt nicht", "kleine Korrektur", "kleiner Hinweis" …) match 2,361 times (0.29 per 100), 57 times rarer than "Danke" (16.4 per 100). No channel goes above 0.43. | Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 57-mal häufiger vor. |
| 130 | K158 | 6 | SURVIVES | The three smallest communities on the keyword map have two words each: "Positiv / überrascht", "technisch / Optisch" and "schwer / fällt"; all three are review phrases from comments and speech, not products. | Das kleinste Themengebiet auf unserer Wörter-Karte besteht aus genau zwei Wörtern: „positiv überrascht“. |
| 131 | K162 | 6 | SURVIVES | appgefahren has 6,188 distinct commenters in our data against 17,000 subscribers (0.36 per subscriber), the highest ratio of all channels; Tipps, Tests & News and Smart Dome are lowest at 0.012. | Bei appgefahren kommt auf jeden dritten Abonnenten ein Mensch, der schon mal kommentiert hat, bei Tipps, Tests & News nur auf jeden achtzigsten. |
| 132 | L117 | 6 | WEAKENED | In the last three months the 47 channels published 2 059 uploads (596 long-form) but only 49 community posts, and 27 of the 47 channels posted nothing at all. | In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts. |
| 133 | L163 | 6 | SURVIVES | pixeledi Tech Hub has 2 334 videos in the covered subset (2 255 of them Shorts) and exactly one carries a music credit; Tipps, Tests & News has two in 1 015, and haus:automation none in 123. | pixeledi Tech Hub hat über 2.300 Videos, die wir auf Musik geprüft haben, und genau eins davon nennt einen Song. |
| 134 | L164 | 6 | SURVIVES | Of 161 credited tracks only four appear on more than one channel, and "Friendships" by Pascal Letoublon is the only one on more than two: six channels used it in 11 Shorts between 2021 and 2025. | Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen. |
| 135 | L165 | 6 | SURVIVES | Among the credits are Mariah Carey twice (Christmas Shorts by Spiel und Zeug and Alex Kly), Oimara's "Wackelkontakt" under a Home Assistant Short by Tech_Sweety I Svetlana, Mozart's Lacrimosa under c't 3003's ChatGPT image generator Short, and Daft Punk twice. | Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und c't 3003 hat den ChatGPT-Bildgenerator mit Mozarts Requiem unterlegt. |
| 136 | M167 | 6 | SURVIVES | YouTube lists 23 177 videos for the 47 channels and we hold 23 210; for 45 channels we have as many or more (28 exactly), only T-Flow Smart Home (−6) and appgefahren (−3) are short. | Von den 47 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 28 Kanälen stimmt die Zahl auf das Video genau. |
| 137 | O170 | 6 | SURVIVES | In 11 of 14 channels, a later upload hour (Berlin time) goes with fewer views at 72 h (median rho −0,13); uploads before noon sit at the 56th within-channel percentile on average, uploads from 16:00 at the 50th. | Im eigenen Kanal laufen Videos, die vormittags online gehen, etwas besser als die vom späten Nachmittag, in 11 von 14 Kanälen. |
| 138 | O173 | 6 | SURVIVES | Within a channel, the number of days since the previous long-form upload has no relation to views at 72 h (8 channels +, 6 −, pooled rho +0,009, p 0,85), and neither do other uploads, Shorts included, in the following 72 h (pooled −0,014). | Eine längere Pause vor dem nächsten Video bringt im eigenen Kanal keine zusätzlichen Aufrufe, und ein Short kurz danach nimmt dem Video auch keine weg. |
| 139 | D076 | 6 | WEAKENED | 25 of 27 creators with at least four years of transcripts talk faster in their latest year than in their first, by a median 15 %; appgefahren went from 116 to 170 words per minute (+47 %), Techpool from 177 to 217. | Die meisten Kanäle reden heute schneller als am Anfang, im Mittel um 14 %, und appgefahren hat sich von 116 auf 170 Wörter pro Minute gesteigert. |
| 140 | D135 | 6 | SURVIVES | 35 % of long-form videos start with "Hallo" (3 043), and the caption line "Hallo und herzlich willkommen zu einem" appears word for word in 670 videos across 12 channels, the most repeated line in the corpus. | Jedes dritte Video fängt mit „Hallo“ an, und der Satz „Hallo und herzlich willkommen zu einem“ steht wortgleich in 670 Videos von zwölf Kanälen. |
| 141 | E140 | 6 | SURVIVES | 10 % is the most common discount, both in the description codes (263 of 702 LLM-subset videos with a percentage, on 22 channels) and spoken as "<n> % Rabatt" in transcripts (66 videos, ahead of 20 % with 40). | Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl. |
| 142 | H096 | 6 | WEAKENED | Within channel, longer long videos had more views in 34 of 35 channels (Spearman rho > 0, significant in 21, significantly negative in none, median rho 0,20), and the result holds after controlling for video age. | In fast allen Kanälen gilt: Je länger das Video, desto mehr Aufrufe, und bei keinem Kanal ist es deutlich umgekehrt. |
| 143 | J108 | 6 | WEAKENED | Daniel Klozbücher / IT-ION GmbH has the highest question share (33.8 % of comments contain "?") and 7.5 how-to phrases per 100 comments, 3.2 times the median channel (2.36). The channel itself answers only 9.5 times per 100 top-level comments. | Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen gut doppelt so oft vor wie beim typischen Kanal. |
| 144 | A064 | 7 | SURVIVES | The median long-form video of Marc testet... gets half of its 30-day views within 17 hours; at WeLoveTech it takes 124 hours (more than five days), the slowest of 23 channels. | Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei WeLoveTech dauert das mehr als fünf Tage. |

## Dropped by the curator

| id | reason |
|---|---|
| F011 | same fact as E003 (settled by verifier 3 at 117 of 244); E003 keeps the figure |
| K055 | same number as J047 (22,2 % creator replies) |
| O063 | same point as C029 (face is a channel decision); C029 has the per-channel shares |
| A129 | overlaps A064 (half-life per channel); explorer A said use one of the two |
| B070 | same fact as I100 (Home Assistant peaked in titles in 2024); I100 has the within-channel check |
| B071 | weakened anecdote; G039 and C026 already tell the joint-upload story |
| J048 | weakened: 'vielen dank' is the most frequent phrase, not 'beste grüße'; J004 and J047 carry the creator-reply point |
| J049 | weakened: the Danke ranking can be the creators' own thanks; cannot credit the audience |
| M168 | same count as D081 (22,8 million transcript words); D081 kept |
| H148 | same total hours as M058 (3.738 h); M058 kept with the better angle |
| M169 | verifier 1: do not show 793.456 next to the 824.675 used by J047 |
| F143 | per-channel follow-up of F012, weakened; F012 kept |
| E141 | weakened to 5 and overlaps the kiosk sponsor share bars |
| I151 | weakened to 5: every early peak is one channel |
| F176 | weakened to 4: half the list is one channel |
| O174 | weakened to 5: a property of the collector, not a creator fact; recorded in README instead |

## Broken by the verifiers

| id | title | verifier note |
|---|---|---|
| E035 | Like-and-subscribe reminders are skipped harder than the ads | position effect: reminders sit at 95 % of runtime; earlier ones dip less than ads |
| L119 | Shorts credit music less often than long videos | composition: three intro-jingle channels; within channel Shorts credit more |
| E139 | c't 3003 viewers skip the ad harder than Spiel und Zeug viewers | position confound: same placement, same dip |
| F146 | Livestream replays peak later than uploads | 'livestreams' are premieres; WeLoveTech compares new vs old |
| K159 | Intel and Reolink: on 20 channel maps, never together | co-mention is at chance level (3 seen, 3,9 expected) |