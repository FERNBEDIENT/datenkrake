# Gliederung: Datenkrake beim Gastspiel, 14.11.2026

Stand: 30.10.2026, vierte Fassung: dritte Fassung plus das Kapitel 06 Geld & Produkte, auf dem
Snapshot vom 30.10., 17:08 UTC (`data/csv-2026-10-30b`). Die Folientabelle unten ist aus dem laufenden Deck erzeugt
(`scripts/outline_from_deck.mjs`), mit der Anwesenheit aus `deck/data/anwesend.json` und dem
Snapshot vom 30.10. (17:08 UTC); die Überschriften sind die echten, aus `deck-data.json` gebauten. Fehlt
ein Creator, ändern sich Überschriften und einzelne Folien fallen weg (Spalte „Bedingung“).

Typ: **Z** = Zusammenhang (in fünf Sekunden verstanden), **S** = Schaufenster (schön oder
lustig), K = Kapitelfolie, T = Titel. „Reveals“ = Tastendrücke nach dem ersten Bild; auf
Rate-Folien ist der erste Zustand die Frage.

## Ablauf

| Teil | Wer | Minuten |
|---|---|---|
| Start: falscher Titel, wer, was, warum, wie | Jan, dann Linus | 5,5 |
| Ein Blick in den Raum | Jan | 2 |
| 01 Videos & Shorts | Linus | 6,25 |
| 02 Wie die Szene spricht | Jan | 7,75 |
| 03 Kommentare | Linus | 5 (3,25, solange `besuch` und `top-kommentar` auf die Prod-Daten warten) |
| 04 Rhythmus | Jan | 4 |
| 05 Thumbnails & Titel | Linus | 5 |
| 06 Geld & Produkte | Jan | 5 |
| Selbstexperiment FERNBEDIENT | beide | 3 |
| Danke + Fragen | beide | 2 |

Rhythmus kommt vor Thumbnails & Titel, damit Jan und Linus Kapitel für Kapitel wechseln. Das
Geld-Kapitel (Jan) sitzt zwischen Thumbnails & Titel (Linus) und unserem Experiment: Es endet bei
unserem eigenen Kanal ohne Code und ohne Werbung und übergibt von dort an „Wie wir überhaupt zu
unseren Abos gekommen sind“. Die A/B-Tests kommen im Experiment als „vier Titel, ganz wie die
Großen“ zurück (siehe ENTSCHEIDUNGEN.md).

Zwölf Rate-Momente: erstes Video, acht Minuten, „einfach“, Tempo, Herzen, Update-Rennen, Farbe
der Szene, Titel-Rekord, Sponsor oder Abo-Bitte, Akara, ein Gerät, die Zahl im Code. Dazwischen Namen, Lacher und zwei Live-Zähler.

## Folien

