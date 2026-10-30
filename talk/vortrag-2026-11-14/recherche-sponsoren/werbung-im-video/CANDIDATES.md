# Werbung im Video: Kandidaten

Snapshot data/csv-2026-10-30b (Export 30.10.2026 17:08 UTC), nur die 39 Kiosk-Kanäle (`ch` aus dem Prelude). Alle SQL-Dateien laufen vom Repo-Root mit dem Befehl in ihrer ersten Zeile.

Grundlage ist ein eigener Phrasen-Scan über transcript_segments (Segment plus Folgesegment, kleingeschrieben), definiert einmal in sql/02_phrase_positions.sql und in 04 bis 09 wortgleich kopiert:

- Sponsor-Ansage: "dieses Video wird präsentiert/unterstützt von", "Sponsor des heutigen Videos", "der heutige Partner", "kommen wir kurz zum Sponsor", "Werbeblock" usw. Stichprobe von 40 Treffern: 36 echte Werbe-Ansagen. Gegen SponsorBlock gemessen findet die Ansage 59 von 138 markierten Werbeblöcken, Ansage oder Rabattcode 88 von 138 (sql/09_recall_vs_sponsorblock.sql). Viele Werbeblöcke beginnen mit einer freien Überleitung ohne festes Stichwort; die Zahlen unten sind also Untergrenzen für "wie oft", aber brauchbar für "wo".
- Rabattcode, Abo/Like/Glocke, Eigenwerbung (Kanalmitgliedschaft, Patreon, Steady, Merch, Discord), "zurück zum Video", "nicht gesponsert / selbst gekauft".

Basis lange Videos: 5.359 lange Videos mit Transkript auf 38 Kanälen (Livestreams/Premieren über 1 h ausgenommen), Uploads bis 30.10.2026.

### 1. Fremdwerbung vorne, Eigenwerbung hinten

- Behauptung: Die Sponsor-Ansage kommt fast nie im letzten Viertel eines Videos, die Bitte um Abo und Like und die Werbung für Kanalmitgliedschaft oder Discord dagegen meistens genau dort.
- Zahlen (erste Fundstelle je Video, Anteil der Videolänge): Sponsor-Ansage 194 Videos auf 23 Kanälen, 48,5 % im ersten Viertel, 47,9 % in der Mitte, 3,6 % im letzten Viertel, Median bei 26 % der Laufzeit. Abo/Like 3.986 Videos (74,4 % aller langen Videos mit Transkript) auf 36 Kanälen, 64,3 % im letzten Viertel, 59,2 % im letzten Zehntel, Median bei 94,5 %. Eigenwerbung 401 Videos auf 24 Kanälen, 57,9 % im letzten Viertel, Median bei 86 %. Rabattcode 327 Videos auf 31 Kanälen, Median bei 43 %, 53,2 % in der Mitte. Ohne den jeweils größten Kanal: Sponsor (ohne Spiel und Zeug) 135 Videos, 22 Kanäle, 51,1 % erstes Viertel, 5,2 % letztes Viertel; Abo (ohne SmarthomeAssistent) 65,3 % letztes Viertel; Eigenwerbung (ohne Steuer dein Leben) 55,2 % letztes Viertel. Zeitraum: alle Uploads bis 30.10.2026, n siehe oben.
- SQL: sql/02_phrase_positions.sql (Tabelle "10 % bins" ist der Streifen fürs Bild, Abschnitt "first quarter / middle / last quarter" die Kernzahlen, danach die Robustheitsprüfung).
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: Jeder im Raum entscheidet bei jedem Video, wo der Sponsor hin kommt und wo die Abo-Bitte. Das Bild zeigt, dass die Szene dieselbe Regel lebt, ohne dass sie je jemand aufgeschrieben hat: fremdes Geld vorne, eigenes Anliegen hinten.
- Folienidee: Ratemoment. Ein langer grauer Balken (0 bis 100 % Video), Frage: "Wo kommt die Werbung, wo die Abo-Bitte?" Auf Klick erscheinen zwei Punktwolken oder Histogramm-Streifen aus den 10-%-Klassen: Sponsor-Ansagen links und mittig, Abo-Bitten als Turm ganz rechts. Zusammenhang-Folie.
- Risiken: Die Sponsor-Ansage hat niedrige Trefferquote (siehe oben), freie Überleitungen fehlen. Die Position ist die erste Fundstelle, ein zweiter Werbeblock zählt nicht. Abo-Phrasen am Videoanfang ("abonniert den Kanal") gibt es auch (19,6 % im ersten Viertel); der Turm am Ende ist trotzdem eindeutig.

