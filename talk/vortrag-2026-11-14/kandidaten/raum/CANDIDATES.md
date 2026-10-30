# Kandidaten: die Leute im Raum

Snapshot `data/csv-2026-10-30/datenkrake.duckdb`, export 2026-10-30 03:09:50 UTC. Only the
39 visible kiosk channels; the eight hidden ones are excluded from every count and total.
"Im Raum" = the 15 creators from the brief (Spiel und Zeug, simon42, haus:automation,
verdrahtet, Smartzeug, smart home & more, SmartHome yourself, Alex Kly, Jan Pörtner,
smarterkram, smartrev, Tristans Smartes Heim, T-Flow Smart Home, Flotomation, Richard Polzer),
defined once in `sql/00_room.sql`.

Run any query from the repo root:

```sh
.venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/kandidaten/raum/run.py talk/vortrag-2026-11-14/kandidaten/raum/sql/01_ha_release_race.sql
```

`run.py` opens the snapshot read-only, sets `TimeZone='UTC'` and loads `00_room.sql` (temp
tables `room` and `vis`) before the file. Every top candidate has a second, independently
written query (`*b_*_check.sql` or a check block inside the file); the verdict line says what
it showed. None of these candidates uses the LLM analyses or A/B data.

Ranked by score. IDs match the SQL file numbers.

---

### R01 The Home Assistant release race
- fact: In 50 monthly Home Assistant releases (2022.9 to 2026.11) where at least two creators in the room put the version number in a title, Smartzeug was online first 36 times, smartrev 13 times and simon42 once; since 2024 Smartzeug won 30 of 34.
- de: Wenn ein neues Home-Assistant-Update kommt, ist Ugur fast immer der Erste: In 36 von 50 Monaten war das Video von Smartzeug vor allen anderen hier im Raum online, meistens schon am Donnerstag, bevor das Update offiziell draußen ist.
- quiz: Wer von euch hat sein Video zum monatlichen Home-Assistant-Update meistens als Erster draußen? | Antwort: Smartzeug, 36 von 50 | Distraktoren: smartrev 13, simon42 1, T-Flow Smart Home 0. Nachschlag: Die letzten zwei Rennen gingen um Minuten, im Oktober lag smartrev siebeneinhalb Minuten vorn, im November Smartzeug 31 Minuten.
- raum: Ugur (Smartzeug), Jörg (smartrev), Simon (simon42). Ohne Ugur: Folie nur mit smartrev als Rekordhalter der knappen Rennen („13-mal Erster, im Oktober mit siebeneinhalb Minuten Vorsprung“) oder weglassen. Ohne Jörg: den Satz zu den letzten zwei Rennen streichen. Simon nur nett erwähnen: Er veröffentlicht fast immer am Sonntag nach dem Release, rund zehn Tage nach dem Sieger.
- number: 36 of 50 (smartrev 13, simon42 1); since 2024: 30 of 34; 2026.10: smartrev 12:01:44, Smartzeug 12:09:15 (Berlin, 1 Oct); 2026.11: Smartzeug 11:28:53, smartrev 12:00:09 (29 Oct); Smartzeug's release videos fall on a Thursday 43 of 52 times, simon42's on a Sunday 30 of 45 times; over all 39 channels Smartzeug still wins 30 | n: 50 releases, 15 channels | window: Sep 2022 to 2026-10-29
- source: videos (title, published_at) | sql: sql/01_ha_release_race.sql, check sql/01b_ha_release_race_check.sql | figure: none (a dot strip, one row per month, would land it)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Only videos with the version number in the title count; a release video titled without it is invisible. "Before the official release" relies on Home Assistant's public schedule (beta on the last Wednesday of the month, release on the first Wednesday), not on our data.
- verdict: SURVIVES. The check builds the version list with `range()`, matches with LIKE and a digit guard, long-form only, winner by QUALIFY: same 36 / 13 / 1.

