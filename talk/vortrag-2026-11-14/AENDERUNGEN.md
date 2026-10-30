# Was sich an den Zahlen geändert hat

Für Jan, damit dich auf der Bühne nichts überrascht. Alle neuen Zahlen kommen aus
`deck/data/deck-data.json`, Snapshot vom 30.10.2026, 03:09 UTC, nur die 39 Kiosk-Kanäle.
Gerechnet von `scripts/build_deck_data.py`, je Folie eine Datei in `scripts/sql/`.

Quellen der alten Zahlen: **v2** = dein Hauptentwurf (Kiosk-Stand 17.10.), **B** = B-Seite
(17.10.), **FF** = Fun Facts vom 18.10. mit ihrer ID. Wo eine Zahl davon abhängt, wer im Raum
sitzt, gilt hier die Standardliste mit 15 Creators (Spiel und Zeug, simon42, haus:automation,
verdrahtet, Smartzeug, smart home & more, SmartHome yourself, Alex Kly, Jan Pörtner,
smarterkram, smartrev, Tristan, T-Flow, Flotomation, Richard Polzer). Im Deck rechnet der
Browser diese Anteile aus den Schaltern neu.

Die Gründe heißen kurz: **neue Daten** (zwölf Tage mehr), **Definition** (anders gezählt, meist
so wie der Kiosk es tut), **ausgeblendet** (die acht versteckten Kanäle sind raus), **Falle**
(eine bekannte Datenfalle angewendet), **Fehler** (der alte Wert stimmte nicht).

## Diese Aussagen halten so nicht mehr

- **Raum: „zwei Drittel der Aufrufe sitzen hier“ stimmt nicht.** Die 15 haben 61 % der Aufrufe
  und 65 % der Kommentare (v2: 66 % und 70 %). Neue Überschrift: „15 von 39 Kanälen, aber sechs
  von zehn Aufrufen sitzen hier“. Die 66 % lassen sich mit keiner Zählweise nachrechnen, auch
  nicht mit der letzten statt der höchsten Messung je Video.
- **Acht Minuten: nicht „doppelt so oft“, sondern 1,8-mal.** 183 Videos mit 8:00 bis 8:29 gegen
  104 mit 7:30 bis 7:59 (seit 2022). Neue Überschrift: „Knapp über acht Minuten gibt es fast
  doppelt so oft wie knapp darunter“.
- **„DAS ist PURE Community Liebe!“ war nicht das Gastspiel.** smarterkrams Video vom 26.02.2026
  ist der Rückblick auf das Home-Assistant-Meetup in Hürth (steht so in der Beschreibung). Das
  erste Gastspiel war außerdem in Düsseldorf, nicht auf dem Hof. Neue Überschrift der Hof-Folie:
  „Das Gastspiel kam schon in 26 Videos vor“.
- **„Traktoren in 49 Videos“ stimmt nicht.** Im gesprochenen Text gibt es 17 Traktoren, davon
  drei echte. Mindestens sechs sind „Schaltaktoren“, die YouTube falsch verstanden hat. Die 49
  kamen aus den Begriffs-Trends des Kiosks, die auch Beschreibungen und Kommentare zählen.
- **Erste Videos: Spiel und Zeug fing nicht mit dem Chromecast an.** Das erste Video ist „Sonos
  Play:1 unboxing“, 26 Minuten vor dem Chromecast-Video am selben Tag. Bei Flotomation ist das
  erste „HomeKit Doorbell UnifiProtect“, eine Stunde vor „Siri Schalte Kino an“. SmartHome
  yourself ging in Berliner Zeit am 24.10.2015 online, nicht am 23.10.
- **„Platz 2: natürlich“ ist nur noch geteilt.** „mir“ steht in 73,60 % der Videos, „natürlich“
  in 73,58 %, ein einziges Video Unterschied. Sag besser „Platz 2 teilen sich ‚mir‘ und
  ‚natürlich‘“. Die 77 % für „einfach“ halten.
