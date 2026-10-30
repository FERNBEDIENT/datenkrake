# Zahlenprüfung des Vortragsdecks

Geprüft wurde jede Zahl auf jeder Folie und in jedem Reveal-Schritt, so wie sie auf den Screenshots mit der Vorgabe aus `anwesend.json` steht (15 Creator im Raum, FERNBEDIENT zählt nicht). Grundlage ist der Snapshot vom 30.10.2026, 03:09:50 UTC (`data/csv-2026-10-30/datenkrake.duckdb`), `deck/data/deck-data.json` im Stand von Commit d6bb4da (erzeugt 05:08:58 UTC) und die Folien-Dateien vom 30.10. bis 05:50 Uhr. Jede Zahl ist zurückverfolgt: Screenshot, Ausdruck im Folien-Code, Pfad in deck-data.json, Pipeline-SQL. Die Schlagzeilen und fast alle anderen Werte sind mit eigener SQL nachgerechnet. Die eigene SQL ist geschrieben worden, bevor die Pipeline-SQL gelesen wurde.

Pfade unten beziehen sich auf `talk/vortrag-2026-11-14/`. Die eigenen Abfragen liegen in `review/sql/`, laufen über `review/sql/_basis.sql` (nur die 39 sichtbaren Kanäle, Sitzungszeitzone UTC) und werden vom Repo-Wurzelverzeichnis aus so gestartet:

```sh
.venv-analysis/Scripts/python.exe talk/vortrag-2026-11-14/review/sql/run.py talk/vortrag-2026-11-14/review/sql/41-elf-titel.sql
```

Schweregrade: **S1** heißt, eine Zahl oder Aussage auf dem Bildschirm ist falsch oder eine Regel aus PROMPT §2/§11 ist verletzt. **S2** heißt irreführend, ohne nötigen Kontext (n, Zeitraum, Teilmenge, Bruch) oder von Hand gesetzt. **S3** ist ein Verstoß gegen die NAKO.

Während der Prüfung hat eine andere Sitzung die Pipeline-SQL im Arbeitsverzeichnis geändert (Gleichstände fest auflösen, neue Regel für `farbe`), noch nicht committet und noch nicht in deck-data.json. Diese Änderungen sind nicht Teil der Prüfung. Nach dem nächsten Lauf von `build_deck_data.py` müssen mindestens `farbe`, `sonntag`, `serie`, `rennen` und `saison` noch einmal gegen diese Liste gelesen werden.

## Was korrigiert werden muss

### S1: falsch auf der Folie

1. `elf-titel`: „11 Titel“ sind 11 Zeilen in `video_titles`, aber nur 9 verschiedene Titel. „Was kann man als Smart-Home-Daddy für sein Baby machen“ steht zweimal, einmal mit zerlegtem „ü“ (NFD). „Our nursery might be too smart 😅“ ist YouTubes englische Fassung von „Unser Kinderzimmer ist vielleicht zu smart 😅“ aus der allerersten Abfrage, einmal gesehen. funfacts DEAD_ENDS (Abschnitt B) nennt beides als Artefakt. Weil die Folie erst raten lässt, ist hier die Auflösung falsch. Beleg: `review/sql/41-elf-titel.sql` (Abfragen 3, 4, 7). Richtig: „simon42 hat für dieses Video 9 Titel ausprobiert“, Liste ohne die englische Zeile, die beiden „Was kann man …“-Zeilen zusammen (89×). Bereinigt hat simon42s Video DC5MAw6Ny0M vom 18.10.2026 mit 10 Titeln die meisten; wer „Rekord“ sagen will, nimmt dieses (Abfrage 9).
2. `ciao`: „Jedes zweite Video endet mit Ciao“ und die Kachel „Enden mit Ciao 49 %“ zählen „Tschüss“ mit (Muster `ciao|tschüss|tschüs|tschau`, in ciao.sql heißt die Kategorie selbst „Ciao / Tschüss“). Nur „Ciao“ sind es 2.145 von 5.360 langen Videos, also 40 %. Marc testet kommt auf 94 % „Ciao oder Tschüss“ und sagt fast nie „Ciao“. Beleg: `review/sql/25-ciao.sql` (Abfragen 1 und 6, Gegenprobe über die letzten 45 Sekunden der Untertitel: 49,5 % und 40,3 %). Richtig: „Jedes zweite Video endet mit Ciao oder Tschüss“ und Kachel „Enden mit Ciao oder Tschüss“, oder „40 % der Videos enden mit Ciao“. Jan Pörtners 87 % halten auch nur mit „Ciao“ (86 %).
3. `farbe`: „Rot“ ist der Farbtonbereich 330° bis 30°. Darin liegen zu 55 % Töne zwischen 15° und 30° (Orange, Haut, Braun), 45 % sind dunkel (Braun, Weinrot, fast Schwarz). Mit zwölf Farbnamen statt sechs ist Orange bei 20 von 34 Kanälen vorn und Rot bei 1; echtes Rot sind 11 % der Thumbnails. Dazu hängt die „20“ an zwei exakten Gleichständen (simon42 Rot 94 zu Blau 94, Aber Einfach Rot 40 zu Violett 40), die `arg_max` zufällig auflöst: Zwischen den Builds um 04:08 und 05:08 UTC ist Aber Einfach in `facts.farbe.rows` schon von „rot“ auf „violett“ gesprungen, während `values.channels_red_top` bei 20 blieb. Beleg: `review/sql/39-farbe.sql` (Abfragen 3, 3a, 5, 9, 10). Richtig: „Bei 18 von 34 Kanälen ist ein warmer Ton zwischen Rot und Orange die häufigste Thumbnail-Farbe, bei 2 weiteren gleichauf“, Kachel „Rot bis Orange 27 %“, im Raum 6 von 14 (simon42 ist ein Gleichstand). Die neue Regel im Arbeitsverzeichnis (Rot zählt nur, wenn es allein vorn liegt) nimmt genau diese zwei Kanäle heraus.
4. `herzen`: Die Quote teilt durch alle Kommentare samt den eigenen Antworten des Creators. Bei Flotomation sind 548 der 1.359 Kommentare seine eigenen Antworten. Gegen die 811 Kommentare anderer herzt er 83 %, und vorn läge Smartzeug mit 91 % vor Flotomation 83 % und Richard Polzer 80 %. Mit dem jetzigen Nenner liegen die drei bei 49,4 %, 48,7 % und 48,5 %, die Folie zeigt dreimal „49 %“ und färbt trotzdem einen als Sieger. Beleg: `review/sql/28-herzen.sql` (Abfragen 1 und 2). Richtig: Nenner ohne die Antworten des Kanal-Accounts, Schlagzeile „Smartzeug herzt neun von zehn Kommentaren seiner Zuschauer“, Kachel 22 % statt 17 %. Ob Creator ihre eigenen Antworten herzen, steht nicht in den offenen Daten; das gehört in die [Methode]. Wer den Nenner behält: „Flotomation, Richard Polzer und Smartzeug herzen fast jeden zweiten Kommentar, eigene Antworten mitgezählt“, Balken mit einer Nachkommastelle.
5. `was`: Die Schlagzeile „jede Änderung gespeichert“ stimmt nicht. 8.850 der 13.896 Videos sind im kalten Tier und wurden zuletzt am 17.07.2026 oder früher abgefragt (Falle aus PROMPT §2.6). Beleg: `review/sql/03-was.sql`, `review/sql/03-was-stand.sql`. Richtig zum Beispiel: „39 Kanäle, alles Öffentliche, seit Mai mitgeschrieben“.
6. `antworten`: „Smartzeug antwortet öfter, als kommentiert wird“ und die Kachel „mehr Antworten als Kommentare“ stimmen nur gegen Kommentare der obersten Ebene (9.748 Antworten auf 6.906). Antworten anderer Zuschauer sind auch Kommentare: Gegen alle Kommentare anderer sind es 9.748 auf 11.119, also 88 je 100, und kein Kanal kommt über 100. Die Kontextzeile nennt die oberste Ebene, die Schlagzeile nicht. Beleg: `review/sql/29-antworten.sql` (Abfrage 3). Richtig: „Smartzeug schreibt mehr Antworten, als neue Kommentare kommen“ oder „Auf 100 neue Kommentare kommen 141 Antworten von Smartzeug“; Kachel „mehr Antworten als neue Kommentare“.
7. `ki`: „2021 fiel „KI“ alle 109.000 Wörter“ beruht auf 10 Treffern, einer davon ist „ki.ka tutorial“ (KiKa). Mit 9 Treffern sind es 1.093.822 / 9 = 121.536 Wörter. Die Botschaft bleibt, die Zahl ist falsch. Beleg: `review/sql/23-ki.sql` (letzte Abfrage). Richtig: „2021 fiel „KI“ alle 122.000 Wörter, 2026 schon alle 2.700“; in der Methode „auch in Wörtern wie „KI-Assistent““ statt „als eigenes Wort“ (nur freistehend wären es 2026 alle 2.900).

### S2: irreführend, ohne Kontext oder von Hand gesetzt

1. `fuellwoerter`: Der „Rekord der Szene 12× „äh““ (Tech:Things) entsteht zur Hälfte aus dem Wechsel der automatischen Untertitel. Uploads ab 2025 bekommen „äh“ und „ähm“ achtmal so oft geschrieben (5,98 statt 0,72 je 1.000 Wörter), und alle 30 Transkripte von Tech:Things sind aus 2025 oder 2026. Innerhalb der Uploads ab 2025 sind es 6,3×, weiter Rekord. Genauso überhöht: smarterkram „ähm“ 3,0× (gleiche Generation 1,9×), T-Flow „ähm“ 2,6× (1,6×), Tristans „äh“ 1,6× (1,4×). Die Schlagzeile (verdrahtet „halt“ 4,8×) ist stabil. Beleg: `review/sql/20-fuellwoerter.sql`. Richtig: „äh“ und „ähm“ nur innerhalb der Uploads ab 2025 vergleichen oder aus der Liste nehmen, und das in der Kontextzeile sagen.
2. `laenger`: „fünfmal so lange wie 2014“ misst gegen ein Basisjahr, das in laenger.sql fest steht und das Jahr mit dem niedrigsten Median ist. 2014 sind 72 Videos von 2 Kanälen, 79 % davon CTech&Media; 2026 sind es 38 Kanäle. Der Faktor zeigt vor allem, dass andere Kanäle dazukamen: Kanäle mit je mindestens 10 langen Videos 2019 und 2026 kommen im Median auf 1,6×. n = 9.481 enthält 49 Videos aus 2008 bis 2013, die nicht gezeichnet sind. Beleg: `review/sql/13-laenger.sql`, `review/sql/13-laenger-basisjahr.sql`. Richtig: „Ein typisches Video dauert heute fast doppelt so lange wie 2018“ (8:47 zu 15:35, 1,8×, 399 Videos von 8 Kanälen), oder 2014 behalten und in die Kontextzeile „2014: 72 Videos von 2 Kanälen“ schreiben; n passend zum gezeigten Zeitraum (9.432).
3. `rennen`: Smartzeugs „36 von 50“ sind fast alle Beta-Rennen. 30 der 36 Siegervideos kamen vor dem Release-Tag, 27 vor dem Monatsersten. Ab dem Release-Tag gezählt führt smartrev mit 13 Siegen vor Smartzeug 10, T-Flow 8, simon42 3 (35 Rennen). Beide „knappsten Rennen“ (2026.10 am 01.10., 2026.11 am 29.10.) sind Beta-Rennen, und 2026.11 war am Snapshot noch gar nicht erschienen (Release 04.11.2026). Beleg: `review/sql/34-rennen.sql`. Richtig: „Kommt eine neue Home-Assistant-Version, hat Smartzeug in 36 von 50 Monaten als Erster ein Video dazu online, meist schon in der Beta-Woche“, Kontextzeile „Beta-Videos zählen mit“, 2026.11 als Beta kennzeichnen. Oder ab dem Release-Tag zählen; dann gewinnt smartrev.
4. `kapitel-kommentare`: „152.000 davon Antworten von euch“ spricht den Raum an, gilt aber für alle 39 Kanäle samt FERNBEDIENT. Die 15 Anwesenden kommen auf 93.036 Antworten unter 402.053 Kommentaren. „614.000 Kommentare“ sind gesammelte Kommentare (höchstens 500 der obersten Ebene je Video). Beleg: `review/sql/26-kapitel-kommentare.sql`. Richtig: „614.000 gesammelte Kommentare, 152.000 davon Antworten der Creator“, oder den Raumwert aus den Schaltern rechnen („93.000 davon Antworten von euch“).
5. Eigene Antworten der Creator in den Kommentar-Kennzahlen (`stimmung`, `danke`, `raum`): `totalComments` enthält 152.348 Antworten der Creator selbst (25 % von 614.027, bei simon42 40 %). Der Dank je 100 Kommentare steigt mit diesem Anteil (Spearman 0,61 über 31 Kanäle ab 1.000 Kommentaren), ein Teil der Dankeschöns sind also die Creator. Trennen lässt sich das in den offenen Daten nicht (funfacts DEAD_ENDS, Abschnitt J). „Enttäuschung“ ist ein Wortkorb mit „leider“, „schade“, „nicht ganz“. Das Verhältnis 2,1 stimmt. Beleg: `review/sql/27-stimmung.sql`, `review/sql/48-danke.sql` (Abfragen 1 und 5), `review/sql/26-kapitel-kommentare.sql`. Richtig: in der Kontextzeile von `stimmung` „Antworten der Creator (25 %) zählen mit“, den Balken „Enttäuschung“ als „leider, schade & Co.“ beschriften; bei `danke` „Dank in euren Kommentarspalten, eure eigenen Antworten eingerechnet“; in den Notizen nicht als Stimmung der Zuschauer erzählen. Der Raumanteil bei den Kommentaren (65 %) ändert sich ohne Creator-Antworten kaum (66,9 %).
6. `wie`: „Von der ersten Minute an: 635 Videos“ zählt Videos, deren erste Messung höchstens zehn Minuten nach der Veröffentlichung lag. In der ersten Minute waren es 124, davon 114 schon vor der Veröffentlichung abgefragt (geplante Premieren und Streams). Neben einer Zahl liest sich die Redewendung wörtlich. Dazu: Die Schlagzeile „alle 3,4 Sekunden“ (Schnitt seit 25.05., 17,6 pro Minute) steht neben der Kachel „13 pro Minute“ (letzte 7 Tage, alle 4,6 Sekunden); beides stimmt, zusammen widerspricht es sich, und die Rate ist von 26 pro Minute im Juli auf 12,5 im Oktober gefallen. Beleg: `review/sql/05-wie.sql`. Richtig: „In den ersten zehn Minuten erfasst: 635 Videos“; Schlagzeile „Seit Mai kam im Schnitt alle 3,4 Sekunden ein neuer Messwert dazu“ mit Kachel aus demselben Schnitt (18 pro Minute), oder Schlagzeile aus der Wochenrate („Gerade kommt alle 4,6 Sekunden …“).
7. `was`: „332 Mio. Aufrufe“ ist eine Untergrenze: 251 Mio. davon (75 %) stammen von Videos, die zuletzt vor August gemessen wurden. Noch abgefragte ältere Videos wuchsen von Juli bis Ende Oktober um 3,6 %, es fehlen grob 10 Mio. „1,8 Mio. Abos“ ist die Summe der angezeigten Abozahlen, die funfacts DEAD_ENDS als nicht verwendbar führt (Mehrfach-Abos zählen mehrfach, YouTube rundet); „nicht bereinigt“ erklärt das im Saal nicht. Beleg: `review/sql/03-was.sql`, `review/sql/03-was-stand.sql`. Richtig: „mindestens 332 Mio. Aufrufe“; die Abo-Zeile streichen oder „Summe aller Abozahlen, wer mehrere Kanäle abonniert, zählt mehrfach“.
8. `saison`: „um den 8. Dezember“ ist der mittlere von sieben Saison-Medianen. Saisons mit 2 bis 9 Titeln zählen so viel wie die mit 28 bis 46, die Saison-Mediane nehmen nur Titel ab August und bei gerader Anzahl den unteren Wert (2020/21: Titel am 5. und 27. Dez., gezeigt „5. Dez.“). Der Median aller 140 Weihnachtstitel ist der 11. Dezember. Beleg: `review/sql/37-saison.sql`. Richtig: „Das typische Weihnachtsvideo der Szene kommt um den 11. Dezember“, oder die Methode in die Kontextzeile.
9. `einfach`: „Dahinter gleichauf: „mir“ und „natürlich“, 5.959 und 5.958 Videos“ stammt aus den auf 40 Wörter gekürzten Listen je Kanal (`analysis_channel.brandTokens`). Direkt gezählt fällt „natürlich“ in 5.970 Videos und „mir“ in 5.960. Die unbeschrifteten Balken 4 bis 6 sind deshalb 2 bis 5 Pp. zu kurz („ganze“ 70,9 %, „video“ 69,1 %, „bis“ 67,6 %). „Gleichauf“ und die 77 % halten. Die Kontextzeile sagt „Füll- und Stoppwörter ausgenommen“ und zeigt dann „mir“ und „bis“. Beleg: `review/sql/18-einfach.sql` (Abfragen 3 und 6, letzte Abfrage). Richtig: „Dahinter gleichauf: „natürlich“ und „mir“, 5.970 und 5.960 Videos“, alle Balken aus der direkten Zählung, Kontextzeile „ohne die Füll- und Stoppwörter der Kiosk-Liste“.
10. `ciao` (Kurve): Die Kurve ist auf den ersten Abschnitt normiert, also den Videostart (der zweite Abschnitt liegt schon bei 22 % davon). „hier: Ciao, 10 %“ ist gegen diesen Startwert gerechnet; gegen die Videomitte sind es 19 %, gegen den höchsten Wert ab dem dritten Abschnitt 17 %. Die „Meistgesehen“-Kurve ist je Video auf den eigenen Höhepunkt normiert und keine Zuschauerzahl (funfacts, Thema F). „Kaum“ hält knapp. Beleg: `review/sql/25-ciao.sql` (Abfrage 4). Richtig: auf den höchsten Wert ab dem dritten Abschnitt normieren („hier: Ciao, 17 %“), Achse „Meistgesehen-Wert“ statt „Aufmerksamkeit“, Kontextzeile „relativ zum Höhepunkt jedes Videos, keine Zuschauerzahl“.
11. `champion`: Das Badge „Uploads pro Woche 5,5 · Platz 1“ rechnet nur bis zum letzten Upload und blendet die Funkstille aus, die die Folie davor zeigt. Bis zum Snapshot sind es 0,9 pro Woche, Platz 28 von 39. Die Schlagzeile „Wachstums-Champion“ steht als Sackgasse in funfacts DEAD_ENDS („win on a tiny base“) und trägt nur, weil der Reveal „Relativ.“ sie auflöst. Beleg: `review/sql/45-champion.sql` (Abfragen 4, 7, 8). Richtig: Badge streichen oder „solange wir hochgeladen haben: 5,5“; die kleine Basis schon in Schritt 0 zeigen („+135 % · von 3 auf 103 Abos · Platz 1 von 39“).
12. `fernbedient`: Drei der 10 Shorts (IG8NO8LOhlA, HGgOYFGq-IY, xkQCo9NMdjQ, zusammen 13 Aufrufe) tauchen seit 25.07.2026 nirgends mehr auf, vermutlich gelöscht oder privat. Die zwei langen Videos sind im Tier „cool“ und zuletzt am 24.09. (725) und 07.10. (272) abgefragt, „8.892 Aufrufe“ ist also eine Untergrenze ohne Stand. Die Karte „Willkommen in der Szene“ (zurzeit pending) würde wörtliche Kommentare aus der privaten Kommentartabelle mit Kanalnamen zeigen. Beleg: `review/sql/44-fernbedient.sql` (Abfragen 1, 3, 7); `scripts/prod_sql/fernbedient_willkommen.sql`. Richtig: prüfen, ob die drei Shorts gelöscht sind, dann „10 Shorts hochgeladen, 7 noch online“; „mindestens 8.892 Aufrufe“ oder ein Stand; die Willkommen-Karte weglassen oder nur zählen.
13. `besuch`, `top-kommentar`: Beide überspringen sich nur, weil das Prod-Aggregat fehlt (`pending: "prod"`). Liegt vor dem Vortrag eine CSV in `data/csv-…/prod/`, erscheinen sie mit Zahlen und Zitaten, die nicht in den offenen Daten stehen und die niemand geprüft hat. `top-kommentar` zeigt bis 400 Zeichen Kommentartext; Text und Videotitel können @-Namen von Privatpersonen oder einen versteckten Kanal enthalten. Beleg: `scripts/prod_sql/top_kommentar.sql`, `deck/slides/04-kommentare.js:368–371, 406–449` (mit dem offenen Snapshot nicht nachrechenbar). Richtig: nach dem Prod-Export beide Folien vor dem Freeze am 13.11. eigens prüfen, Zitate auf einen Satz kürzen und von Hand auf Namen lesen; sonst aus dem Deck nehmen.
14. `woerterkarte`: Das Wortnetz (Stand 12.09.2026) ist aus Titeln, Untertiteln und Kommentaren aller 47 Kanäle gebaut; `analyze-keyword-network.ts` filtert nicht, der Knoten „ct3003“ existiert. In beiden Bildausschnitten ist kein Name eines ausgeblendeten Kanals lesbar (geprüft, auch vergrößert), und die Saugroboter-Insel stammt aus den sichtbaren Kanälen (1.369 zu 71 Videos). Die Folie sagt nicht, dass fremde Daten drin sind. Beleg: `review/sql/24-woerterkarte.sql`. Richtig: Kontextzeile „Wörter aus Titeln, Untertiteln und Kommentaren aller beobachteten Kanäle, auch der im Kiosk ausgeblendeten. Stand 12. Sept. 2026.“, mindestens in der [Methode] der Notiz.
15. `uhrzeit`: Der Kartentitel „Exakt zur vollen Stunde“ zählt Minute :00 mit beliebiger Sekunde. Auf :00:00 genau sind es bei simon42 36 % statt 69 %, bei Tristans Smartes Heim 32 % statt 66 %, bei Spiel und Zeug 2,9 % statt 63 %. Die Kontextzeile sagt „Kanäle im Raum“, gezeigt sind 14 von 15: Die Pipeline lässt Kanäle unter 10 Uploads weg (smart home & more: 9 Uploads 2026). Beleg: `review/sql/33-uhrzeit.sql`. Richtig: „Zur vollen Stunde (Minute :00)“; „… Kanäle im Raum ab 10 Uploads, n = 1.080 Uploads“.
16. `farbe`, `gesichter`: Die Schwelle „Kanäle ab 30 Thumbnails“ steht auf keiner der beiden Folien. Ohne sie sind „34“ und „7 von 14“ nicht nachvollziehbar, und Richard Polzer fehlt bei `gesichter` still (24 Thumbnails, 83 %). n = 8.375 bei `gesichter` gilt für 33 Kanäle, das Diagramm zeigt 14. Beleg: `review/sql/39-farbe.sql` (Abfragen 3, 4), `review/sql/40-gesichter.sql` (Abfragen 3 bis 5). Richtig: Kontextzeile „… häufigste Farbe nur für Kanäle ab 30 Thumbnails (34 von 39)“ und „Thumbnails mit erkanntem Gesicht, lange Videos, Kanäle ab 30 Thumbnails, gezeigt: Kanäle im Raum; n = 8.375 (33 Kanäle)“.
17. `elf-titel` (Kachel): „25.920-mal gesehen“ liest sich wie Aufrufe. Es ist die Zahl unserer Abfragen, in denen der Titel auftauchte; das Video hatte beim letzten Abruf 14.477 Aufrufe. Beleg: `review/sql/41-elf-titel.sql` (Abfrage 11). Richtig: „in 25.920 Abfragen gesehen“.
18. `kapitel-thumbnails`: „14.980 Titel … für 13.896 Videos“ zählt 103 Unicode-Doppel und 211 englische Übersetzungen aus der ersten Abfrage mit; Thumbnails gibt es nur für 12.582 der 13.896 Videos. Beleg: `review/sql/41-elf-titel.sql` (Abfragen 1, 7, 8, 10). Richtig: bereinigt höchstens 14.666 Titel, etwa „rund 14.700 Titel für 13.900 Videos und 16.300 Thumbnails für 12.600 Videos“.
19. `kein-rezept`: „Jan. bis Okt. 2026“ ist der Veröffentlichungszeitraum, beobachtet wird erst seit 25. Mai 2026. 14 der Paare liefen nie gleichzeitig, dort hat der Kanal später umbenannt, nicht das Publikum gewählt; nur gleichzeitige Paare ergeben 56 zu 56. „Münzwurf“ hält in jeder Variante. Beleg: `review/sql/42-kein-rezept.sql` (Abfragen 3, 7). Richtig: Kontextzeile „Videos veröffentlicht Jan. bis Okt. 2026, Tests beobachtet seit 25. Mai 2026“; besser nur gleichzeitig gezeigte Paare zählen.
20. `emoji`: Hautton-Varianten werden getrennt gezählt, die Folie sagt das nicht. Zusammengefasst stünde 👍 bei 9 statt 8 von 15 Anwesenden vorn (Jan Pörtner: 😊 186 gegen 👍 182 plus 👍🏻 und Co.), in der Szene bei 21 statt 16 von 39. Beleg: `review/sql/30-emoji.sql` (Abfrage 5). Richtig: Hauttöne zusammenfassen („bei 9 von 15 hier“) oder in der Kontextzeile „Hauttöne getrennt gezählt“.
21. `ifa`: Die Kontextzeile hat kein n, und „der zweitgrößte Upload-Tag eines Kanals überhaupt“ gilt nur für die 39 Kanäle (ein ausgeblendeter Kanal hatte 29 an einem Tag). Beleg: `review/sql/12-ifa-alle-kanaele.sql`. Richtig: „Uploads je Kalendertag in Berliner Zeit, Jan Pörtner im September 2026: n = 76 Uploads, 73 davon Shorts. Gestrichelt: der zweitgrößte Upload-Tag eines der 39 Kanäle.“
22. `besitzer`: keine Kontextzeile. Es fehlen n, Stand und der Hinweis, dass „YAML“ die Schreibweisen der Untertitel mitzählt (807 der 1.246 Nennungen sind „Jammel“). Beleg: `review/sql/22-besitzer.sql`. Richtig: „Nennungen in den Transkripten der 39 Kanäle (8.097 Videos, 17 Mio. Wörter, meist automatische Untertitel); „YAML“ in allen Schreibweisen, meist „Jammel“. Stand 30. Okt. 2026.“
23. `shorts`: „Shorts in Deutschland ab 14. Juli 2021“ steht als Konstante in shorts.sql, die Methode nennt nur „YouTube-Blog“ ohne Link. Beleg: `scripts/sql/shorts.sql` (`DATE '2021-07-14'`); offline nicht prüfbar. Richtig: Datum gegen die Quelle prüfen und den Link in den Methodentext.
24. `hof`: „39 Kanäle“ in der Kontextzeile ist im Code getippt (`deck/slides/07-ende.js:300`). Der Wert stimmt. Beleg: `review/sql/00-basis-check.sql`. Richtig: `meta.channels_visible` verwenden.
25. Backup-PDF und Druckmodus (`hof`, `fernbedient`, `danke`, `titel`, `live-raum`): Im Druckmodus ist „jetzt“ der Snapshot. Screenshots und `folien-backup.pdf` zeigen darum „erwartet ab Juli 2027“, „84 Tage“, „Läuft seit 158 Tagen“, „vor 5 Tagen“. Am 14.11. stehen auf der Bühne „August 2027“ (14.11.2026 + 271 Tage = 12.08.2027), „99 Tage“ und „173 Tage“. Beleg: `review/sql/44-fernbedient.sql` (Abfrage 6), `deck/js/engine.js:158–159`. Richtig: im Druckmodus den Vortragstag 14.11.2026 als „jetzt“ nehmen, oder das PDF nach dem Snapshot vom 12.11. neu exportieren und die relativen Angaben dort prüfen.
26. Pipeline, Gleichstände: Mehrere Pipeline-Abfragen wählen „den Spitzenwert“ mit `arg_max`/`arg_min` und lösen exakte Gleichstände zufällig auf. Der Vergleich der Builds 04:08 und 05:08 UTC zeigt geänderte Zeilen in `farbe`, `sonntag`, `serie`, `rennen.winners_all`, `saison`, `ciao`, `sowie` und `elf-titel` bei unveränderten Daten. Sichtbar wird das bisher nur bei `farbe` (siehe S1). Beleg: `review/sql/39-farbe.sql` (Abfrage 3a), Vergleich von deck-data.json zwischen d6bb4da~1 und d6bb4da. Richtig: Gleichstände in jeder Abfrage fest auflösen (die andere Sitzung tut das gerade) und danach diese Liste für die betroffenen Folien noch einmal lesen.