| # | ID | Teil | Wer | Min. | Typ | Reveals | Überschrift (Ende, Standard-Anwesenheit) | Bedingung |
|---|---|---|---|---|---|---|---|---|
| 1 | `regentage` | start | jan | 0,5 | T | 1 | Jans Top 100 Home-Assistant-Karten für Regentage |  |
| 2 | `titel` | start | jan | 0,5 | T | 0 | YouTube Mining |  |
| 3 | `wer` | start | jan | 0,5 | T | 0 | Wer? |  |
| 4 | `was` | start | jan | 1 | S | 0 | 39 Kanäle, alles Öffentliche, seit Mai gespeichert |  |
| 5 | `warum` | start | jan | 1 | S | 5 | Warum? Fortwährende, nicht aufhaltbare Eskalation |  |
| 6 | `wie` | start | linus | 1,25 | Z | 0 | Seit Mai kam im Schnitt alle 3,4 Sekunden ein neuer Messwert dazu |  |
| 7 | `abfragen` | start | linus | 0,75 | S | 0 | Wir haben die Abozahl von haus:automation 26.646-mal abgefragt, sie hat sich einmal geändert | requires haus_automation |
| 8 | `raum` | raum | jan | 1,5 | Z | 2 | 15 von 39 Kanälen, aber sechs von zehn Aufrufen sitzen hier |  |
| 9 | `festland` | raum | jan | 0,5 | S | 0 | 693 von 741 Kanalpaaren teilen sich Kommentierende, die Szene hängt also fast komplett zusammen |  |
| 10 | `kapitel-videos` | videos | linus | 0,25 | K | 0 | Videos & Shorts |  |
| 11 | `erste-videos` | videos | linus | 1,25 | S | 1 | Am Anfang war „EEE Pc Touchscreen Kalibrierung & Tests“ |  |
| 12 | `shorts` | videos | linus | 1 | Z | 0 | 2026 wird zum ersten Mal mehr hochkant gefilmt |  |
| 13 | `ifa` | videos | linus | 0,5 | S | 0 | Jan Pörtner hat an einem einzigen IFA-Tag 63 Shorts hochgeladen | requires jan_poertner |
| 14 | `laenger` | videos | linus | 0,75 | Z | 0 | Wer 2019 schon dabei war, macht heute 1,6-mal so lange Videos |  |
| 15 | `acht-minuten` | videos | linus | 1 | Z | 1 | Knapp über 8 Minuten gibt es fast doppelt so viele Videos wie knapp darunter |  |
| 16 | `abos` | videos | linus | 0,75 | Z | 0 | Seit dem 20. Juni ging ein Drittel aller neuen Abos an simon42 |  |
| 17 | `serverschrank` | videos | linus | 0,75 | Z | 0 | Richard Polzer gewann von Juni bis Oktober 7 Abos, dann kam der Serverschrank | requires richard_polzer |
| 18 | `kapitel-sprache` | sprache | jan | 0,25 | K | 0 | Wie die Szene spricht |  |
| 19 | `einfach` | sprache | jan | 0,75 | Z | 1 | In 77 % aller Videos fällt das Wort „einfach“ |  |
| 20 | `tempo` | sprache | jan | 1,25 | Z | 1 | Jan Pörtner auf 0,75× ist immer noch schneller als smartrev |  |
| 21 | `fuellwoerter` | sprache | jan | 1 | S | 0 | verdrahtet sagt „halt“ 4,7-mal so oft wie die Szene |  |
| 22 | `laengste-woerter` | sprache | jan | 0,75 | S | 1 | Den Rekord hält Spiel und Zeug mit 40 Buchstaben |  |
| 23 | `besitzer` | sprache | jan | 0,75 | S | 1 | Manche Wörter gehören einer einzigen Person |  |
| 24 | `ki` | sprache | jan | 0,75 | Z | 0 | 2021 fiel „KI“ alle 122.000 Wörter, 2026 schon alle 2.700 |  |
| 25 | `woerterkarte` | sprache | jan | 1,5 | S | 3 | Wörter, die oft zusammen fallen, liegen nah beieinander |  |
| 26 | `ciao` | sprache | jan | 0,75 | Z | 0 | Jedes zweite Video endet mit Ciao oder Tschüss, aber gehört wird es kaum |  |
| 27 | `kapitel-kommentare` | kommentare | linus | 0,25 | K | 0 | Kommentare |  |
| 28 | `stimmung` | kommentare | linus | 1 | Z | 0 | In euren Kommentarspalten steht gut doppelt so oft Dank wie Enttäuschung |  |
| 29 | `herzen` | kommentare | linus | 1 | Z | 1 | Smartzeug herzt neun von zehn Zuschauerkommentaren |  |
| 30 | `emoji` | kommentare | linus | 1 | S | 1 | Bei simon42 steht 💙 öfter als bei allen anderen Kanälen zusammen |  |
| 31 | `besuch` | kommentare | linus | 1 | Z | 0 |  | übersprungen (skip) |
| 32 | `top-kommentar` | kommentare | linus | 0,75 | S | 1 |  | übersprungen (skip) |
| 33 | `kapitel-rhythmus` | rhythmus | jan | 0,25 | K | 0 | Rhythmus |  |
| 34 | `sonntag` | rhythmus | jan | 0,5 | Z | 0 | Sonntag ist Smart-Home-Tag: 3,5× so viele lange Videos wie am Montag |  |
| 35 | `uhrzeit` | rhythmus | jan | 0,75 | S | 0 | smarterkram lädt im Schnitt um 08:00 Uhr hoch |  |
| 36 | `rennen` | rhythmus | jan | 1 | Z | 1 | Smartzeug ist beim Update in 36 von 50 Monaten zuerst online, meist schon vor dem Release |  |
| 37 | `serie` | rhythmus | jan | 0,5 | S | 0 | simon42 lädt seit 158 Wochen jede Woche hoch, den Rekord im Raum hält Spiel und Zeug mit 164 |  |
| 38 | `gleichzeitig` | rhythmus | jan | 0,5 | S | 0 | Am 9. September 2024 gingen 10 Kanäle in 44 Sekunden online, 8 davon sind heute hier |  |
| 39 | `saison` | rhythmus | jan | 0,5 | S | 0 | Das typische Weihnachtsvideo der Szene kommt um den 8. Dezember |  |
| 40 | `kapitel-thumbnails` | thumbnails | linus | 0,25 | K | 0 | Thumbnails & Titel |  |
| 41 | `farbe` | thumbnails | linus | 1,25 | S | 2 | Die Szene ist warm, aber kaum rot |  |
| 42 | `gesichter` | thumbnails | linus | 0,5 | Z | 0 | Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Jan Pörtner auf 13 % |  |
| 43 | `elf-titel` | thumbnails | linus | 1,25 | S | 1 | simon42 hat für dieses Video 10 Titel ausprobiert | requires simon42 |
| 44 | `kein-rezept` | thumbnails | linus | 0,75 | Z | 0 | Dem Publikum ist ein Fragezeichen im Titel egal: 61 zu 64 |  |
| 45 | `sowie` | thumbnails | linus | 1 | S | 0 | Von 88 Titeln mit „sowie“ sind 83 von smartrev |  |
| 46 | `kapitel-geld` | geld | jan | 0,25 | K | 0 | Geld & Produkte |  |
| 47 | `werbung-wo` | geld | jan | 0,75 | Z | 1 | Der Sponsor kommt in der ersten Hälfte, die Bitte ums Abo am Schluss |  |
| 48 | `aqara-welle` | geld | jan | 0,75 | Z | 0 | Zu den Prime Deal Days hatten 9 Kanäle in 71 Stunden ein Video mit Aqara-Code oder Werbehinweis |  |
| 49 | `akara` | geld | jan | 0,75 | S | 1 | YouTubes Untertitel schreiben Aqara, Dreame und Narwal fast nie richtig |  |
| 50 | `ein-geraet` | geld | jan | 0,75 | S | 1 | Aqara FP2 und UGREEN DXP4800 Plus standen bei je 11 von 39 Kanälen im Titel |  |
| 51 | `links` | geld | jan | 0,75 | Z | 0 | In euren Beschreibungen führen 38 % der Links zu Amazon und 40 % zu euren eigenen Seiten und Kanälen |  |
| 52 | `codes` | geld | jan | 1 | S | 3 | Die Zahl hinter eurem Namen ist in sieben von acht Fällen der Rabatt in Prozent |  |
| 53 | `fernbedient` | experiment | beide | 1,5 | S | 0 | Unser Selbstexperiment: 2 Videos, 10 Shorts, dann Funkstille |  |
| 54 | `champion` | experiment | beide | 1,5 | Z | 1 | Wir sind der Wachstums-Champion der Szene, relativ |  |
| 55 | `hof` | danke | jan | 0,75 | S | 1 | Das Gastspiel kam schon in 26 Videos von 5 Kanälen vor |  |
| 56 | `live-raum` | danke | linus | 0,5 | Z | 0 | Eure Videos der letzten 7 Tage stehen zusammen bei 518.000 Aufrufen |  |
| 57 | `danke` | danke | beide | 0,75 | T | 4 | Das häufigste Gefühl in euren Kommentarspalten ist auch unseres |  |

