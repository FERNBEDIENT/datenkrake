# Candidates, theme H (durations and format)

Long-form below always means `not is_short and not was_livestream`. Snapshot 2026-10-18 22:08 UTC.

### Videos jump over the 8-minute mid-roll line
- fact: Since 2022, 248 long videos run 8:00–8:29 but only 138 run 7:30–7:59 (1,8x); before 2020 it was the other way round (128 below, 105 above), and 16 of 27 channels have more videos just above 8:00 than just below (5 the other way).
- de: Seit 2022 gibt es fast doppelt so viele Videos mit acht Minuten und ein paar Sekunden wie mit sieben Minuten und ein paar Sekunden, denn ab acht Minuten darf YouTube mitten im Video Werbung schalten.
- number: 248 vs 138 (2022–2026), 105 vs 128 (2008–2019), 16 of 27 channels | n: 7.365 long videos 2022–2026 | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql, sql/02b_figure_midroll_bump.py | figure: figures/mit-hinweisen/midroll-8-minuten.png, figures/ohne-hinweise/midroll-8-minuten.png (data figures/midroll-8-minuten.csv)
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 2 = 9
- caveat: Three channels carry most of the jump (Tipps, Tests & News 7 → 34, Steuer dein Leben 3 → 30, pixeledi Tech Hub 14 → 28); the bump only appears from 2022, not right after YouTube's 2020 change (2020–2021: 61 below, 52 above).
- verdict: 

### Shorts are a third of the uploads but a sliver of the airtime
- fact: 8.198 of 23.210 videos (35,3 %) are Shorts, but even at the maximum allowed length they add at most 346 hours to the 3.734 hours of long videos (8,5 % of all airtime); at the 34-second median of the Shorts we can measure it is about 77 hours (2,0 %).
- de: Jedes dritte Video in der Nische ist ein Short, aber selbst wenn jeder Short die erlaubte Höchstlänge hätte, machten sie weniger als ein Zehntel der gesamten Sendezeit aus.
- number: 35,3 % of uploads, ≤ 8,5 % of hours (≈ 2,0 % at 34 s) | n: 23.210 videos | window: all
- source: videos | sql: sql/07_shorts_share_vs_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: `duration_s` is NULL for 7.827 Shorts, so Shorts hours are a bound (60 s before 2024-10-15, 180 s after), not a measurement; the 34-second median comes from the 371 Shorts with a duration, which are all ≤ 60 s.
- verdict: 

### SmarthomeAssistent's videos got eleven times longer
- fact: SmarthomeAssistent's first 50 long videos (Nov 2016 to Aug 2017) had a median of 2,0 minutes, its last 50 (since June 2026) 22,0 minutes, the largest growth among channels with at least 100 long videos and a ten-year history; the yearly median went 2,0 (2017), 11,7 (2019), 12,3 (2025), 20,0 (2026).
- de: SmarthomeAssistent hat 2016 mit Zwei-Minuten-Clips angefangen und macht heute Videos von 22 Minuten, also elfmal so lang.
- number: 2,0 → 22,0 min (ratio 10,96) | n: 1.286 long videos | window: 2016-11-10 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 1 = 8
- caveat: SmartHomeFox has a slightly higher ratio (1,9 → 22,0, 11,7x) but its first 50 are 2022–2024 clips and n = 229; channel id UCaI0fhScgG93rrjX0J5hr9w.
- verdict: 

### Techpool went from hour-long podcast to twelve-minute videos
- fact: Techpool's first 50 long videos (Feb to Nov 2020, numbered podcast episodes) had a median of 78,5 minutes, its last 50 have 12,7 minutes, the only channel with at least 100 long videos whose videos got clearly shorter (ratio 0,16).
- de: Techpool hat 2020 mit Podcast-Folgen von über einer Stunde angefangen und macht heute Videos von knapp 13 Minuten.
- number: 78,5 → 12,7 min | n: 493 long videos | window: 2020-02-08 to 2026-10-18
- source: videos, channels | sql: sql/08_channel_length_change.sql | figure: none
- score: surprise 2 concrete 2 robust 2 tellability 2 visual 0 = 8
- caveat: The break is one format switch at the turn of 2021 (2020 median 78,5, 2021 12,3), not a gradual trend; channel id UCGhqHo8Qfv1WSqFvK2eLugA.
- verdict: 