### S3: NAKO-Format

1. Zahlwörter vor Substantiven in Schlagzeilen: `raum` „sechs von zehn Aufrufen“ (60,9 % stimmt), `stimmung` „zwei Dankeschöns“. NAKO §7 verlangt Ziffern („6 von 10 Aufrufen“, „2 Dankeschöns“). Einmal deckweit entscheiden und in ENTSCHEIDUNGEN.md festhalten. Beleg: `review/sql/07-raum.sql`, `deck/slides/04-kommentare.js:123`.
2. Exakte Werte in Kacheln und Fließtext: `serverschrank` „32.075 Aufrufe“, `kapitel-thumbnails` „14.980 / 16.335 / 13.896“, `danke` „116.442 Mal“, `fernbedient` „8.892“. NAKO §2.1 rundet Bestände (32.100, 15.000 bzw. nach S2.18 14.700, 16.300, 13.900, 116.000, 8.900). Zähler und n dürfen exakt bleiben (NAKO §3); das deckweit entscheiden. Beleg: `review/sql/16-serverschrank.sql`, `review/sql/48-danke.sql`, `review/sql/44-fernbedient.sql`.
3. Videodauer mit Einheit: `laenger` „3:06 Min.“ und „15:35 Min.“, `acht-minuten` „Knapp über 8:00 Minuten“. NAKO §5 schreibt Dauer als m:ss ohne Einheit. Beleg: `deck/slides/02-videos.js:391, 435`. Richtig: „3:06“, „15:35“; „Knapp über 8 Minuten gibt es fast doppelt so viele Videos wie knapp darunter“ (Verhältnis 1,76).
4. Datumsformate: `elf-titel` „seit 27.05.“ (Kachel, richtig „seit 27. Mai“); `hof` „08.08.2025 bis 30. Okt. 2026“ (zwei Formate in einem Satz, richtig „8. Aug. 2025 bis 30. Okt. 2026“); `champion` „28.06.2026 bis 30.10.2026“ (richtig „28. Juni 2026 bis 30. Okt. 2026“); `woerterkarte` „Stand 12.09.2026“ ist zusätzlich im Code getippt (`MAP_DATE`, `deck/slides/03-sprache.js:10, 476`), richtig aus deck-data.json und als „Stand 12. Sept. 2026“.
5. `herzen`: Drei Balken „49 %“ bei einem markierten Sieger. NAKO §3: Werte, die im selben Bild verglichen werden und gerundet gleich aussehen, stehen genauer (49,4 %, 48,7 %, 48,5 %). Erledigt sich mit S1.4.

## Schlagzeilen im Überblick

Deck-Wert gegen eigene Nachrechnung. „Wichtig“ heißt: Die Abweichung ändert die Aussage auf der Folie.

| Folie | Zahl auf der Folie | Eigene Nachrechnung | Wichtig? |
|---|---|---|---|
| titel | läuft seit 158 Tagen | 158 (erster Messwert 25.05.2026, 22:06 Uhr) | nein |
| was | 39 Kanäle, 13.900 Videos, 332 Mio. Aufrufe | 39; 13.896; 332.424.814 (Untergrenze, 75 % zuletzt vor August gemessen) | ja, „jede Änderung gespeichert“ (S1.5) |
| warum | 12 Kanäle am 25. Mai 2026 | 12 | nein |
| wie | alle 3,4 Sekunden; 635 Videos ab der ersten Minute | 3,4001 s; 635 in zehn Minuten, 124 in der ersten | ja, Beschriftung (S2.6) |
| abfragen | 26.625 Abfragen, 1 Änderung | 26.625, 1 | nein |
| raum | 15 von 39, 61 % der Aufrufe | 15; 60,93 % | nein |
| festland | 693 von 741 Paaren | 693 von 741 | nein |
| kapitel-videos | 13.896 Videos, 4.237 Shorts | 13.896; 4.237 | nein |
| erste-videos | ältestes Video 21.02.2008 | 21.02.2008, 18:58 Uhr | nein |
| shorts | 2026: 1.515 Shorts gegen 1.412 lange | 1.515 gegen 1.412 | nein |
| ifa | 63 Shorts an einem Tag | 63 | nein |
| laenger | fünfmal so lange wie 2014 | 5,04× | ja, Basisjahr (S2.2) |
| acht-minuten | 183 gegen 104, fast doppelt | 183 gegen 104, 1,76 | nein |
| abos | ein Drittel an simon42 | 0,3347 (Deck 0,3345) | nein |
| serverschrank | 7 Abos, dann +102 | 7; +102 | nein |
| kapitel-sprache | 17 Mio. Wörter, 8.097 Transkripte | 17.133.212; 8.097 | nein |
| einfach | 77 % | 77,1 % (6.246 von 8.097) | nein, Nebenzahlen leicht falsch (S2.9) |
| tempo | Jan Pörtner bei 0,75× schneller als smartrev | 153,8 gegen 144,3 Wörter je Minute, hält vor und nach 2025 | nein |
| fuellwoerter | verdrahtet „halt“ 4,8× | 4,77× | nein, aber Rekord „äh“ 12× (S2.1) |
| laengste-woerter | 40 Buchstaben, Spiel und Zeug | 40 | nein |
| besitzer | „offenbar“ 508 von 530 | 508 von 530 | nein |
| ki | 2021 alle 109.000 Wörter | 121.536 (ein Fehltreffer KiKa) | Zahl falsch, Aussage hält (S1.7) |
| woerterkarte | keine Zahl, Stand 12.09.2026 | Wortnetz vom 12.09.2026, alle 47 Kanäle | ja, Kontext (S2.14) |
| ciao | jedes zweite Video, 49 % | 49,1 % Ciao oder Tschüss, 40 % nur Ciao | ja (S1.2) |
| kapitel-kommentare | 614.000 Kommentare, 152.000 von euch | 614.027; 152.348 für alle 39, 93.036 im Raum | ja, „von euch“ (S2.4) |
| stimmung | 2 Dankeschöns je Enttäuschung | 2,119 | nein, Kontext (S2.5) |
| herzen | Flotomation 49 % | 49,4 %, ohne eigene Antworten 82,7 %, Smartzeug 91,0 % | ja (S1.4) |
| antworten | Smartzeug 141 je 100 | 141,2 je 100 oberste Ebene, 88 je 100 aller fremden | ja, Formulierung (S1.6) |
| emoji | 👍 bei 8 von 15 vorn | 8; 9 mit zusammengefassten Hauttönen | knapp (S2.20) |
| kapitel-rhythmus | 13.896 Videos | 13.896 | nein |
| sonntag | 3,5× so viele wie Montag | 3,495× (2.244 gegen 642) | nein |
| uhrzeit | smarterkram 08:00 Uhr | 8,006 Std. | nein |
| rennen | Smartzeug 36 von 50 | 36 von 50; ab Release-Tag smartrev 13, Smartzeug 10 | ja, Beta-Woche (S2.3) |
| serie | 158 Wochen, Rekord 164 | 158; 164 | nein |
| gleichzeitig | 10 Kanäle in 44 Sekunden, 8 hier | 10; 44 s; 8 | nein |
| saison | um den 8. Dezember | 8. Dez. nach Pipeline-Art, 11. Dez. über alle 140 Titel | ja (S2.8) |
| kapitel-thumbnails | 14.980 Titel | 14.980 Zeilen, höchstens 14.666 Titel | leicht (S2.18) |
| farbe | 20 von 34 Kanälen Rot, 27 % | 18 klar plus 2 gleichauf (mein Lauf: 19); 27,07 % | ja (S1.3) |
| gesichter | T-Flow 98 %, Jan Pörtner 13 % | 97,9 %; 13,2 % | nein |
| elf-titel | 11 Titel | 9 Titel | ja (S1.1) |
| kein-rezept | 61 zu 64 | 62 zu 64 (gleichzeitige Paare 56 zu 56) | nein |
| sowie | 83 von 88 | 83 von 88 | nein |
| fernbedient | 2 Videos, 10 Shorts, 103 Abos | 2; 10 (7 noch online); 103 | leicht (S2.12) |
| champion | +135 %, Platz 1 von 39 | +135,3 %, Platz 1 | nein, Badge Uploads (S2.11) |
| hof | 26 Videos von 5 Kanälen | 26; 5 | nein |
| live-raum | 506.000 Aufrufe (Snapshot-Ersatz) | 506.207 | nein |
| danke | 116.442 Mal Dank | 116.442 | nein, Kontext (S2.5) |

## Die Fallen aus PROMPT §2

- **Bruch am 24.08.2026:** Keine Folie vergleicht Aufrufe über den Bruch. `serverschrank` nennt „YouTubes neue Zählweise“, `live-raum` liegt ganz danach, `fernbedient` und `was` summieren Stände, keine Verläufe.
- **Poll-Tiers:** 8.850 Videos der 39 Kanäle sind seit spätestens 17.07. nicht abgefragt. Betroffen sind `was` (S1.5, S2.7), `raum` (61 % ist eher zu niedrig: 81 % der Aufrufe im Raum stammen von Videos, die zuletzt vor August gemessen wurden, beim Rest 66 %), `fernbedient` (S2.12) und die Kachel „25.920-mal gesehen“ bei `elf-titel` (Aufrufe vom 24.07.). `live-raum` nutzt nur hot und warm.
- **`was_livestream` umfasst Premieren:** Keine Folie wirft alle `was_livestream`-Videos weg. `laenger` und `ciao` schließen nur Livestreams über einer Stunde aus, `acht-minuten`, `sonntag` und `shorts` nehmen Premieren und Streams mit. `rennen`: keins der 50 Siegervideos ist Stream oder Premiere.
- **Abozahlen gerundet:** `abos` und `abfragen` sagen es in der Kontextzeile, `raum` und `was` schreiben „nicht bereinigt“. `champion`: simon42s 4,8 Std. hängen an ±1.000 Abos Rundung (Spanne 4,7 bis 4,9). Erste Fehlmessungen (simon42 136.000 am 25.05.) liegen vor allen Startdaten.
- **LLM-Teilmenge:** Keine Folie nutzt `analysis_llm_video` oder `analysis_llm_sponsor`. Das Logbuch auf `warum` nennt nur das Startdatum der KI-Auswertung (07.06.2026).
- **A/B-Gewinner:** `elf-titel` schreibt „Vom Publikum gewählt, über Klicks und Wiedergabezeit“, `kein-rezept` „Das Publikum wählt“. Nirgends steht, YouTube habe gewählt. Bei 14 Paaren von `kein-rezept` hat allerdings der Kanal später umbenannt (S2.19).
- **Nur die 39 Kanäle:** Keine ID und kein Name eines ausgeblendeten Kanals steht in deck-data.json, in den Folien-Dateien oder in notizen.json (geprüft per Suche nach allen acht IDs und Namen). Alle Summen laufen über die 39 (Kommentare: 614.027 statt 829.569 für alle 47; `sowie` „KiCad“ 22 von 23 statt 31). Ausnahme ist das Wortnetz hinter `woerterkarte` (S2.14); dort ist kein ausgeblendeter Name lesbar.
- **Kommentare nur aggregiert:** Keine sichtbare Folie zeigt Namen von Kommentierenden. Offen sind die übersprungenen Prod-Folien `besuch`, `top-kommentar` und die Willkommen-Karte auf `fernbedient` (S2.12, S2.13). Die eigenen Antworten der Creator stecken in allen Kommentar-Nennern (S1.4, S1.6, S2.4, S2.5).
- **Weitere Fallen:** Die Untertitel-Umstellung 2025 verzerrt `fuellwoerter` (S2.1) und macht Komposita länger (`laengste-woerter`: 29 der 39 Kanal-Rekorde aus Uploads ab 2025, „Hörfehler inklusive“ deckt das). `tempo` hält über die Umstellung hinweg. `\b` neben Umlauten wird in der Pipeline nicht verwendet. Die Zeitzonen-Umrechnung stimmt überall, auch über die Umstellung auf Winterzeit (`warum` 22:06 Uhr MESZ, `wie` 04:09 Uhr MEZ, `gleichzeitig` UTC+2). `video_titles` enthält englische Übersetzungen aus der ersten Abfrage und NFD-Doppel (S1.1, S2.18).

