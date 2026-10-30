# Publikum: Kandidaten (Snapshot csv-2026-10-30b, Export 30.10.2026 17:08 UTC)

Nur die 39 Kiosk-Kanäle (ch aus dem Deck-Prelude). Alle SQL-Dateien liegen in sql/ und laufen vom Repo-Root mit dem Befehl in ihrer ersten Zeile (Runner mit `-X utf8`, sonst bricht die Ausgabe an Emojis ab).

Zwei Datenquellen für das Publikum:

- analysis_comments_video: Schlagwortsuche über alle gesammelten Kommentare eines Videos (keine LLM-Daten). 1.818 Videos der 39 Kanäle, davon 1.791 Langvideos mit Kommentaren, veröffentlicht 03.07.2013 bis 22.07.2026, also alle vor dem 24.08.2026. Gezählt werden Treffer, Creator-Antworten zählen mit. „Kaufgespräch“ ist das Muster purchaseIntent: wo kaufen, wo gibt es, Link für, Bezugsquelle, gibt es das, Preis, kostet, teuer, günstig, amazon. Es misst also vor allem Gespräch über Preis und Kauf, nicht nur Kaufabsicht.
- analysis_llm_video.brandSignals: das LLM liest je Marke im Video die Haltung des Creators und der Kommentare (−2 bis +2, 0 heißt neutral oder kein Signal). Nur zum Sortieren, ungeprüft.

„Werbevideo“ ist deterministisch (sql/01_flag.sql): eine gesprochene Sponsor-Ansage im Transkript („heutiger Sponsor“, „Sponsor des Videos“, „gesponsert von“, „danke X fürs Sponsoring“, „bezahlte Partnerschaft“, „Video in Kooperation mit“, „heutiger Partner“ …), ohne Verneinung im Umfeld, oder ein SponsorBlock-Sponsor-Segment. 305 Videos auf 25 Kanälen. Eine erste Stichprobe von 30 hatte 4 Fehlgriffe (verneinte Formen wie „kein gesponsertes Video“, Gerede über Sponsoren allgemein); nach der Korrektur sind in der Stichprobe (sql/10_flag_stichprobe.sql) alle 30 echte Sponsor-Hinweise, 3 davon „Produkte gesponsert bekommen“. Die Ansage fehlt oft: nur 59 von 138 SponsorBlock-Sponsor-Videos haben eine erkennbare Ansage. Die Vergleichsgruppe „ohne Werbung“ enthält also auch einige Werbevideos, was Unterschiede eher verkleinert.

### Die Kommentare lieben, was nichts kostet

- Behauptung: Die fünf Marken, über die eure Kommentarspalten am freundlichsten reden, sind alle Open Source: FHEM, Proxmox, Home Assistant, ioBroker und ESPHome.
- Zahlen: Rangliste von 51 Marken (mindestens 40 Marken-Lesungen auf mindestens 6 Kanälen, davon mindestens 20 mit Kommentar-Signal), Kommentar-Stimmung bereinigt um den Kanal-Durchschnitt. Plätze 1 bis 5: FHEM (90 Lesungen, 6 Kanäle), Proxmox (48, 15), Home Assistant (753, 35), ioBroker (183, 13), ESPHome (43, 17); Platz 6 Roborock. Alle 8 Open-Source-Marken der Liste stehen in den Top 11. Gepoolt: Open Source 1.448 Lesungen in 1.162 Videos, 91,4 % der Kommentar-Signale positiv (Mittel +0,62); alle anderen Marken 15.673 Lesungen in 5.668 Videos, 54,3 % positiv (Mittel +0,04). Innerhalb der Kanäle: in 23 von 24 Kanälen mit je mindestens 10 Lesungen beider Art ist Open Source wärmer (Median +0,54). Langvideos, alle Jahre bis 30.10.2026.
- SQL: sql/06_open_source_liebling.sql
- LLM: ja. analysis_llm_video deckt 13.773 der 13.899 Videos der 39 Kanäle ab, Uploads nach dem 30.10.2026 fehlen. Hauptzahlen nur claude-haiku-5-5, nur Langvideos. Gegenprobe mit den DeepSeek-Zeilen: gleiche Richtung (Open Source 97,5 % positiv bei 1.537 Lesungen, andere 70,6 % bei 12.580). Gegenprobe ohne LLM (Titelwörter plus Wortlisten-Stimmung der Kommentare, je Kanal standardisiert): Videos mit Open-Source-Software im Titel (625 Videos, 23 Kanäle) haben 1,01-mal so viele negative Wörter wie üblich im Kanal, Videos mit Herstellermarken im Titel (432, 24 Kanäle) 1,17-mal. Gleiche Richtung, deutlich schwächer.
- Warum es den Saal interessiert: Fast alle im Raum machen Home-Assistant-Videos und Hersteller-Tests nebeneinander. Hier sieht man, wofür das Publikum das Herz offen hat, und es ist kein Sponsor.
- Folienidee: Ratemoment. „Über welche Marke reden eure Kommentarspalten am freundlichsten?“ Vier Logos zur Auswahl (z. B. Philips Hue, Aqara, Roborock, Home Assistant), Klick: Home Assistant, und die ganze Top 5 ist Open Source. Passt als Übergang ins Geld-Kapitel: Das Lieblingsprodukt eurer Zuschauer kostet nichts.
- Risiken: LLM-Lesung, als „laut KI-Auswertung“ kennzeichnen. Das untere Ende der Liste nicht zeigen und keine Marke als unbeliebt benennen. Die Abgrenzung „Open Source“ ist eine Handliste (sql/06, Tabelle oss). Home-Assistant-Videos haben treue Fan-Kommentarspalten; die Kanal-Bereinigung und der 23-von-24-Test fangen das ab, die Wortlisten-Gegenprobe ist aber nur schwach.

