# Codes und Links: Kandidaten

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026, 17:08 UTC), nur die 39 Kiosk-Kanäle (`ch` aus dem Prelude). Alle Zahlen kommen aus den Beschreibungen (`video_descriptions`) oder Transkripten (`transcript_segments`), keine LLM-Daten. Jede SQL-Datei hat den genauen Aufruf in der ersten Zeile; die `.py`-Dateien nutzen `sql/_db.py` (gleiches Prelude, gleiche Limits wie `run_sql.py`) und `sql/_codes.py` (Regeln, was als Rabattcode zählt). Wo der Aufruf `-X utf8` enthält, bricht `run_sql.py` sonst an Emojis in Titeln ab.

Zur Beschreibungs-Historie: Sie beginnt am 29.05.2026. 12.854 Videos haben eine Beschreibung, 494 davon mehr als eine Fassung. Ältere Videos wurden Mitte Juni gelesen und gut 3.000 davon Ende Oktober noch einmal; dazwischen nicht. Änderungen an alten Videos lassen sich deshalb weder zählen noch datieren. Für Änderungen zählen nur Videos, die wir ab dem Upload beobachtet haben (`sql/00_description_history_basics.sql`, `sql/01_recheck_coverage.sql`, `sql/02_edit_window_new_videos.sql`).

### Jedes dritte lange Video bekommt nach dem Upload eine neue Beschreibung, Shorts fast nie

- Behauptung: Bei jedem dritten langen Video ändert sich die Beschreibung nach dem Upload noch, meist in den ersten Stunden und in drei von vier Fällen wegen der Links, bei Shorts passiert das in einem von hundert Fällen.
- Zahlen: Videos ab 29.05.2026, mindestens 14 Tage vor dem Snapshot hochgeladen, Beschreibung in den ersten 24 h zum ersten Mal gelesen und noch nach 7 Tagen gelesen. Lange Videos: 190 von 559 geändert (34,0 %), auf 30 von 38 Kanälen. Shorts: 7 von 585 (1,2 %). Ohne Alles Automatisch (40 von 46, dort wird fast immer der Link zum Blogpost nachgetragen): 150 von 513 (29,2 %). Alle 25 Kanäle mit mindestens 9 beobachteten langen Videos haben mindestens ein Video nachträglich geändert, im Median ein Drittel ihrer Videos. Erste Änderung gesehen im Median 6,2 h nach dem Upload, 62 innerhalb der ersten Stunde, 121 innerhalb von 24 h, 30 erst nach 7 Tagen. Was sich zwischen erster und letzter Fassung ändert (Mehrfachnennung, n = 190): Link dazu 141 (74,2 %), Link weg 78, Link getauscht (beides) 78, Amazon-Link dazu 36, Amazon-Link weg 27, Kapitelmarken 40, nur Text 31, Rabattcode dazu 7. Artefakte: von 588 Fassungswechseln unterscheiden sich 8 nur in Leerzeichen.
- SQL: `sql/02_edit_window_new_videos.sql`, `sql/20_edits.py`, `sql/21_edit_artefacts.py`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Jeder im Raum hat schon mal nach dem Hochladen schnell noch einen Link nachgetragen. Hier sieht man, dass alle es tun, und wie schnell.
- Folien-Idee: Zusammenhang. Zwei große Zahlen nebeneinander: „1 von 3“ (lange Videos) und „1 von 100“ (Shorts), darunter eine kleine Zeitleiste „erste Änderung nach … Stunden“ (Median 6 h). Gut als Rate-Moment: „Wie viele eurer Videobeschreibungen ändert ihr nach dem Upload noch?“ Erst die Frage, dann die Zahl.
- Risiken: Gilt nur für Uploads seit Ende Mai 2026 (gut fünf Monate). Wie schnell wir eine Änderung sehen, hängt davon ab, wie oft der Collector in den ersten Stunden liest; der Median 6,2 h ist eine Obergrenze. Die Tabelle speichert nur verschiedene Texte, ein Hin-und-zurück (A, B, A) sieht aus wie eine Änderung. Alles Automatisch treibt den Schnitt nach oben, deshalb die Zahl ohne den Kanal mitnennen. Kein Wort davon, was geändert wurde, außer „Links“; keine Beispiele mit Namen.

