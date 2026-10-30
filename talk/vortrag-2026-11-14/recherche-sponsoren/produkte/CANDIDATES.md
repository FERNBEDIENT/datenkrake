# Produkte: Kandidaten für das Geld-Kapitel

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026, 17:08 UTC), nur die 39 Kiosk-Kanäle. Alle Abfragen laufen vom Repo-Root mit

    .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/produkte/sql/<datei>.sql

`-X utf8` ist nötig, weil Titel Emoji enthalten und die Windows-Konsole sonst abbricht.

"Im Raum" heißt: Kanäle mit `present: true` in `deck/data/anwesend.json` (Stand 30.10.), ohne FERNBEDIENT, also 15 Kanäle, davon 2 unsicher (smart home & more, Smartzeug). Im Deck rechnet der Browser das je nach Anwesenheit neu.

LLM-Abdeckung, wo LLM-Daten vorkommen: analysis_llm_video hat 13.773 der 13.899 Videos der 39 Kanäle, davon 10.176 von claude-haiku-5-5 (4.097 Shorts). Letzte Analyse 30.10.2026, 15:47 UTC; spätere Uploads sind nicht analysiert. Alle LLM-Zahlen unten sind Anteile der analysierten Videos und nur innerhalb von claude-haiku-5-5 verglichen.

### Das Gerät, das die meisten von euch im Titel hatten, ist ein NAS (gleichauf mit dem FP2)

- Behauptung: Das UGREEN DXP4800 Plus steht bei 11 der 39 Kanäle im Titel, genauso oft wie Aqaras Präsenzmelder FP2, und kein anderes einzelnes Modell kommt auf mehr.
- Zahlen: UGREEN NASync DXP4800 Plus: 11 Kanäle (10 mit langem Video), 13 Videos, 07.05.2024 bis 29.08.2026; im Raum 8 von 15 (6 sicher). Aqara FP2: 11 Kanäle, 26 Videos, 27.07.2022 bis 20.10.2026; im Raum 8 von 15 (alle sicher). Beim FP2 ist er in einem Titel nur Vergleichsgröße (SmartHome yourself, "Präziser als FP2?") und smartrevs erster Titel von 2022 ist eine Vorschau ("FP2?"); als Hauptthema sind es 10 Kanäle. Dahinter: Reolink Altas PT Ultra 10, SwitchBot Lock Ultra 10 (ohne Nuki Smart Lock Ultra und ohne Lock Ultra Max), Shelly Wall Display, Nuki Keypad 2, Home Assistant Voice PE und SwitchBot Keypad Vision je 9. Auf Markenebene: UGREEN-NAS jeder Art bei 16 Kanälen, Synology bei 15. Gezählt über alle Titelversionen (video_titles plus aktueller Titel), Shorts eingeschlossen. Produktfamilien zählen nicht als Einzelgerät (Raspberry Pi 19 Kanäle, FRITZ!Box 18).
- SQL: `sql/02_einzelgeraet.sql` (Kandidatensuche: `sql/90_suche_modelle.sql`)
- LLM: keine LLM-Daten (die LLM-Produktnamen haben nur geholfen, Kandidaten zu finden).
- Warum es den Raum interessiert: Die Hälfte der Anwesenden hat ein Video über dasselbe NAS gemacht, in einer Szene, die sich für Präsenzmelder, Schlösser und Shellys hält. Jeder kann im Kopf nachzählen, ob er dabei ist.
- Folie: Rate-Moment. Frage "Welches einzelne Gerät hatten die meisten von euch im Titel?" mit vier Kacheln (Aqara FP2, SwitchBot Lock Ultra, Shelly Wall Display, UGREEN DXP4800 Plus). Klick: zwei Kacheln leuchten mit 11, darunter die Kanalnamen der Anwesenden. Typ Schaufenster.
- Risiken: Hängt an der Zählregel (Titel, nicht Transkript) und an der Modellgrenze: zählt man DXP4800 GT und Pro dazu, sind es 12 Kanäle; zählt man beim Lock Ultra den Max dazu, 12. Die Regel muss in den Notizen stehen. Viele NAS-Videos dürften Kooperationen sein; das sagen wir nicht und wir zeigen auch keine Werbekennzeichnung.