## Von Hand gesetzte Werte

| Wert | Wo | Urteil |
|---|---|---|
| 14.11.2026, „2026.11.14“ | `deck/slides/00-start.js` (TALK_DAY) | erlaubt (Vortragsdatum) |
| „1 Gerät“ | `deck/slides/07-ende.js:81` | erlaubt |
| „39 Kanäle“ in der Kontextzeile | `deck/slides/07-ende.js:300` | S2.24, aus meta.channels_visible nehmen |
| Kartenstand 12.09.2026 | `deck/slides/03-sprache.js:10` (MAP_DATE) | S3.4, in deck-data.json schreiben |
| „t_flow“ als zweiter Podcast-Kanal | `deck/slides/07-ende.js:295` | vertretbar, die Videobeschreibung belegt es |
| Basisjahr 2014 | `scripts/sql/laenger.sql` | S2.2 |
| Shorts-Start 14.07.2021 | `scripts/sql/shorts.sql` | S2.23 |
| 8:00 als Mid-Roll-Schwelle | `scripts/sql/acht-minuten.sql` | in Ordnung (YouTube-Regel) |
| ChatGPT-Start 30.11.2022 | `scripts/sql/ki.sql` | in Ordnung (externes Datum) |
| 587.287 Wörter „Krieg und Frieden“ | `scripts/sql/kapitel-sprache.sql` | in Ordnung, im Methodensatz genannt |
| 0,75× Abspielgeschwindigkeit | `scripts/sql/tempo.sql` | in Ordnung (Teil des Witzes) |
| Gastspiel 25.10.2025 | `scripts/sql/serie.sql`, `scripts/sql/hof.sql` | in Ordnung, durch Videobeschreibungen belegt |
| Datum und Minute 09.09.2024, 17:00 Uhr | `scripts/sql/gleichzeitig.sql` | in Ordnung, es ist der dichteste Moment im ganzen Korpus |
| Start 20.06.2026 | `scripts/sql/abos.sql` | in Ordnung, erster Tag mit allen Kanälen außer FERNBEDIENT |
| „seit 2025“ im Kartentitel | `deck/slides/05-rhythmus.js:130`, per Regex aus dem Methodensatz | stimmt, bricht aber, wenn der Satz umformuliert wird |

## Hinweise ohne Änderungsbedarf

- Die Tagesmaxima der Abozahlen (`subs_day` in `_prelude.sql`) laufen auf UTC-Tagen statt Berliner Tagen. Sichtbar ändert das nichts (`abos`: 197.281 gegen 197.194 neue Abos).
- `abfragen`: 2.812 Änderungen in 975.847 Abfragen gegen eigene 2.810 in 975.808; die Pipeline lässt leere Zeilen weg und zählt zwei Wechsel über Lücken.
- `festland`: Fällt das engste Paar im Raum weg, zeigt die Folie das engste Paar der Szene. Dort liegen drei Paare gleichauf (0,1172, 0,1171, 0,1170), und funfacts DEAD_ENDS (K) sagt, dass man daraus kein „das Paar“ machen kann. Mit der Vorgabe aus anwesend.json tritt das nicht ein.
- `sonntag`: Je Kanal gewichtet ist der Abstand Sonntag zu Freitag knapp (22,3 % zu 21,2 %); die Schlagzeile stützt sich auf die Anzahl, und das Verhältnis zu Montag hält in beiden Sichten.
- `uhrzeit.weekday_score` (Aufrufe nach Wochentag, ein Audit-Dead-End) steht in deck-data.json, wird aber auf keiner Folie gezeigt. So lassen.

## Folien im Einzelnen

### Start und Raum (Folien 1 bis 8, `00-start.js`, `01-raum.js`)

Snapshot 30.10.2026, 03:09:50 UTC (04:09 Uhr Berliner Zeit). Anwesende nach anwesend.json: 15 Creator, FERNBEDIENT zählt nicht.

#### titel – „YouTube Mining“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| titel | „Gastspiel 2026“, „14. Nov. 2026“ | 00-start.js:8, :33 → Konstante TALK_DAY | Vortragsdatum, erlaubte Ausnahme | OK |
| titel | „Läuft seit 158 Tagen“ | 00-start.js:41 → facts.titel.values.start_date (2026-05-25) bis ctx.now() → scripts/sql/titel.sql | erster Messwert 25.05.2026, 22:06 Uhr Berlin; 158 Tage bis 30.10., 173 bis 14.11. (`review/sql/01-titel.sql`) | OK, zählt auf der Bühne selbst weiter |
| titel | „Update verfügbar · 2026.11.14“ | 00-start.js:43 → TALK_DAY | Osterei, Versionsnummer = Vortragsdatum | OK |

#### wer – „Wer?“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| wer | keine Zahlen (Namen, Handles, „Im Discord von Andreas“) | 00-start.js:59–62 | – | OK |

#### was – „39 Kanäle, alles Öffentliche, jede Änderung gespeichert“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| was | „39 Kanäle“ (Headline und Zeile) | 00-start.js:83, :90 → facts.was.values.channels → scripts/sql/was.sql | 39 sichtbare Kanäle (`review/sql/03-was.sql`) | OK |
| was | „Stand 30. Okt. 2026“ | 00-start.js:90 → meta.snapshot_utc | Snapshot 30.10.2026 | OK |
| was | „1,8 Mio. Abos“, „nicht bereinigt“ | 00-start.js:91 → facts.was.values.subs (1.784.102) | 1.784.102 (letzte angezeigte Abozahl je Kanal, summiert) | UNKLAR: Zahl stimmt, aber genau diese Summe steht in funfacts DEAD_ENDS.md (Zeile 200) als nicht verwendbar: Mehrfach-Abos zählen mehrfach, Werte von YouTube gerundet. „nicht bereinigt“ erklärt das im Saal nicht |
| was | „13.900 Videos“ | 00-start.js:92 → facts.was.values.videos (13.896) | 13.896 | OK (NAKO auf Hundert) |
| was | „davon 4.200 Shorts“ | 00-start.js:92 → facts.was.values.shorts (4.237) | 4.237 | OK |
| was | „332 Mio. Aufrufe“ | 00-start.js:93 → facts.was.values.views (332.424.814) | 332.424.814 (Summe der höchsten Messung je Video). Davon 246 Mio. (74 %) von 8.850 Videos im kalten Tier, zuletzt am 17.07. oder früher gemessen. Ältere Videos, die noch abgefragt werden, wuchsen von Juli bis Ende Oktober um 3,6 %. Echte Summe also grob 10 Mio. höher | UNKLAR: Rechnung stimmt, ist aber eine Untergrenze. Die Methode sagt „eher zu niedrig“, die Folie sagt es nicht |
| was | „614.000 Kommentare“, „samt Antworten“ | 00-start.js:94 → facts.was.values.comments (614.027) | 614.027 (analysis_comments_channel.totalComments); darin 152.348 Antworten der Creator selbst. comment_counts ergibt 599.367 | OK, „samt Antworten“ deckt die Creator-Antworten knapp ab |
| was | „2.700 Std.“ | 00-start.js:95 → facts.was.values.hours (2.736) | 2.736,0 Std.; 4.088 Shorts ohne Länge (zusammen höchstens rund 50 Std.) | OK |
| was | Headline „jede Änderung gespeichert“ | 00-start.js:83, Text | 8.850 der 13.896 Videos (kaltes Tier) seit spätestens 17.07. nicht mehr abgefragt | FALSCH als Aussage: Änderungen an Aufrufen und Likes von zwei Dritteln der Videos werden seit Juli nicht mehr gespeichert |

Kontextzeile: keine Grafik; „Stand 30. Okt. 2026“ steht in der Kanalzeile. OK.

#### warum – „Warum? Fortwährende, nicht aufhaltbare Eskalation“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| warum-0/1 | „Nur noch ein Feature … 30. Okt. 2026, 04:09 Uhr“ | 00-start.js:159–162 → meta.snapshot_utc | 03:09:50 UTC = 04:09 Uhr MEZ | OK (Osterei, Zeit des Snapshots) |
| warum-0/1 | „FERNBEDIENT wurde hinzugefügt, jetzt 39 Kanäle“, „28. Juni 2026“ | 00-start.js:151–156 → facts.warum.rows (letzter Tag, Summe channels_added) → scripts/sql/warum.sql | FERNBEDIENT erste Abozahl am 28.06.; Summe 39. Auch über alle 47 Kanäle ist FERNBEDIENT der letzte Neuzugang (`review/sql/04-warum.sql`) | OK. Damals liefen schon 47 Kanäle, „jetzt 39“ folgt der 39-Kanal-Regel |
| warum-0/1 | „Heatmaps, Werbeabschnitte, Storyboards und Community-Posts …“, „22. Juni 2026“ | 00-start.js:141–149 → facts.warum.values.first_heatmap / first_ad_segments / first_storyboard / first_post | jeweils erster Eintrag am 22.06.2026 (Berliner Datum) | OK |
| warum-0/1 | „KI-Auswertung hat das erste Video gelesen“, „7. Juni 2026“ | 00-start.js:136–139 → facts.warum.values.first_llm | erstes generated_at 07.06.2026 (Backfill 07.–09.06., dann 17./18.10.) | OK |
| warum-0/1 | „bei 12 Kanälen“, „25. Mai 2026, 22:06 Uhr“ | 00-start.js:130–134 → facts.warum.rows[0].channels_added, facts.titel.values.start_utc | 12 Kanäle am 25.05., auch über alle 47 (kein versteckter am ersten Tag); erste Abfrage 20:06:11 UTC = 22:06 Uhr MESZ | OK |

Kontextzeile: Logbuch ohne Grafik, nicht nötig.

#### wie – „Im Schnitt kommt alle 3,4 Sekunden ein neuer Messwert dazu“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| wie | „3,4 Sekunden“ (Headline) | 00-start.js:191 → facts.wie.values.seconds_per_measurement (3,4001) → scripts/sql/wie.sql | 3,4001 s (3.996.955 Zeilen seit 25.05., 39 Kanäle) = 17,6 pro Minute (`review/sql/05-wie.sql`) | UNKLAR: Wert stimmt, widerspricht aber der Kachel daneben (siehe unten). Die Rate ist von 26 pro Minute im Juli auf 12,5 im Oktober gefallen; „kommt“ im Präsens stimmt so nicht mehr |
| wie | „13 pro Minute“, „Wochenschnitt vor dem Snapshot“ | 00-start.js:218–219 → facts.wie.values.measurements_per_second_recent (0,2154) × 60 | 130.249 Zeilen in 7 Tagen = 12,9 pro Minute = alle 4,6 s | UNKLAR: Wert stimmt, aber Headline „alle 3,4 s“ heißt 17,6 pro Minute, die Kachel zeigt 13. Wer nachrechnet, sieht einen Widerspruch |
| wie | „anonym“ | Text | – | OK |
| wie | „Erfasst seit 25. Mai 2026“ | 00-start.js:195 → facts.titel.values.start_date | 25.05.2026 | OK |
| wie | „Messwerte 3.996.955“, „Stand: 30. Okt. 2026, 04:09 Uhr“ | 00-start.js:196 → facts.wie.values.measurements, meta.snapshot_utc | 3.020.763 + 976.192 = 3.996.955 | OK (exakt als Zähler, NAKO §3) |
| wie | „Von der ersten Minute an: 635 Videos“, „Videos, die wir ab dem Upload verfolgt haben“ | 00-start.js:197 → facts.wie.values.from_first_minutes | 635 = erste Messung höchstens 10 Minuten nach Veröffentlichung, von 1.603 Videos seit Start. Nur 124 innerhalb der ersten Minute, davon 114 vor der Veröffentlichung abgefragt (geplante Premieren/Streams); 200 der 635 sind Streams oder Premieren | UNKLAR: die Zahl meint die ersten zehn Minuten, die Beschriftung liest sich wie die erste Minute (S2.6) |
| wie | „Transkripte 8.097“ | 00-start.js:198 → facts.wie.values.transcripts | 8.097 (transcripts mit Inhalt = analysis_video-Zeilen der 39) | OK |
| wie | „17 Mio. gesprochene Wörter“ | 00-start.js:198 → facts.wie.values.words (17.133.212) | 17.133.212 tokenCount; Gegenprobe über die Rohsegmente 17,2 Mio. | OK |

Kontextzeile: keine Grafik. Live-Kachel zeigt ohne Netz den Snapshot-Wert mit Zeitstempel. OK.

#### abfragen – „Wir haben die Abozahl von haus:automation 26.625-mal abgefragt, sie hat sich einmal geändert“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| abfragen | „26.625-mal“, „einmal geändert“ | 00-start.js:251–252 → facts.abfragen.values.haus_automation_polls / _changes → scripts/sql/abfragen.sql | 26.625 Abfragen, 1 Änderung (136.000 → 137.000); haus:automation ist der Kanal mit den wenigsten Änderungen (`review/sql/06-abfragen.sql`) | OK |
| abfragen | Achse 135.000–138.000 „Abos“, 06.2026–10.2026 „Monat“ | 00-start.js:268–280 → facts.abfragen.haus_automation | Werte 136.000 (15.552 Abfragen) und 137.000 (11.073) | OK (Linie, Achse darf um die Daten liegen) |
| abfragen | Marke „24. Juli, 00:45 Uhr“, Kachel „Vor 3 Monaten“, „24. Juli 2026, 00:45 Uhr“ | 00-start.js:258–262, :277 → facts.abfragen.values.haus_automation_last_change_utc | 23.07.2026 22:45:04 UTC = 24.07. 00:45 Uhr MESZ; am 14.11. sind es 113 Tage, weiter „Vor 3 Monaten“ | OK |
| abfragen | „0,3 %“, „2.812 von 975.847 Abfragen“, „Alle 39 Kanäle“ | 00-start.js:263–264 → facts.abfragen.values.change_share / changes_total / polls_total | 2.810 Änderungen in 975.808 Abfragen mit Vorgänger (0,288 %); 345 Abfragen ohne Wert. Pipeline lässt die leeren Zeilen vorher weg und zählt dadurch 2 Wechsel über Lücken mit | OK, Abweichung ohne Belang |
| abfragen | Kontextzeile „seit 27. Mai 2026, n = 26.625 Abfragen. YouTube zeigt große Abozahlen auf drei Stellen gerundet.“ | 00-start.js:256–257 | erste Abfrage 27.05.2026, 17:49 Uhr | OK. Das Ende des Zeitraums (Snapshot) fehlt, ist aber durch die Achse klar |

#### raum – „15 von 39 Kanälen, aber sechs von zehn Aufrufen sitzen hier“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| raum-0 | „15 von 39 Kanälen“, 15 Personen-Badges | 01-raum.js:38, :49 → ctx.room.count()/total() aus anwesend.json | 15 Anwesende ohne FERNBEDIENT, 39 Kanäle (`review/sql/07-raum.sql`) | OK |
| raum-1/2 | „sechs von zehn Aufrufen“ | 01-raum.js:44, :50 → Math.round(Anteil/10) | 60,93 % → sechs von zehn | OK in der Sache; FORMAT: NAKO §7 will Ziffern vor Substantiven („6 von 10 Aufrufen“) |
| raum-1/2 | „61 %“ Aufrufe | 01-raum.js:72 → ctx.room.share("views") aus channels.*.views → scripts/sql/_channels.sql | 60,93 % (Summe der höchsten Messung je Video). Anwesende: 81 % ihrer Aufrufe stammen von Videos, die zuletzt vor August gemessen wurden, beim Rest 66 %. Der Anteil ist damit eher zu niedrig als zu hoch | OK |
| raum-1/2 | „65 %“ Kommentare | 01-raum.js:74 → ctx.room.share("comments") aus channels.*.comments (totalComments) | 65,48 %; ohne die Antworten der Creator selbst 66,9 %, über comment_counts 65,2 % | OK |
| raum-2 | „65 %“ Abos, „aller angezeigten Abos der 39 Kanäle, nicht bereinigt“ | 01-raum.js:80–81 → ctx.room.share("subs") (Ersatz, solange facts.raum.publikum aus Prod fehlt) | 64,71 % | OK; Anteil an gerundeten, mehrfach gezählten Abos, aber so beschriftet |

Kontextzeile: keine. Die Folie hat keine Grafik, nach §5 also keine Pflicht. Was „Aufrufe“ hier heißt (höchste Messung je Video, ältere Videos Stand Juli) und der Stand fehlen auf der Folie.

Aussagen: „sechs von zehn Aufrufen sitzen hier“ stimmt (60,9 %). Fast die Hälfte davon trägt ein Kanal: Spiel und Zeug allein hat 29,8 % aller Aufrufe der 39.

#### festland – „Die Szene ist kein Archipel, sondern ein Festland“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| festland | „693 von 741“ verbundene Kanalpaare | 01-raum.js:289–290 → facts.festland.values.pairs_connected / pairs_total → scripts/sql/festland.sql | 39 × 38 / 2 = 741 Paare, 693 mit mindestens einer gemeinsamen Person (analysis_network, scope channels, nur die 39) (`review/sql/08-festland.sql`) | OK |
| festland | „12 % Überschneidung“, „smarterkram und T-Flow Smart Home: 293 Menschen“ | 01-raum.js:278–295 → facts.festland.edges, engstes Paar unter den Anwesenden | Jaccard 0,1170, Gewicht 293; nachgerechnet aus den Kommentierenden der Knoten ebenfalls 0,1170. Nächstes Paar im Raum: haus:automation und verdrahtet 0,1067 | OK |
| festland | Kontextzeile „Punkt = Kanal, Linie = gemeinsame Kommentierende, 39 Kanäle, Stand 30. Okt. 2026.“ | 01-raum.js:285–286 → nodes.length, meta.snapshot_label | 39 Knoten, Netz erzeugt am 30.10.2026 03:09 UTC | OK |
| festland | Beschriftete Kanäle im Netz | 01-raum.js:301 → nur Anwesende und das Paar | 15 Namen, alle sichtbar und anwesend; kein versteckter Kanal beschriftet | OK |

Aussagen: „kein Archipel“ ist mit 693 von 741 Paaren gedeckt, die Schwelle ist allerdings eine einzige gemeinsame Person (steht auf der Karte). Die Louvain-Gemeinschaften sind schwach (funfacts DEAD_ENDS, K-network), die Folie behauptet keine. Hinweis: Fehlt ein Paar im Raum, fällt die Folie auf „Engstes Publikum der Szene“ zurück. Dort liegen drei Paare praktisch gleichauf (0,1172 / 0,1171 / 0,1170), und genau dieses Unentschieden steht in DEAD_ENDS als „nicht als das Paar erzählbar“. Mit den Vorgaben aus anwesend.json tritt das nicht ein.

### 01 Videos & Shorts (Folien 9 bis 16, `02-videos.js`)

Alle Nachrechnungen laufen über `review/sql/_basis.sql` (39 sichtbare Kanäle aus `kiosk_channel_config`, Berliner Zeit mit Session-Zeitzone UTC). Die eigenen Abfragen sind vor dem Lesen der Pipeline-SQL entstanden.

#### kapitel-videos – „01 Videos & Shorts“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kapitel-videos | 13.896 Videos | 02-videos.js:115 → facts.was.values.videos → scripts/sql/was.sql | 13.896 (`09-kapitel-videos.sql`) | OK, nur 39 Kanäle (alle 47: 23.427) |
| kapitel-videos | 39 Kanälen | 02-videos.js:117 → meta.channels_visible | 39 | OK |
| kapitel-videos | 4.237 davon Shorts | 02-videos.js:116 → facts.was.values.shorts → was.sql | 4.237 | OK |