- **Wachstums-Champion: nicht +161 %, sondern +135 % pro 30 Tage.** Gleiche Formel wie im
  Kiosk, nur zwölf Tage länger gerechnet. Platz 1 bleibt. Auch „seit 28. September konstant 102
  Abos“ stimmt nicht mehr: Am 18.10. kam ein Abo dazu, jetzt 103.
- **„Die meisten Füllwörter der Szene hat SmartHütte“ stimmt nicht mehr.** Die höchste Rate hat
  smartrev (81 je 1.000 Wörter, SmartHütte 80), die meisten absolut Techpool.
- **„Kommentiert wird am meisten samstags um acht Uhr morgens“ bitte streichen.** Wann ein
  Kommentar geschrieben wurde, kennen wir nicht. Wir speichern nur „vor 3 Tagen“ und unsere
  eigene Abrufzeit, und die zeigt, wann die Datenkrake nachgeschaut hat.
- **Engstes Publikum im Raum: smarterkram und T-Flow, nicht haus:automation und verdrahtet.**
  Nach Überschneidung (Jaccard) liegen smarterkram und T-Flow mit 0,117 vor haus:automation und
  verdrahtet mit 0,107. haus:automation und verdrahtet haben aber mit 2.091 die meisten
  gemeinsamen Kommentierenden und die Podcast-Geschichte von 2018. Das Deck wählt das engste
  Paar nach Jaccard, also zeigt es bei voller Besetzung smarterkram und T-Flow.

## Folie für Folie

### Start

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| titel | Tage seit Start | – | 158 Tage am 30.10. (Start 25.05.2026), am 14.11. sind es 173 | neu, rechnet die Folie selbst |
| was | Kanäle | 39 (v2) | 39 | gleich |
| was | Abos | 1,8 Mio. (v2) | 1,78 Mio. | neue Daten |
| was | Videos | 13.675 (v2) | 13.896 | neue Daten |
| was | Aufrufe | 325 Mio. (v2) | 332 Mio. | neue Daten; Summe der höchsten gemessenen Zahl je Video, weil channel_stats keine Gesamtaufrufe hat |
| was | Kommentare | 610.015 (v2) | 614.027 | neue Daten |
| was | Stunden Material | 2.705 (v2) | 2.736 | neue Daten |
| wie | Transkripte | 7.993 (v2) | 8.097 | neue Daten |
| wie | Wörter | 17 Mio. (v2) | 17,1 Mio. | gleich |
| wie | Videos ab der ersten Minute im 5-Minuten-Takt | 354 (v2) | 635 | Definition: erste Messung höchstens zehn Minuten nach dem Upload; deine Zählweise ließ sich nicht nachbauen |
| wie | ein Messwert alle … Sekunden | 2 (FF M125) | 3,4; zuletzt 4,6 | ausgeblendet: FF zählte alle 47 Kanäle |
| abfragen | Abfragen der Abozahl haus:automation | – | 26.625, eine Änderung (136.000 → 137.000 am 24.07. kurz vor ein Uhr) | neu |
| abfragen | Abfragen mit geänderter Abozahl, Szene | – | 2.812 von 975.847 (0,3 %) | neu |
| abfragen (Notiz) | Videos öfter abgefragt als angesehen | 500 (FF M122) | 528 | neue Daten |
| abfragen (Notiz) | Beispiel | 1.222 Abfragen, 98 Aufrufe, Smart Dome (FF M122) | 721 Abfragen, 110 Aufrufe, Smart Dome „Netzwerktechnik Teil 5“ | Definition: jetzt fest das größte Verhältnis ab 100 Aufrufen |

### Ein Blick in den Raum

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| raum | Kanäle im Raum | 15 von 39 (v2) | 15 von 39 | gleich, FERNBEDIENT zählt nie mit |
| raum | Anteil Aufrufe | 66 % (v2) | 61 % | Fehler im alten Wert oder andere Kanalliste |
| raum | Anteil Kommentare | 70 % (v2) | 65 % | wie oben |
| raum | Publikum | 86 % von 35.400 (v2) | wartet auf das Prod-Aggregat | die Kommentierenden sind nicht in den offenen Daten |
| festland | Kanalpaare mit gemeinsamen Kommentierenden | 678 von 741 (v2), 93 % (FF K115) | 693 von 741 (93,5 %) | neue Daten |
| festland | engstes Paar im Raum | – | smarterkram und T-Flow (Jaccard 0,117); haus:automation und verdrahtet 0,107 mit 2.091 gemeinsamen | neu, siehe oben |
| festland | Podcast 2018 | – | Folge 1 und 2 am 05.01.2018 um 15:30:00 in derselben Sekunde | neu |