### Bei Hue reden sie über den Preis, bei Home Assistant fragen sie wie

- Behauptung: Unter Videos mit Philips Hue im Titel reden die Kommentare fast doppelt so oft über Preis und Kauf wie sonst im selben Kanal, unter Home-Assistant-Videos seltener, dafür fragen sie dort öfter, wie etwas geht.
- Zahlen: Philips Hue im Titel: 41 Videos, 10 Kanäle, 2.614 Kommentare, 8,4 Kaufgespräch-Treffer je 100 Kommentare, 1,80-mal so viel wie im eigenen Kanal üblich; Wie-Fragen 0,89-mal. Home Assistant im Titel: 525 Videos, 20 Kanäle, 19.031 Kommentare, 1,7 je 100, 0,84-mal; Wie-Fragen 1,18-mal. Alle 1.791 Langvideos: 3,7 je 100 (83.086 Kommentare, 33 Kanäle). Hue bleibt vorn ohne den Kanal mit den meisten Hue-Kommentaren (der hält 80 %, ohne ihn 1,76) und ohne das Spitzenvideo (1,40). Danach folgen Mähroboter (1,49) und Balkonkraftwerk/Speicher (1,38), die ohne ihren größten Kanal auf 1,21 und 1,11 schrumpfen. Rekord: „Philips Hue Wall Washer im Test“ (Spiel und Zeug, 17.06.2025) mit 28,3 Treffern je 100 Kommentare, der höchste Wert unter allen Videos mit mindestens 100 Kommentaren; unter seinen häufigsten Kommentarwörtern stehen „preis“ (36), „euro“ (28) und „teuer“ (22). Zeitraum: Videos vom 03.07.2013 bis 22.07.2026.
- SQL: sql/04_kauffragen_themen.sql (Themen, Robustheit, Wie-Fragen), sql/09_kaufgespraech_jahre_rekorde.sql (Rekordvideo)
- LLM: keine LLM-Daten
- Warum es den Saal interessiert: Es sagt, was das Publikum aus einem Video mitnimmt: bei einer teuren Marke den Preis, bei Open Source die Anleitung. Wer Hue testet, weiß jetzt, welche Frage sicher kommt.
- Folienidee: Ratemoment. „Unter welchen Videos reden eure Kommentare am meisten übers Geld?“ Auswahl: Philips Hue, Saugroboter, Home Assistant, Balkonkraftwerk. Klick: Hue, fast doppelt so viel wie üblich; Home Assistant am anderen Ende, dort kommen dafür die Wie-Fragen. Zwei Balken je Thema (Preis, Wie) reichen.
- Risiken: Das Muster zählt auch „teuer“ und „günstig“, also Preisgespräch, nicht nur Kaufwunsch; so benennen. Die Wortpaare (z. B. „zu teuer“) sind Aggregate, trotzdem auf der Folie nur Einzelwörter zeigen. Hue-Kommentare stammen zu 80 % von einem Kanal. Kein Spott über Hue, nur „hier wird über den Preis geredet“. Die Titelzuordnung ist ein Wortmuster (\bhue\b), Videos ohne Marke im Titel fehlen.

### Über den Sponsor redet in den Kommentaren kaum jemand

