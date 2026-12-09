# Verdicts, verifier v3 (part 3, 44 facts)

Snapshot data/csv-2026-10-18/datenkrake.duckdb, opened read-only, session TimeZone UTC. Queries in sql/ (run .sql files with `.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/verify/v3/q.py <file>` from the repo root; .py files run directly). Original blocks are copied verbatim; corrected lines follow the original line and are marked (corrected).

<!-- E003 E-sponsors -->
### The end of the ad is the most replayed moment
- fact: In 117 of 231 videos with a SponsorBlock sponsor segment and a heatmap (50.6 %), the single most replayed marker sits at the end of the sponsor read (marker containing end_ms ±1); chance would be about 3 %. For self-promotion it is 2 of 32, for like/subscribe reminders 0 of 9.
- de: In jedem zweiten Video mit Werbeblock ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- de (corrected): Bei fast jedem zweiten Video mit markierter Werbung ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- number: 117 / 231 = 50,6 % (c't 3003 69/112 = 61,6 %, Spiel und Zeug 46/104 = 44,2 %); median score in the 5 s after the end = 1,0 | n: 231 videos | window: all (heatmaps captured to 2026-10-18)
- number (corrected): 117 / 244 = 48 % (c't 3003 69/116 = 59 %, Spiel und Zeug 46/109 = 42 %); expected by chance 5,4 videos (2,2 %) | n: 244 videos | window: all (heatmaps captured to 2026-10-18)
- source: ad_segments, heatmap_markers | sql: sql/01_peak_at_ad_end.sql, sql/01_peak_at_ad_end_figure.py | figure: figures/mit-hinweisen/werbung-ende-replay.png, figures/ohne-hinweise/werbung-ende-replay.png
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- score (corrected): surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: "Most replayed" counts seek landings; the mechanism (manual skip or SponsorBlock auto-skip, which by default skips only the sponsor category) is inferred, not observed. The kiosk's per-channel repeat curve with ad overlay may already show the spike.
- verdict: WEAKENED: 117 of 244 (48 %); settled definition shared with F011, and it is a two-channel fact

v3 notes:
- Settled definition for E003 and F011: the replay peak (score-1 marker) is the marker that contains the end of a SponsorBlock sponsor segment, or the marker right after it (where a skip lands). That gives 117 of 244 videos (48 %), chance 5,4. The strict "containing marker" count is 98 of 244 (40 %, chance 2,7); F's 97 differs only in the boundary rule. E's 117/231 also allows the marker before the end and drops segments shorter than two markers, which shrinks n.
- No ties at score 1 among the 244; ad_segments and heatmap durations agree for all 270 segments.
- 225 of 244 videos are c't 3003 (116) and Spiel und Zeug (109), so robustness 1. It holds inside both channels (59 % and 42 %). Self-promo 2/71 and interaction 0/76 with the same rule.
- sql/v01_sponsor_end_peak.sql

<!-- C007 C-thumbnails -->
### WeLoveTech redesigned its thumbnails overnight in February 2025
- fact: In the 12 months before February 2025, 86.5 % of WeLoveTech's long-form thumbnails showed a face, with 34 words of text on average; in the 12 months from February 2025 it is 6.0 % with 9.5 words (at 1280 px only, all-time: 82 % → 5 %).
- de: Bis Januar 2025 war auf 87 % der WeLoveTech-Thumbnails ein Gesicht zu sehen, seit Februar 2025 nur noch auf 6 %, und der Text ist von 34 auf 10 Wörter geschrumpft.
- number: face 0,865 → 0,060; words 34,3 → 9,5 | n: 133 / 217 long-form (12 months each side); all-time 509 / 399 | window: 2024-02-01 to 2026-01-31 (all-time split 2025-02-10)
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/02_face_switch.sql (scan: sql/02_face_switch_scan.py) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The faces detected before the switch were small (mean biggestFaceFrac 0,011), so some of the old "faces" may be small inset photos. The text drop does not depend on that.
- verdict: SURVIVES

v3 notes:
- Recount: 12 months before Feb 2025 133 long-form thumbnails, faces > 0 on 86,5 %, 34,3 text words; 12 months from Feb 2025 218 thumbnails, 6,0 %, 9,5 words. All-time split 2025-02-10: 509 / 399, 82,7 % / 5,8 %.
- The headline numbers are all widths, not "at 1280 px only" (at 1280 px it is 85,7 % to 5,4 % and 38,9 to 10,5 words); drop that parenthesis.
- Monthly: Oct 2024 to Jan 2025 at 78 to 92 % faces, Feb 2025 22 %, Mar 17 %; the switch sits inside February. Faces were small before (biggestFaceFrac 0,007), as the caveat says. Single channel, so no fixed effect needed.
- sql/v02_welovetech_faces.sql

<!-- F011 F-replayed -->
### The most replayed moment is the second the ad ends
- fact: In 97 of 244 heatmap videos with a SponsorBlock-marked sponsor read (40 %), the replay peak is the marker in which the sponsor read ends; a random marker would hit that point 2,7 times. Self-promo and "interaction" segment ends get the peak 1 of 71 and 0 of 77 times. Aligned on the ad end, the mean score jumps from 0,12 during the read to 0,68 at its end.
- fact (corrected): In 117 of 244 heatmap videos with a SponsorBlock-marked sponsor read (48 %), the replay peak is the marker in which the sponsor read ends or the one right after it; a random marker would hit that point 5,4 times. Self-promo and "interaction" segment ends get the peak 2 of 71 and 0 of 76 times. Aligned on the ad end, the mean score jumps from 0,12 during the read to 0,68 at its end.
- de: Bei 97 von 244 Videos mit markierter Werbung ist die meistgesehene Stelle genau der Moment, in dem die Werbung aufhört, also da, wo alle landen, die vorspulen.
- de (corrected): Bei 117 von 244 Videos mit markierter Werbung ist die meistgesehene Stelle genau der Moment, in dem die Werbung aufhört, also da, wo alle landen, die vorspulen.
- number: 97 of 244 (39,8 %), expected 2,7; selfpromo 1/71, interaction 0/77; aligned mean 0,12 before vs 0,68 at the end | n: 244 videos (270 sponsor segments in the aligned curve) | window: all
- number (corrected): 117 of 244 (48 %), expected 5,4; strict containing marker 98 of 244 (40 %), expected 2,7; selfpromo 2/71, interaction 0/76; aligned mean 0,12 before vs 0,68 at the end | n: 244 videos (270 sponsor segments in the aligned curve) | window: all
- source: heatmap_markers, ad_segments, videos, channels | sql: sql/01_sponsor_end_peak.sql, sql/01b_sponsor_end_aligned_curve.sql | figure: figures/mit-hinweisen/werbeende.png, figures/ohne-hinweise/werbeende.png (data figures/werbeende.csv)
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: 225 of the 244 videos are c't 3003 (59 of 116 hit) and Spiel und Zeug (36 of 109), because SponsorBlock data exists mostly for those two; it is a two-channel fact. "Vorspulen" is the plausible reading (manual skip or SponsorBlock auto-skip landing there), the data does not show the skip itself.
- verdict: WEAKENED: 117 of 244 (48 %) under the definition settled with E003; strict containing-marker count is 98, not 97

v3 notes:
- Same recount as E003 (sql/v01_sponsor_end_peak.sql). E and F found the same fact; use one number: 117 of 244, end marker or the next one. If the talk wants the strictest wording ("genau die Sekunde"), use 98 of 244 (40 %).
- The aligned-curve numbers (0,12 to 0,68) I did not recompute; the peak counts are what goes on stage.
- Robustness was already 1 for the two-channel concentration (c't 3003 69/116, Spiel und Zeug 46/109); score unchanged.

<!-- G015 G-rhythm -->
### Scheduled uploads went from rare to almost half
- fact: In 2011 only 1.6 % of long-form uploads went live at minute :00 (the mark of a scheduled publish); by 2024 it was 46.6 %. The per-channel average (channels with >= 20 long videos that year) rose from 2.2 % to 49.0 % over the same years, so this is channels changing their habits, not only new channels.
- de: 2011 ging nur jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- de (corrected): 2011 ging nicht einmal jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- number: 1,6 % (2011) → 46,6 % (2024); 38,2 % in 2026 so far | n: 15 012 long-form videos | window: 2010 to 2026-10-18
- source: videos | sql: sql/03_full_hour_rise.sql, sql/03_full_hour_rise_figure.py | figure: figures/mit-hinweisen/volle-stunde.png, figures/ohne-hinweise/volle-stunde.png (data figures/volle-stunde.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Minute :00 is a proxy; a creator can schedule 16:30 (CTech&Media) or 07:22 (pixeledi), and a manual upload can land on :00 by chance (expected 1.7 %). 2025 dips to 33 %, and the per-channel mean dips the same way (32.8 %); I have not found why.
- verdict: SURVIVES

v3 notes:
- Recount: 2011 1,6 % of 375 long-form uploads at minute :00, 2024 46,6 % of 1 963, 2025 33,2 %, 2026 38,2 %. Minute is timezone-independent (Berlin offsets are whole hours).
- The 2011 per-channel mean rests on two channels, so it proves nothing about habits. My within-channel check does: of 11 channels with at least 20 long videos in 2015 to 2019 and in 2024 to 2026, 10 raised their :00 share (CTech&Media 7 to 72 %, WeLoveTech 8 to 75 %, Spiel und Zeug 10 to 66 %, appgefahren 8 to 49 %); only verdrahtet fell (22 to 19 %).
- Premieres kept vs dropped barely matters (2024 46,6 % vs 45,9 %). 1,6 % is less than one in fifty, so "nicht einmal jedes fünfzigste" (corrected).
- sql/v03_full_hour.sql, sql/v03b_full_hour_within.sql

<!-- A019 A-growth -->
### Shorts fade faster than long videos on every channel
- fact: In all 9 channels with at least 8 Shorts and 8 long videos to compare, Shorts reach half of their 30-day views sooner; the median channel's long videos take 2.6 times as long (appgefahren: Shorts 8 h, long videos 69 h; c't 3003 nearly equal, 26 h vs 28 h).
- de: Bei jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.
- de (corrected): Bei fast jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.
- number: 9 of 9 channels; median ratio 2.6 (pre-24-Aug 8/8 at ratio 3.6, post 4/5 at ratio 3.6) | n: 9 channels, 1,255 videos | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/03_shorts_vs_long_within_channel.py (uses sql/01_half_life_by_channel.py) | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- score (corrected): surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Shorts and long videos are polled in different tiers; the half point is interpolated between polls up to 6 h apart, which blurs Shorts more.
- verdict: WEAKENED: 9 of 9 pooled, but after 24 Aug c't 3003 reverses (ratio 0,8) and Spiel und Zeug is level; "every channel" does not survive the split

v3 notes:
- Own implementation (drop polls below 90 % of the running max, first poll within 3 h, bracket at most 24 h around day 30 and at most 6 h around the half point): 1 257 videos, 9 channels with at least 8 of each, Shorts faster in 9 of 9, median ratio 2,59. Matches.
- Per side with at least 8 each only 4 (pre) and 2 (post) channels qualify. With at least 4 each: pre 11 of 11 (median 2,7), post 5 of 7, where c't 3003 (24,8 h long vs 32,9 h Shorts) and Spiel und Zeug (27 vs 31 h) go the other way. c't 3003 is near 1 on both sides.
- The bulk of the effect is robust (appgefahren, Tipps, Tests & News, pixeledi, SmarthomeAssistent all 3 to 8x), so "fast jeder Kanal".
- sql/v05_shorts_halflife.py

<!-- B023 B-titles -->
### Titles of long videos almost doubled in length, then stopped
- fact: The average long-form title grew from 37 characters (2010) to 69 (2026), +26 characters within the same channel; it has been flat at 66 to 70 since 2021.
- de: Ein Videotitel war 2010 im Schnitt 37 Zeichen lang, heute sind es 69, aber seit 2021 wachsen die Titel nicht mehr.
- number: 37,3 to 69,2 chars; within-channel +26,5 | n: 14.932 long-form videos | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/07_title_length_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: 2010 has only 3 channels and 140 videos; these are today's titles of videos that still exist, so old titles may have been edited later.
- verdict: SURVIVES

v3 notes:
- Recount: 14 932 long-form titles, mean 37,3 characters in 2010 (140 videos, 3 channels), 69,2 in 2026; 66,3 to 69,7 every year since 2021.
- Fixed effect: the channel-demeaned year means run from -16,7 (2010) to +2,6 (2026), a within-channel rise of about 19 to 26 characters depending on the baseline year. The three channels present in 2010 to 2012 and 2025 to 2026 grew +39 (Tipps, Tests & News), +26 (Daniel Klozbücher / IT-ION GmbH), +14 (appgefahren). Since 2021 within channel: +0,6 characters (18 channels), so the plateau is real.
- Caveat stands: current titles only.
- sql/v06_title_length.sql

<!-- C027 C-thumbnails -->
### Some channels A/B test nearly every thumbnail, others never
- fact: Of the long-form videos uploaded since 25 May 2026, CTech&Media ran a thumbnail A/B test on 19 of 20 and simon42 on 23 of 25, while Tipps, Tests & News tested 0 of 73, SmarthomeAssistent 0 of 60 and T-Flow Smart Home 0 of 38; WeLoveTech, the busiest uploader, tested 7 of 105.
- de: CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, Tipps, Tests & News hat das bei 73 neuen Videos kein einziges Mal gemacht.
- number: 19/20, 23/25 vs 0/73, 0/60, 0/38; WeLoveTech 7/105 | n: 33 channels with ≥ 8 long-form uploads since 2026-05-25 | window: 2026-05-25 to 2026-10-18
- source: thumbnails (custom_slot), videos, channels | sql: sql/01_thumbnail_ab_testers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: A test counts only if we saw a custom_slot. New videos are polled every 5 minutes, so few tests should be missed, but a test that ended before our first poll would be. The kiosk shows A/B variants per video; this per-channel rate is not a tile.
- verdict: SURVIVES

v3 notes:
- Recount: a video counts as tested when any of its thumbnails carries a custom_slot (only 654 of 26 306 thumbnail rows do; phash changes alone happen on most videos and are not tests). CTech&Media 19/20, simon42 23/25, Tipps, Tests & News 0/73, SmarthomeAssistent 0/60, T-Flow Smart Home 0/38, WeLoveTech 7/105 (5 with two or more distinct slots). video_variants agrees (WeLoveTech 7, the three zero channels 0).
- This is a per-channel behaviour count, n per channel 20 to 105, no confound from views. WeLoveTech is the busiest long-form uploader in the window.
- sql/v07_thumb_ab.sql

<!-- C031 C-thumbnails -->
### The palette: verdrahtet is two and a half times brighter than Tech_Sweety
- fact: The darkest channel by mean long-form thumbnail brightness is Tech_Sweety I Svetlana (0.25, average colour #493d36) and the brightest is verdrahtet (0.62, #a49e94), just ahead of Kleines Zuhause (0.61) and Daniel Klozbücher (0.60); the warmest is SmarterAtHome (warmRatio 0.52), the coolest Meine smarte Welt (0.12), and Smart-Live drifted from grey-blue (#889eac, 2019) to dark green (#536252, 2026) with brightness falling from 0.60 to 0.36.
- de: Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.
- number: 0,250 vs 0,621; Smart-Live 0,601 → 0,360 | n: 91 / 632; 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/09_channel_palette.sql, sql/09_palette_figure.py | figure: figures/mit-hinweisen/thumbnail-farben.png, figures/ohne-hinweise/thumbnail-farben.png (data: figures/thumbnail-farben.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: Pooled brightness effects are channel effects (audit). This describes the channels and says nothing about views. Averaged avgHex colours come out muddy by nature.
- verdict: SURVIVES

v3 notes:
- Recount: Tech_Sweety I Svetlana 0,250 (91), verdrahtet 0,621 (632), Kleines Zuhause 0,610, Daniel Klozbücher 0,602; ratio 2,48. Medians give the same order (0,257 vs 0,620). Warmest SmarterAtHome 0,517, coolest Meine smarte Welt 0,116. Smart-Live 0,601 (2019) to 0,360 (2026).
- Descriptive per-channel fact, says nothing about views, so no fixed effect needed.
- sql/v08_palette.sql

<!-- E035 E-sponsors -->
### Like-and-subscribe reminders are skipped harder than the ads
- fact: Inside SponsorBlock "interaction" segments (like/subscribe reminders) the replay score drops to 0.44 of the surrounding 60 s, deeper than inside sponsor reads (0.63) and self-promotion (0.79); in the 30 videos that have both, the reminder dips deeper than the ad in 21.
- de: Die Bitte um Like und Abo wird stärker übersprungen als die Werbung selbst: Im selben Video fällt die Wiederholungskurve bei der Abo-Bitte in 21 von 30 Fällen tiefer als beim Sponsor.
- number: median ratio inside/around: interaction 0,44 (n 70), sponsor 0,63 (n 242), selfpromo 0,79 (n 63); paired 21 of 30 | n: 30 paired videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Interaction segments are short (median 10 s, about one heatmap marker) and often near the end of the video, where the curve falls anyway; the 60 s window controls only partly for that.
- verdict: BROKEN: the deeper dip is the end of the video; interaction segments sit at a median 95 % of the runtime, and the ones before the last 10 % dip only to 0,73, shallower than sponsor reads (0,60)

v3 notes:
- Own ratio (mean score of markers inside the segment over the mean of markers in the 60 s on either side): interaction 0,42 (n 77), sponsor 0,60 (n 258), selfpromo 0,82 (n 75). Same picture as E at first sight.
- But the median interaction segment ends at 95 % of the video, where the curve falls anyway. Interaction segments ending before 90 % (n 36): median 0,73. Placebo 10-second windows at random positions: 0,86.
- Paired videos with both: interaction deeper in 18 of 30 in my count (E says 21), about a coin flip given the position effect.
- sql/v09_dip_inside.py

<!-- G039 G-rhythm -->
### Ten channels, one minute: the Home Assistant Community Showcase
- fact: On 9 September 2024 at 17:00, ten channels published their contribution to the joint "Home Assistant Community Showcase Sommer 2024" within 44 seconds (17:00:05 to 17:00:49); two more followed that evening. The record for most channels in one minute (11, with one unrelated pixeledi Short) belongs to that minute. The 2023 edition put six channels online between 20:00:00 and 20:00:30 on 30 July 2023.
- de: Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.
- number: 10 channels in 44 s (11 channels in the minute); 6 channels in 30 s in 2023 | n: 23 210 videos, all minutes | window: all
- source: videos, channels | sql: sql/01_showcase_same_minute.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: The pixeledi Short (ri9-cDsazeI, "Woran erkennt man, dass man ein #nerd ist?") in that minute is unrelated, so say ten, not eleven.
- verdict: SURVIVES

v3 notes:
- Recount: the busiest minute in the corpus is 2024-09-09 15:00 UTC (17:00 Berlin) with 11 channels; ten showcase uploads 15:00:05 to 15:00:49 UTC plus the unrelated pixeledi Short at 15:00:51. Meine smarte Welt followed at 15:01:02 and Smartzeug at 16:49:49 UTC. 2023: six channels 18:00:00 to 18:00:30 UTC (20:00 Berlin) on 30 July.
- The times in the fact are Berlin time, which is right for a German audience; the UTC values in the data are two hours earlier.
- sql/v10_same_minute.sql

<!-- H043 H-durations -->
### Techpool went from hour-long podcast to twelve-minute videos
- fact: Techpool's first 50 long videos (Feb to Nov 2020, numbered podcast episodes) had a median of 78,5 minutes, its last 50 have 12,7 minutes, the only channel with at least 100 long videos whose videos got clearly shorter (ratio 0,16).
- de: Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.
- number: 78,5 → 12,7 min | n: 493 long videos | window: 2020-02-08 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 2 concrete 2 robust 2 tellability 2 visual 0 = 8
- caveat: The break is one format switch at the turn of 2021 (2020 median 78,5, 2021 12,3), not a gradual trend; channel id UCGhqHo8Qfv1WSqFvK2eLugA.
- verdict: SURVIVES

v3 notes:
- Recount with the Streams-tab videos kept (Techpool flags all its long uploads): 534 long videos, first 50 (2020-02-08 to 2020-11-20) median 78,5 min, last 50 12,1 min, ratio 0,15. Still the only channel with at least 100 long videos and a ratio below 0,8.
- By year: 2020 78,5, 2021 12,3, then 11,4 to 14,4. One format switch, as the caveat says.
- sql/v11_length_change.sql

<!-- J047 J-comments -->
### One in five collected comments is written by the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) are replies by the channel owner under their own videos.
- de: Mehr als jeder fünfte Kommentar, den wir gesammelt haben, stammt gar nicht von Zuschauern, sondern vom Creator selbst, der unter seinen eigenen Videos antwortet.
- number: 22,2 % (182.916 / 824.675) | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel | sql: sql/15_superlatives.sql (pooled query) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Pooled across channels, so it is weighted toward channels whose comments we collected most completely.
- verdict: SURVIVES

v3 notes:
- Recount: 182 916 creator replies of 824 675 collected comments (22,2 %), analysis_comments_channel regenerated 2026-10-18 22:00 to 22:07. creatorReplies counts replies (reply_level > 0) by the channel's own account (apps/api/src/comment-stats.ts).
- Pooled is the conservative number: the unweighted per-channel median is 34 % (45 channels with at least 200 comments); c't 3003 (2,9 %) and Spiel und Zeug (5,9 %) hold a third of all comments and pull the pool down.
- Duplicate of K055; keep one. sql/v12_creator_share.sql

<!-- J051 J-comments -->
### Half of Smartzeug's comments get a heart, appgefahren's almost none
- fact: 48.6 % of the comments collected under Smartzeug carry a creator heart (Flotomation | Flo 49.5 %), against 0.4 % on appgefahren, 0.7 % on SmartHomeFox and 0.9 % on Alles Automatisch.
- de: Bei Smartzeug bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei appgefahren nur jeder 250ste.
- number: 48,6 % vs 0,4 % | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (heartedCount, totalComments) | sql: sql/04_hearted_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The denominator includes replies, and on high-reply channels hearts can also sit on replies.
- verdict: SURVIVES

v3 notes:
- Recount: Smartzeug 10 045 hearted of 20 689 (48,6 %), Flotomation | Flo 49,5 % (1 349), appgefahren 0,4 % (35 of 8 896 = one in 254), SmartHomeFox 0,7 %, Alles Automatisch 0,9 %.
- Worth knowing: 46,8 % of Smartzeug's collected comments are its own replies, so if hearts go to viewer comments, almost every viewer comment there gets one. I could not check which comments carry the hearts (comments are not in the snapshot).
- sql/v12_creator_share.sql

<!-- K055 K-network -->
### Every fifth collected comment is from the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) were written by the channel's own creator; at Smartzeug (46.8 %) and WeLoveTech (46.5 %, 21,361 comments) it is almost every second comment, at c't 3003 only 2.9 %.
- de: Fast jeder fünfte Kommentar, den wir gesammelt haben, kommt vom Kanal selbst, bei Smartzeug und WeLoveTech sogar fast jeder zweite.
- de (corrected): Mehr als jeder fünfte Kommentar, den wir gesammelt haben, kommt vom Kanal selbst, bei Smartzeug und WeLoveTech sogar fast jeder zweite.
- number: 22.2 % corpus; 46.8 % Smartzeug; 46.5 % WeLoveTech; 2.9 % c't 3003 | n: 824,675 comments, 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_comments_channel (data.creatorReplies, data.totalComments) | sql: analysis/funfacts-2026-10-18/K-network/sql/13_creator_comment_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: creatorReplies counts comments flagged author_is_creator by YouTube, replies included; if our fetch caught replies more completely on some channels, their share is inflated. Also overlaps with the comments theme; check for duplicates.
- verdict: SURVIVES

v3 notes:
- Same recount as J047: 22,2 % pooled, Smartzeug 46,8 %, WeLoveTech 46,5 % (21 361 of 45 982), c't 3003 2,9 %. Carsten's world (46,3 %, 482 comments) and smarterkram | Olli (45,0 %) are close behind.
- 22,2 % is more than one in five, so "fast jeder fünfte" pointed the wrong way (corrected).
- Duplicate of J047; the curator should keep one (this one has the better second half). sql/v12_creator_share.sql

<!-- M059 M-scale -->
### A quarter of new long videos get their description rewritten after upload
- fact: Of 949 long-form videos published since 29 May, 255 (26,9 %) changed their description at least once after we first saw it, against 1,2 % of Shorts; the median first change comes 7,1 hours after publishing, and 34,5 % of first edits add a link.
- de: Gut jedes vierte neue lange Video bekommt nach dem Hochladen noch eine neue Beschreibung, meistens innerhalb der ersten sieben Stunden, und oft kommt dabei ein Link dazu.
- de (corrected): Gut jedes fünfte neue lange Video bekommt nach der Veröffentlichung noch eine neue Beschreibung, und oft kommt dabei ein Link dazu.
- number: 26,9 % (255 of 949); without Alles Automatisch 23,7 % (213 of 899, 35 channels); Shorts 1,2 % (26 of 2 170); median 7,1 h; 34,5 % add a link | n: 949 long-form videos | window: published 2026-05-29 to 2026-10-18
- source: video_descriptions, videos, channels | sql: sql/03_description_edits.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- score (corrected): surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Edits are only visible while a video is still being polled; an edit after polling slowed down would be missed, so 26,9 % is a lower bound. Alles Automatisch (84 %) pre-schedules uploads and edits before release, which is why it is reported with and without.
- verdict: WEAKENED: 21,4 % when only edits after the video went public count and Alles Automatisch is left out; 33 of the 255 first edits happen before release

v3 notes:
- Recount: 255 of 949 long-form videos with a description (26,9 %) have a second version; Shorts 26 of 2 170 (1,2 %); median first change 7,1 h after published_at; 34,5 % of second versions have more links. Only 9 edits are whitespace-only; median length change 48 characters, so the edits are real.
- 33 of the 255 first edits are before published_at (scheduled uploads edited before release). Counting only edits after release, the median first change is 14 h, not 7 h, so "meistens innerhalb der ersten sieben Stunden" goes. Without Alles Automatisch and before-release edits: 21,4 %.
- Per channel the rate spreads from 0 % to 53 % outside Alles Automatisch, median about 27 %.
- sql/v13_desc_edits.sql

<!-- O063 O-what-works -->
### Face or no face is a channel decision, not a video decision
- fact: In 11 of the 14 channels, at least 90 % of the eligible uploads have the same face status on the thumbnail (face, or no face); over the last twelve months it is 19 of 34 channels with at least 20 long-form thumbnails, so a face effect cannot be measured inside most channels.
- de: Ob ein Gesicht aufs Thumbnail kommt, entscheidet der Kanal und nicht das einzelne Video: In 11 von 14 Kanälen sehen neun von zehn Thumbnails in diesem Punkt gleich aus.
- de (corrected): Ob ein Gesicht aufs Thumbnail kommt, entscheidet der Kanal und nicht das einzelne Video: In 19 von 34 Kanälen sehen mindestens neun von zehn Thumbnails in diesem Punkt gleich aus.
- number: 11 of 14 (sample); 19 of 34 (last 12 months, ≥ 20 thumbnails); all-face channels SmarthomeAssistent, simon42, Daniel Klozbücher / IT-ION GmbH (100 %); nearly faceless WeLoveTech (8 %) | n: 507 / 34 channels | window: 2026-05-25 to 2026-10-18; 2025-10-18 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/05_face_is_channel_constant.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Depends on the face detector in thumbnail_features (faces > 0); a mascot or a hand could be counted or missed. It explains why the audit's pooled face/brightness effects turned into channel effects.
- verdict: SURVIVES

v3 notes:
- Recount over the last twelve months (long-form, channels with at least 20 thumbnails): 19 of 34 channels at 90 % or more one face status, 25 of 34 at 80 % or more. Channel explains 55 % of the variance in face/no face (eta squared).
- The 11 of 14 in the de line comes from the explorer's 507-video sample; the 19 of 34 is the larger and fresher base, so I put it in the sentence (corrected). In my window simon42 is 97 %, Daniel Klozbücher 98 %, SmarthomeAssistent 99 %, CTech&Media and Tristans Smartes Heim 100 %, WeLoveTech 4 %.
- sql/v14_face_channel.sql

<!-- A067 A-growth -->
### SmartHomeFox crossed 100,000 subscribers
- fact: SmartHomeFox grew from 85,600 to 139,000 subscribers (+62 %), crossing 100,000 on 11 July 2026; the biggest relative gain of any channel above 10,000.
- de: SmartHomeFox hatte im Juni 85.600 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000.
- number: 85,600 -> 139,000, +62.4 %; 100,000 crossed 2026-07-11 11:54 UTC | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/06_subscriber_milestones.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Other milestones in the window: Tipps, Tests & News 300,000 (21 Jun) and 400,000 (17 Sep), simon42 250,000 (12 Sep), WeLoveTech 250,000 (5 Oct), Stecker Checker 50,000 (14 Jun), technik inside 30,000 (23 Aug), smattex 10,000 (21 Sep). Only channels above 10,000 compared, since Carsten's world (+233 %) and FERNBEDIENT (3 -> 103) start tiny.
- verdict: SURVIVES

v3 notes:
- Recount on daily maxima: SmartHomeFox 85 800 on 2026-06-19 (85 600 is the day's lowest poll), 139 000 on 2026-10-18, +62 %; first 100 000 reading 2026-07-11 11:54:58 UTC after 99 900 at 11:45. Largest relative gain among channels starting above 10 000 (next: Tipps, Tests & News +47,6 %).
- Common start date used, so no first-poll glitch.
- sql/v15_subs.sql

<!-- B071 B-titles -->
### One collab, two wordings: "11 Profis" vs "11 Experten"
- fact: On 15 December 2024 four channels uploaded the same forum announcement; Steuer dein Leben and Smart-Live titled it "Mehr SmartHome geht nicht – 11 Profis, ein neues Forum!", smart home & more and SmartHome yourself wrote "11 Experten".
- fact (corrected): On 15 December 2024 six channels announced the same forum with the same title, one after another: Steuer dein Leben (07:15 UTC), Smart-Live (09:00) and smartrev (a Short, 17:07) wrote "11 Profis", smart home & more (10:00), SmartHome yourself (11:00) and Smartzeug (15:51, "ein Forum") wrote "11 Experten".
- de: Vier Kanäle haben am selben Tag dasselbe Video hochgeladen, zwei nannten sich darin Profis und zwei Experten.
- de (corrected): Sechs Kanäle haben am selben Tag dasselbe Forum angekündigt, drei nannten sich darin elf Profis und drei elf Experten.
- number: 4 videos, 2 wordings | n: 4 | window: 2024-12-15
- number (corrected): 6 videos, 2 wordings (3 / 3) | n: 6 | window: 2024-12-15
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- score (corrected): surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: anecdote; video ids pjhGfJZDKkA, SDFzbZRtE0w (Profis), 5gVrhBsHcX8, 1hBYIShBWi8 (Experten).
- verdict: WEAKENED: six channels used that title on 15 Dec 2024, not four (three "Profis", three "Experten")

v3 notes:
- Title search for "11 Profis" / "11 Experten" / "Mehr SmartHome geht nicht" finds two more: Smartzeug qI4Avdxm9YI ("Mehr Smart Home geht nicht - 11 Experten, ein Forum") and smartrev's Short 4nK6WG2da9o ("... 11 Profis, ein neues Forum! #shorts"). Meine smarte Welt posted the same forum that morning under a different title (-z_0Tw5VetA).
- The hourly relay 07:15, 09:00, 10:00, 11:00 UTC is a nicer detail than the wording split.
- sql/v16_collab_titles.sql

<!-- C075 C-thumbnails -->
### The wordiest and the most wordless thumbnails
- fact: SmarterAtHome puts 19 words on an average long-form thumbnail and never leaves one blank (0 of 77), while SmarthomeAssistent averages 1.1 words and leaves 65 % of its 548 long-form thumbnails without any text.
- de: SmarterAtHome schreibt im Schnitt 19 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text.
- number: 19,0 vs 1,1 words; no-text share 0,000 vs 0,648 | n: 77 / 548 | window: all
- source: thumbnail_features, videos, channels | sql: sql/08_text_most_least.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: WeLoveTech (20,3) tops the all-time average only because of its design before 2025 (first candidate); Aber Einfach (18,2) is the other steady high scorer.
- verdict: SURVIVES

v3 notes:
- Recount: SmarterAtHome 19,0 words, 0 of 77 blank; SmarthomeAssistent 1,1 words, 64,8 % of 548 blank. WeLoveTech 20,3 and Aber Einfach 18,2 as in the caveat. These are OCR word counts from thumbnail_features; I could not look at the images.
- sql/v17_text_words.sql

<!-- D079 D-language -->
### SmartHütte laughs for the whole scene
- fact: Of all 2 322 "[Gelächter]" tags YouTube's captions put into the corpus, 1 100 (47 %) come from SmartHütte's 33 videos, 14 per hour of talk.
- de: Fast die Hälfte aller Lacher, die YouTube in unseren 13.300 Transkripten markiert, kommt aus den 33 Folgen der SmartHütte.
- number: 1 100 / 2 322; 14,2 per hour; 22 of 33 videos | n: 2 322 tags in 228 videos | window: all
- source: transcript_segments, analysis_video, videos, channels | sql: sql/07_laughter_tags.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: only YouTube's newer auto captions write sound tags, so channels whose videos got the old ASR cannot score; SmartHütte is also a multi-person talk format.
- verdict: SURVIVES

v3 notes:
- Recount (case-insensitive, most tags are lowercase "[gelächter]"): 2 322 tags in 228 videos; SmartHütte 1 100 (47 %) in 22 of its 33 transcribed videos, 77,7 h of runtime, 14,2 per hour. Next: verdrahtet 141, Tristans Smartes Heim 137.
- "in unseren 13.300 Transkripten" is right for the set of transcripts searched.
- sql/v18_laughter.sql

<!-- E083 E-sponsors -->
### One e-bike insurance link in 516 descriptions since 2020
- fact: The sponsor link bit.ly/helden-bike (Helden E-Bike-Versicherung) is in the current description of 516 Tipps, Tests & News videos, published from 11 Mar 2020 to 18 Oct 2026; in the LLM subset Helden is the most frequent sponsor of all (147 of 323 analysed videos of the channel).
- de: Der häufigste Sponsor im Datensatz ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, die bei Tipps, Tests & News seit 2020 in 516 Videobeschreibungen steht.
- de (corrected): Der häufigste Sponsor in unseren KI-Auswertungen ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, deren Link bei Tipps, Tests & News in 516 Videobeschreibungen steht.
- number: 516 descriptions, 1 channel, 6,5 years | n: 2 282 descriptions of the channel, 21 399 overall | window: 2020-03-11 to 2026-10-18
- source: video_descriptions, analysis_llm_video | sql: sql/09_helden_link.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- score (corrected): surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: A link in a description template is not a spoken ad read; the channel may have pasted it into old descriptions in bulk.
- verdict: WEAKENED: 516 is right, but "seit 2020" is the age of the oldest video carrying the link, not when the link was added (it is in every description version we ever saw, consistent with a bulk paste), and "häufigster Sponsor" holds only in the LLM subset

v3 notes:
- Recount: bit.ly/helden-bike in the current description of 516 Tipps, Tests & News videos (published 2020-03-11 to 2026-10-18), of 2 282 for the channel; the same 516 have it in any stored version, so no edit added it while we watched.
- LLM subset: Helden variants in description.sponsors of 147 videos, all of them Tipps, Tests & News, ahead of Grashüpfer 91 (90 of them SmartHomeFox) and ecoflow 59. Amazon affiliate tags reach 159 but are not a sponsor. "Häufigster Sponsor" holds for the LLM subset only, so the sentence says so (corrected).
- sql/v19_helden.sql

<!-- F087 F-replayed -->
### How-to videos are watched more evenly
- fact: Long-form videos with "Anleitung", "Tutorial", "einrichten", "So geht's" and similar in the title have a median marker score of 0,25 vs 0,16 for the rest, and more than twice the share of markers above 0,5 (17 % vs 7 %). With a channel fixed effect and log duration the gap is +0,04 (p < 0,001); within channel, how-tos are flatter in 8 of 10 channels.
- de: Anleitungen werden gleichmäßiger angeschaut, bei ihnen sind mehr als doppelt so viele Stellen fast so beliebt wie die Spitze wie bei anderen Videos.
- de (corrected): Anleitungen werden gleichmäßiger angeschaut: Bei ihnen sind mehr Stellen wenigstens halb so beliebt wie die Spitze als bei anderen Videos desselben Kanals.
- number: median score 0,25 vs 0,16; markers above 0,5: 17 % vs 7 %; FE +0,043 | n: 147 how-to vs 1 505 | window: all
- source: heatmap_markers, videos, channels | sql: sql/11_howto_flatter.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- score (corrected): surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: How-to is a title regex, not a label; the within-channel gap is small in most channels and large in SmarthomeAssistent and Jan Pörtner.
- verdict: WEAKENED: the "more than twice" is pooled; with a channel fixed effect the gap is +0,04 on the median score, and a score above 0,5 means half the peak, not "almost as popular as the peak"

v3 notes:
- Own run with the explorer's regex (n 175 how-to vs 1 658, premieres kept): median score 0,259 vs 0,163, share of markers above 0,5 18 % vs 7 %, channel FE + log duration +0,039 (p < 0,001), flatter in 8 of 10 channels. Narrow regex (Anleitung/Tutorial/Schritt für Schritt/how to, n 86): FE +0,023, p 0,045, 3 of 5 channels. Without SmarthomeAssistent and Jan Pörtner: +0,032.
- So the direction is robust, the doubling is not a within-channel number. The de line overstated 0,5 as "fast so beliebt wie die Spitze" (corrected).
- sql/v20_howto.py

<!-- G091 G-rhythm -->
### 63 Shorts in one day from the IFA floor
- fact: On 7 September 2026, Jan Pörtner published 63 Shorts between 06:30 and 19:05, nearly all titled "… | IFA 2026". It is the most uploads by one channel in one day and makes that day the busiest in the corpus (98 uploads).
- de: Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen.
- number: 63 | n: 23 210 | window: all
- source: videos, channels | sql: sql/07_busiest_day.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Second place is Tipps, Tests & News with 29 on 2026-06-05. Jan Pörtner's Shorts share went from 14 % (2022) to 83 % (2026), so this fits a trend, not a one-off.
- verdict: SURVIVES

v3 notes:
- Recount: Jan Pörtner 63 Shorts on 2026-09-07, 04:30 to 17:05 UTC (06:30 to 19:05 Berlin), 59 titled "IFA 2026". Busiest day overall 98 uploads (UTC and Berlin day agree). Second place by one channel: Tipps, Tests & News 30 on 2026-06-05 by UTC day (29 by Berlin day).
- sql/v21_busiest_day.sql

<!-- H095 H-durations -->
### The most common exact length is 8:02
- fact: Among 13.189 long videos, the most common exact duration is 482 seconds (8:02, 25 videos), 481 seconds (8:01, 24) is third, while exactly 8:00 has only 9; the 49 videos at 8:01 or 8:02 come from 19 channels.
- de: Die häufigste Videolänge in der ganzen Nische ist genau acht Minuten und zwei Sekunden, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt.
- de (corrected): Genau acht Minuten lang sind nur elf Videos, acht Minuten und eine oder zwei Sekunden dagegen fünfzig, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt.
- number: 482 s = 25 videos, 481 s = 24, 480 s = 9 | n: 13.189 long videos | window: all
- number (corrected): 481 s = 24, 482 s = 26, 480 s = 11; 609 s = 25 | n: 15 012 long videos (premieres kept) | window: all
- source: videos | sql: sql/01_most_common_duration.sql | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- score (corrected): surprise 2 concrete 2 robust 0 tellability 2 visual 0 = 6
- caveat: Counts per second are small; 609 s (10:09) has 24 too, so 8:02 wins by one video. Steuer dein Leben alone has 12 of the 49.
- verdict: WEAKENED: with premieres kept 482 s still leads by one video (26 vs 25 at 609 s); without Steuer dein Leben it drops to fourth; the robust form is 8:01 + 8:02 = 50 vs 8:00 = 11

v3 notes:
- Recount over all 15 012 long videos (the explorer's 13 189 dropped the Streams tab): 482 s 26 videos (13 channels), 609 s 25, 289 s 24, 481 s 24. The superlative holds by one video. Without Steuer dein Leben (12 of the 50 at 8:01/8:02): 289 s 24, 609 s 23, 533 s 22, 482 s 22.
- The step at 8:00 is the stable part: 478 to 480 s have 19, 13, 11; 481 and 482 s have 24 and 26; 480 to 489 s 155 vs 470 to 479 s 121.
- sql/v22_common_duration.sql

<!-- H099 H-durations -->
### Long videos got five times longer since 2010, and a quarter longer within channels
- fact: The median long video went from 3,1 minutes (2010) to 15,0 minutes (2026), and the share of 10-minute-plus videos from 9,7 % (2015) to 77,7 % (2026); within the same channels the median grew by 26 % from 2019–2021 to 2025–2026 (15 of 16 channels longer, all 16 with a higher 10-minute share).
- de: Ein typisches langes Video in der Nische dauerte 2010 drei Minuten und heute fünfzehn, und drei von vier sind inzwischen länger als zehn Minuten.
- number: 3,1 → 15,0 min, 9,7 % → 77,7 % ≥ 10:00, within channel ×1,26 | n: 13.109 long videos since 2010, 16 channels for the within check | window: 2010-01-01 to 2026-10-18
- source: videos | sql: sql/04_median_duration_by_year.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 1 = 7
- caveat: Most of the long-run rise is composition (3 channels in 2010, 31–38 since 2023); only the +26 % within-channel number survives a channel fixed effect.
- verdict: SURVIVES

v3 notes:
- Recount with premieres kept: 3,1 min (2010) to 14,7 min (2026), 10-minute share 10,1 % (2015) to 76,5 % (2026); dropping the Streams tab gives the explorer's 15,0 min and 77,7 %. Either rounds to "fünfzehn" and "drei von vier".
- Within channel (18 channels with at least 20 long videos in 2019 to 2021 and 2025 to 2026): 16 longer, median ratio 1,2, all 18 with a higher 10-minute share. The de line describes the niche as it is, composition included; fine as long as nobody says creators made their videos five times longer.
- sql/v23_duration_year.sql

<!-- I103 I-history -->
### Daniel Klozbücher's channel was "apfelcast" for 15 years
- fact: The channel now titled "Daniel Klozbücher / IT-ION GmbH" (handle it-ion) opened on 2010-06-01 with "Über Apfelcast..." (uGZgITd2RoI) and announced the change on 2025-06-22 with "Das Ende von apfelcast… der Beginn von etwas Neuem!" (cTvtF4Hc80A); in between it posted 75 videos in 2010 and none in 2017.
- de: Der Kanal von Daniel Klozbücher hieß fünfzehn Jahre lang apfelcast und war ein Mac-Kanal, bevor er sich im Juni 2025 neu benannt hat.
- de (corrected): Der Kanal von Daniel Klozbücher hieß bis Juni 2025 apfelcast und hat 2010 mit Mac-Tipps angefangen.
- number: 2010-06-01 to 2025-06-22 | n: 620 videos | window: all
- source: videos, channels | sql: sql/12_apfelcast_rename.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- score (corrected): surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: the rename is read from video titles; `channels` keeps no name history, so the exact rename date on YouTube is not in the data.
- verdict: WEAKENED: it was a Mac channel only in 2010 to 2014 (31 of 75 titles Apple in 2010, 0 to 5 a year from 2019); under the apfelcast name it had become a server and smart-home channel years before the 2025 rename

v3 notes:
- Recount: first video uGZgITd2RoI "Über Apfelcast..." 2010-06-01, then Mac tips ("Papierkorb vollständig entleeren", "Dashboard Widget"); cTvtF4Hc80A "Das Ende von apfelcast…" 2025-06-22; 620 videos, 75 in 2010, none in 2017 (2 each in 2016 and 2018).
- Apple keywords in titles: 2010 31/75, 2011 30/71, 2013 10/51, 2019 to 2024 0 to 5 a year while smart-home/server keywords run 12 to 24 a year. "Fünfzehn Jahre ... ein Mac-Kanal" is wrong (corrected).
- sql/v24_apfelcast.sql

<!-- I107 I-history -->
### Tipps, Tests & News went from 19 to 223 uploads a month
- fact: Tipps, Tests & News uploaded 19 videos in May 2026 and 223 in June 2026, 200 of them Shorts, and has stayed above 120 a month through September; it had uploaded in every one of the 19 years from 2008 to 2026, the only channel to do so.
- de: Tipps, Tests & News hat im Mai 2026 noch 19 Videos hochgeladen und im Juni 223, fast alles Shorts.
- number: 19 → 223 per month; 19 of 19 years | n: 2 301 videos | window: 2026-04 to 2026-10-18
- source: videos | sql: sql/10_tipps_tests_history.sql, sql/06_longest_silence.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: June 2026 is also when we onboarded the channel (Shorts first_seen 2026-06-19 to 06-22); other channels show no Shorts step that month, so it looks real, but it overlaps the upload-behaviour theme.
- verdict: SURVIVES

v3 notes:
- Recount: May 2026 19 uploads (4 Shorts), June 223 (200 Shorts), July 126, Aug 137, Sep 122. 19 distinct upload years 2008 to 2026, the only channel with 19 (next appgefahren 17).
- Onboarding check: the Shorts run starts on 2026-06-03, sixteen days before we onboarded the channel on 06-19, and 2025 had 0 to 5 Shorts a month. So it is the channel, not our collector.
- sql/v25_ttn_monthly.sql

<!-- J111 J-comments -->
### Tipps, Tests & News: 25 comments on 239,000 views
- fact: Across 18 long-form uploads from 24 August to 3 October 2026, Tipps, Tests & News collected 25 comments on 238,672 views (0.1 per 1,000). Marc testet... gets 4.6 per 1,000 and Techpool 3.5 in the same window.
- de: Die 18 neuen Testvideos von Tipps, Tests & News seit Ende August haben zusammen fast 240.000 Aufrufe und gerade einmal 25 Kommentare.
- de (corrected): Unter den 18 neuen Testvideos von Tipps, Tests & News seit Ende August mit zusammen fast 240.000 Aufrufen haben wir gerade einmal 25 Kommentare gefunden.
- number: 0,08 median, 25 / 238.672 | n: 225 videos on 35 channels (18 for this channel) | window: published 2026-08-24 to 2026-10-03, views as of 2026-10-17/18
- source: comment_counts, videos, video_stats_latest | sql: sql/12_comments_per_1000_views.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: This compares channels, which trap 12 warns about. It rests on the October fetch sprint being complete for these videos, and most channels have fewer than 5 videos in the window.
- verdict: SURVIVES

v3 notes:
- Recount: 18 long-form uploads 2026-08-24 to 2026-10-03, 25 collected comments, 238 672 views, 0,10 per 1 000 (median 0,08). All 18 were fetched between 2026-10-11 and 10-18, none flagged comments_disabled, so it is not a fetch gap. Next lowest among fully fetched channels: CTech&Media 0,59; Marc testet... 4,7, Techpool 5,3.
- pixeledi Tech Hub and smarterkram | Olli show 0 but their last fetch is from August or September, so they are not comparable; leave them out as the explorer did.
- De line now says "haben wir gefunden" (collected, not YouTube's counter).
- sql/v26_comments_per_view.sql

<!-- K115 K-network -->
### 94 % of all channel pairs share a commenter
- fact: 1,019 of the 1,081 possible channel pairs (94.3 %) share at least one commenter; without the two channels with the fewest collected commenters (SmartHütte 2, FERNBEDIENT 23) it is 981 of 990 (99.1 %).
- de: Von allen möglichen Kanal-Paaren teilen sich 94 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %.
- number: 94.3 %; 99.1 % | n: 47 channels, 1,081 pairs | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels) | sql: analysis/funfacts-2026-10-18/K-network/sql/03_pairs_connected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: One shared commenter is a low bar; a creator commenting on a colleague's channel counts too.
- verdict: SURVIVES

v3 notes:
- Recount from analysis_network scope channels (generated 2026-10-18 21:25): 47 nodes, 1 019 edges, minimum weight 1, so 1 019 of 1 081 pairs (94,3 %); without SmartHütte (2 commenters) and FERNBEDIENT (23) 981 of 990 (99,1 %).
- For the low-bar caveat: 837 pairs (77 %) share at least 10 commenters, 364 at least 100.
- sql/v27_pairs.sql

<!-- L119 L-music-posts -->
### Shorts credit music less often than long videos
- fact: Of the 9 001 videos we checked for music credits, 263 (2,9 %) have one, and Shorts (2,4 %) credit music less often than long-form videos (6,6 %, still 3,5 % without T-Flow's "Charm").
- de: Man würde denken, Shorts sind voller Musik, aber nur 2,4 % der Shorts nennen überhaupt einen Song, bei langen Videos sind es 6,6 %.
- number: 263 of 9 001 (2,9 %); Shorts 186 of 7 827 (2,4 %); long-form 77 of 1 174 (6,6 %), ex T-Flow 39 of 1 129 (3,5 %) | n: 9 001 covered videos | window: videos polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos | sql: sql/04_music_credit_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 1 = 7
- caveat: YouTube only shows "Music" when it recognises a track (Content ID or its audio library); original or unrecognised background music is invisible, so this is "credited", not "used".
- verdict: BROKEN: the long-form rate comes from three channels with a credited intro track (T-Flow 38/45, Steuer dein Leben 20/21, Aber Einfach 12/12); without them long-form is 0,6 %, and inside most channels Shorts credit more often, not less

v3 notes:
- Recount: covered subset 9 001 videos, Shorts 186/7 827 (2,4 %), long 77/1 174 (6,6 %). Matches.
- Within channel (at least 20 of each covered): Shorts credit more in Alex Kly 18/386 vs 0/20, SmartHomeFox 13/604 vs 0/33, SmarthomeAssistent 13/218 vs 0/76, appgefahren 27/380 vs 0/28, Smart Dome 11/92 vs 0/26, Techpool 6/65 vs 0/35. The pooled gap is composition.
- sql/v28_music.sql

<!-- M123 M-scale -->
### A new long video gets 130 check-ins on day one, a new Short five
- fact: Since the August blackout a new long-form video is polled about every 9,1 minutes in its first 24 hours (131 polls), a new Short about every 4,9 hours (5 polls); in June the long-form cadence was 5,4 minutes.
- de: Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal.
- number: long-form 131 polls, median gap 9,1 min; Shorts 5 polls, median gap 291,2 min (2026-08-16 to 2026-10-16); June long-form 5,4 min, 217 polls | n: 402 long-form, 1 015 Shorts | window: published 2026-08-16 to 2026-10-16 (monthly breakdown in the SQL from June)
- source: video_stats, videos | sql: sql/06_day_one_long_vs_short.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Only videos discovered within 1 h of publishing; the nominal hot cadence is 5 min, so long-form is now polled at roughly half the nominal rate.
- verdict: SURVIVES

v3 notes:
- Recount (published 2026-08-16 to 10-16, first seen within 1 h): long-form 392 videos, median 136 polls in the first 24 h, median gap 9,1 min; Shorts 1 002 videos, 5 polls, median gap 291 min. The explorer's 131 / 402 differ by edge cases only; "rund 130-mal" holds.
- A collector fact, not a creator fact; fine for the open-data page.
- sql/v29_day_one_polls.sql

<!-- M127 M-scale -->
### No video has everything
- fact: Not one of 23 210 videos appears in all 15 per-video tables; 88 appear in 14 (all missing only `video_music`), with c't 3003's "RAM-Krise: Was übrig bleibt" (0A45pj7V7H0) the most polled of them; coverage is 57,4 % transcript, 21,9 % LLM analysis, 8,8 % heatmap, 6,9 % storyboard.
- de: Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 88 Videos, denen nur die Musikliste fehlt.
- number: 0 with 15/15; 88 with 14/15; transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 %, ad segments 4,0 %, music 1,2 % | n: 23 210 | window: snapshot
- source: videos plus 15 per-video tables | sql: sql/11_coverage.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 1 = 7
- caveat: `video_music` only exists for videos that credit songs, so "everything" is a slightly unfair bar; long-form coverage is higher (transcript 59,0 %, LLM 33,5 %).
- verdict: SURVIVES

v3 notes:
- Recount with the same 15 tables: 0 videos in all 15, 88 in 14, none of the 88 has video_music; the most any music video reaches is 13. Coverage transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 %, ad segments 4,0 %, music 1,2 %.
- sql/v30_coverage.sql

<!-- A131 A-growth -->
### Steuer dein Leben lost subscribers despite 75 uploads
- fact: Steuer dein Leben went from 39,000 to 38,500 subscribers since 19 June while publishing 75 videos; it is the only channel with at least 10 uploads in the window that shrank.
- de: Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren.
- number: 39,000 -> 38,500 (-500, -1.3 %); 75 uploads (62 Shorts) | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Display rounding is 100 at this size, so -500 is five steps, small but real. Its peak in the window was 39,500.
- verdict: SURVIVES

v3 notes:
- Recount on daily maxima: Steuer dein Leben 39 000 on 2026-06-19, 38 500 on 2026-10-18, peak 39 500 in mid-August; 75 uploads since 06-19 (62 Shorts). Only shrinking channels: Steuer dein Leben, TechLicious and SmarterAtHome, the last two with 0 uploads. So it is the only shrinking channel with at least 10 uploads.
- sql/v15_subs.sql

<!-- D135 D-language -->
### "Hallo" opens a third of all videos
- fact: 35 % of long-form videos start with "Hallo" (3 043), and the caption line "Hallo und herzlich willkommen zu einem" appears word for word in 670 videos across 12 channels, the most repeated line in the corpus.
- de: Jedes dritte Video fängt mit „Hallo“ an, und der Satz „Hallo und herzlich willkommen zu einem“ steht wortgleich in 670 Videos von zwölf Kanälen.
- number: 3 043 (35,3 %); 670 videos, 12 channels; WeLoveTech since 2024: 318 of 324 open with "Hallo und herzlich willkommen" | n: about 8 600 long-form videos with >= 300 tokens | window: all
- source: analysis_video (opener), transcript_segments, videos | sql: sql/08_openers.sql, sql/s02_most_repeated_segment.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: segment boundaries follow caption timing, so the exact-line count undercounts. c't 3003's "Guckt mal hier" (119 of 229 videos) is in the same sql but known to fans.
- verdict: SURVIVES

v3 notes:
- Recount: 8 626 long-form videos with at least 300 tokens. Opener starting with "hallo" literally: 2 606 (30,2 %); allowing up to two sound tags first ("[musik] hallo"): 3 318 (38 %). The explorer's 3 043 (35,3 %) strips tag words and sits between my two. "Jedes dritte" holds for all three.
- Exact segment "hallo und herzlich willkommen zu einem": 670 videos, 12 channels, the most frequent non-tag segment in the corpus ("[musik]" is 4 400). Only 8 of 45 channels open with Hallo in most videos, so it is a few channels' habit.
- sql/v31_hallo.sql

<!-- E139 E-sponsors -->
### c't 3003 viewers skip the ad harder than Spiel und Zeug viewers
- fact: Inside sponsor reads the replay score is 0.55 of the surrounding minute for c't 3003 (n 115) but 0.73 for Spiel und Zeug (n 108); the spike at the end of the ad is also higher at c't (59 of 112 vs 46 of 104 videos have their peak there).
- de: Das Publikum von c't 3003 spult deutlich häufiger über die Werbung als das von Spiel und Zeug.
- number: 0,55 vs 0,73 median ratio; 61,6 % vs 44,2 % peak at ad end | n: 115 / 108 videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py, sql/01_peak_at_ad_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 1 = 6
- caveat: Placement differs (c't at 75 s, Spiel und Zeug at 6 min), and the heatmap is normalised per video, so part of the gap may be position, not audience.
- verdict: BROKEN: the gap is placement; c't 3003 reads at about 75 s, Spiel und Zeug at about 6 min, and for reads starting in the first two minutes the ratios are 0,56 (c't, n 107) vs 0,60 (Spiel und Zeug, n 13)

v3 notes:
- Own ratio: c't 3003 0,56 (n 118), Spiel und Zeug 0,68 (n 119); E has 0,55 vs 0,73. Peak at ad end with the settled rule: 69/116 (59 %) vs 46/109 (42 %).
- Holding the position fixed removes most of the gap (first two minutes 0,56 vs 0,60); Spiel und Zeug's reads at 2 to 5 min give 0,72, at 5 to 10 min 0,68. The heatmap is normalised per video, so an early read competes with the intro, a late one does not. "Das Publikum spult häufiger" is not supported.
- sql/v09_dip_inside.py

<!-- F143 F-replayed -->
### The ending is the peak in almost no channel
- fact: In 8 of 18 channels with 10+ long-form heatmap videos, not a single video has its peak in the last 10 % (WeLoveTech 0 of 131, haus:automation 0 of 97, appgefahren 0 of 44). The highest share is Jan Pörtner with 1 of 12.
- fact (corrected): In 9 of 21 channels with 10+ long-form heatmap videos, not a single video has its peak in the last 10 % (WeLoveTech 0 of 170, haus:automation 0 of 142, appgefahren 0 of 44). The highest share is Alex Kly with 1 of 13.
- de: Bei haus:automation und WeLoveTech ist in keinem einzigen von zusammen 228 Videos das Ende die meistgesehene Stelle.
- de (corrected): Bei haus:automation und WeLoveTech ist in keinem einzigen von zusammen 312 Videos das Ende die meistgesehene Stelle.
- number: WeLoveTech 0/131, haus:automation 0/97, appgefahren 0/44; corpus 41/1 652 | n: 1 652 | window: all
- number (corrected): WeLoveTech 0/170, haus:automation 0/142, appgefahren 0/44; corpus 44/1 833 | n: 1 833 | window: all
- source: heatmap_markers, videos, channels | sql: sql/06_peak_in_last10.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: Overlaps with "Nobody wants the last five percent"; use it as the per-channel follow-up, not on its own.
- verdict: WEAKENED: with premieres kept the counts are larger and the claim stronger: WeLoveTech 0 of 170, haus:automation 0 of 142, corpus 44 of 1 833

v3 notes:
- The explorer dropped the Streams tab (WeLoveTech flags 102 of 105 long uploads since May). Keeping premieres: 1 833 long-form heatmap videos, 44 with the peak in the last 10 % (2,4 %).
- Score unchanged; only the numbers move. Still overlaps "Nobody wants the last five percent".
- sql/v32_peak_last10.sql

<!-- G147 G-rhythm -->
### Back after twelve years
- fact: Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; achNina (1,475 days, 2016 to 2020) and Richard Polzer (1,617 days) follow.
- fact (corrected): Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; Richard Polzer (1,617 days) and achNina (1,476 days, 2016 to 2020) follow.
- de: Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video.
- number: 4.698 days (12 years 10 months) | n: 47 channels | window: all
- source: videos | sql: sql/09_longest_comeback.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Only public videos are visible; deleted or private videos from the gap would not show up.
- verdict: SURVIVES

v3 notes:
- Recount: 4 698 days, 2008-02-21 17:58 to 2021-01-01 18:21 UTC; the 2008 video is the channel's only upload before 2021. Second Richard Polzer 1 617, third achNina 1 476 (the fact had them in the wrong order).
- sql/v33_longest_gap.sql

<!-- I151 I-history -->
### Rise and fall of smart-home brands in titles, 2015 to 2026
- fact: Averaged over channels, FHEM peaked in 2016 (14.3 % of titles) and has had no title since a smartrev news episode on 2023-02-15; Homematic fell from 17.6 % (2015) to 0.2 %, Alexa from 9.7 % (2017) to 0.3 %; Matter, Thread and KI all hit their highest share in 2026; KI grew fastest (1.0 % → 3.3 % of titles from 2024 to 2026, in 30 channels). The last openHAB title is CTech&Media's "openHAB nach über 2 Jahren - besser als Home Assistant?" (nFVQD3l18J4, 2023-09-04).
- de: FHEM stand 2016 in jedem siebten Titel, seit Februar 2023 in keinem mehr, und der letzte openHAB-Titel im ganzen Datensatz fragt, ob es besser als Home Assistant ist.
- de (corrected): 2016 stand FHEM bei haus:automation in jedem einzelnen Titel, seit Februar 2023 in keinem Titel mehr, und der letzte openHAB-Titel im ganzen Datensatz fragt, ob es besser als Home Assistant ist.
- number: FHEM 14,3 % → 0; Homematic 17,6 % → 0,2 %; Alexa 9,7 % → 0,3 %; KI 1,0 % → 3,3 % | n: 23 210 titles, 4 to 41 channels per year | window: 2015 to 2026-10-18
- source: videos, channels | sql: sql/01_brand_rise_and_fall.py, sql/04_brand_first_last.py | figure: figures/mit-hinweisen/brand_rise_and_fall.png, figures/ohne-hinweise/brand_rise_and_fall.png (data figures/brand_rise_and_fall.csv)
- score: surprise 1 concreteness 1 robustness 1 tellability 1 visual 2 = 6
- score (corrected): surprise 1 concreteness 1 robustness 0 tellability 1 visual 2 = 5
- caveat: early years have 4 to 9 channels and single channels drive peaks (FHEM = haus:automation, Homematic = verdrahtet, Alexa 2017 = SmarthomeAssistent); hence the channel-balanced mean (channels with ≥ 10 uploads that year).
- verdict: WEAKENED: the 14,3 % for FHEM in 2016 is one channel: haus:automation had FHEM in all 23 of its 2016 titles, the other six channels in none; pooled it is 23 of 308 (7,5 %)

v3 notes:
- Own regexes, channel-balanced mean over channels with at least 10 uploads that year: FHEM 14,3 % (2016, 7 channels), Homematic 17,6 % (2015, 4 channels, all 36 from verdrahtet), Alexa 9,7 % (2017, 52 of 58 from SmarthomeAssistent), KI 1,0 % (2024) to 3,3 % (2026, 30 channels). Last FHEM title smartrev gavNLI72IKI 2023-02-15, last openHAB title CTech&Media nFVQD3l18J4 2023-09-04. All match.
- The numbers are right but every early peak is one channel, so "in jedem siebten Titel" misleads (corrected). The KI rise and the last-title anecdotes are the solid parts.
- sql/v34_brand_titles.py

<!-- J155 J-comments -->
### A third of "comments disabled" just hadn't gone live yet
- fact: 425 videos are flagged comments_disabled, but for 140 of them our last fetch happened before the video went public (premieres and scheduled streams) and was never repeated. With those removed, livestreams have comments off 3.4 % of the time, normal videos 1.2 % and Shorts 0.7 %.
- de: Von 425 Videos mit abgeschalteten Kommentaren waren 140 in Wahrheit nur noch nicht online, als wir nachgesehen haben.
- number: 140 / 425; 3,4 % / 1,2 % / 0,7 % | n: 23,210 videos | window: all
- source: comment_counts (comments_disabled, last_fetched_at), videos | sql: sql/11_comments_disabled.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: This is a fact about our collector more than about creators. Spiel und Zeug's 48 remaining videos are mostly old livestreams and 0-view (probably members-only) videos.
- verdict: SURVIVES

v3 notes:
- Recount: 425 flagged, 140 with last_fetched_at before published_at. Without those: Streams tab 3,6 %, normal 1,2 %, Shorts 0,7 % (explorer 3,4 %, denominator choice). Inside the Streams tab, premieres under an hour 35 of 1 597, longer streams 27 of 226.
- sql/v35_comments_disabled.sql

<!-- K159 K-network -->
### Intel and Reolink: on 20 channel maps, never together
- fact: Intel and Reolink are both nodes on 20 channels' brand maps but are never linked on any of them; across all transcripts Intel is named in 261 videos and Reolink in 195, together in only 2.
- de: Intel und Reolink kommen bei 20 Kanälen vor, aber praktisch nie im selben Video, von über 450 Videos nennen nur zwei beide.
- number: 20 maps, 0 edges; 261 / 195 / 2 videos | n: 47 brand maps, 13,321 transcripts | window: all
- source: analysis_network (scope brands:<channel>), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/11_brand_never_together.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A brand-map edge needs 2 co-mentioning videos of the same channel; the two are probably unrelated product worlds (processors vs cameras) rather than rivals, which makes this weaker than it sounds; I did not check what the Intel mentions are about.
- verdict: BROKEN: 261 Intel and 201 Reolink videos out of 13 321 transcripts would co-occur 3,9 times by chance; 2 or 3 is chance level, not avoidance

v3 notes:
- Recount with a word boundary on intel: 261 Intel, 201 Reolink, 3 both (T-Flow iAo65z_MM5Y, simon42 VEfKwGqZTEo, smartrev 7rzoMtnHE_c). Independence predicts 261 x 201 / 13 321 = 3,9. 24 channels name both somewhere.
- Two unrelated product worlds not meeting is expected; the de line sells it as a surprise.
- sql/v36_intel_reolink.sql

<!-- L163 L-music-posts -->
### The channels that never credit a song
- fact: pixeledi Tech Hub has 2 334 videos in the covered subset (2 255 of them Shorts) and exactly one carries a music credit; Tipps, Tests & News has two in 1 015, and haus:automation none in 123.
- de: pixeledi Tech Hub hat über 2.300 Videos, die wir auf Musik geprüft haben, und genau eins davon nennt einen Song.
- number: 1 of 2 334 (pixeledi); 2 of 1 015 (Tipps, Tests & News); 0 of 123 (haus:automation) | n: 9 001 covered videos, 47 channels | window: polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos, channels | sql: sql/06_channels_never_credit_music.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Absence of a credit means YouTube recognised no track, not that the video is silent.
- verdict: SURVIVES

v3 notes:
- Recount in the covered subset: pixeledi Tech Hub 1 of 2 334 (2 255 Shorts), Tipps, Tests & News 2 of 1 015, haus:automation 0 of 123 (the largest channel with none; Tristans Smartes Heim 0 of 105, Marc testet... 0 of 94).
- Credits come from the same /next payload for Shorts and long videos (apps/worker/src/jobs/poll-stats.ts), and 186 Shorts elsewhere carry one, so pixeledi's 1 is not a parser blind spot.
- sql/v28_music.sql

<!-- M167 M-scale -->
### We have practically every video these channels ever published
- fact: YouTube lists 23 177 videos for the 47 channels and we hold 23 210; for 45 channels we have as many or more (28 exactly), only T-Flow Smart Home (−6) and appgefahren (−3) are short.
- de: Von den 47 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 28 Kanälen stimmt die Zahl auf das Video genau.
- number: 23 210 held vs 23 177 listed; 45 of 47 complete or more, 28 exact | n: 47 channels | window: latest channel_stats
- source: videos, channel_stats, channels | sql: sql/09_completeness.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: The extras are probably deleted, private or scheduled videos, so "complete" means count-complete, not checked id by id.
- verdict: SURVIVES

v3 notes:
- Recount against the latest channel_stats.video_count: 23 177 listed, 23 210 held, 45 channels complete or more, 28 exact, short T-Flow Smart Home -6 and appgefahren -3.
- sql/v37_completeness.sql

<!-- O171 O-what-works -->
### A title A/B test does not buy a head start inside the channel
- fact: 36 % of the sample ran a title A/B test (second title seen within 72 h, median 13 minutes after publication), and in 10 of 12 channels the tested uploads rank slightly lower in views at 72 h than the untested ones (median −13 percentile points), but the pooled within-channel test finds nothing (rho −0,057, p 0,18).
- de: Ein Titeltest verschafft einem Video im eigenen Kanal keinen Vorsprung: Getestete Videos liegen in 10 von 12 Kanälen sogar leicht hinter den ungetesteten.
- de (corrected): Ein Titeltest verschafft einem Video im eigenen Kanal keinen messbaren Vorsprung bei den Aufrufen nach drei Tagen.
- number: 10 against / 2 for of 12 channels; median per-channel difference −0,13; pooled p 0,18; number of title versions 8 − / 1 + of 9 | n: 507 videos (183 with a test) | window: 2026-05-25 to 2026-10-18
- source: video_titles, videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/06_ab_title_test.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 0 = 6
- score (corrected): surprise 2 concreteness 1 robustness 1 tellability 1 visual 0 = 5
- caveat: Fails the per-side split (pre 3 vs 3). Compares tested vs untested videos, not one variant vs another; a creator may test the titles they are least sure of. Say "no head start", never "tests hurt".
- verdict: WEAKENED: no difference at all in my own test (within-channel ranks, p 0,99); the "10 of 12 channels behind" is noise and should not be in the sentence

v3 notes:
- Own sample: long-form 2026-06-08 to 10-15, first seen within 3 h, 72 h window clear of the blackout, views at 72 h ranked within channel and side of 24 Aug: 733 videos, 269 with a second title within 72 h. Channels with at least 3 tested and 3 untested: pre 6 behind / 3 ahead (median -0,15), post 6 / 3 (median -0,05). Pooled within-channel ranks: Mann-Whitney p 0,99.
- So "no head start" survives, "sogar leicht hinter" does not (corrected). Tellability drops because the sentence is a null result.
- sql/v38_title_test.py

<!-- B175 B-titles -->
### A three-way title test that ran five weeks, and then a fourth title won
- fact: simon42's video x9T9Ap491KQ showed three titles side by side for 32 days (16 Aug to 17 Sep 2026); none of them is the title today, which is a new one that merges the leading hook "Fremde IPs" with the promise "so machst du ... sicher".
- de: Bei simon42 liefen drei Titel fünf Wochen lang gegeneinander, und am Ende kam ein vierter, der aus den beiden besten zusammengebaut ist.
- number: 32,0 days, 3 titles live, 4th title since 17 Sep | n: 1 video | window: 2026-08-16 to 2026-10-18
- source: video_titles, video_variants, videos | sql: analysis/funfacts-2026-10-18/B-titles/sql/03_longest_overlap_titles.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5 (kept as the "longest test" superlative)
- caveat: overlap is measured from video_titles seen-windows (player plus search); the fourth title is a creator edit, not an audience pick.
- verdict: SURVIVES

v3 notes:
- Recount: x9T9Ap491KQ (simon42, published 2026-08-16 06:30 UTC) had three titles seen from 06:37/06:47 that day until 2026-09-17/09-20; overlap of all three 32,0 days, the longest in video_titles (next 20,9). The fourth, current title appeared 2026-09-17 08:20.
- The three were not shown evenly: observation_n 3 807 ("Fremde IPs in meinem Smart Home") vs 506 vs 137. The current title combines the two most-seen ones, which fits the de line. 32 days is four and a half weeks; "fünf Wochen" is generous but fine spoken.
- sql/v39_simon42_titles.sql

## Final table

| id | fact title | explorer score | verdict | corrected score | note |
|---|---|---|---|---|---|
| E003 | The end of the ad is the most replayed moment | 10 | WEAKENED | 9 | settled with F011; two-channel fact (c't 3003, Spiel und Zeug) |
| C007 | WeLoveTech redesigned its thumbnails overnight in February 2025 | 9 | SURVIVES | 9 | exact recount; drop "at 1280 px only", the headline numbers are all widths |
| F011 | The most replayed moment is the second the ad ends | 9 | WEAKENED | 9 | same fact as E003, use one number: 117 of 244 |
| G015 | Scheduled uploads went from rare to almost half | 9 | SURVIVES | 9 | 10 of 11 long-running channels raised their :00 share; de: "nicht einmal jedes fünfzigste" |
| A019 | Shorts fade faster than long videos on every channel | 8 | WEAKENED | 7 | after 24 Aug c't 3003 and Spiel und Zeug go the other way; say "fast jeder Kanal" |
| B023 | Titles of long videos almost doubled in length, then stopped | 8 | SURVIVES | 8 | exact recount; plateau since 2021 holds within channel (+0,6) |
| C027 | Some channels A/B test nearly every thumbnail, others never | 8 | SURVIVES | 8 | exact recount from custom_slot; video_variants agrees |
| C031 | The palette: verdrahtet is two and a half times brighter than Tech_Sweety | 8 | SURVIVES | 8 | exact recount; medians give the same order |
| E035 | Like-and-subscribe reminders are skipped harder than the ads | 8 | BROKEN | – | position effect: reminders sit at 95 % of runtime; earlier ones dip less than ads |
| G039 | Ten channels, one minute: the Home Assistant Community Showcase | 8 | SURVIVES | 8 | exact recount; times are Berlin time (15:00 UTC in the data) |
| H043 | Techpool went from hour-long podcast to twelve-minute videos | 8 | SURVIVES | 8 | with premieres kept 534 long videos, last 50 at 12,1 min; same story |
| J047 | One in five collected comments is written by the creator | 8 | SURVIVES | 8 | exact; per-channel median is 34 %, so pooled is conservative; duplicate of K055 |
| J051 | Half of Smartzeug's comments get a heart, appgefahren's almost none | 8 | SURVIVES | 8 | exact recount (appgefahren 1 in 254) |
| K055 | Every fifth collected comment is from the creator | 8 | SURVIVES | 8 | exact; de fixed to "mehr als jeder fünfte"; duplicate of J047 |
| M059 | A quarter of new long videos get their description rewritten after upload | 8 | WEAKENED | 7 | 33 first edits are pre-release; after release the median first edit is 14 h, not 7 h |
| O063 | Face or no face is a channel decision, not a video decision | 8 | SURVIVES | 8 | 19 of 34 channels confirmed; de now uses that instead of the 14-channel sample |
| A067 | SmartHomeFox crossed 100,000 subscribers | 7 | SURVIVES | 7 | start is 85.800 on daily max (85.600 daily min); 100.000 first read 11 Jul 11:54 UTC |
| B071 | One collab, two wordings: "11 Profis" vs "11 Experten" | 7 | WEAKENED | 6 | six channels, not four: Smartzeug and smartrev's Short were missed |
| C075 | The wordiest and the most wordless thumbnails | 7 | SURVIVES | 7 | exact recount (OCR word counts, images not checked) |
| D079 | SmartHütte laughs for the whole scene | 7 | SURVIVES | 7 | exact recount (1.100 of 2.322, 14,2 per hour) |
| E083 | One e-bike insurance link in 516 descriptions since 2020 | 7 | WEAKENED | 6 | 516 right; "seit 2020" unprovable (likely bulk paste); "most frequent" is LLM subset only |
| F087 | How-to videos are watched more evenly | 7 | WEAKENED | 6 | direction holds with channel FE (+0,04), the doubling is pooled; de misread the 0,5 threshold |
| G091 | 63 Shorts in one day from the IFA floor | 7 | SURVIVES | 7 | exact recount; runner-up is 30 by UTC day, 29 by Berlin day |
| H095 | The most common exact length is 8:02 | 7 | WEAKENED | 6 | superlative wins by one video; tell the 8:00 step (11 vs 50) instead |
| H099 | Long videos got five times longer since 2010, and a quarter longer within channels | 7 | SURVIVES | 7 | 14,7 min / 76,5 % with premieres kept; within channel 16 of 18 longer |
| I103 | Daniel Klozbücher's channel was "apfelcast" for 15 years | 7 | WEAKENED | 6 | Mac channel only until about 2014, not for fifteen years |
| I107 | Tipps, Tests & News went from 19 to 223 uploads a month | 7 | SURVIVES | 7 | exact; the Shorts run starts 3 June, before our onboarding on 19 June |
| J111 | Tipps, Tests & News: 25 comments on 239,000 views | 7 | SURVIVES | 7 | exact; all 18 fetched 11 to 18 Oct; de says "gefunden" |
| K115 | 94 % of all channel pairs share a commenter | 7 | SURVIVES | 7 | exact; 77 % of pairs share 10 or more commenters |
| L119 | Shorts credit music less often than long videos | 7 | BROKEN | – | composition: three intro-jingle channels; within channel Shorts credit more |
| M123 | A new long video gets 130 check-ins on day one, a new Short five | 7 | SURVIVES | 7 | 136 vs 5 polls, gap 9,1 min vs 291 min |
| M127 | No video has everything | 7 | SURVIVES | 7 | exact recount (0 / 88) |
| A131 | Steuer dein Leben lost subscribers despite 75 uploads | 6 | SURVIVES | 6 | exact; the only other shrinking channels uploaded nothing |
| D135 | "Hallo" opens a third of all videos | 6 | SURVIVES | 6 | 30 to 38 % depending on tag handling, "jedes dritte" holds; 670 / 12 exact |
| E139 | c't 3003 viewers skip the ad harder than Spiel und Zeug viewers | 6 | BROKEN | – | position confound: same placement, same dip |
| F143 | The ending is the peak in almost no channel | 6 | WEAKENED | 6 | numbers change with premieres kept (0 of 312), claim gets stronger |
| G147 | Back after twelve years | 6 | SURVIVES | 6 | exact; runners-up were in the wrong order (Richard Polzer 1.617 before achNina 1.476) |
| I151 | Rise and fall of smart-home brands in titles, 2015 to 2026 | 6 | WEAKENED | 5 | every early peak is one channel; FHEM 2016 = haus:automation 23 of 23 |
| J155 | A third of "comments disabled" just hadn't gone live yet | 6 | SURVIVES | 6 | exact 140 of 425; rates 3,6 / 1,2 / 0,7 % |
| K159 | Intel and Reolink: on 20 channel maps, never together | 6 | BROKEN | – | co-mention is at chance level (3 seen, 3,9 expected) |
| L163 | The channels that never credit a song | 6 | SURVIVES | 6 | exact; Shorts and long use the same /next payload, so not a parser gap |
| M167 | We have practically every video these channels ever published | 6 | SURVIVES | 6 | exact recount |
| O171 | A title A/B test does not buy a head start inside the channel | 6 | WEAKENED | 5 | null holds (p 0,99); drop "sogar leicht hinter" |
| B175 | A three-way title test that ran five weeks, and then a fourth title won | 5 | SURVIVES | 5 | longest three-title overlap confirmed (32,0 days, next 20,9); exposure was uneven |