### The most common exact length is 8:02
- fact: Among 13.189 long videos, the most common exact duration is 482 seconds (8:02, 25 videos), 481 seconds (8:01, 24) is third, while exactly 8:00 has only 9; the 49 videos at 8:01 or 8:02 come from 19 channels.
- de: Die häufigste Videolänge in der ganzen Nische ist genau acht Minuten und zwei Sekunden, also knapp über der Grenze, ab der YouTube Werbung mitten im Video erlaubt.
- number: 482 s = 25 videos, 481 s = 24, 480 s = 9 | n: 13.189 long videos | window: all
- source: videos | sql: sql/01_most_common_duration.sql | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Counts per second are small; 609 s (10:09) has 24 too, so 8:02 wins by one video. Steuer dein Leben alone has 12 of the 49.
- verdict: 

### Longer videos get more views, in 34 of 35 channels
- fact: Within channel, longer long videos had more views in 34 of 35 channels (Spearman rho > 0, significant in 21, significantly negative in none, median rho 0,20), and the result holds after controlling for video age.
- de: In 34 von 35 Kanälen gilt: Je länger das Video, desto mehr Aufrufe hat es, kein einziger Kanal zeigt das Gegenteil.
- number: 34 of 35 channels, median rho 0,20 (partial for age 0,20) | n: 5.481 long videos published 2023-01-01 to 2026-03-31 | window: views snapshot 2026-06-15 to 2026-06-22
- source: videos, channels, video_stats | sql: sql/05_duration_vs_views_spearman.py | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 2 visual 0 = 7
- caveat: Correlation, not cause: long videos tend to be the big tests and tutorials; views are from the last week the cold tier was polled, before 24 August, so the post-August counting is not covered.
- verdict: 

### Steuer dein Leben never lands just under eight minutes
- fact: Since 2024, Steuer dein Leben has published 15 long videos between 8:00 and 8:29 and none between 7:30 and 7:59; 9 of the 15 end within the first five seconds after 8:00.
- de: Steuer dein Leben hat seit 2024 fünfzehn Videos mit gut acht Minuten veröffentlicht und kein einziges mit siebeneinhalb bis acht Minuten.
- number: 15 vs 0, 9 within 8:00–8:05 | n: 160 long videos | window: 2024-01-01 to 2026-10-18
- source: videos, channels | sql: sql/02_midroll_bump_8min.sql (last query) | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Small n per window; intent is inferred from the pattern, not stated by the creator. Channel id UC6tOdC66bmw1PTYZ9Mxup0g.
- verdict: 

