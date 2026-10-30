# Wie gesagt: Kandidaten

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026 17:08 UTC), nur die 39 Kiosk-Kanäle. Grundlage
sind die Transkripte: 8.100 der 13.899 Videos haben eins (7.653 automatische Untertitel, davon 6
übersetzt, 447 von Hand), Uploads 2011 bis 30.10.2026, zusammen rund 1.727 Stunden. Gezählt wird auf dem
ganzen Text eines Videos (alle Untertitelzeilen hintereinander, klein geschrieben), damit Wendungen über
zwei Zeilen mitzählen. Kein Kandidat nutzt LLM-Daten.

Alle Abfragen laufen vom Repo-Wurzelverzeichnis mit dem Runner. Ich habe `-X utf8` ergänzt, weil der
Runner mit `-I` auf der Windows-Konsole in cp1252 schreibt und bei manchen Zeichen in Transkripten
(z. B. einem kombinierenden Umlaut-Punkt) abbricht; an den Zahlen ändert das nichts.

### sevDesk hat YouTube in sechs Jahren kein einziges Mal richtig geschrieben

- **Behauptung:** Spiel und Zeugs langjähriger Sponsor sevDesk steht in den automatischen Untertiteln in 28 verschiedenen Schreibweisen, von „Tesco seine Web“ über „das Heft ist“ und „SAP des“ bis „SFDesk“, aber nie richtig.
- **Zahlen:** 79 gesprochene Nennungen in 25 Videos, 18.01.2020 bis 13.10.2026, 28 Schreibweisen; „sevdesk“ richtig geschrieben: 0 Untertitelzeilen in allen Transkripten der 39 Kanäle. Häufigste: „das Heft ist“ 18-mal (9 Videos, 2021 bis 2022), „Safdesk“ 9, „SFDesk“ 9, „SFDK“ 6, „Säfte ist“ 5. Grundmenge: 290 Videos mit sevDesk in einer Beschreibungsfassung, alle Spiel und Zeug, 123 davon mit Transkript. Bis 2022 hört YouTube deutsche Wörter („Heft“, „Säfte“, „Tesco“, „Lanxess“, „sexy seine Web“), ab 2024 Buchstabensalat nahe am Namen („Sefdesk“, „Sfdisk“, „Seftdesk“).
- **SQL:** `sql/01_sevdesk.sql` (Zeilen `variants`, `right`, `by_year`; `check` zeigt jeden Treffer mit fünf Wörtern Umfeld, alle von mir gelesen)
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Jeder im Raum kennt das Problem, dass YouTube den eigenen Sponsor verhunzt, und Spiel und Zeug richtet das Gastspiel aus. Ein Werbepartner, der seit 2020 dabei ist und dessen Name trotzdem nie ankommt, ist eine nette Geschichte über Treue.
- **Folienidee:** Schaufenster mit Rate-Moment. Erst eine Wolke aus „Tesco seine Web“, „das Heft ist“, „Säfte ist“, „SAP des“, „Lanxess“, „Cefdex“, „Sfdisk“, Frage: „Welche Firma ist das?“ Klick: das sevDesk-Logo in Textform und „28 Schreibweisen, 0-mal richtig“.
- **Risiken:** Die Schreibweisen habe ich von Hand aus dem Umfeld von „Buchhaltung“, „Sponsor“, „Partner“ und „vielen Dank an“ gesammelt; es gibt sicher noch ein paar, die ich nicht gefunden habe, also ist „28“ eine Untergrenze und „79“ auch. „Säfte ist“ ist nur mit „ist“ dahinter gezählt, weil „Thermomix-Säfte“ in einem anderen Video nichts mit sevDesk zu tun hat. „sexy seine Web“ würde ich nur zeigen, wenn Andreas es lustig findet. Nur ein Kanal: Die Folie handelt von Spiel und Zeug, sie braucht ihn im Raum.

