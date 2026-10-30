# Entscheidungen

Was ohne Rückfrage entschieden wurde, eine Zeile je Entscheidung.

## Ablauf und Inhalt

- Rhythmus (Jan) kommt vor Thumbnails & Titel (Linus), damit Jan und Linus sich mit jedem Kapitel abwechseln und das A/B-Kapitel direkt ins eigene Experiment mit vier getesteten Titeln führt.
- Kapitel neu nummeriert: 01 Videos & Shorts, 02 Sprache, 03 Kommentare, 04 Rhythmus, 05 Thumbnails & Titel.
- 49 Folien für 40 Minuten, Kapitelfolien mitgezählt, Reveals nicht.
- Folien, die Creator vergleichen (Tempo, Herzen, Titelwörter, erstes Video), wählen bei Abwesenheit Überschrift und Antwort aus den Anwesenden und werden nicht übersprungen; nur Folien über genau einen Creator haben `requires` und fallen weg.
- FERNBEDIENT zählt nie zu „N von 39 Kanälen sind hier“; in den Personen-Einstellungen steht es als „Linus & Jan“.
- Die zwei „?“ aus anwesend.xlsx (Smartzeug, smart home & more) stehen als anwesend, aber „unsicher“ in anwesend.json.
- „Jan“ allein meint immer den Sprecher, der Creator heißt in Folien und Notizen immer „Jan Pörtner“.
- Aus den neuen Kandidaten kommen sieben Folien dazu (Abfragen bei haus:automation, Serverschrank, Wörter mit Besitzer, Update-Rennen, Wochenserien, Weihnachtsvideo, neue Hof-Folie); dafür fallen „öfter nachgeschaut als angesehen“, „erste 1.000 Aufrufe“, „Hallo, hey, moin“ und „jedes zweite lange Video live“ heraus.
- Die Hof-Folie wird umgebaut: „PURE Community Liebe!“ gehörte zum HA-Meetup in Hürth, nicht zum Gastspiel, und die meisten „Traktoren“ sind verhörte „Aktoren“.
- Der Likes-Rekord am ersten Tag (simon42) bleibt draußen, weil das Video von Simons Kündigung handelt; „smart home & more lädt seit Juli nicht hoch“ ebenso.
- Live-Folien: Messwerte seit Vortragsbeginn (`wie`), Aufrufe der Anwesenden seit Vortragsbeginn mit dem Video von Andreas vom Morgen (`live-raum`), Abo-Sensor FERNBEDIENT mit „zuletzt geändert“ (`champion`). Kein tickender Abo-Zähler, weil sich in 40 Minuten fast keine Abozahl ändert.
- Die Thumbnail-Karte wird im Browser aus dem gespeicherten Layout (`analysis_network`, Scope `thumbnails`) gezeichnet, nicht neu berechnet; so kann sie beim Auflösen von Grau in Farbe wechseln.
- Die Wörter-Karte kommt als Ausschnitt aus der vorhandenen Kachel-Pyramide (`scripts/crop_woerterkarte.py`); sie zeigt nur Wörter, keine Kanäle.

## Daten

- Arbeits-Snapshot vom 30.10.2026, 03:09:50 UTC, aus dem öffentlichen Replikat; Kiosk-Sichtbarkeit am selben Tag aus Prod gelesen (39 sichtbar, dieselben 8 verborgen wie am 18.10.).
- Die Datenpipeline arbeitet nur auf dem offenen Snapshot. Was die privaten Kommentare braucht (Creator kommentieren bei Creatorn, meistgelikte Kommentare, Willkommens-Kommentare, Publikumsanteil im Raum), kommt als reine Aggregat-CSV dazu und ist bis dahin als „pending“ markiert.
- Lesezugriffe auf die Produktionsdatenbank sind in dieser Sitzung gesperrt. Die vier Prod-Aggregate (`scripts/prod_sql/*.sql`) sind geschrieben, aber nicht gelaufen; ihre Folien überspringen sich bzw. zeigen den Ersatz aus den offenen Daten, bis die CSVs in `data/csv-<datum>/prod/` liegen.
- Die Wörter-Karte bleibt reines Schaufenster ohne die These „volle Kontrolle oder verloren“: Mit nur den 39 Kanälen steht „verloren“ in 3 Videos neben „Kontrolle“, das trägt keine Überschrift.
- Die Kommentar-Stimmungsfolie heißt `stimmung`, damit `danke` eindeutig die Schlussfolie ist; beide lesen den Fakt `danke`.
- Das engste Publikum im Raum wird live aus den Anwesenden gewählt; mit der Standardliste sind das smarterkram und T-Flow, die Podcast-Geschichte von haus:automation und verdrahtet kommt in die Notiz.
- Publikumsanteil im Raum: gespeichert wird nur eine Tabelle „Kanal-Muster → Anzahl“ ohne IDs; der Browser summiert die Muster mit mindestens einem anwesenden Kanal.