### 01 Videos & Shorts

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| erste-videos | ältestes Video im Raum | Tristan, 21.02.2008 (v2) | gleich | gleich |
| erste-videos | Spiel und Zeug, Flotomation, SmartHome yourself | siehe v2 | Sonos Play:1, HomeKit Doorbell, 24.10.2015 | Fehler, siehe oben |
| erste-videos | am längsten durchgehend dabei | CTech&Media seit 2011 (v2) | gleich | gleich |
| shorts | Shorts 2021 / 2022 | 17 / 137 (v2) | 17 / 137 | gleich |
| shorts | 2026 Shorts gegen lange | 1.442 gegen 1.350 (v2) | 1.515 gegen 1.412 | neue Daten, Aussage hält |
| shorts | lange Videos 2025 | 1.795 (v2) | 1.802 | neue Daten |
| shorts | Shorts 2014 bis 2020 | 40 (v2) | 40 | gleich |
| shorts | Flotomation Shorts-Anteil | 87 % (v2) | 87 % | gleich |
| ifa | Jan Pörtner an einem Tag | 63 Shorts am 07.09. (FF G091) | 63 | gleich |
| laenger | Median 2014 / 2026 | 3,1 / 17,1 Min. (B) | 3,1 / 15,6 Min. | Falle: Premieren jetzt mitgezählt, nur Livestreams über einer Stunde raus |
| laenger | Faktor | gut fünfmal (B) | 5,0-mal | Aussage hält |
| laenger | unter fünf Minuten 2014 / 2026 | 82 % / 1 % (B) | 82 % / 2,6 % | Falle wie oben |
| laenger | längster Median | Alex Kly 29,2 Min., 71 Videos (B) | 29,4 Min., 77 Videos | neue Daten |
| laenger | ab 20 Minuten 2026 / 2019 | 270 / 75 (B) | 425 / 79 | Falle wie oben |
| acht-minuten | Verhältnis knapp über / knapp unter 8:00 | fast doppelt (FF H016) | 1,8 (183 zu 104) | siehe oben |
| abos | Anteil simon42 am Zuwachs seit Juni | ein Drittel (FF A002) | 33 % (66.000 von 197.000) | gleich |
| abos | relativ am schnellsten im Raum | – | smarterkram +32,7 %, simon42 +31,7 % | neu; YouTube rundet, also „gleichauf“ |
| serverschrank | Richard Polzer | – | +7 Abos vom 04.06. bis 17.10., +102 danach (582 → 684), Video 32.075 Aufrufe | neu |
| tausend (raus) | Spiel und Zeug bis 1.000 Aufrufe | 19 Min. (FF A065) | 19 Min. | gleich; T-Flow weiter rund 16 Std. |