### Nuki Keypad 2 NFC: vier Kanäle in 61 Sekunden

- Behauptung: Am 24.03.2026 gingen vier Videos zum Nuki Keypad 2 NFC innerhalb von 61 Sekunden online, als Erstes Flotomation um 10:00:00, Spiel und Zeug 32 Sekunden später.
- Zahlen: Flotomation 10:00:00 (Short), Spiel und Zeug 10:00:32 (erstes langes Video), technik inside 10:00:43, Techpool 10:01:01, alles Berliner Zeit, published_at auf die Sekunde. Den ersten Blick auf das Keypad mit NFC hatte technik inside schon am 06.09.2025 um 00:10 als Short von der IFA. Insgesamt 100 Titel mit "Nuki" in 15 Kanälen, 28.11.2017 bis 26.10.2026.
- SQL: `sql/03_nuki_rennen.sql`
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Ein Fotofinish zwischen zwei Leuten, die im Raum sitzen, und es zeigt, wie Sperrfristen funktionieren: alle warten auf dieselbe Sekunde.
- Folie: Rate-Moment. Erst die vier Kanal-Kacheln ohne Zeit, Frage "Wer war zuerst?", Klick: Zeitstrahl über 61 Sekunden mit den vier Punkten. Typ Schaufenster. Passt als Ergänzung zu `rennen`, sollte aber nicht direkt daneben stehen.
- Risiken: Der Erste ist ein Short, der Zweite das erste lange Video; das muss man so sagen. `gleichzeitig` zeigt schon "10 Kanäle in 44 Sekunden" (Community-Showcase 2024), das Motiv "alle in derselben Minute" ist also bekannt. Ein Titel ("Die bittere Wahrheit über Aliro") klingt kritisch; Titel nur zeigen, wenn alle vier gezeigt werden.

### Bei jedem neuen Nuki-Schloss seit 2021 war Spiel und Zeug zuerst online

- Behauptung: Bei allen vier Nuki-Schlossgenerationen seit 2021 hatte Spiel und Zeug das erste Video der 39 Kanäle draußen, und beim Keypad 2 NFC das erste lange.
- Zahlen: Smart Lock 3.0 Pro 04.11.2021 16:00 (Nächster: technik inside, 16.04.2022); 4. Generation 14.11.2023 12:00 (Nächster: smartrev, knapp 4 Stunden später); Smart Lock Ultra 12.11.2024 10:00 (Titel: "Erster Eindruck … nach 3 Wochen"; Nächster: Flotomation, 2 Stunden 49 Minuten später); Pro 5 / Go 11.03.2025 10:00 (Nächster: Flotomation, 2 Stunden 37 Minuten später); Keypad 2 NFC 24.03.2026 10:00:32 als erstes langes Video. Ausnahmen davor: Nuki 2.0 (2019) und Keypad 2.0 (2022) hatten andere zuerst.
- SQL: `sql/03_nuki_rennen.sql`
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Ein Hersteller, ein Kanal, fünf Starts in Folge. Spiel und Zeug sitzt im Raum, und Flotomation (auch da) ist zweimal Zweiter und beim Keypad 32 Sekunden vorn.
- Folie: Zusammenhang. Fünf Zeilen (Generation, Datum, Erster, Abstand zum Zweiten), oder als Pointe in den Notizen der Keypad-Folie.
- Risiken: Die Generationen sind von Hand über Titelmuster abgegrenzt (siehe Kopf der SQL-Datei); ein Video außerhalb der 39 Kanäle kann früher gewesen sein. "Zuerst" heißt nur: früheste published_at unter den 39.

### Shelly ist die Marke der Szene