### Amazons neuer Kurzlink: in drei Monaten bei 23 Kanälen

- Behauptung: Seit dem 23. Juli 2026 taucht in den Beschreibungen der neue Amazon-Kurzlink „link.amazon“ auf, nach drei Monaten nutzen ihn 23 der 39 Kanäle, in alten Beschreibungen wurde er aber nirgends nachgetragen.
- Zahlen: Erstes Video mit link.amazon: SmarthomeAssistent, 23.07.2026 („Ultenic AC1 Triflex | TEST“). 168 Videos auf 23 Kanälen. Von den 27 Kanälen, die seit dem 23.07. überhaupt einen Amazon-Kurzlink (alt oder neu) gepostet haben, nutzen 23 schon link.amazon. Anteil an Videos mit Amazon-Kurzlink nach Upload-Monat: Juli 10,6 %, August 36,8 %, September 17,5 %, Oktober 43,0 % (68 von 158). Kein einziges Video von vor dem 23.07. hat link.amazon, auch nicht unter den 2.800 älteren Videos, deren Beschreibung wir nach dem 23.07. noch einmal gelesen haben; 1.362 davon haben weiter amzn.to. 11 neue Videos bekamen link.amazon erst in einer späteren Fassung, 9 davon hatten vorher amzn.to.
- SQL: `sql/50_link_amazon.py`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Fast alle im Raum benutzen Amazon-Partnerlinks. Die Folie zeigt, wie schnell sich so ein Werkzeugwechsel in der Szene herumspricht, und wer früh dran war.
- Folien-Idee: Zusammenhang. Ein Zeitstrahl Juli bis Oktober, jeder Kanal ein Punkt an dem Tag seines ersten link.amazon (Liste in der Ausgabe des Skripts). Kann Rate-Moment sein: „Wie viele von euch haben schon auf link.amazon umgestellt?“ (Hand heben lassen, dann Zahl zeigen.)
- Risiken: Wir wissen aus den Daten nicht, warum umgestellt wird (neue Funktion im Partnerprogramm, App, Zufall); nicht erklären, nur zeigen. Der September-Knick kommt aus vielen IFA-Videos mit alten Links. „Nicht nachgetragen“ ist kein Vorwurf, nur eine Beobachtung; am besten weglassen oder als „alte Links funktionieren ja weiter“ erzählen.

### „Link in der Beschreibung“ sagt heute jedes zweite Video, 2020 war es jedes fünfte

- Behauptung: Der Hinweis auf die Videobeschreibung („Link in der Beschreibung“, „unten verlinkt“) fällt heute in jedem zweiten langen Video, Anfang der Zwanziger war es nur etwa jedes fünfte.
- Zahlen: Lange Videos mit Transkript (5.504), Anteil mit dem Satz nach Upload-Jahr: 2019 28/159 (17,6 %), 2020 49/222 (22,1 %), 2021 58/369 (15,7 %), 2022 115/440 (26,1 %), 2023 157/525 (29,9 %), 2024 376/938 (40,1 %), 2025 723/1.363 (53,0 %), 2026 528/1.087 (48,6 %). Gesamt lange Videos 2.106 (38,3 %), Shorts 117 von 2.596 (4,5 %). Gleiche Kanäle: 13 Kanäle mit je mindestens 10 transkribierten langen Videos in 2019 bis 2021 und 2024 bis 2026; bei 12 von 13 ist der Anteil gestiegen, gepoolt von 18,0 % (n 745) auf 50,3 % (n 1.528), Median je Kanal von 18,2 % auf 49,1 %.
- SQL: `sql/60_spoken_links_codes.sql`, `sql/61_link_in_description_by_channel.sql`, `sql/62_infobox_vs_beschreibung.sql`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Das ist ein Satz, den jeder im Raum selbst sagt, vermutlich ohne es zu merken. Der Anstieg passt zu den Partnerlinks: Die Beschreibung ist der Laden, der Satz ist die Ladentür.
- Folien-Idee: Zusammenhang. Eine Linie 2017 bis 2026, Überschrift mit dem Sprung von „jedes fünfte“ auf „jedes zweite“. Rate-Moment: „In wie vielen Videos fällt heute ‚Link in der Beschreibung‘?“ Passt auch als Überleitung ins Geld-Kapitel.
- Risiken: Transkripte decken alte Videos schlechter ab (2019 bis 2021: 750 von 1.998 langen Videos, 2024 bis 2026: 3.388 von 4.637), deshalb der Vergleich innerhalb derselben Kanäle. Die Phrasenliste ist eine Auswahl; „Infobox“ (fast nur haus:automation und SmartHome yourself) ist bewusst nicht drin, ändert am Trend nichts (siehe `62_infobox_vs_beschreibung.sql`). Auto-Untertitel können den Satz verschlucken. Nicht mit der Folie `einfach` doppeln: andere Kategorie (Wort statt Hinweis), aber gleiche Methode, also im Sprechtext nicht beide als „Satz, den alle sagen“ verkaufen.