### Aqara heißt bei YouTube „Akara“, Dreame „Dreamy“

- **Behauptung:** Die Marken, über die die Szene am meisten redet, schreiben YouTubes automatische Untertitel fast nie richtig: Aqara wird zu 99 % „Akara“, Dreame zu „Dreamy“, Narwal zu „Naval“, SwitchBot oft zum „Switchboard“, und alte Roborock-Videos sprechen vom „Rohbock“ und „Robocup“.
- **Zahlen:** Nur automatische Untertitel (7.647 Videos). Aqara: 24 richtig, 2.205 falsch (98,9 %), davon „Akara“ 2.125-mal in 491 Videos auf 31 Kanälen; die 24 richtigen stehen alle in 4 Videos ab 2025. Dreame: 3 richtig, 2.127 falsch („Dreamy“ 2.077, 265 Videos, 20 Kanäle). Narwal: 1 richtig, „Naval“ 110. Ecovacs: 16 richtig, 368 falsch („Echowachs“ 124 nur bei einem Kanal, „Ecovax“ 113, „Ecowachs“ 93). SwitchBot: 1.014 richtig, 810 falsch („Switchboard“ 508 in 151 Videos auf 22 Kanälen, „Switchbard“ 152, „Switchpot“ 108). Roborock: 1.271 richtig, 1.357 falsch („Roborok“ 785, „Rohbock“ 252 und „Robocup“ 162 nur in Uploads bis 2024). Shelly: „Shelley“ 390-mal, nur bis 2024, ab 2025 nie. Homematic kippt in die andere Richtung: bis 2024 52 % falsch, ab 2025 99 % („Homatic“).
- **SQL:** `sql/02_marken_verhoerer.sql` (Zeilen `brands`, `spellings`)
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Alle sprechen diese Namen jede Woche in die Kamera und sehen danach, was YouTube daraus macht. Das sind genau die Marken, die die Szene sponsern oder Testgeräte schicken.
- **Folienidee:** Rate-Moment. Fünf Untertitel-Wörter groß: „Akara“, „Dreamy“, „Echowachs“, „Switchboard“, „Rohbock“. Frage: „Welche Marken sind das?“ Klick für Klick die echten Namen, dazu je ein Balken „richtig geschrieben“ (Aqara 24 von 2.229). Alternativ als Zusammenhang: „Die neuen Untertitel seit 2025 kennen Shelly, aber nicht mehr Homematic.“
- **Risiken:** Die Lautähnlichen habe ich mit Jaro-Winkler ≥ 0,85 gegen den Markennamen gesucht (nur in Videos, deren Beschreibung die Marke nennt) und dann von Hand ausgewählt; Wörter wie „andere“ (Anker), „schnell“ (Shelly) oder „home“ (Homey) sind bewusst nicht dabei. „Akara“ ist auch, wie die meisten Aqara aussprechen; YouTube schreibt also hin, was es hört. „Roboter sex“ (Roborock S6, „Roboter sex pur“, 10-mal bei Smarthomeassistent) ist lustig, aber ich würde es nicht auf eine Folie stellen, ohne dass Smarthomeassistent zustimmt. „Echowachs“ kommt nur von einem Kanal.

### „Anzeige“ fällt 3.649-mal und meint fast nie Werbung

