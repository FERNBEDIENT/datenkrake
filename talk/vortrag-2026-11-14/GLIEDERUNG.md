# Gliederung: Datenkrake beim Gastspiel, 14.11.2026

Stand: 30.10.2026, zweite Fassung (mit den neuen Kandidaten aus `kandidaten/raum/` und
`kandidaten/szene/`). Zahlen in den Überschriften sind Entwürfe; auf der Folie stehen nur
Werte aus `deck/data/deck-data.json`. Die Folien-ID ist zugleich URL-Hash, Schlüssel in
deck-data (`facts.<id>`) und in `deck/data/notizen.json`.

Typ: **Z** = Zusammenhang (in fünf Sekunden verstanden), **S** = Schaufenster (schön oder
lustig), K = Kapitelfolie, T = Titel. **Raten** = erst fragen, nächster Tastendruck löst auf.
**Live** = liest die offene API, fällt auf den Snapshot zurück. „dynamisch“ = Überschrift
und Antwort werden aus den Anwesenden gewählt.

## Ablauf

| Teil | Wer | Minuten |
|---|---|---|
| Start: wer, was, warum, wie | Jan, dann Linus | 4,75 |
| Ein Blick in den Raum | Jan | 2 |
| 01 Videos & Shorts | Linus | 6,25 |
| 02 Wie die Szene spricht | Jan | 7 |
| 03 Kommentare | Linus | 5,75 |
| 04 Rhythmus | Jan | 4 |
| 05 Thumbnails & Titel | Linus | 5 |
| Selbstexperiment FERNBEDIENT | beide | 3 |
| Danke + Fragen | beide | 2 |

50 Folien, knapp 40 Minuten. Abweichung vom Vorschlag im Prompt: Rhythmus kommt vor
Thumbnails & Titel. So wechseln Jan und Linus wirklich Kapitel für Kapitel, und das
Titel-Kapitel mit den A/B-Tests führt direkt in unser eigenes Experiment, bei dem wir
selbst vier Titel getestet haben.

Acht Rate-Momente: erstes Video (Min. 8), acht Minuten (11), „einfach“ (15), Tempo (16),
Herzen (24), Update-Rennen (31), Farbe der Szene (35), elf Titel (37). Dazwischen Namen,
Lacher und die Live-Zähler, sodass alle drei bis vier Minuten etwas für den Raum kommt.

## Folien

### Start (Jan, ab „wie“ Linus) · 4,75 Min.

| # | ID | Wer | Min. | Typ | Überschrift (Entwurf) | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 1 | `titel` | Jan | 0,5 | T | YouTube Mining – die deutschsprachige Smart-Home-YouTube-Landschaft im Detail | Dashboard „Datenkrake“, Ansicht „Start“: Titel als Abschnitt, Tile „Datenkrake: läuft seit N Tagen“, Update-Badge (Easter Egg) | – |
| 2 | `wer` | Jan | 0,5 | T | Wer? | zwei person-Karten (Linus @linusrath, Jan @Subnet_Zero), Zustand „Zuhause“ bzw. „Im Discord von Andreas“ | – |
| 3 | `was` | Jan | 1 | S | 39 Kanäle, alles Öffentliche, jede Änderung gespeichert | eine Entitäten-Karte mit sechs Sensoren: Kanäle, Abos (nicht bereinigt), Videos, Aufrufe, Kommentare, Stunden Material | – |
| 4 | `warum` | Jan | 0,75 | S | Warum? Fortwährende, nicht aufhaltbare Eskalation | Logbuch-Karte: Projektgeschichte mit echten Daten (Start der Erfassung 25.05.2026, Kiosk, Open Data) und ein Witz-Eintrag; Reveal: „– oder: Wir verbringen einfach zu viel Zeit miteinander“ | Reveal; [Übergabe an Linus] |
| 5 | `wie` | Linus | 1,25 | Z | Alle fünf Minuten einmal nachgucken | Integrations-Karte „Datenkrake“: Abfrage anonym, Takt 5 Min., Messwerte gesamt, „alle N Sekunden ein Messwert“, Transkripte, Wörter | **Live**: neue Messwerte seit Vortragsbeginn |
| 6 | `abfragen` | Linus | 0,75 | S | Wir haben die Abozahl von haus:automation 26.625-mal abgefragt, sie hat sich einmal geändert | Verlaufsgraph wie HA-History: flache Linie mit einer Stufe (136.000 → 137.000, Juli); daneben Szene gesamt: N von M Abfragen mit Änderung | Lacher; requires `haus_automation`; [Übergabe an Jan] |

