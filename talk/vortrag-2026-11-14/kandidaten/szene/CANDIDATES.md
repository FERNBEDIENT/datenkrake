# Szene, Kalender, Hof und was sich live bewegt: Kandidaten

Snapshot `data/csv-2026-10-30/datenkrake.duckdb`, export 2026-10-30 03:09:50 UTC, only the
39 kiosk channels (the eight hidden ones are excluded everywhere, also from totals).
Comparison snapshot `data/csv-2026-10-18/`. Every number comes from a file in `sql/`; run one with

```sh
.venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/kandidaten/szene/run.py talk/vortrag-2026-11-14/kandidaten/szene/sql/<file>.sql
```

Traps applied: 24 August view-count split (all view rates here are from after it), poll tiers
(`last_polled_at` checked; cold tier ignored for current numbers), `was_livestream` not used as
"live", Berlin time via `SET TimeZone='UTC'` + `timezone('Europe/Berlin', ...)`, subscriber counts
are YouTube's 3-digit display, no commenter data. "Room" = the 15 channels from the brief.
The 14.11.2026 is in CET (UTC+1); past Saturdays in the data are mostly CEST, so time windows
are set in UTC where it matters (see LIVE.md).

The live-slide recommendation is in `LIVE.md`, the nulls in `dead_ends.md`.

Sorted by score.