57 Folien, davon 55 mit der Standard-Anwesenheit sichtbar; geplant 45,5 Min., ohne übersprungene 43,75 Min.

## Was sich seit der dritten Fassung geändert hat

- Neues Kapitel 06 Geld & Produkte (Jan, sieben Folien, 5 Min.) zwischen Thumbnails & Titel und dem
  Experiment, neuer Tab „Geld“. Grundlage: `recherche-sponsoren/` (sechs Recherchen, zwei
  unabhängige Prüfungen, `VERIFY.md`); `links` und die Ausnahmen auf `codes` kamen danach auf Wunsch
  dazu und sind von Hand geprüft (`VERIFY.md`, Nachtrag).
- Neuer Arbeits-Snapshot `data/csv-2026-10-30b` (30.10., 17:08 UTC). Geänderte Zahlen in
  `AENDERUNGEN.md`; zwei Überschriften ändern sich (`abfragen`, `live-raum`).
- `kapitel-thumbnails` sagt nicht mehr „das letzte Kapitel“, `sowie` übergibt an Jan.

## Was sich seit der zweiten Fassung geändert hat

- Neue erste Folie `regentage` (falsches Dashboard „Jans Top 100 Home-Assistant-Karten für Regentage“), danach ist die HA-Seitenleiste ausgeblendet.
- `antworten` ist in `herzen` aufgegangen (beide erzählten dasselbe über denselben Creator).
- Die Kapitelfolien sind HA-Ansichtsköpfe mit Sprecher-Badge statt nummerierter Karten.
- Überschriften, die die Zahlenprüfung nicht hielten, sind ersetzt: `farbe` (warm statt rot),
  `elf-titel` (Rekordvideo mit 10 Titeln), `laenger` (dieselben 9 Kanäle seit 2019 statt
  „fünfmal so lang wie 2014“), `herzen` (gegen Kommentare anderer Leute), `ciao` („Ciao oder
  Tschüss“), `was` (kein „jede Änderung gespeichert“), `wie` (eine Einheit), `uhrzeit` (ohne
  Kaffee-Pointe auf der Folie), `kein-rezept`, `festland`, `stimmung`, `danke`.