### Ein Blick in den Raum (Jan) · 2 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 7 | `raum` | Jan | 1,5 | Z | N von 39 Kanälen – aber zwei Drittel der Aufrufe sitzen hier | Reveal 1: person-Badges der Anwesenden („Zuhause“); Reveal 2: drei Sensor-Karten Aufrufe, Kommentare, Publikum – Anteile aus den Toggles berechnet | Namen nennen |
| 8 | `festland` | Jan | 0,5 | S | Die Szene ist kein Archipel, sondern ein Festland | Kanalnetz (gespeichertes Layout), Anwesende in Raumfarbe; Callout: engstes Publikum im Raum (dynamisch; Standard haus:automation und verdrahtet, 2.091 gemeinsame Kommentierende, Podcast 2018 in derselben Sekunde gestartet) | [Übergabe an Linus] |

### 01 Videos & Shorts (Linus) · 6,25 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 9 | `kapitel-videos` | Linus | 0,25 | K | 01 Videos & Shorts | Tab-Wechsel, Markdown-Karte | – |
| 10 | `erste-videos` | Linus | 1,25 | S | Am Anfang war ein Eee PC (dynamisch: ältestes erstes Video im Raum) | Frage „Wessen erstes Video ist das älteste hier im Raum?“; Reveal: Zeitstrahl der ersten Videos aller Anwesenden, ältestes markiert | **Raten** 10 s |
| 11 | `shorts` | Linus | 1 | Z | 2026 wird zum ersten Mal mehr hochkant gefilmt | Shorts und lange Videos je Jahr, Markierung 14.07.2021 Shorts-Start; Rekord im Raum: Flotomation N % Shorts | – |
| 12 | `ifa` | Linus | 0,5 | S | Jan Pörtner hat an einem einzigen IFA-Tag 63 Shorts hochgeladen | Uploads je Tag im September 2026 als Streifen, der eine Tag als Spitze | requires `jan_poertner` |
| 13 | `laenger` | Linus | 0,75 | Z | Ein Video ist heute fünfmal so lang wie 2014 | Linie: Median-Dauer langer Videos je Jahr | – |
| 14 | `acht-minuten` | Linus | 1 | Z | Knapp über acht Minuten gibt es doppelt so oft wie knapp darunter | Frage „Was passiert hier bei acht Minuten?“, Histogramm 6–10 Min.; Reveal: Linie bei 8:00 „ab hier Werbung mitten im Video“ | **Raten** 10 s |
| 15 | `abos` | Linus | 0,75 | Z | Seit Juni ging ein Drittel aller neuen Abos an simon42 | sortierte Balken Abo-Zuwachs seit Juni; Notiz: relativ wächst nur smarterkram gleich schnell | – |
| 16 | `serverschrank` | Linus | 0,75 | Z | Richard Polzer gewann von Juni bis Oktober 7 Abos – dann kam der Serverschrank | Abo-Verlauf als Stufenlinie: flach, dann +102 in elf Tagen; Kontext: 32.000 Aufrufe | requires `richard_polzer`; [Übergabe an Jan] |

