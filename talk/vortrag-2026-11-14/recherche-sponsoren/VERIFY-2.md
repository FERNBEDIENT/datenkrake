# Verifikation 2: sieben Kandidaten fürs Geld-Kapitel (K09 bis K15)

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026, 17:08 UTC), nur die 39 Kiosk-Kanäle (`ch`/`v` aus dem Prelude, alle anderen Tabellen über `v` gejoint). Eigene Abfragen in `verify-2/sql/`, jede mit dem Aufruf in der ersten Zeile, alle vom Repo-Root. Kein LLM-Lauf. „Im Raum“ = `present: true` in `deck/data/anwesend.json` ohne FERNBEDIENT (15 Kanäle, 2 davon unsicher).

| ID | Kurztitel | Urteil | Warum, in einer Zeile |
|---|---|---|---|
| K09 | Aqara-Welle zu den Prime Deal Days | CONFIRMED (Wortlaut „Aqara-Werbung“ ersetzen) | Eigene Regel findet dieselben 9 Kanäle in 70,6 h; nächstbreiteste Marke 4 Kanäle in 7 Tagen. Ein zehnter Kanal hängt an der Zählregel. |
| K10 | DXP4800 Plus gleichauf mit dem FP2 | CONFIRMED | 11 und 11 Kanäle exakt nachgezählt; eigene N-Gramm-Suche über alle Titelfassungen findet kein Einzelgerät über 11. Gleichstand nur mit Shorts und nur ohne DXP4800 Pro/GT. |
| K11 | Nuki Keypad 2 NFC: vier Kanäle in 61 s | CONFIRMED (ohne „Wer war zuerst?“) | Zeiten auf die Sekunde bestätigt; die Reihenfolge innerhalb der Minute macht YouTubes Zeitplaner (geplante Videos gehen 0 bis 60 s nach der Zielzeit online). |
| K12 | Die Harmony-Lücke | PLAUSIBLE | Nachfolger-Titel halten (13 aktuelle Titel / 14 mit allen Fassungen, 8 Kanäle); „meisterwähntes eingestelltes Produkt“ hält nicht: LLM-Gleichstand mit Google/Nest, und das LLM markiert die Harmony schon in Videos von 2017 als eingestellt. |
| K13 | sevDesk: Schreibweisen und Partnerschaft | CONFIRMED mit korrigierten Zahlen | 0-mal richtig hält; 27 Schreibweisen in automatischen Untertiteln (ein Video hat eine eigene Untertitelspur). Partnerschaft beginnt nicht im Dezember 2020, sondern spätestens im Januar 2020 (gesprochene Ansage), 58 statt 30 Werbevideos. |
| K14 | Akara, Dreamy, Naval | CONFIRMED mit korrigiertem Wortlaut | Aqara/Dreame/Narwal fast immer falsch (98,9 / 99,9 / 99 %), aber „zu 99 % Akara“ stimmt nicht (95 % Akara) und „fast nie richtig“ stimmt nicht für SwitchBot (56 % richtig) und Roborock (48 %). Rohbock/Robocup sind fast nur ein Kanal. |
| K15 | Kommentare lieben Open Source | PLAUSIBLE | Richtung robust (innerhalb desselben Videos, in 23 von 24 Kanälen, beide Modellfamilien); „Top 5 alle Open Source“ hängt an den Schwellen: FHEM ist zu 87 % ein Kanal, mit strengeren Schwellen rückt Roborock auf Platz 3. |

---

## K09 Aqara-Welle zu den Prime Deal Days

**Neu gerechnet, eigene Regel** (`k09_brand_waves.sql`, `k09_brand_waves_spoken.sql`): 55 Marken mit eigenen Regexen. Beschreibungszeile zählt, wenn sie die Marke nennt und einen Code trägt (`Code`/`Gutschein` + Token aus Großbuchstaben/Ziffern) oder ein Kennzeichnungswort ohne Affiliate-Marker (amzn, amazon.de/, link.amazon, Provision, Partnerlink, `(*)`, Stern am Zeilenende). Gesprochen: Marke (inkl. „Akara“, „Switchboard“, „Dreamy“) höchstens 20 s neben Sponsor/gesponsert/unterstützt von/Werbung/Rabattcode/„zur Verfügung gestellt“. Fenster je Marke: höchste Zahl verschiedener Kanäle in 71 h und in 7 Tagen.