## Technik

- Reines HTML, CSS und klassische Script-Tags ohne Build-Schritt, damit eine geänderte JSON-Datei nach dem Neuladen wirkt; gestartet über einen lokalen Python-Server (`start.cmd`, `start.sh`).
- Kanal-Schlüssel im Stil von Home-Assistant-Objekt-IDs (`spiel_und_zeug`, `jan_poertner`), festgelegt in `deck/CONTRACT.md`.
- Farbbedeutung auf jeder Folie gleich: Raumfarbe = HA-Primärblau, eine Akzentfarbe für den Rekord oder die Antwort, alles andere HA-Grau.
- Playwright läuft über `NODE_PATH` auf die node_modules eines anderen Checkouts (nur lesend), weil es in diesem Repo nicht installiert ist.

## Design (aus der Kit- und Engine-Arbeit)

- Design-Tokens aus home-assistant/frontend 20260930.5 (HA 2026.10.4, aktuelles Stable), Vorlage demo.home-assistant.io im dunklen Theme; Quellen und Abweichungen in `design/HA_TOKENS.md`.
- Auf dem Beamer wird HA mit Zoom 2 gezeichnet (Fließtext 28 px, Überschrift 56 px, nichts unter 20 px); Referentenansicht und Personen-Seite in Zoom 1.
- Kartenhintergrund `#202020` statt `#1c1c1c` und Trennlinien mit Alpha 0,16 statt 0,12, damit Karten auf einem blassen Beamer sichtbar bleiben.
- Bedeutungsfarben: Raum `#009ac7` (HA-Primärfarbe), Rekord/Antwort `#ff9800` (HA-Akzent), Rest `#7a7a7a` (HA neutral-50).
- Die Folienüberschrift sitzt dort, wo HA in der Sections-Ansicht den Kopf hat; ein 12-Spalten-Raster, höchstens drei Karten.
- Die eingeklappte HA-Seitenleiste bleibt auf jeder Folie sichtbar; die Kapitel sind die Ansicht-Tabs oben.
- Balken voll mit abgerundetem Ende (wie HAs Energie-Ansicht), Linien 2 px, Diagramme als SVG, damit sie in jeder Größe scharf bleiben.
- Folienwechsel als 250-ms-Überblendung, nichts fliegt über die Bühne.
- `serve.py` (Port 8714) statt `python -m http.server`, weil der einfache Server bei drei gleichzeitigen Seiten (Referentenansicht) Verbindungen abwies.
- Die Uhr startet beim ersten Weiterschalten, misst je Teil und Folie, `t` setzt zurück; gedruckte Notizen zeigen bei „nur wenn da“ beide Varianten.
- Druck- und Vorschaumodus fragen nichts live ab und setzen „jetzt“ auf den Snapshot.

## Daten (aus der Pipeline)

- Aufrufe je Kanal sind die Summe der höchsten Messung je Video; `channel_stats.total_views` ist im offenen Schema leer.
- „Kommentare“ ist `analysis_comments_channel.totalComments` wie im Kiosk und bei Jan.
- Premieren bleiben überall drin; nur Livestreams ab 60 Minuten fallen bei Länge, Abschied und Heatmap heraus.
- Tempo und „einfach“ nach der Kiosk-Formel nachgebaut; „einfach“ direkt aus den Transkripten gezählt gibt dieselben 77,1 %.
- Rot = Farbton 330° bis 30° bei mindestens 25 % Sättigung; reproduziert Jans 27 %.
- Gemeinsamer Starttag für Abo-Vergleiche: 20.06.2026, Tagesmaxima.
- „Zur vollen Stunde“ = Minute 0 (nicht Sekunde 0), sonst fallen fast alle geplanten Uploads heraus.
- Die Textmenge wird in Bibeln angegeben („Halbe Bibel? Nein, 25 Bibeln.“), nicht mehr in „Krieg und Frieden“. Eine geprüfte Wortzahl für eine deutsche Bibel war nicht zu finden, darum ist die Lutherbibel 1912 (gemeinfrei, eBible.org, 66 Bücher ohne Apokryphen) selbst gezählt, mit derselben Wortregel wie die Transkripte: 696.962 Wörter (`scripts/bibel_woerter.py`).
- Die Traktor-Treffer sind von Hand eingeordnet (`hof.sql`); neue Treffer am 12.11. erscheinen als `traktor_unlabelled`.

## Aus dem Bau der Folien