- Behauptung: Shelly steht bei 28 der 39 Kanäle im Titel, öfter als jede andere Hardware-Marke, und im Raum bei 13 von 15.
- Zahlen: Shelly 28 Kanäle (22 mit langen Videos), 592 Videos, seit 02.09.2018; im Raum 13 von 15 (12 sicher; ohne Shelly-Titel im Raum: smarterkram, smart home & more). Dahinter Aqara, IKEA und Google je 25, SwitchBot 23, Apple, Philips Hue, Amazon und Sonoff je 21. Zum Vergleich Plattformen: Home Assistant 36, Matter 30, Zigbee 27. smartrev allein hat 262 der 592 Shelly-Titel, Aber Einfach 117. Nur Markennamen, keine Produktlinien (kein "Tradfri" für IKEA, kein "Echo" für Amazon).
- SQL: `sql/01_marken_titel.sql`
- LLM: keine LLM-Daten (Gegenprobe LLM-Produktmarken, source video: Shelly bei 35 Kanälen, hinter Home Assistant, Google, Apple und Amazon; nicht für die Folie).
- Warum es den Raum interessiert: Fast jeder hier hat schon einen Shelly-Titel gemacht; die Frage, ob Aqara oder IKEA vorne liegt, kann jeder raten.
- Folie: Rate-Moment. "Welche Marke stand bei den meisten von euch im Titel?" mit Aqara, IKEA, Shelly, SwitchBot. Klick: Balken je Marke, Zahl der Kanäle. Typ Zusammenhang. Lässt sich mit dem NAS-Kandidaten zu einer Folie mit zwei Stufen verbinden (Marke, dann Einzelgerät).
- Risiken: `sowie` hat den ersten Shelly-Titel in den Notizen, das ist kein Doppel, sollte aber nicht zweimal erzählt werden. Google ist breit (Google Home, Assistant, Pixel); wer das nicht will, nimmt nur Hersteller mit Smart-Home-Kerngeschäft.

### Wer neue Geräte zuerst im Titel hat: smartrev bei den News, haus:automation bei Home-Assistant-Hardware

- Behauptung: Von 23 Geräten, die viele von euch im Titel hatten, stand fast jedes vierte zuerst bei smartrev, und bei der Home-Assistant-Hardware (Voice PE, ZBT-2) war haus:automation am Starttag zuerst.
- Zahlen: smartrev zuerst bei 5 von 23 (Aqara FP2, FP300, Panel Hub S1 Plus, Home Assistant Green, SLZB-06), haus:automation bei 3 (Aqara FP400, Home Assistant Voice PE, ZBT-2), danach je 2 Aber Einfach, SmartHomeFox, Techpool. Starttage im Detail: ZBT-2 am 19.11.2025, haus:automation 21:00:04, smattex genau eine Stunde später. Aqara FP400: haus:automation zeigte ihn am 08.01.2026 als Short von der CES, am Verkaufsstart 16.09.2026 kamen smartrev um 12:05:09 und Flotomation um 12:10:15. Aqara U200 Lite am 17.06.2025: vier Kanäle an einem Tag, SmartHome yourself 10:00:36, SmarthomeAssistent 10:59:49, verdrahtet 16:00, technik inside 18:00. Zeitpunkt = published_at, aktueller Titel.
- SQL: `sql/04_geraete_rennen.sql`
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Es ist das Gegenstück zu `rennen` (Update-Videos) für Hardware, und die Sieger (smartrev, haus:automation, Flotomation, SmartHome yourself) sitzen im Raum.
- Folie: Zusammenhang, als zweite Hälfte von `rennen` oder als eigene Folie mit dem FP400-Zeitstrahl (CES im Januar, Fotofinish im September). Kein eigener Rate-Moment nötig, wenn die Keypad-Folie kommt.
- Risiken: smartrevs "zuerst" sind oft Wochen-News oder Vorschauen ("FP2?" 2022, ein Jahr vor Verkaufsstart), keine Tests; das ist die Pointe, muss aber so gesagt werden. Die Geräteliste ist handverlesen (alle Modelle mit mindestens 5 Kanälen plus einige Sperrfrist-Starts). Nur aktuelle Titel; ein später umbenanntes Video zählt mit seinem heutigen Titel.