### R02 Two words with one owner: "offenbar" and "Däumchen"
- fact: Of 530 "offenbar" in 17.2 million transcript words of the 39 channels, 508 (96 %) are Spiel und Zeug's, spread over 180 of its 289 transcribed videos, although the channel contributes 6 % of all words; of 293 "Däumchen", 287 (98 %) are smartrev's, in 162 of 322 videos, while everyone else says "Daumen" (in 2,332 caption segments).
- de: Von 530 „offenbar“ in 17 Millionen gesprochenen Wörtern sagt Andreas 508, und von 293 „Däumchen“ sagt Jörg 287, alle anderen sagen einfach Daumen.
- quiz: Wem gehört das Wort „offenbar“? | Antwort: Spiel und Zeug, 508 von 530 | Distraktoren: Techpool 6, smartrev 3, SmarthomeAssistent 3, simon42 1. Zweite Runde: Wer sagt „Däumchen“? | Antwort: smartrev, 287 von 293 | Distraktoren: Tristans Smartes Heim 3, Jan Pörtner 1, Flotomation 1.
- raum: Andreas, Jörg. Jede Hälfte funktioniert allein. Für die Notizen, schwächere Besitzer im Raum: „was … betrifft“ smartrev 61 %, „im Wesentlichen“ simon42 54 %, „schlussendlich“ Tristan 53 %, „im Zweifelsfall“ Spiel und Zeug 50 %. („letztendlich“ Jan Pörtner und „letztlich“ smarterkram sind schon Kiosk-Fakt D009.)
- number: 508 / 530 (95,8 %), 287 / 293 (98,0 %); Spiel und Zeug says "offenbar" every year since 2020 (40 to 95 per year), smartrev "Däumchen" since 2020 (50 to 70 per year since 2023) | n: 8,097 transcribed videos, 17,182,544 tokens | window: all transcripts
- source: transcript_segments, videos | sql: sql/02_word_owners.sql, check sql/02b_word_owners_check.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Auto captions. A spelling the ASR uses only for other speakers would hide their uses; "daeumchen", "deumchen" and the base form "Daumen" were checked.
- verdict: SURVIVES. The check counts caption segments straight from transcript_segments with a regex (no tokenizer, no concatenation): 507 and 286 segments, same owners, no other channel above 6.

### R12 Who says "YAML" (and who never does)
- fact: Per word spoken, smarterkram says YAML most often in the room (29.6 per 100,000 words, 106 times in 27 of 115 videos), ahead of smart home & more (17.6) and simon42 (17.2, the most in absolute terms with 128); Spiel und Zeug never says it in 1.03 million words, and YouTube's captions spell it "Jammel" 807 of 1,246 times.
- de: Am häufigsten sagt hier im Raum Olli „YAML“, ungefähr alle 3.400 Wörter, und Andreas hat es in über einer Million Wörtern kein einziges Mal gesagt.
- quiz: Wer von euch sagt am häufigsten „YAML“? | Antwort: smarterkram, 29,6 pro 100.000 Wörter | Distraktoren: smart home & more 17,6, simon42 17,2 (absolut die meisten: 128), T-Flow Smart Home 14,5, haus:automation 2,6. Pointe: Spiel und Zeug 0.
- raum: Olli (smarterkram), Andreas (Spiel und Zeug), Simon. Ohne Olli: Frage umdrehen: „Wer sagt nie YAML?“ Ohne Andreas: die Pointe ist weg, dann Jan Pörtner (1-mal in 510.000 Wörtern).
- number: 29.6 / 17.6 / 17.2 per 100k; 0 in 1,033,044 words for Spiel und Zeug | n: 15 channels, 9.02 million words | window: all transcripts
- source: transcript_segments | sql: sql/12_yaml.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: Depends on the spelling list (yaml, yml, jammel, yammel, jamel, yamel, yumel, yummel, yamle, jaml), which came from scanning every token shaped like "y?ml / jam(m)el"; Spiel und Zeug's only near-hits are two English "yell".
- verdict: SURVIVES (variant scan over all tokens, sql/12 query 1; an earlier pass in Python with a shorter variant list, yaml/yml/jaml/jammel/yammel, had the same order at the top and the same 0 for Spiel und Zeug).