### 02 Wie die Szene spricht (Jan) · 7 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 17 | `kapitel-sprache` | Jan | 0,25 | K | 02 Wie die Szene spricht | 17 Mio. Wörter aus 8.000 Transkripten – N-mal „Krieg und Frieden“ | – |
| 18 | `einfach` | Jan | 0,75 | Z | In 77 % aller Videos fällt das Wort „einfach“ | Frage „Welches Wort fällt in den meisten Videos?“; Reveal: große Zahl, Platz 2 „natürlich“ | **Raten** 10 s |
| 19 | `tempo` | Jan | 1,25 | Z | Jan Pörtner auf 0,75× ist immer noch schneller als smartrev (dynamisch, Rückfall: Techpool redet doppelt so schnell wie …) | Frage „Wer redet am schnellsten?“; Reveal: sortierte Balken Wörter/Min., Anwesende blau, Linie „Jan Pörtner × 0,75“ | **Raten** 10 s |
| 20 | `fuellwoerter` | Jan | 1 | S | Jeder hat sein Wort | je Anwesendem das Füllwort mit dem höchsten Verhältnis zur Szene; dazu „letztendlich“ (Jan Pörtner) und „letztlich“ (smarterkram) | Lacher |
| 21 | `laengste-woerter` | Jan | 0,75 | S | Das längste Wort, das ihr je gesagt habt | Liste je Anwesendem; Reveal: der Rekord | vorlesen |
| 22 | `besitzer` | Jan | 0,75 | S | Manche Wörter gehören einer einzigen Person (dynamisch) | drei Zeilen: „offenbar“ 508 von 530 (Andreas), „Däumchen“ 287 von 293 (Jörg), „YAML“ am häufigsten je Wort bei Olli, bei Andreas nie; je Zeile nurWennDa | „Wer sagt ‚offenbar‘?“ |
| 23 | `ki` | Jan | 0,75 | Z | 2021 fiel „KI“ alle 110.000 Wörter, heute alle 2.800 | Linie „KI“ je 100.000 Wörter je Jahr; Notiz: simon42 fragte vier Wochen nach ChatGPT, ob sein Kanal überflüssig wird | – |
| 24 | `woerterkarte` | Jan | 0,75 | S | Die ganze Szene auf einer Karte: Wörter, die oft zusammen fallen, liegen nah beieinander | Wörter-Karte (`assets/karten/woerter-gesamt.jpg`), ruhiger Zoom in eine Gegend; keine Aussage über „Kontrolle“, weil sie für die 39 Kanäle nicht trägt (die Karte stammt vom 12.09. und enthält alle erfassten Kanäle) | – |
| 25 | `ciao` | Jan | 0,75 | Z | Jedes zweite Video endet mit Ciao – gehört wird es kaum | gemittelte „Meistgesehen“-Kurve über die Laufzeit, am Ende markiert: „hier: Ciao“ | [Übergabe an Linus] |