### Deal-Preise: das Aqara U200 fiel von 270 € auf 149,99 €, der FP2 kostet im Angebot immer 57,99 €

- Behauptung: In euren Videos kostete das Smart Lock Aqara U200 im August 2024 noch 270 €, seit dem Black Friday 2025 wird es für 149,99 € empfohlen, und der FP2 tauchte in drei Deal-Videos zu genau 57,99 € auf.
- Zahlen (gesprochen, Transkripte): U200: technik inside 10.08.2024 270 €; T-Flow Smart Home 27.03.2025 "190 € statt sonst 270 €"; technik inside 26.05.2025 180 €; SmarthomeAssistent 20.06.2025 "meist um die 190 €"; simon42 07.10.2025 169,99 €; simon42 21.11.2025 149,99 €; T-Flow Smart Home 08.03.2026 "von 269 € auf 149 €"; simon42 23.06.2026 149,99 €. Das sind 44 % unter dem Startpreis. FP2: smartrev 11.10.2023 66 €; T-Flow Smart Home 27.03.2025 58 € ("42 % Rabatt"); simon42 07.10.2025 57,99 €, 10.03.2026 57,98 €, 23.06.2026 57,99 € (dazu "schon öfter für 42,49 €"). Kontexte ohne "Lite" (U200) bzw. ohne FP300/FP400 (FP2); jeder Treffer ist von Hand gelesen. Ausgeschlossen, weil der Betrag zu etwas anderem gehört: SmartHomeFox 09.10.2024 und 13.06.2025, smartrev 12.02.2025, SmarthomeAssistent 11.06.2025 (Aufpreis), SmartHütte 24.02.2026, Smart Home Nerd 24.05.2026, technik inside 11.05.2026 (Vergleich mehrerer Schlösser), Alles Automatisch 20.11.2025 (Rabattbetrag).
- SQL: `sql/08_preise.sql`
- LLM: keine LLM-Daten (das LLM-Feld priceEur ist zu dünn, siehe dead_ends.md).
- Warum es den Raum interessiert: Deal-Videos sind Geld; die 57,99 € kennt jeder, der Prime-Day-Listen macht, und simon42 und T-Flow Smart Home sitzen im Raum.
- Folie: Schaufenster. Eine Preisachse für das U200 mit den Punkten und Kanalnamen, darunter die drei 57,99-€-Etiketten des FP2. Als Rate-Moment möglich: "Was kostete das U200 zum Start, was am Black Friday?"
- Risiken: Auto-Untertitel verhören Zahlen; jeder Betrag ist deshalb im Kontext gelesen. Gesprochene Preise sind Angebots- oder Listenpreise eines Tages, keine Preisreihe des Handels. Nicht als "Händler senken Preise" verkaufen, sondern als "so klang der Preis in euren Videos".

### Alexa raus, Home Assistant rein

