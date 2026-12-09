# Theme G: publishing rhythm, candidates

All local times are Europe/Berlin. Snapshot 2026-10-18 22:08 UTC, 23 210 videos, 47 channels. The corpus is each channel's full history: our video count per channel matches the latest `channel_stats.video_count` within a few videos.

### Monday is the dead day for long videos
- fact: Across the 38 channels with at least 50 long-form videos, Monday carries on average 7.9 % of a channel's long-form uploads, against 21.9 % on Friday and 21.7 % on Sunday; 32 of the 38 channels publish less than one seventh of their long videos on Mondays. Shorts are flat (Monday 14.3 %).
- de: Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 8 % pro Kanal, am Freitag und am Sonntag dagegen jeweils 22 %.
- number: 7,9 % Mo vs 21,9 % Fr / 21,7 % So (channel-weighted); pooled 9,1 % vs 18,4 % / 19,1 %; since 2024-10-18 pooled 9,6 % vs 18,6 % / 20,8 % | n: 15 012 long-form videos, 38 channels | window: all, checked again for 2024-10-18 to 2026-10-18
- source: videos | sql: sql/02_monday_dead_day.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Weekday is taken in Berlin time from `published_at`. The audit says "no consistent days of the week"; that was about views, and this is upload volume, so it does not contradict it.
- verdict: 

### The niche uploads 63 % more than a year ago, and nearly all of that is Shorts
- fact: From 1 January to 18 October 2026 the 47 channels published 5,772 videos against 3,549 in the same window of 2025 (+63 %), but long-form only went from 1,901 to 1,991 (+5 %). Shorts went from 1,648 to 3,781. Shorts passed half of all uploads for the first time in January 2025 (51.2 %) and reached 75.0 % in September 2026.
- de: Die Kanäle laden dieses Jahr 63 % mehr hoch als im Vorjahr, aber bei den langen Videos sind es nur 5 % mehr, den ganzen Rest machen Shorts aus.
- number: 5.772 vs 3.549 (+63 %); long-form 1.991 vs 1.901 (+5 %); Shorts share 51,2 % (Jan 2025), 75,0 % (Sep 2026) | n: 23 210 | window: 1 Jan to 18 Oct of 2025 and 2026; monthly since 2022
- source: videos | sql: sql/15_niche_growth.sql, sql/06_shorts_majority.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Survivorship. We follow channels that exist and are active today, so earlier years are undercounted relative to "the niche". The 2025 vs 2026 comparison covers 41 vs 45 active channels; pixeledi alone has 1,579 uploads in 2026.
- verdict: 