- Einzelheiten in `ENTSCHEIDUNGEN.md` und `AENDERUNGEN.md`.

## Daten je Folie

Jede Zahl kommt aus `deck/data/deck-data.json` (`facts.<id>`), gerechnet von
`scripts/build_deck_data.py` aus `scripts/sql/<id>.sql` auf dem Snapshot. Nur 39
Kiosk-Kanäle. Was von den Toggles abhängt, wird je Kanal gespeichert und im Browser
summiert. Für die neuen Folien liegen geprüfte Abfragen in `kandidaten/raum/sql/` und
`kandidaten/szene/sql/` (Datei in Klammern).

- `titel`: Tage seit Beginn der Erfassung.
- `was`: Kanäle, Abos (Summe, nicht bereinigt), Videos, Aufrufe (channel_stats, aktuell), Kommentare (comment_counts.total_fetched), Stunden Material.
- `warum`: Daten für das Logbuch: Meilensteine aus dem Repo (Migrationen, erste Commits, der Python-Versuch ab dem 08.05. mit Jan Pörtners Transkripten), die Tage, an denen Kanäle dazukamen, Zahl der Kanäle damals und heute.
- `wie`: Messwerte gesamt (video_stats + channel_stats), Sekunden je Messwert seit Beginn, Transkripte, Wörter; Basis für den Live-Zähler.
- `abfragen`: Abfragen und Änderungen der Abozahl je Kanal (alle 39), Verlauf haus:automation (szene M01); dazu „Videos öfter abgefragt als angesehen“ für die Notiz.
- `raum`: je Kanal Aufrufe gesamt, Kommentare gesamt; Kommentierenden-Muster für den Publikumsanteil (Prod-Aggregat).
- `festland`: Knoten mit Layout und Kanten (Gewicht, Jaccard), Kanalpaare mit gemeinsamen Kommentierenden / alle Paare; Podcast-Start haus:automation/verdrahtet (raum 05).
- `erste-videos`: je Kanal das älteste noch öffentliche Video (Datum, Titel).
- `shorts`: Shorts und lange Videos je Jahr; Shorts-Anteil je Kanal.
- `ifa`: Uploads je Tag Jan Pörtner im Sept. 2026.
- `laenger`: Median-Dauer langer Videos je Jahr, Anteil unter 5 Min.
- `acht-minuten`: Histogramm der Dauer 6:00–10:00 in 10-s-Klassen seit 2022, Verhältnis.
- `abos`: Abo-Zuwachs je Kanal seit gemeinsamem Starttag im Juni, absolut und relativ (raum 07).
- `serverschrank`: Abo-Tagesmaxima Richard Polzer seit Juni, Aufrufe des Serverschrank-Videos (raum 10, szene R01).
- `kapitel-sprache`: Wörter gesamt, Transkripte, Verhältnis zur Bibel (Lutherbibel 1912, selbst gezählt).
- `einfach`: Anteil Videos mit „einfach“, Platz 2 und 3.
- `tempo`: Wörter/Min. je Kanal, Median der Szene.
- `fuellwoerter`: je Kanal das Füllwort mit dem höchsten Verhältnis zur Szene; „letztendlich“/„letztlich“.
- `laengste-woerter`: je Kanal das längste Wort ohne Bindestrich.
- `besitzer`: „offenbar“, „Däumchen“ je Kanal; „YAML“ je 100.000 Wörter je Kanal mit Schreibvarianten („Jammel“) (raum 02, 12).
- `ki`: „KI“ je 100.000 Wörter je Jahr.
- `woerterkarte`: nur Assets (Übersicht mit drei Rahmen und drei Ausschnitte, `scripts/crop_woerterkarte_inseln.py`).
- `ciao`: Abschiedswörter-Anteile; gemittelte Heatmap-Kurve, Wert am Ende relativ zum Maximum.
- `kapitel-kommentare`: Kommentare gesamt, Creator-Antworten.
- `stimmung` (Fakt `danke`): Absichten summiert, Korrektur-Quote.
- `herzen`: Herz-Quote je Kanal, Herzen absolut.
- `antworten` (in `herzen` aufgegangen): Creator-Antworten je 100 Kommentare von anderen.
- `emoji`: Top-5-Emoji je Kanal mit Anzahl; dazu je Kanal die fünf Emoji mit dem größten Faktor gegenüber der Szene (`signature`) und eine obere Grenze für die anderen Kanäle.
- `besuch`: Creator-Account → Kanal, Anzahl Kommentare (Prod-Aggregat).
- `top-kommentar`: zwei Kommentare mit Likes, Video-Titel, Kanal, ohne Verfasser (Prod-Aggregat).
- `sonntag`: lange Videos je Wochentag; je Kanal häufigster Wochentag seit 2025.
- `uhrzeit`: zirkuläres Mittel der Upload-Uhrzeit 2026 je Kanal, Anteil :00:00.
- `rennen`: Release-Videos je Monat und Kanal mit Zeitpunkt, Sieger je Release unter allen Kanälen, sodass der Browser den Sieger unter den Anwesenden wählt (raum 01).
- `serie`: längste und laufende Wochenserie je Kanal; Samstage von Spiel und Zeug (raum 06, szene S01).
- `gleichzeitig`: die Uploads vom 09.09.2024 um 17 Uhr (Kanal, Sekunde, Titel), Name des Projekts.
- `saison`: Weihnachtstitel je Saison mit Datum und Kanal, Median je Saison (szene S02); Black Friday je Jahr für die Notiz (szene S03).
- `farbe`: Punkte aus analysis_network `thumbnails` (x, y, Farbe, Kanal), Anteil rot, Kanäle mit Rot vorn.
- `gesichter`: Gesichtsanteil je Kanal.
- `elf-titel`: alle Titel des Videos mit Zeitraum, observation_n, kanonisch; Gesamtzahl Titel, Videos mit mehr als einem Titel/Thumbnail.
- `kein-rezept`: Duelle mit genau einem Fragezeichen und die Wahl des Publikums.
- `sowie`: je Kanal das Titelwort mit dem höchsten Besitzanteil; erster Shelly-Titel (raum 03).
- `kapitel-geld`: Anteil langer Videos mit Amazon-Link, Rabattcodes, Videos mit Sponsor-Ansage (aus `codes`, `werbung-wo`).
- `werbung-wo`: erste Sponsor-Ansage und erste Abo-Bitte je langem Video im Transkript, Position in Zehnteln der Laufzeit.
- `aqara-welle`: Marken mit Code oder Werbehinweis in der Beschreibung oder als Sponsor gesprochen; die breiteste 72-Stunden-Welle, die breiteste Woche jeder anderen Marke.
- `akara`: Marken in automatischen Untertiteln, richtig gegen verhört; sevDesk-Schreibweisen für die Notiz.
- `ein-geraet`: Einzelgeräte in allen Titelfassungen, Kanäle je Gerät, je Kanal für die Zählung im Raum.
- `links`: alle Links in der aktuellen Beschreibung langer Videos nach Art der Adresse; die Beschreibung mit den meisten Links.
- `codes`: Rabattcodes in allen Beschreibungsfassungen, Zahl am Ende gegen Prozentsatz daneben, Ausnahmen, Rekord-Code, Amazon-Anteil; unsere eigene Zeile zur Werbung.
- `fernbedient`: Uploads, Aufrufe, Varianten des ersten Videos, letzter Upload, Abos; Willkommens-Kommentare (Prod-Aggregat).
- `champion`: Abo-Verlauf FERNBEDIENT je Tag, letzte Änderung; Zeit, die simon42 und Spiel und Zeug für dieselbe Zahl Abos brauchen.
- `hof`: Gastspiel-Erwähnungen (Videos, Kanäle), Zitat, Hühner, Traktoren, Abstand Gastspiel → Upload der Talks (szene G01, G02).
- `live-raum`: je Kanal die Videos der letzten 7 Tage mit letztem Aufrufstand (Basis), das neueste lange Video von Spiel und Zeug (szene LIVE.md).
- `danke` (Schlussfolie, Fakt `danke`): Anzahl „Danke“-Absicht.