| | Behauptet | Eigene Regel | Forscher-Ausgabe (02_waves.out.txt) |
|---|---|---|---|
| Aqara, nur Beschreibung | 7 Kanäle, 4.10. 23:10 bis 6.10. 18:23 | 7, dieselben 7 Videos | 7 |
| Aqara, Beschreibung oder gesprochen | 9 Kanäle in 71 h | 9 in 71 h, dieselben 9 | 9 |
| Zeitspanne | 4.10. 17:16 bis 7.10. 15:49 (70,6 h) | 17:16:16 bis 15:49:38 = 70 h 33 min | gleich |
| Nächste Marke, nur Beschreibung, 7 Tage | 3 (EcoFlow, Shelly) | 3 (Shelly, EcoFlow); in 71 h nur 2 | gleich |
| Nächste Marke, mit gesprochen | 4 (SwitchBot, Okt. 2024) | 4 in 7 Tagen (SwitchBot 23.–27.10.2024), 3 in 71 h | gleich |
| Lange Videos im Fenster 29.9.–7.10.2026 | 43, davon 8 mit bezahlter Zeile | 43, davon 7 (nur 55 Marken) | – |

**Von Hand gelesen** (`k09_aqara_window.sql`, `k09_aqara_more*.sql`), alle 9:
- T-Flow 4.10. 23:10: „(Werbung) … PRIME DEAL DAYS bei Aqara … 5% mit TFLOW5“, gesprochen „mit meinem Code“.
- SmartHome yourself 6.10. 07:30: „Werbung | In diesem Video zeige ich dir die Aqara Geräte …“.
- simon42 6.10. 10:00: „Aqara-Gutscheincode SIMONPBDD“, Beschreibung beginnt mit „(Werbung)“.
- Alles Automatisch 6.10. 11:16: Aqara-Codes PETC1DEAL5, THSENSOR5, Aqara-Türklingel als Gewinn, „Die drei Aqara-Links oben sind Aqaras eigene Links“. Das Wort „Werbung“ fällt in der Beschreibung nicht; gezählt wird es über die Aqara-Codes.
- smartrev 6.10. 12:05: „#########Aqara bei Amazon - Werbung###########“, Titel „Prime Action mit Aqara“.
- Tristan 6.10. 16:10: „Werbung | Dieses Video entstand in Kooperation mit Aqara.“
- haus:automation 6.10. 18:23: „(Werbung) Aqara Prime Deal Days“, gesprochen „kommen wir zum Sponsor des heutigen [Videos] … Prime Deal Days … mit meinem Code“.
- Techpool 4.10. 17:16 (Daely-Calendar-Video): gesprochen „Dieses Video wird unterstützt von Akara“, Beschreibung „Hier findest du die Aqara Produkte und spare bei den Prime Day Deals“.
- Alex Kly 7.10. 15:49: gesprochen „Akara hat zugestimmt, technisch ist es hier Werbung“, Beschreibung „Werbung: … FP 400 aktuell im Prime Sale“.

7 der 9 sind im Raum (Alex Kly, haus:automation, simon42, SmartHome yourself, smartrev, T-Flow, Tristan); Alles Automatisch und Techpool nicht. Das LLM nennt Aqara in allen 9 als Sponsor, Anzeige oder Rabatt (`k09_llm_crosscheck.sql`, 3 Haiku-, 6 DeepSeek-Zeilen); die Zählung selbst nutzt keine LLM-Daten.

**Brechversuche:**
- Zählregel: Jan Pörtner (4.10. 20:12, FP400-Video) hat einen Block „Werbung*:“ über Aqara-Affiliatelinks plus einen Link auf Aqaras Sale-Seite, aber keine gesprochene Ansage. Das ist dieselbe Art Zeile wie Alex Klys Beschreibung, die nur über das Gesprochene zählt. Mit einer Block-Regel wären es 10. Smart-Live (5.10., Aqara G5 Pro) hat nur `(*)`-Affiliatelinks und kein Transkript: zählt in keiner Regel. „9“ ist also die Zahl mit ausdrücklichem Hinweis oder Code, keine Obergrenze.
- „Werbung“ ist bei Alles Automatisch und simon42 ein Deal-Video mit Aqara-Code, kein reines Aqara-Video. Darum auf der Folie nicht „Aqara-Werbung“, sondern „Aqara-Code, Werbehinweis oder Sponsor-Ansage“.
- Andere Marke breiter? SwitchBot Okt. 2024 von Hand: flotomation („markiere ich als Werbung“, „Kooperation“), verdrahtet („Kooperationspartner SwitchBot“), SmartHome yourself nur Leihgerät, Smart-Live nur Rabattcode-Gerede. Echte Welle also 2 bis 4. Abstand zu 9 hält unter jeder Regel.
- Ohne den größten Kanal: jeder Kanal trägt genau ein Video bei, ohne einen beliebigen bleiben 8.

