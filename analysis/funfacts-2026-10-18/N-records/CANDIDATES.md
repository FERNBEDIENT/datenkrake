# N-records: superlatives, snapshot 2026-10-18 22:08 UTC

Explorer N produces no scored candidates, only the superlatives table. All paths under `sql/` are
relative to this folder. `run.py` runs every file read-only; `run_output.txt` holds the output of
the last full run (37 files, no errors). "corpus" = all 23 210 videos of the 47 channels;
"stats window" = video_stats/channel_stats 2026-05-25 to 2026-10-18; "window" for publish dates =
published_at >= 2026-05-25.

## Superlatives

| what | value | id | channel title | video title | window/n | sql file |
|---|---|---|---|---|---|---|
| Longest video (not Short, not livestream) | 36 001 s (10 h 0 min) | GUcQGlYtX7Q | Stecker Checker | White Noise - Stecker Checker Studio Edition | corpus; runner-up 11 822 s (WOGezrWV_d0, CTech&Media) | sql/01_longest_video.sql |
| Longest livestream (was_livestream) | 21 491 s (5 h 58 min) | _dD0Bj2k2gU | SmartHome yourself | Das erste mal Home Assistant installieren (Teil 2) | corpus, 1 823 livestreams | sql/02_longest_livestream.sql |
| Shortest non-Short | 11 s (an ended livestream) | _Qh0rw4C0Nk | Smartzeug | Podcast Folge 21 | corpus | sql/03_shortest_non_short.sql |
| Shortest non-Short, not a livestream | 61 s, 16 videos tie (e.g. SS4OXBCy3GY) | SS4OXBCy3GY | Smart-Live | Philips Hue Bridge per Matter mit Home Assistant verbinden und Geräte steuern | corpus | sql/03_shortest_non_short.sql |
| Longest Short | 60 s, 8 videos tie (e.g. fWSasylXYbE) | fWSasylXYbE | appgefahren | WhatsApp auf dem iPad nutzen, so geht's | only 371 of 8 198 Shorts have duration_s | sql/04_longest_short.sql |
| Fastest talker, video (paceStats.meanWpm) | 250,1 words/min | v4w7psGUG-Y | Techpool | Weihnachten wird Smart! - Govee Weihnachtsbeleuchtung mit Matter im Test | analysis_video, >= 500 tokens and >= 180 s; top 5 all Techpool | sql/05_fastest_talker_video.sql |
| Slowest talker, video | 32,9 words/min | LGJYBIEP1k0 | Tipps, Tests & News | Star Citizen - in Lorville "no fly" Zone fliegen #3 - PU 3.4.3.1049749 | same filter; bottom 5 all Star Citizen gameplay | sql/05_fastest_talker_video.sql |
| Fastest talker, channel (avgWordsPerMinute) | 206,2 words/min | UCGhqHo8Qfv1WSqFvK2eLugA | Techpool | | 416 transcribed videos; 47 channels | sql/06_talker_channel.sql |
| Slowest talker, channel | 107,7 words/min | UC5skEvfXKjNRnxtd5M5Yv9Q | Aber Einfach | | 202 transcribed videos | sql/06_talker_channel.sql |
| Longest current title | 115 characters | tbmr-BivL3g | pixeledi Tech Hub | TechTalk#8 Linux Mint, Distro Hopping, digitale Souveränität und Open Source mit @Nicht der Weisheit letzter Schluß | videos.title, corpus | sql/07_title_length.sql |
| Shortest current title | 3 characters | sm_UA6qSk30 | appgefahren | SEQ | corpus | sql/07_title_length.sql |
| Most distinct titles shown for one video | 11 | nzUDV-gLJQo | simon42 | Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅 | video_titles, 24 422 rows | sql/08_most_title_versions.sql |
| Most thumbnails for one video | 8 (8 distinct phash) | _HkbCXATNGY | simon42 | Die KI hat mein Garten-Dashboard gebaut - und es kann mehr als deins | thumbnails, 26 306 rows | sql/09_most_thumbnails.sql |
| Most title+thumbnail bundles for one video | 12 (7 titles, 5 thumbnails) | uiyfxtosuCk | simon42 | Ich habe 3 Monate mit Claude in Home Assistant gelebt — Das sind meine Erfahrungen | video_variants, 9 209 rows | sql/10_most_variants.sql |
| Oldest channel (first upload) | 2008-01-02 20:32 UTC | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | PointUI Home 1.01b (gpm9kniUshI) | 47 channels | sql/11_channel_age.sql |
| Youngest channel (first upload) | 2026-07-24 13:00 UTC | UCXHn09U_ix_Lk4URSoAiDig | FERNBEDIENT | Für 9 € schlägt IKEA alle: Smarte Steckdosen im Messtest (eYwGMY90Bow) | 47 channels | sql/11_channel_age.sql |
| Oldest video in the corpus | 2008-01-02 20:32:05 UTC | gpm9kniUshI | Tipps, Tests & News | PointUI Home 1.01b | corpus | sql/12_oldest_video.sql |
| Longest upload streak (consecutive weeks with an upload) | 215 weeks, 2022-06-27 to week of 2026-08-03 | UC6tOdC66bmw1PTYZ9Mxup0g | Steuer dein Leben | | corpus, Shorts included, Monday-start UTC weeks | sql/13_upload_streak.sql |
| Longest upload streak still running | 196 weeks, 2023-01-16 to week of 2026-10-12 | UCaI0fhScgG93rrjX0J5hr9w | SmarthomeAssistent | | same | sql/13_upload_streak.sql |
| Longest silence between two uploads | 4 698 days (12,9 years), 2008-02-21 to 2021-01-01 | UCe06G4hqXjUlYhB-rDmns4g | Tristans Smartes Heim | from vvME8t9jKos (EEE Pc Touchscreen Kalibrierung & Tests) to fs_qyQEm5Xo (01 Schritt-für-Schritt Installation von Home Assistant im Jahr 2022) | corpus | sql/14_longest_silence.sql |
| Longest current silence (last upload to export) | 1 176,6 days, last upload 2023-07-30 | UCrtm7z0VFSjLSMMgjHTOcGA | SmarterAtHome | last video ztCAdqanyTg | to 2026-10-18 22:08 | sql/14_longest_silence.sql |
| Longest single sponsor read (SponsorBlock) | 220,3 s, starts at 605 s of 2 379 s | ANR74_6UY2Y | simon42 | Dieses Dashboard ist bestimmt nicht perfekt, aber es ist verdammt nah dran 🤫 | 285 sponsorblock sponsor segments on 257 videos; 4 of top 5 are simon42 | sql/15_longest_sponsor_read.sql |
| Most ad segments on one video | 10 (2 SponsorBlock sponsor + 8 transcript points) | j5ZpnZKAZJs | c't 3003 | OpenAI: Übernehmt endlich Verantwortung! \| c't 4004 #38 | ad_segments, 1 114 rows, 464 videos | sql/16_most_ad_segments.sql |
| Biggest view rate between two consecutive polls | 77 761 views/h (+9 362 in 7,2 min, 79 016 → 88 378, 2026-09-06 21:42–21:49 UTC) | IyzcgOAgRbY | Spiel und Zeug | IFA 2026 - Die ultimative Zusammenfassung | polls 4 min to 2 h apart, from 2026-06-08, blackout excluded, dip glitches excluded | sql/17_biggest_hour_jump.sql |
| Biggest gain over one hour | +49 591 views (43 955 → 93 546, 2026-09-06 20:57–22:08 UTC) | IyzcgOAgRbY | Spiel und Zeug | IFA 2026 - Die ultimative Zusammenfassung | 60–75 min windows; pre-24-Aug best: O1q2prpYuDA verdrahtet +46 661 on 2026-06-12 | sql/18_biggest_hour_gain_rolling.sql |
| Biggest 24 h gain | +213 092 views (20 980 → 234 072, 2026-10-13 20:59 → 10-14 21:45 UTC) | KW1zuOAfiaQ | Spiel und Zeug | Apples neue Smarthome-Geräte | 24–26 h windows, from 2026-06-08, blackout excluded; 9 of top 10 are Spiel und Zeug or c't 3003 | sql/19_biggest_24h_gain.sql |
| Most viewed video overall | 3 666 831 views (Short) | kem6EjHg8Og | achNina | Viraler Magic Kartenscanner kommentiert Karten 💀🐟 | max observed views, warm tier, polled 2026-10-18 | sql/20_most_viewed.sql |
| Most viewed long-form video | 908 609 views | EC2WJcTMYiY | c't 3003 | Die Wahrheit über Temu \| Unsere Test-Bestellung | cold tier, last polled 2026-06-21, so a lower bound | sql/20_most_viewed.sql |
| Most viewed video published in the window | 852 083 views (Short) | g5WdodZbky4 | appgefahren | Warum habe ich das erst jetzt entdeckt? | published 2026-08-06; warm tier | sql/20_most_viewed.sql |
| Most viewed long-form video published in the window | 724 629 views | kiu5DGCIEBw | Alex Kly | Schaffe ich EXTREM Stromkosten mit dynamischen Stromtarif zu sparen? | cool tier, last polled 2026-09-24 | sql/20_most_viewed.sql |
| Most liked video | 45 990 likes (Short) | BwTSTivF8sQ | Spiel und Zeug | Das 10.000 EUR Waschbecken 🌊 #shorts | max observed likes, June to October | sql/21_most_liked.sql |
| Highest likes per view (>= 10 000 views) | 20,13 % (2 028 / 10 073, Short) | 0TdeEhG05q0 | WeLoveTech | Airseekers Tron \| Der Mulchroboter von einem anderen Stern \| Teaser | latest poll with likes; 7 359 videos | sql/22_likes_per_view.sql |
| Highest likes per view, long-form | 17,90 % (2 135 / 11 930) | a2TFdIoT7qE | Spiel und Zeug | 20.000 Abonnenten 🎉 VERLOSUNG | same; a giveaway video, polled 2026-06-20 | sql/22_likes_per_view.sql |
| Most credited songs on one video | 5 | QvfBKasKCwM | Spiel und Zeug | Watchparty: Apples „Weiter voraus" Event mit iPhones 14 & Co. | music_tracks, 288 tracks on 281 videos | sql/23_music.sql |
| Most credited artist | Anno Domini Beats, 38 tracks on 38 videos | | T-Flow Smart Home (all 38) | | music_tracks | sql/23_music.sql |
| Most comments collected on one video | 1 312 | rg2kWAtSZ7Y | CTech&Media | Pokemon Go GPS Hack ANDROID (NO ROOT)(Einfachste Methode) \| German \| CTechTV \| 4K | comment_counts.total_fetched (our coverage) | sql/24_comments.sql |
| Most collected comments per 1 000 views | 33,0 (49 on 1 483 views) | 06kK3Cs0dnI | Alles Automatisch | Ein Kommentar, ein Zertifikat und eine Bitte an euch | hot and warm tiers, >= 1 000 views | sql/24_comments.sql |
| Most subscribers | 437 000 | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | latest channel_stats | sql/25_subscribers.sql |
| Biggest channel changed hands | Tipps, Tests & News ahead of Spiel und Zeug for good from 2026-10-01 (417 000 vs 415 000) | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | daily max, 2026-06-19 to 10-18 | sql/37_biggest_channel_overtake.sql |
| Fewest subscribers | 18 | UCkiS_mf8Y6YkkVThPIn8uDQ | SmartHütte | | latest channel_stats | sql/25_subscribers.sql |
| Biggest subscriber gain, absolute | +141 000 (296 000 → 437 000, +47,6 %) | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | | 2026-06-20 to 2026-10-18 | sql/25_subscribers.sql |
| Biggest subscriber gain, relative | +3 333 % (3 → 103) | UCXHn09U_ix_Lk4URSoAiDig | FERNBEDIENT | | 2026-06-28 to 2026-10-18 | sql/25_subscribers.sql |
| Biggest subscriber gain, relative, >= 500 subscribers at start | +212,7 % (921 → 2 880) | UC66phreQvczj6k74rwLCqLQ | Carsten's world | | 2026-06-20 to 2026-10-18 | sql/25_subscribers.sql |
| Most videos per channel | 2 777 (2 256 Shorts) | UCJyUUL1IvGZCMTKK_nAIINA | pixeledi Tech Hub | | videos table | sql/26_videos_per_channel.sql |
| Fewest videos per channel | 9 | UCUCb8xPz36YBQrwlixHrZfw | Niels Maseberg | | videos table | sql/26_videos_per_channel.sql |
| Most uploads by one channel on one day | 63 Shorts on 2026-09-07 | UCmFmdM1ZMo0xJW-A4vMrcfw | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | | corpus, UTC day; seen live between 04:37 and 17:10 | sql/34_busiest_upload_day.sql |
| Longest description | 5 000 characters (YouTube's cap), 7 videos tie | K334Q0EBLt4 | WeLoveTech | DJI Osmo Mobile 8P Test \| Osmo FrameTap & KI Tracking für perfekte Smartphone Videos im Check | any version, 22 056 rows | sql/27_descriptions.sql |
| Most distinct descriptions on one video | 7 | wUQBquBVnCY | Alex Kly | Schluss mit Cloud: Die Wahrheit der IFA 2026 | video_descriptions | sql/27_descriptions.sql |
| Most links in one description | 79 URLs | elPoCEJrubI | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 \| Jans Netzwerk News #3 | http(s) URLs in any version | sql/27_descriptions.sql |
| Most transcript words in one video | 51 996 tokens | mP6Gorp-uaU | Alles Automatisch | Home Assistant ABC - Das komplette Einsteiger Tutorial für Home Assistant | analysis_video, 13 321 videos; a 4,6 h livestream | sql/28_transcript_records.sql |
| Most filler words per 1 000 words | 145,4 (949 of 6 529) | kBmjrF60ZPg | verdrahtet | WsDDSh - Kuber .... WAS ?!?  \| verdrahtet.info [4K] | >= 1 000 tokens | sql/28_transcript_records.sql |
| Longest word spoken (hyphen chain, manual captions) | 68 characters: projektmanagement-privatorganisations-tools-wissensmanagement-dinger | MKvDdsa6oyY | c't 3003 | Endlich Leben im Griff 🤓 \| Anytype | longestWords[0]; top 12 all c't 3003 | sql/28_transcript_records.sql |
| Longest word spoken without hyphen | 43 characters: zivilisationsuntergangswahrscheinlichkeiten | aOVxZRGzab8 | c't 3003 | Weltuntergang feat. Detlef D. Slop | all 12 longestWords per video; auto captions | sql/36_longest_word_no_hyphen.sql |
| Longest pause (pauseStats.maxGapS) | 906,1 s (15 min) at second 2 279 | lorZ5mZzTCk | SmartHome yourself | KiCad Feedback,  User-Fragen, Ausblick, Home Assistant (was ist möglich?) | analysis_video; video is 11 760 s | sql/28_transcript_records.sql |
| Most replayed peak furthest into a video (share) | last marker (99 %), 57,4 of 58,0 min; 17 of 2 037 videos peak at the last marker, this is the longest of them | 5r5hggPLRr0 | SmarthomeAssistent | iRobot, Vorwerk & Dyson - Warum es NICHT DIE BESTEN SAUGROBOTER sind! | heatmap_markers, score = 1 | sql/29_heatmap.sql |
| Most replayed peak furthest into a video (minutes) | minute 156,5 of 184,1 | vNkwpJFkBa4 | c't 3003 | Wir beantworten eure Fragen zu Homeservern (und bauen welche) | same | sql/29_heatmap.sql |
| Highest median heatmap score | 0,788 (a 49-second video) | SaL87kEqZ4Y | Tipps, Tests & News | HTC One vs. Samsung S3 - Audio recording comparison | 2 037 heatmaps | sql/29_heatmap.sql |
| Highest median heatmap score, video >= 10 min | 0,574 | GMOyTYCfovU | haus:automation | KNX - MDT-Glastaster II (#6) | same | sql/29_heatmap.sql |
| Biggest thumbnail file | 535 060 bytes (1280x720) | TzSa1LfclGw | WeLoveTech | NAVEE XT5 Max Test – Offroad E-Scooter mit 12-Zoll Reifen, Federung & 2.200 Peak Leistung | thumbnails, 26 306 rows | sql/30_thumbnails.sql |
| Most faces on a thumbnail | 14 | PGz-Us3QSzM | Techpool | Keychron K2 HE mit Hall Effect Switches - Unboxing, erster Eindruck & Tastenvergleich | thumbnail_features, 20 297 rows | sql/30_thumbnails.sql |
| Most text words on a thumbnail | 286 | 6SrTzvShKoU | pixeledi Tech Hub | Visidata das Tool für schnelle Analysen und Datenbearbeitung im Terminal | thumbnail_features (OCR); top 6 all pixeledi | sql/30_thumbnails.sql |
| Most community posts captured | 25, tie | UC6tOdC66bmw1PTYZ9Mxup0g / UC9rJWdu8-jyyxo73DPevpKg | Steuer dein Leben / Smart-Live | | channel_posts, 537 posts, 38 channels; capture-capped | sql/31_community_posts.sql |
| Most-voted poll | 14 344 votes | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (post) | Spiel und Zeug | post: "Bist du interessiert an der Switch 2?" | polls in channel_posts | sql/31_community_posts.sql |
| Most observed video (video_stats rows) | 3 390 rows | VDdIIwX_ayg | smartrev | FP400 Presence in Home Assistant / Apple ohne Aqara Hub? Sowie FAQ von euch etc. | 4,95 Mio. rows; hot tier since 2026-09-22 | sql/32_observations.sql |
| Most polled channel-day (channel_stats rows) | 393 rows on 2026-06-01 | UCoOZ8x60iJYz8aqpKZJ5Mkw | CTech&Media | | 1,15 Mio. rows; inside the ramp-up | sql/32_observations.sql |
| Longest time until we noticed a new video | 59,0 days (published 2026-08-14 during the blackout, seen 2026-10-12) | CWdQZ1HNbcQ | pixeledi Tech Hub | LVGL 8 auf dem CrowPanel von @Elecrow  Vom Setup zur eigenen Touch-Oberfläche Teil 2/2 | 2 906 videos published in the window after channel onboarding; median 7,4 min | sql/33_time_to_notice.sql |
| Longest time until noticed, published outside the blackout | 46,4 days (published 2026-08-24, seen 2026-10-09) | 9q32mSBmYYM | pixeledi Tech Hub | Node-RED Flows direkt per API ändern? So einfach geht's! | same; top 6 all pixeledi | sql/33_time_to_notice.sql |
| Shortest time until noticed | 12,6 s | z-1XkmIvQmY | Alex Kly | 30 Pflanzen gießen ohne Wasserhahn: So läuft die perfekte Bewässerung | same; 155 videos were seen before published_at | sql/33_time_to_notice.sql |
| Longest-lived non-canonical title | 14,9 days, 66 sightings | MG0QDxCwWZo | Marc testet... | Eine App für alles !!! CONOW und Tuya: Alle Geräte im Smart Home vernetzt! | video_titles where not is_canonical | sql/35_longest_ab_bundle.sql |

## Notes

- Most viewed, most liked and highest likes per view are all Shorts. Each has a long-form row next to it.
- The view-count records (17, 18, 19) all fall after 24 August 2026 except the verdrahtet runner-up
  (O1q2prpYuDA, 2026-06-12). After that date views count from the first frame, so a pre-August video
  could not set the same numbers. Treat the records as "since the change".
- 17 and 18 come from the same hour on the IFA video. The poll gap 20:57 to 21:41 (44 min, on a video two
  hours after release) means the 7-minute rate at 21:42 could partly be YouTube's counter catching up. The 60-minute
  gain (18) doesn't depend on that.
- 22 excludes y1dYJzBBvyA (WeLoveTech, Roborock RockMow S1). Its likes sat at 10 873 to 10 877 on
  2026-07-29 while views rose from 1 050 to 13 471, and likes are NULL after that. That is a broken field,
  not 84,7 % likes per view.
- 25 uses a common start of 2026-06-20. simon42's first poll (2026-05-25 20:06) reads 136 000, then 195 000
  three minutes later. A first-to-last comparison would give a fake +97,8 %.
- 20 and 21 take the maximum views and likes ever observed per video (guards against zero and NULL rows).
  Cold-tier values stop at 2026-06-30, so the long-form leader EC2WJcTMYiY is a lower bound.
- 14: the silence records count only videos that are public now. Deleted or private uploads in the gap
  can't be seen.
- 33: published_at for a video that was private or unlisted first may be the original upload date. The
  pixeledi videos noticed 38 to 59 days late probably went public late, so this isn't really detection
  lag. The 155 negative gaps are premieres and scheduled uploads we saw before their publish time.
- 29: 17 videos peak at the very last marker, usually the end screen. The longest-video tiebreak is my
  choice.
- 28 longest word: c't 3003 writes hyphen chains in manual captions, so 36 also gives the record without
  hyphens. Its words come from auto captions and may be ASR glue.
- 13: weeks are DuckDB `date_trunc('week')`, Monday start, UTC. Steuer dein Leben's 215-week streak
  ended in the week of 2026-08-03. The weeks of 08-10 and 08-17 have no upload, and then the channel
  posts 7 to 8 a week. The week of 08-17 is after the blackout, so the break is real, but a video
  that was public during the blackout and went private later would be missing.