### 02 Wie die Szene spricht

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| kapitel-sprache | Wörter / Transkripte | 17 Mio. / knapp 8.000 (v2) | 17,1 Mio. / 8.097 | neue Daten |
| kapitel-sprache | „Krieg und Frieden“ | 29-mal (FF D081) | 29-mal | gleich (587.287 Wörter, englische Übersetzung) |
| einfach | Anteil Videos mit „einfach“ | 77 %, 6.200 Videos (v2) | 77 %, 6.246 von 8.097 | gleich |
| einfach | Platz 2 | „natürlich“ (v2) | „mir“ und „natürlich“ fast gleich | siehe oben |
| tempo | Techpool / Aber Einfach | 207 / 108 (v2) | 207 / 108 | gleich |
| tempo | Jan Pörtner, gedrosselt / smartrev | 202 → 152 / 143 (v2) | 202 → 151 / 143 | gleich, Pointe hält |
| tempo | Median der Szene | 167 (v2) | 164 | ausgeblendet: der Kiosk rechnet den Median mit allen 47 |
| fuellwoerter | Rekord Tech:Things „äh“ | 10,6-mal (v2) | 11,9-mal | vermutlich Definition: unsere Wortzählung nimmt Zahlen mit und lässt Untertitel-Markierungen wie [Musik] weg |
| fuellwoerter | smartrev „ja“ | 21.100 (v2) | 21.300 (2,9-mal) | neue Daten |
| fuellwoerter | verdrahtet „halt“ | 4,7-mal (v2) | 4,8-mal | neue Daten |
| fuellwoerter | Jan Pörtner „quasi“ | 3,1-mal (v2) | 3,3-mal | Definition wie oben |
| fuellwoerter | smarterkram „ähm“ / T-Flow „ähm“ | 2,6 / 2,2-mal (v2) | 3,0 / 2,6-mal | Definition wie oben |
| fuellwoerter | Tristans Wort | „eben“ 1,6-mal (v2) | „äh“ 1,6-mal | neue Daten |
| fuellwoerter | ohne Ausreißer | Richard Polzer, Smartzeug, smart home & more (v2) | Richard Polzer, Smartzeug; smart home & more jetzt „mal“ 1,1-mal | neue Daten |
| fuellwoerter | niedrigste Rate im Raum | Richard Polzer 24,1 je 1.000 (v2) | 22,8 | Definition wie oben |
| fuellwoerter | „letztendlich“ / „letztlich“ | 7 von 10 Jan Pörtner / 78 % smarterkram (FF D009) | 70 % / 78 % | gleich |
| laengste-woerter | Rekord | Spiel und Zeug, 40 Zeichen (v2) | gleich | gleich |
| laengste-woerter | Smartzeug | „antihaarverhäterungstechnologie“, 31 (v2) | „individualisierungsmöglichkeiten“, 32 | Definition: die Kiosk-Liste führt jedes Wort nur bei einem Kanal, und dieses Wort sagen auch SmartHomeFox und Smart-Live |
| laengste-woerter | simon42, Alex Kly | 34, 32 (v2) | gleiche Länge, anderes Wort | bei gleicher Länge jetzt alphabetisch |
| laengste-woerter | SmartHome yourself | 30 (v2) | 31 „hochpräzisionsmenschenerkennung“ | neue Daten |
| laengste-woerter | unter 30 Zeichen | Jan Pörtner, smartrev, smart home & more, Flotomation, Richard Polzer (v2) | Jan Pörtner und Flotomation jetzt 30 („benachrichtigungseinstellungen“) | Definition wie bei Smartzeug: das Wort stand in der Kiosk-Liste bei einem anderen Kanal |
| besitzer | „offenbar“ / „Däumchen“ / „YAML“ | – | 508 von 530 Spiel und Zeug / 287 von 293 smartrev / smarterkram 29,6 je 100.000 Wörter, Spiel und Zeug 0 | neu |
| ki | Wörter je „KI“ 2021 / 2026 | 110.000 / 2.800 (FF I044) | 109.000 / 2.700 | neue Daten, Aussage hält |
| ki | Kanäle mit mehr KI als 2024 | 22 von 22 (FF I044) | 22 von 22 | gleich |
| ki | simon42 nach ChatGPT | knapp vier Wochen (FF I102) | 26 Tage | gleich |
| woerterkarte | „volle Kontrolle“ | – | in 34 Videos von 22 Kanälen gesprochen, „Kontrolle“ mit „verloren“ nur in 3 | neu; die Karte selbst enthält auch ausgeblendete Kanäle |
| ciao | Ciao/Tschüss | 50 % (v2, B) | 49 % | Falle: Premieren jetzt mitgezählt |
| ciao | Danke / Bis zum nächsten / Abonnieren | 38 / 28 / 23 % (v2) | 39 / 31 / 20 % | Definition: Stichwörter jetzt in der SQL festgehalten |
| ciao | Glocke / Mach’s gut / Musik | 8 / 19 / 23 % (v2) | 9 / 19 / 23 % | gleich |
| ciao | Ciao-Rekord Marc testet… / Glocke Jan Pörtner | 95 / 91 % (v2) | 94 / 92 % | neue Daten |
| ciao | Mach’s gut smart home & more | 93 % (B) | 92 % | neue Daten |
| ciao | Kurve: nach dem ersten Prozent bleibt | 21 % (v2) | 22 % | neue Daten |
| ciao | „Das Ciao hören“ | 10 % (v2) | 10 % | gleich |
| ciao | meistgesehene Stelle im Median | 50 % der Laufzeit (v2) | 49 % | gleich |
| ciao | Videos mit Kurve | 1.172 (v2) | 1.288 | neue Daten, Premieren mitgezählt |
| hallo (raus) | Hallo / Hey / Moin / Musik / Herzlich willkommen | 23 / 10 / 6 / 6 / 3 % (v2, B) | 23 / 9 / 6 / 5 / 2 % | Falle: Premieren mitgezählt (5.360 statt 4.390 Videos) |
| hallo (raus) | haus:automation „Hallo und herzlich willkommen“ seit 2025 | 2 von 44 (FF D034) | 2 von 45 | neue Daten |