Kontextzeile: keine, Kapitelfolie ohne Diagramm. Exakte Zahlen sind hier als Korpusgröße (n) vertretbar.

#### erste-videos – „Wessen erstes Video ist das älteste hier im Raum?“ / „Am Anfang war „EEE Pc Touchscreen Kalibrierung & Tests““

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| erste-videos-0 | Achse 2008 bis 2026 | 02-videos.js:143 (aus den Daten der 15 Kanäle) | ältestes Datum 21.02.2008 | OK |
| erste-videos-0/1 | „15 Kanäle im Raum“ | 02-videos.js:212 → ctx.room | 15 Kanäle aus anwesend.json, alle mit Video | OK |
| erste-videos-1 | 21.02.2008 (Tristans Smartes Heim) | 02-videos.js:227 → facts.erste-videos.rows[].first_date → erste-videos.sql | 21.02.2008, 18:58 Uhr Berliner Zeit (`10-erste-videos.sql`) | OK |
| erste-videos-1 | „nächstes Video erst 2021“ | 02-videos.js:227 → rows[].second_date, days_to_second | nächstes Video 01.01.2021, 4.698 Tage später | OK |
| erste-videos-1 | Punkte der übrigen 14 Kanäle (Spiel und Zeug 2014, verdrahtet 2015, SmartHome yourself 2015, haus:automation 2016, smartrev 2018, Richard Polzer 2019, simon42 2020, Jan Pörtner 2021, Flotomation 2022, Smartzeug 2022, Alex Kly 2022, smart home & more 2023, smarterkram 2024, T-Flow 2024) | rows[].first_date | alle 39 Erstdaten und Titel identisch | OK |

Kontextzeile: „Ältestes heute noch öffentliches Video je Kanal, 15 Kanäle im Raum, Datum in Berliner Zeit. Stand 30. Okt. 2026.“ Stimmt mit den Daten.
Aussagen: „das älteste hier im Raum“ stimmt (Tristan 2008, danach Spiel und Zeug 2014). Format: „21.02.2008“ ist das Tabellenformat; im Diagramm vertretbar.

#### shorts – „2026 wird zum ersten Mal mehr hochkant gefilmt“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| shorts | 2026 (erstes Jahr mit mehr Shorts) | 02-videos.js:264 → facts.shorts.series → shorts.sql | einziges Jahr mit Shorts > lange Videos: 2026 (`11-shorts.sql`) | OK |
| shorts | Shorts 1.515 | 02-videos.js:297 → series[2026].shorts | 1.515 | OK |
| shorts | Lange Videos 1.412 | 02-videos.js:298 → series[2026].long | 1.412 (davon 668 Premieren oder Livestreams) | OK |
| shorts | Linien 2013 bis 2025 | series | alle Jahreswerte identisch | OK |
| shorts | „Shorts in Deutschland ab 14. Juli 2021“ | 02-videos.js:290 → facts.shorts.values.shorts_launch_de → in shorts.sql fest eingetragen (`DATE '2021-07-14'`) | nicht aus den Daten | UNKLAR: externe Konstante, Quelle nur „YouTube-Blog“ ohne Link |
| shorts | 87 % Shorts | 02-videos.js:285 → rows[flotomation].short_share | 0,8734 | OK |
| shorts | Flotomation, 276 von 316 Videos | 02-videos.js:286 → rows[flotomation] | 276 / 316; höchster Anteil im Raum (Alex Kly 81 %) | OK |
| shorts | Achse 0 bis 2.000 Videos, 2013 bis 2025 | charts.line, F.short | – | OK |
| shorts | n = 13.896 Videos, „2026 bis 30. Okt.“ | 02-videos.js:272 → facts.shorts.n, window | 13.896; jüngstes Video 29.10.2026 | OK |

Kontextzeile: passt. Die sechs Videos aus 2008 bis 2012 sind in n enthalten, aber nicht gezeichnet (Reihe ab 2013); das ist vernachlässigbar.
Aussagen: „zum ersten Mal mehr“ hält, auch im gleichen Zeitraum (1.1. bis 30.10.): 2025 1.021 Shorts gegen 1.463 lange, 2026 1.515 gegen 1.412. Ohne Premieren und Livestreams auf der langen Seite wäre der Vorsprung größer (744 lange). „wird“ ist richtig, das Jahr läuft noch.

#### ifa – „Jan Pörtner hat an einem einzigen IFA-Tag 63 Shorts hochgeladen“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| ifa | 63 Shorts | 02-videos.js:323 → facts.ifa.values.jan_poertner_shorts / _uploads → ifa.sql | 63 Uploads am 07.09.2026, alle Shorts, 63 verschiedene Zeitstempel von 06:30 bis 19:05 Uhr, alle mit „IFA 2026“ im Titel (`12-ifa.sql`) | OK, kein Artefakt der Erfassung |
| ifa | Balken 63 am 7. Sept. | 02-videos.js:349 → series | identisch; übrige Tage 0 bis 5 | OK |
| ifa | „Platz 2: 27 an einem Tag, SmartHütte“ | 02-videos.js:352 → values.second_uploads, second_ch | 27 am 24.02.2026, zweitgrößter Kanal-Tag der 39 Kanäle | OK (siehe Kontextzeile) |
| ifa | Achse 0 bis 80 Uploads, „Tag im September 2026“ | 02-videos.js:334, 340 | – | OK |

Kontextzeile: „Uploads je Kalendertag in Berliner Zeit. Gestrichelt: der zweitgrößte Upload-Tag eines Kanals überhaupt. Stand 30. Okt. 2026.“ Es fehlt n (Jan Pörtner im September: 76 Uploads, 73 Shorts). „eines Kanals überhaupt“ gilt nur für die 39 Kiosk-Kanäle; ein ausgeblendeter Kanal hatte am 05.06.2026 29 Uploads an einem Tag (`12-ifa-alle-kanaele.sql`, ohne Namen).
Aussagen: Der IFA-Termin steht nicht in den Daten, die Titel der 63 Shorts nennen aber „IFA 2026“. SmartHüttes 27 Videos sind der Start des Kanals: alle innerhalb von zwei Minuten am ersten Tag veröffentlicht. Das ist wahr, aber eine andere Art Rekord.

#### laenger – „Ein typisches Video dauert heute fünfmal so lange wie 2014“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| laenger | fünfmal | 02-videos.js:378 → series[2026].median_min / values.median_2014_min | 5,04 (`13-laenger.sql`) | UNKLAR: Rechnung stimmt, Basisjahr irreführend |
| laenger | 2014 (Basisjahr) | 02-videos.js:376 → values.median_2014_min → laenger.sql, Jahr 2014 fest eingetragen | 2014 = 72 Videos von 2 Kanälen, 79 % davon CTech&Media (`13-laenger-basisjahr.sql`) | UNKLAR: von Hand gewähltes Jahr mit dem niedrigsten Median |
| laenger | 3:06 Min. | 02-videos.js:391 → series[2014].median_min | 3,0917 Min. = 3:06 | OK, FORMAT „Min.“ hinter m:ss |
| laenger | 15:35 Min. | series[2026].median_min | 15,5833 Min. = 15:35 | OK, FORMAT wie oben |
| laenger | Linie 2014 bis 2026 | series | alle Jahresmediane identisch | OK |
| laenger | Achse 0 bis 20 Minuten | charts.line | – | OK |
| laenger | n = 9.481 Videos | 02-videos.js:385 → facts.laenger.n | 9.481 alle Jahre; im Bild (2014 bis 2026) 9.432 | UNKLAR: n enthält 49 Videos aus 2008 bis 2013, die nicht gezeichnet sind |

Kontextzeile: „Median je Jahr, ohne Shorts und Livestreams über einer Stunde, 2026 bis 30. Okt.; n = 9.481 Videos.“ Ausschlussregel stimmt (was_livestream und ab 60 Minuten; Premieren bleiben drin). n passt nicht ganz zum gezeigten Zeitraum, und die Kontextzeile sagt nicht, dass 2014 nur zwei Kanäle sind.
Aussagen: Der Methodentext nennt „Jahre mit mindestens 40 Videos“; danach wäre 2013 das erste Jahr (43 Videos, ein Kanal, 3:50) und der Faktor 4,1. Gewählt ist 2014, das Jahr mit dem niedrigsten Median. Hinter 2014 stehen zwei Kanäle, 2026 sind es 38. Der „fünfmal“-Sprung ist damit vor allem ein Wechsel der Kanäle, nicht dass dieselben Leute länger drehen: Kanäle mit mindestens 10 langen Videos 2019 und 2026 (9 Kanäle) haben im Median den Faktor 1,6. Ein Basisjahr mit breiter Abdeckung wäre 2018 (399 Videos, 8 Kanäle, Median 8:47, Faktor 1,8) oder 2016 (170 Videos, 7 Kanäle, 5:58, Faktor 2,6). Dazu kommt: nur heute noch öffentliche Videos zählen, alte kurze Clips sind eher gelöscht.

#### acht-minuten – „Was passiert hier bei 8:00?“ / „Knapp über 8:00 Minuten gibt es fast doppelt so viele Videos wie knapp darunter“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| acht-minuten-0/1 | 8:00 | 02-videos.js:429 → values.midroll_threshold_s (480, in acht-minuten.sql fest eingetragen) | YouTube-Regel, keine Messgröße | OK |
| acht-minuten-0/1 | Balken je 10 Sekunden, 6:00 bis 10:00 | 02-videos.js:483 → series[].ab_2022 | alle 24 Klassen identisch (`14-acht-minuten.sql`) | OK |
| acht-minuten-1 | 8:00 bis 8:29: 183 Videos | 02-videos.js:450 → values.from_8_00_to_8_29 | 183 | OK |
| acht-minuten-1 | 7:30 bis 7:59: 104 Videos | 02-videos.js:451 → values.from_7_30_to_7_59 | 104 | OK |
| acht-minuten-1 | Verhältnis 1,8× | 02-videos.js:452 → values.ratio | 1,7596 | OK |
| acht-minuten-1 | „fast doppelt so viele“ | 02-videos.js:20 (soViele, 1,65 bis 1,95) | 1,76 | OK, knapp; „knapp 1,8-mal“ wäre genauer |
| acht-minuten-0/1 | n = 1.130 Videos, seit 2022 | 02-videos.js:441 → facts.acht-minuten.n | 1.130 Videos zwischen 6:00 und 9:59 (alle langen Videos seit 2022: 6.537) | OK |
| acht-minuten-0/1 | Achse 0 bis 80 Videos | charts | – | OK |

Kontextzeile: „Lange Videos seit 2022 in 10-Sekunden-Schritten, mit Premieren und Livestreams; n = 1.130 Videos. Stand 30. Okt. 2026.“ Stimmt; dass n nur das Fenster 6:00 bis 10:00 zählt, zeigt die Achse.
Aussagen: Es ist eine Stufe, kein einzelner Ausreißer: im Mittel 35,5 Videos je Klasse unter 8:00, 58,7 darüber; 8:30 bis 8:59 hat 188. Bis 2019 gibt es die Stufe nicht (48 gegen 58). Die Wahl „seit 2022“ passt zu den Dead Ends der Fun-Facts (2020/21 noch keine Stufe). Format: „8:00 Minuten“ in der Überschrift mischt m:ss mit Einheit.

#### abos – „Seit dem 20. Juni ging ein Drittel aller neuen Abos an simon42“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| abos | 20. Juni | 02-videos.js:514 → facts.abos.window → abos.sql (fest eingetragen, erster Tag mit allen Kanälen außer FERNBEDIENT) | letzter erster Messtag außer FERNBEDIENT: 19.06.2026 | OK |
| abos | ein Drittel | 02-videos.js:513 → values.top_share | 0,3347 (`15-abos.sql`); Deck 0,3345 | OK |
| abos | 66.000 (simon42) | 02-videos.js:534 → rows[simon42].gain | 208.000 → 274.000 = 66.000 | OK |
| abos | von 197.000 | 02-videos.js:534 → values.gain_total | 197.181 (UTC-Tage, ohne FERNBEDIENT) + 100 FERNBEDIENT ab 28.06. = 197.281; mit Berliner Tagen 197.194 | OK, Unterschied unter 0,1 % |
| abos | Spiel und Zeug 13.000, smarterkram 7.000, Smartzeug 6.200, Alex Kly 4.600 | rows[].gain | identisch | OK |
| abos | Balken ohne Zahl: SmartHomeFox, Stecker Checker, technik inside, smattex, SmarthomeAssistent | rows[].gain | 54.800, 9.900, 7.200, 3.340 (eigene: 3.350), 3.000 | OK |
| abos | Achse 0 bis 80.000 Neue Abos | charts.bars, F.short | – | OK |
| abos | „die 10 größten Zuwächse der 39 Kanäle“ | 02-videos.js:520, 528 | 10 Balken, Reihenfolge wie eigene Rechnung | OK |
| abos | 20. Juni 2026 bis 30. Okt. 2026 | 02-videos.js:518 → window | letzter Messtag 30.10.2026 | OK |

Kontextzeile: stimmt, nennt die Rundung von YouTube. Die Tagesmaxima der Pipeline laufen auf UTC-Tagen, nicht Berliner Tagen; das ändert nichts Sichtbares.
Aussagen: „neue Abos“ ist der Netto-Zuwachs der angezeigten Zahl (Steuer dein Leben −500 ist mit drin); die Kontextzeile sagt „Zuwachs“, das reicht. Rundung: bei simon42 ±1.000, „ein Drittel“ hält auch dann (0,33 bis 0,34). Erste-Abfrage-Ausreißer (simon42 136.000 am 25.05.) liegen vor dem Start und zählen nicht.

#### serverschrank – „Richard Polzer gewann von Juni bis Oktober 7 Abos – dann kam der Serverschrank“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| serverschrank | 7 Abos (Juni bis Oktober) | 02-videos.js:558 → values.gain_before → serverschrank.sql | 575 am 04.06. → 582 am 17.10. = 7 (dazwischen höchstens 584) (`16-serverschrank.sql`) | OK |
| serverschrank | „von Juni bis Oktober“ | 02-videos.js:557 → values.first_day, published | erster Messtag 04.06.2026, Tag vor dem Upload 17.10.2026 | OK |
| serverschrank | +102 in 13 Tagen | 02-videos.js:586 → values.gain_after, days_after | 582 → 684 = 102; 17.10. bis 30.10. = 13 Tage (online seit 18.10., 18:00 Uhr) | OK, Zeitraum eher großzügig gezählt |
| serverschrank | Video vom 18. Okt. / Hochgeladen am 18. Okt. 2026 | 02-videos.js:571, 582 → values.published | 18.10.2026, 18:00 Uhr Berliner Zeit | OK |
| serverschrank | 32.075 Aufrufe bis 29. Okt. 2026 | 02-videos.js:572 → facts.serverschrank.views[-1] | 32.075, letzte Abfrage 29.10., 19:59 UTC (warm) | OK, FORMAT: im Fließtext gerundet 32.100 |
| serverschrank | „nach YouTubes neuer Zählweise“ | 02-videos.js:572 | Upload nach dem 24.08.2026 | OK, Bruch berücksichtigt |
| serverschrank | Achse 550 bis 700 Abos, 06.2026 bis 10.2026 | 02-videos.js:577, 580 | – | OK (Linie, keine Balken) |
| serverschrank | 4. Juni 2026 bis 30. Okt. 2026 | 02-videos.js:562 → values.first_day, last_day | 04.06. bis 30.10.2026 | OK |

Kontextzeile: stimmt („unter 1.000 zeigt YouTube die genaue Zahl“ ist richtig, Richard Polzer liegt darunter). Kein n nötig, ein Kanal.
Aussagen: Richard Polzer hat zwischen Juni und dem Serverschrank-Video nur ein Video hochgeladen (03.10., IFA-Rückblick). Die Flaute fällt also mit einer Upload-Pause zusammen; die Überschrift bleibt richtig. Die Aufrufe je Tag in deck-data laufen auf UTC-Tagen, sichtbar ist nur der letzte Wert, der stimmt.

### 02 Wie die Szene spricht (Folien 17 bis 25, `03-sprache.js`)

Alle Zahlen dieses Kapitels kommen aus den Transkripten (transcript_segments, analysis_video) der 39 sichtbaren Kanäle. Keine Folie nutzt Aufrufe, Abos, LLM-Analysen oder Kommentatorennamen; der Bruch am 24.08.2026, die Poll-Tiers und die Abo-Rundung spielen hier keine Rolle. Die Falle, die hier zählt, ist der Wechsel der automatischen Untertitel: Uploads ab 2025 haben punktierte Untertitel, und die neue Spracherkennung schreibt „äh“ und „ähm“ achtmal so oft (5,98 statt 0,72 je 1.000 Wörter, `review/sql/20-fuellwoerter.sql`). 8.097 der 13.896 Videos haben ein Transkript (7.650 automatisch, 447 von Hand).

#### kapitel-sprache – „02 Wie die Szene spricht“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kapitel-sprache | 17 Mio. Wörter | 03-sprache.js:85 `F.short(v.words)` → facts.kapitel-sprache.values.words (17.133.212, Summe analysis_video.tokenCount) → scripts/sql/kapitel-sprache.sql | 17.133.212 aus tokenCount; 17,2 bis 17,3 Mio. direkt aus transcript_segments (`17-kapitel-sprache.sql`) | OK |
| kapitel-sprache | 8.097 Transkripte | :85 `F.num(v.transcripts)` → values.transcripts | 8.097 (7.650 automatisch, 447 von Hand) | OK |
| kapitel-sprache | 29-mal „Krieg und Frieden“ | :87 `F.rate(v.books)` → values.books 29,17 = Wörter / 587.287 | 29,2 bis 29,5 | OK. 587.287 steht fest im Pipeline-SQL (Wortzahl der englischen Übersetzung, in method genannt) |

#### einfach – „Welches Wort fällt in den meisten Videos?“ / „In 77 % aller Videos fällt das Wort „einfach““

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| einfach-0, -1 | 8.097 Videos mit Transkript | 03-sprache.js:119/148 `F.num(fact.n)` → facts.einfach.n → einfach.sql (Summe videoCount aus analysis_channel) | 8.097 (`18-einfach.sql`) | OK |
| einfach-1 | 77 % (Überschrift, Balken „einfach“) | :146 `F.share(top.share)` → rows[0].share 0,7714 | 6.246 / 8.097 = 77,1 % | OK |
| einfach-1 | 6.246 von 8.097 Videos, bei allen 39 Kanälen | :149 rows[0].videos, rows[0].channels, meta.channels_visible | 6.246; „einfach“ fällt bei allen 39 Kanälen | OK |
| einfach-1 | „mir“ 74 %, „natürlich“ 74 % | :130 rows[1], rows[2] | „natürlich“ 73,7 %, „mir“ 73,6 % | OK gerundet, Reihenfolge vertauscht |
| einfach-1 | „Dahinter gleichauf: „mir“ und „natürlich“, 5.959 und 5.958 Videos“ | :137 rows[1..2].videos. Die Pipeline summiert die Top-40-Listen je Kanal (analysis_channel.brandTokens); „natürlich“ fällt bei 38 Kanälen, steht aber nur in 37 Listen | „natürlich“ 5.970 Videos (38 Kanäle), „mir“ 5.960 (39) | FALSCH: beide Zahlen zu niedrig, Reihenfolge falsch. „Gleichauf“ hält (10 Videos Abstand) |
| einfach-1 | Balken „ganze“, „video“, „bis“ ohne Wert, sichtbar etwa 69 %, 66 %, 63 % | rows[3..5].share (gleiche Top-40-Kürzung: „bis“ fällt bei allen 39 Kanälen, steht aber nur in 32 Listen) | 70,9 %, 69,1 %, 67,6 % | FALSCH: 2 bis 5 Pp. zu kurz, Reihenfolge stimmt |
| einfach-1 | Achse 0 % bis 100 %, „Anteil der Videos“ | :127 | – | OK |
| einfach-1 | Kontextzeile: n = 8.097, Stand 30. Okt. 2026 | :123 | 8.097 | OK |

