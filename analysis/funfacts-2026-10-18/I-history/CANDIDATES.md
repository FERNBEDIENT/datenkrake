# Theme I, channel history: candidates

All paths relative to `analysis/funfacts-2026-10-18/I-history/`. Run `.sql` files with
`.venv-analysis/Scripts/python.exe sql/run_sql.py sql/<file>.sql` from the repo root (it splits on `;`,
opens the DuckDB read-only). `.py` files run directly from the repo root. `sql/brands.py` holds the
shared title regexes.

### "KI" went from rare to every 1,800 spoken words, in every channel
- fact: Spoken "KI" / "künstliche Intelligenz" rose from 8 per million transcript words in 2021 (once every 119,440 words) to 562 per million in 2026 (once every 1,778 words), and the rate went up from 2024 to 2026 in all 28 channels with at least 20,000 transcribed words in both years (median 49 → 433 per million).
- de: 2021 fiel in den Videos ungefähr alle 119.400 Wörter einmal das Wort KI, 2026 schon alle 1.800 Wörter, und zwar bei jedem einzelnen der 28 Kanäle, die wir vergleichen können, häufiger als 2024.
- number: 8 → 562 per million words; 28 of 28 channels up | n: 13 321 transcripts, 22,9 M words; 28 channels | window: 2018 to 2026-10-18
- source: transcript_segments, videos | sql: sql/02_ki_spoken_rise.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: auto captions; "ki" could rarely be ASR noise (two hits in haus:automation 2016/2017 are), but the 2026 count is 3 074 hits, so noise does not carry it.
- verdict: 

### The biggest channel spent 16 years on everything but smart home
- fact: Tipps, Tests & News (437,000 subscribers today, the largest in the corpus) uploaded 1,392 videos over 16.8 years, 247 of them Star Citizen gameplay (2018-12 to 2022-03), before its first smart-home title on 2024-10-09 (TStGaXJl7x0, a SwitchBot Lock Pro test); its oldest video is "PointUI Home 1.01b" from 2008-01-02 (gpm9kniUshI).
- de: Der größte Kanal im Datensatz, Tipps, Tests & News, hat 1.392 Videos hochgeladen, darunter 247 zu Star Citizen, bevor im Oktober 2024 zum ersten Mal Smart Home im Titel stand.
- number: 1 392 uploads before; 247 Star Citizen; 437 000 subscribers | n: 2 301 videos | window: 2008-01-02 to 2026-10-18
- source: videos, channel_stats | sql: sql/10_tipps_tests_history.sql, sql/08_found_topic.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "smart-home title" is a keyword regex (Smart Home, Home Assistant, Alexa, Hue, Zigbee, Shelly, ...); an earlier gadget test without those words would not count.
- verdict: 

### The first "KI" in the corpus was a computer opponent in an iPhone game
- fact: The first spoken "KI" in any transcript is appgefahren's review of the app "Scotland Yard" on 2012-05-19 (iul9yPn2Tq8, 95.8 s: "einmal ein KI Gegner auf schwierig"); the first title with "KI" came ten years later, c't 3003 on 2022-02-25 ("KI-Roboterhund im Test", J9CLtxbccr4).
- de: Das erste Mal, dass in unseren Transkripten jemand KI sagt, war 2012 bei appgefahren, und gemeint war der Computergegner in einem iPhone-Spiel.
- number: 2012-05-19 spoken; 2022-02-25 first title | n: 13 321 transcripts | window: all
- source: transcript_segments, videos | sql: sql/09_ki_first_spoken.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: about half of the 2 026 videos from before 2016 have a transcript; an earlier untranscribed mention is possible.
- verdict: 