- Wo eine Überschrift aus den Daten nicht trägt, steht die Datenaussage: `wie` sagt „alle 3,4 Sekunden ein neuer Messwert“ statt „alle fünf Minuten nachgucken“ (die fünf Minuten sind Konfiguration, nicht Daten), `raum` sagt „sechs von zehn Aufrufen“ statt „zwei Drittel“, `saison` sagt „um den 8. Dezember“ statt „10. Dezember“.
- `serie` nennt beide Serien und keine Prognose; dass simon42 den Rekord im Dezember knacken könnte, darf in die Notiz.
- Rate-Folien halten die Überschriftenhöhe zwischen Frage und Antwort fest, damit beim Auflösen nichts springt.
- Dichte Balkendiagramme mit 15 bis 18 Zeilen nutzen 24 px statt 28 px für die Kanalnamen und keine Kartenüberschrift.
- Die Thumbnail-Karte ist auf Canvas gezeichnet (12.582 Punkte), alles andere als SVG.
- Die Wörter-Karte enthält das Wort „ct3003“ (ein ausgeblendeter Kanal) und ein paar Vornamen, die wir keinem sichtbaren Kanal zuordnen können. In der Übersicht sind diese Beschriftungen weichgezeichnet, und `scripts/crop_woerterkarte_inseln.py` bricht ab, sobald eine davon in einem Ausschnitt lesbar wäre. Die alte Übersicht ohne Weichzeichnung ist aus dem Deck entfernt.
- „1 Gerät“ in der FERNBEDIENT-Integrationskarte ist bewusst fest geschrieben; es ist der HA-Ausdruck, keine Messung.
- Live-Werte werden ignoriert, wenn die Vortragsuhr älter als zwölf Stunden ist, damit ein Probedurchlauf am Vortag keine Unsinnszahlen zeigt.
- `live-raum` fällt weg, wenn niemand aus dem Raum markiert ist, statt „0 Aufrufe“ zu zeigen.
- Sieben Easter Eggs statt höchstens sechs: zwei davon (die Zone und das Upload-Badge) sind kaum mehr als ein Augenzwinkern.

## Nach den drei Prüfungen (30.10.)

- Blau heißt weiter „heute hier“, erscheint aber nur in Grafiken, die Anwesende und andere Kanäle mischen; reine Raum-Grafiken sind grau mit der Antwort in Orange. Das Grau ist HA neutral-40 (`#5e5e5e`), damit es sich auch auf einem blassen Beamer über die Helligkeit vom Blau absetzt.
- Höchstens 12 Zeilen je Rangliste, Werte nur an den markierten Balken, nichts unter 28 px, was der Raum lesen muss.
- Nur zwei Layouts: eine Karte über die volle Breite oder 8 + 4 Spalten; Nebenkarten nur, wenn sie zur selben Aussage gehören.
- Kapitelfolien sind HA-Ansichtsköpfe (Name, höchstens eine Zeile, Badges mit Sprecher und zwei, drei Zahlen) statt einer nummerierten Karte in der Ecke.
- Überschriften dürfen rhetorische Brüche als Wörter schreiben („jedes zweite“, „sechs von zehn“); Anzahlen stehen als Ziffern. Kacheln runden nach NAKO, außer n und der Danke-Zahl am Schluss.
- „Die Szene ist rot“ hält nicht: kräftiges Rot sind 4 % der Thumbnails. Die Farbfolie löst jetzt mit „warm, aber kaum rot“ auf (Rot, Orange und Braun zusammen 27 %, bei 18 von 34 Kanälen vorn).
- Die Titel-Folie zeigt das Rekordvideo mit 10 echten Titeln (simon42, Heizungsfehler); das Baby-Video hatte 9, nicht 11 (ein Unicode-Doppel, eine englische Übersetzung).
- Herz-Quote und Antwort-Quote rechnen gegen die Kommentare anderer Leute, nicht gegen alle Kommentare samt eigener Antworten.
- „Fünfmal so lang wie 2014“ fällt; die Längen-Folie vergleicht dieselben 9 Kanäle 2019 und 2026 (1,6-mal so lang).
- Füllwort-Verhältnisse werden innerhalb einer Untertitel-Generation gerechnet, weil YouTube seit 2025 „äh“ und „ähm“ fast achtmal so oft ausschreibt.
- Die Notizen lesen Werte über den Kanal-Schlüssel (`rows[ch=…]`), nicht über die Zeilennummer, damit der Snapshot vom 12.11. nichts vertauscht.
- Ein Noto-Color-Emoji-Ausschnitt (104 Zeichen) liegt im Deck, damit die Emoji-Folie auf jedem Laptop gleich aussieht.
- Die Emoji-Folie zeigt je Kommentarspalte ein Emoji, und zwar das, das dort am stärksten über dem Schnitt der Szene liegt (mindestens 10-mal), nicht das häufigste: Vorn steht bei 9 von 15 der Daumen, das gab fast überall dasselbe Bild. Kein Emoji steht doppelt; Richard Polzer hat keins 10-mal und zeigt sein häufigstes. Die Auflösung „simon42 hat mehr 💙 als alle anderen zusammen“ hält auch gegen die obere Grenze, die die Top-15-Listen der anderen erlauben (11.544 gegen höchstens 2.445).