- Behauptung: Wenn der Sponsor nicht selbst Thema des Videos ist, taucht sein Name nur bei 5 von 50 Werbeblöcken unter den häufigsten Kommentarwörtern auf; steht eine Marke im Titel, ist sie in 81 % der Fälle dort.
- Zahlen: 50 Sponsor-Ansagen in 49 Langvideos auf 10 Kanälen (Werbevideo nach sql/01, Sponsorname aus dem LLM, im Transkript gesprochen bestätigt, Kommentar-Auswertung mit mindestens 10 Kommentaren): Name in den Top-Wörtern (25 Einzelwörter, 25 Begriffe, 20 Wortpaare) bei 5 (10 %). Vergleich: 316 Langvideos auf 25 Kanälen mit einer von 22 Herstellermarken im Titel: 81 %. Die 50 verteilen sich vor allem auf Spiel und Zeug (19, davon 1 im Top) und simon42 (18, davon 1). Alle Videos vor dem 24.08.2026.
- SQL: sql/07_sponsor_in_kommentaren.sql
- LLM: Sponsorname aus analysis_llm_video.adSegments nur zum Sortieren, jeder Name im Transkript bestätigt. Gegenprobe mit den LLM-Kommentarthemen: bei claude-haiku-5-5 erwähnen die Themen, Lob, Kritik oder Fragen die Werbung in 9 von 75 Werbevideos (12 %), bei den DeepSeek-Modellen in 21 bis 27 %. Laut sql/08_sponsor_vs_ohne_stimmung.sql ist das Kommentar-Signal zur Sponsormarke in 64 % der Haiku-Lesungen 0. Abdeckung bis 30.10.2026.
- Warum es den Saal interessiert: Die Sorge „die Werbung nervt die Leute“ lässt sich hier anschauen: Die Kommentare reden über euer Thema, nicht über den Werbeblock.
- Folienidee: Zusammenhang. Zwei Zahlen nebeneinander: Marke im Titel 81 %, Sponsor im Werbeblock 10 %. Geht auch als Ratefrage („Wie oft ist der Sponsor Thema in den Kommentaren?“).
- Risiken: Kleine Basis, zwei Kanäle tragen 37 der 50 Fälle. Top-Wörter sind ein grobes Maß: ein Sponsor kann in einzelnen Kommentaren vorkommen, ohne in die Top 25 zu kommen. Die Vergleichsgruppe hat eine andere Markenliste als die Sponsoren (Hersteller vs. oft Dienste wie Cloud-Speicher oder Kochboxen). Nicht als „das Publikum ignoriert die Werbung“ überdrehen.

### Ihr seid netter zu Marken als euer Publikum

- Behauptung: Bei 54 von 55 häufig genannten Marken liest die KI aus dem Video eine freundlichere Haltung als aus den Kommentaren.
- Zahlen: 17.121 Marken-Lesungen in Langvideos (claude-haiku-5-5): Creator im Mittel +0,62, Kommentare +0,09; in 54 % der Lesungen sind die Kommentare kühler, in 14 % wärmer. Je Marke (mindestens 40 Lesungen, 6 Kanäle, 20 Kommentar-Signale): 54 von 55 Marken mit wärmerem Creator, Ausnahme iRobot. Alle Jahre bis 30.10.2026.
- SQL: sql/05_marken_stimmung.sql (Gesamtwerte, Modelle), sql/08_sponsor_vs_ohne_stimmung.sql (je Marke)
- LLM: ja, nur claude-haiku-5-5; DeepSeek gleiche Richtung (+0,79 gegen +0,33 bzw. +0,71 gegen +0,36), Shorts ebenso (+0,89 gegen +0,05). Abdeckung 13.773 von 13.899 Videos, Uploads nach dem 30.10.2026 fehlen.
- Warum es den Saal interessiert: Jeder kennt das Gefühl, dass die Kommentarspalte strenger ist als man selbst. Hier ist es einmal gemessen, über alle Marken.
- Folienidee: Schaufenster mit leichter Selbstironie: zwei Thermometer „ihr“ und „eure Kommentare“. Eher als Satz in den Notizen oder als Auftakt zu „Die Kommentare lieben, was nichts kostet“.
- Risiken: Heikel. Die Lücke ist bei gesponserten Nennungen größer (Creator +1,25 gegen Kommentare +0,01, 1.033 Lesungen; ohne Sponsoring +0,58 gegen +0,09). Das darf nicht auf die Folie, weil es als „gekaufte Meinung“ gelesen werden kann; dass man über den eigenen Sponsor freundlich spricht, ist selbstverständlich. 0 heißt beim Kommentar-Signal oft „kein Signal“, das drückt den Kommentar-Mittelwert. Reine KI-Lesung.

### Werbevideos bekommen etwas weniger Likes und Kommentare je Aufruf