### Home Assistant in titles peaked in 2024
- fact: The share of long-form titles naming Home Assistant rose to 26.1 % in 2024 and fell to 20.7 % in 2026; of the 14 channels that named it in at least 25 % of their 2024 long-form titles, 11 name it less often in 2026 (e.g. Alex Kly 68.8 % → 6.1 %), and in speech it fell from 1,098 to 822 mentions per million words.
- de: Home Assistant stand 2024 in mehr als jedem vierten Videotitel, seitdem geht es zurück, und 11 von 14 Kanälen, die stark darauf gesetzt haben, schreiben es 2026 seltener in den Titel.
- number: 26,1 % → 20,7 % long-form; 11 of 14; 1 098 → 822 per million words | n: 23 210 titles, 14 channels | window: 2019 to 2026-10-18 (2026 partial)
- source: videos, transcript_segments | sql: sql/03_home_assistant_title_retreat.py, sql/05_spoken_terms_by_year.sql | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 1 = 7
- caveat: may be title style (the topic is implied on a Home Assistant channel), not less Home Assistant content; including Shorts the pooled drop (27,1 % → 10,7 %) is mostly Shorts and should not be quoted. Refreshes audit finding 20 from the other side.
- verdict: 

### Rise and fall of smart-home brands in titles, 2015 to 2026
- fact: Averaged over channels, FHEM peaked in 2016 (14.3 % of titles) and has had no title since a smartrev news episode on 2023-02-15; Homematic fell from 17.6 % (2015) to 0.2 %, Alexa from 9.7 % (2017) to 0.3 %; Matter, Thread and KI all hit their highest share in 2026; KI grew fastest (1.0 % → 3.3 % of titles from 2024 to 2026, in 30 channels). The last openHAB title is CTech&Media's "openHAB nach über 2 Jahren - besser als Home Assistant?" (nFVQD3l18J4, 2023-09-04).
- de: FHEM stand 2016 in jedem siebten Titel, seit Februar 2023 in keinem mehr, und der letzte openHAB-Titel im ganzen Datensatz fragt, ob es besser als Home Assistant ist.
- number: FHEM 14,3 % → 0; Homematic 17,6 % → 0,2 %; Alexa 9,7 % → 0,3 %; KI 1,0 % → 3,3 % | n: 23 210 titles, 4 to 41 channels per year | window: 2015 to 2026-10-18
- source: videos, channels | sql: sql/01_brand_rise_and_fall.py, sql/04_brand_first_last.py | figure: figures/mit-hinweisen/brand_rise_and_fall.png, figures/ohne-hinweise/brand_rise_and_fall.png (data figures/brand_rise_and_fall.csv)
- score: surprise 1 concreteness 1 robustness 1 tellability 1 visual 2 = 6
- caveat: early years have 4 to 9 channels and single channels drive peaks (FHEM = haus:automation, Homematic = verdrahtet, Alexa 2017 = SmarthomeAssistent); hence the channel-balanced mean (channels with ≥ 10 uploads that year).
- verdict: 

Figure: Marken in Videotiteln, 2015 bis 2026. Anteil der Titel eines Kanals, die die Marke nennen, gemittelt über Kanäle mit mindestens 10 Uploads im Jahr; 2026 bis 18. Okt. Quelle: Datenkrake, Tabelle videos.

### Tristans Smartes Heim was silent for 12.9 years
- fact: Tristans Smartes Heim's first public video is "EEE Pc Touchscreen Kalibrierung & Tests" (vvME8t9jKos, 2008-02-21); the next one, a Home Assistant installation guide (fs_qyQEm5Xo), came on 2021-01-01, 4,698 days later, the longest gap between two uploads of any channel (next: Richard Polzer 1,617 days, achNina 1,475 days).
- de: Bei Tristans Smartes Heim liegen zwischen dem ersten und dem zweiten Video fast 13 Jahre, erst ein Eee PC aus 2008, dann Home Assistant.
- number: 4 698 days (12,9 years) | n: 47 channels | window: all
- source: videos | sql: sql/06_longest_silence.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: we only see public videos; deleted or private uploads in between would shorten the gap.
- verdict: 

### c't 3003 had ChatGPT in a title nine days after launch
- fact: The first title naming ChatGPT is c't 3003's "Warum ChatGPT die Welt verändern wird" (YkhdP9ZYi3s, 2022-12-09, nine days after the 2022-11-30 launch); the second is simon42 on 2022-12-26: "ChatGPT für Home Assistant nutzen - Ist mein Kanal bald überflüssig?" (LWVAiUGfeCs).
- de: Neun Tage nach dem Start von ChatGPT hatte c't 3003 das erste Video dazu, und zweieinhalb Wochen später fragte simon42, ob sein Kanal jetzt überflüssig wird.
- number: 9 days; 26 days | n: 61 ChatGPT titles | window: 2022-11-30 to 2026-10-18
- source: videos | sql: sql/13_chatgpt_first.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: launch date is external knowledge, not in the data.
- verdict: 