### Richard Polzer's server-rack video took off
- fact: Richard Polzer's displayed subscriber count stayed between 578 and 584 from 1 September to 17 October; his video of 18 October ("Endlich Ordnung im Serverschrank") had 634 views on day one, then took off and stood at 32,075 views on 29 October, 55 views per subscriber, 13 times the next-best ratio of any video the 39 channels published 16 to 29 October; subscribers rose to 684 (+102 in 11 days).
- de: Richard Polzer stand sieben Wochen lang bei rund 580 Abonnenten, dann kam sein Serverschrank-Video, und das hat in elf Tagen 32.000 Aufrufe geholt, 55-mal so viele, wie er Abonnenten hatte, und hundert neue Abos gleich dazu.
- quiz: Richard hatte 582 Abonnenten, als sein Serverschrank-Video am 18. Oktober online ging. Wie viele Aufrufe hatte es elf Tage später? (32.000)
- raum: Richard Polzer
- number: 32,075 views (29.10.), 55,1 views per subscriber, next best 4,2 (Carsten's world); subscribers 582 -> 684 | n: 1 video; comparison 6+ videos of 16.-29.10.; subscribers 47 days flat (7 distinct values 578-584) | window: 2026-09-01 to 2026-10-30
- source: channel_stats, video_stats, videos | sql: sql/R01_richard_polzer_takeoff.sql | figure: none (a two-line chart, subscribers and views per day, would carry it)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Since 24 August a view counts from the first frame, so his older best (19,343 for "Wie ich unsere IT umgebaut habe", value from the June poll) is not a fair comparison; the views-per-subscriber ratio within the same two weeks is. Below 1,000 YouTube shows exact subscriber counts. Refresh on 12.11.: at the current pace he passes 700 around 1 November.
- verdict: self-check SURVIVES. Second way: per-video ratio recomputed with subscribers before 16.10. and the latest poll (R01 query 5) gives the same order; daily min/max and distinct values confirm the flat line.

### The Datenkrake asked haus:automation 26,625 times, and the number changed once
- fact: Since 27 May the Datenkrake polled haus:automation's subscriber count 26,625 times; the displayed number changed exactly once, from 136,000 to 137,000 on 23 July at 22:45 UTC, and has not moved since. Across all 39 channels only 2,812 of 975,847 subscriber polls (0,29 %) showed a different number than the poll before. Spiel und Zeug: 26,638 polls, 18 real steps of 1,000 plus two one-minute flickers.
- de: Wir haben die Abozahl von haus:automation 26.625-mal abgefragt, und sie hat sich genau einmal geändert, in der Nacht zum 24. Juli von 136.000 auf 137.000.
- quiz: Wie oft hat sich die angezeigte Abozahl von haus:automation seit Mai geändert? (einmal)
- raum: haus:automation, Spiel und Zeug
- number: 26,625 polls, 1 change; all 39: 975,847 polls, 2,812 changes | n: 26,625 rows (975,847 for all) | window: 2026-05-25 to 2026-10-30
- source: channel_stats | sql: sql/M01_subscriber_polls_vs_changes.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: It is the display that stands still. YouTube shows three significant digits, so above 100,000 a channel needs 1,000 new subscribers to move the number; haus:automation's real count does change. Re-check on 12.11.; if it has reached 138,000 the sentence becomes "zweimal".
- verdict: self-check SURVIVES. Second way: grouping all rows by value gives exactly two values, 136,000 (15,552 rows, 27.05.-23.07.) and 137,000 (11,073 rows, 23.07.-30.10.); the 18.10. snapshot shows the same split.

### Christmas runs from 18 September to 19 January, but the typical Christmas video comes on 10 December
- fact: The earliest Christmas title of any season is T-Flow Smart Home's Short "Aqara Gewinnspiel! Weihnachten steht vor der Tür!" on 18 September 2025; the latest Christmas greeting is Flotomation's Short "Frohe Weihnachten mit Twinky" on 19 January 2026. In between nothing moves earlier: the median Christmas title fell on 8 to 12 December in every season since 2019 except 2020, which had only two, and no season had more than one Christmas title before November. As of 30 October 2026 there is none yet this season.
- de: Bei T-Flow stand Weihnachten schon am 18. September vor der Tür, bei Flo war am 19. Januar noch Frohe Weihnachten, aber das typische Weihnachtsvideo der Szene kommt seit Jahren um den 10. Dezember, und früher wird es nicht.
- quiz: Wann stand in der Szene zum ersten Mal „Weihnachten steht vor der Tür“ in einem Titel? (am 18. September, bei T-Flow)
- raum: T-Flow Smart Home, Flotomation
- number: first 18.09.2025, last greeting 19.01.2026; median day (all title versions) 08.12. (2019), 05.12. (2020, n = 2), 08.12. (2021), 10.12. (2022), 08.12. (2023), 10.12. (2024), 12.12. (2025); 2026 so far 0 | n: 2 to 46 Christmas videos per season, 140 since the 2019 season | window: seasons 2015/16 to 2025/26
- source: videos, video_titles | sql: sql/S02_christmas_window.sql, sql/S04_advent_calendars_and_christmas_check.sql | figure: none (a dot strip per season, one dot per Christmas video, would show the stable middle)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: "Christmas title" = Weihnacht, Christmas, Advent or Nikolaus in any title version; both extremes are sponsored or giveaway Shorts, which is part of the joke. Aber Einfach has Christmas-tree energy reports outside the season (05.01.2025, 22.02.2025, 03.06.2026); they are tutorials, not greetings, and are left out of the "greeting" line. Steuer dein Leben's daily Home Assistant advent calendar (23 and 24 Shorts on 1 to 24 December 2024 and 2025) is a fitting side line if the slide needs one.
- verdict: self-check SURVIVES. Second way: current titles only, plain LIKE instead of regex (S04 query 2): medians 08.12., 16.12. (2020, n = 2), 08.12., 11.12., 09.12., 10.12., 12.12.; at most one title before November per season.

### Every three hours the Datenkrake works at half speed for an hour
- fact: In every hour that starts at 0, 3, 6, ..., 21 UTC the collector writes about half as many view measurements as in the other hours (746 against 1,499 rows per hour, 2 to 29 October), and the gap has grown since September (ratio 0,86 in the week of 31 August, 0,38 in the week of 26 October). The only 3-hour job in the scheduler is the network and map recompute (`netBucket`, `apps/worker/src/scheduler.ts`). During such an hour, fresh videos go up to about 70 minutes without a new value.
- de: Alle drei Stunden macht die Datenkrake eine Stunde lang nur halbe Kraft, weil sie in der Zeit ihre eigenen Karten neu zeichnet.
- raum: none
- number: 746 vs 1,499 rows per hour; weekly ratio 0,86 -> 0,38 | n: 672 hours, 838,596 rows | window: 2026-10-02 to 2026-10-29 (trend 2026-06-01 to 2026-10-30)
- source: video_stats | sql: sql/L02_collector_slow_hours_and_subscriber_ticks.sql | figure: none (24 bars by UTC hour, every third one short, would be a nice "Datenkrake selbst" chart)
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The pattern is measured; the cause is inferred from the code (memory notes say MAPS_ENABLED was set to 0, which would switch the job off, so either it was turned back on or something else runs on the same 3-hour grid). On 14.11. (CET) the slow hours are 19 to 20 and 22 to 23 Uhr Berlin, which matters for the live slides.
- verdict: self-check SURVIVES. Second way: one request against the live API at 03:31 to 03:41 UTC on 30.10. returned 115 new rows in 10 minutes (11,5 per minute), the slow-hour rate; the Saturday-evening simulation (L01, L04) shows the same split (11 rows per minute at 18 UTC, 20 to 68 at 19 UTC).

### On a Saturday evening, Andreas' video from that morning is the fastest-moving video of the scene
- fact: On the eight Saturdays since 24 August, the long-form video Spiel und Zeug published at 09:00 the same day gained a median 4,250 views per hour between 18 and 21 UTC (3,052 to 6,496, that is 51 to 108 per minute) and about 75 likes per hour. In the 19-20 UTC hour it was the top gainer of all 39 channels on every Saturday with clean data (5 of 5), at 5 to 15 times the second video.
- de: Während wir hier reden, kommen bei Andreas' Video von heute Morgen jede Minute rund 70 Aufrufe dazu, an einem normalen Samstagabend mindestens fünfmal so viel wie bei jedem anderen Video der Szene.
- quiz: Andreas sitzt hier im Raum. Wie viele Leute schauen in dieser Minute sein Video von heute früh? (rund 70 Aufrufe pro Minute)
- raum: Spiel und Zeug
- number: median 4,250 views/h (71 per minute), range 3,052-6,496; second video 454-789/h | n: 8 Saturdays (5 with clean 19-20 UTC data) | window: 2026-08-29 to 2026-10-24
- source: video_stats, videos | sql: sql/L04_krake_rows_per_talk_and_suz_evening_rate.sql (query 2), sql/L03_top_gainer_saturday_evening.sql | figure: none (this is a live slide, see LIVE.md)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Needs a 09:00 upload on 14.11. (he uploaded at 09:00 on the day of the first Gastspiel, see next candidate). Past Saturdays were in CEST, so 18 to 21 UTC was 20 to 23 Uhr there; on 14.11. the same UTC window is 19 to 22 Uhr. Views counted from the first frame (after 24 August).
- verdict: self-check SURVIVES. Two windows, two methods: L03 (19-20 UTC, scaled between the last poll before and the last poll inside the hour, 3,428-8,127/h) and L04 (last poll before 18 UTC to last poll before 21 UTC, 3,052-6,496/h).

### Spiel und Zeug skipped three Saturdays since January 2025, and not the Gastspiel day
- fact: From 4 January 2025 to 24 October 2026, Spiel und Zeug published a long-form video on 92 of 95 Saturdays, 90 of them between 09:00 and 09:04 Berlin time; the misses were 3 May 2025, 13 September 2025 and 5 September 2026 (IFA). The longest run was 50 Saturdays in a row (20.09.2025 to 29.08.2026). On the day of the first Gastspiel, 25 October 2025, the video went online at 09:00:27.
- de: Seit Januar 2025 hat Andreas nur drei Samstage ohne neues Video gehabt, und selbst am Tag des ersten Gastspiels ging um 9 Uhr pünktlich eins online.
- quiz: Wie viele Samstage hat Spiel und Zeug seit Anfang 2025 ohne neues Video gelassen? (drei von 95)
- raum: Spiel und Zeug
- number: 92 of 95 Saturdays, 90 at 09:00-09:04, longest run 50 | n: 95 Saturdays | window: 2025-01-04 to 2026-10-24
- source: videos | sql: sql/S01_spiel_und_zeug_saturdays.sql | figure: none (a 95-cell strip, one cell per Saturday, three gaps, would work)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only videos still public count; a deleted Saturday video would look like a miss, not the other way round. The current run started 12.09.2026 and is at 7 Saturdays in the snapshot; if it holds, 14.11. is number 10. Jan's B-Seite has "68 % Samstag"; this is the streak, not the share.
- verdict: self-check SURVIVES. Second way: Saturdays from generate_series per calendar year (S01 query 6) give 50 of 52 in 2025 and 42 of 43 in 2026 with a long-form upload, the same three misses (and 35 of 52 in 2024, so the habit is from 2025 on).

### Black Friday reached the scene's titles only in 2024
- fact: From 2016 to 2023 "Black Friday", "Black Week" or "Cyber Monday" stood in five titles of the 39 channels, and in 2023 in none of 121 November uploads; in 2024 it stood in 21 titles from nine channels, in 2025 in 12 titles from seven, and in 38 descriptions from 17 channels. The one-day record is Flotomation's: five Black Friday Shorts on Sunday 24 November 2024.
- de: 2023 stand Black Friday in keinem einzigen Titel der Szene, 2024 auf einmal in 21, und Flo hat an einem Sonntag gleich fünf Black-Friday-Shorts hochgeladen.
- quiz: In wie vielen Titeln der Szene stand 2023 „Black Friday“? (in keinem)
- raum: Flotomation, simon42, Smartzeug, T-Flow Smart Home, smartrev, verdrahtet, SmartHome yourself, Jan Pörtner
- number: 2023: 0 of 121; 2024: 21 (9 channels); 2025: 12 (7 channels), descriptions 2025: 38 (17 channels); Flo 5 on 24.11.2024 | n: 38 titles in total | window: 2016 to 2025
- source: videos, video_titles, video_descriptions | sql: sql/S03_black_friday.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Small counts, and the title count fell from 2024 to 2025 while descriptions rose; say "in den Titeln". Black Friday 2026 is 27 November, 13 days after the talk; a refresh on 12.11. may already catch the first ones (2024 started on 30.10., 2025 on 07.11.).
- verdict: self-check SURVIVES. Second way: descriptions (query 4) show the same jump, 6 videos in 2023, 24 in 2024, 38 in 2025.

### The talks of the first Gastspiel went online 271 days later
- fact: Spiel und Zeug uploaded the two talks recorded at the first Gastspiel (25.10.2025), "Haus Schabernack Talk mit Kai Burkhardt" and "Matter-Talk mit Tim Böth", on 23 July 2026, 271 days after the event and 52 seconds apart, together with a Q&A video thanking everyone who asked questions at the Gastspiel 2025.
- de: Die Talks vom ersten Gastspiel hat Andreas 271 Tage später hochgeladen, am 23. Juli, beide innerhalb einer Minute, wir rechnen mit diesem Vortrag also frühestens im August.
- quiz: Wie viele Tage hat es gedauert, bis die Talks vom letzten Gastspiel online waren? (271)
- raum: Spiel und Zeug
- number: 271 days; uploads 09:58:13 and 09:59:05 Berlin | n: 3 videos | window: 2025-10-25 to 2026-07-23
- source: videos, video_descriptions | sql: sql/G01_gastspiel_mentions.sql (query 5) | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Friendly ribbing of the host; the notes should keep it warm. Nobody knows whether this year's talks get recorded.
- verdict: self-check SURVIVES (dates straight from videos.published_at, which comes from YouTube's publishDate).

### Of 17 tractors in 17 million spoken words, three are real
- fact: "Traktor" occurs in 17 caption segments of the 39 channels (14 videos, 17,2 million words). Three are real vehicles: twice Andreas overtakes a tractor in an electric car (Spiel und Zeug, 2024 and 2026), once Techpool hears a lawn tractor. At least six are "Aktor"/"Schaltaktor" misheard by YouTube's speech recognition (haus:automation 2, verdrahtet 4), one is an "Extraktor", seven are garbled.
- de: In 17 Mio. gesprochenen Wörtern kommt 17-mal ein Traktor vor, echt sind davon nur drei, zwei davon überholt Andreas mit dem E-Auto, und der Rest sind meistens Schaltaktoren, die YouTube falsch verstanden hat.
- quiz: Wie viele echte Traktoren kommen in 17 Mio. gesprochenen Wörtern der Szene vor? (drei)
- raum: Spiel und Zeug, haus:automation, verdrahtet
- number: 17 segments: 3 real, 6 Aktor, 1 Extraktor, 7 unclear | n: 17 segments, 14 videos | window: all transcripts
- source: transcript_segments | sql: sql/G02_traktor_in_transcripts.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Hand labels from the caption context (kept in the SQL with the quote); the seven garbled ones could hold one more tractor or actor. Jan's farm slide says "Traktoren in 49 Videos" from the kiosk term trend, which also counts titles, descriptions and comments; on the transcript side that number is mostly actors.
- verdict: self-check SURVIVES (query 2 shows no unlabelled row; the list is complete).

### simon42's video of 25 October got the most first-day likes since June
- fact: simon42's video of 25 October 2026 got 5,497 likes in its first 24 hours, more than any video of the 39 channels on its first day since likes are recorded (June 2026); the previous high was 4,552 (a Spiel und Zeug Short, 05.09.), the best long-form 3,557. Its first-day like rate was 5,0 %. By 30 October it had 8,237 likes and 203,119 views.
- de: Kein Video der Szene hat seit Juni am ersten Tag so viele Likes bekommen wie das von simon42 vom 25. Oktober, fast 5.500 in 24 Stunden.
- raum: simon42
- number: 5,497 likes in 24 h; previous 4,552 / 3,557 (long-form) | n: all videos of the 39 channels published 01.06.-28.10.2026 with a poll 22-24 h after publishing | window: 2026-06-01 to 2026-10-29
- source: video_stats, videos | sql: sql/R02_first_day_likes_record.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The video is about a personal decision (title "Warte NICHT, bis es zu spät ist!! (warum ich gekündigt habe)"). Use the numbers only, do not read the title or talk about its content. Its 24-hour views (109,891) are not a record; seven Spiel und Zeug videos had more.
- verdict: self-check SURVIVES. Second way: max(likes) within 24 h and the last poll before 24 h (arg_max) agree for the top 8; only videos with a poll 22 to 24 h after publishing count.

### The Gastspiel in the scene's own words
- fact: Since Spiel und Zeug announced it on 8 August 2025, the Gastspiel appears in 26 videos of five channels (title, description or speech), 17 of them Spiel und Zeug's own (13 spoken). In the podcast of smarterkram and T-Flow (19.12.2025) it was called "neben der IFA so das größte Smart Home Event Deutschlands"; simon42 said on camera on 6 September 2026: "Dafür bin ich aber übrigens wieder auf dem Gastspiel bei Spiel und Zeug dieses Jahr. Danke nochmal für die Einladung, Andreas." Andreas used the venue as question one of his Christmas raffle 2025 ("Da war die richtige Antwort Düsseldorf").
- de: Im Podcast von smarterkram und T-Flow hieß das Gastspiel „neben der IFA so das größte Smart-Home-Event Deutschlands“, und erwähnt wurde es bisher in 26 Videos von fünf Kanälen, 17 davon bei Andreas selbst.
- quiz: Andreas hat in seiner Weihnachtsauslosung gefragt, wo das erste Gastspiel stattfand. Wer weiß es noch? (Düsseldorf)
- raum: Spiel und Zeug, smarterkram, T-Flow Smart Home, Flotomation, simon42
- number: 26 videos, 5 channels (Spiel und Zeug 17, Flotomation 3, smarterkram 3, SmartHütte 2, simon42 1) | n: 26 | window: 2025-08-08 to 2026-10-30
- source: videos, video_titles, video_descriptions, transcript_segments | sql: sql/G01_gastspiel_mentions.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Captions are auto-generated ("Spiel und zwei Gastspiel"); the podcast speaker introduces himself as Sascha next to Olli, and the description lists @smarterkram and @TheT_Flow, so say "im Podcast von smarterkram und T-Flow", not a name. Comments are not counted (Jan's "34" from the kiosk term trend includes them). The first Gastspiel was in Düsseldorf, not on a farm. Correction for Jan's farm slide: smarterkram's "DAS ist PURE Community Liebe!" (26.02.2026) is the recap of the Home Assistant Community Meetup in Hürth, not of the Gastspiel (description: "Home Assistant Community Meetup in Hürth – unser Recap").
- verdict: self-check SURVIVES (union of three sources; one 2021 ASR false hit, Smart-Live "halte das gastspiel an", removed by hand).

### Will Alex Kly pass 30,000 subscribers on the Gastspiel weekend?
- fact: Alex Kly went from 27,000 (1 October) to 28,900 (29 October) subscribers, 64 to 68 a day; at that pace he shows 29,930 to 29,990 on 14 November and reaches 30,000 around 15 or 16 November.
- de: Alex Kly wächst seit Oktober um rund 70 Abonnenten am Tag, und wenn das so weitergeht, fehlt ihm heute Abend nur noch eine Handvoll bis zur 30.000.
- quiz: Wetten? Hat Alex Kly heute Abend schon 30.000 Abonnenten? (live per API prüfen, siehe LIVE.md)
- raum: Alex Kly
- number: 28,900 on 29.10.; 64-68 per day; projection 29,930-29,990 on 14.11. | n: 29 daily values | window: 2026-10-01 to 2026-10-29
- source: channel_stats | sql: sql/R03_milestone_watchlist.sql | figure: none
- score: surprise 1 concreteness 2 robustness 0 tellability 2 visual 1 = 6
- caveat: A linear projection on a display rounded to 100; a single good video moves it by days. Rewrite the sentence on 12.11. with the real number. The same watchlist has Richard Polzer (700 around 1.11.) and Meine smarte Welt (9,000 around 9.11.).
- verdict: self-check SURVIVES as a projection (two paces, 14 and 28 days, agree within 60 subscribers).

## Quiz questions at a glance

| question | answer | candidate |
|---|---|---|
| Richard hatte 582 Abos, als sein Serverschrank-Video online ging. Wie viele Aufrufe nach elf Tagen? | 32.000 | Richard Polzer |
| Wie oft hat sich die Abozahl von haus:automation seit Mai geändert? | einmal | haus:automation |
| Wann stand zum ersten Mal „Weihnachten steht vor der Tür“ im Titel? | 18. September (T-Flow) | Weihnachten |
| Wie viele Aufrufe pro Minute bekommt Andreas' Video von heute früh gerade? | rund 70 (live) | Samstagabend |
| Wie viele Samstage hat Spiel und Zeug seit 2025 ausgelassen? | drei von 95 | Samstage |
| In wie vielen Titeln stand 2023 „Black Friday“? | in keinem | Black Friday |
| Wie viele Tage bis die Gastspiel-Talks 2025 online waren? | 271 | Talks |
| Wie viele echte Traktoren in 17 Mio. Wörtern? | drei | Traktor |
| Wo fand das erste Gastspiel statt? | Düsseldorf | Gastspiel in Worten |
| Hat Alex Kly heute Abend schon 30.000? | live | Alex Kly |