- Behauptung: Videos mit Werbeblock bekommen im Mittel etwa ein Zehntel weniger Likes je Aufruf als die anderen Videos desselben Kanals aus demselben Jahr.
- Zahlen: 235 Werbevideos auf 19 Kanälen, veröffentlicht 2020 bis 23.08.2026, Langvideos mit Transkript und mindestens 500 Aufrufen; Vergleich mit dem Median der Videos ohne Werbung und ohne Rabattcode im selben Kanal und Jahr (mindestens 5 solche Videos). Median-Verhältnis Likes je Aufruf 0,89, Kommentare je Aufruf 0,83; 37 % der Werbevideos liegen bei den Likes über ihrem Vergleichswert. Ohne den Kanal mit den meisten Werbevideos (Spiel und Zeug, 117 Videos, 0,84 / 0,78): 118 Videos, 0,95 / 0,96. Ohne Videos an der Sammelgrenze (500+ Kommentare): 212 Videos, 0,89 / 0,82. Videos mit gesprochenem Rabattcode ohne Sponsor-Ansage: Likes 1,05, Kommentare 0,97 (169 Videos).
- SQL: sql/02_reaktion_pro_aufruf.sql
- LLM: keine LLM-Daten
- Warum es den Saal interessiert: Die Frage „kostet mich der Sponsor Zuschauerliebe?“ stellt sich jeder. Die Antwort ist: ein bisschen, und bei den meisten Kanälen kaum messbar.
- Folienidee: Zusammenhang, eher Notiz als eigene Folie. Wenn Folie, dann „Werbung kostet kaum Likes: 0,95 ohne den werbestärksten Kanal“. Kein Ratemoment.
- Risiken: Ein Kanal trägt die Hälfte und den größten Teil des Effekts; dort sind Werbevideos oft andere Formate (Nachrichten, Rückblicke), das ist keine Ursache-Wirkung. Kanal nicht als Beispiel nennen. Likes sind der letzte Stand, Aufrufe der Höchststand; ältere Videos hatten mehr Zeit. Vorgänger-Lauf scheiterte an dünnen Zellen, hier sind es 235 Videos, aber nur 5 Kanäle mit mindestens 10.

### Wer „nicht gesponsert“ sagt, bekommt mehr Kommentare

- Behauptung: Videos, in denen der Creator ausdrücklich sagt, dass sie nicht gesponsert sind, bekommen im Mittel 18 % mehr Kommentare je Aufruf als die anderen Videos desselben Kanals im selben Jahr.
- Zahlen: 56 Videos auf 19 Kanälen (verneinte Sponsor-Formulierung im Transkript, keine Sponsor-Ansage, kein SponsorBlock-Segment), 2020 bis 23.08.2026: Kommentare je Aufruf 1,18, Likes je Aufruf 1,05, 55 % über dem Vergleichswert bei den Likes. Insgesamt sagen es 90 Videos der 39 Kanäle.
- SQL: sql/02_reaktion_pro_aufruf.sql (letzte Abfrage), Flag in sql/01_flag.sql
- LLM: keine LLM-Daten
- Warum es den Saal interessiert: Der Satz „das hier ist nicht gesponsert“ ist in der Szene verbreitet; hier sieht man, dass solche Videos eher mehr Gespräch auslösen.
- Folienidee: Schaufenster oder Notiz, als Kontrast zur vorigen Folie.
- Risiken: Dünn (56 Videos). Wer „nicht gesponsert“ sagt, macht oft selbst gekaufte Vergleichstests, die ohnehin Diskussionen anziehen; Format statt Satz. Die Verneinung wird über drei Transkript-Segmente erkannt, ein Teil der Fälle fehlt.

### Werbung ändert die Kommentarspalte kaum

- Behauptung: Unter Werbevideos wird genauso viel gelobt und übers Kaufen geredet wie unter den anderen Videos desselben Kanals; nur Dank und Fragen sind etwas seltener.
- Zahlen: 110 Werbevideos mit Kommentar-Auswertung auf 13 Kanälen, 13.635 Kommentare, beobachtet gegen erwartet nach Kanal-Rate: Lob 1,02, Kaufgespräch 0,96, Enttäuschung 0,92, Wie-Fragen 0,91, Dank 0,85, Fragezeichen 0,82, Creator-Herzen 0,84. Ohne den Kanal mit den meisten Werbevideos (50 Videos): Lob 1,17, Dank 0,95, Kaufgespräch 0,80, Fragezeichen 0,96. Alle vor dem 24.08.2026.
- SQL: sql/03_absichten_werbung.sql
- LLM: keine LLM-Daten
- Warum es den Saal interessiert: Die Hypothese „unter Werbevideos fragen alle nach dem Code und wo man kaufen kann“ stimmt nicht.
- Folienidee: Notiz oder ein Satz zur Folie „Über den Sponsor redet kaum jemand“. Kein eigener Ratemoment.
- Risiken: Nur drei Kanäle haben mindestens 10 Werbevideos mit Kommentar-Auswertung (Spiel und Zeug 60, simon42 20, Alex Kly 14), und sie zeigen teils entgegengesetzte Richtungen (Dank: 0,77 / 0,90 / 1,59). Das ist ein „kein klarer Unterschied“, keine Aussage über einzelne Kanäle.
