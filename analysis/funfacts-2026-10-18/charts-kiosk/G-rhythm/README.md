# G-rhythm, kiosk edition

Charts without the eight kiosk-hidden channels. Scripts in `scripts/`, run from the repo root with `.venv-analysis/Scripts/python.exe -X utf8 <script>`. Hour, weekday and date facts use Berlin time (`timezone('Europe/Berlin', published_at::TIMESTAMPTZ)` after `SET TimeZone='UTC'`).

| fact id | chart (path or "none") | holds without hidden channels? | number (all 47) | number (kiosk 39) | de (kiosk edition) | note |
|---|---|---|---|---|---|---|
| G013 | mit-hinweisen/montag-ist-tot.png | yes | Mo 7,9 %, Fr 21,9 %, So 21,7 % (channel mean); 32 of 38 channels below 1/7 on Monday | Mo 7,1 %, Fr 21,8 %, So 22,5 %; 26 of 30 channels below 1/7 | Am Montag erscheinen die wenigsten langen Videos: im Schnitt nur 7 % pro Kanal, am Freitag 22 % und am Sonntag sogar 23 %. | channels with ≥ 50 long videos, zero-filled weekday grid |
| G014 | mit-hinweisen/shorts-statt-lange-videos.png | yes, but much smaller | 1.1.–18.10.: 3.549 → 5.772 uploads (+63 %), long 1.901 → 1.991 (+5 %) | 2.388 → 2.822 (+18 %), long 1.403 → 1.366 (−3 %), Shorts 985 → 1.456 (+48 %) | Die Kanäle laden dieses Jahr 18 % mehr hoch als im Vorjahr, bei den langen Videos sind es sogar 3 % weniger, das ganze Plus kommt von den Shorts. | Shorts first above half in Sep. 2025 (54 %), 72 % in Sep. 2026; the Sep. 2026 spike is the IFA (G091) |
| G015 | mit-hinweisen/volle-stunde.png | yes, start year moves | 1,6 % (2011) → 46,6 % (2024) | 9,9 % (2015) → 47,4 % (2024); 38,9 % in 2026 | 2015 ging nur jedes zehnte lange Video zur vollen Stunde online, 2024 fast jedes zweite. | visible channels have only 4 long videos in 2011; chart shows years with ≥ 100 long videos; channel mean 2024: 50,7 % (24 channels) |
| G039 | mit-hinweisen/zehn-kanaele-eine-minute.png | yes | 10 channels in 44 s (11 channels in the minute) | 10 channels in 44 s (10 in the minute) | Am 9. September 2024 um Punkt 17 Uhr sind zehn Kanäle innerhalb von 44 Sekunden mit ihrem Beitrag zum selben Gemeinschaftsprojekt online gegangen. | the 11th channel in that minute was a hidden channel's unrelated Short; 2023 edition not drawn |
| G040 | mit-hinweisen/ctech-sonntag-zehn-uhr.png | yes (channel visible) | 255 of 528 at 16:30 (2013–2023); 35 of 41 at 10:00, 40 of 41 on Sunday (2026) | same | CTech&Media hat von 2013 bis 2023 fast jedes zweite Video um Punkt halb fünf veröffentlicht und kommt heute fast nur noch sonntags um Punkt zehn. | verifier: "on Wednesdays" dropped |
| G088 | mit-hinweisen/sonntagskanaele.png | yes, other channel at the low end | Steuer dein Leben 43,3 % vs lowest 1,8 % (9 of 487), 37 channels | Steuer dein Leben 43,3 % (264 of 610) vs Stecker Checker 2,1 % (4 of 189), 30 channels | Bei Steuer dein Leben erscheint fast jedes zweite Video an einem Sonntag, bei Stecker Checker dagegen nur 4 von 189. | channels with ≥ 100 videos |
| G089 | mit-hinweisen/powerhausai-14-tage.png | yes (channel visible) | 27 of 28 on Sunday, 24 of 27 gaps = 14 days | same | PowerHausAI hat 27 von 28 Videos an einem Sonntag veröffentlicht, und meistens liegen genau 14 Tage dazwischen. | |
| G090 | mit-hinweisen/wochen-am-stueck.png | yes | 196 weeks alive (SmarthomeAssistent); 215 ended (Steuer dein Leben) | same | SmarthomeAssistent hat seit Januar 2023 keine einzige Woche ohne neues Video gehabt, das sind 196 Wochen am Stück. | chart: the ten longest streaks still running on 18.10.2026 |
| G091 | mit-hinweisen/ifa-63-shorts.png | yes | 63 Shorts; busiest day of the corpus 98 uploads | 63 Shorts; busiest day 83 uploads | Jan Pörtner hat am 7. September 2026 von der IFA aus 63 Shorts an einem einzigen Tag hochgeladen. | chart: each channel's best day, top ten |
| G092 | none | no, only hidden | 364 Shorts at 07:22 | – | – | not chartable, see below |
| G093 | none | no, only hidden | 48 of 61 uploads at 3 am | – | – | not chartable, see below |
| G094 | mit-hinweisen/heiligabend.png | yes | SmartHome yourself 6 years; next 5 years; 57 Christmas Eve uploads | SmartHome yourself 6 years (2017–2021, 2025); Steuer dein Leben 5; 37 Christmas Eve uploads | SmartHome yourself hat in sechs verschiedenen Jahren an Heiligabend ein Video veröffentlicht, so oft wie kein anderer Kanal. | "meistens zur Mittagszeit" left out, not rechecked |
| G147 | mit-hinweisen/dreizehn-jahre-pause.png | yes | 4.698 days (Tristans Smartes Heim) | same; runners-up Richard Polzer 1.617, achNina 1.475 days | Bei Tristans Smartes Heim liegen fast dreizehn Jahre zwischen dem ersten und dem zweiten Video. | achNina is 1.475 by UTC date difference (1.476 in the verifier note) |

## Not chartable for the kiosk

- G092: only about a hidden channel (its 07:22 schedule).
- G093: only about a hidden channel (its 3 am uploads).