### 2. Das Ende der Werbung ist die meistgesehene Stelle des Videos (ein Kanal trägt es)

- Behauptung: Bei Spiel und Zeug springt die "Meistgesehen"-Kurve genau am Ende des Werbeblocks auf fast das Vierfache des Video-Durchschnitts, weil dort alle landen, die vorspulen.
- Zahlen: 128 lange Videos mit SponsorBlock-Sponsorbereich und Heatmap auf 5 Kanälen, 109 davon Spiel und Zeug. Auf das Werbe-Ende ausgerichtet liegt die Kurve 0 bis 5 s nach dem Ende bei 3,74 bis 3,86 (1 = Durchschnitt des Videos; an dieser Position wären 1,09 zu erwarten), im Werbeblock bei etwa 0,7 bis 0,8. Strengerer Test (meistgesehener Abschnitt = Abschnitt mit dem Werbe-Ende oder sein Nachbar, nur Blöcke über mindestens zwei ganze Abschnitte): 48 von 119 Videos (40,3 %), davon 46 von 104 bei Spiel und Zeug (44,2 %), bei simon42 1 von 10; Zufall wäre etwa 3 %. Ohne Spiel und Zeug bleiben 19 Videos auf 4 Kanälen: Kurve 30 s vor dem Ende 0,54, 30 s danach 1,23. Zeitraum: alle Heatmaps im Snapshot (Stand 30.10.2026).
- SQL: sql/01_peak_at_ad_end_39.sql (Spitzen-Test), sql/03_replay_aligned.py (ausgerichtete Kurve, schreibt data/replay_aligned.csv und data/replay_aligned_ohne_spiel_und_zeug.csv), sql/08_example_check.sql (Stichprobe: drei Videos, Werbebereich passt zur gesprochenen Ansage und zum Dank am Ende).
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: Das ist der Moment, den jeder Creator aus seinen eigenen YouTube-Studio-Kurven kennt, nur hier über 100 Videos gemittelt. Und es ist die freundlichste Art zu zeigen, dass Leute vorspulen: Sie kommen ja genau dort zurück.
- Folienidee: Schaufenster. Eine Kurve, ausgerichtet auf "Werbung vorbei" (x = Sekunden relativ zum Ende, -60 bis +150), mit einem Spike bei 0. Darunter klein: "Spiel und Zeug, 109 Videos". Kein Ratemoment nötig, aber geht als "Was passiert hier?" mit verdeckter Achsenbeschriftung.
- Risiken: Der alte 50-%-Befund aus dem Funfacts-Lauf wurde von einem ausgeblendeten Kanal getragen. Auf den 39 ist es im Kern ein Spiel-und-Zeug-Befund (109 von 128 Videos); als allgemeine Regel der Szene nicht belegbar. Ob Leute von Hand springen oder SponsorBlock automatisch überspringt, sieht man nicht. Vorher mit Spiel und Zeug sprechen, ob sie als Beispiel auf der Folie stehen wollen.

### 3. Eine Werbung dauert gut eine Minute, die Zuschauer kommen nach anderthalb zurück

