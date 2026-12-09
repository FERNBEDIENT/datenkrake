# Theme M: scale and meta, candidates

All numbers as of 2026-10-18 22:08 UTC. Observation start = first `channel_stats` row, 2026-05-25 20:06:11 UTC, so the window is 146,08 days. SQL paths are relative to `analysis/funfacts-2026-10-18/M-scale/`; run them from the repo root.

### The corpus is longer than the time we have been watching
- fact: The long-form videos in the corpus add up to 3 737,7 hours, while the collector has been running for 3 506,0 hours, so there is 1,07 seconds of video for every second of observation (Shorts not even counted).
- de: Wer am 25. Mai angefangen hätte, alle Videos in unserer Datenbank am Stück zu schauen, wäre heute immer noch nicht fertig, und dabei sind die Shorts noch gar nicht mitgezählt.
- number: 3.737,7 h video vs 3.506,0 h observation, ratio 1,066 | n: 15 383 videos with duration (7 827 without, nearly all Shorts) | window: all videos; observation 2026-05-25 20:06 to 2026-10-18 22:08
- source: videos, channel_stats | sql: sql/01_corpus_longer_than_window.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: It is a lower bound, because Shorts have no `duration_s`; only 308,1 h (2,1 h per day) of it was published during the window, the rest is archive.
- verdict: 

### A quarter of new long videos get their description rewritten after upload
- fact: Of 949 long-form videos published since 29 May, 255 (26,9 %) changed their description at least once after we first saw it, against 1,2 % of Shorts; the median first change comes 7,1 hours after publishing, and 34,5 % of first edits add a link.
- de: Gut jedes vierte neue lange Video bekommt nach dem Hochladen noch eine neue Beschreibung, meistens innerhalb der ersten sieben Stunden, und oft kommt dabei ein Link dazu.
- number: 26,9 % (255 of 949); without Alles Automatisch 23,7 % (213 of 899, 35 channels); Shorts 1,2 % (26 of 2 170); median 7,1 h; 34,5 % add a link | n: 949 long-form videos | window: published 2026-05-29 to 2026-10-18
- source: video_descriptions, videos, channels | sql: sql/03_description_edits.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Edits are only visible while a video is still being polled; an edit after polling slowed down would be missed, so 26,9 % is a lower bound. Alles Automatisch (84 %) pre-schedules uploads and edits before release, which is why it is reported with and without.
- verdict: 