### Die Zahl im Code ist der Rabatt

- Behauptung: Der typische Creator-Code ist der eigene Name plus eine Zahl, und wenn daneben ein Prozentsatz steht, ist die Zahl in fünf von sechs Fällen genau dieser Rabatt.
- Zahlen: Alle Beschreibungsfassungen der 39 Kanäle. 481 verschiedene Codes auf 29 Kanälen in 976 Videos. 213 Codes enthalten den Kanal- oder Moderatorennamen (27 Kanäle), 110 davon enden auf eine Zahl (22 Kanäle). Bei 69 dieser 110 steht in derselben Zeile ein Prozentsatz; bei 57 ist die Endzahl genau dieser Prozentsatz (82,6 %, 22 Kanäle). Beispiele aus den Beschreibungen: SMARTASSIST10 (10 %), MARCTESTET5 (5 %), MARCTESTET8 (8 %), TFLOWSMARTHOME5 (5 %), SPIEL15 (15 %), STECKER5 (5 %), SIMON10 (10 %), smartdome10 (10 %), smartzeug5 (5 %). Die 12 Ausnahmen sind meist Jahreszahlen (SUZ2024 bis SUZ2026, SPIEL2025) oder Modellnummern (SPIELDH2300, SMARTDOMEX2) oder der Kanalname selbst (Simon42). Häufigste Endzahlen: 10 (24 Codes), 5 (22), 15 (15).
- SQL: `sql/10_codes.py` (Regeln in `sql/_codes.py`)
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Die Codes haben sich die Leute im Raum selbst ausgedacht. Dass 22 Kanäle unabhängig voneinander auf dasselbe Schema kommen, ist ein schönes Szenen-Muster.
- Folien-Idee: Schaufenster mit Rate-Moment. Eine Wand aus echten Codes (nur Name+Zahl), die Zahl farbig hervorgehoben; Frage „Was bedeutet die Zahl?“, Klick: „in 57 von 69 Fällen: der Rabatt in Prozent“. Codes sind öffentlich und selbst gewählt.
- Risiken: Die Erkennung ist eine Regel (Token nach „Code“, „Rabattcode“, „Gutscheincode“ …, nur mit Ziffer, in Großbuchstaben oder mit eigenem Namen), keine Handprüfung aller 481; Namensbezug über eine Alias-Liste in `_codes.py`. Der Prozentsatz ist der erste in der Zeile, bei Zeilen wie „Sale bis 53 % plus 8 % mit Code“ falsch. Für Leute, die solche Codes selbst anlegen, ist das Ergebnis nicht überraschend; die Pointe ist das Muster über 22 Kanäle, nicht die Erkenntnis.

### Der typische Rabatt: 5 oder 10 Prozent, der Rekord 87