**Folie (Vorschlag):** „Prime Deal Days, Oktober 2026: Bei 9 von euch 39 Kanälen lief innerhalb von 71 Stunden ein Video mit Aqara-Code, Werbehinweis oder Sponsor-Ansage. Keine andere Marke kam je auf mehr als 4 Kanäle in einer Woche.“

**[Methode]:** Aqara in einer Beschreibungszeile mit Werbehinweis oder Rabattcode, oder gesprochen bis 20 s neben „Werbung“, „unterstützt von“, „Sponsor“ u. ä.; reine Affiliate-Linklisten zählen nicht (ein weiterer Kanal hatte „Werbung*“ über Aqara-Affiliatelinks). Upload 4.10. 17:16 bis 7.10. 15:49. Ohne LLM. Kanalnamen nur mit Einverständnis.

---

## K10 DXP4800 Plus gleichauf mit dem FP2

**Neu gerechnet** (`k10_models.sql`, `k10_titles.sql`): eigene Modellregexe über alle Titelfassungen (`video_titles` plus aktueller Titel), Sonderzeichen zu Leerzeichen.

| | Behauptet | Eigene Zählung |
|---|---|---|
| UGREEN DXP4800 Plus | 11 Kanäle (10 lang), 13 Videos, 07.05.2024–29.08.2026 | 11 (10), 13, gleiche Daten |
| Aqara FP2 | 11 Kanäle, 26 Videos, 27.07.2022–20.10.2026 | 11 (11 lang), 26, gleich |
| Im Raum | NAS 8 von 15 (6 sicher), FP2 8 (alle sicher) | 8/6 und 8/8 |
| DXP4800 jede Variante (Plus, Pro, GT) | 12 | 12 |

**Gegen versteckte Konkurrenz** (`k10_ngrams.sql`): alle 1- bis 3-Wort-Folgen mit Ziffer auf mindestens 10 Kanälen gelistet, dazu markengeführte Wortfolgen ohne Ziffer auf mindestens 9 Kanälen. Über 11 liegen nur Familien oder Bauteile: ESP32 13, „switchbot lock“ 17 (Lock, Pro, Ultra), „3em“ 11 (3EM, Pro 3EM, 3EM-63), „ugreen nas“ 13. Einzelgeräte dahinter: SwitchBot Lock Ultra 10, Reolink Altas 10, Shelly Plug S 10 (8 lang; von den Forschern nicht gelistet), Aqara G5 (Pro) 10, Shelly Wall Display 9, Nuki Keypad 2 9, HA Voice PE 9, SwitchBot Keypad Vision 9. Raspberry Pi 5 nur 5, Pi 4 7, Home Assistant Green 8.

**Von Hand gelesen:** alle 13 NAS-Titel und alle 26 FP2-Titel. Alle NAS-Titel handeln vom Gerät (haus:automation als Vergleich DH4300 Plus vs. DXP4800 Plus, smart home & more zusammen mit dem DXP8800 Plus). Beim FP2 sind einige Nennungen Nebensache: smartrev hat 9 FP2-Titel, mehrere davon News-Sammeltitel; simon42 „57€ für den FP2?!“ ist ein Deal-Video; SmartHome yourself „Präziser als FP2?“ ist ein FP400-Test.

**Brechversuche:** Nur lange Videos: FP2 11, NAS 10, dann führt der FP2 allein. Mit DXP4800 Pro/GT: NAS 12, dann führt das NAS allein. Ohne smartrev (größter FP2-Kanal) 10 zu 11. Der Gleichstand ist also genau unter der genannten Regel richtig, nicht darüber hinaus. Keine LLM-Daten.

**Folie:** „Welches einzelne Gerät hatten die meisten von euch im Titel? Das UGREEN DXP4800 Plus und Aqaras FP2, je bei 11 von 39 Kanälen.“