### The collector asks half as often per video as it did in July
- fact: In July the collector polled each video it touched 7,0 times a day on average; in October it is 3,7, and the warm tier, hourly on paper, gets a poll about every 7,2 hours.
- de: Im Juli haben wir jedes Video im Schnitt siebenmal am Tag abgefragt, im Oktober sind es nicht einmal mehr vier Abfragen, weil immer mehr Videos um dieselbe Zeit konkurrieren.
- number: 7,0 (July) to 3,7 (October) polls per video per day; 46 999 to 30 038 polls per day; warm tier median 3,35 polls per day = every 7,2 h | n: 122 clean days; 8 211 warm videos | window: 2026-06-09 to 2026-10-17, without 2026-08-07 to 2026-08-15
- source: video_stats, videos | sql: sql/05_polls_per_video_per_day.sql, sql/05_polls_per_video_per_day_figure.py | figure: figures/mit-hinweisen/polls-per-day.png, figures/ohne-hinweise/polls-per-day.png (data figures/polls-per-day.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: The warm-tier backlog is known from the audit (finding 6, warm tier 90 % mistiered); this is the refreshed number plus the trend. `poll_tier` is the current tier, not the tier at the time of each poll.
- verdict: 

### We polled a video for 56 days before it went online
- fact: 129 videos were found by the collector before their publish time and polled at zero views 50 499 times in total; the record is Alles Automatisch's "Home Assistant Grundriss erstellen" (3oMev9BNcYA), seen 56,1 days early and asked about 795 times before release.
- de: Ein Video von Alles Automatisch haben wir 56 Tage lang 795-mal abgefragt, bevor es überhaupt erschienen ist, und es hatte die ganze Zeit null Aufrufe.
- number: 129 videos, 50 499 polls at zero views; record 56,1 days, 795 polls | n: 151 videos seen > 1 h before published_at | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: sql/02_polled_before_published.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: We read this as scheduled uploads (premieres) listed in advance; the other 22 early videos had views before published_at, which points to videos that were public earlier and had their date reset. Four channels make up most of it (pixeledi Tech Hub 45, Alles Automatisch 35, smarterkram | Olli 19, T-Flow Smart Home 9).
- verdict: 

### For 1 123 videos we looked more often than people watched
- fact: For 1 123 videos (4,8 % of the corpus) the collector's number of polls is higher than the highest view count YouTube ever reported; Smart Dome's "XP-Pen Pilot Pro Review" was polled 1 222 times and has 98 views.
- de: Bei 1.123 Videos haben wir öfter nachgeschaut, als Menschen sie angesehen haben, zum Beispiel 1.222 Abfragen gegen 98 Aufrufe bei einem Test von Smart Dome.
- number: 1 123 of 23 210 (4,8 %); example y2ETEYAS62M 1 222 polls vs 98 views; extreme OJDhrVzzYMs (SmartHütte livestream) 820 polls vs 4 views | n: 23 210 | window: 2026-05-25 to 2026-10-18
- source: video_stats, videos, channels | sql: sql/04_more_polls_than_views.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Our polls do not count as views. Concentrated in a few channels (pixeledi Tech Hub 407, Tipps, Tests & News 205, Techpool 102), and many are past livestreams, which collect few replay views.
- verdict: 

### A new long video gets 130 check-ins on day one, a new Short five
- fact: Since the August blackout a new long-form video is polled about every 9,1 minutes in its first 24 hours (131 polls), a new Short about every 4,9 hours (5 polls); in June the long-form cadence was 5,4 minutes.
- de: Ein neues langes Video fragen wir am ersten Tag rund 130-mal ab, einen neuen Short nur fünfmal.
- number: long-form 131 polls, median gap 9,1 min; Shorts 5 polls, median gap 291,2 min (2026-08-16 to 2026-10-16); June long-form 5,4 min, 217 polls | n: 402 long-form, 1 015 Shorts | window: published 2026-08-16 to 2026-10-16 (monthly breakdown in the SQL from June)
- source: video_stats, videos | sql: sql/06_day_one_long_vs_short.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Only videos discovered within 1 h of publishing; the nominal hot cadence is 5 min, so long-form is now polled at roughly half the nominal rate.
- verdict: 

### Transcripts are 0,4 % of the rows but 36 % of the bytes
- fact: The 23 exported tables hold 6 297 579 rows and 966 MB of CSV; video_stats is 78,6 % of all rows, but the biggest file is transcripts with 346,8 MB (35,9 % of the bytes) from only 23 207 rows.
- de: Die Datenkrake besteht zu fast 80 % aus Aufruf-Zählungen, aber den meisten Speicher brauchen die Untertitel: 23.207 Zeilen, ein gutes Drittel aller Daten.
- number: 6 297 579 rows; 966 170 940 bytes CSV; video_stats 4 948 131 rows (78,6 %), 236,4 MB; transcripts 23 207 rows (0,4 %), 346,8 MB (35,9 %) | n: 23 tables | window: snapshot 2026-10-18
- source: all tables, data/csv-2026-10-18/*.csv | sql: sql/07_dataset_size.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: CSV size depends on the export format (JSON text, 6-digit timestamps); the DuckDB file is 808 MB. Helper tables (transcript_segments etc.) are not counted.
- verdict: 

### One new data point every two seconds, for 146 days
- fact: video_stats and channel_stats together got 6 099 303 rows in 146,08 days, one row every 2,07 seconds or 41 752 a day.
- de: Seit dem 25. Mai hat die Datenkrake im Schnitt alle zwei Sekunden einen neuen Messwert gespeichert, über 146 Tage lang.
- number: 6 099 303 rows, 2,07 s per row, 41 752 per day | n: 4 948 131 + 1 151 172 | window: 2026-05-25 20:06 to 2026-10-18 22:08
- source: video_stats, channel_stats | sql: sql/08_one_row_every_two_seconds.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: An average over the 207-hour blackout and the ramp-up; the busiest day (2026-07-05) had 55 988 video polls alone.
- verdict: 

### 86 % of the corpus is older than the project
- fact: 19 914 of 23 210 videos (85,8 %) were published before collection began; the oldest is "PointUI Home 1.01b" by Tipps, Tests & News from 2 January 2008, 18,8 years before the export.
- de: Fast neun von zehn Videos in der Datenkrake sind älter als das Projekt selbst, das älteste stammt vom 2. Januar 2008.
- number: 19 914 archive vs 3 296 in window (85,8 %); oldest gpm9kniUshI, 2008-01-02 20:32:05, 18,8 years | n: 23 210 | window: all
- source: videos, channel_stats, channels | sql: sql/12_archive_depth.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The archive was loaded during onboarding (trap 13), so its stats start in May/June 2026, and most of it sits in the unpolled cold tier.
- verdict: 

### No video has everything
- fact: Not one of 23 210 videos appears in all 15 per-video tables; 88 appear in 14 (all missing only `video_music`), with c't 3003's "RAM-Krise: Was übrig bleibt" (0A45pj7V7H0) the most polled of them; coverage is 57,4 % transcript, 21,9 % LLM analysis, 8,8 % heatmap, 6,9 % storyboard.
- de: Für kein einziges Video haben wir wirklich alles; am nächsten dran sind 88 Videos, denen nur die Musikliste fehlt.
- number: 0 with 15/15; 88 with 14/15; transcript 57,4 %, LLM 21,9 %, heatmap 8,8 %, storyboard 6,9 %, ad segments 4,0 %, music 1,2 % | n: 23 210 | window: snapshot
- source: videos plus 15 per-video tables | sql: sql/11_coverage.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 1 = 7
- caveat: `video_music` only exists for videos that credit songs, so "everything" is a slightly unfair bar; long-form coverage is higher (transcript 59,0 %, LLM 33,5 %).
- verdict: 

### Smartzeug uploaded "Podcast Folge 21" twice, and both disappeared overnight
- fact: 18 of 8 269 hot and warm videos stopped answering the collector before the last 24 h; among them Smartzeug's "Podcast Folge 21", uploaded twice ten minutes apart (_Qh0rw4C0Nk, wt7e0ZS3-H4) and gone the next morning after 139 and 134 polls, and a T-Flow Smart Home video polled once, five minutes after publishing.
- de: Smartzeug hat die Podcast-Folge 21 zweimal hochgeladen, und am nächsten Morgen waren beide wieder verschwunden.
- number: 18 silent hot/warm videos; double upload 2026-06-12 18:03 and 18:13 UTC, last polls 2026-06-13 08:20 and 07:45 | n: 8 269 hot/warm videos | window: 2026-06-12 to 2026-10-18
- source: videos, video_stats, video_titles, channels | sql: sql/10_vanished_videos.sql | figure: none
- score: surprise 2 concreteness 2 robustness 0 tellability 2 visual 0 = 6
- caveat: "Stopped answering" is inferred from `last_polled_at`; deleted, private and unlisted look the same to us, and a collector bug could look like it too. Not checked against YouTube.
- verdict: 

### Seven descriptions hit YouTube's 5 000-character wall, five from WeLoveTech
- fact: The longest description in the corpus is exactly 5 000 characters, YouTube's limit, and seven videos hit it; five of them are WeLoveTech's; the median description has 1 102 characters.
- de: Sieben Videobeschreibungen sind genau 5.000 Zeichen lang, so viel wie YouTube überhaupt erlaubt, und fünf davon kommen von WeLoveTech.
- number: 7 at 5 000 chars (WeLoveTech 5, Smartzeug 1, SmartHütte 1); median 1 102 | n: 22 056 description versions | window: all
- source: video_descriptions, videos, channels | sql: sql/14_description_cap.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The 5 000 limit is from YouTube's documentation, not from our data; that all maxima are exactly 5 000 supports it.
- verdict: 

### We have practically every video these channels ever published
- fact: YouTube lists 23 177 videos for the 47 channels and we hold 23 210; for 45 channels we have as many or more (28 exactly), only T-Flow Smart Home (−6) and appgefahren (−3) are short.
- de: Von den 47 Kanälen haben wir praktisch jedes Video, das sie je veröffentlicht haben, bei 28 Kanälen stimmt die Zahl auf das Video genau.
- number: 23 210 held vs 23 177 listed; 45 of 47 complete or more, 28 exact | n: 47 channels | window: latest channel_stats
- source: videos, channel_stats, channels | sql: sql/09_completeness.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: The extras are probably deleted, private or scheduled videos, so "complete" means count-complete, not checked id by id.
- verdict: 

### The subtitles hold 22,8 million words, 63 days of reading
- fact: The 13 321 usable transcripts contain 22 779 510 words; read at 250 words a minute without a break that is 63,3 days.
- de: In den Untertiteln stecken fast 23 Mio. Wörter, wer das ohne Pause lesen wollte, wäre gut zwei Monate beschäftigt.
- number: 22 779 510 words; 63,3 days at 250 wpm; 3 691 576 caption segments | n: 13 321 transcripts | window: all
- source: analysis_video, transcript_segments | sql: sql/13_transcript_words.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: 12 711 of 13 321 transcripts are auto captions, so word counts inherit ASR errors; 250 wpm is an assumed reading speed.
- verdict: 

### 793 456 comments collected, none of them published
- fact: The collector has fetched 793 456 comments on 17 083 videos; the open data has only aggregates of them.
- de: Wir haben fast 800.000 Kommentare eingesammelt, veröffentlicht werden davon aber nur Statistiken, kein einziger Kommentar selbst.
- number: 793 456 comments, 17 083 videos | n: 23 210 | window: fetches to 2026-10-18
- source: comment_counts | sql: sql/15_comments_collected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: This is our fetch coverage, sprint-like and uneven (trap 12), not YouTube's comment counter.
- verdict: 

## Superlatives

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

## Notes

- Observation start is taken from `channel_stats` (20:06:11), which is 3,5 minutes before the first `video_stats` row. Both give 146,08 days.
- `EXPORT.txt` row counts are Postgres estimates (channels "~445", video_descriptions "~676834"). Use the DuckDB counts.
- `duckdb_tables().estimated_size` matched `count(*)` for every table I checked (video_stats, transcripts, video_descriptions, videos, channel_stats).
- The SQL files contain several statements; my runner strips `--` comment lines before splitting on `;`. Run them with `-X utf8`, some titles have emoji.
- The pre-publish candidate (sql/02) and the "1 400 polls in the first 24 h" artefact are the same thing: any first-day polling count must use `observed_at >= published_at`, which sql/06 does.
- The polling-rate candidate (sql/05) overlaps audit finding 6 (warm tier); I mark it as refreshed. The jump in polls per video around 2026-06-21 to 06-23 in the figure coincides with the cold tier going silent (last cold poll 2026-06-30, median 06-21).
- The SmartHütte title in the superlatives table is the creator's own title; maybe leave it off the kiosk.