Aussagen: „einfach“ ist das Wort in den meisten Videos, wenn man die Stoppwortliste des Kiosks (packages/analysis/src/stopwords.ts) anwendet. Mit derselben Liste direkt aus den Transkripten gezählt ergibt sich dieselbe Rangfolge (einfach, natürlich, mir, ganze, video, bis). Ohne diese Liste läge „schon“ knapp davor (6.289 Videos); die Kiosk-Liste führt „schon“ als Stoppwort. Die Kontextzeile sagt „Füll- und Stoppwörter ausgenommen“, zeigt aber „mir“ und „bis“, die in gängigen Stoppwortlisten stehen; das fällt im Saal auf. Das Dead End „brandTokens ist keine Markenliste“ (funfacts DEAD_ENDS) betrifft die Folie nicht, sie nutzt die Liste als Wortliste.

#### tempo – „Wer redet am schnellsten?“ / „Jan Pörtner auf 0,75× ist immer noch schneller als smartrev“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| tempo-1 | 0,75× | 03-sprache.js:172–174 `F.dec(jan_poertner_075 / jan_poertner_wpm, 2)`; 0,75 steht im Pipeline-SQL (Abspielgeschwindigkeit, Teil des Witzes) | – | OK |
| tempo-1 | Jan Pörtner auf 0,75× schneller als smartrev | values.jan_poertner_075 151,5 > values.smartrev_wpm 143,1 | 153,8 > 144,3 (`19-tempo.sql`). Hält auch getrennt nach Untertitel-Generation: vor 2025 149,5 > 140,9, ab 2025 156,1 > 150,0 | OK |
| tempo-1 | Balken 207, 202, 193, 187, 176, 175, 172, 165, 163, 159, 157, 156, 154, 153, 147, 143, 108 | :209 rows[].wpm, `F.short` | 208,7; 205,0; 194,3; 190,2; 177,7; 176,7; 173,2; 167,0; 164,6; 160,6; 158,1; 156,9; 155,8; 153,8; 148,3; 144,3; 110,3 | OK. Meine Werte liegen 1 bis 2 % höher, weil mein Tokenizer Ziffern mitzählt; Reihenfolge identisch |
| tempo-1 | Referenzlinie „Jan Pörtner × 0,75“ bei 151 | :212 values.jan_poertner_075 | 153,8 | OK |
| tempo-1 | Techpool am schnellsten (Rekordfarbe), Aber Einfach am langsamsten | values.fastest, values.slowest | Techpool 208,7, Aber Einfach 110,3 | OK |
| tempo-1 | Kontext: 7.644 Videos mit Transkript | fact.n | 7.645 | OK |
| tempo-1 | Kontext: Median der 39 Kanäle: 164 | values.median_channels 163,8 (39 Kanäle, FERNBEDIENT mit 2 Videos eingeschlossen) | 165,2 | OK |
| tempo-1 | Stand 30. Okt. 2026 | meta.snapshot_label | – | OK |

#### fuellwoerter – „verdrahtet sagt „halt“ 4,8-mal so oft wie die Szene“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| fuellwoerter | verdrahtet, „halt“, 4,8-mal (Überschrift, erster Balken) | 03-sprache.js:241–244 höchstes Verhältnis im Raum → facts.fuellwoerter.rows (verdrahtet, ratio 4,78) → fuellwoerter.sql | 4,77; 9.311 Nennungen (`20-fuellwoerter.sql`) | OK. „halt“ ist über den Untertitel-Wechsel stabil (2,38 und 2,20 je 1.000 Wörter) |
| fuellwoerter | Balken: „quasi“ 3,3× Jan Pörtner, „ja“ 2,9× smartrev, „quasi“ 2,6× Flotomation, „eben“ 2,5× haus:automation, „eben“ 2,4× simon42, „eigentlich“ 1,8× Alex Kly, „mal“ 1,4× SmartHome yourself, „irgendwie“ 1,3× Spiel und Zeug, „mal“ 1,1× smart home & more, „mal“ 0,9× Smartzeug, „mal“ 0,7× Richard Polzer | :256 rows[].ratio, rows[].word | 3,32; 2,93; 2,57; 2,46; 2,41; 1,84; 1,43; 1,33; 1,12; 0,86; 0,72 | OK |
| fuellwoerter | Balken: „ähm“ 3,0× smarterkram, „ähm“ 2,6× T-Flow, „äh“ 1,6× Tristans Smartes Heim | rows[].ratio | Rechnung gleich (2,99; 2,63; 1,61). Nur innerhalb der Uploads ab 2025 verglichen: 1,9×, 1,6×, 1,4× | UNKLAR: durch den Untertitel-Wechsel überhöht |
| fuellwoerter | Rekord der Szene 12× „äh“, Tech:Things, 488-mal | :266 values.record_ch → rows (ratio 11,95, count 488) | 11,98×, 488 Nennungen. Alle 30 Transkripte von Tech:Things stammen aus Uploads ab 2025; innerhalb dieser Uploads 6,3× (weiterhin Rekord) | UNKLAR: die Rechnung stimmt, die 12× entstehen zur Hälfte aus der neuen Spracherkennung (S2.1) |
| fuellwoerter | „letztlich“ 78 %, smarterkram | :271 facts.fuellwoerter.owners | 366 / 469 = 78,0 % | OK |
| fuellwoerter | „letztendlich“ 70 %, Jan Pörtner | owners | 1.225 / 1.758 = 69,7 % | OK |
| fuellwoerter | Kontext: 12 Füllwörter, 17 Mio. Wörter, Stand 30. Okt. 2026 | :249 `(fact.scene).length`, `F.short(fact.n)` (17.315.035) | 12; 17,2 Mio. | OK |
| fuellwoerter | Achse 0× bis 5×, Linie „Schnitt der Szene“ bei 1× | :254–255 | – | OK |

#### laengste-woerter – „Das längste Wort, das ihr je gesagt habt“ / „Den Rekord hält Spiel und Zeug mit 40 Buchstaben“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| laengste-woerter-0, -1 | 15 Balken mit Wort und Länge (T-Flow 38, simon42 34, smarterkram 34, verdrahtet 33, Alex Kly 32, Smartzeug 32, haus:automation 31, SmartHome yourself 31, Flotomation 30, Jan Pörtner 30, Tristans 30, smart home & more 29, smartrev 29, Richard Polzer 27) | 03-sprache.js:296–310 rows[].len, rows[].word → facts.laengste-woerter.rows → laengste-woerter.sql (analysis_video.longestWords) | identische Wörter und Längen für alle 39 Kanäle, direkt aus transcript_segments (`21-laengste-woerter.sql`) | OK |
| laengste-woerter-1 | Spiel und Zeug, 40 Buchstaben, „Überwachungsverwaltungsdigitalfunktionen“ | :315 values.record_ch, record_len, record_word | 40; Video 8JeIp7MnrxM (WWDC 2026, 9. Juni 2026), automatische Untertitel, eigener Untertitel-Abschnitt | OK |
| laengste-woerter | Achse 0 bis 40 „Buchstaben“ | :310 | – | OK |
| laengste-woerter | Kontext: 7.934 Videos, Stand 30. Okt. 2026 | :302 fact.n = Videos mit mindestens einem reinen Buchstabenwort in longestWords | 7.939 Videos mit longestWords, 8.097 mit Transkript | OK nach Definition der Pipeline |

Aussagen: 29 der 39 Kanal-Rekorde stammen aus Uploads ab 2025, die nur etwa die Hälfte der Wörter stellen. Die neue Spracherkennung schreibt Komposita offenbar öfter zusammen. „Hörfehler inklusive“ in der Kontextzeile deckt das ab; kein Änderungsbedarf.

#### besitzer – „Manche Wörter gehören einer einzigen Person“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| besitzer-0, -1 | „offenbar“ 508 von 530 | 03-sprache.js:352 `by[owner].offenbar`, values.offenbar_total → besitzer.sql | 508 von 530, in 180 Videos (`22-besitzer.sql`) | OK |
| besitzer-0, -1 | „Däumchen“ 287 von 293 | :352 daeumchen, daeumchen_total | 287 von 293 | OK |
| besitzer-0, -1 | „YAML“ 0 von 1.246 | :369 `never.yaml`, values.yaml_total | 0 bei Spiel und Zeug; 1.246 in allen Schreibweisen, davon 807 „jammel“ | OK |
| besitzer-1 | Spiel und Zeug, smartrev, Spiel und Zeug | values.offenbar_owner, daeumchen_owner | gleich | OK |
| besitzer-1 | „im Raum am häufigsten: smarterkram“ | :360–366 YAML je 100.000 Wörter, Kanäle ab 100.000 Wörtern | smarterkram 29,9 je 100.000; Szene-Spitze Alles Automatisch 40,8 (nicht im Raum, Text sagt korrekt „im Raum“) | OK |
| besitzer | Kontextzeile | fehlt | – | fehlt: kein n, kein Stand, keine Erklärung, dass „YAML“ die Schreibweisen der Untertitel („Jammel“) mitzählt |

#### ki – „2021 fiel „KI“ alle 109.000 Wörter, 2026 schon alle 2.700“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| ki | 2021, alle 109.000 Wörter | 03-sprache.js:404–408 Jahr vor ChatGPT, `F.short(words_per_ki)` → facts.ki.series[2021] (1.093.822 Wörter / 10 Treffer) → ki.sql | 10 Treffer, davon einer „ki.ka tutorial“ (KiKa, SmartHome yourself). Ohne ihn 9 → 121.536 → 122.000 (`23-ki.sql`) | FALSCH: Fehltreffer bei sehr kleinem n |
| ki | 2026, alle 2.700 | series[2026].words_per_ki 2.722 | 2.695, wenn „KI“ in Komposita wie „KI-Assistent“ mitzählt; 2.897 nur freistehend | OK (Pipeline zählt Komposita mit, method sagt „als eigenes Wort“) |
| ki | Endwert 37 (Nennungen je 100.000 Wörter) | series[2026].ki_per_100k 36,74 | 37,1 | OK |
| ki | Achse 0 bis 40 „Nennungen je 100.000 Wörter“, Jahre 2019 bis 2026 „Upload-Jahr“ | :416–417 | Verlauf gleich (2019 0,2 … 2025 20,2, 2026 37,1) | OK |
| ki | Markierung „ChatGPT, Nov. 2022“ | values.chatgpt_release (fest im Pipeline-SQL, externes Datum 30.11.2022) | – | OK |
| ki | „Ist mein Kanal bald überflüssig?“ fragte simon42 am 26. Dez. 2022 | :432 values.simon42_title, simon42_date | Video LWVAiUGfeCs, 26.12.2022, 9:00 Uhr Berlin; das erste Video der 39 Kanäle mit ChatGPT im Titel | OK |
| ki | 26 Tage nach dem Start von ChatGPT | :433 values.simon42_days_after_chatgpt | 26 | OK |
| ki | Kontext: 17 Mio. Wörter, Stand 30. Okt. 2026 | fact.n 17.315.035 | 17,2 Mio. | OK |

Aussagen: Der Anstieg selbst ist robust (Groß- und Kleinschreibung spielt keine Rolle, die alte Spracherkennung schrieb „ki“ klein, „Kai“ ist fast immer der Vorname). Das funfacts-Dead-End zu gesprochenen Markennamen nennt „KI“ ausdrücklich als stabil.

#### woerterkarte – „Die ganze Szene auf einer Karte: Wörter, die oft zusammen fallen, liegen nah beieinander“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| woerterkarte-0, -1 | Stand 12.09.2026 | 03-sprache.js:10 `MAP_DATE = "2026-09-12"` von Hand, :476 `F.dateNum` | Bild aus dem Wortnetz der Analyse vom 12.09.2026 (analysis/woerter-karte/README.md) | FORMAT: von Hand getippt, Tabellenformat im Fließtext (NAKO: „12. Sept. 2026“) |
| woerterkarte-0, -1 | Karte (keine Zahlen) | assets/karten/woerter-gesamt-breit.jpg, woerter-saugroboter.jpg | Das Wortnetz entsteht in apps/worker/src/jobs/analyze-keyword-network.ts aus Titeln, Transkripten und Kommentaren aller Kanäle, ohne Filter auf die sichtbaren. Der Knoten „ct3003“ existiert (knoten.csv), liegt aber außerhalb beider Ausschnitte und wäre auch drin nicht lesbar. In beiden Bildern ist kein Name eines ausgeblendeten Kanals lesbar (Ausschnitte vergrößert geprüft) | UNKLAR: Karte enthält Daten der 8 ausgeblendeten Kanäle, Folie sagt es nicht |
| woerterkarte-1 | Saugroboter-Insel: Roborock, Dreame, Ecovacs, wischen, saugen, Station, „ganz unten am Rand“ | Text | Inselwörter liegen beim 94. Perzentil der Höhe (unten). Videos zu diesen Marken: 1.369 aus den 39 Kanälen, 71 aus den ausgeblendeten (`24-woerterkarte.sql`); die Insel stammt also aus den sichtbaren Kanälen | OK |

Kontextzeile: „Wörter aus Titeln, Untertiteln und Kommentaren“ stimmt mit dem Code überein. Es fehlt, dass alle beobachteten Kanäle drin sind.

#### ciao – „Jedes zweite Video endet mit Ciao – gehört wird es kaum“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| ciao | „Jedes zweite Video endet mit Ciao“ | 03-sprache.js:510 Anteil 0,4909 liegt zwischen 0,45 und 0,55 → rows[id=ciao] → ciao.sql, Muster `ciao|tschüss|tschüs|tschau` | „Ciao“ oder „Tschüss“: 2.631 von 5.360 (49 %). Nur „Ciao“ (mit „tschau“): 2.145 von 5.360 (40 %). Gegenprobe über die letzten 45 Sekunden der Untertitel: 49,5 % und 40,3 % (`25-ciao.sql`) | FALSCH: zählt Tschüss mit. Marc testet zum Beispiel kommt auf 94 %, sagt aber fast nie „Ciao“ (0,8 %) |
| ciao | Enden mit Ciao 49 % | :534 `F.share(ciao.share)` | 49,1 % für Ciao oder Tschüss | FALSCH (Beschriftung) |
| ciao | 2.631 von 5.360 langen Videos | :535 ciao.videos, fact.n | 2.631, 5.360 | OK |
| ciao | Ciao-Rekord im Raum: 87 %, Jan Pörtner, 123 lange Videos | :536–543 by_channel | 87,0 % (nur „Ciao“: 86,2 %), 123 Videos | OK |
| ciao | Kurve, Achsen 0 % bis 100 % „Laufzeit des Videos“, „Aufmerksamkeit“; „hier: Ciao, 10 %“ | :520 mean_score / Maximum; :525 values.end_vs_max 0,0967 | 0,0475 / 0,491 = 9,7 %. Das Maximum ist der erste Abschnitt (Videostart, der zweite liegt bei 22 % davon). Gegen die Videomitte (Median der Abschnitte 10 bis 90): 19 %; gegen den Höchstwert ab dem dritten Abschnitt: 17 %. Nur Videos mit Ciao (271 mit Kurve): 9 % | UNKLAR: „kaum“ hält knapp (< 20 %), aber 100 % ist der Startartefakt und die Kurve zeigt keine Zuschauerzahl |
| ciao | „gehört wird es kaum“ | :513 end_vs_max < 0,2 | siehe oben | OK knapp |
| ciao | Kontext: 100 Abschnitte, 1.288 lange Videos, ohne lange Livestreams, Stand 30. Okt. 2026 | :517 series.length, values.heatmap_videos | 100; 1.288 | OK |

Aussagen: Die „Meistgesehen“-Kurve ist je Video auf den eigenen Höhepunkt normiert. Das funfacts-Kapitel F hält fest, dass sie zeigt, wo relativ zum Höhepunkt geschaut wird, und keine Zuschauerbindung ist. Das Achsenlabel „Aufmerksamkeit“ und „höchster Wert = 100 %“ (der Start) überzeichnen den Abfall am Ende um den Faktor 2.

### 03 Kommentare (Folien 26 bis 30, dazu `besuch` und `top-kommentar`, `04-kommentare.js`)

Alle Zahlen dieses Kapitels kommen aus `analysis_comments_channel` (eine Zeile je Kanal, erzeugt am 30.10.2026 zwischen 02:59 und 03:09 UTC, also aktuell und keine Mai-Teilmenge). Die Pipeline summiert nur über die 39 sichtbaren Kanäle; die acht versteckten stecken nicht drin (alle 47 zusammen: 829.569 Kommentare, die 39: 614.027). „Kommentare“ heißt überall: gesammelte Kommentare samt Antworten, höchstens 500 der obersten Ebene je Video, und **die eigenen Antworten der Creator zählen mit** (152.348 von 614.027, also 25 %). Keine Folie zeigt Kommentatorennamen. Meine Abfragen laufen über `review/sql/_basis.sql` und kommen ohne Blick in die Pipeline-SQL auf dieselben Rohwerte; die Unterschiede unten sind Deutungsfragen, keine Rechenfehler.

#### kapitel-kommentare – „03 Kommentare“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kapitel-kommentare | 614.000 Kommentare | 04-kommentare.js:99/104 → facts.kapitel-kommentare.values.comments (614.027) → scripts/sql/kapitel-kommentare.sql | 614.027 (26-kapitel-kommentare.sql, Abfrage 1) | OK. Gerundet nach NAKO richtig. Es sind gesammelte Kommentare (bis 500 der obersten Ebene je Video), nicht YouTubes Zählerstand; zum Vergleich letzter Abruf je Video: 599.367. |
| kapitel-kommentare | 152.000 davon Antworten von euch | 04-kommentare.js:100/104 → facts.kapitel-kommentare.values.creator_replies (152.348) | 152.348 für alle 39 Kanäle; die 15 Anwesenden: 93.036 (Abfrage 2) | UNKLAR/irreführend. „von euch“ spricht den Raum an, die Zahl gilt für alle 39 Kanäle samt FERNBEDIENT. |

Kontextzeile: keine (Kapitelkarte). Dass es gesammelte Kommentare sind, steht nirgends auf der Folie.

#### stimmung – „Auf jede Enttäuschung kommen zwei Dankeschöns“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| stimmung | „zwei“ (Dank je Enttäuschung) | 04-kommentare.js:120–124 → facts.danke.values.gratitude_per_disappointment (2,1188) | 116.442 / 54.957 = 2,119 (27-stimmung.sql, Abfrage 2) | OK als Rechnung. Alle 37 Kanäle ab 200 Kommentaren haben mehr Dank- als Enttäuschungs-Treffer (Median 2,4, Spanne 1,02 bis 6,79, Abfrage 4). Aussage aus v2 („doppelt so oft“) hält. Inhaltlich siehe unten. |
| stimmung | Balken Dank 116.000 | 04-kommentare.js:134–141 → facts.danke.rows[gratitude].hits (116.442) | 116.442 | OK |
| stimmung | Balken Enttäuschung 55.000 | facts.danke.rows[disappointment].hits (54.957) | 54.957 | OK |
| stimmung | Balken Lob … Korrektur (ohne Werte) | facts.danke.rows | 32.959 / 21.042 / 13.760 / 12.941 / 10.619 / 3.037 / 2.328 / 1.736, Reihenfolge gleich | OK |
| stimmung | Achse 0 bis 125.000, „Treffer in Kommentaren“ | charts.bars, F.short | – | OK |
| stimmung | Korrekturen: 354 Kommentare je Korrektur | 04-kommentare.js:130–131 → facts.danke.values.comments_per_correction (353,70) | 614.027 / 1.736 = 353,7 | OK. Streng genommen Kommentare je Korrektur-Treffer. |
| stimmung | Kontextzeile: 614.027 Kommentare, 39 Kanäle, Stand 30. Okt. 2026 | 04-kommentare.js:127–128 → facts.danke.n, meta.channels_visible, meta.snapshot_label | 614.027, 39 | OK, aber unvollständig (siehe Kontextzeile) |

Kontextzeile: n, Kanalzahl und Stand stimmen. Es fehlt, dass die 152.348 Antworten der Creator (25 %) mitgezählt sind. Die Emoji-Folie sagt es, diese nicht.