## Nach der ersten Durchsicht (30.10.)

- Die HA-Seitenleiste ist nur auf den beiden Titelfolien zu sehen; danach ist sie ausgeblendet wie bei HAs „Seitenleiste immer ausblenden“, die Werkzeugleiste zeigt den Menü-Knopf, und die Karten bekommen die Breite.
- Neue erste Folie `regentage`: ein falsches Dashboard „Jans Top 100 Home-Assistant-Karten für Regentage“ (Wetterkarte, Regentag-Modus), dann meldet ein HA-Hinweis „Falsches Dashboard geladen“. „Jan“ ist hier der Sprecher Jan, nicht Jan Pörtner. Die „100“ gehört zum erfundenen Titel, sonst stehen auf der Folie keine Zahlen.
- Der Vortrag ist abends nach dem Hauptprogramm: „Gastspiel 2026, Abendprogramm“ im Untertitel von `regentage`; „nachher am Stand“ ist aus Assist-Dialog und Notizen raus (der Stand ist dann vielleicht schon abgebaut), dafür der Hinweis auf die offenen Daten.
- `kein-rezept` füllt die Folie, die zwei Balken sind dicker als in den Ranglisten.
- Badges ohne Überschrift, wenn Symbol und Inhalt schon alles sagen (Kalender + Datum, Sprecher, „1 von 100“). Bei Zahlen bleibt die kleine Zeile darüber, weil sie die Einheit ist („Videos“, „Stunden Material“).
- Keine Überschriften, die nur sagen, was man schon sieht („Das Logbuch der Datenkrake, die neuesten Einträge oben“, „Personen“, „So liest man die Karte“, „Je Kanal“) oder die Überschrift der Folie wiederholen („haus:automation · Abonnenten“ unter „Wir haben die Abozahl von haus:automation …“). Ein Diagrammtitel bleibt, wenn er sagt, was gezählt wird und die Überschrift das nicht tut („Uploads je Jahr“, „Titel-Duelle mit Fragezeichen“, „YouTubes „Meistgesehen“-Kurve“).
- Handy-Ansicht: hochkant die Folie oben, darunter Steuerung, Notiz, Folienliste und „Wer ist da?“; quer die Folie mit Menü-Knopf; Wischen und Tippen blättern. Nur auf Geräten ohne Maus mit kurzer Seite unter 900 px, `?mobil`/`?stage` erzwingen.
- `warum` erzählt die Projektgeschichte ab dem 08.05., als ein Python-Skript die Transkripte von Jan Pörtner geholt hat (47 der 48 Video-IDs in `legacy/reports/transcripts` sind seine). Die Daten kommen aus dem Repo (Drizzle-Journal, erste Commits, Dateizeiten der Python-Zips und der Dateien in `legacy/`, die Git nicht speichert und die deshalb einmal in `scripts/legacy_dateizeiten.csv` festgehalten sind) und aus der Datenbank (Tage, an denen Kanäle dazukamen; erste KI-Auswertung). Die ersten drei Klicks bringen je einen Eintrag, beim vierten stapelt sich der Rest von selbst, immer schneller. Das ist die einzige Folie mit Bewegung über mehrere Sekunden; sie läuft nur am Beamer, Vorschau und PDF zeigen sofort den Endstand.
- `woerterkarte` ist jetzt ein Rundgang von unten nach oben: Übersicht mit drei Rahmen, dann Saugroboter, Schloss-Insel (Nuki, SwitchBot) und die Lob-Ecke (informativ, unterhaltsam). „Gaming im Linux-Viertel“ (Steam zwischen Linux und Proxmox) ist aus Zeitgründen raus, weil es keine eigene Gruppe ist, sondern Teil der Linux-Gruppe. Eine weitere Insel mit „Deutschland“, „China“ und gleich daneben „Schrott“ ist bewusst raus, weil sie auf der Bühne wie ein Seitenhieb auf ein Land klingt. Die Übersicht wird ganz gezeigt (nicht beschnitten), weil ihre Rahmen bis an den oberen und unteren Rand reichen.