- Behauptung: Ein Werbeblock in der Szene dauert typischerweise rund eine Minute, und die Wiederholungskurve erreicht ihren Höhepunkt etwa anderthalb Minuten nach der Ansage "Sponsor des heutigen Videos".
- Zahlen: SponsorBlock-Sponsorbereiche auf den 39: Median 77,8 s (161 Bereiche in 138 Videos, 5 Kanäle, 135 davon Spiel und Zeug; mittlere Hälfte 59 bis 93 s), im Median 7,0 % der Laufzeit eines gesponserten Videos (83,6 s). Ansage bis "zurück zum Video" im selben Video: Median 58 s (29 Paare, 8 Kanäle, mittlere Hälfte 47 bis 85 s). Kurve auf die gesprochene Ansage ausgerichtet (84 Videos, 5 Kanäle, 55 Spiel und Zeug): 10 bis 40 s danach 0,70 bis 0,79, ab 50 s wieder über 1, am höchsten 80 bis 100 s nach der Ansage (2,0 bis 2,1).
- SQL: sql/05_timing_and_length.sql, sql/03_replay_aligned.py (Reihe tr_sponsor_open).
- LLM: nur als Gegenprobe in sql/05 (letzte Abfrage): claude-haiku-5-5 schätzt für 784 Werbeabschnitte mit Zeitangabe in 634 langen Videos im Median 30 s, also deutlich kürzer als SponsorBlock. Die LLM-Länge wird nicht verwendet.
- Warum es den Saal interessiert: Die Creator wissen, wie lang ihre eigenen Spots sind, aber nicht, wie lang die der anderen sind. Und dass die Zuschauer "pünktlich" zurückkommen, ist ein schönes Bild.
- Folienidee: Ratemoment. "Wie lange dauert eine Werbung im Smart-Home-Video?" Antwort auf Klick: gut eine Minute. Optional dieselbe Kurve wie bei Kandidat 2, aber ab der Ansage, mit Markierung "1:20 später sind alle wieder da".
- Risiken: Die SponsorBlock-Länge ist im Kern Spiel und Zeug, die "zurück zum Video"-Paare sind nur 29. Die drei Messungen passen zueinander (58 s, 78 s, Spitze bei 80 bis 100 s), aber keine allein reicht für alle 39.

### 4. In Shorts bittet fast niemand um ein Abo

- Behauptung: In drei von vier langen Videos fällt eine Abo- oder Like-Bitte, in Shorts nur in einem von vierzehn.
- Zahlen: Abo/Like 3.986 von 5.361 langen Videos mit Transkript (74,4 %, 36 Kanäle) gegen 183 von 2.596 Shorts mit Transkript (7,0 %, 25 Kanäle). Sponsor-Ansage 3,6 % gegen 0,15 % (4 Shorts), Rabattcode 6,1 % gegen 0,65 % (17 Shorts auf 6 Kanälen), Eigenwerbung 7,5 % gegen 0,12 %. Shorts im Median 54 s lang (Länge aus dem Transkript), lange Videos 13:23 min.
- SQL: sql/04_shorts_vs_long.sql.
- LLM: Gegenprobe in derselben Datei, nur claude-haiku-5-5 (das Modell, das fast alle Shorts bekam): Ein Werbeabschnitt (kein Amazon, kein eigenes Produkt) steht bei 545 von 4.097 analysierten Shorts (13,3 %) und bei 1.042 von 5.904 analysierten langen Videos (17,7 %). Das LLM sieht also in Shorts fast so oft Werbung wie in langen Videos; gesprochen wird sie dort aber kaum angesagt. LLM-Abdeckung: 13.773 der 13.899 Videos der 39 sind analysiert, Uploads nach dem 30.10.2026 nicht.
- Warum es den Saal interessiert: Fast alle im Raum machen beides. Die Abo-Bitte ist offenbar ein Ritual des Abspanns, und Shorts haben keinen Abspann.
- Folienidee: Ratemoment. "In wie vielen Shorts fällt das Wort Abo?" Zwei große Zahlen nebeneinander: 3 von 4 (lang) und 1 von 14 (Shorts). Zusammenhang-Folie.
- Risiken: Pro Minute gerechnet sind Shorts nicht so weit weg (54 s gegen 13 min). Die Shorts-Transkripte sind automatische Untertitel; Text auf dem Bild ("Folgen!") sieht der Scan nicht. Die LLM-Gegenprobe ist ein Hinweis, kein Beleg.

