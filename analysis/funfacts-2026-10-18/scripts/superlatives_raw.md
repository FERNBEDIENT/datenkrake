# Superlatives from every explorer (raw, for curation)

## A-growth
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Biggest one-hour view gain (55-75 min window, normalised to 60 min, blackout and ramp-up excluded) | 46,190 views/h, 2026-09-06 20:57 -> 21:59 UTC, 5.8 h after upload | IyzcgOAgRbY (Spiel und Zeug) | IFA 2026 - Die ultimative Zusammenfassung | sql/02_biggest_hour.sql |
| Runner-up hour, a month-old video | 44,952 views/h on 2026-06-12, 745 h after upload | O1q2prpYuDA (verdrahtet) | SCHLUSS mit 800W! Die neue Anker SOLIX Solarbank 4 Pro bricht ALLE Rekorde \| verdrahtet.info [4K] | sql/02_biggest_hour.sql |
| Biggest one-day gain at age >= 14 days | +146,128 views and +6 likes on 2026-06-12 (age 31 days) | O1q2prpYuDA (verdrahtet) | as above | sql/11_late_surge.sql |
| Biggest 7-day late surge | +473,257 views, +0 likes, 2026-08-31 -> 09-07 | kiu5DGCIEBw (Alex Kly) | Schaffe ich EXTREM Stromkosten mit dynamischen Stromtarif zu sparen? | sql/12_surge_without_likes.sql |
| Most views 24 h after upload, long-form, after 24 Aug | 206,821 | KW1zuOAfiaQ (Spiel und Zeug) | Apples neue Smarthome-Geräte | sql/14_first_day_records.py |
| Most views 24 h after upload, long-form, before 24 Aug | 104,649 | 4JKOQbgOlig (Spiel und Zeug) | Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da! | sql/14_first_day_records.py |
| Most views 24 h after upload, Shorts, after 24 Aug | 163,007 | _RAq-tJfbwk (Spiel und Zeug) | Schummelt Apple beim iPhone Duo? | sql/14_first_day_records.py |
| Most views 24 h after upload, Shorts, before 24 Aug | 126,861 | 6EZxDA5Iz2w (achNina) | Dieses Teil hätte ich schon viel früher drucken sollen. Wann hast du das zuletzt abgeschraubt? 😄 | sql/14_first_day_records.py |
| Fastest to 100,000 views, after 24 Aug | 5.7 h | KW1zuOAfiaQ (Spiel und Zeug) | Apples neue Smarthome-Geräte | sql/14_first_day_records.py |
| Fastest to 100,000 views, before 24 Aug | 18.4 h | 4JKOQbgOlig (Spiel und Zeug) | Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da! | sql/14_first_day_records.py |
| Fastest to 1,000 views (long-form, no livestreams) | 12.7 min | 4JKOQbgOlig (Spiel und Zeug) | Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da! | sql/04_time_to_1000.py |
| Most earlier same-channel videos overtaken within 24 h, after 24 Aug | 7 videos, incl. one 51 days old after 4.8 h | vMykpEYmsv8 (c't 3003) | RTX Spark im Test: Der MacBook-Killer? | sql/09_overtaken_by_later_video.py |
| Biggest subscriber gain in the window | +143,000 (294,000 -> 437,000) | Tipps, Tests & News | | sql/05_subscriber_growth.sql |
| Slowest-decaying channel (long-form half-life) | 124 h median | WeLoveTech | | sql/01_half_life_by_channel.py |
| Fastest-decaying channel (long-form half-life) | 17 h median | Marc testet... | | sql/01_half_life_by_channel.py |

## B-titles
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Longest title test (2+ titles alive at once, translations and @-twins excluded) | 32,0 days, 3 titles | x9T9Ap491KQ (simon42) | Fremde IPs in deinen Logs? So machst du dein Home Assistant sicher! | sql/03_longest_overlap_titles.py |
| Most titles tested in one A/B test | 9 | ltZ05e1a60o (simon42) | Temu Gadgets im Home Assistant Check: Was landet im Müll? | sql/02_ab_records.py |
| Most distinct titles recorded for one video | 10 (9 German, 1 English translation) | nzUDV-gLJQo (simon42) | Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅 | sql/02_ab_records.py |
| Most variant bundles (title + thumbnail) | 12 (7 titles, 5 thumbnails) | uiyfxtosuCk (simon42) | Ich habe 3 Monate mit Claude in Home Assistant gelebt — Das sind meine Erfahrungen | sql/02_ab_records.py |
| Highest A/B test rate, long-form, Jun to Sep 2026 | 15 of 16 (94 %) | UCoOZ8x60iJYz8aqpKZJ5Mkw (CTech&Media) | | sql/09_ab_test_rate_by_channel.py |
| Longest title (without @ mention) | 100 chars (388 titles share this) | eJLu0uamKl8 (SmarthomeAssistent), one example | Kärcher EWM 2 vs FC5 Cordless vs FC7 Cordless - Das sind die Unterschiede der beliebten AKKU-WISCHER | sql/05_superlatives.py, sql/06_hundred_char_wall.sql |
| Longest title as rendered (@mention expanded past the limit) | 115 chars | tbmr-BivL3g (pixeledi Tech Hub) | TechTalk#8 Linux Mint, Distro Hopping, digitale Souveränität und Open Source mit @Nicht der Weisheit letzter Schluß | sql/05_superlatives.py |
| Shortest title | 3 chars (Short) | sm_UA6qSk30 (appgefahren) | SEQ | sql/05_superlatives.py |
| Shortest long-form title | 4 chars | l75lOPQScFM (Tipps, Tests & News), ndR7iSHIlwQ (appgefahren) | WeFi / Camu | sql/05_superlatives.py |
| One-word titles | 56 (pixeledi Tech Hub 22) | | | sql/05_superlatives.py |
| Titles ending in "..." or "…" | 201 (0,87 %), smartrev 117 | | | sql/05_superlatives.py |
| Title used most often | 24 videos, 2022-11-30 to 2022-12-23 (three spellings) | Meine smarte Welt | Home Assistant Adventskalender - @MeinedigitaleWelt | sql/12_shared_titles.sql |
| Title shared by most channels | 5 channels, same day 2023-07-30 | 0QOUf9A3fxs, LCIRqJu261I, hER6Jbw6-H4, hi3KscGD1MY, nIcbZcDuJPs | Home Assistant Community Showcase - Entdecke die Vielfalt unserer deutschsprachigen YouTuber! | sql/12_shared_titles.sql |
| Earliest title with an emoji (current titles) | 2018-05-27 | WfjIH-U0Nvs (Tipps, Tests & News) | Huawei P20 Pro - Superslowmo 4K 😋 | sql/08_title_features_by_year.py |
| Earliest title with a question mark | 2010-12-03 | IBTJRQcm1HA (Daniel Klozbücher / IT-ION GmbH) | Weet for Mac - Der Nachfolger für Tweetie? | sql/08_title_features_by_year.py |
| Highest € price in a title | 40.000 € | oOyzzgdvy_w (Spiel und Zeug) | 40.000€ Weihnachtsgeschenke | sql/10_words_prices_english.py |
| Channel naming itself most often | 455 of 700 titles (65 %) | verdrahtet | | sql/05_superlatives.py |
| Channels that never name themselves in a title | 23 of 47 | | | sql/05_superlatives.py |

## C-thumbnails
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most reused thumbnail (one phash) | 79 videos | Tipps, Tests & News; phash 00fb1b1f1868e000; first video J-fg9QUTnx0 | Star Citizen - PTU 3.8 - Orbitalstation - Port Tressler - MicroTech | sql/13_superlatives.sql |
| channel with one thumbnail for everything | 22 of 22 | SmartHütte; phash 3c3c3c24243c3c3c | (all its videos) | sql/03_smarthuette_one_image.sql |
| most common hash overall (Shorts pillarbox) | 70 videos, 18 channels | phash 1818181818181818 | (69 Shorts) | sql/04_shorts_hash_is_black_bars.sql |
| biggest face fraction | 0,371 | bM6EuxHX_7M (Tipps, Tests & News) | Star Citizen - BUG - STARC-101172 - PU 3.9.3917223 | sql/13_superlatives.sql |
| most detected faces | 14 (probably key caps; biggest face 0,001) | PGz-Us3QSzM (Techpool) | Keychron K2 HE mit Hall Effect Switches - Unboxing, erster Eindruck & Tastenvergleich | sql/13_superlatives.sql |
| most text words | 286 (terminal screenshot) | 6SrTzvShKoU (pixeledi Tech Hub) | Visidata das Tool für schnelle Analysen und Datenbearbeitung im Terminal | sql/13_superlatives.sql |
| darkest thumbnail, largest single colour | brightness 0,005; 93,7 % #010101 | srvkVLW_ZEo (Tipps, Tests & News) | Timelapse 25. August 2016 | sql/13_superlatives.sql |
| brightest thumbnail | 0,975 | BC92Nr0jk5Y (verdrahtet) | Kurzer Stream zum Sonntag :) | sql/13_superlatives.sql |
| most saturated | 0,981 | UuI5QLVGUto (Steuer dein Leben) | Die perfekte Beamer Routine für entspannte Filmabende #steuerdeinleben #homeassistant #automationen | sql/13_superlatives.sql |
| warmest | warmRatio 0,998 | zWvEoJKTcI4 (Alex Kly) | Neon Sign muss gebaut werden fürs Studio. #holidayswithyoutube | sql/13_superlatives.sql |
| most distinct thumbnails on one video | 8 (5 of them A/B slots) | _HkbCXATNGY (simon42) | Die KI hat mein Garten-Dashboard gebaut - und es kann mehr als deins | sql/13_superlatives.sql |
| darkest / brightest channel (long-form, n ≥ 30) | 0,250 / 0,621 | Tech_Sweety I Svetlana / verdrahtet | | sql/09_channel_palette.sql |
| highest / lowest face share (long-form, n ≥ 30) | 97,9 % / 5,0 % | T-Flow Smart Home / Aber Einfach | | sql/07_face_always_never.sql |