**[Methode]:** Alle Titelfassungen inkl. A/B-Titel und Shorts; nur das genaue Modell (DXP4800 Plus ohne Pro/GT, mit allen DXP4800-Varianten wären es 12). Nur lange Videos: FP2 11, NAS 10. Produktfamilien (Raspberry Pi, FRITZ!Box, ESP32) zählen nicht.

---

## K11 Nuki Keypad 2 NFC: vier Kanäle in 61 Sekunden

**Neu gerechnet** (`k11_nuki.sql`): alle Videos der 39 vom 23. bis 25.03.2026 mit Nuki/Keypad/NFC in irgendeiner Titelfassung oder Nuki in der Beschreibung.

| Kanal | Berlin | Format | Titel (gekürzt) |
|---|---|---|---|
| Flotomation | 24.03. 10:00:00 | Short | Das neue Nuki Keypad 2 NFC! |
| Spiel und Zeug | 10:00:32 | lang | Nuki Keypad 2 NFC: Aliro ist an der Tür |
| technik inside | 10:00:43 | lang | Bevor du das Nuki Keypad 2 NFC kaufst … |
| Techpool | 10:01:01 | lang | Es werde Home Key! Nuki Keypad 2 NFC … |

Alles wie behauptet, keine weiteren Titelfassungen. technik insides IFA-Short „Das neue NUKI Keypad mit NFC ist endlich da!“ am 06.09.2025 00:10 bestätigt. 100 Titel mit „Nuki“ in 15 Kanälen, 28.11.2017 bis 26.10.2026 bestätigt (mit allen Titelfassungen gleich). Flotomation und Spiel und Zeug sind im Raum.

**Brechversuche:**
- Was die Sekunden bedeuten (`k11_seconds.sql`): Von den langen Videos seit 2025, die zur vollen oder halben Stunde erscheinen, liegen 123 genau auf :00 und 1.396 bei :01 bis :59. Spiel und Zeug veröffentlicht zur vollen Stunde im Median 27 s danach (0 bis 59 s), technik inside 23 s, Techpool 32,5 s, Flotomations Shorts 20 s. Alle vier haben sehr wahrscheinlich 10:00 eingestellt; wer in der Minute vorne liegt, entscheidet YouTube. Ein „Wer war zuerst?“-Rätsel wäre ein Würfelspiel.
- Außerhalb der 39 (`k11_outside.sql`): ein weiterer, nicht im Kiosk gezeigter Kanal veröffentlichte um 10:00:38. Unter den 39 bleibt es bei vier.
- `uploaded_at` ist in jeder Zeile gleich `published_at`, also keine zweite Quelle für die Zeit. Keine LLM-Daten.

**Folie:** „24. März 2026, 10 Uhr: vier Kanäle, ein Gerät. Alle vier Videos zum Nuki Keypad 2 NFC waren innerhalb von 61 Sekunden online.“ Danach der Zeitstrahl mit den vier Punkten, ohne Siegerehrung.

**[Methode]:** Veröffentlichungszeit laut YouTube auf die Sekunde. Geplante Videos gehen 0 bis 60 s nach der eingestellten Zeit online; die Reihenfolge innerhalb der Minute legt YouTube fest, nicht die Creator.

---

## K12 Die Harmony-Lücke

**Neu gerechnet** (`k12_harmony.sql`): alle Titelfassungen mit Harmony, Universalfernbedienung/Universal Remote, Remote Two/3, SofaBaton, Haptique, Astrion, Broadlink, IR-Blaster und „Fernbedienung“ gelistet und gelesen; LLM-Status „discontinued“ je Modell.

| | Behauptet | Nachgerechnet |
|---|---|---|
| Stichtitel smartrev | „Harmony Fernbedienungen sind eingestellt?“, April 2021 | 14.04.2021, „News KW15: … / Harmony Fernbedienungen sind eingestellt?“ |
| Titel über Ersatz/Universalfernbedienungen danach | 13 Titel, 8 Kanäle | 13 aktuelle Titel, 8 Kanäle; mit allen Titelfassungen 14 Videos (simon42 und SmartHome yourself nennen „Astrion“ nur in einer A/B-Fassung) |
| davon mit „Harmony“ im Titel | – | 4 Titel in 3 Kanälen (Smart-Live 2021, smartrev 2023 und 2024, Techpool 2024) |
| LLM „discontinued“ Harmony | 7 Kanäle, 15 Videos | 7 / 15 (alle Modelle); nur Haiku 5.5: 6 / 10 |
| LLM „discontinued“ Google/Nest | 7 Kanäle, 10 Videos | 7 / 10; nur Haiku 5.5: 5 / 8 |

