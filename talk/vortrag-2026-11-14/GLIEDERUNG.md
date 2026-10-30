# Gliederung: Datenkrake beim Gastspiel, 14.11.2026

Stand: 30.10.2026, erster Entwurf. Zahlen in den Überschriften sind Platzhalter aus Jans v2,
der B-Seite und den Fun Facts vom 18.10.; auf der Folie stehen später nur Werte aus
`deck/data/deck-data.json`. Die Folien-ID ist zugleich URL-Hash, Schlüssel in deck-data
(`facts.<id>`) und in `deck/data/notizen.json`.

Typ: **Z** = Zusammenhang (in fünf Sekunden verstanden), **S** = Schaufenster (schön oder
lustig), K = Kapitelfolie, T = Titel. **Raten** = erst fragen, nächster Tastendruck löst auf.
**Live** = liest die offene API, fällt auf den Snapshot zurück.

## Ablauf

| Teil | Wer | Minuten |
|---|---|---|
| Start: wer, was, warum, wie | Jan, dann Linus | 5 |
| Ein Blick in den Raum | Jan | 2 |
| 01 Videos & Shorts | Linus | 6 |
| 02 Wie die Szene spricht | Jan | 7 |
| 03 Kommentare | Linus | 6 |
| 04 Rhythmus | Jan | 4 |
| 05 Thumbnails & Titel | Linus | 5 |
| Selbstexperiment FERNBEDIENT | beide | 3 |
| Danke + Fragen | beide | 2 |

Abweichung vom Vorschlag im Prompt: Rhythmus kommt vor Thumbnails & Titel. So wechseln
Jan und Linus wirklich Kapitel für Kapitel, und das Titel-Kapitel mit den A/B-Tests führt
direkt in unser eigenes Experiment, bei dem wir selbst vier Titel getestet haben.

Etwas für den Raum alle drei bis vier Minuten: Raum-Check (Min. 5), erstes Video (8),
acht Minuten (12), erste 1.000 Aufrufe (14), „einfach“ (17), Tempo (18), Herzen (25),
Steckdosen (29), Farbe der Szene (35), elf Titel (37), unser Wachstum (41), Live-Zähler (43).

## Folien

### Start (Jan, ab „wie“ Linus) · 5 Min.

| # | ID | Wer | Min. | Typ | Überschrift (Entwurf) | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 1 | `titel` | Jan | 0,5 | T | YouTube Mining – die deutschsprachige Smart-Home-YouTube-Landschaft im Detail | Dashboard „Datenkrake“, Ansicht „Start“: Titel als Abschnitt, Tile „Datenkrake: läuft seit N Tagen“, Update-Badge (Easter Egg) | – |
| 2 | `wer` | Jan | 0,5 | T | Wer? | zwei person-Karten (Linus @linusrath, Jan @Subnet_Zero), Zustand „Zuhause“ bzw. „Im Discord von Andreas“ | – |
| 3 | `was` | Jan | 1 | S | 39 Kanäle, alles Öffentliche, jede Änderung gespeichert | eine Entitäten-Karte mit sechs Sensoren: Kanäle, Abos (nicht bereinigt), Videos, Aufrufe, Kommentare, Stunden Material | – |
| 4 | `warum` | Jan | 0,75 | S | Warum? Fortwährende, nicht aufhaltbare Eskalation | Logbuch-Karte: Projektgeschichte mit echten Daten (Start der Erfassung, erster Kanal, Kiosk, Open Data) und einem Witz-Eintrag; Reveal: „– oder: Wir verbringen einfach zu viel Zeit miteinander“ | Reveal |
| 5 | `wie` | Linus | 1,25 | Z | Alle fünf Minuten einmal nachgucken | Integrations-Karte „Datenkrake“: Abfrage anonym, Takt 5 Min., Messwerte gesamt, „alle N Sekunden ein Messwert“, Transkripte, Wörter | **Live**: Messwerte seit Vortragsbeginn |
| 6 | `nachgeschaut` | Linus | 0,75 | S | Bei N Videos hat die Datenkrake öfter nachgeschaut, als Menschen sie angesehen haben | große Zahl + ein Beispiel (Abfragen gegen Aufrufe) | Lacher; [Übergabe an Jan] |

### Ein Blick in den Raum (Jan) · 2 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 7 | `raum` | Jan | 1,5 | Z | N von 39 Kanälen – aber zwei Drittel der Aufrufe sitzen hier | Reveal 1: person-Badges der Anwesenden (Zustand „Zuhause“); Reveal 2: drei Sensor-Karten Aufrufe, Kommentare, Publikum – Anteile aus den Toggles berechnet | Namen nennen, Raum-Check |
| 8 | `festland` | Jan | 0,5 | S | Die Szene ist kein Archipel, sondern ein Festland | Kanalnetz (analysis_network, Scope `channels`, gespeichertes Layout), Anwesende in Raumfarbe; Satz: N von M Kanalpaaren teilen Kommentierende | [Übergabe an Linus] |