Aussagen: „Dankeschöns“ und „Enttäuschung“ sind Regex-Treffer aus packages/analysis/src/comments.ts. Der Dank je 100 Kommentare steigt mit dem Creator-Anteil eines Kanals (Spearman 0,61, Pearson 0,62 über 31 Kanäle ab 1.000 Kommentaren, Abfrage 3). Ein guter Teil des Danks sind also die Creator, die sich in ihren Antworten bedanken. Trennen lässt sich das mit den offenen Daten nicht (funfacts DEAD_ENDS, Abschnitt J, erster Punkt). „Enttäuschung“ ist ein Wortkorb aus „leider“, „schade“, „nicht ganz“, „stört“, „schlecht“, „nervt“ und ähnlichen; „leider“ steht auch in jeder freundlichen Absage. Wie viel davon „leider“ ist, lässt sich ohne Kommentartexte nicht zählen (UNKLAR).

#### herzen – „Wer verteilt die meisten Herzen?“ / „Flotomation herzt fast jeden zweiten Kommentar“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| herzen-0, herzen-1 | 102.000 Herzen | 04-kommentare.js:178/183 → facts.herzen.values.hearts_total (101.703) | 101.703 (28-herzen.sql, Abfrage 1) | OK |
| herzen-0, herzen-1 | an 17 % aller Kommentare der Szene | 04-kommentare.js:184 → hearts_total / kapitel-kommentare.values.comments | 16,6 %; ohne die Antworten der Creator im Nenner 22,0 % | OK als Rechnung, Nenner enthält die eigenen Antworten der Creator |
| herzen-1 | Schlagzeile „Flotomation herzt fast jeden zweiten Kommentar“ | 04-kommentare.js:147–158 → facts.herzen.rows (flotomation 0,4937) | 671 / 1.359 = 49,4 %. Ohne Flotomations eigene 548 Antworten: 671 / 811 = 82,7 %. Mit diesem Nenner führt Smartzeug mit 91,0 % vor Flotomation 82,7 % und Richard Polzer 80,4 % (Abfrage 2) | FALSCH/irreführend. Fast die Hälfte von Flotomations „Kommentaren“ sind seine eigenen Antworten. Gegen Zuschauerkommentare herzt er gut vier von fünf, und der Sieger wechselt. Vorbehalt: ob ein Creator eigene Antworten herzt, steht nicht in den offenen Daten. |
| herzen-1 | Flotomation 49 %, Richard Polzer 49 %, Smartzeug 49 % | rankBars, F.pct → heart_share × 100 | 49,37 / 48,73 / 48,51 | FORMAT (NAKO §3) und UNKLAR: drei gleiche Werte auf der Folie, trotzdem wird einer orange als Sieger markiert. Richard Polzer hat nur 236 Kommentare. |
| herzen-1 | smart home & more 45 %, T-Flow 42 %, haus:automation 36 %, SmartHome yourself 30 %, smarterkram 27 %, simon42 24 %, smartrev 22 %, Tristan 17 %, verdrahtet 9,5 %, Jan Pörtner 9,3 %, Alex Kly 2,9 %, Spiel und Zeug 1,1 % | facts.herzen.rows | 44,55 / 42,19 / 36,45 / 30,05 / 27,38 / 24,48 / 22,37 / 17,18 / 9,47 / 9,35 / 2,93 / 1,08 | OK (Rundung nach NAKO) |
| herzen-0/1 | Achse 0 % bis 50 % | axisFormat F.pct | – | OK, schmales Leerzeichen vorhanden |
| herzen-0/1 | Kontextzeile: ab 200 Kommentaren, Stand 30. Okt. 2026 | 04-kommentare.js:175–176 → facts.herzen.values.min_comments | 37 Kanäle ab 200 Kommentaren, davon alle 15 Anwesenden (Abfrage 3) | OK, aber ohne n und ohne Hinweis, dass die Creator-Antworten im Nenner stehen |

Aussagen: „fast jeden zweiten“ folgt richtig aus 49,4 % (Code: Abstand zu 1/2 unter 0,25, Wert unter 0,498). Die Logik „Sieger unter den Anwesenden“ stimmt mit den Daten: Flotomation ist auch szenenweit vorn. Nur ist der Abstand zu Platz 2 und 3 kleiner als ein Prozentpunkt und hängt an der Wahl des Nenners.

#### antworten – „Smartzeug antwortet öfter, als kommentiert wird“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| antworten | Smartzeug 141 | 04-kommentare.js:213–237 → facts.antworten.rows.replies_per_100 (141,15) | 9.748 / 6.906 × 100 = 141,2 (29-antworten.sql, Abfrage 1) | OK als Rechnung |
| antworten | smarterkram 107, Alex Kly 107, simon42 93, Flotomation 92, smart home & more 91, Richard Polzer 81, T-Flow 76, Tristan 76, Jan Pörtner 66, haus:automation 64, SmartHome yourself 52, verdrahtet 31, smartrev 27, Spiel und Zeug 8,5 | facts.antworten.rows, F.rate | 107,3 / 106,7 / 92,9 / 92,3 / 90,8 / 80,9 / 76,1 / 75,9 / 66,0 / 63,8 / 52,5 / 30,6 / 26,7 / 8,5 | OK |
| antworten | Referenzlinie 100 „eine Antwort je Kommentar“ | 04-kommentare.js:233 (Konstante 100) | – | OK (Schwelle, keine Datenzahl) |
| antworten | 3 von 15 hier | 04-kommentare.js:223–227, aus den Schaltern | 3 von 15 (Smartzeug, smarterkram, Alex Kly; Abfrage 2) | OK |
| antworten | in der ganzen Szene 8 von 37 Kanälen | facts.antworten.values.channels_over_100 (8), facts.antworten.n (37) | 8 von 37 | OK |
| antworten | Schlagzeile „antwortet öfter, als kommentiert wird“, Karte „mehr Antworten als Kommentare“ | 04-kommentare.js:216, 228 | Gegen alle Kommentare anderer (oberste Ebene plus Antworten anderer) schreibt Smartzeug 9.748 Antworten auf 11.119 Kommentare, also 88 je 100. Kein einziger Kanal antwortet öfter, als andere kommentieren (Abfrage 3). | FALSCH als Satz. Stimmt nur gegen Kommentare der obersten Ebene, wie es die Kontextzeile sagt. |
| antworten | Kontextzeile: je 100 Kommentare der obersten Ebene, ab 200 Kommentaren, Stand 30. Okt. 2026 | 04-kommentare.js:219–221 | 200, 37 Kanäle | OK |

#### emoji – „Wer erkennt sein Emoji?“ / „Bei simon42 schlägt 💙 den Daumen“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| emoji-0, emoji-1 | 45 Zähler, z. B. simon42 💙 11.500, 👋 8.300, 👍 6.800; Spiel und Zeug 😂 11.100, 😅 3.700, 👍 3.300; Smartzeug 🙂 5.800, 👍 2.900, 😅 949; haus:automation 👍 1.400, 😉 1.000, 😂 541 … Richard Polzer 👍 4, 😊 3, 👍🏻 2 | 04-kommentare.js:279–309 → facts.emoji.rows (count), F.short | dieselben Rohwerte (11.544, 8.334, 6.847, 11.134, 3.716, 3.342, 5.841, 2.909, 949, 1.364, 1.045, 541 …; 30-emoji.sql, Abfrage 1) | OK, Rundung nach NAKO richtig, Reihenfolge der Kacheln nach dem ersten Zähler stimmt |
| emoji-1 | Schlagzeile „Bei simon42 schlägt 💙 den Daumen“ | 04-kommentare.js:252–268 → facts.emoji.values.most_common_top_emoji (👍) | 👍 ist das häufigste erste Emoji (16 Kanäle), bei simon42 steht 💙 vorn (11.544 vor 👍 6.847) | OK. Dass 💙 und 👋 aus simons eigenen Antworten stammen (30.524 Creator-Antworten), ist eine Vermutung, die die offenen Daten nicht trennen können (DEAD_ENDS J); „sein Emoji“ trägt beide Lesarten. |
| emoji-0/1 | Kontextzeile „bei 8 von 15 hier steht 👍 vorn“ | 04-kommentare.js:310–314, aus den Schaltern | 8 von 15 (Abfrage 2). Mit zusammengefassten Hauttönen 9 von 15 (Jan Pörtner: 😊 186 gegen 👍 182 plus 👍🏻 usw.), in der Szene 21 statt 16 von 39 (Abfrage 5) | UNKLAR: die Methode trennt Hauttöne, die Folie sagt das nicht. Jan Pörtners Platz 1 ist ein Fast-Gleichstand (186 zu 182). |
| emoji-0/1 | Stand 30. Okt. 2026, „Antworten der Creator mitgezählt“ | stand(ctx) | – | OK |

Weitere Gleichstände an der Spitze (nicht auf der Folie, aber bei anderen Anwesenden sichtbar): Smart Dome 💙 29 = 💬 29, SmartHomeFox 😂 390 zu 😊 386.

#### besuch – keine Bildschirmaufnahme (übersprungen)

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| besuch | Schlagzeile „N von euch waren schon bei allen hier“, Balken je Anwesendem, Karte „Stille Verehrung a : b“ | 04-kommentare.js:328–403 → facts.besuch.matrix (fehlt), facts.besuch.pending = "prod" → scripts/prod_sql/besuch.sql, scripts/sql/besuch.prod.sql | nicht nachrechenbar: braucht die private Kommentartabelle, die im offenen Snapshot fehlt | UNKLAR. Die Folie überspringt sich, solange `pending` gesetzt ist (Zeile 368–371). Legt jemand `data/csv-…/prod/besuch.csv` ab und baut neu, erscheint sie mit Zahlen, die diese Prüfung nicht gesehen hat. Die Prod-SQL filtert auf die 39 sichtbaren Kanäle und gibt nur Paare von Kanal-Accounts aus, keine Privatpersonen. |

#### top-kommentar – keine Bildschirmaufnahme (übersprungen)

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| top-kommentar | „Der meistgelikte Kommentar der Szene hat N Likes“, zwei Zitate mit Likes, Kanal, Videotitel | 04-kommentare.js:406–454 → facts.top-kommentar.rows (fehlt), pending = "prod" → scripts/prod_sql/top_kommentar.sql | nicht nachrechenbar (private Kommentartabelle) | UNKLAR. Gleiche Lage wie `besuch`. Dazu: die Prod-SQL liefert bis 400 Zeichen Text, die Folie zeigt bis acht Zeilen; das ist kein „kurzes Zitat“ mehr (PROMPT §2.5). `by_creator` wird geholt, aber nicht ausgewertet. Text und Videotitel können Namen von Privatpersonen (@-Erwähnungen) oder einen versteckten Kanal enthalten; geprüft hat das niemand. |

### 04 Rhythmus (Folien 31 bis 37, `05-rhythmus.js`)

Alle Zahlen dieses Kapitels kommen aus deck-data.json, keine ist im Folien-Code getippt. Die Zeitzone stimmt überall: Die Pipeline setzt `SET TimeZone='UTC'` und rechnet mit `timezone('Europe/Berlin', t::TIMESTAMPTZ)`, Sommer- und Winterzeit eingeschlossen (Stichprobe: 25.10.2025, 07:00:27 UTC → 09:00:27 Uhr). Kein versteckter Kanal kommt vor, auch nicht in Summen. Aufrufe, Abos, Poll-Tiers, LLM-Daten und Kommentare spielen in diesem Kapitel keine Rolle; der Bruch am 24.08.2026 betrifft keine Folie. Die Wochentags-Rangwerte nach Aufrufen (`uhrzeit.weekday_score`, ein Dead End des Audits) stehen nur in deck-data.json und werden auf keiner Folie gezeigt.

#### kapitel-rhythmus – „04 Rhythmus“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kapitel-rhythmus | 13.896 Videos | 05-rhythmus.js:85 → facts.was.values.videos → scripts/sql/was.sql | 13.896 (`31-kapitel-rhythmus.sql`) | OK |
| kapitel-rhythmus | „jedes mit Zeitstempel auf die Sekunde“ | Text | alle 13.896 haben published_at mit Sekunden, keins steht auf 00:00:00; 5,6 % enden auf Sekunde 0 (geplante Uploads), kein Jahr mit auffällig vielen | OK |

#### sonntag – „Sonntag ist Smart-Home-Tag: 3,5× so viele lange Videos wie am Montag“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| sonntag | 3,5× | 05-rhythmus.js:114 → series So/Mo = 2.244 / 642 → scripts/sql/sonntag.sql | 3,4953 (`32-sonntag.sql`) | OK |
| sonntag | Balken So 2.244, Mo 642 (die übrigen ohne Beschriftung: Di 929, Mi 1.712, Do 1.173, Fr 1.667, Sa 1.292) | 05-rhythmus.js:148 → facts.sonntag.series[].videos | identisch | OK |
| sonntag | Achse 0 / 1.000 / 2.000 / 3.000, Einheit „Lange Videos“, „Wochentag“ | charts.js histogram | – | OK |
| sonntag | Jan Pörtner 92 %, Sonntag · 76 lange Videos | 05-rhythmus.js:132 → facts.sonntag.rows[].top_share, videos | 0,9211, 76 | OK |
| sonntag | smart home & more 78 %, Freitag · 55 | dto. | 0,7818, 55 | OK |
| sonntag | Alex Kly 69 %, Freitag · 59 | dto. | 0,6949, 59 | OK |
| sonntag | Spiel und Zeug 68 %, Samstag · 138 | dto. | 0,6812, 138 | OK |
| sonntag | „seit 2025“ im Kartentitel | 05-rhythmus.js:130, per Regex aus facts.sonntag.method („seit 01.01.2025“) | – | OK, aber zerbrechlich: hängt am Wortlaut des Methodensatzes |
| sonntag | Kontext: 39 Kanäle, n = 9.659, Feb. 2008 bis Okt. 2026 | 05-rhythmus.js:123 → facts.sonntag.n, window, meta.channels_visible | 9.659 lange Videos, 21.02.2008 bis 29.10.2026 | OK |

Aussagen: „Sonntag ist Smart-Home-Tag“ hält nach Anzahl klar (So 2.244 vor Mi 1.712). Je Kanal gewichtet ist es knapp: So 22,3 %, Fr 21,2 %, Mo 7,0 %; als häufigster Tag eines Kanals liegt Freitag (12 Kanäle) vor Sonntag (11). 45 % der Sonntagsvideos stammen von vier Kanälen (SmarthomeAssistent, smartrev, Steuer dein Leben, Techpool). Der Faktor zu Montag hält in beiden Sichten (3,5× nach Anzahl, 3,2× je Kanal) und vor wie nach 2025 (3,3× / 3,9×). Gezählt sind auch 1.465 Streams und Premieren (was_livestream), das ändert den Wochentag nicht. Das Audit-Null „kein Wochenrhythmus“ betrifft Aufrufe, nicht die Upload-Menge; kein Konflikt.

#### uhrzeit – „smarterkram ist vor dem ersten Kaffee online“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| uhrzeit | smarterkram 08:00 | 05-rhythmus.js:228 → facts.uhrzeit.rows[].mean_hour (8,0062) → scripts/sql/uhrzeit.sql | 8,0062 = 08:00 (`33-uhrzeit.sql`) | OK |
| uhrzeit | Spiel und Zeug 09:51, smartrev 13:11, Alex Kly 14:17, haus:automation 14:25, verdrahtet 14:34, SmartHome yourself 15:14, Flotomation 15:19, Smartzeug 15:49, Tristans Smartes Heim 16:16, simon42 16:34, Jan Pörtner 17:30, T-Flow 20:40, Richard Polzer 21:26 | dto. | alle 13 identisch | OK |
| uhrzeit | Achse 00 bis 24, alle 3 Std., „Mittlere Upload-Uhrzeit 2026“ | charts.js clock | – | OK (Uhrzeiten im Diagramm ohne „Uhr“, Einheit steht im Achsentitel) |
| uhrzeit | simon42 69 %, 114 Uploads 2026 | 05-rhythmus.js:210 → rows[].on_hour_share, uploads | 0,693, 114 | Zahl OK, Kartentitel ungenau (s. u.) |
| uhrzeit | Tristans Smartes Heim 66 %, 41 Uploads | dto. | 0,6585, 41 | OK |
| uhrzeit | Spiel und Zeug 63 %, 70 Uploads | dto. | 0,6286, 70 | OK |
| uhrzeit | haus:automation 2,7 %, 73 Uploads | dto. (niedrigster Wert im Raum) | 0,0274, 73 | OK |
| uhrzeit | Kontext: n = 1.080 Uploads, Kanäle im Raum, 2026 samt Shorts | 05-rhythmus.js:202 → Summe rows[].uploads der Anwesenden | 1.080 = 14 Kanäle ab 10 Uploads; mit smart home & more (9 Uploads) wären es 1.089 | UNKLAR: Schwelle „ab 10 Uploads“ fehlt, smart home & more fehlt still |

Kartentitel „Exakt zur vollen Stunde“: gezählt wird Minute :00 mit beliebiger Sekunde. Auf :00:00 genau liegen simon42 36 % (statt 69 %), Tristans Smartes Heim 32 % (statt 66 %), Spiel und Zeug 2,9 % (statt 63 %). Befund UNKLAR, das „Exakt“ stimmt nicht.

Aussagen: „vor dem ersten Kaffee“ hält: 44 von 65 Uploads 2026 vor 9 Uhr, 39 davon zwischen 7 und 8 Uhr, Median 7:30. Der Kreismittelwert 08:00 liegt zwischen diesem Morgen-Slot und einigen Uploads am Nachmittag und Abend (Konzentration 0,51). smarterkram ist auch in der ganzen Szene der früheste Kanal (vor smattex mit 09:03).

#### rennen – „Wer ist beim monatlichen Home-Assistant-Update als Erster online?“ / Reveal „Kommt ein Home-Assistant-Update, ist Smartzeug in 36 von 50 Monaten zuerst online“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| rennen-0, -1 | 50 Releases, 2022.9 bis 2026.11 | 05-rhythmus.js:238 raceData() aus facts.rennen.rows (im Browser je Anwesenheit) → scripts/sql/rennen.sql | 50 Rennen, 2022.9 bis 2026.11 (`34-rennen.sql`) | Zahl OK; 2026.11 war am Snapshot noch nicht erschienen (Release 04.11.2026), nur die Beta |
| rennen-0, -1 | Zeitachse 2023 bis 2026, „Release-Monat“ | 05-rhythmus.js:356 | – | OK |
| rennen-1 | Smartzeug 36 von 50 | 05-rhythmus.js:386 | 36 Siege bei 49 Teilnahmen | Zahl OK, Aussage irreführend (s. u.) |
| rennen-1 | Mal zuerst: simon42 1, smart home & more 0, smartrev 13, Smartzeug 36, T-Flow 0 | 05-rhythmus.js:327 | 1 / 0 / 13 / 36 / 0 | OK |
| rennen-1 | smartrev vor Smartzeug, 7:31 Min., Release 2026.10 | 05-rhythmus.js:276, 305 | 451 s = 7:31 | Zahl OK; beide Videos am 01.10.2026, also in der Beta-Woche (Release war am 07.10.) |
| rennen-1 | Smartzeug vor smartrev, 31:16 Min., Release 2026.11 | dto. | 1.876 s = 31:16 | Zahl OK; beide Videos am 29.10.2026, smartrevs Titel sagt „2026.11 Beta“ |

Aussagen: Smartzeugs Vorsprung kommt aus der Beta-Woche. Von den 36 Siegen kamen 30 vor dem Release-Tag (erster Mittwoch des Monats, die Beta startet eine Woche vorher), 27 sogar vor dem Monatsersten; keiner der Smartzeug-Titel enthält „Beta“. Zählt man nur Videos ab dem Release-Tag, liegt smartrev vorn: 13 Siege, Smartzeug 10, T-Flow 8, simon42 3, smart home & more 1 (35 Rennen). Der Satz „Kommt ein Home-Assistant-Update, ist Smartzeug … zuerst online“ beschreibt also meist ein Video, das vor dem Update online war. Befund: Zahl OK, Aussage UNKLAR bis irreführend. Unter allen 39 Kanälen stimmt die Rangfolge ebenfalls (winners_all: Smartzeug 31, smartrev 13), dort gilt derselbe Einwand. Die Zeitpunkte sind published_at in UTC; bei Premieren ist das der geplante Start, der hier keinen Sieg entscheidet (keins der 50 Siegervideos ist Stream oder Premiere, 2 sind Shorts von Smartzeug).