### 03 Kommentare

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| kapitel-kommentare | Kommentare / Antworten von euch | 610.000 / 152.000 (v2) | 614.000 / 152.000 | neue Daten |
| danke | Dank / Enttäuschung / Lob | 115.861 / 54.591 / 32.800 (v2) | 116.442 / 54.957 / 32.959 | neue Daten, weiter 2,1-mal |
| danke | jeder wievielte Kommentar korrigiert | 350. (FF J157) | 354. | neue Daten |
| danke | Antworten / Herzen | 151.546 / 101.372 (v2) | 152.348 / 101.703 | neue Daten |
| herzen | Flotomation, Richard Polzer, Smartzeug | fast jeder zweite (v2) | 49 %, 49 %, 49 % | gleich |
| herzen | Herzen-Duell haus:automation gegen simon42 | 107 Vorsprung (v2) | 18.926 gegen 18.796, 130 Vorsprung | neue Daten |
| herzen | simon42 eigene Antworten | 30.300 (v2) | 30.500 | neue Daten |
| antworten | Smartzeug je 100 Kommentare | 142 (FF J004) | 141 | neue Daten |
| emoji | Daumen vorn | 8 von 15 (v2) | 8 von 15 | gleich |
| emoji | simon42 💙 / Smartzeug 🙂 / Spiel und Zeug 😂 | 11.500 / 5.800 / 11.000 (v2) | 11.500 / 5.800 / 11.100 | gleich |
| besuch | Creator bei Creators | 3 bei allen, 12 : 3, 48 ⇄ 25, 47 : 0 (v2) | wartet auf das Prod-Aggregat | nicht in den offenen Daten |
| top-kommentar | meistgelikter Kommentar, Steckdosen | 4.800 und 1.500 Likes (v2) | wartet auf das Prod-Aggregat | nicht in den offenen Daten |