### Scheduled uploads went from rare to almost half
- fact: In 2011 only 1.6 % of long-form uploads went live at minute :00 (the mark of a scheduled publish); by 2024 it was 46.6 %. The per-channel average (channels with >= 20 long videos that year) rose from 2.2 % to 49.0 % over the same years, so this is channels changing their habits, not only new channels.
- de: 2011 ging nur jedes fünfzigste lange Video zur vollen Stunde online, 2024 war es fast jedes zweite.
- number: 1,6 % (2011) → 46,6 % (2024); 38,2 % in 2026 so far | n: 15 012 long-form videos | window: 2010 to 2026-10-18
- source: videos | sql: sql/03_full_hour_rise.sql, sql/03_full_hour_rise_figure.py | figure: figures/mit-hinweisen/volle-stunde.png, figures/ohne-hinweise/volle-stunde.png (data figures/volle-stunde.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Minute :00 is a proxy; a creator can schedule 16:30 (CTech&Media) or 07:22 (pixeledi), and a manual upload can land on :00 by chance (expected 1.7 %). 2025 dips to 33 %, and the per-channel mean dips the same way (32.8 %); I have not found why.
- verdict: 

### Ten channels, one minute: the Home Assistant Community Showcase
- fact: On 9 September 2024 at 17:00, ten channels published their contribution to the joint "Home Assistant Community Showcase Sommer 2024" within 44 seconds (17:00:05 to 17:00:49); two more followed that evening. The record for most channels in one minute (11, with one unrelated pixeledi Short) belongs to that minute. The 2023 edition put six channels online between 20:00:00 and 20:00:30 on 30 July 2023.
- de: Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen.
- number: 10 channels in 44 s (11 channels in the minute); 6 channels in 30 s in 2023 | n: 23 210 videos, all minutes | window: all
- source: videos, channels | sql: sql/01_showcase_same_minute.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: The pixeledi Short (ri9-cDsazeI, "Woran erkennt man, dass man ein #nerd ist?") in that minute is unrelated, so say ten, not eleven.
- verdict: 

### CTech&Media: eleven years at 16:30 on Wednesdays, now 10:00 on Sundays
- fact: From 2013 to 2023, 255 of CTech&Media's 528 videos went online at exactly 16:30, 285 of them on a Wednesday. Since late 2024 the slot is Sunday 10:00: in 2026, 35 of 41 videos at exactly 10:00 and 40 of 41 on a Sunday. Over the last two years it is the most predictable channel in the set (hour entropy 0.83 bits, next best 1.25).
- de: CTech&Media hat elf Jahre lang mittwochs um halb fünf hochgeladen und kommt heute fast nur noch sonntags um Punkt zehn.
- number: 255/528 at 16:30 (2013–2023); 35/41 at 10:00 and 40/41 Sundays (2026) | n: 679 | window: 2013 to 2026-10-18
- source: videos | sql: sql/04_ctech_1630_to_1000.sql, sql/17_hour_entropy.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The switch took a year (first 10:00 upload 2024-09-29, last 16:30 2025-05-30); "since 2025" is the clean statement.
- verdict: 

### Sunday channels and weekday channels
- fact: Steuer dein Leben publishes 43.3 % of its videos on a Sunday; c't 3003 publishes 1.8 % (9 of 487), the lowest of the 37 channels with at least 100 videos, followed by Stecker Checker at 2.1 %.
- de: Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, c't 3003 lädt dagegen sonntags so gut wie nie hoch, nur 9 von 487 Videos.
- number: 43,3 % vs 1,8 % (9/487) | n: 37 channels with >= 100 videos | window: all
- source: videos, channels | sql: sql/16_superlatives.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Weekday in Berlin time; Sunday shares for channels with few uploads per week swing with a single schedule change (see CTech&Media).
- verdict: 

### PowerHausAI: every second Sunday, like clockwork
- fact: 27 of PowerHausAI's 28 videos appeared on a Sunday, and 24 of the 27 gaps between uploads are exactly 14 days; 25 of 28 went live at 17:00 or 18:00 local time.
- de: PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen.
- number: 27/28 Sundays; 24/27 gaps = 14 days | n: 28 | window: 2025-05-11 to 2026-06-14
- source: videos | sql: sql/05_powerhausai_biweekly_sunday.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Small channel, and silent since 2026-06-14 (126 days at export), so it is a fact about the past rhythm.
- verdict: 

### 215 weeks without a gap, and the longest streak still running
- fact: Steuer dein Leben published something in 215 consecutive weeks (27 June 2022 to the week of 3 August 2026), the longest run in the corpus; it broke with a two-week summer gap, after which the channel posted "Nach 6 Jahren ist Schluss" (Y6Y_IEESrWg) and switched to daily motivation Shorts. The longest run still alive is SmarthomeAssistent's: 196 weeks in a row since January 2023.
- de: SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück.
- number: 215 weeks (Steuer dein Leben, ended); 196 weeks (SmarthomeAssistent, alive) | n: 47 channels | window: all, weeks Monday to Sunday Berlin
- source: videos | sql: sql/08_weekly_streaks.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Shorts count as uploads. Without Shorts the streaks are shorter; not computed.
- verdict: 

### 63 Shorts in one day from the IFA floor
- fact: On 7 September 2026, Jan Pörtner published 63 Shorts between 06:30 and 19:05, nearly all titled "… | IFA 2026". It is the most uploads by one channel in one day and makes that day the busiest in the corpus (98 uploads).
- de: Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen.
- number: 63 | n: 23 210 | window: all
- source: videos, channels | sql: sql/07_busiest_day.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Second place is Tipps, Tests & News with 29 on 2026-06-05. Jan Pörtner's Shorts share went from 14 % (2022) to 83 % (2026), so this fits a trend, not a one-off.
- verdict: 

### pixeledi publishes at 07:22
- fact: pixeledi Tech Hub has put 364 Shorts online at exactly 07:22, 266 of its 1,441 Shorts in 2026, an odd minute that only a scheduler produces this often. It is the most-used single clock time of any channel in the corpus.
- de: pixeledi Tech Hub hat 364 Shorts auf die Minute genau um 7:22 Uhr veröffentlicht.
- number: 364 (13,1 % of 2.777); 266 of 1.441 Shorts in 2026 | n: 2 777 | window: 2025-07-08 to 2026-10-18
- source: videos | sql: sql/11_odd_minute_schedule.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The time is constant in Berlin time (05:22 UTC in summer), so it is a local schedule. smattex does the same at 07:31 (72 Shorts).
- verdict: 

### The 3 am channel
- fact: 48 of the 61 uploads in the corpus that went live between 03:00 and 03:59 local time are from Tipps, Tests & News, as are 230 of the 464 uploads between midnight and 5 am; 18 of the 48 are from 2026.
- de: Wenn um drei Uhr nachts ein neues Video erscheint, ist es fast immer von Tipps, Tests & News: 48 von 61.
- number: 48/61 (3 am), 230/464 (0–5 am) | n: 23 210 | window: all
- source: videos | sql: sql/10_three_am.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Publish time is not when someone was awake; a scheduled or processing-delayed upload can land at 3 am. Tipps, Tests & News is also the least regular channel by upload hour (entropy 4.46 of 4.58 bits).
- verdict: 

### Christmas Eve is a SmartHome yourself tradition
- fact: SmartHome yourself published on 24 December in six different years (2017 to 2021 and 2025), more than any other channel; Steuer dein Leben and appgefahren follow with five years each. The whole corpus holds 57 Christmas Eve uploads in 18 years.
- de: SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, meistens zur Mittagszeit.
- number: 6 years, 8 videos | n: 57 Christmas Eve uploads | window: all
- source: videos | sql: sql/14_christmas_eve.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Small numbers; the videos are ordinary tutorials (ESPHome, Arduino), only one is a Christmas video.
- verdict: 

### Back after twelve years
- fact: Tristans Smartes Heim posted a video about calibrating an Eee PC touchscreen on 21 February 2008, then nothing for 4,698 days until the first Home Assistant tutorial on 1 January 2021. It is the longest silence of any channel that came back; achNina (1,475 days, 2016 to 2020) and Richard Polzer (1,617 days) follow.
- de: Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video.
- number: 4.698 days (12 years 10 months) | n: 47 channels | window: all
- source: videos | sql: sql/09_longest_comeback.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Only public videos are visible; deleted or private videos from the gap would not show up.
- verdict: 

## Superlatives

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

## Notes

- **Time-zone trap for anyone re-running this:** DuckDB casts a naive TIMESTAMP to TIMESTAMPTZ in the session TimeZone, and on this machine that is Europe/Berlin. `timezone('Europe/Berlin', published_at::timestamptz)` then returns the UTC value unchanged. Every .sql here starts with `SET TimeZone = 'UTC'`; sql/00_local_time_note.sql shows the check (21:32 local for 20:32 UTC in January).
- Minute and second are the same in UTC and Berlin, so the full-hour and same-minute numbers need no conversion. Hour, weekday and date facts use Berlin time.
- `was_livestream` is "listed in the Streams tab" (apps/worker/src/jobs/discover-channel.ts) and catches premieres or scheduled videos on some channels (PowerHausAI 28/28, SmartHütte 38/38). I did not build livestream-share candidates on it. See dead_ends.md.
- 269 videos before 2021 carry `is_short`; YouTube put old short clips into the Shorts tab later. "First Short" therefore has two answers, both listed.
- Pre-2015 timestamps rest on few channels (1 to 5 active), so the early bars of the full-hour figure are a handful of channels. The per-channel average in sql/03 confirms the trend from 2018 on, where at least 8 channels contribute per year.
- Channel pairs uploading together beyond chance came back null after multiple-testing correction (dead_ends.md, sql/dead_pairs_same_day.py).
- Not checked: streaks excluding Shorts; whether uploads at :00 get more views (out of theme, and it would need the 24 August split).