#### serie – „simon42 lädt seit 158 Wochen jede Woche hoch, den Rekord im Raum hält Spiel und Zeug mit 164“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| serie | simon42 158 · läuft | 05-rhythmus.js:432, 462 → facts.serie.rows[].running_weeks → scripts/sql/serie.sql | 158 (23.10.2023 bis Woche 26.10.2026) (`35-serie.sql`) | OK |
| serie | Spiel und Zeug 164 · 2019 bis 2022 | dto. longest_weeks, longest_from/to | 164 (04.11.2019 bis 19.12.2022) | OK |
| serie | T-Flow 89 · läuft, Smartzeug 80, smarterkram 60, Alex Kly 50, Jan Pörtner 49, smartrev 48 | dto. | identisch | OK |
| serie | Achse 0 bis 200, „Wochen am Stück mit Upload“ | charts.js bars | – | OK |
| serie | Kontext: die 8 längsten Serien im Raum, Stand 30. Okt. 2026 | 05-rhythmus.js:444 → rows.length, meta.snapshot_label | Platz 9 im Raum wäre Tristans Smartes Heim mit 34 | OK |
| serie | 92 von 95 Samstagen | 05-rhythmus.js:452 → values.spiel_und_zeug_saturdays.with_longform / saturdays | 92 von 95 (04.01.2025 bis 24.10.2026; verpasst 03.05.2025, 13.09.2025, 05.09.2026) | OK |
| serie | seit 4. Jan. 2025 | dto. first_sat | 2025-01-04 | OK |
| serie | 09:00:27 Uhr am Tag des ersten Gastspiels | dto. gastspiel_2025_upload_time; Datum 25.10.2025 steht fest in serie.sql | 09:00:27 Berliner Zeit (07:00:27 UTC) | OK; das Gastspiel-Datum ist von Hand in der SQL gesetzt (Quelle: kandidaten/szene/dead_ends.md), als externes Datum vertretbar |

Aussagen: Die Überschrift nennt den Rekord als Rekord, keine Prognose. „Im Raum“ ist nötig und steht da: In der Szene haben Steuer dein Leben (215) und SmarthomeAssistent (198, läuft noch) längere Serien. simon42 ohne Shorts: 157 Wochen. Die Pipeline zählt eine Serie, die in der Vorwoche noch lief, als laufend (die Snapshot-Woche ist erst am Donnerstag); das betrifft nur Spiel und Zeug (95), das nicht in der Überschrift steht. „Samstage mit neuem Video“ zählt nur lange Videos, also eher zu streng.

#### gleichzeitig – „Am 9. September 2024 gingen 10 Kanäle in 44 Sekunden online, 8 davon sind heute hier“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| gleichzeitig | 9. September 2024 | 05-rhythmus.js:491 → facts.gleichzeitig.window | 09.09.2024 (`36-gleichzeitig.sql`) | OK |
| gleichzeitig | 10 Kanäle | values.channels | 10 zwischen 17:00:05 und 17:00:49 | OK |
| gleichzeitig | 44 Sekunden | values.span_seconds | 44 | OK |
| gleichzeitig | 8 davon sind heute hier | 05-rhythmus.js:490, aus Anwesenheit | 8 (Flotomation, smart home & more, simon42, Alex Kly, smartrev, verdrahtet, SmartHome yourself, Tristans Smartes Heim) | OK |
| gleichzeitig | 11 Uhrzeiten 17:00:05 bis 17:01:02 | rows[].time_local | identisch, alle UTC+2 korrekt umgerechnet | OK |
| gleichzeitig | Achse 17:00:00 bis 17:01:15, Band „44 Sekunden“ | 05-rhythmus.js:516, 534 | – | OK |
| gleichzeitig | Kontext: 39 Kanäle, ab 17:00:00 Uhr, n = 11 Videos | 05-rhythmus.js:500 | 11 lange Videos 17:00:00 bis 17:01:59 | OK |

Aussagen: Das ist der dichteste Moment im ganzen Korpus (11 Kanäle in 57 Sekunden, kein anderes Fenster kommt nahe). Datum und Minute sind in der SQL fest gewählt (17:00:00 bis 17:00:59 für die Werte, bis 17:01:59 für die Punkte); „11 Kanäle in 57 Sekunden“ wäre ebenso richtig. Flotomations Video ist eine Premiere (published_at = geplanter Start, also der Moment, in dem es online ging). Smartzeug lud dasselbe Showcase-Video erst um 18:49 Uhr hoch, deshalb fehlt es; das ist kein Fehler.

#### saison – „Das typische Weihnachtsvideo der Szene kommt um den 8. Dezember“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| saison | 8. Dezember (Überschrift) | 05-rhythmus.js:566 → mittlerer Wert der Saison-Mediane 2019/20 bis 2025/26 aus facts.saison.series[].median_day → scripts/sql/saison.sql | Median der 7 Saison-Mediane = 8. Dez. (Pipeline-Art); mit echten Saison-Medianen 10. Dez.; Median aller 140 Titel = 11. Dez. (`37-saison.sql`) | UNKLAR: hängt an der Methode, das „typische Video“ liegt am 11. Dez. |
| saison | Mediane 8. / 5. / 8. / 10. / 8. / 10. / 12. Dez. | 05-rhythmus.js:592 → series[].median_day | identisch, wenn nur Titel ab August und der untere Median zählen | Zahlen OK; 2020/21 hat 2 Titel (5. und 27. Dez.), „Median 5. Dez.“ ist der untere Wert, der echte Median wäre der 16. Dez. |
| saison | 2026/27 „noch keiner“ | values.this_season_so_far | 0 | OK |
| saison | T-Flow Smart Home, 18. Sept. | values.earliest | 18.09.2025, ein Short („Aqara Gewinnspiel! Weihnachten steht vor der Tür!“) | OK |
| saison | Flotomation, 19. Jan. | values.latest_greeting | 19.01.2026, Short „Frohe Weihnachten mit Twinky #werbung“ | OK |
| saison | Achse Sept. bis März, „Tag der Veröffentlichung“ | 05-rhythmus.js:617 | – | OK |
| saison | Kontext: 39 Kanäle, n = 140 Videos | rows.length | 140 (Saisons ab 2019/20; 9 ältere Titel 2015 bis 2018 nicht gezeigt) | OK; Zeitraum und „samt Shorts“ stehen nicht dabei |

Aussagen: Der Saison-Median der Pipeline nimmt nur Titel ab August (Januar und Februar fallen weg) und bei gerader Anzahl den unteren Wert. Die Überschrift nimmt dann den mittleren dieser sieben Werte. Saisons mit 2, 5, 8 und 9 Titeln zählen damit so viel wie die mit 28, 46 und 42; die kleinen liegen um den 8., die großen um den 10. bis 12. Dezember. Ein Falschtreffer ist dabei: „Zeitschaltuhr einstellen … "Weihnachten"“ (Aber Einfach, 22.02.2025) ist kein Weihnachtsvideo; er ändert keinen Median.

### 05 Thumbnails & Titel (Folien 38 bis 43, `06-thumbnails.js`)

Eigene Abfragen: `review/sql/39-farbe.sql`, `40-gesichter.sql`, `41-elf-titel.sql` (auch für die Kapitelfolie), `42-kein-rezept.sql`, `43-sowie.sql`. Alle mit `review/sql/run.py` auf dem Snapshot vom 30.10.2026, nur die 39 sichtbaren Kanäle.

#### kapitel-thumbnails – „05 Thumbnails & Titel“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kapitel-thumbnails | 14.980 Titel | 06-thumbnails.js:71 → facts.elf-titel.values.titles_total → scripts/sql/elf-titel.sql | 14.980 Zeilen in video_titles (41-elf-titel.sql, Abfrage 1). Davon 103 Unicode-Doppel (NFC/NFD, Abfrage 8) und 211 englische Übersetzungen aus der allerersten Abfrage, je 1× gesehen (Abfrage 7). Bereinigt höchstens 14.666 (Abfrage 10) | UNKLAR: zählt Zeilen, nicht Titel. DEAD_ENDS B sagt, NFC-Zwillinge und Übersetzungen sind keine eigenen Titel |
| kapitel-thumbnails | 16.335 Thumbnails | :71 → values.thumbnails_total | 16.335, alle mit eigenem Hash (Abfrage 1) | OK |
| kapitel-thumbnails | 13.896 Videos | :72 → values.videos_with_titles | 13.896 Videos mit Titel. Thumbnails gibt es aber nur für 12.582 davon | UNKLAR: „für 13.896 Videos“ stimmt nur für die Titel |
| kapitel-thumbnails | 25. Mai 2026 | :69 → facts.elf-titel.window (Anfang) | erste Sichtung 25.05.2026, 22:09 Uhr Berlin | OK |
| kapitel-thumbnails | Zahlenformat | F.num | – | FORMAT: Fließtext, nach NAKO 2.1 gerundet (15.000, 16.300, 13.900). Leichter Punkt, exakt ginge als Stichprobe durch |

Aussagen: „Das Schaufenster jedes Videos“ ist Bild, keine Zahl. OK.

#### farbe – „Welche Farbe hat die Szene?“ / „Bei 20 von 34 Kanälen ist Rot die häufigste Thumbnail-Farbe“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| farbe-0/1/2 | n = 12.582 (Punkte) | 06-thumbnails.js:155 → facts.farbe.n → scripts/sql/farbe.sql | 12.582 Knoten der 39 Kanäle in analysis_network (Scope thumbnails), von 20.487 insgesamt (39-farbe.sql, Abfrage 1) | OK |
| farbe-0/1/2 | „helle rechts“ | Text in :156 | Korrelation x zu Helligkeit 0,96 (Abfrage 8) | OK |
| farbe-0/1/2 | Stand 30. Okt. 2026 | :44 → meta.snapshot_label | Karte erzeugt 30.10.2026, 00:46 UTC, vor dem Snapshot | OK |
| farbe-2 | 20 (Kanäle mit Rot vorn) | :148 → values.channels_red_top | 19 bei mir (Abfrage 3). Zwei Kanäle sind exakt gleichauf: simon42 Rot 94 : Blau 94, Aber Einfach Rot 40 : Violett 40 (Abfrage 3a). arg_max löst Gleichstand zufällig auf. Stabil: 18 klar, 2 gleichauf | FALSCH: Zahl hängt am Zufall, 18 bis 20 möglich |
| farbe-2 | 34 (Kanäle) | :148 → values.channels_min30 | 34 Kanäle ab 30 Thumbnails | OK, aber Schwelle steht nirgends auf der Folie |
| farbe-2 | „Rot“ | Farbbereich 330° bis 30° in farbe.sql | Im Bereich „rot“ liegen zu 55 % Farbtöne 15° bis 30° (Orange, Haut, Braun), 41 % echtes Rot, 3 % Pink; 45 % sind dunkel (Hellwert unter 0,35: Braun, Weinrot, fast Schwarz) (Abfragen 5 und 10). Mit zwölf 30°-Farbnamen ist Orange bei 20 von 34 Kanälen vorn, Rot bei 1; echtes Rot macht 11 % aller Thumbnails aus (Abfrage 9) | FALSCH: Die Szene ist eher orange-braun als rot. Gesichter erklären es nicht (Rotanteil mit Gesicht 28 %, ohne 26 %, Abfrage 7) |
| farbe-2 | 27 % „Rote Thumbnails, aller Thumbnails“ | :167 → values.red_share | 27,07 % (3.406 von 12.582) | Zahl OK, Etikett „Rot“ wie oben irreführend. Grau ist mit 28 % noch häufiger, das behauptet die Folie aber nicht |
| farbe-2 | Im Raum 7 von 14 | :163–173, aus facts.farbe.rows und anwesend.json | 7 von 14 (Abfrage 4). 14 statt 15, weil Richard Polzer nur 27 Thumbnails hat. simon42 ist einer der zwei Gleichstände | OK nach Pipeline-Regel, gleiche Einschränkungen wie „20“ |

Kontextzeile: „Ein Punkt je Thumbnail, n = 12.582 …“ stimmt. Es fehlt „Kanäle ab 30 Thumbnails“; ohne das sind 34 und 14 nicht nachvollziehbar.
Aussagen: Nur die 39 Kanäle auf der Karte (geprüft). Kein versteckter Kanal sichtbar.

#### gesichter – „Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Jan Pörtner auf 13 %“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| gesichter | 98 % T-Flow Smart Home | 06-thumbnails.js:260 → facts.gesichter.rows[t_flow].face_share → scripts/sql/gesichter.sql | 0,9792 bei 192 Thumbnails (40-gesichter.sql, Abfrage 3) | OK, auch Spitze der ganzen Szene |
| gesichter | 13 % Jan Pörtner | :261 → rows[jan_poertner] | 0,1316 bei 190 | OK, niedrigster Wert im Raum. Szene gesamt: Aber Einfach 4,9 % |
| gesichter | Balken 96, 96, 93, 86, 83, 79, 75, 72, 69, 63, 41, 19, 13 % | :272–281 → rows | alle 14 Werte gleich (Abfrage 5) | OK |
| gesichter | alle langen Videos 63 % | :271 → values.face_share_long | 0,6314 (Abfrage 4) | OK |
| gesichter | n = 8.375 | :264, Summe über alle rows | 8.375 (33 Kanäle ab 30 Thumbnails) | OK, aber das Diagramm zeigt nur 14 dieser 33 Kanäle |
| gesichter | Stand 30. Okt. 2026 | meta.snapshot_label | – | OK |

Kontextzeile: n stimmt. Es fehlt „Kanäle ab 30 Thumbnails“ und dass nur die Kanäle im Raum gezeigt werden. Richard Polzer ist im Raum, fehlt aber still (24 Thumbnails, 83 %). Der Schalter „Ausschnitt der Rangliste“ greift nicht, weil er nur gegen die Anwesenden prüft.
Abdeckung: 8.460 von 9.659 langen Videos haben Bildmerkmale (88 %); bei 598 davon gehören sie zu einem älteren Thumbnail, nicht zum heutigen (Abfrage 2). 876 der 5.342 „Gesichter“ bedecken unter 2 % des Bilds (Abfrage 6). Für die Folie kein Fehler, aber als [Methode] erwähnenswert.
Aussagen: Kein Bezug zu Aufrufen, also kein Widerspruch zum Null-Ergebnis „Gesicht vs. Aufrufe“ (DEAD_ENDS C, O).

#### elf-titel – „Wie viele Titel hatte dieses Video?“ / „simon42 hat für dieses Video 11 Titel ausprobiert“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| elf-titel-0/1 | Video vom 24. Mai 2026 | 06-thumbnails.js:317 → facts.elf-titel.values.video.published | 24.05.2026, 17:30 Uhr Berlin (41-elf-titel.sql, Abfrage 2) | OK |
| elf-titel-1 | 11 Titel | :304/307 → values.video.titles → scripts/sql/elf-titel.sql (count(*) in video_titles) | 11 Zeilen, aber nur 9 verschiedene Titel (Abfrage 3 und 4): „Was kann man als Smart-Home-Daddy für sein Baby machen“ steht zweimal, einmal mit zerlegtem „ü“ (NFD); „Our nursery might be too smart“ ist die englische Fassung von „Unser Kinderzimmer ist vielleicht zu smart“ und kam nur in der allerersten Abfrage vor, wie 211 andere englische Titel (Abfrage 7) | FALSCH: 9 Titel. DEAD_ENDS B: NFC-Zwillinge und Übersetzungen sind keine Titel und keine Tests |
| elf-titel-1 | (Auswahl des Videos) | elf-titel.sql nimmt das Video mit den meisten Zeilen | Bereinigt hat simon42s Video DC5MAw6Ny0M („Der Heizungsfehler, den FAST jeder Smart-Home-Nutzer macht“, 18.10.2026) mit 10 Titeln die meisten (Abfrage 9) | UNKLAR: Die Folie sagt nicht „Rekord“, die Auswahl stimmt aber nicht mehr, falls Notizen oder Moderation das sagen |
| elf-titel-1 | seit 27.05. | :313 → rows[is_current].first_seen | 27.05.2026, 12:37 Uhr Berlin | OK. FORMAT: in der Kachel nach NAKO „seit 27. Mai“ |
| elf-titel-1 | 25.920-mal gesehen | :314 → rows[is_current].observation_n | 25.920 Abfragen mit diesem Titel. Das Video hatte beim letzten Abruf 14.477 Aufrufe (24.07.2026, cool-Tier, Abfrage 11) | UNKLAR: „gesehen“ liest sich wie Aufrufe und ist fast doppelt so hoch wie die echten Aufrufe |
| elf-titel-1 | Liste: 1×, 3×, 1.239×, 87×, 86×, 318×, 742×, 734×, 500×, 508× | :327–332 → rows[].observation_n | alle gleich (Abfrage 3) | Zahlen OK; die Zeilen „Our nursery …“ (1×) und das zweite „Was kann man …“ (3× + 86×) sind keine eigenen Titel |
| elf-titel-1 | Datumsspannen 25.05. bis 29.06. | :328 → rows[].first_seen/last_seen | Berliner Daten stimmen (Abfrage 3) | OK |
| elf-titel-1 | seit 25. Mai 2026 (Kontext) | :336 → facts.elf-titel.window | erste Sichtung 25.05.2026 | OK |
| elf-titel-1 | „Vom Publikum gewählt, über Klicks und Wiedergabezeit“ | :345 | Der heutige Titel lief ab 27.05. gleichzeitig mit den anderen (video_variants, Abfrage 5) | OK, Regel „Publikum entscheidet“ eingehalten |

Kontextzeile: stimmt (Zeitraum, Stand). Sie erklärt die Zahlen rechts, aber nicht die „25.920-mal gesehen“ in der Kachel.

#### kein-rezept – „Frage oder keine Frage? Das Publikum wählt 61 zu 64“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| kein-rezept | 61 (mit Fragezeichen gewählt) | 06-thumbnails.js:371 → facts.kein-rezept.values.question_won → scripts/sql/kein-rezept.sql | 62 (42-kein-rezept.sql, Abfrage 2) | OK, Unterschied 1 kommt von der strengeren Zusammenführung von Schreibvarianten in der Pipeline |
| kein-rezept | 64 (ohne gewählt) | :371 → values.no_question_won | 64 | OK |
| kein-rezept | 125 Duelle | :370/376 → values.question_duels | 126 | OK |
| kein-rezept | 248 Titel-Tests | :376 → values.tests | 251 | OK, gleiche Ursache |
| kein-rezept | 27 Kanäle | :376 → values.channels | 27 | OK |
| kein-rezept | Jan. bis Okt. 2026 | :377 → facts.kein-rezept.window | Veröffentlichung 15.01. bis 13.10.2026. Beobachtet wird erst seit 25.05.; nur 3 Tests (alle Smartzeug) gehören zu Videos aus Jan./Feb. (Abfrage 7) | UNKLAR: liest sich wie Testzeitraum |
| kein-rezept | Achse 0–125, Münzwurf bei 62,5 | :381–390 | – | OK, Achse beginnt bei 0 |
| kein-rezept | „Das Publikum wählt“ | Überschrift und Achse | 14 der 126 Paare liefen nie gleichzeitig (Titel später geändert, also Entscheidung des Kanals). Nur gleichzeitige Paare: 56 zu 56; je Video 44 zu 47 (Abfragen 3 und 4) | UNKLAR: Aussage „Münzwurf“ hält in jeder Variante |

Kontextzeile: n, Tests und Kanäle stimmen. Zeitraum siehe oben.
Aussagen: „Kein Rezept“ entspricht dem Null-Ergebnis in DEAD_ENDS B („within noise of 50:50, reported as one candidate“). Nicht als Befund in die Gegenrichtung verkauft. OK.