### R03 The first Shelly title
- fact: The first title with "Shelly" among the 39 channels is smartrev's (2 Sep 2018, 19:12 Berlin); haus:automation followed 22 hours later. smartrev now has 262 Shelly titles, 36 % of its 737 videos and 44 % of all 591 Shelly titles; in speech Smartzeug says Shelly most often in the room (163 per 100,000 words, more than twice smartrev's 73).
- de: Den allerersten Shelly-Titel der Szene hatte Jörg am 2. September 2018, Matthias kam 22 Stunden später, und heute steht Shelly in mehr als jedem dritten smartrev-Titel.
- quiz: Wer hatte als Erster „Shelly“ im Videotitel? | Antwort: smartrev, 2.9.2018 | Distraktoren: haus:automation (3.9.2018, 22 Stunden später), Smartzeug (erster Shelly-Titel 2022, sagt Shelly heute aber am häufigsten), Spiel und Zeug.
- raum: Jörg, Matthias, Ugur. Ohne Jörg: weglassen. Ohne Matthias: „22 Stunden später“ streichen.
- number: 22.1 h; 262 of 737 (35.5 %); 262 of 591 (44.3 %); 163 vs 73 per 100k | n: 591 Shelly titles, 39 channels | window: all titles
- source: videos, video_titles, video_descriptions, transcript_segments | sql: sql/03_shelly_first.sql, check sql/03b_shelly_first_check.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only videos that are public today; a deleted or privately set earlier Shelly video is invisible.
- verdict: SURVIVES. The check scans every title version we ever saw (video_titles) and every description: nothing with "Shelly" before smartrev's video.

### R04 Most videos in the room: smartrev
- fact: smartrev has 737 public videos (YouTube's own counter says 736), more than Spiel und Zeug (705) and verdrahtet (702); simon42 has 405. Spiel und Zeug has the most hours of long-form video (247 h).
- de: Die meisten Videos hier im Raum hat nicht Spiel und Zeug und auch nicht simon42, sondern Jörg: 737 Stück, Simon kommt auf 405.
- quiz: Wer von euch hat die meisten Videos hochgeladen? | Antwort: smartrev, 737 | Distraktoren: Spiel und Zeug 705, verdrahtet 702, haus:automation 620, simon42 405.
- raum: Jörg, Andreas, Stefan, Matthias, Simon. Ohne Jörg: „Andreas mit 705, drei Videos vor Stefan“.
- number: 737 / 705 / 702 / 620 / 405 | n: 6,085 videos of 15 channels | window: all public videos, as of 2026-10-30
- source: videos, channel_stats.video_count | sql: sql/04_most_videos.sql | figure: none (sorted bars if needed)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Shorts included. Long-form only the order is smartrev 666, verdrahtet 642, Spiel und Zeug 634, so the winner stays. Andreas is 32 videos behind and both upload weekly, so it will not flip by 14 November.
- verdict: SURVIVES. Second source in the same file: YouTube's video_count gives 736 / 705 / 701, same order.

### R05 Audience twins: haus:automation and verdrahtet
- fact: haus:automation and verdrahtet are each other's closest audience among all 38 other visible channels (2,091 people commented on both, a quarter of verdrahtet's commenters), and on 5 January 2018 they launched a joint "Smart Home Podcast" whose episodes 1 and 2 went online on both channels in the same second.
- de: Matthias und Stefan haben 2018 einen gemeinsamen Podcast in derselben Sekunde gestartet, und ihr Publikum ist bis heute das ähnlichste im Raum: 2.091 Leute kommentieren bei beiden.
- quiz: Welcher Kanal hat das Publikum, das dem von haus:automation am ähnlichsten ist? | Antwort: verdrahtet, Jaccard 0,107 | Distraktoren: simon42 0,081, smartrev 0,068, Steuer dein Leben 0,053.
- raum: Matthias, Stefan. Zweites Zwillingspaar für die Notizen: smarterkram und T-Flow Smart Home (Jaccard 0,117, ebenfalls gegenseitig); v2 hat die beiden schon als engstes Creator-Duo bei den eigenen Kommentaren. Fehlt Matthias oder Stefan: smarterkram und T-Flow als Zwillinge zeigen.
- number: Jaccard 0.1067, cosine 0.1973, 2,091 shared commenters (24.5 % of verdrahtet's 8,541, 15.9 % of haus:automation's 13,146); podcast #1 to #10 alternated weekly, 5 Jan to 2 Mar 2018; #1 and #2 published 2018-01-05 15:30:00 Berlin, 0 s apart | n: 39 channels, 1,020 edges | window: comments collected up to 2026-10-30
- source: analysis_network scope channels, videos | sql: sql/05_audience_twins.sql, check sql/05b_audience_twins_check.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The overlap counts commenters only, not viewers, and comment coverage differs by channel.
- verdict: SURVIVES. The check recomputes the overlap as cosine from edge weight and node sizes: haus:automation and verdrahtet are still mutual nearest neighbours (so are smarterkram and T-Flow); the Steuer dein Leben pairs change with the measure, so they are not used.