### 01 Videos & Shorts (Linus) · 6 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 9 | `kapitel-videos` | Linus | 0,25 | K | 01 Videos & Shorts | Tab-Wechsel, Markdown-Karte | – |
| 10 | `erste-videos` | Linus | 1,25 | S | Am Anfang war ein Eee PC (dynamisch: ältestes erstes Video im Raum) | Frage „Wessen erstes Video ist das älteste hier im Raum?“; Reveal: Zeitstrahl der ersten Videos aller Anwesenden, ältestes markiert | **Raten** 10 s |
| 11 | `shorts` | Linus | 1 | Z | 2026 wird zum ersten Mal mehr hochkant gefilmt | Shorts und lange Videos je Jahr (zwei Linien oder gruppierte Balken), Markierung 14.07.2021 Shorts-Start; Rekord im Raum: Flotomation N % Shorts | – |
| 12 | `ifa` | Linus | 0,5 | S | Jan Pörtner hat an einem einzigen IFA-Tag 63 Shorts hochgeladen | Uploads je Tag im September 2026 als Streifen, der eine Tag als Spitze | requires `jan_poertner` |
| 13 | `laenger` | Linus | 0,75 | Z | Ein Video ist heute fünfmal so lang wie 2014 | Linie: Median-Dauer langer Videos je Jahr | – |
| 14 | `acht-minuten` | Linus | 1 | Z | Knapp über acht Minuten gibt es doppelt so oft wie knapp darunter | Frage „Was passiert hier bei acht Minuten?“, Histogramm 6–10 Min.; Reveal: Linie bei 8:00 „ab hier Werbung mitten im Video“ | **Raten** 10 s |
| 15 | `abos` | Linus | 0,75 | Z | Seit Juni ging ein Drittel aller neuen Abos an simon42 | sortierte Balken Abo-Zuwachs seit 01.06. je Kanal, Anwesende blau | – |
| 16 | `tausend` | Linus | 1 | Z | Ein neues Video von Spiel und Zeug hat nach 19 Minuten 1.000 Aufrufe | Frage „Wie lange braucht ein neues Video von … für 1.000 Aufrufe?“ (dynamisch: schnellster Anwesender); Reveal: Punktdiagramm Median-Zeit je Kanal im Raum, log. Achse mit Erklärung | **Raten** 10 s; [Übergabe an Jan] |

### 02 Wie die Szene spricht (Jan) · 7 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 17 | `kapitel-sprache` | Jan | 0,25 | K | 02 Wie die Szene spricht | 17 Mio. Wörter aus 8.000 Transkripten – N-mal „Krieg und Frieden“ | – |
| 18 | `einfach` | Jan | 0,75 | Z | In 77 % aller Videos fällt das Wort „einfach“ | Frage „Welches Wort fällt in den meisten Videos?“; Reveal: große Zahl, Platz 2 „natürlich“ | **Raten** 10 s |
| 19 | `tempo` | Jan | 1,25 | Z | Jan Pörtner auf 0,75× ist immer noch schneller als smartrev (dynamisch, Rückfall: Techpool redet doppelt so schnell wie …) | Frage „Wer redet am schnellsten?“; Reveal: sortierte Balken Wörter/Min., Anwesende blau, Linie „Jan Pörtner × 0,75“ | **Raten** 10 s |
| 20 | `fuellwoerter` | Jan | 1 | S | Jeder hat sein Wort | je Anwesendem das Füllwort mit dem höchsten Verhältnis zur Szene; dazu „letztendlich“ (Jan Pörtner) und „letztlich“ (smarterkram) | Lacher |
| 21 | `laengste-woerter` | Jan | 0,75 | S | Das längste Wort, das ihr je gesagt habt | Liste je Anwesendem; Reveal: der Rekord | vorlesen |
| 22 | `hallo` | Jan | 0,5 | S | Hallo, hey, moin – oder erst mal Musik | erste Wörter, Szene gesamt + typische Eröffnungen im Raum; haus:automation: „Hallo und herzlich willkommen“ seit 2025 fast weg | – |
| 23 | `ki` | Jan | 0,75 | Z | 2021 fiel „KI“ alle 110.000 Wörter, heute alle 2.800 | Linie Wörter je „KI“ (oder „KI“ je 100.000 Wörter) je Jahr; Notiz: simon42 fragte vier Wochen nach ChatGPT, ob sein Kanal überflüssig wird | – |
| 24 | `woerterkarte` | Jan | 0,75 | S | Die Szene kennt nur volle Kontrolle oder verlorene | Wörter-Karte (vorhandener Render), langsamer Zoom auf „Kontrolle“ mit „volle“ und „verloren“ | – |
| 25 | `ciao` | Jan | 0,75 | Z | Jedes zweite Video endet mit Ciao – gehört wird es kaum | gemittelte „Meistgesehen“-Kurve über die Laufzeit, am Ende markiert: „hier: Ciao“ | [Übergabe an Linus] |