**Prod-Aggregate (`besuch`, `top-kommentar`, Willkommens-Zitate in `fernbedient`, Publikum in `raum`):** Stand 30.10. noch offen, weil Lesezugriffe auf Prod in dieser Sitzung gesperrt sind. Die Folien zeigen bis dahin, was die offenen Daten hergeben: `raum` als dritte Karte den Abo-Anteil statt des Publikums, `fernbedient` ohne Zitate, `besuch` und `top-kommentar` werden übersprungen, solange ihre Daten fehlen.

**Publikumsanteil im Raum:** Anteil der kanalübergreifend Kommentierenden, die bei mindestens
einem anwesenden Kanal kommentiert haben. Gespeichert wird nur eine Häufigkeitstabelle der
Kanal-Muster (welche der 39 Kanäle, als Bitmaske) mit Anzahl, ohne IDs; der Browser
summiert die Muster, die einen anwesenden Kanal enthalten.

**Live** (Details in `kandidaten/szene/LIVE.md`): nur solange die Folie sichtbar ist,
höchstens drei Anfragen pro Minute; ohne Netz der letzte gute Wert mit Zeitstempel, sonst der
Snapshot-Wert mit Zeitstempel. Der Sammler schreibt jede dritte Stunde nur halb so viele
Werte; liegt der Vortrag in so einer Stunde, wirken die Live-Zähler träge.