**Von Hand gelesen:** alle 14 Nachfolger-Videos handeln von Universalfernbedienungen oder IR-Hubs (SwitchBot Hub Mini als „Harmony Hub Alternative?“, Remote Two „Harmony Ersatz in besser?“, SwitchBot Universal Remote bei 4 Kanälen, Haptique RS90, Sanytron Astrion, SofaBaton X2). Im Raum davon: smartrev, simon42, SmartHome yourself.

**Brechversuche, erster Satzteil („das eingestellte Produkt, das die meisten Kanäle erwähnen“):**
- Über alle Modelle Gleichstand 7 zu 7 mit Google/Nest, also nicht „die meisten“.
- Google/Nest ist ein Sammelbecken aus Einzelstücken (Chromecast Audio, Nest Protect, Google Domains, AdSense, Pixel 7 Pro), jeweils 1 Kanal. Als Familie zusammengezählt ist die Konkurrenz konstruiert.
- Das LLM setzt den Status aus heutigem Wissen: Es markiert die Harmony als eingestellt in smarthomeassistents Video vom 14.06.2017 und in smartrevs Video von 2019, als sie noch verkauft wurde. Der Status sagt also nicht, dass die Creator über das Aus geredet haben.
- Dieser Teil ist für eine Folie nicht tragfähig. Der Titel-Teil ist deterministisch und hält.

**Folie:** „April 2021: smartrev fragt ‚Harmony Fernbedienungen sind eingestellt?‘ Seitdem haben 8 Kanäle 14 Videos über Universalfernbedienungen gemacht, 4 davon mit ‚Harmony‘ im Titel.“

**[Methode]:** Titel aller Fassungen nach dem 14.04.2021 mit Harmony, Universal Remote/Universalfernbedienung, Remote Two, SofaBaton, Haptique oder Astrion, von Hand gelesen (nur aktuelle Titel: 13). Ohne LLM-Daten.

---

## K13 sevDesk und Spiel und Zeug

### Was die vier Zahlen zählen

| Zahl | Was sie zählt | Nachgerechnet |
|---|---|---|
| 290 Videos | sevDesk irgendwo in einer Beschreibungsfassung. 271 davon tragen die Fußzeile „Meine Buchhaltungssoftware: zeug.cool/sevdesk“ (13.06.2020–01.03.2025). Das ist keine Werbezählung. | 290, alle Spiel und Zeug, 28.11.2019–13.10.2026 (`k13_sevdesk_desc.sql`) |
| 30 Videos ab 26.12.2020 | Zeilenregel der Forscher: sevDesk und Code oder Kennzeichnungswort in derselben Zeile (29 mit SUZ-Code, 1 Kapitel „08:03 Sponsor: sevDesk“). Unterzählt, weil der Code oft in der Folgezeile steht („6 Monate kostenlos mit dem Code SUZ2021“) und die frühen „sevDesk kostenlos testen“-Zeilen kein Kennzeichnungswort haben. | 30, Jahre 1/4/6/3/4/6/6 bestätigt |
| 25 Videos ab 18.01.2020 | gesprochene (verhörte) sevDesk-Nennung im Transkript, 123 der 290 haben eines | 25 mit allen Spuren, 24 nur automatische Untertitel |
| eigene Blockregel | Beschreibungsfassung nennt sevDesk und hat SUZ-Code, „kostenlos testen“, „Spare jetzt“, ein sevDesk-Kapitel oder „Sponsor“; die Fußzeile allein zählt nicht | **58 Videos, 28.11.2019–13.10.2026** (2019: 2, 2020: 11, 2021: 12, 2022: 8, 2023: 6, 2024: 7, 2025: 6, 2026: 6); mit gesprochenen 61 (`k13_sevdesk_auto_only.sql`) |

### Startdatum: nicht Dezember 2020