#### sowie – „Von 88 Titeln mit „sowie“ sind 83 von smartrev“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| sowie | „sowie“ 83 von 88 (smartrev) | 06-thumbnails.js:430/438 → facts.sowie.rows → scripts/sql/sowie.sql | 83 von 88, ganze Wörter, heutige Titel, 39 Kanäle (43-sowie.sql, Abfrage 1). Die anderen 5: Smart-Live | OK |
| sowie | „FHEM-Tutorial“ 76 von 76 | rows | 76 / 76 | OK |
| sowie | #holidayswithyoutube 31 von 31 | rows | 31 / 31 | OK |
| sowie | „HmIP“ 26 von 26 | rows | 26 / 26 | OK |
| sowie | „Griechenland“ 13 von 13 | rows | 13 / 13 | OK |
| sowie | „Eigenheim“ 9 von 9 | rows | 9 / 9 | OK |
| sowie | „Ladestopps“ 7 von 7 | rows | 7 / 7 | OK |
| sowie | „Eure übertriebenen Smarthomes“ 5 von 5 | rows | 5 / 5 | OK (Wortgruppe, kein Wort) |
| sowie | „KiCad“ 22 von 23 | rows | 22 / 23; mit den versteckten Kanälen wären es 31, die Pipeline zählt richtig nur die 39 | OK |
| sowie | „Node-RED“ 89 von 123 | rows | Wörtlich „Node-RED“: 37 von 61. Jede Schreibweise (auch #nodered, NodeRED): 89 von 125 (Abfrage 2). Pipeline: Muster node-?red | OK, Schreibweisen zusammengefasst; die Folie zeigt nur eine davon |
| sowie | 39 Kanäle, Stand 30. Okt. 2026 | :446 → meta.channels_visible, snapshot_label | – | OK |

Kontextzeile: stimmt. Gezeigt werden 10 der 15 Anwesenden (Regel bei mehr als 10 Zeilen); fehlen simon42, smart home & more, smarterkram, Richard Polzer, T-Flow. Nicht falsch.
Aussagen: Kein versteckter Kanal, keine Kommentatoren.

### Experiment und Ende (Folien 44 bis 48, `07-ende.js`)

Alle fünf Folien nachgerechnet. Die Zahlen auf den Screenshots stimmen mit dem Snapshot überein; keine Abweichung im Wert. Die Befunde betreffen veraltete Messungen, irreführende Bezugsgrößen, eine Formulierung, Druckmodus-Werte und Format. Kein versteckter Kanal, kein Kommentatorname auf diesen Folien.

#### fernbedient – „Unser Selbstexperiment: 2 Videos, 10 Shorts, dann Funkstille“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| fernbedient-0 | Headline „2 Videos, 10 Shorts“ | 07-ende.js:76 → facts.fernbedient.values.videos / .shorts → scripts/sql/fernbedient.sql | 2 lange, 10 Shorts (review/sql/44-fernbedient.sql, Abfrage 2) | UNKLAR: drei Shorts (IG8NO8LOhlA, HGgOYFGq-IY, xkQCo9NMdjQ) sind seit 25.07.2026 nirgends mehr zu sehen: letzter Stats-Abruf, letzter Titel und letztes Thumbnail alle am 25.07. (Abfrage 3, 7). Vermutlich gelöscht oder privat. „10 Shorts hochgeladen“ stimmt, online sind 7. |
| fernbedient-0 | „1 Gerät, 103 Abos“ | 07-ende.js:81 → facts.fernbedient.values.subs → fernbedient.sql (subs_day, letzter Tag) | 103 (Tagesmaximum 30.10., letzter Abruf 30.10. 02:46 UTC; Abfrage 6) | OK. „1 Gerät“ ist das erlaubte Literal. |
| fernbedient-0 | „am 24. Juli und 7. Aug. 2026“ | 07-ende.js:79/84 → facts.fernbedient.upload_days | 24.07.2026 und 07.08.2026, Berliner Zeit (Abfrage 2) | OK |
| fernbedient-0 | „2 Videos + 10 Shorts“ | 07-ende.js:85 → values.videos / .shorts | wie oben | UNKLAR (siehe Headline) |
| fernbedient-0 | Aufrufe „8.892“ | 07-ende.js:87 → values.views (Summe der Höchstwerte je Video) | 8.892 (Abfrage 2) | OK im Wert, aber veraltet: die zwei langen Videos sind im Tier „cool“ und zuletzt am 24.09. (725) und 07.10. (272) abgefragt, die drei verschwundenen Shorts am 25.07. Die Summe ist eine Untergrenze. FORMAT: exakte Zahl in einer Kachel, NAKO §2.1 hieße 8.900 (deckweit entscheiden). |
| fernbedient-0 | „89 % davon über die Shorts“ | 07-ende.js:86 → values.shorts_view_share (0,8879) | 0,8879; ohne die drei verschwundenen Shorts 0,8877 | OK, U+202F vorhanden |
| fernbedient-0 | „A/B-Test des ersten Videos: 4 Titel, 4 Thumbnails“ | 07-ende.js:88–89 → values.first_video_titles / _thumbnails → video_titles, thumbnails | 4 Titel, 4 Thumbnails (Abfrage 4) | OK im Wert. Die Titel kamen in zwei Runden: drei parallel 24.–29.07., der vierte 31.07.–21.08. gegen den Sieger (Abfrage 5). Genauer wäre „A/B-Tests“ (Mehrzahl), so steht es auch im method-Satz. |
| fernbedient-0 | „725 Aufrufe“ | 07-ende.js:88 → values.first_video_views | 725, letzter Abruf 24.09.2026 (Tier cool) | OK im Wert, Stand 24.09. |
| fernbedient-0 | „84 Tage“ seit dem letzten Upload | 07-ende.js:73/105, im Browser aus last_upload und ctx.now() | 84 am 30.10., 99 am 14.11. (Abfrage 6) | OK. Auf der Bühne rechnet die Folie vom echten Datum (99). Im Druckmodus ist „jetzt“ der Snapshot, darum zeigen Screenshot und Backup-PDF 84. |
| fernbedient-0 | „Letzter Upload am 7. Aug. 2026“ | 07-ende.js:106 → values.last_upload | 07.08.2026 | OK |
| fernbedient | Karte „Willkommen in der Szene“ | 07-ende.js:95–121 → facts.fernbedient.willkommen (prod_sql/fernbedient_willkommen.sql, pending) | nicht nachrechenbar, nicht im Open-Data-Schema | Nicht gezeigt, weil pending. Falls die Prod-CSV nachgeliefert wird, zeigt die Karte wörtliche Kommentartexte aus der privaten Kommentartabelle mit Kanalnamen: nicht aggregiert und nicht in den offenen Daten (PROMPT §11). |

Kontextzeile: keine (kein Diagramm). Ein „Stand“ fehlt bei den Aufrufen, obwohl zwei Werte vom 24.09./07.10. sind.
Aussagen: „dann Funkstille“ stimmt, seit 07.08. kein Upload (84 Tage am Snapshot).

#### champion – „Wir sind der Wachstums-Champion der Szene.“ / Schritt 1 „… Relativ.“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| champion-0 | Badge „Wachstum je 30 Tage +135 % · Platz 1 von 39“ | 07-ende.js:146–153 → facts.champion.growth[].pct_per_30d, Rang und Länge → scripts/sql/champion.sql | +135,26 % (3 → 103 Abos in 124 Tagen), Platz 1 von 39; Platz 2 Carsten’s world +33 % (review/sql/45-champion.sql, Abfrage 4) | Wert OK. Die Aussage steht als Sackgasse in analysis/funfacts-2026-10-18/DEAD_ENDS.md („Relative subscriber gain as a headline: FERNBEDIENT (3 → 103) … win on a tiny base“). Trägt nur als Selbstironie mit dem Reveal. Hängt am Startwert 3 (erster Messtag); mit dem zweiten Tag (10) wären es +77 %, immer noch Platz 1. |
| champion-0 | Badge „Uploads pro Woche 5,5 · Platz 1“ | 07-ende.js:149–155 → facts.champion.uploads_per_week → champion.sql | 5,4959 nach Kiosk-Formel (Uploads − 1) / Wochen zwischen erstem und letztem Upload, Platz 1 (Abfrage 7) | Wert OK, Aussage irreführend: die Formel endet am letzten Upload und blendet die 84 Tage Funkstille aus. Bis zum Snapshot gerechnet sind es 0,9 pro Woche, Platz 28 von 39; seit unserem ersten Upload Platz 26 (Abfrage 8). Die Folie davor sagt selbst „dann Funkstille“. |
| champion-0 | Chart y-Achse 0–125 „Abos“, x „Juli 2026 … Oktober 2026“, Endwert „103“ | 07-ende.js:204–207 → facts.champion.series (Tagesmaximum) | 118 Messtage 28.06.–30.10., erster Wert 3, letzter 103 (Abfrage 1) | OK. Achsen mit Einheit, Start bei 0, runde Ticks. |
| champion-0 | Punkte an den Upload-Tagen, Lücke | 07-ende.js:163–171 → facts.fernbedient.upload_days, fehlende Tage | 24.07. (48) und 07.08. (86); Lücke 08.–14.08., 7 Tage (Abfrage 2, 3) | OK |
| champion-0 | Kontextzeile „Höchster angezeigter Wert je Tag, 28.06.2026 bis 30.10.2026. Punkte: unsere Upload-Tage; Lücke: keine Messung.“ | 07-ende.js:174–175 → series[0].day, series[-1].day | 28.06.–30.10.2026 | OK im Inhalt. FORMAT: Datum im Fließtext nach NAKO §5 als „28. Juni 2026“, nicht Tabellenformat. |
| champion-0 | Sensor „103 Abos“ | 07-ende.js:180/238 → values.subs_now | 103 | OK |
| champion-0 | „Zuletzt geändert vor 11 Tagen“ | 07-ende.js:259 → values.last_change_utc (18.10.2026 11:48 UTC), F.ago gegen ctx.now() | letzter Abruf mit anderem Wert 18.10. 11:29 UTC, ab dem nächsten Abruf 103 (Abfrage 3) | OK. Im Druckmodus gegen den Snapshot gerechnet (11 Tage), auf der Bühne gegen das echte Datum. |
| champion-0 | „Stand: 30. Okt. 2026, 04:09 Uhr“ | 07-ende.js:260 → meta.snapshot_utc | 03:09:50 UTC = 04:09 Uhr Berlin | OK |
| champion-1 | „Zeit für 100 Abos“ | 07-ende.js:198 → values.gain | 103 − 3 = 100 | OK |
| champion-1 | simon42 „4,8 Std.“, „+62.000 seit 28. Juni“ | 07-ende.js:187–196 → facts.champion.time_for_our_gain | 212.000 → 274.000 = +62.000; 124 Tage × 24 / 620 = 4,8 Std. (Abfrage 6) | OK. Anzeige gerundet auf 1.000, Spanne 4,7 bis 4,9 Std. |
| champion-1 | Spiel und Zeug „25 Std.“, „+12.000 seit 28. Juni“ | wie oben | 406.000 → 418.000 = +12.000; 24,8 Std. (Abfrage 6) | OK. Bei Rundung auf 1.000 ist der Zuwachs ±1.000, also 23 bis 27 Std. |

Kontextzeile: vorhanden, stimmt.
Aussagen: „Champion“ und „Platz 1“ stimmen nach Kiosk-Formel; die Auswahl simon42 und Spiel und Zeug sind die zwei schnellsten Anwesenden (smarthomefox wäre mit 5,9 Std. Zweiter, ist aber nicht da). Die Folie behauptet nicht „die Schnellsten insgesamt“.

#### hof – „Das Gastspiel kam schon in 26 Videos von 5 Kanälen vor“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| hof-0 | Headline „26 Videos von 5 Kanälen“ | 07-ende.js:283 → facts.hof.values.gastspiel_videos / _channels → scripts/sql/hof.sql | 26 Videos, 5 Kanäle (review/sql/46-hof.sql, Abfrage 2); der einzige Treffer vor 2025 ist smart_live 2021, ASR „halte das gastspiel an“ (Abfrage 3) | OK. Kein versteckter Kanal hat „Gastspiel“ in Titel oder Beschreibung (Abfrage 4). |
| hof-0 | Balken Spiel und Zeug 17, Flotomation 3, smarterkram 3, SmartHütte 2, simon42 1 | 07-ende.js:327–328 → facts.hof.rows[].videos | 17 / 3 / 3 / 2 / 1 (Abfrage 2) | OK. Farben: SmartHütte grau (nicht da), die übrigen vier im Raum. |
| hof-0 | Zitat „neben der IFA so das größte Smart-Home-Event Deutschlands“ | 07-ende.js:288–296 → values.quote.text | ASR bei 351 s im Video OD8XKAtuRmA: „Aber du, Olli, du warst beim Andreas zum Gastspiel und ich glaube, das ist so neben der IFA so das größte Smart Home Event Deutschlands“ (Abfrage 8) | OK, bezieht sich auf das Gastspiel |
| hof-0 | „Podcast von smarterkram und T-Flow Smart Home, 19. Dez. 2025“ | 07-ende.js:295 → values.quote.ch / .day; „t_flow“ im Code fest eingetragen | Video auf smarterkram, 19.12.2025 18:00 Uhr; Beschreibung: „Unsere Kanäle: @smarterkram @TheT_Flow“ (Abfrage 8) | OK. Der zweite Kanal steht im Code, ist aber durch die Beschreibung belegt. |
| hof-0 | Kontextzeile „… 39 Kanäle, 08.08.2025 bis 30. Okt. 2026.“ | 07-ende.js:300–301; „39 Kanäle“ als Literal, Beginn = values.gastspiel_first_mention, Ende = meta.snapshot_label | 39 sichtbare Kanäle; erster Treffer 08.08.2025 | FORMAT: zwei Datumsformate in einem Satz. „39“ ist im Code getippt statt meta.channels_visible. Der Start 08.08.2025 ist das Upload-Datum, der Treffer ist ein Link „spielundzeug.com/gastspiel“ in der Beschreibung, die wir erst seit 30.05.2026 kennen; ob er 2025 schon drinstand, ist offen. |
| hof-0 | „Hühner in 29 Videos, am häufigsten bei Spiel und Zeug“ | 07-ende.js:311–312 → values.huehner_videos / huehner_top_ch | 29 Videos, Spiel und Zeug 12 (Abfrage 5) | OK |
| hof-0 | „Traktor 17-mal gehört, 3-mal echt“, „6-mal ein verhörter Aktor“ | 07-ende.js:313–314 → values.traktor_segments / traktor_real, facts.hof.traktor | 17 Segmente in 14 Videos (Abfrage 6). Echt lese ich auch 3: zweimal Traktor überholen (Spiel und Zeug), einmal Rasentraktor (Techpool). Die übrigen 14: 6 Aktor, 7 unklar, 1 Extraktor (Handbewertung in hof.sql) | OK |
| hof-0 | „Talks nach 271 Tagen online“, „Gastspiel 2025 · hochgeladen am 23. Juli 2026“ | 07-ende.js:315–316 → facts.hof.talks[0] | 25.10.2025 → 23.07.2026 = 271 Tage. Das Eventdatum 25.10.2025 steht als Literal in hof.sql; belegt durch die Spiel-und-Zeug-Beschreibung „Lass uns am 25. Oktober … treffen“ (Video UFRbwFY7z8E) und Flotomation „Ich war beim Spiel und Zeug Gastspiel“ am 26.10.2025 (Abfrage 7) | OK |
| hof-1 | „Dieser Vortrag erwartet ab Juli 2027“, „gleicher Abstand wie 2025“ | 07-ende.js:319–320, berlinDay(ctx.now()) + 271 Tage | vom Vortrag 14.11.2026 aus: 12.08.2027, also August 2027 | Auf der Bühne zeigt die Folie „August 2027“ (richtig). Screenshot und Backup-PDF zeigen „Juli 2027“, weil der Druckmodus den Snapshot (30.10.) als „jetzt“ nimmt. |

Kontextzeile: vorhanden, Format gemischt (siehe oben).
Aussagen: alle belegt.

#### live-raum – „Eure Videos der letzten 7 Tage stehen zusammen bei 506.000 Aufrufen“ (Snapshot-Fallback)

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| live-raum | Headline „letzten 7 Tage“, „506.000 Aufrufen“ | 07-ende.js:358–361/420 → facts.live-raum.window, Summe von rows[].views über ctx.room (im Browser) → scripts/sql/live-raum.sql | 26 Videos von 10 der 15 Anwesenden, 506.207 Aufrufe (review/sql/47-live-raum.sql, Abfrage 1) | OK. Aus den Schaltern gerechnet, nicht gespeichert. FERNBEDIENT ausgeschlossen. Alle 75 Videos des Fensters sind hot oder warm, letzte Abrufe 29.10. 19:58 bis 30.10. 02:56 UTC (Abfrage 3). Fenster liegt ganz nach dem 24.08. |
| live-raum | Kachel „506.207 Aufrufe“ | 07-ende.js:422 | 506.207 | OK (Zähler, exakt) |
| live-raum | „Stand: 30. Okt. 2026, 03:56 Uhr“ | 07-ende.js:362/423 → neuester rows[].observed_utc der Anwesenden | 02:56:14 UTC = 03:56 Uhr Berlin (Abfrage 1) | OK. Zeitstempel wie ein HA-„last known state“. |
| live-raum | Spiel und Zeug „Mein Haus traumatisiert Kinder automati…“ „111.796“, „vor 5 Tagen“ | 07-ende.js:434 → values.spiel_und_zeug_newest_long | 111.796, Abruf 29.10. 19:59 UTC; veröffentlicht 24.10. 07:00 UTC (Abfrage 4) | OK. „vor 5 Tagen“ gegen den Snapshot (5 Tage 20 Std.); auf der Bühne zählt es vom echten Datum. |
| live-raum | simon42 „4 Videos“ 231.393; Alex Kly „3 Videos“ 40.956; Smartzeug „4 Videos“ 35.541 | 07-ende.js:426–436 | 231.393 / 40.956 / 35.541 (Abfrage 2) | OK |

Kontextzeile: keine (kein Diagramm); Zeitraum und Stand stehen auf der Folie.
Aussagen: stimmt.

#### danke – „Danke!“, Untertitel „Das häufigste Gefühl in euren Kommentarspalten“

| Folie | Zahl auf der Folie | Quelle | Eigene Nachrechnung | Befund |
|---|---|---|---|---|
| danke-0 | „116.442 Mal“ | 07-ende.js:510/518 → facts.danke.values.gratitude → scripts/sql/danke.sql | 116.442 Treffer „gratitude“, Summe intentsTotal über 39 Kanäle (review/sql/48-danke.sql, Abfrage 1) | OK im Wert. FORMAT: exakte Zahl in einer Kachel, NAKO §2.1 hieße 116.000 (deckweit entscheiden). |
| danke-0 | „in 614.027 Kommentaren der 39 Kanäle“ | 07-ende.js:511–512/519 → facts.danke.n, meta.channels_visible | 614.027 totalComments, 39 Kanäle, Auswertung vom 30.10. 02:59–03:09 UTC (Abfrage 1) | OK. Enthält Antworten, davon 152.348 (24,8 %) Antworten der Creator selbst. |
| danke-0 | „Das häufigste Gefühl“ | Untertitel 07-ende.js:516, Rangfolge facts.danke.rows | Dank 116.442 vor Enttäuschung 54.957 und Lob 32.959 (Abfrage 2) | OK als Rangfolge der zehn Absichten. Die Creator-Antworten sind mitgezählt: bei simon42 sind 40 % aller Kommentare seine eigenen Antworten (Abfrage 5). Trennen lässt sich das laut DEAD_ENDS (J-comments) nicht. „Dank in euren Kommentaren“ liest sich dadurch auch als „ihr bedankt euch“. |
| danke-1 | „Das letzte kam vor 84 Tagen“ | 07-ende.js:514/529, last_upload gegen ctx.now() | 84 am 30.10., 99 am 14.11. | OK auf der Bühne (99). Im Backup-PDF steht der Wert vom Snapshot-Tag. |

Kontextzeile: keine (Titelfolie); n und „39 Kanäle“ stehen in der Kachel, ein Stand fehlt.
Aussagen: „häufigstes Gefühl“ hält als Rangfolge der Absichten-Kategorien. Die Stimmungs-Kennzahl positivePct (37,8 % positiv, kommentargewichtet) ist ein anderes Maß und widerspricht nicht.