### 04 Rhythmus

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| sonntag | lange Videos sonntags / montags | 2.222 / 637 (B) | 2.244 / 642 | neue Daten |
| sonntag | vollster Termin seit 2025 | Sa 9 Uhr, 165 Videos, 16 Kanäle (B) | Sa 9 Uhr, 166, 16 | gleich |
| sonntag | feste Tage | Jan Pörtner 92 % So, smart home & more 78 % Fr, Alex Kly 69 % Fr, Spiel und Zeug 68 % Sa, Smartzeug 60 % Do, smarterkram 60 % Sa, SmartHome yourself 57 % Mi, Tristan 57 % Mo, simon42 57 % Mi (B) | 92, 78, 69, 68, 59, 59, 57, 57, 56 % | neue Daten |
| uhrzeit | mittlere Uhrzeit 2026 | smarterkram 08:00, Spiel und Zeug 09:53, Richard Polzer 21:57 (v2) | 08:00, 09:51, 21:26 | Definition: alle Uploads des Kalenderjahres 2026, Shorts eingeschlossen |
| uhrzeit | zur vollen Stunde | Tristan 77 %, simon42 74 %, smarterkram 67 %, haus:automation 6 % (v2) | 66, 69, 43, 3 % | Definition wie oben, Minute null; deine Werte ließen sich nicht nachbauen |
| uhrzeit | Wochenende | Spiel und Zeug 61 %, smarterkram 56 % (v2) | 69 %, 88 % | Definition wie oben |
| uhrzeit | smart home & more | 16:11 (v2) | keine Zeile | lädt seit Juli nicht mehr hoch, unter 10 Uploads 2026 |
| uhrzeit | Upload-Tag macht aus | 6 Perzentilpunkte (v2) | 4,5 | ausgeblendet: die Kiosk-Karte rechnet mit allen 47 |
| rennen | Erster beim HA-Update im Raum | – | Smartzeug 36, smartrev 13, simon42 1 von 50 | neu |
| serie | Wochen ohne Pause | – | Spiel und Zeug 164 (2019 bis 2022), simon42 158 und läuft | neu |
| serie | Samstage Spiel und Zeug seit 2025 | 68 % Samstag (B) | 92 von 95 Samstagen, auch am Gastspiel-Tag um 09:00:27 | neu, andere Frage |
| gleichzeitig | Kanäle / Sekunden | 10 in 44 (FF G039) | 10 in 44 | gleich |
| saison | Weihnachtstitel | Sandfilter-Sommerhit (B) als Platzhalter | Median um den 10.12., frühester T-Flow 18.09., spätester Flo 19.01. | neu, ersetzt den Platzhalter |
| saison (Notiz) | Black Friday im Titel 2023 / 2024 / 2025 | – | 0 / 21 / 12 | neu |
| sommerhit (raus) | Sandfilteranlage | 17.300 (B) | 17.346, mehr als doppelt so viele wie Platz 2 | gleich |
| sommerhit (raus) | Median / Videos | 9 / 5.286 (B) | 8 / 5.501 | Definition: alle Messungen vor dem 01.07. |
| live-anteil (raus) | 2026 live oder Premiere | 47 % (B) | 47 % | gleich |
| live-anteil (raus) | 2024 | 10 % (B) | 11 % | neue Daten |
| live-anteil (raus) | meiste Streams | Alles Automatisch 150 (B) | 155 | neue Daten |
| live-anteil (raus) | smarterkram | 86 von 136, 63 % (B) | 88 von 138, 64 % | neue Daten |

### 05 Thumbnails & Titel

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| farbe | Thumbnails auf der Karte | 12.000 (v2) | 12.582 | neue Daten |
| farbe | Anteil rot | 27 % (v2) | 27 % | gleich; rot heißt jetzt fest Farbton 330° bis 30° mit mindestens 25 % Sättigung |
| farbe | Rot als häufigste Farbe | 18 von 34 Kanälen (v2) | 18 von 34 | gleich; Definition jetzt fest: grau zählt nicht mit, und bei Gleichstand zweier Farben zählt der Kanal für keine (simon42 rot und blau, Aber Einfach rot und violett). Vorher hing das an der Reihenfolge, deshalb standen hier zuerst 19 und dann 20 |
| gesichter | T-Flow / Aber Einfach / alle | 98 % / 5 % / knapp sechs von zehn (FF C029) | 98 % / 5 % / 59 % | gleich |
| elf-titel | Titel des Baby-Videos | 11 (v2) | 11 | gleich, Gewinner bleibt „Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅“ |
| elf-titel | Titel / Videos | 14.800 / 13.800 (v2) | 14.980 / 13.896 | neue Daten |
| elf-titel | mehr als ein Titel / Thumbnail | 715 / 2.800 (v2) | 743 / 3.068 | neue Daten |
| elf-titel | simon42 mit mehreren Titeln | 31 % (v2) | 31 % | gleich |
| elf-titel | mehrere Thumbnails: smattex, Alex Kly, Flotomation, Jan Pörtner | 54, 48, 39, 33 % (v2) | 53, 52, 43, 35 % | neue Daten |
| kein-rezept | Fragezeichen gewinnt / verliert | 57 zu 58 (FF B021) | 61 zu 64 | neue Daten, mehr entschiedene Tests; weiter Zufall |
| sowie | „sowie“ smartrev | 80 von 85 (v2) | 83 von 88 | neue Daten, ganze Wörter |
| sowie | FHEM-Tutorial / HmIP / Griechenland | 58 / 26 / 12 (v2) | 76 / 26 / 13 | Definition: alle heutigen Titel; die Thumbnail-Datei hat vermutlich nicht jedes Video |
| sowie | Eigenheim / Ladestopps / KiCad / #holidayswithyoutube | 9 / 7 / 22 von 23 / 31 (v2) | gleich | gleich |
| sowie | Eure übertriebenen Smarthomes | 6 (v2) | 5 | Definition wie oben |
| sowie | Node-RED Tristan | 89 von 118 (v2) | 89 von 123 | neue Daten |
| sowie | smart home & more „Home Assistant“ / T-Flow „!“ | 81 % / 74 % (v2) | 80 % / 74 % | gleich |
| sowie | erster Shelly-Titel | – | smartrev 02.09.2018, haus:automation 22 Std. später | neu |