`k13_sevdesk_early.sql` liest die Transkripte der Videos vor 2021: Am 18.01.2020 sagt Spiel und Zeug „das heutige Video wird unterstützt vom [zew test], einem Werkzeug um die Buchhaltung endlich in Ordnung zu bringen“, am 11.07.2020 „Das heutige Video wird unterstützt von [safed ist]“, am 19.09.2020 „[safed ist], meiner Lieblings-Buchhaltungslösung“. Die erste sevDesk-Zeile in einer Beschreibung steht am 28.11.2019 („sevDesk 14 Tage kostenlos und unverbindlich testen: spielundzeug.tv/sevdesk2019“), für die beiden Videos von 2019 gibt es in den Daten keine gesprochene Ansage. Die bezahlte Partnerschaft ist damit ab Januar 2020 belegt, also fast sieben Jahre, nicht „seit Dezember 2020“.

### Codes

- 47 Beschreibungsfassungen in 46 Videos tragen einen Code SUZ2021 bis SUZ2026; die Jahreszahl ist in allen 47 gleich dem Veröffentlichungsjahr (bestätigt, `k13_sevdesk_checks.sql`).
- Aber: SUZ2026 steht 2026 auch bei fonial („Mit dem Code SUZ2026 sparst du über 25 %“, 1 Video). Der Jahrescode ist der Code des Kanals, nicht nur sevDesks. Daneben gibt es SUZEVE, SUZNEDIS (2022), SUZ60PRO (2024), SUZ3M (2026).
- Rabatte in sevDesk-Zeilen: 2024 50 %, 2025 50/60/70 %, 2026 60/70 % bestätigt (die 25 % 2026 sind fonial).
- Beschreibungen sind erst seit Mai 2026 gespeichert (früheste Fassung 30.05.2026); dass die Jahreszahl immer zum Upload passt, spricht gegen nachträgliches Einfügen.

### Schreibweisen

Forscher-Datei neu gelaufen: 28 Schreibweisen, 79 Nennungen, 25 Videos, 0 richtig, identisch. Eigene Prüfungen:
- „sevdesk“/„sev desk“/„sev-desk“ im ganzen Transkripttext (fängt auch Zeilenumbrüche): 0 von 8.100 Transkripten der 39.
- Ein Video (21.03.2026, „das ist mein heutiger Partner sfdesk“) hat **keine automatische Untertitelspur** (`is_generated = false`). Nur automatische Untertitel: **27 Schreibweisen, 76 Nennungen, 24 Videos**, 18.01.2020–13.10.2026 (`k13_sevdesk_auto_only.sql`). „sfesk“ fällt ganz weg.
- Alle 79 Fundstellen mit Umfeld gelesen: alle bis auf zwei sind eindeutig sevDesk-Ansagen. Unklar: „quasi das heft ist peter um mobile aber trauer“ und „sehr hilft ist heft ist und die sponsoren“. Die Liste ist von Hand gesammelt, also Untergrenze; Grenzfälle wie „selbst ist (alles …)“ machen die genaue Zahl weich.
- Der größte Kanal ist der einzige Kanal; ohne Spiel und Zeug gibt es den Kandidaten nicht. Keine LLM-Daten.

### Längste Partnerschaft

Unter allen Paaren aus Kanal und Marke ohne Leihgeräte (Forscher-Tabelle `04_partnerships.out.txt`) ist sevDesk mit Abstand vorn (das einzige andere Paar ohne Leihgeräte mit Werbung in mindestens drei Kalenderjahren ist SmartHome yourself/Reolink, 4,2 Jahre). Mit dem korrigierten Start wird der Abstand größer. Die Erkennung hängt an einer Markenliste von gut 100 Marken; „die längste, die wir finden“ ist sicherer als „die längste“.

**Folien:**
- „sevDesk in YouTubes automatischen Untertiteln: 27 Schreibweisen, von ‚Tesco seine Web‘ bis ‚Sfdisk‘. Richtig geschrieben: kein einziges Mal.“
- „Spiel und Zeug und sevDesk: seit Januar 2020 in jedem Jahr, seit 2021 mit dem Jahrescode SUZ2021 bis SUZ2026. Die längste bezahlte Partnerschaft, die wir in den Daten finden.“