### 03 Kommentare (Linus) · 5,75 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 26 | `kapitel-kommentare` | Linus | 0,25 | K | 03 Kommentare | 610.000 Kommentare, 152.000 davon Antworten von euch | – |
| 27 | `stimmung` | Linus | 1 | Z | Auf jede Enttäuschung kommen zwei Dankeschöns | Balken der Absichten (Dank, Enttäuschung, Lob, Frage …); Zusatz: nur jeder N. Kommentar korrigiert den Creator | – |
| 28 | `herzen` | Linus | 1 | Z | Flotomation herzt jeden zweiten Kommentar (dynamisch) | Frage „Wer verteilt die meisten Herzen?“; Reveal: sortierte Balken Herz-Quote, Anwesende blau | **Raten** 10 s |
| 29 | `antworten` | Linus | 0,75 | Z | Smartzeug antwortet öfter, als kommentiert wird (dynamisch) | Antworten des Creators je 100 Zuschauer-Kommentare, Anwesende | – |
| 30 | `emoji` | Linus | 1 | S | Bei simon42 schlägt 💙 den Daumen | je Anwesendem die drei häufigsten Emoji mit Anzahl (Emoji sind hier Daten) | „Wer erkennt sein Emoji?“ |
| 31 | `besuch` | Linus | 1 | Z | Drei von euch waren schon bei allen hier (dynamisch) | bei wie vielen anderen Anwesenden ein Creator-Account kommentiert hat; „Stille Verehrung“ Jan Pörtner → Spiel und Zeug | Augenzwinkern; braucht Prod-Aggregat |
| 32 | `top-kommentar` | Linus | 0,75 | S | Der meistgelikte Kommentar der Szene | zwei Zitate ohne Verfasser (#1 und „Steckdosen“) | „Hand hoch, wer hat zu wenige Steckdosen?“; [Übergabe an Jan]; braucht Prod-Aggregat |

### 04 Rhythmus (Jan) · 4 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 33 | `kapitel-rhythmus` | Jan | 0,25 | K | 04 Rhythmus | – | – |
| 34 | `sonntag` | Jan | 0,5 | Z | Sonntag ist Smart-Home-Tag | Balken lange Videos je Wochentag; Jan Pörtner 92 % sonntags | – |
| 35 | `uhrzeit` | Jan | 0,75 | S | smarterkram ist vor dem ersten Kaffee online | 24-Stunden-Streifen: mittlere Upload-Uhrzeit 2026 je Anwesendem, dazu Anteil exakt zur vollen Stunde | – |
| 36 | `rennen` | Jan | 1 | Z | Kommt ein Home-Assistant-Update, ist Smartzeug fast immer zuerst online (dynamisch) | Frage „Wer ist beim monatlichen Update als Erster online?“; Reveal: Punktstreifen je Monat (Sieger je Release), Zähler 36 / 13 / 1; die zwei knappsten Rennen als Callout | **Raten** 10 s |
| 37 | `serie` | Jan | 0,5 | S | Andreas hat seit 164 Wochen keine Woche ohne Video (dynamisch) | längste Wochenserien im Raum als Balken; Simon 158 und läuft noch; Andreas 92 von 95 Samstagen, auch am Tag des ersten Gastspiels | – |
| 38 | `gleichzeitig` | Jan | 0,5 | S | Am 9. September 2024 gingen zehn Kanäle in 44 Sekunden online | Zeitstrahl der zehn Uploads auf die Sekunde | – |
| 39 | `saison` | Jan | 0,5 | S | Das Weihnachtsvideo der Szene kommt um den 10. Dezember | Streifen je Saison: Weihnachtstitel von Sept. bis Jan., Median markiert; frühester (T-Flow, 18.09.) und spätester (Flo, 19.01.) | [Übergabe an Linus] |

### 05 Thumbnails & Titel (Linus) · 5 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 40 | `kapitel-thumbnails` | Linus | 0,25 | K | 05 Thumbnails & Titel | Das Schaufenster jedes Videos | – |
| 41 | `farbe` | Linus | 1,25 | S | Die Szene ist rot | Frage „Welche Farbe hat die Szene?“: Thumbnail-Karte aus dem gespeicherten Layout, alle Punkte grau; Reveal: Punkte färben sich in ihrer dominanten Farbe + „N % rot, bei N von M Kanälen die häufigste Farbe“ | **Raten** 10 s |
| 42 | `gesichter` | Linus | 0,5 | Z | Bei T-Flow ist auf 98 % der Thumbnails ein Gesicht (dynamisch) | sortierte Balken Gesichtsanteil, Anwesende | – |
| 43 | `elf-titel` | Linus | 1,25 | S | Elf Titel für ein Video | Frage „Wie viele Titel hatte dieses Video?“; Reveal: alle Titel mit Zeitraum und Häufigkeit, der Gewinner markiert („das Publikum hat entschieden“) | **Raten** 10 s; requires `simon42` |
| 44 | `kein-rezept` | Linus | 0,75 | Z | Frage oder keine Frage? Das Publikum wählt 57 zu 58 | zwei Balken; Satz: auch im eigenen Kanal sagt kein Merkmal die Aufrufe voraus | – |
| 45 | `sowie` | Linus | 1 | S | „sowie“ gehört smartrev (dynamisch) | Titelwörter mit Besitzer, je Anwesendem eins; dazu der erste Shelly-Titel der Szene (smartrev, 22 Std. vor haus:automation) | [Übergabe an beide] |

### Selbstexperiment FERNBEDIENT (beide) · 3 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 46 | `fernbedient` | beide | 1,5 | S | Das Selbstexperiment: 2 Videos, 10 Shorts, dann Funkstille | Integrations-Karte „FERNBEDIENT – 1 Gerät, N Abos“; Uploads, Aufrufe, A/B-Tests (4 Titel, 4 Thumbnails), Tage seit dem letzten Upload (im Browser gerechnet); Willkommens-Kommentare der Anwesenden | braucht Prod-Aggregat für die Zitate |
| 47 | `champion` | beide | 1,5 | Z | Wachstums-Champion der Szene. Relativ. | Verlaufsgraph Abos wie HA-History; „Unsere N Abos holt simon42 in 4,7 Std.“ | **Live**: Abo-Sensor FERNBEDIENT mit „zuletzt geändert vor N Tagen“ |

### Danke (beide) · 2 Min.

| # | ID | Wer | Min. | Typ | Überschrift | Form | Interaktion |
|---|---|---|---|---|---|---|---|
| 48 | `hof` | Jan | 0,75 | S | Das Gastspiel kam schon in 26 Videos vor | „neben der IFA so das größte Smart-Home-Event Deutschlands“ (Podcast smarterkram/T-Flow), Hühner in N Videos, nur drei echte Traktoren (der Rest ist verhörter „Aktor“), die Talks vom ersten Gastspiel kamen 271 Tage später online | [zu Andreas schauen]; Lacher am Ende |
| 49 | `live-raum` | Linus | 0,5 | Z | Seit Beginn des Vortrags haben eure Videos N Aufrufe bekommen | großer Live-Zähler; darunter das Video von Andreas von heute Morgen als Entitätszeile | **Live** |
| 50 | `danke` | beide | 0,75 | T | Danke! | „Das häufigste Gefühl in euren Kommentarspalten“, N-mal; Reveal: Assist-Dialog „Fragen?“ | Fragen |

Herausgenommen gegenüber der ersten Fassung: „Bei 500 Videos öfter nachgeschaut als
angesehen“ (durch `abfragen` ersetzt, die Zahl kommt in die Notiz), „erste 1.000 Aufrufe“,
„Hallo, hey, moin“, „2026 ist jedes zweite lange Video live“ (Premieren-Falle macht die
Aussage schwach). Nicht genommen: der Likes-Rekord am ersten Tag (das Video handelt von
Simons Kündigung), „smart home & more lädt seit Juli nicht mehr hoch“.

## Daten je Folie

Jede Zahl kommt aus `deck/data/deck-data.json` (`facts.<id>`), gerechnet von
`scripts/build_deck_data.py` aus `scripts/sql/<id>.sql` auf dem Snapshot. Nur 39
Kiosk-Kanäle. Was von den Toggles abhängt, wird je Kanal gespeichert und im Browser
summiert. Für die neuen Folien liegen geprüfte Abfragen in `kandidaten/raum/sql/` und
`kandidaten/szene/sql/` (Datei in Klammern).

- `titel`: Tage seit Beginn der Erfassung.
- `was`: Kanäle, Abos (Summe, nicht bereinigt), Videos, Aufrufe (channel_stats, aktuell), Kommentare (comment_counts.total_fetched), Stunden Material.
- `warum`: Daten für das Logbuch: erster Messwert, Zahl der Kanäle damals und heute.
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
- `kapitel-sprache`: Wörter gesamt, Transkripte, Verhältnis zu „Krieg und Frieden“.
- `einfach`: Anteil Videos mit „einfach“, Platz 2 und 3.
- `tempo`: Wörter/Min. je Kanal, Median der Szene.
- `fuellwoerter`: je Kanal das Füllwort mit dem höchsten Verhältnis zur Szene; „letztendlich“/„letztlich“.
- `laengste-woerter`: je Kanal das längste Wort ohne Bindestrich.
- `besitzer`: „offenbar“, „Däumchen“ je Kanal; „YAML“ je 100.000 Wörter je Kanal mit Schreibvarianten („Jammel“) (raum 02, 12).
- `ki`: „KI“ je 100.000 Wörter je Jahr.
- `woerterkarte`: nur Asset.
- `ciao`: Abschiedswörter-Anteile; gemittelte Heatmap-Kurve, Wert am Ende relativ zum Maximum.
- `kapitel-kommentare`: Kommentare gesamt, Creator-Antworten.
- `stimmung` (Fakt `danke`): Absichten summiert, Korrektur-Quote.
- `herzen`: Herz-Quote je Kanal, Herzen absolut.
- `antworten`: Creator-Antworten je 100 Zuschauer-Kommentare je Kanal.
- `emoji`: Top-3-Emoji je Kanal mit Anzahl.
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