- Behauptung: Jeder zweite Rabattcode in den Beschreibungen bringt 5 oder 10 Prozent, der großzügigste 87 Prozent auf Cloud-Speicher bei simon42.
- Zahlen: 300 Angebote (verschiedene Kombinationen aus Kanal, Code und erstem Prozentsatz in derselben Zeile) auf 28 Kanälen. 5 %: 78 Angebote (26,0 %, 21 Kanäle, 129 Videos). 10 %: 75 (25,0 %, 26 Kanäle, 424 Videos). 15 %: 39 (13,0 %). 20 %: 24 (8,0 %). 5 oder 10 % zusammen: 153 von 300 (51,0 %), Median 10 %, über 20 %: 32. Gesprochen („… Prozent Rabatt/sparen/günstiger“) liegt 10 vorn: 62 Videos, vor 20 (41) und 15 (29); das schließt Rabattaktionen ohne Code ein. Höchste Werte: 87 % Internxt bei simon42 (Code SIMON42, „87% sparen auf den lebenslangen Ultimate-Tarif (5 TB)“, 6 Videos ab Februar 2026), 85 % Internxt bei CTech&Media (Code CTECHMEDIA, 1 Video, 30.08.2026), 70 % sevdesk bei Spiel und Zeug (SUZ2025, SUZ2026).
- SQL: `sql/10_codes.py`, gesprochen: `sql/60_spoken_links_codes.sql`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Jeder im Raum verhandelt solche Codes. Wo die Szene im Schnitt landet, weiß keiner, und der Ausreißer nach oben ist ein Lacher.
- Folien-Idee: Rate-Moment. „Wie viel Prozent bringt der typische Code?“ Dann ein Balkendiagramm 3 % bis 20 %, mit 5 und 10 gleich hoch; dann als zweiter Klick der Ausreißer 87 %. Zusammenhang plus Schaufenster.
- Risiken: Die Zahlen hängen an der Code-Erkennung (siehe vorige Karte). 5 % gegen 10 % ist fast ein Unentschieden (78 zu 75 Angebote); nach Kanälen und Videos liegt 10 vorn. Deshalb „5 oder 10“ sagen, nicht „5“. Die 87 % gelten nur für einen Tarif, nicht für alles; Internxt ist ein Sponsor, also freundlich erzählen. Die alte 87-%-Karte aus dem Fun-Facts-Lauf hatte noch einen ausgeblendeten Kanal dabei; auf den 39 bleiben simon42 und CTech&Media.

### Amazon ist der Laden der Szene, Platz zwei ist weit weg

- Behauptung: In fast zwei von drei Videobeschreibungen steht ein Amazon-Link, auf 36 von 39 Kanälen, und der zweithäufigste Shop, AliExpress, kommt nicht einmal auf jede vierzigste Beschreibung.
- Zahlen: Aktuelle Beschreibung von 12.854 Videos. Nur nach Domain (amzn.to, amazon.*, link.amazon, amzlink.to, amzn.eu, amazon.flotomation.com): Amazon in 7.830 Beschreibungen (60,9 %), lange Videos 6.230 von 9.628 (64,7 %), 36 Kanäle; AliExpress 185 (1,4 %), also 42-mal seltener. Mit Auflösung kurzer und eigener Links über die Wörter in derselben Zeile („… bei Amazon: zeug.cool/…“, haus-auto.com/p/amz/…): Amazon 8.316 (64,7 %), 37 Kanäle; AliExpress 292 (2,3 %, 16 Kanäle). Danach nach Reichweite: SwitchBot 16 Kanäle, Reolink 12, MediaMarkt 12, Nuki 12, Shelly 11, Anker 11, SONOFF 10, eBay 10. Alle anderen Shops zusammen: 1.534 Video-Shop-Paare gegen 8.316 für Amazon.
- SQL: `sql/30_shops.py`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Die Abhängigkeit von einem Händler kennt jeder im Raum. Die Größe des Abstands ist trotzdem eine Zahl, die man so noch nicht gesehen hat.
- Folien-Idee: Rate-Moment. „Welcher Shop steht nach Amazon am häufigsten in euren Beschreibungen?“ Antworten sammeln, dann zwei Balken: Amazon 61 %, AliExpress 1,4 % (oder als Fläche: ein großes Quadrat, ein winziges).
- Risiken: Die Auflösung über Zeilenwörter ist eine Obergrenze (eine Zeile „Amazon Echo: bit.ly/…“ würde als Amazon zählen), deshalb auf der Folie die Domain-Zahl nehmen. Gezählt wird die heutige Beschreibung, nicht die beim Upload. Marken-Shops (SwitchBot, Reolink …) sind teils Sponsoren-Links, teils Händler; nicht als „Shops, die euch bezahlen“ deuten. Keine Kanäle nennen, die keinen Amazon-Link haben.