### 03 Kommentare (Linus) · 6 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 26 | `kapitel-kommentare` | Linus | 0,25 | K | 03 Kommentare | 610.000 Kommentare, 152.000 davon Antworten von euch | – |
| 27 | `danke` | Linus | 1 | Z | Auf jede Enttäuschung kommen zwei Dankeschöns | Balken der Absichten (Dank, Enttäuschung, Lob, Frage …); Zusatz: nur jeder N. Kommentar korrigiert den Creator | – |
| 28 | `herzen` | Linus | 1 | Z | Flotomation herzt jeden zweiten Kommentar (dynamisch) | Frage „Wer verteilt die meisten Herzen?“; Reveal: sortierte Balken Herz-Quote, Anwesende blau | **Raten** 10 s |
| 29 | `antworten` | Linus | 0,75 | Z | Smartzeug antwortet öfter, als kommentiert wird (dynamisch) | Antworten des Creators je 100 Zuschauer-Kommentare, Anwesende | – |
| 30 | `emoji` | Linus | 1 | S | Bei simon42 schlägt 💙 den Daumen | je Anwesendem die drei häufigsten Emoji mit Anzahl (Emoji sind hier Daten) | „Wer erkennt sein Emoji?“ |
| 31 | `besuch` | Linus | 1 | Z | Drei von euch waren schon bei allen hier (dynamisch) | Matrix oder Liste: bei wie vielen anderen Anwesenden ein Creator-Account kommentiert hat; „Stille Verehrung“ Jan Pörtner → Spiel und Zeug | Augenzwinkern |
| 32 | `top-kommentar` | Linus | 0,75 | S | Der meistgelikte Kommentar der Szene | zwei Zitate ohne Verfasser (#1 und „Steckdosen“) | „Hand hoch, wer hat zu wenige Steckdosen?“; [Übergabe an Jan] |

### 04 Rhythmus (Jan) · 4 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 33 | `kapitel-rhythmus` | Jan | 0,25 | K | 04 Rhythmus | – | – |
| 34 | `sonntag` | Jan | 0,75 | Z | Sonntag ist Smart-Home-Tag | Balken lange Videos je Wochentag; Jan Pörtner 92 % sonntags | – |
| 35 | `uhrzeit` | Jan | 1 | S | smarterkram ist vor dem ersten Kaffee online | 24-Stunden-Streifen: mittlere Upload-Uhrzeit 2026 je Anwesendem, dazu Anteil exakt zur vollen Stunde | – |
| 36 | `gleichzeitig` | Jan | 0,75 | S | Am 9. September 2024 gingen zehn Kanäle in 44 Sekunden online | Zeitstrahl der zehn Uploads auf die Sekunde | – |
| 37 | `live-anteil` | Jan | 0,75 | Z | 2026 läuft jedes zweite lange Video live oder als Premiere | Balken Anteil je Jahr; Hinweis: YouTube trennt Livestream und Premiere nicht | – |
| 38 | `saison` | Jan | 0,5 | S | Platzhalter: November/Saison-Fund aus den neuen Kandidaten (sonst „Der Sommerhit der Szene ist eine Sandfilteranlage“) | – | [Übergabe an Linus] |

### 05 Thumbnails & Titel (Linus) · 5 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 39 | `kapitel-thumbnails` | Linus | 0,25 | K | 05 Thumbnails & Titel | Das Schaufenster jedes Videos | – |
| 40 | `farbe` | Linus | 1,25 | S | Die Szene ist rot | Frage „Welche Farbe hat die Szene?“; Reveal: Thumbnail-Karte (vorhandener Render) + „N % rot, bei N von M Kanälen die häufigste Farbe“ | **Raten** 10 s |
| 41 | `gesichter` | Linus | 0,5 | Z | Bei T-Flow ist auf 98 % der Thumbnails ein Gesicht (dynamisch) | sortierte Balken Gesichtsanteil, Anwesende | – |
| 42 | `elf-titel` | Linus | 1,25 | S | Elf Titel für ein Video | Frage „Wie viele Titel hatte dieses Video?“; Reveal: alle Titel mit Zeitraum und Häufigkeit, der Gewinner markiert („das Publikum hat entschieden“) | **Raten** 10 s; requires `simon42` |
| 43 | `kein-rezept` | Linus | 0,75 | Z | Frage oder keine Frage? Das Publikum wählt 57 zu 58 | zwei Balken; Satz: auch im eigenen Kanal sagt kein Merkmal die Aufrufe voraus | – |
| 44 | `sowie` | Linus | 1 | S | „sowie“ gehört smartrev (dynamisch) | Titelwörter mit Besitzer, je Anwesendem eins | [Übergabe an beide] |

### Selbstexperiment FERNBEDIENT (beide) · 3 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 45 | `fernbedient` | beide | 1,5 | S | Das Selbstexperiment: 2 Videos, 10 Shorts, dann Funkstille | Integrations-Karte „FERNBEDIENT – 1 Gerät, N Abos“; Uploads, Aufrufe, A/B-Tests (4 Titel, 4 Thumbnails), Tage seit dem letzten Upload (im Browser gerechnet); Willkommens-Kommentare der Anwesenden | – |
| 46 | `champion` | beide | 1,5 | Z | Wachstums-Champion der Szene. Relativ. | Verlaufsgraph Abos wie HA-History; „Unsere N Abos holt simon42 in 4,7 Std.“ | **Live**: Abo-Sensor FERNBEDIENT |

### Danke (beide) · 2 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 47 | `hof` | Jan | 0,75 | S | Die Datenkrake war schon mal auf dem Hof | Hühner in N Videos, Gastspiel in N, „PURE Community Liebe!“, Flos längstes Video | [zu Andreas schauen] |
| 48 | `live-raum` | Linus | 0,5 | Z | Seit Beginn des Vortrags haben eure Videos N Aufrufe bekommen | großer Live-Zähler, Anwesende | **Live** |
| 49 | `danke` | beide | 0,75 | T | Danke! | „Das häufigste Gefühl in euren Kommentarspalten“, N-mal; Reveal: Assist-Dialog „Fragen?“ | Fragen |

49 Folien, 40 Minuten. Die Kandidaten der Explorer ersetzen schwächere Folien
(`gesichter`, `saison`, `antworten`), sobald sie vorliegen.

## Daten je Folie

Jede Zahl kommt aus `deck/data/deck-data.json` (`facts.<id>`), gerechnet von
`scripts/build_deck_data.py` aus `scripts/sql/<id>.sql` auf dem Snapshot. Nur 39
Kiosk-Kanäle. Was von den Toggles abhängt, wird je Kanal gespeichert und im Browser
summiert.

- `titel`: Tage seit Beginn der Erfassung.
- `was`: Kanäle, Abos (Summe, nicht bereinigt), Videos, Aufrufe (channel_stats, aktuell), Kommentare (comment_counts.total_fetched), Stunden Material (lange Videos + Shorts, duration_s).
- `warum`: Daten für das Logbuch: erster Messwert, Zahl der Kanäle damals und heute, erster Kiosk-Tag falls ableitbar.
- `wie`: Messwerte gesamt (video_stats + channel_stats), Sekunden je Messwert seit Beginn, Transkripte, Wörter; Live-Abfrage für neue Messwerte.
- `nachgeschaut`: Videos mit mehr Abfragen als Aufrufen, ein Beispiel (Kanal, Titel, Abfragen, Aufrufe).
- `raum`: je Kanal Aufrufe gesamt, Kommentare gesamt, dazu Kommentierenden-Muster für den Publikumsanteil (siehe unten).
- `festland`: Kanalnetz-Knoten mit Layout-Koordinaten und Kanten (Gewicht), Kanalpaare mit gemeinsamen Kommentierenden / alle Paare (nur 39).
- `erste-videos`: je Kanal das älteste noch öffentliche Video (Datum, Titel).
- `shorts`: Shorts und lange Videos je Jahr; Shorts-Anteil je Kanal.
- `ifa`: Uploads je Tag Jan Pörtner im Sept. 2026, Maximum.
- `laenger`: Median-Dauer langer Videos je Jahr (ohne Livestreams/Premieren, Jahre ≥ 40 Videos), Anteil unter 5 Min.
- `acht-minuten`: Histogramm der Dauer 6:00–10:00 in 10-s-Klassen seit 2022, Verhältnis 8:00–8:30 zu 7:30–8:00.
- `abos`: Abo-Zuwachs je Kanal seit gemeinsamem Starttag im Juni (Tagesmaxima, Glitch-Filter), Anteil.
- `tausend`: Median-Zeit bis 1.000 Aufrufe je Kanal (neue Videos, hot tier, nach 24.08. getrennt prüfen).
- `kapitel-sprache`: Wörter gesamt, Transkripte, Verhältnis zu „Krieg und Frieden“ (Wortzahl der dt. Übersetzung angeben).
- `einfach`: Anteil Videos mit „einfach“, Platz 2 und 3.
- `tempo`: Wörter/Min. je Kanal, Median der Szene.
- `fuellwoerter`: je Kanal das Füllwort mit dem höchsten Verhältnis zur Szene (Rate, Verhältnis, Anzahl); „letztendlich“/„letztlich“-Anteile.
- `laengste-woerter`: je Kanal das längste Wort ohne Bindestrich (Wort, Länge).
- `hallo`: Anteile der ersten Wörter, je Kanal die typische Eröffnung und ihr Anteil; haus:automation „Hallo und herzlich willkommen“ je Jahr.
- `ki`: „KI“ je 100.000 Wörter je Jahr, Kanäle mit Anstieg.
- `woerterkarte`: nur Asset; Zahlen zu Kontrolle/volle/verloren aus dem Keyword-Graph, falls gezeigt.
- `ciao`: Abschiedswörter-Anteile; gemittelte Heatmap-Kurve (100 Segmente), Wert am Ende relativ zum Maximum.
- `kapitel-kommentare`: Kommentare gesamt, Creator-Antworten.
- `danke`: Absichten summiert (Dank, Enttäuschung, Lob, Frage …), Korrektur-Quote.
- `herzen`: Herz-Quote je Kanal (ab 200 Kommentaren), Herzen absolut.
- `antworten`: Creator-Antworten je 100 Zuschauer-Kommentare je Kanal.
- `emoji`: Top-3-Emoji je Kanal mit Anzahl.
- `besuch`: Matrix Creator-Account → Kanal (Anzahl Kommentare) für alle 39, aus Prod (nur Creator-Accounts der 39 Kanäle, keine Privatpersonen).
- `top-kommentar`: zwei Kommentare mit Likes, Video-Titel, Kanal, ohne Verfasser.
- `sonntag`: lange Videos je Wochentag; je Kanal häufigster Wochentag seit 2025 und Anteil.
- `uhrzeit`: zirkuläres Mittel der Upload-Uhrzeit 2026 je Kanal, Anteil exakt :00:00, Wochenendanteil.
- `gleichzeitig`: die Uploads vom 09.09.2024 um 17 Uhr (Kanal, Sekunde, Titel), Name des Gemeinschaftsprojekts.
- `live-anteil`: Anteil was_livestream an langen Videos je Jahr; Rekordkanal, Anwesender mit höchstem Anteil.
- `kapitel-thumbnails`, `farbe`: Anteil rot, Kanäle mit Rot als häufigster Farbe; Thumbnail-Karte als Asset.
- `gesichter`: Gesichtsanteil je Kanal.
- `elf-titel`: alle Titel des Videos mit erstem/letztem Sehen, observation_n, kanonisch; Gesamtzahl Titel, Videos mit mehr als einem Titel/Thumbnail.
- `kein-rezept`: Duelle mit genau einem Fragezeichen und wie das Publikum gewählt hat.
- `sowie`: je Kanal das Titelwort mit dem höchsten Besitzanteil (Wort, Kanal-Anzahl, Gesamt).
- `fernbedient`: Uploads (Videos, Shorts), Aufrufe, Titel- und Thumbnail-Varianten des ersten Videos, Datum letzter Upload, Abos; Willkommens-Kommentare von Creator-Accounts (aus Prod, nur Creator der 39).
- `champion`: Abo-Verlauf FERNBEDIENT je Tag; Zeit, die simon42 und Spiel und Zeug für dieselbe Zahl Abos brauchen.
- `hof`: Videos mit Hühnern, Traktoren, „Gastspiel“; smarterkram-Titel zum ersten Gastspiel; Flos längstes Video.
- `live-raum`: Aufrufe je Kanal zum Snapshot (Basis für den Live-Zähler).
- `danke`: Anzahl „Danke“-Absicht.

**Publikumsanteil im Raum:** Anteil der kanalübergreifend Kommentierenden, die bei mindestens
einem anwesenden Kanal kommentiert haben. Gespeichert wird nur eine Häufigkeitstabelle der
Kanal-Muster (welche der 39 Kanäle, als Bitmaske) mit Anzahl, ohne IDs; der Browser
summiert die Muster, die einen anwesenden Kanal enthalten.
