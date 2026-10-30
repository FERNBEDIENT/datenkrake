# Marken über die Zeit: Kandidaten

Snapshot data/csv-2026-10-30b (Export 30.10.2026 17:08 UTC), nur die 39 Kiosk-Kanäle. Zeiten in Berliner Zeit.

**Was gezählt wird (für alle Marken gleich).** Eine „Werbezeile“ ist eine Zeile in irgendeiner gespeicherten Version der Videobeschreibung, die die Marke nennt und dazu entweder einen Creator-Code trägt (Code/Gutschein/Rabatt + Token aus Großbuchstaben oder Buchstaben mit Ziffern), ein Kennzeichnungswort (Werbung, Werbehinweis, Anzeige als Label, gesponsert, Sponsor, Kooperation, „in Zusammenarbeit mit“, „Dank … Unterstützung“) oder nur Leihgerät-Wörter (zur Verfügung gestellt, Testgerät). Arten: code > werbung > testgeraet. Reine Affiliate-Linklisten (Amazon-Link plus „Werbung“, Partnerlink-Hinweise) und Hashtags wie #unbezahltewerbung oder #werbungwegenmarkennennung zählen nicht. „Bezahlt“ heißt unten code oder werbung, ohne Leihgeräte. Gesprochene Werbung: Marke im Transkript höchstens 20 s neben „Sponsor“, „gesponsert“, „Werbung“, „wird unterstützt von“, „Rabattcode“ und Ähnlichem; das ist auf Segmentebene verrauscht, darum ist jeder benannte Fall von Hand gelesen. Definitionen in sql/_brands.py. Das LLM (analysis_llm_video) diente nur dazu, die Markenliste und Namensvarianten zu finden; es deckt 13.773 der 13.899 Videos der 39 ab, Uploads nach dem 30.10. fehlen.