- **Behauptung:** Die zwei Wörter, mit denen anderswo Werbung angekündigt wird, sind im Smart Home schon belegt: „Anzeige“ ist hier ein Display und „Code“ fast nie ein Rabattcode.
- **Zahlen:** „anzeige“ als Wortteil (auch „anzeigen“, „Temperaturanzeige“) 3.649-mal in allen Transkripten; nur 5 Treffer haben ein Werbewort in sechs Wörtern Umkreis; zwei davon meinen Werbeanzeigen allgemein („keine Mid-Roll-Anzeigen geschaltet“), keiner die Kennzeichnung „Anzeige“ (alle fünf gelesen). „code“ als Wortteil 6.396-mal, davon 496 (7,8 %) mit Rabatt, Gutschein, Prozent oder Sparen im Umfeld, 1.650 mit YAML, QR, Matter, Pairing, Kopieren oder Zeile. „Rabattcode“ selbst 278-mal in 163 Videos.
- **SQL:** `sql/07_rabattcode_anzeige.sql`, Vergleichszahlen in `sql/03_wortschatz.sql` (Zeile `terms`)
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Ein Wortwitz über die eigene Nische: Wer „Code“ sagt, meint YAML, nicht 10 % Rabatt.
- **Folienidee:** Schaufenster, zwei große Zahlen nebeneinander: „Code: 6.396-mal gesagt, 496-mal mit Rabatt“ und „Anzeige: 3.649-mal gesagt, fast nie als Werbung“. Passt als kurzer Lacher vor einer ernsthafteren Folie.
- **Risiken:** Die Einteilung ist eine Stichwortregel auf einem Fenster von sechs Wörtern, nicht von Hand geprüft; „496“ ist eher eine obere Grenze für Rabatt-Codes (Prozent und Sparen kommen auch bei Strompreisen vor). „Anzeige“ als Kennzeichnung steht in Deutschland meist geschrieben im Bild, nicht gesprochen; die Folie darf nicht so klingen, als würde jemand sie weglassen.

### „In der Beschreibung“: 4.566-mal, anderthalb Stunden

- **Behauptung:** Die Szene hat 4.566-mal auf die Videobeschreibung gezeigt, in 42 % aller langen Videos mit Transkript; nur diese drei, vier Wörter am Stück wären rund anderthalb Stunden Sprechzeit.
- **Zahlen:** 4.566 Nennungen von „(unten) in der/die (Video-)Beschreibung“, „Videobeschreibung“ oder „Infobox“ in 2.453 von 8.100 Videos mit Transkript (30 %), 37 von 39 Kanälen; lange Videos 2.334 von 5.504 (42,4 %), Shorts 119 von 2.596. Sprechzeit 90,3 Minuten (Wortzahl jedes Treffers geteilt durch das Sprechtempo seines Videos, Median 2,83 Wörter je Sekunde). Häufigste Form „in der Videobeschreibung“ 1.033, „unten in der Videobeschreibung“ 965. Häufigster Satzanfang davor: „dann schau mal (unten) in der Beschreibung“ 137-mal. „Link“/„Links“ als Wort 8.086-mal in 3.320 Videos. Anteil der langen Videos mit Hinweis je Uploadjahr: 2021 39 %, 2024 40 %, 2025 49 %, 2026 47 %.
- **SQL:** `sql/04_beschreibung.sql`
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Jeder sagt diesen Satz, meist ohne es zu merken. Eine Summe über alle zusammen ist harmlos und lustig.
- **Folienidee:** Rate-Moment: „Wie oft habt ihr ‚in der Beschreibung‘ gesagt?“ Antwort 4.566, darunter „≈ 90 Minuten, also ein ganzer Spielfilm nur mit diesem Satz“ (die Spielfilmlänge ist meine Einordnung, keine Messung). Als Schaufenster könnte der Hinweis-Pfeil nach unten auf der Folie 4.566-mal klein wiederholt werden.
- **Risiken:** Die Sprechzeit ist geschätzt, nicht gemessen (Untertitelzeilen überlappen, darum über das Sprechtempo). „In der Beschreibung“ kann selten auch eine Produktbeschreibung meinen; die Regel verlangt Präposition plus Artikel, das hält das klein. Je Kanal ist Smarthomefox vorn (580 Nennungen in 134 langen Videos); als Rangliste würde ich das nicht zeigen, höchstens als Augenzwinkern in der Notiz.

### Wenn „Werbung“ fällt, ist meistens keine