## D-language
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

## E-sponsors
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Longest single SponsorBlock sponsor segment | 220,3 s (starts at 605 s of 2 379 s) | ANR74_6UY2Y (simon42) | Dieses Dashboard ist bestimmt nicht perfekt, aber es ist verdammt nah dran 🤫 | sql/11_selfpromo_vs_sponsor.sql |
| Shortest SponsorBlock sponsor segment (likely a fragment) | 1,2 s at 0 s | oi5u0ca7Rzo (Spiel und Zeug) | Ambilight Altenative in der Praxis – Govee TV Backlight T2 ausprobiert | sql/11_selfpromo_vs_sponsor.sql |
| Highest share of one video's runtime as sponsor read | 14,9 % (117,6 s of 787 s) | v5QFTFtqD3w (Spiel und Zeug) | Erstmals in unserem neuen Haus | sql/10_sponsor_runtime_share.sql |
| Most SponsorBlock sponsor segments in one video | 3 (76,4 s total) | YBZ8nEqh4RU (Spiel und Zeug) | Smarthome für die ganze Familie | sql/14_multi_sponsor.sql |
| Videos with 2 or more sponsor segments | 27 of 257 (26 with 2, 1 with 3) | | | sql/14_multi_sponsor.sql |
| Most brands in one description.sponsors (LLM, gift guide) | 15 | oOyzzgdvy_w (Spiel und Zeug) | 40.000€ Weihnachtsgeschenke | sql/14_multi_sponsor.sql |
| Best community verdict (overallScore, brands with ≥ 3 videos, ≥ 30 comments) | +8 (23 videos, 150 comments) | brand Reolink | | sql/08_sponsor_verdicts.sql |
| Worst community verdict, same filter | −4: NordVPN (20 videos), Incogni (20), EcoFlow (16) | brands | | sql/08_sponsor_verdicts.sql |
| Most sceptical audience (skepticismLevel 5, the only three) | 5 | brands Tado, NordVPN, Incogni | | sql/08_sponsor_verdicts.sql |
| Highest creator discount code | 87 % (Internxt) | simon42, Daniel Klozbücher / IT-ION GmbH, c't 3003 | | sql/05_internxt_87.sql |
| Most frequent sponsor link | bit.ly/helden-bike in 516 descriptions | Tipps, Tests & News | | sql/09_helden_link.sql |
| Most links in one description | 79 | elPoCEJrubI (Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik) | Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 \| Jans Netzwerk News #3 | sql/13_description_links.sql |
| Longest descriptions (median, ≥ 30 long videos) | 4 242 characters | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | | sql/13_description_links.sql |
| Sponsor vs self-promotion time (SponsorBlock) | 18 505 s sponsor vs 2 691 s selfpromo vs 1 253 s interaction (6,9 : 1 : 0,5) | | | sql/11_selfpromo_vs_sponsor.sql |