**[Methode]:** Schreibweisen: automatische Untertitel der 24 Spiel-und-Zeug-Videos mit gesprochener Nennung, 18.01.2020 bis 13.10.2026, Liste von Hand gesammelt (Untergrenze); „sevdesk“ steht in keinem der 8.100 Transkripte der 39. Partnerschaft: erste gesprochene Ansage 18.01.2020, 58 Videos mit sevDesk-Werbeblock in der Beschreibung (28.11.2019 bis 13.10.2026); der Jahrescode ist der Code des Kanals und steht 2026 auch bei einem anderen Partner. Andreas fragen.

---

## K14 Akara, Dreamy, Naval

**Forscher-Datei neu gelaufen:** alle Zahlen identisch (7.647 Videos mit automatischen Untertiteln). **Eigene Zählung** (`k14_captions.sql`) mit eigenen Wortgrenzen, Kanalanteil und Gegenprobe ohne größten Kanal:

| Marke | richtig / falsch (Forscher) | Anteil falsch | Hauptfehler | Größter Kanal | ohne ihn falsch |
|---|---|---|---|---|---|
| Aqara | 24 / 2.205 | 98,9 % | „Akara“ 2.125 (eigene Zählung mit Plural 2.139 von 2.243 = 95 %) | T-Flow, 22 % der Akara | 98,6 % |
| Dreame | 3 / 2.127 | 99,9 % | „Dreamy“ 2.077, 265 Videos, 20 Kanäle | SmarthomeAssistent, 60 % | 100 % (825 Nennungen) |
| Narwal | 1 / 110 | 99,1 % | „Naval“ 110, 7 Kanäle | SmartHomeFox, 60 % | 97,8 % (46) |
| SwitchBot | 1.014 / 810 | 44 % | „Switchboard“ 508 | SmartHome yourself, 11 % | – |
| Roborock | 1.271 / 1.357 | 52 % | „Roborok“ 785; „Rohbock“ 252, „Robocup“ 162 | Rohbock zu 92 %, Robocup zu 95 % SmarthomeAssistent | – |

**Von Hand gelesen:** je 4 zufällige Stellen für Akara, Dreamy, Naval, Switchboard, Rohbock, Robocup, dazu 40 Stellen von „Dreamy“ in Videos, deren Titel und Beschreibung Dreame nicht nennen. Alle meinen die Marke (z. B. „Akara Tür- und Fenstersensor P2“, „der Naval Freo Z Ultra“, „Switchboard hat mir den Hub 3 [zur Verfügung gestellt]“, „Rohbock S6“). Präzision in der Stichprobe 100 %.

**Brechversuche:**
- „Aqara wird zu 99 % ‚Akara‘“ stimmt nicht: 99 % sind falsch geschrieben, „Akara“ ist davon der größte Teil, 95 % aller Aqara-Nennungen.
- „Fast nie richtig“ stimmt für Aqara, Dreame, Narwal (und Ecovacs, 96 % falsch), nicht für SwitchBot (56 % richtig) und Roborock (48 % richtig).
- Die 24 richtigen Aqara stehen in 4 Videos von 2026, 20 davon in einem einzigen (Alex Kly, 07.10.2026).
- „Rohbock“ und „Robocup“ sind Uploads von 2018 bis 2022 und fast nur SmarthomeAssistent (nicht im Raum). „Echowachs“ ist ein einziger Kanal. Beides nicht als Szene-Befund zeigen.
- „Die Marken, über die die Szene am meisten redet“: nicht geprüft, Rangfolge fehlt. Weglassen.
- „Akara“ ist auch die übliche Aussprache; YouTube schreibt, was es hört. Keine LLM-Daten.

**Folie:** „Akara, Dreamy, Naval: Aqara, Dreame und Narwal schreiben YouTubes automatische Untertitel fast nie richtig. Aqara 24-mal richtig bei 2.229 Nennungen, Dreame 3-mal bei 2.130, Narwal einmal bei 111. Bei SwitchBot klappt es gut jedes zweite Mal, sonst wird oft ein ‚Switchboard‘ daraus.“

**[Methode]:** Nur automatische Untertitel (7.647 Videos der 39, Uploads bis 30.10.2026). Falschschreibungen per Lautähnlichkeit gesucht und von Hand ausgewählt; gezählt wird jede Nennung im ganzen Transkripttext.

---

## K15 Kommentare lieben Open Source