### 5. Die Werbung kommt nach gut vier Minuten, egal wie lang das Video ist

- Behauptung: Die gesprochene Sponsor-Ansage kommt im Median nach 4:28 Minuten; je länger das Video, desto später in Minuten, aber desto früher im Verhältnis.
- Zahlen: 194 lange Videos mit Ansage (23 Kanäle). Median-Start 268 s; 9,3 % in der ersten Minute, 20,6 % in den ersten zwei, 53,6 % in den ersten fünf Minuten. Nach Videolänge: unter 10 min Start bei 3:07 (46 % der Laufzeit, 16 Videos); 10 bis 20 min 4:01 (29 %, 85 Videos); 20 bis 30 min 5:32 (23 %, 60 Videos); ab 30 min 7:46 (21 %, 33 Videos). Korrelation Start/Länge 0,60.
- SQL: sql/05_timing_and_length.sql (erste zwei Abfragen).
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: "Wann bringe ich den Sponsor?" ist eine Frage, die sich jeder stellt; die Antwort der Szene ist "nach dem Intro und dem ersten echten Inhalt", nicht ganz am Anfang.
- Folienidee: Ratemoment. "Nach wie vielen Minuten kommt die Werbung?" Antwort auf Klick: 4:28. Darunter ein kleines Treppchen nach Videolänge. Lässt sich mit Kandidat 1 zu einer Folie zusammenlegen.
- Risiken: Nur Videos mit erkannter Ansage; frei übergeleitete Werbeblöcke fehlen. Spiel und Zeug (59) und simon42 (37) stellen die Hälfte der Videos; ohne Spiel und Zeug bleibt der Median bei 23 % der Laufzeit (sql/02, Robustheitsabschnitt).

### 6. "Selbst gekauft" sagt man früher als "Sponsor"

- Behauptung: Wenn jemand betont, dass er das Gerät selbst gekauft hat oder das Video nicht gesponsert ist, dann meist in den ersten zwei Minuten, deutlich vor dem Zeitpunkt, an dem sonst die Werbung kommt.
- Zahlen: 159 lange Videos (3,0 % der langen Videos mit Transkript) auf 28 Kanälen, kein Kanal mit mehr als 29 Videos. Erste Erwähnung im Median nach 131 s, 39 % im ersten Zehntel, 58 % im ersten Viertel. Zum Vergleich Sponsor-Ansage: Median 268 s, 20 % im ersten Zehntel (Kandidat 1 und 5).
- SQL: sql/07_trend_within_channel.sql (Abschnitt "stricter selbst gekauft"); das breitere Muster nicht_gesponsert in sql/02 ist zu ungenau (siehe dead_ends.md).
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: Es zeigt die andere Seite des Geldthemas, freundlich: Viele im Raum sagen ihrem Publikum früh, wo das Gerät herkommt.
- Folienidee: Ergänzung zur Streifen-Folie (Kandidat 1): ein dritter Streifen "selbst gekauft" ganz links. Allein eher kein Ratemoment.
- Risiken: In der Stichprobe von 25 Treffern sind einige Nebensätze ("meine Frau hat sich das selber gekauft"), grob 4 von 5 Treffern meinen das Video. Nicht als "wer ist ehrlicher" lesen lassen; keine Kanalliste zeigen.

### 7. Die Abo-Bitte mitten im Video überspringt keiner