### SmartHütte: 38 livestreams, more hours than any channel in 2026
- fact: SmartHütte has published only livestreams (38 since 2026-02-24, median 141,5 minutes) and with them 91,4 hours of video in 2026, more than any other channel (next: c't 3003 with 57,9 hours from 155 videos).
- de: SmartHütte hat dieses Jahr nur 38 Livestreams veröffentlicht und kommt damit auf mehr Stunden Video als jeder andere Kanal in der Nische.
- number: 91,4 h from 38 videos vs 57,9 h from 155 | n: 47 channels | window: 2026-01-01 to 2026-10-18
- source: videos, channels | sql: sql/09_smarthuette_live_only.sql | figure: none
- score: surprise 2 concrete 2 robust 1 tellability 2 visual 0 = 7
- caveat: Relies on `was_livestream` and `duration_s` of stream archives; Shorts hours are not counted for any channel (pixeledi Tech Hub has 1.579 videos in 2026, mostly Shorts). Channel id UCkiS_mf8Y6YkkVThPIn8uDQ.
- verdict: 

### Long videos got five times longer since 2010, and a quarter longer within channels
- fact: The median long video went from 3,1 minutes (2010) to 15,0 minutes (2026), and the share of 10-minute-plus videos from 9,7 % (2015) to 77,7 % (2026); within the same channels the median grew by 26 % from 2019–2021 to 2025–2026 (15 of 16 channels longer, all 16 with a higher 10-minute share).
- de: Ein typisches langes Video in der Nische dauerte 2010 drei Minuten und heute fünfzehn, und drei von vier sind inzwischen länger als zehn Minuten.
- number: 3,1 → 15,0 min, 9,7 % → 77,7 % ≥ 10:00, within channel ×1,26 | n: 13.109 long videos since 2010, 16 channels for the within check | window: 2010-01-01 to 2026-10-18
- source: videos | sql: sql/04_median_duration_by_year.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 1 = 7
- caveat: Most of the long-run rise is composition (3 channels in 2010, 31–38 since 2023); only the +26 % within-channel number survives a channel fixed effect.
- verdict: 

### 156 days of video, nonstop
- fact: The corpus holds 3.737,7 hours of video with a known duration, 155,7 days nonstop; Tipps, Tests & News alone has 331,3 hours (13,8 days, 8,9 % of the total).
- de: Wer alle Videos der Nische am Stück schauen will, sitzt gut fünf Monate davor, allein für Tipps, Tests & News fast zwei Wochen.
- number: 3.737,7 h = 155,7 days; 331,3 h for Tipps, Tests & News | n: 15.383 videos with duration | window: 2008-01-02 to 2026-10-18
- source: videos, channels | sql: sql/03_total_hours.sql | figure: none
- score: surprise 1 concrete 2 robust 1 tellability 2 visual 0 = 6
- caveat: Excludes most Shorts (no duration, at most 346 h more), and the archive covers only what the channels still have online.
- verdict: 

### The pandemic livestream year
- fact: In 2020 the niche streamed 155 hours (137 streams, median 54 minutes), against 33 hours in 2019 and 42 hours in 2021.
- de: Im Corona-Jahr 2020 waren die Kanäle fast fünfmal so lange live wie im Jahr davor, danach ging es sofort wieder zurück.
- number: 33 h (2019), 155 h (2020), 42 h (2021) | n: 253 livestreams 2019–2021 | window: 2019–2021
- source: videos | sql: sql/11_livestream_2020.sql | figure: none
- score: surprise 1 concrete 2 robust 0 tellability 2 visual 1 = 6
- caveat: Three channels make 130 of the 155 hours (Tipps, Tests & News 60 h, mostly Star Citizen; Spiel und Zeug 44 h; SmartHome yourself 26 h); `was_livestream` also counts premieres; the pandemic link is a reading, not tested.
- verdict: 

### Nobody cuts to the full minute
- fact: Of 12.554 long videos between 2:00 and 60:00, 209 end on a full minute, exactly as many as chance predicts (209,2); exactly 8:00 has 9 videos against an average of 15,6 for its neighbouring seconds.
- de: Videos, die auf die Sekunde genau eine volle Minute lang sind, gibt es nicht öfter als per Zufall, nur die Acht-Minuten-Grenze wird gezielt um ein, zwei Sekunden überschritten.
- number: 209 vs 209,2 expected (ratio 1,00) | n: 12.554 | window: all
- source: videos | sql: sql/10_round_minutes.sql | figure: none
- score: surprise 1 concrete 2 robust 2 tellability 1 visual 0 = 6
- caveat: A null result; it is mainly useful as the foil for the 8:01/8:02 fact.
- verdict: 

## Superlatives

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

## Notes

- `is_short` is set by the collector as "listed in the Shorts tab, or duration ≤ 60 s" (apps/worker/src/jobs/discover-channel.ts). So no long-form video is under 61 s, and pre-2020 "Shorts" (8 in 2008) are just short clips. The 371 Shorts with a duration are all ≤ 60 s.
- `was_livestream` includes premieres: median "livestream" length is 12–15 min for most channels. Only the channel-level SmartHütte fact and the superlatives rely on it.
- Views for the duration/views test come from 2026-06-15 to 2026-06-22, when the cold tier (12.397 of 13.189 long videos) was still polled. There is no post-24-August snapshot for most long videos, so the "one side of 24 August" rule is met by staying before it.
- Hours per year: 664 h in 2025, already 680 h by 18 October 2026 (sql/03_total_hours.sql), but 2026 includes channels that only joined recently (SmartHütte 91 h), so I did not make it a candidate.
- Shorts share over time is theme G's; I only used the duration-based angle (uploads vs hours) and per-channel shares.
- Helper scripts .py are run from the repo root with `.venv-analysis/Scripts/python.exe`. The .sql files hold several statements; run them statement by statement (none contains a `;` inside a comment).