- Behauptung: 2017 stand in jedem achten langen Titel Alexa oder Echo, 2026 in weniger als einem von hundert, und seit 2021 steht Home Assistant öfter im Titel als Alexa.
- Zahlen: Anteil langer Videos mit "Alexa" oder "Echo" im aktuellen Titel: 2017 12,8 % (40 von 312), 2019 10,7 %, 2021 5,4 %, 2023 1,2 %, 2026 0,57 % (8 von 1.413, Stand 30.10.). Home Assistant: 2017 1,0 %, 2020 3,5 %, 2021 12,1 %, 2024 35,7 %, 2026 29,9 %. Kreuzung zwischen 2020 (Alexa 5,9 % gegen HA 3,5 %) und 2021 (5,4 % gegen 12,1 %). Aussteiger-Titel seit 2024, unter anderem "Tschüss Alexa!" (simon42, 04.10.2026) und "Mein Echo Show 15 ist Geschichte!" (Steuer dein Leben, 08.02.2026). LLM als Beiwerk: Anteil "kritisiert" bei Alexa-/Echo-Einträgen, Haiku 5.5, lange Videos ohne Live bis 60 Minuten: 5 % (2016 bis 2018, 94 Videos), 10 % (2019 bis 2021, 191 Videos), 9 % (2022 bis 2024, 99 Videos); 2025/26 nur 8 Videos, nicht verwendbar.
- SQL: `sql/06_alexa.sql`
- LLM: Titelanteile sind deterministisch. Die Stance-Zahlen nur innerhalb von claude-haiku-5-5; Haiku hat seit 2023 kaum lange Videos bekommen (DeepSeek hat die meisten), deshalb ist die Reihe nach 2022 dünn. Für die Folie nur die Titelanteile nehmen.
- Warum es den Raum interessiert: Die ganze Szene ist von der Sprachassistenten-Szene zur Home-Assistant-Szene geworden, und man sieht das Jahr, in dem es kippte.
- Folie: Zusammenhang. Zwei Linien (Alexa fällt, Home Assistant steigt), Kreuzung 2021 markiert, dazu ein Titel als Zitat.
- Risiken: Nahe an `ki` und an `sowie` (Home-Assistant-Anteil je Kanal in den Notizen); klären, dass es nicht doppelt läuft. Der Rückgang hängt auch daran, welche Kanäle wann dazukamen (viele Home-Assistant-Kanäle starteten nach 2020); je Kanal ist die Reihe zu dünn. Keine Wertung über Amazon.

### Die Harmony-Lücke: seit 2021 sucht die Szene eine neue Fernbedienung

- Behauptung: Die Logitech Harmony ist das eingestellte Produkt, das die meisten Kanäle erwähnen, und seit smartrevs "Harmony Fernbedienungen sind eingestellt?" vom April 2021 haben 8 Kanäle 13 Titel über einen Nachfolger gemacht.
- Zahlen: LLM status "discontinued" (source video/both): Harmony bei 7 Kanälen in 15 Videos, gleichauf mit Google/Nest (7 Kanäle, 10 Videos), vor Home Assistant Yellow/Blue (6). Titel (deterministisch): Harmony-Titel 2016 bis 2019 vor allem bei SmarthomeAssistent und haus:automation; nach dem 14.04.2021 13 Titel in 8 Kanälen über Harmony-Ersatz oder Universalfernbedienungen (SwitchBot Universal Remote bei 4 Kanälen, Remote Two, Haptique RS90, Astrion, SofaBaton X2), darunter "Remote Two - Harmony Ersatz in besser?" (smartrev 2023), "Ist das der Logitech Harmony Nachfolger?!" (Techpool 2024), zuletzt SofaBaton X2 (SmartHome yourself, 09.10.2026).
- SQL: `sql/07_eingestellt.sql`
- LLM: "discontinued" ist selten und modellabhängig (Haiku 5.5 0,91 % der Einträge, DeepSeek v4.1 0,53 %, DeepSeek v3.1 0,17 %); deshalb nur Kanäle zählen, keine Anteile über die Zeit. Die Nachfolger-Titel sind deterministisch.
- Warum es den Raum interessiert: Eine Produktlücke, die seit fünf Jahren Videos erzeugt, und ein Running Gag für uns: Unser eigenes Experiment heißt FERNBEDIENT.
- Folie: Schaufenster mit Selbstironie. Grabstein "Harmony 2004 bis 2021" (Jahr 2004 nur, wenn wir es belegen; sonst ohne), daneben die Nachfolger-Titel als Zeitstrahl. Kann als Überleitung zum Selbstexperiment dienen.
- Risiken: Der LLM-Status ist eine Lesart; die Harmony-Zählung ist aber klein und von Hand prüfbar (Liste in der SQL). Transkripte helfen nicht (siehe dead_ends.md). Logitech nicht verspotten.

### In Shorts wird empfohlen, in langen Videos abgewogen