- **Behauptung:** Das Wort „Werbung“ fällt 785-mal, aber nur selten in einer Sponsor-Ansage; öfter heißt es „ist übrigens keine Werbung“, „Werbung in eigener Sache“ oder „schamlose Eigenwerbung“.
- **Zahlen:** 785 Treffer in allen Transkripten (mit Eigen- und Schleichwerbung, ohne Bewerbung); in 457 langen Videos fällt es mindestens einmal. Einteilung nach Stichworten im Umfeld (8 Wörter): „keine/nicht … Werbung“ 106 (94 Videos, 26 Kanäle), Kennzeichnung („blende Werbung ein“, „steht oben Werbung“) 87, eigene Sache 68 (65 Videos, 17 Kanäle), Sponsor-Umfeld 25, Werbeblocker 24, Rest 475 (Werbung im Fernsehen, in Apps, auf YouTube, Gespräche darüber). Häufigste Fortsetzung: „Werbung in eigener …“ 20-mal; davor „ein bisschen Werbung“ 23, „für schamlose (Eigen-)Werbung“ 8, „genug der (Eigen-)Werbung“ 8. Zeitpunkt: das erste „Werbung“ eines langen Videos fällt im Median nach 478 Sekunden (35 % der Laufzeit), 15 % in der ersten Minute.
- **SQL:** `sql/05_werbung_gesagt.sql`
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Es zeigt, wie man in der Szene mit dem Wort umgeht: mit Augenzwinkern. Schönstes Beispiel: Alles Automatisch sagte zwischen 23.11. und 30.12.2025 in sechs Videos „weil du dich durch diese Werbung durchgequält hast“, bevor er seine E-Mail-Adresse anbot.
- **Folienidee:** Schaufenster mit drei Sprechblasen und ihren Zahlen: „… keine Werbung“ 106, „… in eigener Sache“ 68, „schamlose Eigenwerbung“. Kein Kanalname nötig; die Alles-Automatisch-Zeile nur in die Notiz.
- **Risiken:** Die Einteilung ist eine Stichwortregel (erste passende gewinnt), nicht von Hand geprüft; ich habe je Klasse sechs Beispiele gelesen, die passen. Wichtig für den Ton: Sponsor-Ansagen sagen „Sponsor“ oder „Partner“ statt „Werbung“, deshalb ist die Sponsor-Klasse klein. Das darf auf keinen Fall als „sagen nicht, dass es Werbung ist“ rüberkommen; die Kennzeichnung steht bei YouTube im Bild. Ich würde die Folie nur als Wortspiel bringen.

### „Der ___ des heutigen Videos“: Sponsor

- **Behauptung:** Wer in der Szene eine Sponsor-Ansage beginnt, sagt fast immer „der Sponsor des heutigen Videos“; seit 2025 sagen zwei Kanäle immer öfter „Partner“.
- **Zahlen:** „___ des heutigen Videos“ in allen Transkripten: Sponsor 65 (61 Videos, 11 Kanäle), Partner 13 (4 Kanäle), Inhalt 6, Thema 4, Ende 4. „Der heutige ___“: Video 264, Tag 49, Zeit 45, Sponsor 35, Partner 19. Sponsor gegen Partner (beide Muster) je Uploadjahr: 2023 7 zu 0, 2024 16 zu 1, 2025 30 zu 10, 2026 31 zu 21; Partner kommt fast nur von Spiel und Zeug (17) und simon42 (12). „Dieses Video wird unterstützt von“ gibt es dagegen nur in 16 Videos.
- **SQL:** `sql/06_des_heutigen_videos.sql`, dazu `sql/03_wortschatz.sql`
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Ein Satz, den alle kennen und manche selbst sagen. Der Lückentext macht ihn zum Mitraten.
- **Folienidee:** Rate-Moment „Satz vervollständigen“: „Der ___ des heutigen Videos“, das Publikum ruft; Klick: Balken Sponsor 65, Partner 13, Inhalt 6, Thema 4. Zweiter Klick: die Jahreslinie Sponsor gegen Partner.
- **Risiken:** Die Antwort „Sponsor“ ist nicht überraschend, der Spaß liegt im Mitrufen und im kleinen Rest („Inhalt“, „Thema“). Der Wechsel zu „Partner“ hängt an zwei Kanälen, das ist kein Trend der Szene; so muss es auch in der Notiz stehen.