**LLM-Grundlage:** `analysis_llm_video.brandSignals.audienceSentiment` (−2 bis +2). Das Modell sah alle gesammelten Kommentare eines Videos (`apps/worker/src/jobs/analyze-llm-video.ts`). Hier nur claude-haiku-5-5 und lange Videos: 5.832 Videos mit Marken-Signal, 17.121 Signale, 6.880 davon ungleich 0. LLM-Abdeckung insgesamt 13.773 der 13.899 Videos der 39, Stand 30.10.2026, spätere Uploads fehlen. In Videos ohne gesammelte Kommentare (490) setzt das Modell fast immer 0 (1.177 von 1.183 Signalen); es erfindet dort also keine Stimmung.

**Forscher-Datei neu gelaufen:** identisch. Plätze 1 bis 5 FHEM, Proxmox, Home Assistant, ioBroker, ESPHome, Platz 6 Roborock; gepoolt 91,4 % positiv (Open Source, 1.448 Signale) gegen 54,3 % (andere, 15.673); 23 von 24 Kanälen, Median +0,54; DeepSeek 97,5 % gegen 70,6 %; Wortlisten-Gegenprobe ohne LLM nur schwach (negative Wörter 1,01- gegen 1,17-fach).

**Eigene Robustheitsprüfung** (`k15_robust.sql`, `k15_robust2.sql`, `*` = Open Source):

| Variante | Top 8 |
|---|---|
| a) Forscher-Schwellen (40 Lesungen, 6 Kanäle, 20 ≠ 0), kanalbereinigt | fhem*, proxmox*, home assistant*, iobroker*, esphome*, roborock, knx, tasmota* |
| b) Rohmittel statt kanalbereinigt | fhem*, proxmox*, esphome*, home assistant*, iobroker*, knx, node-red*, tasmota* |
| c) nur Videos mit mindestens 20 gesammelten Kommentaren | home assistant*, iobroker*, roborock, ubiquiti/unifi, dresden elektronik, reolink, nuki, shelly |
| d) lockerer (25 / 5 / 10) | fhem*, proxmox*, home assistant*, iobroker*, esphome*, roborock, smlight, knx |
| e) strenger (80 / 10 / 40) | home assistant*, iobroker*, roborock, dresden elektronik, ubiquiti/unifi, nuki, dreame, shelly |

- Bei c) und e) fallen FHEM, Proxmox und ESPHome nicht durch schlechte Werte heraus, sondern unter die Mindestmengen (FHEM in Videos mit 20+ Kommentaren nur 3 Kanäle, Proxmox 33 Lesungen, ESPHome 19).
- Ein Kanal trägt: FHEM zu 87 % haus:automation (ohne ihn +0,46 statt +0,59); ESPHome ohne SmartHome yourself +0,27, dann hinter Roborock (+0,35). Proxmox und Home Assistant hängen an keinem Kanal.
- Innerhalb desselben Videos (998 Videos mit Signal für Open Source und für eine andere Marke): Open Source im Mittel +0,62, andere +0,02; Open Source wärmer in 636, kälter in 126, gleich in 236. Damit ist es keine reine Stimmung der Kommentarspalte, sondern die Zuordnung des Modells je Marke.
- Gepoolt in Videos mit 20+ Kommentaren: 92 % gegen 54 % positiv, in Videos mit weniger: 90 % gegen 56 %.

**Urteil:** Die Richtung hält unter allen Prüfungen. „Die fünf freundlichsten Marken sind alle Open Source“ hängt an kleinen Marken nahe der Schwelle und an einem Kanal (FHEM); bei strengeren Schwellen steht Roborock auf Platz 3. Als Folien-Satz nicht sicher.

**Folie:** „Laut KI-Auswertung eurer Kommentarspalten: Über Open-Source-Software reden eure Zuschauer deutlich freundlicher. 9 von 10 Kommentar-Signalen zu Open Source sind positiv, bei Herstellermarken gut die Hälfte. Home Assistant und ioBroker sind in jeder Variante unter den ersten fünf.“

**[Methode]:** KI-Lesung (claude-haiku-5-5) der gesammelten Kommentare je Marke, lange Videos, Stand 30.10.2026, spätere Uploads nicht analysiert; Anteil positiv unter den Signalen ungleich 0; Open Source = Handliste. Hält auch innerhalb desselben Videos und in 23 von 24 Kanälen; eine Gegenprobe ohne KI zeigt dieselbe Richtung nur schwach. Keine Marke als unbeliebt nennen.