### Spiel und Zeug baut Wortspiele aus Rabattcodes

- Behauptung: Spiel und Zeug hat mit 87 verschiedenen Codes die meisten der Szene und macht daraus Wortspiele wie REISUNDZEUG, SCHUTZUNDZEUG, CLOUDUNDZEUG, BILDUNDZEUG, GRILLSPIELZEUG und OSTROMZEUG.
- Zahlen: Verschiedene Codes je Kanal (alle Fassungen): Spiel und Zeug 87, Marc testet… 57, SmarthomeAssistent 39, verdrahtet 31, simon42 25. 17 Wortspiel-Codes bei Spiel und Zeug, von 50SPIELUNDZEUG3M (März 2020) über REISUNDZEUG (März 2021, Reishunger-Box), SCHUTZUNDZEUG (September 2023, Rhinoshield), SPIELDRAUSSEN (Oktober 2024, Außenleuchten), GRILLSPIELZEUG (Oktober 2025), CLOUDUNDZEUG (Oktober 2025, xCloud), BILDUNDZEUG-7 (Dezember 2025, Paperlesspaper) bis OSTROMZEUG (April 2026). Dazu jedes Jahr zum Jahresanfang ein neuer Jahrescode: SUZ2021 (30.01.2021) bis SUZ2026 (31.01.2026), sechs Jahre in Folge (nur SUZ2023 erst am 25.02.).
- SQL: `sql/12_code_wordplay.py`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Reines Schaufenster: lustig, freundlich, und Spiel und Zeug ist meist im Raum.
- Folien-Idee: Schaufenster. Die Wortspiel-Codes als Kachelwand im HA-Stil, jede Kachel ein Code mit Jahr. Kein Rate-Moment nötig, kann aber eins werden: „Für welches Produkt war CLOUDUNDZEUG?“
- Risiken: Hängt an einem Kanal; nur zeigen, wenn Spiel und Zeug anwesend ist (wie andere Folien mit `requires`). Codes sind öffentlich, aber die Sponsoren hinter den Codes nicht auf der Folie nennen, wenn es nicht nötig ist. Die 87 enthalten auch kurzlebige Aktionscodes, die nur in einer Fassung standen.

### Wem gehört welcher Kurzlink?

- Behauptung: Sechs Kanäle leiten ihre Links über eigene Adressen wie jp-ho.me, zeug.cool, haus-auto.com oder go.simon42.com, und allein über jp-ho.me laufen 8.615 Links.
- Zahlen: In den aktuellen Beschreibungen stehen 165.466 Links in 11.571 Beschreibungen. Eigene Weiterleitungs-Adressen: jp-ho.me (Jan Pörtner) 8.615 Links in 389 Beschreibungen; zeug.cool (Spiel und Zeug) 5.172 in 530, dazu spielundzeug.tv 1.472 in 122; haus-auto.com (vor allem haus:automation, auch Kleines Zuhause und verdrahtet) 1.970 in 270; go.simon42.com 205 in 110; go.smarthomeassistent.de 188 in 83; amazon.flotomation.com 40 in 40. Bei haus-auto.com steht der Shop im Pfad: /p/amz/ 686 Links, /p/ali/ 328, /p/volt/ 243, /p/rei/ 214, /p/con/ 199.
- SQL: `sql/41_own_link_domains.sql`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Ein Quiz über die Leute im Raum, mit Material, das sie selbst gebaut haben.
- Folien-Idee: Schaufenster mit Rate-Moment. Sechs Adressen ohne Namen zeigen („jp-ho.me, zeug.cool, haus-auto.com, go.simon42.com …“), Saal rät, Klick blendet Kanalbilder ein. Zahl der Links als Pointe bei jp-ho.me.
- Risiken: „Eigene Adresse“ ist von uns zugeordnet (nur ein Kanal nutzt sie, Name steckt in der Domain); bei jp-ho.me ist der Bezug nur über die Nutzung belegt. haus-auto.com nutzen drei Kanäle, deshalb dort „vor allem haus:automation“ sagen. go.simon42.com ist zu leicht zum Raten, eher als Auflösungshilfe.