### Selbstexperiment FERNBEDIENT

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| fernbedient | Uploads | 2 + 10 (v2) | 2 + 10 | gleich |
| fernbedient | Aufrufe / Anteil Shorts | 8.888 / 89 % (v2) | 8.892 / 89 % | neue Daten |
| fernbedient | erstes Video / Varianten | 725 Aufrufe, 4 Titel, 4 Thumbnails (v2) | gleich | gleich |
| fernbedient | Tage seit dem letzten Upload | 71 am 17.10., 99 am Gastspielabend (v2) | rechnet die Folie (letzter Upload 07.08.) | gleich |
| fernbedient | Willkommens-Kommentare | Flo, smarterkram, haus:automation, Richard (v2) | wartet auf das Prod-Aggregat | nicht in den offenen Daten |
| champion | Abos | von 3 auf 102 (v2) | von 3 auf 103 | neue Daten |
| champion | Wachstum je 30 Tage / Platz 2 | +161 % / Carsten’s world +32 % (v2) | +135 % / +33 % | siehe oben |
| champion | erstes / zweites Video | +62 in zwei Wochen / +16 in zehn (v2) | +62 / +17 | neue Daten |
| champion | so lange braucht simon42 / Spiel und Zeug | 4,7 Std. / ein Tag für 99 Abos (v2) | 4,8 Std. / 25 Std. für 100 Abos | neue Daten |
| champion | fleißigster Kanal | 5,5 Uploads pro Woche (v2) | 5,5 | gleich |
| champion | zuletzt geändert | seit 28.09. konstant (v2) | 18.10. | neue Daten |

### Danke

| Folie | Zahl | alt | neu | warum |
|---|---|---|---|---|
| hof | Gastspiel erwähnt | 34 Videos (v2) | 26 Videos von 5 Kanälen, 17 davon Spiel und Zeug | Definition: Titel, Beschreibung und Transkript, ohne Kommentare; ein falscher Untertitel-Treffer von 2021 raus |
| hof | Hühner / Hühnerklappe | 34 / 3 Videos (v2) | 29 / 1 | Definition: ohne Kommentare |
| hof | Traktoren | 49 (v2) | 17 im Transkript, 3 echt | siehe oben |
| hof | „PURE Community Liebe!“ | erstes Gastspiel (v2) | Hürth-Meetup | Fehler, siehe oben |
| hof | Flos längstes Video | 1 h 59 min, Rückblick „Spiel&Zeug Event gelungen?“ (v2) | gleich | gleich |
| hof | Talks vom Gastspiel 2025 online | – | 271 Tage später, am 23.07.2026 | neu |
| live-raum | Basis für den Live-Zähler | – | 75 Videos der letzten sieben Tage | neu |
| danke | „Danke“ in den Kommentaren | 116.000 (v2), 115.861 (Notiz) | 116.442 | neue Daten |