Ablauf: sql/01_brand_reach.py schreibt sql/werbezeilen.csv, sql/03_spoken.py schreibt sql/gesprochen.csv, danach laufen 02, 04 bis 07. Die Ausgaben liegen als sql/*.out.txt daneben.

### Aqara-Welle zu den Prime Deal Days: 9 von 39 Kanälen in knapp drei Tagen

- Behauptung: Zu den Prime Deal Days im Oktober 2026 hatten 9 der 39 Kanäle innerhalb von 71 Stunden ein Video mit Aqara-Werbung, so breit war keine andere Marke je.
- Zahlen: 9 Kanäle zwischen Sa 4.10.2026 17:16 und Di 7.10.2026 15:49 (70,6 h). 7 davon mit Werbezeile in der Beschreibung innerhalb von 43 h (4.10. 23:10 bis 6.10. 18:23): T-Flow Smart Home, SmartHome yourself, simon42, Alles Automatisch, smartrev, Tristans Smartes Heim, haus:automation (4 davon mit Creator-Code, z. B. TFLOW5, HAUSAUTO5). 2 weitere nur gesprochen: Techpool („Video wird unterstützt von Aqara“), Alex Kly („technisch ist es hier Werbung“; Beschreibung beginnt mit „Werbung:“, nennt Aqara aber nicht in derselben Zeile). Zweitbreiteste Welle irgendeiner Marke in 7 Tagen, nur Beschreibung, ohne Leihgeräte: 3 Kanäle (EcoFlow 29.3.–4.4.2026, Shelly 5.–11.7.2026). Mit gesprochenen Treffern dazugenommen: 4 (SwitchBot, Oktober 2024, nicht von Hand geprüft). Im Prime-Deal-Days-Fenster 2026 (29.9.–7.10.) haben 8 von 43 langen Videos eine bezahlte Werbezeile (18,6 %), mehr als in jedem anderen von 8 Sale-Fenstern seit 2024. Alter Lauf (LLM-Teilmenge): 6 Kanäle.
- SQL: sql/02_waves.py (Wellen und Detailliste), sql/03_spoken.py (gesprochen), sql/06_seasons.py (Sale-Fenster), Grundlage sql/01_brand_reach.py.
- LLM: Zählung ohne LLM-Daten. Gegenprobe: alle 7 Beschreibungs-Treffer hat auch das LLM als Aqara-Sponsor markiert (7 von 7; LLM-Abdeckung 13.773 von 13.899 Videos, bis 30.10.).
- Warum es den Raum interessiert: Viele im Saal waren Teil dieser Welle und wissen vermutlich nicht, wie viele andere am selben Wochenende dasselbe gemacht haben. Das ist der Moment, in dem die Szene von außen wie ein Netzwerk aussieht.
- Folie: Rate-Moment. Frage: „Prime Deal Days, Oktober 2026. Bei wie vielen von euch 39 Kanälen lief in diesen drei Tagen Aqara?“ Auflösung: Zeitstrahl 4.–7.10. mit 9 Punkten, ein Punkt pro Kanal zur Upload-Minute; daneben klein „nächstgrößte Welle einer anderen Marke: 3“. Schaufenster plus Zusammenhang.
- Risiken: Zwei weitere Kanäle hatten in denselben Tagen ein Video mit Aqara im Titel (Jan Pörtner am 4.10., Smart-Live am 5.10.); ob das zur Aktion gehört, sagen die Daten nicht. Auf keinen Fall als „fehlende Kennzeichnung“ darstellen, einfach nicht mitzählen. Die Regel ist zeilenbasiert, Kanäle mit Hinweis im Kopf eines Blocks fallen durch; die 9 sind von Hand bestätigt. Kanalnamen auf der Folie nur, wenn alle 9 einverstanden sind, sonst nur Punkte.

### SwitchBot 2021: dasselbe Code-Schema bei drei Kanälen in 13 Tagen

- Behauptung: Der erste Creator-Code einer Marke bei mehreren Kanälen kam von SwitchBot im Spätsommer 2021, nach demselben Muster „10 + Kanalname“, und zu Black Friday 2021 teilten sich zwei Kanäle sogar denselben Code.
- Zahlen: 10Florian (SmarthomeAssistent, 25.8.2021), 10smartlivenet (Smart-Live, 27.8.2021), 10Verdrahtet (verdrahtet, 7.9.2021), jeweils 10 %. Black Friday 2021: Code 82021BFDE mit 35 % bei smartrev (21., 24., 28.11.2021) und verdrahtet (22.11.2021). Smart-Live nutzt 10smartlivenet in 15 Videobeschreibungen vom 27.8.2021 bis 10.6.2025. SwitchBot hat bezahlte Werbezeilen bei 11 der 39 Kanäle (mit Leihgeräten 15), in jedem Jahr 2021 bis 2026 (Kanäle pro Jahr 4, 1, 2, 3, 5, 4). SwitchBot-Codes stehen insgesamt bei 7 Kanälen. Die nächste Marke mit Codes bei zwei Kanälen kam erst im Januar 2024 (Nuki), zweieinhalb Jahre später.
- SQL: sql/08_verify.sql (Code-Zeilen), sql/05_first_movers.py (Reihenfolge, Kanäle pro Jahr), sql/01_brand_reach.py.
- LLM: keine LLM-Daten (LLM nur zur Markenauswahl).
- Warum es den Raum interessiert: Ein Blick in die Anfänge der Szene-Werbung: das erste Mal, dass eine Marke gleichzeitig auf mehrere von ihnen zuging. Wer 2021 dabei war, erkennt seinen Code wieder.
- Folie: Schaufenster, drei Code-Kärtchen nebeneinander (10Florian, 10smartlivenet, 10Verdrahtet) mit Datum, darunter der geteilte Black-Friday-Code. Geht als Rate-Moment: „Welche Marke hat als erste vielen von euch einen eigenen Code gegeben?“
- Risiken: Beschreibungen sind erst seit 2026 gespeichert, ein Code kann später ergänzt worden sein; dass die Codes nur in Videos von 2021/22 stehen (bei Smart-Live bis 2025), spricht gegen nachträgliches Einfügen. Codes auf einer Folie zeigen nur mit Einverständnis der drei Kanäle; „10Florian“ trägt einen Vornamen.

### sevdesk und Spiel und Zeug: sechs Jahre, jedes Jahr ein neuer Code

- Behauptung: Die längste bezahlte Partnerschaft im Raum ist Spiel und Zeug mit sevdesk: seit Dezember 2020 in jedem Jahr, und der Code zählt mit (SUZ2021 bis SUZ2026).
- Zahlen: 30 Videos mit sevdesk-Werbezeile vom 26.12.2020 bis 13.10.2026, in allen 7 Kalenderjahren (1, 4, 6, 3, 4, 6, 6 Videos). Die Jahreszahl im Code stimmt in allen 47 gespeicherten Beschreibungsversionen mit dem Veröffentlichungsjahr überein. Rabatt in der Zeile: 2024 50 %, 2025 50/60/70 %, 2026 60/70 %. Gesprochen: In allen 5 Videos mit sevdesk-Kapitelmarke und Transkript fällt in den 60 s nach der Marke „Buchhaltung“, in 2 davon „Sponsor“. Unter allen Paaren aus Kanal und Marke ohne Leihgeräte ist das die längste Spanne (5,8 Jahre).
- SQL: sql/04_partnerships.py (Spannen, Codes, Versionen), sql/08_verify.sql (Transkript an der Kapitelmarke).
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Langfristige Partner sind das, wovon alle träumen; hier ist einer, der seit sechs Jahren hält, ausgerechnet keine Smart-Home-Marke, sondern Buchhaltungssoftware.
- Folie: Schaufenster: sechs Code-Kacheln SUZ2021 bis SUZ2026 als Zeitleiste, darunter der Rabatt, der von 50 auf 70 % steigt. Kurzer Lacher: „Die Jahreszahl im Code ist zuverlässiger als jede Versionsverwaltung.“
- Risiken: Die Spracherkennung schreibt den Markennamen falsch, darum ist „gesprochen“ nur über die Kapitelmarke und das Wort „Buchhaltung“ belegt. Nur 14 der 30 Videos haben ein Transkript. Spiel und Zeug fragen, ob der Code auf die Folie darf.

### HelloFresh bei Spiel und Zeug: 12 Videos, 12 verschiedene Codes

- Behauptung: Spiel und Zeug hat HelloFresh in 12 Videos beworben und dafür 12 verschiedene Codes benutzt, von SPIELUNDZEUG bis HFSPIELUNDZEUGX120.
- Zahlen: 12 Videos vom 29.9.2022 bis 17.1.2026, 12 verschiedene Codes (u. a. SPIELUNDZEUG90, SPIELZEUG03, FRESHSPIELUNDZEUG, HELLOXSPIELUNDZEUG120); der Rabatt in der Zeile steigt von 90 € (2022) auf 120 € (ab August 2024). Gesprochen: in allen 9 Videos mit Transkript fällt HelloFresh höchstens 20 s neben einem Sponsor-Wort (z. B. „heutiger Sponsor“, „mit dem Code“).
- SQL: sql/04_partnerships.py (Abschnitt HelloFresh), sql/03_spoken.py.
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Jeder Creator kennt die Mail mit dem neuen Code für die nächste Kampagne. Hier sieht man, wie das über vier Jahre aussieht.
- Folie: Schaufenster, die 12 Codes untereinander, wachsend wie ein Stammbaum; Pointe auf dem längsten (HELLOXSPIELUNDZEUG120, 21 Zeichen).
- Risiken: Nichts davon ist eine Kritik, aber es zeigt einen einzelnen Kanal; vorher fragen. Nicht Smart Home, kann vom Kapitelthema ablenken.

### Aqara verdoppelt sich: 3, 5, 10 Kanäle pro Jahr

- Behauptung: Aqara ist die Marke mit den meisten Werbepartnern im Raum, und 2026 hatte sie doppelt so viele wie 2025.
- Zahlen: Kanäle mit bezahlter Aqara-Werbezeile: 2024: 3, 2025: 5, 2026 (bis 30.10.): 10; insgesamt 12 der 39 Kanäle (mit Leihgeräten 13). Danach SwitchBot 11, Ugreen 8, EcoFlow, Reolink, Flexispot, Zendure je 7. 90 Marken haben irgendwo eine Werbezeile, 29 davon nur bei einem Kanal; 31 der 39 Kanäle haben mindestens eine.
- SQL: sql/05_first_movers.py, sql/01_brand_reach.py.
- LLM: keine LLM-Daten für die Zählung. Zum Vergleich der breiteren LLM-Lesart (Sponsor inkl. Affiliate und Leihgerät, alle Modelle): Aqara 18, SwitchBot 21 Kanäle.
- Warum es den Raum interessiert: Wer mit Aqara arbeitet, ist nicht allein; wer nicht, sieht, wohin das Geld der Branche gerade fließt.
- Folie: Zusammenhang: drei Balken 2024/2025/2026 für Aqara, daneben grau die nächsten Marken. Passt als Überleitung zur Welle (erst Wachstum, dann der eine Oktobertag).
- Risiken: Zeilenregel mit Rauschen; die 10 Zeilen von 2026 in sql/05_first_movers.out.txt vor der Folie alle lesen (die frühesten Fehltreffer wie ein Briefkasten-Witz mit „nur Werbung“ sind schon ausgeschlossen). 2026 ist noch nicht vorbei, die Zahl kann nur steigen.

### 2026 trägt jedes zehnte lange Video eine Werbezeile, 2024 jedes fünfundzwanzigste

- Behauptung: Der Anteil langer Videos mit gekennzeichneter Werbung oder Creator-Code in der Beschreibung hat sich von 2024 auf 2026 mehr als verdoppelt.
- Zahlen: Lange Videos, jeweils Januar bis Oktober, mit bezahlter Werbezeile: 2024 46 von 1.136 (4,0 %), 2025 90 von 1.459 (6,2 %), 2026 141 von 1.405 (10,0 %). Kanäle mit mindestens einem solchen Video: 14, 21, 23 von 39. Ohne den größten Einzelbeitrag: 3,3 %, 5,2 %, 7,8 %. Kein Monat seit 2024 lag höher als Oktober 2026 (15,8 %).
- SQL: sql/07_trend.py, Monate in sql/06_seasons.py.
- LLM: Gegenprobe nur innerhalb claude-haiku-5-5 (lange Videos Jan–Okt mit einer Nicht-Händler-Marke in description.sponsors oder adSegments): 35,7 % (n 415), 37,9 % (n 451), 40,5 % (n 689). Die Richtung stimmt, der Sprung ist dort viel kleiner, weil das LLM auch Affiliate-Links als Sponsor zählt.
- Warum es den Raum interessiert: Es beschreibt die Szene als Ganzes: Werbung ist in zwei Jahren vom Ausnahme- zum Normalfall geworden, oder es wird deutlicher gekennzeichnet. Beides ist ein Gesprächsthema für den Abend.
- Folie: Zusammenhang, eine Linie über 34 Monate; Rate-Moment möglich: „Wie viele eurer langen Videos 2026 haben Werbung in der Beschreibung?“
- Risiken: Die Zahl misst Kennzeichnung in der Beschreibung, nicht Deals; bessere Kennzeichnung allein würde denselben Anstieg erzeugen, das auf der Folie so sagen. Keine Aufschlüsselung nach Kanälen zeigen (das wäre ein Ranking). Alte Beschreibungen können nachträglich gekürzt worden sein.

### SmarthomeAssistent bedankt sich seit 2019 jedes Jahr bei Roborock

- Behauptung: Die treueste Marke im Datensatz ist ein Saugroboter-Hersteller: SmarthomeAssistent bedankt sich in 146 Videos bei Roborock für das Testgerät, in jedem Jahr seit 2019.
- Zahlen: Roborock 146 Videos vom 13.5.2019 bis 17.10.2026 (pro Jahr 11, 9, 6, 12, 25, 13, 26, 44), Dreame 137, Ecovacs 85, Mova 72, Tineco 70, Dyson 47. Insgesamt danken 758 Beschreibungen des Kanals 47 Marken für ein Testgerät, vom 28.11.2017 bis 29.10.2026; der Kanal hat 1.296 lange Videos.
- SQL: sql/04_partnerships.py (Abschnitt SmarthomeAssistent und Paar-Tabelle).
- LLM: keine LLM-Daten.
- Warum es den Raum interessiert: Leihgeräte sind die stille Währung der Szene, und hier sieht man, wie ein ganzer Kanal darauf gebaut ist. Saugroboter-Marken tauchen sonst kaum auf.
- Folie: Schaufenster: eine Zeile pro Marke, ein Punkt pro Dankeszeile über die Jahre; Roborock als dichtester Strich.
- Risiken: Leihgeräte sind keine bezahlte Werbung, so benennen. Es ist ein Standardsatz der Beschreibung („An dieser Stelle möchte ich mich auch bei … bedanken“), also sagt die Zahl etwas über die Testfrequenz, nicht über einen Vertrag. Nur Marken aus unserer Liste gezählt, die 758 sind eine Untergrenze. Ist SmarthomeAssistent nicht im Raum, nur als Zusammenhang nennen.