- Behauptung: In Shorts kommen auf eine Kritik an einem Produkt fast 17 Empfehlungen, in langen Videos 6.
- Zahlen: Nur claude-haiku-5-5, Produkte mit source video/both. Shorts: 3.267 Videos, 6.735 Einträge, 49,2 % empfohlen, 3,0 % kritisiert, 16,7 : 1. Lange Videos ohne Live und bis 60 Minuten: 4.332 Videos, 16.179 Einträge, 39,0 % empfohlen, 6,3 % kritisiert, 6,2 : 1. Je Jahr: 2024 16,5 gegen 8,1; 2025 24,9 gegen 9,8; 2023 kein Unterschied (7,8 gegen 7,4). Bei gleicher Zahl von Produkten im Video haben Shorts seltener eine Kritik (1 Produkt: 3,8 % gegen 6,3 %; 3 Produkte: 9,1 % gegen 14,9 %). 9 von 13 Kanälen mit je mindestens 50 analysierten Shorts und langen Videos zeigen es.
- SQL: `sql/05_stance_shorts.sql`
- LLM: Ja. Abdeckung siehe oben; Vergleich nur innerhalb Haiku 5.5, weil DeepSeek viel öfter empfiehlt (v4.1: 11,5 : 1 in langen Videos). Haiku hat 97 % der Shorts, aber nur einen Teil der langen Videos, vor allem ältere; die Jahresreihe zeigt, dass der Abstand 2024 und 2025 trotzdem besteht.
- Warum es den Raum interessiert: Jeder hier macht beides und weiß, dass im Short kein Platz für "aber" ist. Das ist eine Formatbeobachtung, kein Urteil über jemanden.
- Folie: Zusammenhang. Zwei Waagen oder zwei Balken: Short 17 : 1, langes Video 6 : 1.
- Risiken: Die Stance ist die Lesart des Modells, ungeprüft. Auf der Folie nicht "Shorts sind Werbung" andeuten; keine Kanalnamen. 2023 trägt es nicht.

### Preise im Titel: von 0,25 € bis 40.000 €, beide Enden bei Spiel und Zeug

- Behauptung: 280 eurer Titel nennen einen Eurobetrag, und den kleinsten echten (0,25 €) wie den größten (40.000 €, ohne den Scherz-Short mit 99.999.970 €) hat Spiel und Zeug.
- Zahlen: 280 Titel in 28 Kanälen mit "<Zahl> €/Euro/EUR" im aktuellen Titel. Kleinster Betrag über 0 €: "Die 0,25 EURO Automation" (Spiel und Zeug, Short, 09.08.2023). Größter: "Ich habe 99.999.970 EUR gespart!" (Spiel und Zeug, Short, 25.07.2023, ein Scherz), danach "Fast 60.000 Euro: Ford Capri …" (Smartzeug, Short, 22.10.2026), "40.000€ Weihnachtsgeschenke" (Spiel und Zeug, 27.11.2025). Teuerstes einzelnes Smart-Home-Gerät im Titel: Mähroboter Lymow One Plus, 3.200 € (SmarthomeAssistent, 06.08.2026). Unser eigenes "Dieser 8€-Stecker schlägt alle!" liegt bei den Billigsten.
- SQL: `sql/08_preise.sql`
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Ein leichter Lacher über Titelgewohnheiten, mit zwei Anwesenden (Spiel und Zeug, Smartzeug) an der Spitze und uns am unteren Ende.
- Folie: Schaufenster, Preisleiter von unten nach oben; Rate-Moment möglich ("Welcher höchste Eurobetrag steht in einem eurer Titel?").
- Risiken: Ob der Ford Capri (60.000 €) zählt, ist Geschmackssache, er ist ein Auto und ein Short. "0 €"-Titel (drei Stück) sind keine Preise und sind ausgelassen. Der Anstieg 2026 (3,9 % der Titel gegen 1,1 % 2025) kommt zu 65 von 115 aus einem Kanal und taugt nicht als Szenetrend.