### 56 Links pro Beschreibung bei Jan Pörtner

- Behauptung: Eine lange Videobeschreibung hat in der Szene im Mittel 12 Links, bei Jan Pörtner sind es 56, und sein Rekord liegt bei 79 Links in einer Beschreibung.
- Zahlen: Aktuelle Beschreibungen. Lange Videos: Median 12 Links (9.628 Videos, zusammen 131.693 Links); Shorts Median 3 (3.226, 33.773 Links). Kanäle mit mindestens 20 langen Videos, Median: Jan Pörtner 56 (192 Videos, Median 4.248 Zeichen), Smartzeug 35, Smart Dome 26, Steuer dein Leben 25, Spiel und Zeug 18. Rekord: „Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 | Jans Netzwerk News #3“ (elPoCEJrubI) mit 79 Links in 4.988 Zeichen; Platz 2 Smartzeug „Smart Home Guide 2026 …“ (usmqmgf1qIs) mit 76. Seit 2017 bleibt der Median bei 11 bis 15 Links je langem Video.
- SQL: `sql/40_links_per_description.sql`
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Rekordfolie über jemanden im Raum, harmlos und anschaulich.
- Folien-Idee: Schaufenster. Die Rekord-Beschreibung als Screenshot, rasch durchscrollen, Zähler läuft bis 79. Kein Rate-Moment, aber „Schätzt mal“ geht.
- Risiken: Zählt alle Links, auch eigene Seiten und Social Media, nicht nur Partnerlinks. YouTube begrenzt Beschreibungen auf 5.000 Zeichen, der Rekord liegt knapp darunter. Die alte Fun-Facts-Karte hatte dieselbe Pointe; nur nehmen, wenn sie nicht schon im Kiosk oder an anderer Stelle läuft. Jan Pörtner kommt auch in der Kurzlink-Karte vor; nicht beides nehmen.

### Der meistgedruckte Code ist kein Sponsor-Code

- Behauptung: Der Rabattcode, der in den meisten Beschreibungen steht, gehört keinem Sponsor: BONUS10 für Jan Pörtners eigene E-Books steht in 212 Videobeschreibungen.
- Zahlen: Codes nach Zahl der Videos (alle Fassungen): BONUS10 (Jan Pörtner) 212, „smarterkram“ (smarterkram, SONOFF) 47, MARCTESTET5 (Marc testet…) 35, FOX10 (SmartHomeFox) 29, SPIELUNDZEUG (Spiel und Zeug) 26, JANPOERTNER (Jan Pörtner) 24. Zeile im Original: „Meine EBooks … Netzwerkplanung im Eigenheim ▶️ https://jp-ho.me/Netzwerk-im-Eigenheim Gutscheincode ▶️ BONUS10 = 10% Rabatt“, erstes Video 21.09.2021.
- SQL: `sql/10_codes.py` (Abschnitt „most widely printed codes“)
- LLM: keine LLM-Daten.
- Warum der Raum das mag: Zeigt, dass die Beschreibungen nicht nur Werbefläche für andere sind; Eigenprodukte sind ein Thema, das viele im Raum kennen.
- Folien-Idee: Schaufenster, eher Sprechtext auf einer anderen Folie (z. B. nach der Code-Wand) als eigene Folie.
- Risiken: Hängt an einem Kanal, und Jan Pörtner taucht schon bei Links und Kurzlinks auf. Template-Zeilen werden in viele Beschreibungen kopiert, deshalb ist „meistgedruckt“ fast immer ein Template-Effekt.