### Daniel Klozbücher's channel was "apfelcast" for 15 years
- fact: The channel now titled "Daniel Klozbücher / IT-ION GmbH" (handle it-ion) opened on 2010-06-01 with "Über Apfelcast..." (uGZgITd2RoI) and announced the change on 2025-06-22 with "Das Ende von apfelcast… der Beginn von etwas Neuem!" (cTvtF4Hc80A); in between it posted 75 videos in 2010 and none in 2017.
- de: Der Kanal von Daniel Klozbücher hieß fünfzehn Jahre lang apfelcast und war ein Mac-Kanal, bevor er sich im Juni 2025 neu benannt hat.
- number: 2010-06-01 to 2025-06-22 | n: 620 videos | window: all
- source: videos, channels | sql: sql/12_apfelcast_rename.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: the rename is read from video titles; `channels` keeps no name history, so the exact rename date on YouTube is not in the data.
- verdict: 

### SmartHütte has more videos than subscribers
- fact: SmartHütte has 38 videos and 18 subscribers, 0.5 subscribers per video, while its 38 videos add up to 91.4 hours; the other end is simon42 with 269,000 subscribers for 401 videos (671 per video).
- de: SmartHütte hat 38 Videos mit zusammen 91 Stunden Laufzeit, aber nur 18 Abonnenten, bei simon42 kommen auf jedes Video 671 Abonnenten.
- number: 18 subs / 38 videos / 91,4 h; simon42 670,8 per video | n: 47 channels | window: channel_stats latest row, 2026-10-18
- source: channel_stats, videos | sql: sql/11_subs_per_video.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: subscriber counts are display-rounded by YouTube; SmartHütte started in February 2026, so "per video" is unfair to young channels.
- verdict: 

### Half of all videos are younger than September 2024
- fact: The median publish date of all 23,210 videos is 2024-09-07; the 5,772 uploads from 2026 (to 18 October) outnumber all 5,187 uploads from 2008 to 2020 together, and 2026's 680 hours of known-duration video exceed 2008 to 2019 combined (597 hours).
- de: Die Hälfte aller Videos im Datensatz ist jünger als September 2024, und allein 2026 kamen mehr Uploads dazu als von 2008 bis 2020 zusammen.
- number: median 2024-09-07; 5 772 vs 5 187; 680 h vs 597 h | n: 23 210 | window: 2008-01-02 to 2026-10-18
- source: videos | sql: sql/15_corpus_is_young.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: 3 781 of the 2026 uploads are Shorts, channels were picked because they are active now, and deleted old videos are invisible (survivorship).
- verdict: 

### Home Assistant entered the titles as number four of four
- fact: The first title naming Home Assistant is verdrahtet's "ioBroker, FHEM, Homematic, Home Assistant - Kurzer Überblick der Systeme" (eE4psnUSQy4, 2019-12-16), last in a list of four; the first spoken mention is SmartHome yourself on 2020-08-31 (lorZ5mZzTCk), and three weeks later the same channel posted "Ich schaue mir das erste mal Home Assistant an".
- de: Home Assistant taucht im Dezember 2019 zum ersten Mal in einem Titel auf, bei verdrahtet, und zwar an letzter Stelle hinter ioBroker, FHEM und Homematic.
- number: 2019-12-16; 2020-08-31 | n: 3 279 HA titles | window: all
- source: videos, transcript_segments, transcripts | sql: sql/16_home_assistant_first.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: verdrahtet's video has no transcript, so it may have been said earlier in an untranscribed video.
- verdict: 