### R06 Three years without a week off
- fact: simon42 has uploaded something every single week since the week of 23 October 2023, 158 weeks in a row as of 30 October 2026; the room record is Spiel und Zeug's 164 weeks (November 2019 to December 2022), which simon42 would pass in the week of 14 December 2026.
- de: Simon hat seit genau drei Jahren keine einzige Woche ohne Video gehabt, 158 Wochen am Stück, und den Rekord im Raum hält trotzdem Andreas mit 164 Wochen, aber wenn Simon so weitermacht, ist der Mitte Dezember fällig.
- quiz: Wer von euch hat am längsten jede Woche etwas hochgeladen? | Antwort: Spiel und Zeug, 164 Wochen (2019 bis 2022) | Distraktoren: simon42 158 (läuft noch), T-Flow Smart Home 89 (läuft noch, seit Februar 2025), Smartzeug 80, smarterkram 60.
- raum: Simon, Andreas, T-Flow Smart Home. Ohne Simon: Andreas' Rekord und seine laufende Serie (95 Wochen) erzählen. Ohne Andreas: „Simon hat die längste laufende Serie im Raum“.
- number: 158 weeks running (one week was kept alive by a Short alone); 164 weeks record; Spiel und Zeug currently 95 weeks of long videos through the week of 19 October; T-Flow 89 | n: 15 channels | window: all uploads to 2026-10-30
- source: videos (published_at) | sql: sql/06_weekly_streak.sql, check sql/06b_weekly_streak_check.sql | figure: none (a calendar strip per creator would work)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Shorts count as uploads; only videos that are public today. Long-form only: Spiel und Zeug 164, simon42 157.
- verdict: SURVIVES. The check lists every UTC calendar week in both spans with generate_series and anti-joins the uploads: 0 empty weeks in either, and the weeks just outside both streaks are empty.