- Behauptung: Bei einer Abo-Bitte mitten im Video bleibt die Wiederholungskurve flach, bei einer Sponsor-Ansage sackt sie um ein Viertel ab.
- Zahlen: Abo/Like-Bitten zwischen 10 und 85 % der Laufzeit in 146 langen Videos mit Heatmap auf 15 Kanälen (größter Kanal 43): Kurve 0 bis 30 s nach der Bitte 1,15, an dieser Position erwartet 1,07. Sponsor-Ansage (84 Videos, 5 Kanäle): 0,78, erwartet 1,06. Ohne Spiel und Zeug: Abo 103 Videos auf 14 Kanälen 1,12; Sponsor 29 Videos 0,74.
- SQL: sql/03_replay_aligned.py (Reihen tr_abo_mid und tr_sponsor_open).
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: Viele zögern mit der Abo-Bitte, weil sie nervt. Die Kurve sagt: Sie kostet keine Zuschauer, anders als ein Werbeblock.
- Folienidee: Zwei kleine Kurven nebeneinander, beide auf das Ereignis ausgerichtet: "Abo-Bitte" flach, "Werbung" mit Delle und Spike danach. Ratemoment möglich: "Was wird öfter übersprungen: Werbung oder Abo-Bitte?"
- Risiken: Eine Abo-Bitte dauert wenige Sekunden, eine Heatmap-Stufe bei einem 15-Minuten-Video 9 s; eine kurze Delle könnte untergehen. Die Sponsor-Seite ist wieder überwiegend Spiel und Zeug. Der alte Befund "Abo-Bitte wird stärker übersprungen als Werbung" lässt sich auf den 39 nicht halten (dead_ends.md).

### 8. Der Rabattcode wird häufiger gesagt

- Behauptung: In den langen Videos von 2025/26 wird viermal so oft ein Rabattcode genannt wie 2021 bis 2023, und das in den meisten Kanälen, nicht nur bei neuen.
- Zahlen: Dieselben 21 Kanäle (je mindestens 10 lange Videos mit Transkript in beiden Zeiträumen): Anteil Videos mit gesprochenem Rabattcode 1,9 % (2021 bis 2023) gegen 7,5 % (2025 bis 30.10.2026); gestiegen bei 14, gesunken bei 4 Kanälen. Sponsor-Ansage gestiegen bei 12, gesunken bei 4. Alle Kanäle pro Jahr: Rabattcode 2023 1,6 %, 2024 6,1 %, 2025 9,6 %, 2026 10,5 %.
- SQL: sql/07_trend_within_channel.sql, sql/06_by_year.sql.
- LLM: keine LLM-Daten.
- Warum es den Saal interessiert: Die Szene professionalisiert sich, und das sieht man an einem einzigen Wort.
- Folienidee: Eher Notiz oder Nebensatz zu Kandidat 1 als eigene Folie. Wenn Folie, dann eine Linie pro Jahr.
- Risiken: Der Anstieg im gepoolten Wert kommt zum großen Teil von zwei Kanälen (Spiel und Zeug, simon42); der Median der 21 Kanäle steigt nur von 2,2 % auf 3,6 %. Überschneidet sich vermutlich mit dem Thema eines anderen Agenten (Marken über die Zeit). Keine Kanalrangliste zeigen.

## Notizen

- Heatmaps gibt es auf den 39 für 1.460 Videos, mit Transkript und als langes Video nur für 674 auf 27 Kanälen. Spiel und Zeug (475), SmarthomeAssistent (250), haus:automation (150) und simon42 (140) stellen den Großteil. Jede Kurven-Aussage hat deshalb einen Schwerpunkt.
- SponsorBlock auf den 39: 161 Sponsorbereiche in 138 Videos auf 5 Kanälen, 135 davon Spiel und Zeug; 67 "interaction" (Abo-Bitten) und 50 "selfpromo". Geprüft (video_ad_segments) sind nur 656 Videos der 39.
- data/replay_aligned.csv enthält die gemittelten Kurven für alle Ereignisarten (Spalten kind, off in Sekunden, n_videos, obs, exp, excess), fertig für eine Folie.