### „Zur Verfügung gestellt“: das häufigste Wort fürs Testgerät

- **Behauptung:** In rund 600 Videos sagt jemand, dass ein Gerät „zur Verfügung gestellt“ wurde, öfter als in Videos „Sponsor“ fällt; bei Smarthomeassistent ist daraus ein fester Dank geworden: „… bedanken, die haben mir nämlich …“.
- **Zahlen:** „zur Verfügung gestellt“ (alle Bedeutungen) 782-mal in 703 Videos auf 37 Kanälen. Leihgabe-Sinn (Sprecher, Hersteller, Test, Sample oder Dank im Umfeld, kein Technikwort): 662 Treffer in 604 Videos auf 32 Kanälen; in einer Stichprobe von 30 waren 25 echte Leihgaben, also grob 500 Videos. Zum Vergleich: „Sponsor“/„Sponser“ als Wortteil in 352 Videos, „Werbung“ in 482, „Kooperation“ in 146, „Affiliate“ in 53. Smarthomeassistent: „bedanken, die haben mir/uns (für den Test) nämlich …“ in 76 Videos.
- **SQL:** `sql/03_wortschatz.sql` (Zeilen `terms`, `loan`, `loan_sample`, `thanks_formula`)
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Das Testgerät ist das eigentliche Geschäftsmodell vieler Kanäle, und der Satz dazu klingt überall gleich. Die Folie sagt etwas Freundliches: Man bedankt sich.
- **Folienidee:** Zusammenhang: Balken „Videos, in denen das Wort fällt“: zur Verfügung gestellt ≈ 600, Werbung 482, Sponsor 352, Kooperation 146, Affiliate 53. Smarthomeassistents Dankesformel als Notiz oder kleine Pointe.
- **Risiken:** Der Leihgabe-Sinn ist geschätzt (25 von 30 in der Stichprobe), daher besser „rund 500“ oder „rund 600 Videos, in denen das Wort fällt“ sagen. Die Balken vergleichen Wörter, nicht Geldflüsse; „Werbung“ und „Sponsor“ zählen alle Bedeutungen. Smarthomeassistent nur zeigen, wenn er im Raum ist und es charmant findet.

### Der meistgenannte Rabatt ist 10 %

- **Behauptung:** Wenn in der Szene eine Prozentzahl neben Rabatt, Code oder Sparen fällt, sind es am häufigsten 10 %.
- **Zahlen:** Zahl plus „%“/„Prozent“ mit Rabatt, Code, sparen oder günstiger in den sechs Wörtern danach: 10 % 86-mal, 20 % 57, 15 % 33, 50 % 30, 25 % 18. „Rabattcode“ 278-mal in 163 Videos auf 22 Kanälen, „Gutscheincode“ 63-mal in 51 Videos.
- **SQL:** `sql/07_rabattcode_anzeige.sql` (Zeile `percent`), `sql/03_wortschatz.sql`
- **LLM:** keine LLM-Daten
- **Warum der Raum das mag:** Mäßig; die alte Runde hatte dasselbe auf allen Kanälen schon gefunden (analysis/funfacts-2026-10-18/E-sponsors). Nur als Fußnote zur Code-Folie.
- **Folienidee:** Keine eigene Folie; Notiz zu „Code: 6.396-mal gesagt“.
- **Risiken:** 50 % und mehr sind meist Shop-Angebote, keine Creator-Codes. Prozent neben „sparen“ trifft auch Stromtarife.