### R07 smarterkram grows as fast as simon42
- fact: From 20 June to 29 October 2026 smarterkram went from 21,400 to 28,400 subscribers (+32.7 %) and simon42 from 208,000 to 274,000 (+31.7 %); nobody else in the room reached +20 %.
- de: Seit Juni ist simon42 um ein Drittel gewachsen, und genauso schnell, sogar einen Hauch schneller, ist hier im Raum nur einer gewachsen: Olli mit smarterkram.
- quiz: Wer von euch ist seit Juni prozentual am stärksten gewachsen? | Antwort: smarterkram, +32,7 % | Distraktoren: simon42 +31,7 %, Richard Polzer +19,0 %, Alex Kly +18,9 %, Smartzeug +17,3 %, Spiel und Zeug +3,2 %.
- raum: Olli, Simon. Ohne Olli: „simon42 ist mit einem Drittel Plus der am schnellsten wachsende Kanal im Raum“ (das ist dann nichts Neues, Kiosk A002/A066 haben Simon schon). Ohne Simon: Olli allein vorn.
- number: +32.7 % vs +31.7 %; month by month both grow steadily (smarterkram 21,400 / 23,000 / 24,900 / 26,600 / 28,000 / 28,400 on 20 Jun, Jul, Aug, Sep, Oct and 29 Oct) | n: 15 channels | window: 2026-06-20 to 2026-10-29
- source: channel_stats | sql: sql/07_growth_since_june.sql, check sql/07b_growth_check.sql | figure: none (two lines indexed to 100 would show it)
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: YouTube rounds both counts to three digits: smarterkram's range is +32.2 to +33.3 %, simon42's +31.2 to +32.3 %, so "gleich schnell, Olli knapp vorn" is the honest wording. Four channels outside the room grew faster (Carsten's world, SmartHomeFox, smattex, Smart Home Nerd).
- verdict: SURVIVES (weakened to "gleichauf"). The check uses weekly medians and other start weeks: from 15 June 33.6 vs 31.9 %, from 6 July 27.4 vs 25.8 %; smarterkram stays ahead every time.

### R10 Richard Polzer's server rack
- fact: Richard Polzer gained 7 subscribers from 4 June to 17 October 2026 (575 to 582); after his video "Endlich Ordnung im Serverschrank" went online on 18 October he gained 102 in eleven days (684 on 29 October), and the video reached 32,075 views.
- de: Richard hat von Juni bis Mitte Oktober sieben Abonnenten dazugewonnen, dann kam das Video über seinen Serverschrank, und elf Tage später waren es 102 mehr.
- quiz: Wie viele neue Abos hat Richard in den elf Tagen nach dem Serverschrank-Video bekommen? | Antwort: 102 | Vergleich: 7 in den viereinhalb Monaten davor.
- raum: Richard. Ohne Richard: weglassen.
- number: +7 (4 Jun to 17 Oct), +102 (17 to 29 Oct); 32,075 views in 11 days | n: 1 channel, daily subscriber maxima | window: 2026-06-04 to 2026-10-29
- source: channel_stats, video_stats | sql: sql/10_richard_serverschrank.sql | figure: none (one step line says it all)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Use the subscribers, not the views: the video was published after the 24 August counting change, so its 32,075 views are not comparable with his older best (19,343, counted before August and last polled in June). Below 1,000 subscribers YouTube shows the exact count, so the +102 are not a rounding step.
- verdict: SURVIVES (daily series in the file shows the step starting the day after the upload: 585, 607, 636, 660, 672, 684).

### R09 haus:automation's most-viewed video is a window robot
- fact: haus:automation's most-viewed video is not one of its tutorials but a Short from March 2026, "WINBOT – Fensterreinigung leicht gemacht", with 703,748 views; its best long video, "Raspberry Pi 4 – Ersteinrichtung für Einsteiger" (2019), had 592,128 in June and gains about 13 a day.
- de: Das meistgesehene Video von haus:automation ist kein FHEM-Tutorial, sondern ein Short über einen Fensterputzroboter aus diesem März, mit gut 700.000 Aufrufen.
- quiz: Welches Video von haus:automation hat die meisten Aufrufe? | Antwort: der WINBOT-Short, 703.748 | Distraktoren: Raspberry Pi 4 Ersteinrichtung (ca. 594.000), KNX-Grundlagen (ca. 368.000), Smarte Rollläden mit dem Shelly 2.5 (ca. 361.000).
- raum: Matthias. Ohne Matthias: weglassen (bei Spiel und Zeug ist das Waschbecken-Short als Spitzenreiter schon bekannt, bei Flotomation ist ein Short als Spitzenreiter keine Überraschung).
- number: 703,748 (polled 2026-10-29) vs 592,128 (polled 2026-06-20, projected 593,827 on 2026-10-30) | n: 620 videos of the channel | window: last poll per video
- source: video_stats_latest, video_stats, videos | sql: sql/09_top_video_short.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: The long videos sit in the cold tier (last polled 20 June), so the check projects them with their June rate; they would need well over 800 views a day since June to catch up, they get 13. A Short's view also counts differently from a long video's (every loop start), so this is "most views", not "most watched time".
- verdict: SURVIVES (projection query in the same file).

### R11 "Datenkrake" in 17 million words
- fact: The word "Datenkrake" occurs in 6 of 8,097 transcribed videos, always about Google, Amazon or the cloud; one of them is Spiel und Zeug's "400.000 Fragen?" (31 May 2026), six days after our collector's first data row, where a viewer asked whether Andreas knows voice assistants that are "keine Datenkraken".
- de: In 17 Millionen gesprochenen Wörtern fällt „Datenkrake“ genau sechsmal, immer über Google oder Amazon, und einmal bei Andreas, sechs Tage nachdem unsere Datenkrake angefangen hat zu zählen.
- quiz: no (works as an easter egg or an opening line)
- raum: Andreas. Ohne Andreas: „sechsmal, immer über Google oder Amazon, zweimal davon bei smartrev“. Nebenbei: Alex Kly hat 2023 gefragt „Balkonkraftwerk ist eine Datenkrake?!“ (Titel).
- number: 6 videos (SmartHome yourself 2020, smartrev 2022 twice, Spiel und Zeug 2026-05-31, Stecker Checker 2026-06-02, Meine smarte Welt 2026-06-07); first video_stats row 2026-05-25 20:09 UTC | n: 8,097 transcripts | window: all transcripts
- source: transcript_segments, transcripts, video_stats, videos | sql: sql/11_datenkrake_word.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 1 visual 0 = 7
- caveat: The words are the viewer's question read out by Andreas, not his own opinion; say "wurde Andreas gefragt". Nothing suggests anyone meant us.
- verdict: SURVIVES (check in the same file against the raw transcripts JSON: the same 6 videos).

### R08 Who had it in a title first
- fact: Of 36 smart-home topics, haus:automation was the first creator in the room to put 13 in a title (FHEM, Raspberry Pi, Alexa, Docker, MQTT, Sonoff, Tasmota, Node-RED, Saugroboter, Loxone, KNX, Wallbox, Photovoltaik), Spiel und Zeug 8 (HomeKit, Philips Hue, IKEA, Google Home, Mähroboter, Aqara, Thread, Matter), smartrev 5 (Zigbee, Z-Wave, Shelly, Proxmox, KI), verdrahtet 4 (Homematic, ioBroker, UniFi, Home Assistant), simon42 3 (openHAB, ChatGPT, Claude), and SmartHome yourself, Smartzeug and Alex Kly one each (ESPHome, Wärmepumpe, Balkonkraftwerk).
- de: Bei 13 von 36 Smart-Home-Themen hatte Matthias als Erster hier im Raum einen Titel, von FHEM über Node-RED bis zur Wallbox, und Tristan, der heute 89 Node-RED-Titel hat, kam erst gut drei Jahre nach ihm dazu.
- quiz: Wer hatte als Erster „Node-RED“ im Titel? | Antwort: haus:automation, November 2017 | Distraktoren: Tristans Smartes Heim (die meisten Node-RED-Titel, 89, aber erst ab Januar 2021), verdrahtet (Januar 2019), SmartHome yourself (Oktober 2020).
- raum: acht Creator mit mindestens einem „Erster“. Als Schaufenster-Folie: je Person ein Kärtchen mit ihrem Thema. Ohne Matthias: Andreas mit Matter und Thread als Aufhänger. Ohne Tristan: Node-RED-Pointe streichen.
- number: 13 / 8 / 5 / 4 / 3 / 1 / 1 / 1 of 36; closest races: Shelly 22 h (R03), Matter 4.3 days (Spiel und Zeug before smartrev), Alexa 5.5 days (haus:automation before Spiel und Zeug) | n: 36 terms, 15 channels | window: all titles
- source: videos, video_titles | sql: sql/08_pioneers.sql, check sql/08b_pioneers_check.sql | figure: none
- score: surprise 1 concreteness 1 robustness 1 tellability 1 visual 2 = 6
- caveat: The tally depends on the term list, and older channels win early topics by age (Spiel und Zeug started 2014, verdrahtet 2015, haus:automation 2016). Matter (I152), Home Assistant (I106) and ChatGPT (I102) firsts are already known; the room view and the tally are new.
- verdict: SURVIVES for the winners. The check matches every title version in video_titles with plain ILIKE for 11 slide terms: same first creator every time.

---

## Notes for the curator

- The three 9-point candidates (R01, R02, R12) and the R03 Shelly race are all guess-first
  moments with a crisp answer and named people, and none of them overlaps v2, the B-Seite
  or the kiosk facts.
- R03 and R08 share the Shelly race; use it once.
- R05's second pair (smarterkram and T-Flow) is close to v2's "engstes Duo"; only the
  haus:automation and verdrahtet half is new.
- Things to keep off stage: smart home & more has not uploaded since 3 July 2026 (the
  channel shows up as 0 in every streak and 2026 count); Richard Polzer's nearest audience
  neighbour is our own FERNBEDIENT, but that is 3 shared commenters.
