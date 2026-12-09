# Theme A: growth and dynamics. Candidates

All numbers as of the snapshot, 2026-10-18 22:08 UTC. Scripts run from the repo root; `.py` files import `sql/_common.py` (read-only DuckDB open, blackout/ramp-up/24-Aug constants, poll cleaning).

### 725,000 views, five new likes
- fact: Alex Kly's video kiu5DGCIEBw went from 2,254 views and 92 likes on 24 Aug 2026 to 724,629 views and 97 likes at its last poll on 24 Sep: 320 times the views, 5 more likes.
- de: Ein Video von Alex Kly über dynamische Stromtarife stand am 24. August bei 2.254 Aufrufen, einen Monat später bei 724.629, und in dieser Zeit kamen genau fünf Likes dazu.
- number: 2,254 -> 724,629 views; 92 -> 97 likes | n: 1 video | window: 2026-08-24 to 2026-09-24
- source: video_stats, videos | sql: sql/17_alex_kly_views_vs_likes.sql, sql/12_surge_without_likes.sql | figure: figures/mit-hinweisen/aufrufe-ohne-likes.png, figures/ohne-hinweise/aufrufe-ohne-likes.png (data figures/aufrufe-ohne-likes.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Where the views came from is not public (no traffic source, no watch time); do not say or imply "bought". The video is cool tier and was last polled 2026-09-24, so the count today is higher. The surge starts four days after the 24 Aug counting change, but a ×320 jump is far beyond the ~2× that change explains.
- verdict: 

### Tipps, Tests & News overtook Spiel und Zeug as the biggest channel
- fact: On 19 June Tipps, Tests & News was 108,000 subscribers behind Spiel und Zeug, the biggest channel in the corpus; on 1 October (first poll ahead 07:29 UTC) it took the lead and now stands at 437,000 vs 417,000. It alone took 38.4 % of all subscribers gained by the 47 channels since 19 June (143,000 of 372,548).
- de: Im Juni lag Tipps, Tests & News noch 108.000 Abonnenten hinter Spiel und Zeug, seit dem 1. Oktober ist es der größte Kanal, den wir beobachten, und allein 38 % aller neuen Abonnenten der 47 Kanäle gingen dorthin.
- number: gap -108,000 -> +20,000; overtake 2026-10-01; 143,000 = 38.4 % of 372,548 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats, channels | sql: sql/08_tipps_tests_overtakes_spiel_und_zeug.sql, sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: figures/mit-hinweisen/abonnenten-ueberholt.png, figures/ohne-hinweise/abonnenten-ueberholt.png (data figures/abonnenten-ueberholt.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Subscriber counts are display-rounded to 3 significant figures (steps of 1,000 here), so the overtaking day is exact only to within about a day. Some channels were onboarded on 19 June, which is why the window starts then.
- verdict: 

### A video's strongest hour is around the eighth, not the first
- fact: For long-form videos with gap-free polling from publication, the hour with the most new views is in the median the 8th hour after upload (9th after 24 Aug); after 24 Aug none of 46 videos had its best hour in the first hour (before: 16 % of 68).
- de: Die stärkste Stunde eines neuen Videos ist meistens nicht die erste nach dem Upload, sondern ungefähr die achte.
- number: median best hour 8 (pre, n=68) and 9 (post, n=46); first hour best in 16 % pre, 0 % post | n: 114 long-form | window: published 2026-06-08 to 2026-10-16
- source: video_stats, videos | sql: sql/15_best_hour_is_not_the_first.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: YouTube validates young videos' counts and sometimes holds them back (audit finding 4), so part of the later peak could be counts released late. With looser coverage rules (gaps <= 2 h, n=325) the median is 7 to 8, so the result holds.
- verdict: 

### Shorts fade faster than long videos on every channel
- fact: In all 9 channels with at least 8 Shorts and 8 long videos to compare, Shorts reach half of their 30-day views sooner; the median channel's long videos take 2.6 times as long (appgefahren: Shorts 8 h, long videos 69 h; c't 3003 nearly equal, 26 h vs 28 h).
- de: Bei jedem Kanal, der beides macht, sind Shorts schneller durch als lange Videos: Im Mittel brauchen die langen Videos 2,6-mal so lange, bis die Hälfte ihrer Aufrufe aus dem ersten Monat da ist.
- number: 9 of 9 channels; median ratio 2.6 (pre-24-Aug 8/8 at ratio 3.6, post 4/5 at ratio 3.6) | n: 9 channels, 1,255 videos | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/03_shorts_vs_long_within_channel.py (uses sql/01_half_life_by_channel.py) | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Shorts and long videos are polled in different tiers; the half point is interpolated between polls up to 6 h apart, which blurs Shorts more.
- verdict: 

### simon42 climbed from fifth to third
- fact: simon42 grew from 208,000 to 269,000 subscribers since 19 June, overtaking WeLoveTech on 4 September and c't 3003 on 4 October, and is now the third-biggest channel in the corpus.
- de: simon42 ist seit Juni von Platz fünf auf Platz drei gestiegen und hat dabei WeLoveTech und c't 3003 überholt.
- number: 208,000 -> 269,000 (+32.5 % since 06-08: 203,000); overtakes 2026-09-04 and 2026-10-04 | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/07_subscriber_overtakes.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Display rounding; the overtake dates are the first day of a lasting lead in daily maxima.
- verdict: 

### Half-life: 17 hours at Marc testet..., five days at WeLoveTech
- fact: The median long-form video of Marc testet... gets half of its 30-day views within 17 hours; at WeLoveTech it takes 124 hours (more than five days), the slowest of 23 channels.
- de: Bei Marc testet... ist die Hälfte der Aufrufe aus dem ersten Monat nach 17 Stunden da, bei WeLoveTech dauert das mehr als fünf Tage.
- number: 16.8 h (n=18) vs 124.4 h (n=48); WeLoveTech is slowest both before (170 h, n=14) and after 24 Aug (106 h, n=20) | n: 468 long-form videos, 23 channels with >= 8 | window: published 2026-06-08 to 2026-09-18, 30 days each
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Marc testet... has only 3 qualifying videos after 24 Aug (20 h); its rank rests on the pre-August videos.
- verdict: 

### Spiel und Zeug reaches 1,000 views in 19 minutes
- fact: A long-form Spiel und Zeug video needs a median 19 minutes for its first 1,000 views; pixeledi Tech Hub needs about 25 hours. The fastest single video is Spiel und Zeug's "Ist Shelly geliefert? Die WAGO Matter-Aktoren sind da!" at 12.7 minutes.
- de: Ein neues Video von Spiel und Zeug hat im Mittel nach 19 Minuten die ersten 1.000 Aufrufe, bei pixeledi Tech Hub dauert das gut einen Tag.
- number: 19.1 min (n=13; 19.1 pre / 19.6 post) vs 1,498 min (n=12); fastest 12.7 min (4JKOQbgOlig) | n: 426 long-form with clean crossing | window: published 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/04_time_to_1000.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Mostly channel size (Spiel und Zeug has 30 times pixeledi's subscribers); the fun part is the absolute speed, not a comparison of quality.
- verdict: 

### simon42: 1,326 new subscribers per upload, pixeledi: 4
- fact: Since 19 June simon42 gained 61,000 subscribers with 46 uploads (1,326 per upload); pixeledi Tech Hub uploaded 654 videos and gained 2,700 (4 per upload).
- de: simon42 hat seit Juni mit 46 Uploads 61.000 Abonnenten dazugewonnen, pixeledi Tech Hub mit 654 Uploads nur 2.700.
- number: 1,326 vs 4 subscribers per upload | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Subscribers come from the whole channel, not from new uploads alone; display rounding (simon42 in steps of 1,000). pixeledi's uploads are 91 % Shorts.
- verdict: 

### SmartHomeFox crossed 100,000 subscribers
- fact: SmartHomeFox grew from 85,600 to 139,000 subscribers (+62 %), crossing 100,000 on 11 July 2026; the biggest relative gain of any channel above 10,000.
- de: SmartHomeFox hatte im Juni 85.600 Abonnenten, hat am 11. Juli die 100.000 geknackt und steht jetzt bei 139.000.
- number: 85,600 -> 139,000, +62.4 %; 100,000 crossed 2026-07-11 11:54 UTC | n: 47 channels | window: 2026-06-19 to 2026-10-18
- source: channel_stats | sql: sql/06_subscriber_milestones.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Other milestones in the window: Tipps, Tests & News 300,000 (21 Jun) and 400,000 (17 Sep), simon42 250,000 (12 Sep), WeLoveTech 250,000 (5 Oct), Stecker Checker 50,000 (14 Jun), technik inside 30,000 (23 Aug), smattex 10,000 (21 Sep). Only channels above 10,000 compared, since Carsten's world (+233 %) and FERNBEDIENT (3 -> 103) start tiny.
- verdict: 

### Late surges with almost no likes
- fact: Nine long-form videos had a late 7-day surge (at least 10,000 views, at least two weeks after upload) with under 0.5 likes per 1,000 new views: together 846,604 views and 53 likes. Six of the nine are about home batteries or power tariffs (Anker SOLIX twice, Zendure SolarFlow 2400 Pro twice in the same week on Marc testet... and Smart-Live, Sigenergy, a dynamic tariff).
- de: Neun Videos haben Wochen nach dem Upload plötzlich zusammen 846.604 Aufrufe bekommen, aber nur 53 Likes, und sechs davon handeln von Stromspeichern oder Stromtarifen.
- number: 9 videos, 846,604 views, 53 likes; the other 7 long-form late surges got 2,429 likes on 222,916 views | n: 16 long-form late surges | window: 2026-06-08 to 2026-10-18
- source: video_stats, videos | sql: sql/13_silent_surges_list.sql, sql/12_surge_without_likes.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: The 0.5-per-1,000 and 10,000-view thresholds are a choice; "likes lag views" is a known mechanism (audit #11). Traffic source is not public, so no claim about where the views came from. The Zendure timing (26/27 Jun on two channels) is a coincidence in the data, not an explanation.
- verdict: 

### Only 9 % of the first month on day one at Tipps, Tests & News
- fact: Long-form videos of Marc testet... get 61 % of their 30-day views in the first 24 hours; at Tipps, Tests & News it is 9 %, at WeLoveTech 12 %.
- de: Bei Marc testet... kommen 61 % der Aufrufe des ersten Monats schon am ersten Tag, bei Tipps, Tests & News nur 9 %.
- number: 61 % (n=18) vs 9 % (n=25) vs 12 % (n=48) | n: 468 long-form | window: published 2026-06-08 to 2026-09-18
- source: video_stats, videos | sql: sql/01_half_life_by_channel.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Tipps, Tests & News view counts are noisy in the first hours (different values at the same minute); the 24 h value is interpolated between polls up to 6 h apart. Overlaps the half-life candidate; use one of the two.
- verdict: 

### One in nine old Shorts still grows more than 1 % a week
- fact: Of 4,231 Shorts that were at least 90 days old in mid-September, 489 (11.6 %) still grew by more than 1 % per week until mid-October; c't 3003's "Das Problem mit Passkeys" from April 2025 grew 10.6 % per week.
- de: Jedes neunte Short, das älter als drei Monate ist, legt pro Woche noch mehr als 1 % Aufrufe zu, ein c't-3003-Short von April 2025 sogar über 10 % pro Woche.
- number: 489 / 4,231 = 11.6 %; median 0.14 %/week; top >= 10,000 views: 4zWrb53-h9w 10.6 %/week (50,284 -> 77,094) | n: 4,231 Shorts | window: 2026-09-15 to 2026-10-15
- source: video_stats, videos | sql: sql/10_still_growing_after_90_days.sql, sql/10b_still_growing_top.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Shorts only; no long-form video of that age is polled at both ends (cold tier dead, cool behind). Window is after 24 Aug, so these rates are under the new counting. Jan Pörtner's bj-HFQQxUYk (18.5 %/week) is faster but only 3 months old.
- verdict: 

### Steuer dein Leben lost subscribers despite 75 uploads
- fact: Steuer dein Leben went from 39,000 to 38,500 subscribers since 19 June while publishing 75 videos; it is the only channel with at least 10 uploads in the window that shrank.
- de: Steuer dein Leben hat seit Juni 75 Videos hochgeladen und trotzdem 500 Abonnenten verloren.
- number: 39,000 -> 38,500 (-500, -1.3 %); 75 uploads (62 Shorts) | n: 37 channels with >= 10 uploads | window: 2026-06-19 to 2026-10-18
- source: channel_stats, videos | sql: sql/16_subscribers_per_upload.sql, sql/05_subscriber_growth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Display rounding is 100 at this size, so -500 is five steps, small but real. Its peak in the window was 39,500.
- verdict: 

## Superlatives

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

## Notes

- Every view-based number either stays on one side of 24 Aug or reports both sides. The half-life tables drop videos whose 30 days straddle 24 Aug from the per-side columns.
- Poll cleaning (`_common.clean`): polls below 90 % of the running maximum are dropped (stale replicas: Tipps, Tests & News returns different counts within the same minute). Zero views are dropped everywhere.
- Biggest hour: the IFA video's top hour contains a 45-minute polling gap (20:57 -> 21:41) during which the counter jumped 35,000. The 10-minute polls before and after show 3,000-6,000 per 10 minutes, so the hour is real but lumpy. Likes rose 236 in that hour against 1,345 for the first 11,000 views.
- Silent surges (Alex Kly, verdrahtet and the list in sql/13): state only views and likes. The audit (finding 11) retracted bought-view claims and the traffic source is not public. Sponsor and product context of these videos belongs to the sponsor/description explorers: kiu5DGCIEBw (dynamic tariff), O1q2prpYuDA and KT9RgpjEgWs (Anker SOLIX), aVjn1jUcFY4 and SGYcei4pvWQ (Zendure, same week), ZuyIo-TWZBo (Sigenergy).
- FERNBEDIENT (3 -> 103 subscribers) is the project's own channel; I left it out of the growth rankings.
- Subscriber figures are display-rounded; overtake dates come from daily maxima.
- Scratch helper copies were overwritten once by another agent in the shared scratchpad, so I moved mine to a subfolder. No effect on results.