## F-replayed
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| spikiest replay curve (Gini of the 100 scores) | 0,938, median score 0,0008, peak in the last marker | 5r5hggPLRr0 (SmarthomeAssistent) | iRobot, Vorwerk & Dyson - Warum es NICHT DIE BESTEN SAUGROBOTER sind! | sql/12_superlatives.sql |
| flattest replay curve (lowest Gini) | 0,209 | 1eCj6ah5h9g (WeLoveTech) | Beatbot Sora 70 Test – 4-in-1 Poolroboter \| Oberflächenreinigung, Hinderniserkennung & 10k mAh Akku | sql/12_superlatives.sql |
| most markers above 0,5 (any video) | 66 of 100 | LlqJbJzI3eU (SmartHomeFox, Short) | Vorwerk Kobold vk7: Aufsatzwechsel | sql/12_superlatives.sql |
| most markers above 0,5, long-form upload | 64 of 100 | t1PDIvc2Pc4 (Aber Einfach) | Zeitschaltuhr einstellen... einfach erklärt, wie du es machst | sql/12_superlatives.sql |
| latest replay peak in absolute time | 9 388 s (2 h 36 min) into an 11 045 s video | vNkwpJFkBa4 (c't 3003) | Wir beantworten eure Fragen zu Homeservern (und bauen welche) | sql/12_superlatives.sql |
| longest video with a heatmap | 16 007 s (4 h 27 min), peak at 7 523 s | sdeKJbnWb9M (c't 3003) | Keno versucht (!) seinen Rechner zusammenzubauen | sql/12_superlatives.sql |
| channel with most heatmap videos | 475 of 2 037 | Spiel und Zeug | (channel) | sql/12_superlatives.sql |

## G-rhythm
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Oldest video in the corpus | 2008-01-02 20:32:05 UTC | gpm9kniUshI (Tipps, Tests & News) | PointUI Home 1.01b | sql/16_superlatives.sql |
| First video flagged `is_short` | 2008-10-11 20:07:49 UTC, 40 s | WGKpKWMUan8 (Tipps, Tests & News) | Handy-FAQ.de | sql/16_superlatives.sql |
| First `is_short` from 2021 on (Shorts era) | 2021-03-03 14:25:42 UTC | vQ1ZQOL_t9E (smartrev) | Studio geht weiter und sorry - News kommen später (schwitz...) | sql/16_superlatives.sql |
| Most uploads, channel | 2,777 | UCJyUUL1IvGZCMTKK_nAIINA | pixeledi Tech Hub | sql/16_superlatives.sql |
| Most channels in one minute | 11 channels, 2024-09-09 17:00 local | UCO7l1F-8kyiveCXyqlj96CA and nine others | Home Assistant Community Showcase Sommer 2024 | sql/01_showcase_same_minute.sql |
| Most uploads by one channel on one day | 63 Shorts, 2026-09-07 | UCmFmdM1ZMo0xJW-A4vMrcfw | Jan Pörtner - Smart Home, IFA 2026 | sql/07_busiest_day.sql |
| Most long-form uploads by one channel on one day | 27 in 118 s, 2026-02-24 11:32–11:34 UTC | UCkiS_mf8Y6YkkVThPIn8uDQ | SmartHütte (podcast archive, median 2,4 h each) | sql/13_smarthuette_dump.sql |
| Busiest day, all uploads | 98 uploads, 2026-09-07 | (63 from Jan Pörtner) | | sql/07_busiest_day.sql |
| Busiest day, distinct channels | 24 channels, 2026-09-06 | | | sql/07_busiest_day.sql |
| Busiest week | 244 uploads, week of 2026-08-31 | | | sql/07_busiest_day.sql |
| Busiest month | 865 uploads, September 2026 | | | sql/15_niche_growth.sql |
| Longest weekly streak ever | 215 weeks, 2022-06-27 to week of 2026-08-03 | UC6tOdC66bmw1PTYZ9Mxup0g | Steuer dein Leben | sql/08_weekly_streaks.sql |
| Longest weekly streak alive | 196 weeks since 2023-01-16 | UCaI0fhScgG93rrjX0J5hr9w | SmarthomeAssistent | sql/08_weekly_streaks.sql |
| Longest gap then comeback | 4,698 days | vvME8t9jKos → fs_qyQEm5Xo | Tristans Smartes Heim | sql/09_longest_comeback.sql |
| Silent longest right now | 1,176.6 days since 2023-07-30 | UCrtm7z0VFSjLSMMgjHTOcGA, last dTTxPPjv9Sw | SmarterAtHome | sql/09_longest_comeback.sql |
| Most regular upload hour, last two years (>= 100 uploads) | 0.83 bits | UCoOZ8x60iJYz8aqpKZJ5Mkw | CTech&Media | sql/17_hour_entropy.py |
| Least regular upload hour (>= 100 uploads) | 4.46 of 4.58 bits | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | sql/17_hour_entropy.py |
| Most Sunday-heavy channel (>= 100 videos) | 43.3 % | UC6tOdC66bmw1PTYZ9Mxup0g | Steuer dein Leben | sql/16_superlatives.sql |
| Most `was_livestream` flags | 150 of 444 | UCOyx07uWVpEgQClNRz2x-gA | Alles Automatisch (flag is unreliable, see Notes) | sql/16_superlatives.sql |
| Peak year, long-form | 2,438 long videos in 2025 (2026 at 1,991 by 18 Oct) | | | sql/15_niche_growth.sql |

## H-durations
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Longest video | 36.001 s (10:00:01), not a livestream | GUcQGlYtX7Q (Stecker Checker) | White Noise - Stecker Checker Studio Edition | sql/12_superlatives.sql |
| Longest livestream | 21.491 s (5:58:11) | _dD0Bj2k2gU (SmartHome yourself) | Das erste mal Home Assistant installieren (Teil 2) | sql/12_superlatives.sql |
| Longest non-livestream after the white noise | 11.822 s (3:17:02), titled as a stream but not flagged | WOGezrWV_d0 (CTech&Media) | Gaming PC Zusammenbau Stream \| GTX 970 \| i5 4690k I Wasserkühlung \| CTechTV | sql/12_superlatives.sql |
| Shortest long-form video | 61 s, 16-way tie, floor by construction (≤ 60 s is flagged `is_short`); earliest | Rd9G8HpWrVk (Tipps, Tests & News) | Digitus - mobiles Lautsprechersystem | sql/12_superlatives.sql |
| Shortest livestream | 11 s | _Qh0rw4C0Nk (Smartzeug) | Podcast Folge 21 | sql/12_superlatives.sql |
| Most common exact long-form duration | 482 s (8:02), 25 videos | n/a | n/a | sql/01_most_common_duration.sql |
| Channel with most hours | 331,3 h | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News | sql/03_total_hours.sql |
| Channel with most hours in 2026 | 91,4 h from 38 livestreams | UCkiS_mf8Y6YkkVThPIn8uDQ | SmartHütte | sql/09_smarthuette_live_only.sql |
| Longest median long-form (≥ 50 long videos) | 29,2 min (n = 71) | UCvgSyOl0NdnpBEYF7fX7Y_A | Alex Kly | sql/12_superlatives.sql |
| Shortest median long-form (≥ 50 long videos) | 5,0 min (n = 1.536) | UCgqVMEUtOJTby0udjMA_PYA | appgefahren | sql/12_superlatives.sql |
| Biggest growth, first 50 vs last 50 long videos (≥ 100) | 11,7x (1,9 → 22,0 min) | UCKubwNhhZgd7tn9K8VdwxkQ | SmartHomeFox | sql/08_channel_length_change.sql |
| Biggest shrink, first 50 vs last 50 long videos (≥ 100) | 0,16x (78,5 → 12,7 min) | UCGhqHo8Qfv1WSqFvK2eLugA | Techpool | sql/08_channel_length_change.sql |
| Highest Shorts share (≥ 100 videos) | 87,3 % (276 of 316 videos) | UCO7l1F-8kyiveCXyqlj96CA | Flotomation \| Flo | sql/07_shorts_share_vs_hours.sql |
| Videos of one hour or more | 377, of which 226 livestreams | n/a | n/a | sql/12_superlatives.sql |

## I-history
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Oldest channel (first public upload) | 2008-01-02 20:32 UTC | UC-5KmnMSdcO0w1ignxi4Ofw / gpm9kniUshI | Tipps, Tests & News: "PointUI Home 1.01b" | sql/17_superlatives.sql |
| Second oldest | 2008-02-21 | UCe06G4hqXjUlYhB-rDmns4g / vvME8t9jKos | Tristans Smartes Heim: "EEE Pc Touchscreen Kalibrierung & Tests" | sql/17_superlatives.sql |
| Youngest channel | 2026-07-24 13:00 UTC | UCXHn09U_ix_Lk4URSoAiDig / eYwGMY90Bow | FERNBEDIENT: "Für 9 € schlägt IKEA alle: Smarte Steckdosen im Messtest" | sql/17_superlatives.sql |
| Median channel age | 5,1 years (median first upload 2021-09-21) | 47 channels | | sql/15_corpus_is_young.sql |
| Most years with uploads, no gap | 19 of 19 (2008–2026) | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News (appgefahren 17 of 17, 2010–2026) | sql/17_superlatives.sql |
| Gap years (between first and last year) | Tristans Smartes Heim 12 (2009–2020); achNina 3 (2017–2019); Richard Polzer 3 (2020–2022); IT-ION 1 (2017) | | | sql/06_longest_silence.sql |
| Longest silence between two uploads | 4 698 days | fs_qyQEm5Xo (after vvME8t9jKos) | Tristans Smartes Heim | sql/06_longest_silence.sql |
| First title with "Smart Home" | 2015-08-22 | 68wWU1qJHxA | verdrahtet: "SmartHome for Dummies - Teil 1" | sql/17_superlatives.sql |
| First title with Alexa (and Echo) | 2016-11-10 | pg9-MrfOUTI | SmarthomeAssistent's very first video: "Amazon Echo (Alexa) mit der Philips Hue Bridge im Test & Review" | sql/04_brand_first_last.py |
| First title with Home Assistant | 2019-12-16 | eE4psnUSQy4 | verdrahtet | sql/16_home_assistant_first.sql |
| First title with Matter | 2021-05-15 | uJhkq9wUrkE | Spiel und Zeug | sql/07_matter_before_matter.sql |
| First title with ChatGPT | 2022-12-09 | YkhdP9ZYi3s | c't 3003 | sql/13_chatgpt_first.sql |
| First title with KI | 2022-02-25 | J9CLtxbccr4 | c't 3003: "KI-Roboterhund im Test" | sql/09_ki_first_spoken.sql |
| First spoken KI | 2012-05-19 | iul9yPn2Tq8 | appgefahren: "Review: Scotland Yard" | sql/09_ki_first_spoken.sql |
| Most uploads by one channel in one year | 1 579 (1 441 Shorts) | UCJyUUL1IvGZCMTKK_nAIINA | pixeledi Tech Hub, 2026 | sql/17_superlatives.sql |
| Most uploads before first smart-home title | 1 392 | TStGaXJl7x0 | Tipps, Tests & News (appgefahren 1 250, IT-ION 501) | sql/08_found_topic.py |
| Most subscribers per video | 670,8 (269 000 / 401) | UCiU--5PKQOMdfMTG7dTKc7g | simon42 | sql/11_subs_per_video.sql |
| Fewest subscribers per video | 0,47 (18 / 38) | UCkiS_mf8Y6YkkVThPIn8uDQ | SmartHütte (pixeledi 5,1 and appgefahren 8,4 among large channels) | sql/11_subs_per_video.sql |
| Most hours of video (known duration) | 331 h | UC-5KmnMSdcO0w1ignxi4Ofw | Tipps, Tests & News (SmarthomeAssistent 297 h) | sql/11_subs_per_video.sql |
| Total hours, corpus | 3 738 h (15 383 videos with duration_s) | | | sql/15_corpus_is_young.sql |
| Longest single video | 36 001 s (10,0 h) | GUcQGlYtX7Q | Stecker Checker: "White Noise - Stecker Checker Studio Edition" | sql/17_superlatives.sql |
| Last openHAB title | 2023-09-04 | nFVQD3l18J4 | CTech&Media: "openHAB nach über 2 Jahren - besser als Home Assistant?" | sql/04_brand_first_last.py |
| Last FHEM title | 2023-02-15 | gavNLI72IKI | smartrev news episode | sql/04_brand_first_last.py |

## J-comments
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most comments collected, channel | 154.986 | Spiel und Zeug | Spiel und Zeug | sql/15_superlatives.sql |
| most creator replies, channel | 30.376 | simon42 | simon42 | sql/15_superlatives.sql |
| most comments stored, video (analysis) | 1.363 | k0dGYzO9Ib0 | Windows ist ein kompletter Verkehrsunfall (c't 3003) | sql/15_superlatives.sql |
| most comments in the last fetch, video (comment_counts) | 1.312 | rg2kWAtSZ7Y | Pokemon Go GPS Hack ANDROID (NO ROOT)(Einfachste Methode) … (CTech&Media) | sql/15_superlatives.sql |
| most praise matches, video | 261 | oxiA_blCfSM | Einhunderttausend × Danke (Spiel und Zeug) | sql/15_superlatives.sql |
| most critique (disappointment) matches, video | 208 | C8Jrs3kvFa4 | 😲 ENDLICH: Der Fensterkontakt, der mehr kann! … (simon42), also 2nd for purchase signals (243) | sql/15_superlatives.sql |
| most question comments, video | 393 | PR-ugz1uLWc | Mit Home Assistant ZigBee Geräte steuern über Zigbee2MQTT 🐝 (simon42) | sql/15_superlatives.sql |
| highest question share, video with ≥ 300 comments | 57,4 % (255) | zKkGJMQrh5A | Der beste Saugroboter aller Zeiten #shorts (Spiel und Zeug) | sql/15_superlatives.sql |
| most purchase/price signals, video | 260 | ppZLVYGt3Bg | Warum macht Sony das? \| PS5 Pro (c't 3003) | sql/15_superlatives.sql |
| most comments per 1.000 views (post-24-Aug long-form, fresh views) | 33,0 (49 / 1.483) | 06kK3Cs0dnI | Ein Kommentar, ein Zertifikat und eine Bitte an euch (Alles Automatisch) | sql/15_superlatives.sql |
| most comments per view vs own channel median | 12,7x (26,2 per 1.000) | qI7Be57Dvdw | 30.000 Abonennten Special + Gewinnspiel (technik inside) | sql/15_superlatives.sql |
| highest creator replies per 100 top-level comments | 173 | WeLoveTech | WeLoveTech | sql/01_creator_out_replies_audience.sql |
| highest Danke rate | 49,3 per 100 | smart home & more | smart home & more | sql/03_danke_culture.sql |
| highest hearted share (≥ 1.000 comments) | 49,5 % | Flotomation \| Flo | Flotomation \| Flo | sql/04_hearted_share.sql |
| highest positive share (≥ 1.000 comments) | 52,4 % | simon42 | simon42 | sql/06_sentiment.sql |
| lowest negative share (≥ 1.000 comments) | 2,9 % | achNina | achNina | sql/06_sentiment.sql |
| highest negative share (≥ 1.000 comments) | 12,1 % | Meine smarte Welt | Meine smarte Welt | sql/06_sentiment.sql |

## K-network
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Largest shared audience (shared commenters) | 6,192 (jaccard 0.065) | UC1t9VFj-O6YUDPQxaVg-NkQ + UCM1jNA8DM90LE4ywxBe8RmA | c't 3003 + Spiel und Zeug | sql/15_channel_superlatives.sql |
| Highest jaccard (tie, 0.0001 apart) | 0.117435 / 0.117327 | see sql | smarterkram \| Olli + T-Flow Smart Home / Steuer dein Leben + simon42 | sql/15_channel_superlatives.sql |
| Largest pair with no shared commenter (by smaller side) | 0 shared, 3,567 and 386 commenters | see sql | SmartHomeFox + Niels Maseberg | sql/15_channel_superlatives.sql |
| Channel pairs with no shared commenter | 62 of 1,081 | | | sql/03_pairs_connected.sql |
| Fewest connections | 7 of 46 (2 commenters) | see sql | SmartHütte | sql/15_channel_superlatives.sql |
| Most connections | 46 of 46, seven-way tie | | Spiel und Zeug, c't 3003, SmarthomeAssistent, simon42, haus:automation, Jan Pörtner, Tristans Smartes Heim | sql/15_channel_superlatives.sql |
| Highest share of own commenters at one other channel | 60.5 % (838 / 1,384 at simon42) | | T-Flow Smart Home | sql/02_share_of_commenters_elsewhere.sql |
| Most comments per video (collected) | 235.4 | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/02_share_of_commenters_elsewhere.sql |
| Highest creator share of comments | 46.8 % (9,673 / 20,689) | | Smartzeug | sql/13_creator_comment_share.sql |
| Keyword map: strongest edge overall | jaccard 0.51 | | Assistant + Home Assistant | sql/06_keyword_strongest_edges.sql |
| Keyword map: word with most neighbours | 183 | | Unterseite | sql/05_keyword_degree.sql |
| Keyword map: largest community | 99 words | cohort 0 | PV · DELTA · PowerStream | sql/04_keyword_largest_community.sql |
| Keyword map: smallest communities | 2 words (three-way tie) | cohorts 42, 43, 44 | schwer/fällt, technisch/Optisch, Positiv/überrascht | sql/07_keyword_smallest_communities.sql |
| Keyword map: top bridge (betweenness) | 0.0496 | | HA | sql/08_keyword_bridge.py |
| Brand in most channel maps | 44 of 47 | | Home Assistant | sql/09_brand_maps.sql |
| Channel with most brands on its map | 58 brands, 578 edges | see sql | simon42 | sql/16_brand_superlatives.sql |
| Channel with fewest brands | 2 brands, 0 edges | see sql | FERNBEDIENT | sql/16_brand_superlatives.sql |
| Strongest brand pair on any channel map | 111 videos | see sql | smartrev: Home Assistant + Matter | sql/16_brand_superlatives.sql |
| Most frequent transcript term | 4,254 videos | | Musik | sql/12_transcript_term_musik.sql |

## L-music-posts
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most credited track | "Charm" by Anno Domini Beats, 38 videos, 1 channel | T-Flow Smart Home (e.g. Kq1IyUTVMNA) | | sql/05_tflow_charm_sound_logo.sql |
| most credited artist on several channels | Pascal Letoublon, 11 videos on 6 channels | | Friendships | sql/07_track_across_channels.sql |
| channel crediting music most (count) | T-Flow Smart Home, 43 of 141 covered videos (30,5 %) | T-Flow Smart Home | | sql/06_channels_never_credit_music.sql |
| video with most credited tracks | 5 tracks | QvfBKasKCwM (Spiel und Zeug) | Watchparty: Apples „Weiter voraus“ Event mit iPhones 14 & Co. | sql/12_superlatives.sql |
| oldest video with a music credit | 2021-07-16, "O Chanukah (Instrumental)", Jingle Punks | _Z7ZS8WGb1U (Meine smarte Welt) | Unboxing Google Nest Hub (2. Generation) [deutsch] | sql/12_superlatives.sql |
| most-tagged person in the music rows | Jan-Keno Janssen, 10 videos | c't 3003 (c't 4004 episodes) | | sql/12_superlatives.sql |
| most storyboard sheets / frames | 139 sheets, 1 250 frames, 12 485 s | DaI4fN_MWjE (SmartHütte) | Der kann nix - NixOS, Framework und ein Dashboard-OS für Home Assistant | sql/12_superlatives.sql |
| channel with most storyboard frames | 46 698 frames in 355 videos | Spiel und Zeug | | sql/12_superlatives.sql |
| total storyboard frames | 197 607 frames, 18 436 sheets, 1 394 videos | | | sql/09_storyboard_interval_steps.sql |
| most-voted poll | 14 344 votes, 82 likes | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (Spiel und Zeug) | Bist du interessiert an der Switch 2? | sql/01_poll_votes_beat_likes.sql |
| most-voted poll per subscriber | 3,44 % of 417 000 | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (Spiel und Zeug) | Bist du interessiert an der Switch 2? | sql/12_superlatives.sql |
| most liked post | 634 likes | UgkxyXpIkUoGTbkmUdBdbF2ajfgFLM5QqRKU (Spiel und Zeug) | New Year post, "vor 1 Jahr" | sql/12_superlatives.sql |
| longest post | 5 153 characters | UgkxKFZdMCHL6JQIiT4J1IlZxS4fStJ8GPiO (Marc testet...) | "vor 1 Jahr (bearbeitet)" | sql/12_superlatives.sql |
| channel with the longest posts | median 1 071 characters, 12 posts | Daniel Klozbücher / IT-ION GmbH | | sql/12_superlatives.sql |
| oldest captured posts | "vor 6 Jahren", 4 posts SmarthomeAssistent, 1 verdrahtet | e.g. UgzIbRHwcCcfX7JLhkV4AaABCQ (SmarthomeAssistent) | So langsam finde ich Gefallen an dem Community Tab hier. | sql/12_superlatives.sql |
| biggest channel without any post | 261 000 subscribers | c't 3003 | | sql/02_big_channels_silent_posts.sql |
| most poll-heavy channel | 12 of 12 posts are polls | Smart Home Nerd | | sql/11_poll_only_channels.sql |
| edited posts | 43 of 537 (8 %) show "(bearbeitet)" | | | sql/12_superlatives.sql |

## M-scale
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Days since collection started (to 2026-10-18 22:08:04 UTC) | 146,08 days (start 2026-05-25 20:06:11) | – | – | sql/16_superlatives.sql |
| Most observed video (most video_stats rows) | 3 390 polls since 2026-09-22, still hot | VDdIIwX_ayg (smartrev) | FP400 Presence in Home Assistant / Apple ohne Aqara Hub? Sowie FAQ von euch etc. | sql/16_superlatives.sql |
| Snapshots per video | median 23, mean 213,2, max 3 390 | – | – | sql/16_superlatives.sql |
| Busiest day (video_stats rows) | 55 988 on 2026-07-05 | – | – | sql/16_superlatives.sql |
| Quietest full day outside ramp-up and blackout | 19 849 on 2026-06-17; since the blackout 24 095 on 2026-10-15 | – | – | sql/16_superlatives.sql |
| channel_stats polls per channel per day | median 161, max 351 | – | – | sql/16_superlatives.sql |
| Extra title versions YouTube showed us | 1 212 in total, 8,3 per day | – | – | sql/16_superlatives.sql |
| Caption segments per minute of observation | 17,5 | – | – | sql/16_superlatives.sql |
| Most description versions | 7 | wUQBquBVnCY (Alex Kly) | Schluss mit Cloud: Die Wahrheit der IFA 2026 | sql/16_superlatives.sql |
| Longest description | 5 000 chars (tie of 7) | e.g. pK2DeJStDVM (WeLoveTech) | ECOVACS DEEBOT X12 OmniCyclone Test … | sql/14_description_cap.sql |
| Shortest description | 4 chars, "#knx" (tie of 4 Shorts) | OdcrCMEB9aM (haus:automation) | KNX noch empfehlenswert? | sql/14_description_cap.sql |
| Shortest long-form description | 11 chars, "(c) Netatmo" | b96zSrux_Po (appgefahren) | Netatmo Presence | sql/14_description_cap.sql |
| Videos whose description never changed (all with a description row) | 97,4 % of 21 399 | – | – | sql/16_superlatives.sql |
| Thumbnail bytes total | 1 710 556 055 bytes = 1,71 GB, 26 306 thumbnails, median 38 870 bytes | – | – | sql/16_superlatives.sql |
| Biggest thumbnail file | 535 060 bytes, 1280x720 | TzSa1LfclGw (WeLoveTech) | NAVEE XT5 Max Test – Offroad E-Scooter mit 12-Zoll Reifen, Federung & 2.200 Peak Leistung | sql/16_superlatives.sql |
| Most common thumbnail resolution | 1280x720, 50,1 % (then 360x202 32,3 %) | – | – | sql/16_superlatives.sql |
| First video in the corpus | 2008-01-02 20:32:05 UTC | gpm9kniUshI (Tipps, Tests & News) | PointUI Home 1.01b | sql/12_archive_depth.sql |
| Videos published in window vs archive | 3 296 vs 19 914 | – | – | sql/12_archive_depth.sql |
| Longest pre-publish observation | 56,1 days, 795 polls at 0 views | 3oMev9BNcYA (Alles Automatisch) | Home Assistant Grundriss erstellen: Kostenloses Tool mit Export für ha-floorplan | sql/02_polled_before_published.sql |
| Most polls vs fewest views | 820 polls, 4 views | OJDhrVzzYMs (SmartHütte) | Für A-Löcher designt | sql/04_more_polls_than_views.sql |
| Most complete video (14 of 15 tables, most polled) | 990 polls | 0A45pj7V7H0 (c't 3003) | RAM-Krise: Was übrig bleibt \| Computex 2026 | sql/11_coverage.sql |
| Biggest table by rows / by bytes | video_stats 4 948 131 rows / transcripts 346,8 MB | – | – | sql/07_dataset_size.sql |

## N-records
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

## O-what-works
| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Most consistent feature across channels (views at 72 h) | Fri–Sun upload, 12 of 14 channels for, 1 against | 14 channels | – | sql/01_friday_to_sunday.py |
| Strongest single within-channel feature correlation | duration_s vs views percentile, rho −0,703 (n 33) | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/08_duration.py |
| Strongest Fri–Sun advantage | rho +0,627, +36 percentile points (n 33) | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/01_friday_to_sunday.py |
| Strongest positive duration effect | rho +0,517 (n 43) | UCOyx07uWVpEgQClNRz2x-gA | Alles Automatisch | sql/08_duration.py |
| Strongest A/B-test gap | rho −0,337, median −31 percentile points (n 30, 6 tested) | UCJJ0fiqPkZ3obx-JWU13YJQ | Marc testet... | sql/06_ab_title_test.py |
| Most uploads in the sample | 89 long-form uploads, all of them Streams-tab | UCvU3GpIlqhoO64SKM53LEYw | WeLoveTech | sql/base.py |