### Tipps, Tests & News went from 19 to 223 uploads a month
- fact: Tipps, Tests & News uploaded 19 videos in May 2026 and 223 in June 2026, 200 of them Shorts, and has stayed above 120 a month through September; it had uploaded in every one of the 19 years from 2008 to 2026, the only channel to do so.
- de: Tipps, Tests & News hat im Mai 2026 noch 19 Videos hochgeladen und im Juni 223, fast alles Shorts.
- number: 19 → 223 per month; 19 of 19 years | n: 2 301 videos | window: 2026-04 to 2026-10-18
- source: videos | sql: sql/10_tipps_tests_history.sql, sql/06_longest_silence.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: June 2026 is also when we onboarded the channel (Shorts first_seen 2026-06-19 to 06-22); other channels show no Shorts step that month, so it looks real, but it overlaps the upload-behaviour theme.
- verdict: 

### Matter was talked about 14 months before it had its name
- fact: smartrev mentioned the "Connected Home over IP" alliance on 2020-03-01 (Ulmb1pHWRm0, 187 s), and Spiel und Zeug talked about "Projekt CHIP" in 2020; the first title with the new name "Matter" is Spiel und Zeug's "Ist Matter das Ende von HomeKit, Alexa Smarthome und Google Home?" on 2021-05-15 (uJhkq9wUrkE), followed by smartrev four days later.
- de: Über Matter haben die Kanäle schon im März 2020 geredet, nur hieß es da noch Connected Home over IP, den ersten Titel mit Matter gab es im Mai 2021 bei Spiel und Zeug.
- number: 2020-03-01 vs 2021-05-15 (440 days) | n: 623 Matter titles | window: all
- source: transcript_segments, videos | sql: sql/07_matter_before_matter.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: the rename date (May 2021) is outside knowledge; transcripts cover under half of the 2020 videos (419 of 981).
- verdict: 

### 20 of 47 channels started with smart home, SmartHomeFox with vacuum cleaners
- fact: 20 of the 47 channels had a smart-home keyword in their very first title; the others had a past first: SmartHomeFox posted 178 videos (starting with a Vorwerk mite vacuum, rODkrUhI6nA) before its first smart-home keyword title on 2024-05-15, and 176 of its 965 titles are about vacuums; c't 3003 needed 204 videos until "Du WILLST Home Assistant (glaub mir)" (2024-10-09).
- de: Nur 20 von 47 Kanälen haben mit Smart Home angefangen, SmartHomeFox zum Beispiel hat zwei Jahre lang vor allem Staubsauger getestet.
- number: 20 of 47; 178 uploads; 176 vacuum titles | n: 47 channels | window: all
- source: videos, channels | sql: sql/08_found_topic.py | figure: none
- score: surprise 1 concreteness 1 robustness 1 tellability 2 visual 1 = 6
- caveat: keyword regex; a robot vacuum is arguably smart home, so "found its topic" depends on the word list.
- verdict: 

## Superlatives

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

## Notes

- Brand matching is regex on the current `videos.title` (sql/brands.py). "Hue" is `\bhue\b`, "Eve", "Echo", "Ring" and "KI" are case-sensitive, Nest needs a product name. Title A/B variants (`video_titles`) were not used; they would double-count.
- Brand-year shares in the chart are means over channels with at least 10 uploads that year, to stop one channel from carrying a year. 2026 runs to 2026-10-18.
- Spoken brand counts are mostly unusable because of ASR spelling (see dead_ends.md); only "KI" and "Home Assistant" are used.
- Total transcript words: 22,9 million over 13 321 videos (whitespace tokens of transcript_segments); per year and per channel in sql/05_spoken_terms_by_year.sql (column words) and sql/02 (temp table s). Theme D also counts words; mine are by publication year.
- vocabularyGrowth / recentVsOldNewTokens did not yield a stage fact; see dead_ends.md and sql/14_vocab_plateau.py.
- Outside my theme, seen in passing: channel_stats subscribers for simon42 range from 136 000 to 269 000, Tipps, Tests & News 294 000 to 437 000 and SmartHomeFox 85 600 to 139 000 within the collection window. Worth a check by whoever owns growth; could be real or a fetch artefact.
- FERNBEDIENT shows 9 videos in channel_stats.video_count but 12 rows in `videos` (probably removed or private since).
