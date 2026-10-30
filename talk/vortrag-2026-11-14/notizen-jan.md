# Notizen Jan

YouTube Mining · Gastspiel, 14. Nov. 2026 · Jan. Daten: 30. Okt. 2026. Erzeugt 30. Okt. 2026, 19:38 Uhr aus deck/data/notizen.json; Anwesenheit laut data/anwesend.json (15 von 39 Kanälen).

Absätze mit **[nur wenn … da]** gelten nur, wenn die Person im Raum ist; sonst gilt der Satz unter **Sonst:**.

## Start · ab Folie 1

**Du eröffnest den Vortrag.**

### 1. Jans Top 100

*Jan · Titel · 0,5 Min.*

_[Licht im Saal noch an, warten, bis es ruhig ist]_

_[ganz ernst anfangen]_

_[auf Klick: Hinweis „Falsches Dashboard geladen“, Linus meldet sich]_

Guten Abend! Wow, ganz schön voll hier. Schön, dass ihr nach dem langen Tag auf dem Hof noch geblieben seid. Ich freue mich sehr auf meinen Vortrag heute Abend: Jans Top 100 Home-Assistant-Karten für Regentage. Wir haben ja Zeit, und Regentage gibt es im November genug.

Wir fangen an mit Karte eins, der Wetterkarte. Die sagt euch auf einen Blick, dass ihr heute nicht mehr rausmüsst.

[Klick] [Linus] Jan. Das ist das falsche Dashboard.

[Jan] Oh. Ja, dann machen wir das nächstes Jahr. Heute gibt es etwas anderes.

*Methode:* Keine Daten auf dieser Folie, das ist der Witz vor dem echten Titel.

### 2. Titel

*Jan · Titel · 0,5 Min.*

_[direkt nach dem falschen Dashboard, ohne Pause]_

Also, noch mal richtig: Wir begrüßen euch ganz herzlich zu unserem Talk „YouTube Mining – Die deutschsprachige Smart-Home-YouTube-Landschaft im Detail“.

Bei einigen Folien dürft ihr mitraten, und für ein paar von euch wird es heute persönlich.

*Methode:* Erster gespeicherter Messwert (video_stats und channel_stats) bis zum Stand des Snapshots; die Tage bis zum Vortrag rechnet die Folie selbst aus dem Startdatum. Erster Messwert am 25. Mai 2026, Stand der Daten 30. Okt. 2026.

### 3. Wer?

*Jan · Titel · 0,5 Min.*

Kurz zu uns, wer sind wir eigentlich? Der eine oder die andere kennt uns vielleicht. Wir sind Linus und Jan und hängen leider viel zu regelmäßig im Discord von Andreas ab.

Unser Status auf der Folie ist übrigens ehrlich: Linus ist zu Hause, ich bin im Discord. Shoutout an Andreas’ Discord, es ist nett dort, kommt gern mal vorbei.

*Methode:* Keine Zahlen auf dieser Folie. Alle Zahlen im Vortrag: 39 Kiosk-Kanäle, Stand 30. Okt. 2026.

### 4. Was?

*Jan · Schaufenster · 1 Min.*

So, worum geht es hier eigentlich? Viele von euch haben unseren Stand zur Datenkrake bestimmt schon gesehen und hoffentlich auch fleißig betoucht. Dahinter steckt Folgendes: Wir haben seit dem 25. Mai 2026 die deutschsprachige Smart-Home-YouTube-Landschaft gevorratsdatenspeichert, und zwar so ziemlich alles an Metadaten, was ihr euch vorstellen könnt.

Heute schauen wir auf die 39 Kanäle, die auch im Kiosk am Stand freigegeben sind. Zusammen haben sie 1,8 Mio. Abonnenten, wer mehrere Kanäle abonniert hat, zählt dabei mehrfach. Dazu kommen 13.900 Videos, mindestens 333 Mio. Aufrufe, 615.000 Kommentare und 2.700 Stunden Videomaterial. Mindestens deshalb, weil wir ältere Videos zuletzt im Sommer gemessen haben.

Die Daten haben wir uns dann angesehen, Kanäle gegeneinander gehalten und Charts gebaut, und dabei haben wir ziemlich oft gestaunt und gelacht. Einiges davon zeigen wir euch heute.

*Methode:* 39 Kiosk-Kanäle. Abos: Summe der angezeigten Abozahlen am letzten Messtag (nicht bereinigt, dieselbe Person zählt mehrfach, von YouTube gerundet). Videos: alle Videos der Videolisten. Aufrufe: Summe der höchsten gemessenen Aufrufzahl je Video, eine Untergrenze: ältere Videos (kaltes Tier) wurden zuletzt im Juni oder Juli gemessen; views_share_measured_since_august = Anteil der Aufrufe von Videos, deren letzte Messung ab dem 01.08.2026 liegt. Kommentare: alle gesammelten Kommentare samt Antworten. Stunden: Summe der Videolängen (Shorts meist ohne Länge). n = 39 Kanäle, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026.

### 5. Warum?

*Jan · Schaufenster · 1 Min.*

_[Die Folie startet mit einem Eintrag, dem Python-Skript für Jan Pörtner. Klick 1 bis 3 bringen je einen Eintrag dazu.]_

_[Klick 4: Der Rest stapelt sich von selbst, immer schneller, etwa acht Sekunden lang; oben landet „Nur noch ein Feature“. Dabei nichts sagen.]_

_[Klick 5: Unter der Überschrift erscheint „Oder: Wir verbringen einfach zu viel Zeit miteinander“.]_

Bevor wir zu den Daten kommen, fragt ihr euch vielleicht, warum man so etwas überhaupt baut. Das Logbuch erzählt die Geschichte von ganz unten. Angefangen hat alles am 8. Mai 2026 mit einem kleinen Python-Skript, das die Transkripte von Jan Pörtner geholt hat.

**[nur wenn Jan Pörtner da]** [zu Jan Pörtner] Du warst also, ohne es zu wissen, unser erstes Versuchskaninchen. Danke dafür.

[Klick] Am nächsten Abend haben wir geschaut, welche Sätze immer wiederkommen, also Begrüßungen und Verabschiedungen. [Klick] Ein paar Tage später hat ein Skript nach Füllwörtern und verhaspelten Sätzen gesucht, [Klick] und dann kamen die Thumbnails dazu.

[Klick] Und ab da wurde es, sagen wir mal, nicht weniger.

Heute sind es 39 Kanäle, und für heute muss die Kurzfassung reichen: Das alles ist das Zwischenergebnis fortwährender Eskalation.

[Klick] Oder, ehrlich gesagt: Wir verbringen einfach zu viel Zeit miteinander. Die Technik dahinter erklärt euch Linus.

**[Übergabe an Linus]**

*Methode:* Projektgeschichte aus den Zeitstempeln der Tabellen: erster Messwert je Tabelle (Berliner Datum) und die Tage, an denen Kanäle zum ersten Mal gemessen wurden, mit der Uhrzeit des ersten Messwerts (nur die 39 Kiosk-Kanäle). Dazu die Meilensteine aus dem Repo: Datenbank-Migrationen (Drizzle-Journal), erste Commits und die Dateizeiten des Python-Versuchs ab dem 8. Mai (legacy/). Stand 30. Okt. 2026.

**Danach** übernimmt Linus mit Folie 6 Wie?: „Damit ihr wisst, woher die Zahlen kommen: Die Datenkrake fragt YouTube anonym ab, also genau die Daten, die jeder im Browser sieht.“

## Ein Blick in den Raum · ab Folie 8

**Stichwort davor** (Linus, Folie 7 Abfragen): „Welche Kanäle heute hier sind, zeigt euch Jan.“ [Übergabe an Jan]

### 8. Raum

*Jan · Zusammenhang · 1,5 Min.*

_[Namen nicht einzeln vorlesen, kurz in den Raum winken]_

_[auf Klick: Aufrufe]_

_[auf Klick: Kommentare]_

_[Die Anteile rechnet das Deck aus der Anwesenheitsliste (Taste p), sie stimmen also auch, wenn kurzfristig jemand fehlt]_

Von den 39 Kiosk-Kanälen sind heute 15 vertreten. Oben seht ihr sie als Personen, so wie Home Assistant sie zeigt, grün heißt Zuhause. Wer noch „Unterwegs?“ hat, war sich bei der Anmeldung nicht ganz sicher und darf sich gern mit einem Winken auf Zuhause schalten.

[Klick] Und das sind nicht irgendwelche Kanäle: 61 % aller Aufrufe der 39 Kanäle gehören euch.

[Klick] Und 66 % aller Kommentare stehen unter euren Videos. Wenn wir gleich über die Szene reden, reden wir also zu einem guten Teil über euch.

Wo eine Grafik euch mit anderen Kanälen mischt, seid ihr blau. Orange ist die Antwort oder der Rekord, um den es gerade geht, und alles andere ist grau.

Die Liste haben wir bis kurz vor dem Vortrag gepflegt. Falls wir jemanden übersehen haben, sagt Bescheid, das Deck rechnet sofort neu.

*Methode:* Anteile im Raum rechnet der Browser aus den Werten je Kanal: Aufrufe = Summe der höchsten gemessenen Aufrufzahl je Video, Kommentare = alle gesammelten Kommentare samt Antworten, beides über die 39 Kiosk-Kanäle; FERNBEDIENT zählt nie als anwesend. n = 39 Kanäle, Stand 30. Okt. 2026. Der Anteil am Publikum (Kommentierende) braucht ein Aggregat aus den privaten Kommentaren und fehlt noch; sobald er da ist, erscheint er als dritte Karte.

### 9. Festland

*Jan · Schaufenster · 0,5 Min.*

Und ihr hängt alle zusammen: Jede Linie heißt, mindestens eine Person hat bei beiden Kanälen kommentiert. Das gilt für fast alle Paare der Szene.

**[nur wenn smarterkram, T-Flow Smart Home da]** Orange markiert ist das engste Publikum hier im Raum: smarterkram und T-Flow.

**Sonst:** Orange markiert ist das Paar mit dem ähnlichsten Publikum unter allen, die heute da sind.

**[nur wenn haus:automation, verdrahtet da]** Und Matthias und Stefan sind füreinander das ähnlichste Publikum der ganzen Szene. Kein Wunder, die beiden haben im Januar 2018 zusammen einen Podcast gestartet, die ersten Folgen gingen auf beiden Kanälen in derselben Sekunde online.

**Sonst:** Je dicker die Linie, desto ähnlicher das Publikum, und manche Paare teilen es sich seit Jahren.

Mit euren Videos geht es bei Linus weiter.

**[Übergabe an Linus]**

*Methode:* Kanalnetz aus analysis_network (scope channels): Kante = Zahl der Menschen, die bei beiden Kanälen kommentiert haben (alle gesammelten Kommentare samt Antworten, ohne Mindestzahl), Jaccard = gemeinsame geteilt durch alle Kommentierenden der beiden; Lage x/y aus dem gespeicherten Layout (1000 × 1000), nur die 39 Kiosk-Kanäle und ihre Kanten untereinander. Der Browser wählt das engste Paar unter den Anwesenden (höchster Jaccard). Podcast: Uploads von haus:automation und verdrahtet, die höchstens 60 Sekunden auseinanderliegen. n = 39 Kanäle, 693 von 741 Paaren verbunden, Stand 30. Okt. 2026.

**Danach** übernimmt Linus mit Folie 10 Kapitel: Videos & Shorts: „Kapitel eins, nicht ganz unlogisch: Videos und Shorts.“

## 02 Wie die Szene spricht · ab Folie 18

**Stichwort davor** (Linus, Folie 17 Serverschrank): „Was ihr in euren Videos sagt, erzählt euch jetzt Jan.“ [Übergabe an Jan]

### 18. Kapitel 02: Wie die Szene spricht

*Jan · Kapitel · 0,25 Min.*

Kapitel zwei: Wir haben zugehört. In euren Transkripten stecken 17 Mio. Wörter. Halbe Bibel? Nein, ungefähr 25 Bibeln, und ja, wir haben die Lutherbibel dafür extra durchgezählt.

*Methode:* Transkripte = Videos der 39 Kanäle mit ausgewerteten Untertiteln (analysis_video, meist automatische Untertitel); Wörter = Wortzahl dieser Auswertung; Bibel = Lutherbibel 1912 (gemeinfrei, eBible.org deu1912, 66 Bücher ohne Apokryphen) mit 696.962 Wörtern, gezählt mit derselben Wortregel wie die Transkripte (scripts/bibel_woerter.py). n = 8.100 Transkripte, Stand 30. Okt. 2026.

### 19. „einfach“

*Jan · Zusammenhang · 0,75 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösen]_

Eine Frage an euch: Welches Wort fällt in den meisten Videos der Szene? Füllwörter wie „äh“ und „also“ zählen nicht.

[Klick] Das Lieblingswort der Szene ist „einfach“. Es fällt in 77 % aller Videos, bei wirklich jedem einzelnen Kanal. Das passt ja auch, im Grunde versprecht ihr alle dasselbe, nämlich etwas Kompliziertes zugänglich zu machen. Ob es dann wirklich einfach war, steht in den Kommentaren.

Dahinter liegt „natürlich“ mit 5.972 Videos, ganz knapp vor „mir“ mit 5.962. Die Szene ist sich ihrer Sache also sicher und erzählt dabei gern von sich selbst.

*Methode:* Wie im Kiosk („Marken-Wortschatz“ der Kanalseiten, analysis_channel.brandTokens): je Kanal die 40 Wörter, die in den meisten Videos fallen (ohne Füll- und Stoppwörter); Videos mit dem Wort über die 39 Kanäle summiert, geteilt durch alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Gegenprobe direkt aus den Transkripten in direct_share; rows_direct zählt die Wörter der Kiosk-Listen direkt in allen Transkripten (Platz 2 und 3 von dort). n = 8.100 Videos mit Transkript, Stand 30. Okt. 2026.

### 20. Tempo

*Jan · Zusammenhang · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Rangliste zeigen]_

Nächste Frage: Wie schnell wird geredet? Wer von euch redet am schnellsten, und wer am ruhigsten?

[Klick] Ganz oben in Grau steht Techpool mit 207 Wörtern pro Minute, der Schnellste der ganzen Szene, heute aber nicht hier. Blau seid ihr, orange sind die, um die es gleich geht. Die Mitte der Szene liegt bei 164. Gezählt haben wir die Wörter in den Untertiteln, geteilt durch die Zeit vom ersten bis zum letzten gesprochenen Wort, Musik vor dem ersten Wort zählt also nicht mit.

**[nur wenn Jan Pörtner da]** Knapp dahinter liegt Jan Pörtner mit 202 Wörtern pro Minute, damit ist er der Schnellste hier im Raum.

**Sonst:** Orange sind die, um die es in der Überschrift geht.

**[nur wenn Jan Pörtner, smartrev da]** Und jetzt kommt das, was uns am meisten Spaß gemacht hat: Stellt man Jan Pörtner bei YouTube eine Stufe langsamer, kommt er auf 151 Wörter pro Minute, das ist die Linie im Diagramm. Das ist immer noch schneller als smartrev mit 143. Jörg, nimm es als Kompliment, bei dir kommt man wenigstens mit.

**Sonst:** Und als Gedankenspiel: Selbst eine Stufe langsamer gestellt wäre Jan Pörtner noch schneller als 9 Kanäle der Szene.

*Methode:* Wie im Kiosk („Sprech-Signatur“): je Video Wörter (Buchstabenfolgen, Bindestrich-Wörter zählen einfach) geteilt durch die gesprochene Spanne vom Beginn des ersten bis zum Ende des letzten Untertitels; Videos mit mindestens 50 Wörtern, 30 Sekunden und 40 bis 400 Wörtern pro Minute; je Kanal der Mittelwert über alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Meist automatische Untertitel. n = 7.647 Videos, Stand 30. Okt. 2026. Der ruhigste Kanal der Szene ist Aber Einfach mit 108 Wörtern pro Minute.

### 21. Füllwörter

*Jan · Schaufenster · 1 Min.*

Hier darf gelacht werden. Jeder hat ein Wort, das er öfter sagt als der Rest der Szene, und die Balken zeigen, wie viel öfter. Verglichen haben wir dabei nur gleiche Untertitel, denn YouTube schreibt „äh“ und „ähm“ seit 2025 viel öfter aus als früher.

**[nur wenn verdrahtet da]** Stefan sagt „halt“, 4,7-mal so oft wie die Szene, und das in alten wie in neuen Videos.

**Sonst:** Oben steht in Orange, wer im Raum sein Füllwort am deutlichsten öfter sagt als die Szene.

**[nur wenn Jan Pörtner da]** Bei Jan Pörtner ist es „quasi“, 3,4-mal so oft.

**Sonst:** [nächste Zeile auf der Folie vorlesen]

**[nur wenn smartrev da]** Bei Jörg ist es „ja“, insgesamt rund 21.300-mal.

**Sonst:** [nächste Zeile auf der Folie vorlesen]

**[nur wenn haus:automation, simon42 da]** Matthias und Simon teilen sich „eben“, beide sagen es etwa 2,1-mal so oft wie die Szene.

**Sonst:** [nächste Zeile auf der Folie vorlesen]

Und noch etwas, das nicht auf der Folie steht: „letztendlich“ sagt zu 70 % Jan Pörtner, „letztlich“ zu 78 % smarterkram. Das ist im Grunde dasselbe Wort, die beiden haben es sich nur aufgeteilt.

Und das ist alles liebevoll gemeint, denn an den Füllwörtern merkt man eben, dass ihr frei redet und nichts vom Blatt ablest.

*Methode:* Zwölf Füllwörter (ja, so, mal, also, eben, halt, ähm, äh, quasi, wirklich, eigentlich, irgendwie) in allen Transkripten der 39 Kanäle (meist automatische Untertitel): Rate je 1.000 Wörter des Kanals geteilt durch die Rate aller 39 Kanäle; je Kanal das Wort mit dem höchsten Verhältnis bei mindestens 50 Nennungen. Weil YouTubes Untertitel für Uploads ab 2025 „äh“ und „ähm“ viel öfter ausschreiben, gibt es dieselbe Rechnung getrennt für Uploads bis 2024 und ab 2025 (by_regime); robust = das Wort im Zeitraum, in dem der Kanal mehr Wörter hat, holds_both = es ist auch im anderen Zeitraum vorn. Dazu „letztendlich“ und „letztlich“: Anteil des Kanals, der sie am häufigsten sagt. n = 17 Mio. Wörter, Stand 30. Okt. 2026. Rekord der Szene unter gleichen Untertiteln: Tech:Things mit „äh“, 6,6-mal so oft wie der Schnitt.

### 22. Längste Wörter

*Jan · Schaufenster · 0,75 Min.*

_[Wörter langsam vorlesen, das Publikum darf mitzählen]_

_[auf Klick: Rekord]_

Jetzt kommen die längsten Wörter, die ihr je gesagt habt, so wie YouTubes automatische Untertitel sie gehört haben. Die müssen wir natürlich vorlesen.

**[nur wenn T-Flow Smart Home da]** Bei T-Flow sind es die „bewegungsempfindlichkeitsmöglichkeiten“.

**Sonst:** [ein Wort von der Folie vorlesen]

**[nur wenn smarterkram da]** Bei smarterkram steht ausgerechnet „datenschutzvereinbarungsänderungen“, passender geht es für eine Datenkrake kaum.

**Sonst:** [ein weiteres Wort vorlesen]

**[nur wenn Jan Pörtner, Flotomation da]** Jan Pörtner und Flo haben übrigens dasselbe längste Wort, die „benachrichtigungseinstellungen“.

**Sonst:** [weiter zum Rekord]

[Klick] Und den Rekord unter allen Kiosk-Kanälen hält Spiel und Zeug mit 40 Buchstaben: „überwachungsverwaltungsdigitalfunktionen“.

**[nur wenn Spiel und Zeug da]** Andreas, wir sind ziemlich sicher, dass du das nicht in einem Atemzug gesagt hast, aber YouTube hat es so gehört.

**Sonst:** Ob das wirklich ein einziges Wort war, weiß nur die Spracherkennung.

*Methode:* Aus der Transkript-Auswertung je Video die zwölf längsten Wörter (analysis_video.longestWords, ab 12 Zeichen); je Kanal das längste ohne Bindestrich und ohne Ziffern, Schreibweise wie im automatischen Transkript (Hörfehler inklusive). Bei gleicher Länge alphabetisch. n = 7.937 Videos, Stand 30. Okt. 2026.

### 23. Wörter mit Besitzer

*Jan · Schaufenster · 0,75 Min.*

_[Raum kurz raten lassen, 5 s]_

_[auf Klick: Auflösung]_

Manche Wörter gehören einer einzigen Person. Ratet mal: Wer sagt „offenbar“? Wer sagt „Däumchen“? Und wer sagt nie „YAML“?

**[nur wenn Spiel und Zeug da]** [Klick] „Offenbar“ ist Andreas. Von 530-mal „offenbar“ in allen Transkripten sagst du 508.

**Sonst:** [Klick] „Offenbar“ sagt fast nur Spiel und Zeug: 508 von 530.

**[nur wenn smartrev da]** „Däumchen“ gehört Jörg, 287 von 293. Alle anderen sagen einfach Daumen.

**Sonst:** „Däumchen“ sagt fast nur smartrev, 287 von 293, alle anderen sagen einfach Daumen.

**[nur wenn Spiel und Zeug da]** Und „YAML“ hat Andreas in 1 Mio. gesprochenen Wörtern kein einziges Mal gesagt.

**Sonst:** Und „YAML“ hat Spiel und Zeug in 1 Mio. gesprochenen Wörtern kein einziges Mal gesagt.

**[nur wenn smarterkram da]** Am häufigsten sagt es hier im Raum Olli, 106-mal in 27 Videos.

**Sonst:** Wer es hier im Raum am häufigsten sagt, steht unter der Karte.

YouTube schreibt es übrigens meistens „Jammel“, 807-mal von 1.246.

*Methode:* Gesprochene Wörter aller Transkripte der 39 Kanäle (meist automatische Untertitel), je Kanal gezählt: „offenbar“, „Däumchen“ (dazu „Daumen“) und „YAML“ in allen Schreibweisen der automatischen Untertitel (yaml, yml, jammel, yammel, jamel, yamel, yumel, yummel, yamle, jaml; meist „Jammel“), je 100.000 Wörter des Kanals. Der Browser wählt den Besitzer unter den Anwesenden. Dazu weitere Wörter, die zur Hälfte oder mehr einem Kanal gehören. n = 17 Mio. Wörter, Stand 30. Okt. 2026.

### 24. KI

*Jan · Zusammenhang · 0,75 Min.*

Ein Wort hat in den letzten Jahren eine steile Karriere gemacht. 2021 fiel „KI“ in euren Videos ungefähr alle 122.000 Wörter, dieses Jahr alle 2.700. Bei allen 22 Kanälen, die genug Text für einen Vergleich haben, fällt es heute öfter als 2024.

**[nur wenn simon42 da]** Simon hat das früh kommen sehen. 26 Tage nach dem Start von ChatGPT hast du in einem Video gefragt, ob dein Kanal bald überflüssig wird. Nach unseren Zahlen können wir dich beruhigen: Seit Juni gingen 33 % aller neuen Abos der Szene an dich.

**Sonst:** simon42 hat sich 26 Tage nach dem Start von ChatGPT in einem Video gefragt, ob sein Kanal bald überflüssig wird. Die Antwort kennt ihr, den Kanal gibt es noch.

*Methode:* Gesprochenes „KI“ (frei stehend oder als Wortteil mit Bindestrich wie „KI-Assistent“) oder „künstliche Intelligenz“ in den Transkripten der 39 Kanäle (meist automatische Untertitel), je Veröffentlichungsjahr: Wörter je Nennung und Nennungen je 100.000 Wörter. Nicht gezählt: „ki.ka“ und andere „ki.“ mit Buchstaben dahinter (KiKa, Kurz-Links) und die Stellen, an denen die Untertitel das englische „key“ als „ki“ schreiben (nach create, cloud, api, secret, public, private, access, network, security, transport, product, pairing, master, admin, Lizenz, Unterstrich und vor keypad, moon, value, id). Kanalvergleich 2024 gegen das laufende Jahr für Kanäle mit mindestens 20.000 Wörtern in beiden Jahren. ChatGPT erschien am 30.11.2022. n = 17 Mio. Wörter, Stand 30. Okt. 2026. simon42s Video vom 26. Dezember 2022: „ChatGPT für Home Assistant nutzen - Ist mein Kanal bald überflüssig? 🙊“.

### 25. Wörter-Karte

*Jan · Schaufenster · 1,5 Min.*

_[ruhig reden, die Karte wirken lassen]_

_[Klick 1 bis 3: Saugroboter, Schloss, Lob, also einmal von unten nach oben über die Karte]_

Und jetzt kommt etwas fürs Auge, nämlich die ganze Szene als Karte. Jeder Punkt ist ein Wort, und je größer er ist, desto öfter fällt es. Wörter, die oft im selben Video vorkommen, ziehen sich an, und die Farben sind Gruppen, die der Algorithmus selbst gefunden hat.

Man kann sich darauf stundenlang verlaufen. Wir zoomen in die drei Ecken, die orange umrandet sind, und zwar von unten nach oben.

[Klick] Ganz unten liegt eine Insel mit eigenem Wortschatz, die Saugroboter. Da stehen Roborock, Dreame und Ecovacs, dazu wischen, saugen und Station. Wer einmal einen Saugroboter getestet hat, landet offenbar automatisch in dieser Gegend.

[Klick] Mitten auf der Karte liegt die Schloss-Insel mit Nuki, SwitchBot, Schlüssel und Haustür. Bei uns entscheidet über das Schloss ehrlich gesagt sowieso der Vermieter.

[Klick] Und ganz oben am Rand liegt die Lob-Ecke mit informativ, unterhaltsam, sympathisch und hilfreich. Wegen dieser Ecke machen wir eigentlich alle Videos, und falls ihr uns nachher Feedback geben wollt, die Wörter liegen ja schon bereit.

*Methode:* Fertiges Bild aus dem Wortnetz der Datenkrake vom 12. September 2026: Wörter aus Titeln, Untertiteln und Kommentaren aller damals beobachteten Kanäle, auch der im Kiosk ausgeblendeten. Lage = gemeinsames Vorkommen, Größe = Häufigkeit, Farbe = Gruppe. Deshalb nennen wir zur Karte keine Zahlen.

### 26. Ciao

*Jan · Zusammenhang · 0,75 Min.*

Und wie geht die Szene wieder? Mit Ciao oder Tschüss, in 49 % aller Videos, nur mit „Ciao“ in 40 %. Das Dankeschön kommt in 39 %, die berühmte Glocke nur in 9 %.

**[nur wenn Jan Pörtner da]** Jan Pörtner ist da der Musterschüler: Er sagt in 86 % seiner Videos Ciao und erinnert in 92 % an die Glocke.

**Sonst:** Rechts steht, wer sich hier im Raum am zuverlässigsten mit Ciao verabschiedet.

Gehört wird das Ciao allerdings kaum. YouTube zeigt unter dem Player, welche Stellen am häufigsten gesehen werden. Gemessen an der meistgesehenen Stelle jedes Videos, gemittelt über 1.288 Videos, stehen ganz am Ende nur noch 5,6 % der Spitze, das Ciao ist also vor allem für euch selbst. Was danach unter euren Videos passiert, zeigt euch Linus.

**[Übergabe an Linus]**

*Methode:* Abschied: die letzten rund 30 Wörter der Transkript-Auswertung (analysis_video.closer), Stichwortsuche ohne Groß- und Kleinschreibung; „Ciao“ allein (Zeile ciao_allein) und „Ciao oder Tschüss“ (Zeile ciao) getrennt gezählt; lange Videos der 39 Kanäle, Premieren mitgezählt, Livestreams über einer Stunde nicht; je Kanal ab 20 Videos. Kurve: YouTubes „Meistgesehen“-Werte (video_heatmap, 100 Abschnitte je Video), für jedes Video durch seinen höchsten Wert ab dem dritten Abschnitt geteilt und dann über alle langen Videos mit Kurve gemittelt; 100 % = der meistgesehene Moment eines Videos (die ersten zwei Abschnitte, der Videostart, können darüber liegen). Das ist kein Anteil der Zuschauer, sondern wie oft eine Stelle im Vergleich zur meistgesehenen Stelle desselben Videos angesehen wird. „Das Ciao hören“ = mittlerer Wert des letzten Abschnitts (end_vs_peak); end_vs_curve_peak bezieht stattdessen die gemittelte Kurve auf ihren höchsten Wert ab dem dritten Abschnitt. Ältere Werte: series und end_vs_max sind auf den Mittelwert des ersten Abschnitts bezogen. n = 5.361 lange Videos, Kurve aus 1.288 Videos, Stand 30. Okt. 2026.

**Danach** übernimmt Linus mit Folie 27 Kapitel: Kommentare: „Kapitel drei: die Kommentarspalten, also der Ort, an dem eure Videos weitergehen.“

## 04 Rhythmus · ab Folie 31

**Stichwort davor** (Linus, Folie – Top-Kommentar): „Jan erzählt euch jetzt, wann die Szene das alles eigentlich hochlädt.“ [Übergabe an Jan]

### 31. Kapitel: Rhythmus

*Jan · Kapitel · 0,25 Min.*

Kapitel vier: Rhythmus. Jedes der 13.900 Videos hat einen Zeitstempel auf die Sekunde, und damit kann man erstaunlich viel über eure Gewohnheiten sagen.

*Methode:* Veröffentlichungszeitpunkt (published_at) aller Videos der 39 Kanäle in Berliner Zeit, n = 13.899, Stand 30. Okt. 2026.

### 32. Sonntag

*Jan · Zusammenhang · 0,5 Min.*

Wann lädt die Szene hoch? Am liebsten sonntags, an einem Sonntag sind nämlich 2.244 lange Videos erschienen und an einem Montag nur 642.

**[nur wenn Jan Pörtner da]** Und einige von euch sind Uhrwerke: Jan Pörtner hat seit dem 1. Januar 2025 92 % seiner langen Videos an einem Sonntag veröffentlicht.

**Sonst:** Und einige von euch sind Uhrwerke, rechts steht, wer am verlässlichsten sonntags hochlädt.

Der vollste Termin seit letztem Jahr ist übrigens Samstag um 9 Uhr, da drängeln sich 16 Kanäle.

*Methode:* Lange Videos (ohne Shorts) der 39 Kanäle nach Wochentag der Veröffentlichung in Berliner Zeit, alle Jahre. Je Kanal der häufigste Wochentag seit 01.01.2025 (ab 15 langen Videos, bei Gleichstand der frühere Wochentag). Vollster Termin = Wochentag und volle Stunde seit 01.01.2025 mit den meisten langen Videos. n = 9.660 lange Videos, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026.

### 33. Uhrzeit

*Jan · Schaufenster · 0,75 Min.*

Und um welche Uhrzeit? Jeder Punkt ist die mittlere Upload-Uhrzeit eines Kanals in diesem Jahr.

**[nur wenn smarterkram da]** Olli lädt im Schnitt um 08:00 Uhr hoch, also noch vor dem ersten Kaffee.

**Sonst:** Oben steht, wer hier im Raum am frühesten hochlädt.

**[nur wenn T-Flow Smart Home da]** T-Flow ist dagegen die Nachteule, im Schnitt um 20:40 Uhr.

**Sonst:** Ganz unten sitzen die Nachteulen.

**[nur wenn simon42, Tristans Smartes Heim da]** Was nicht auf der Folie steht: Simon und Tristan veröffentlichen meistens zur vollen Stunde, in Minute null, 69 % und 66 % ihrer Uploads. Gezählt haben wir die Minute, auf die Sekunde genau sind es nur 36 % und 32 %.

**Sonst:** Manche von euch veröffentlichen fast immer zur vollen Stunde, ein ziemlich sicheres Zeichen für einen geplanten Upload.

**[nur wenn haus:automation da]** Bei Matthias passiert das fast nie, 2,7 %. Wir vermuten, da drückt noch jemand selbst auf den Knopf.

**Sonst:** Bei manchen passiert das fast nie, da drückt vermutlich noch jemand selbst auf den Knopf.

*Methode:* Alle Uploads (lange Videos und Shorts) des laufenden Jahres in Berliner Zeit, je Kanal ab 10 Uploads im Jahr (Kanäle darunter fehlen): zirkulärer Mittelwert der Uhrzeit (23:50 und 00:10 mitteln zu Mitternacht), Anteil zur vollen Stunde (on_hour_share: Minute null, beliebige Sekunde, ein Hinweis auf geplante Veröffentlichung; on_hour_exact_share: genau :00:00) und Anteil am Wochenende. Upload-Tag: wie im Kiosk der Rang jedes langen Videos nach Aufrufen innerhalb von Kanal und Jahr (Perzentil, ohne Livestreams), gemittelt je Wochentag; Spanne zwischen bestem und schlechtestem Wochentag. Die Aufrufzahlen älterer Videos sind zuletzt im Sommer gemessen, der Rang bleibt innerhalb eines Jahres trotzdem vergleichbar. n = 2.930 Uploads, 2026-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 34. Update-Rennen

*Jan · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Erste markieren, Auflösung]_

Jeden Monat kommt ein neues Home-Assistant-Update, und jeden Monat gibt es ein kleines Rennen: Wer hat sein Video dazu als Erster draußen? Die Folie zeigt für jeden Monat einen Strich je Kanal, und gleich wird markiert, wer jeweils vorn war. Wer von euch gewinnt das meistens?

**[nur wenn Smartzeug da]** [Klick] Es ist Ugur. Smartzeug ist beim Update meistens zuerst online, [Zahl aus der Überschrift vorlesen], und zwar meist schon in der Beta-Woche, bevor das Update offiziell draußen ist. Beta-Videos zählen hier mit.

**Sonst:** [Klick] [Überschrift vorlesen: wer hier im Raum beim Update meistens zuerst online ist] Beta-Videos zählen hier mit.

**[nur wenn smartrev, Smartzeug da]** Jörg ist der ewige Herausforderer, und rechts steht das knappste Rennen, da ging es um Minuten.

**Sonst:** Rechts steht das knappste Rennen, da ging es um Minuten.

Selbst gegen alle 39 Kanäle gewinnt Smartzeug übrigens noch 31-mal. Gezählt haben wir nur Videos mit der Versionsnummer im Titel, wer sein Update-Video anders nennt, läuft außer Konkurrenz.

*Methode:* Release-Video = Titel mit einer Home-Assistant-Versionsnummer 20JJ.M (2018 bis 2026) und „Home Assistant“, „HA“ oder „#homeassistant“, Shorts eingeschlossen, 39 Kanäle. Je Version und Kanal das erste solche Video mit Zeitpunkt (UTC); der Browser kürt den Ersten unter den Anwesenden. Gezählt werden nur Versionen, bei denen mindestens zwei der verglichenen Kanäle ein Video haben. Videos mehr als zehn Tage vor dem Ersten des Release-Monats zählen nicht (sie meinen eine ältere Version). Ein Release-Video ohne Versionsnummer im Titel ist unsichtbar. n = 282 Release-Videos zu 55 Versionen, 2021-12-10 – 2026-10-30, Stand 30. Okt. 2026. Zählt man erst ab dem offiziellen Release-Tag, gewinnt smartrev öfter als Smartzeug.

### 35. Wochenserie

*Jan · Schaufenster · 0,5 Min.*

_[nur wenn Spiel und Zeug da: zu Andreas schauen]_

**[nur wenn simon42, Spiel und Zeug da]** Simon hat seit 158 Wochen keine einzige Woche ohne Upload. Den Rekord im Raum hält trotzdem Andreas mit 164 Wochen am Stück. Wenn Simon so weitermacht, fällt der Rekord aber noch vor Weihnachten.

**Sonst:** Die Überschrift nennt die längste Serie im Raum: Wochen am Stück mit mindestens einem Upload, Shorts zählen mit.

**[nur wenn Spiel und Zeug da]** Und Andreas, seit Anfang letzten Jahres hast du an 92 von 95 Samstagen ein neues Video gebracht, auch am Tag des ersten Gastspiels, pünktlich um 09:00:27 Uhr. Heute ist übrigens Samstag.

**Sonst:** Spiel und Zeug lädt übrigens seit Anfang letzten Jahres fast jeden Samstag ein neues Video hoch.

*Methode:* Wochen am Stück mit mindestens einem Upload (Shorts zählen mit, Wochen ab Montag in Berliner Zeit, nur heute öffentliche Videos), je Kanal die längste Serie (bei zwei gleich langen die jüngere) und die laufende (bis zur Woche des Snapshots); dazu nur lange Videos. Spiel und Zeug: Samstage ab 04.01.2025 bis zum letzten Samstag vor dem Snapshot mit einem langen Video, davon zwischen 9:00 und 9:04 Uhr. n = 39 Kanäle, Stand 30. Okt. 2026.

### 36. Gleichzeitig

*Jan · Schaufenster · 0,5 Min.*

Manchmal ist die Szene erstaunlich synchron. An diesem Tag gingen innerhalb von 44 Sekunden 10 Kanäle online. Das war der gemeinsame Community-Showcase, bei dem sich die deutschsprachigen Home-Assistant-Kanäle gegenseitig vorgestellt haben, deshalb heißt die Hälfte der Videos auch gleich.

Einige von euch waren dabei und haben die Uhrzeit fast auf die Sekunde gehalten. So pünktlich waren wir mit unserem eigenen Kanal übrigens nie.

*Methode:* Lange Videos der 39 Kanäle, die am 09.09.2024 zwischen 17:00:00 und 17:01:59 Uhr Berliner Zeit erschienen sind, auf die Sekunde (published_at). n = 10 Kanäle, 2024-09-09 – 2024-09-09, Stand 30. Okt. 2026.

### 37. Weihnachten

*Jan · Schaufenster · 0,5 Min.*

Und zum Schluss des Kapitels ein Blick in den Kalender. Das typische Weihnachtsvideo der Szene kommt seit Jahren um dieselbe Zeit, letzte Saison lag der Median am 12. Dezember 2025.

**[nur wenn T-Flow Smart Home, Flotomation da]** Die Ausreißer sitzen hier im Raum: Bei T-Flow stand Weihnachten schon am 18. September 2025 vor der Tür, und bei Flo war am 19. Januar 2026 noch frohe Weihnachten.

**Sonst:** Die Ausreißer liegen weit draußen: Der früheste Weihnachtstitel kam schon im September, der späteste Weihnachtsgruß erst im Januar.

Für diese Saison zählt die Datenkrake bisher 0 Weihnachtstitel, ihr habt also noch Zeit. Und damit das Weihnachtsvideo dann auch jemand anklickt, übernimmt jetzt Linus.

**[Übergabe an Linus]**

*Methode:* Weihnachtstitel = „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“ in irgendeiner Titelversion, die wir gesehen haben (video_titles und heutiger Titel), 39 Kanäle, Berliner Datum; Saison = 1. August bis Ende Februar. Median = mittlerer Tag der Weihnachtstitel ab August je Saison. Black Friday = „Black Friday“, „Black Week“ oder „Cyber Monday“ im Titel, je Jahr. Die Überschrift nimmt den mittleren der Saison-Mediane. n = 140 Videos, 2019-08-01 – 2026-10-30, Stand 30. Okt. 2026. Für Nachfragen: „Black Friday“ stand 2023 in 0 Titeln, 2024 in 21 und 2025 in 12.

**Danach** übernimmt Linus mit Folie 38 Kapitel Thumbnails & Titel: „Kapitel fünf: das Schaufenster, also Thumbnails und Titel.“

## 06 Geld & Produkte · ab Folie 44

**Stichwort davor** (Linus, Folie 43 Titelwörter mit Besitzer): „Bleibt die Frage, womit ihr das alles bezahlt, und die stellt Jan.“ [Übergabe an Jan]

### 44. Kapitel: Geld & Produkte

*Jan · Kapitel · 0,25 Min.*

Kapitel sechs: Geld. Sponsoring zahlt bei vielen von euch die Miete, und genau so entspannt schauen wir es uns an. Wir selbst haben damit keinerlei Erfahrung, dazu am Ende mehr.

*Methode:* Amazon-Links in der aktuellen Beschreibung von 9.628 langen Videos, Rabattcodes in allen gespeicherten Beschreibungsfassungen, Sponsor-Ansagen in den Untertiteln; Einzelheiten auf den nächsten Folien. Stand 30. Okt. 2026.

### 45. Werbung und Abo-Bitte

*Jan · Zusammenhang · 0,75 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung zeigen]_

Eine Frage, die ihr euch bei jedem Video stellt: Wo kommt der Sponsor hin, und wo die Bitte ums Abo? Wir haben in euren Untertiteln nach den typischen Sätzen gesucht. Was schätzt ihr?

[Klick] Der Sponsor kommt nach vorn: 86 % der Ansagen fallen in die erste Hälfte, im letzten Viertel liegen gerade mal 4 %.

Die Bitte ums Abo gehört dagegen in den Abspann, 64 % davon kommen im letzten Viertel. Abgesprochen hat das vermutlich niemand, trotzdem machen es fast alle so.

*Methode:* Gesprochene Stichworte in den Transkripten langer Videos (ohne Shorts, ohne Livestreams und Premieren ab einer Stunde), je Video die erste Fundstelle als Anteil der Laufzeit. Sponsor-Ansage = „dieses Video wird unterstützt von“, „Sponsor des heutigen Videos“, „heutiger Partner“, „gesponsert von“, „kommen wir zum Sponsor“ und Ähnliches, ohne „nicht gesponsert“; Abo-Bitte = „abonnieren“, „Glocke“, „Daumen nach oben“, „ein Like“ und Ähnliches. Fenster: eine Untertitelzeile und die nächste. Die Sponsor-Liste findet nur angesagte Werbung und nicht jeden Werbeblock; die Zahlen sagen also, wo die Ansage kommt, nicht wie oft es Werbung gibt. n = 5.359 lange Videos mit Transkript von 38 Kanälen, davon 194 mit Sponsor-Ansage und 3.986 mit Abo-Bitte; 2011-11-04 – 2026-10-30, Stand 30. Okt. 2026. Ohne Spiel und Zeug, den Kanal mit den meisten Ansagen, liegen 5,2 % der Sponsor-Ansagen im letzten Viertel.

### 46. Aqara-Welle

*Jan · Zusammenhang · 0,75 Min.*

_[auf die blauen Punkte zeigen: die sind heute hier]_

Jetzt zu den Marken. Anfang Oktober waren die Prime Deal Days, und Aqara hatte offenbar früh gebucht: In 71 Stunden hatten 9 der 39 Kanäle ein Video mit Aqara-Code oder Werbehinweis. Die blauen Punkte sitzen heute hier.

Keine andere Marke kam je auf mehr als 4 Kanäle in einer Woche. Ein paar von euch sehen hier vermutlich zum ersten Mal, wer am selben Wochenende denselben Partner hatte.

*Methode:* Eine Marke zählt in einem Video, wenn eine Zeile der Beschreibung (irgendeine gespeicherte Fassung) sie nennt und einen Rabattcode oder einen Werbehinweis trägt („Werbung“, „Sponsor“, „Kooperation“, „unterstützt von“ …; reine Affiliate-Linklisten zählen nicht), oder wenn sie im Transkript höchstens 20 Sekunden neben „Sponsor“, „Werbung“, „unterstützt von“, „mit meinem Code“ und Ähnlichem fällt. Eine feste Markenliste, 39 Kanäle. Welle = die meisten verschiedenen Kanäle einer Marke innerhalb von 72 Stunden; zum Vergleich die breiteste Woche jeder anderen Marke. Ohne LLM-Daten. Uploads vom 4. Oktober 2026 bis 7. Oktober 2026, jedes Video von Hand gelesen; die nächstbreiteste Welle hatte SwitchBot im Oktober 2024. Reine Amazon-Linklisten zählen nicht. n = 603 Videos mit einer der 54 Marken, 2016-01-31 – 2026-10-30, Stand 30. Okt. 2026.

### 47. Akara

*Jan · Schaufenster · 0,75 Min.*

_[Raum raten lassen, 5 s]_

_[auf Klick: die Marken]_

Bleiben wir bei Aqara. Das hier sind vier Wörter aus euren automatischen Untertiteln. Welche Marken sind das?

[Klick] Akara ist Aqara: Von 2.229 Nennungen sind nur 24 richtig geschrieben. Aus Dreame wird Dreamy, aus Narwal Naval. Fairerweise sagen die meisten von uns auch „Akara“.

**[nur wenn Spiel und Zeug da]** Andreas, bei dir ist es noch schöner. sevDesk, das du seit Januar 2020 ansagst, steht in deinen Untertiteln in 27 Schreibweisen, von „das Heft ist“ bis „Tesco seine Web“, und in keinem einzigen Video richtig.

**Sonst:** Den Rekord hält sevDesk bei Spiel und Zeug: seit Januar 2020 in 27 Schreibweisen, von „das Heft ist“ bis „Tesco seine Web“, und in keinem einzigen Video richtig.

*Methode:* Markennamen in YouTubes automatischen Untertiteln (nicht übersetzt) der 39 Kanäle, gezählt im ganzen Text eines Videos. Richtig = so geschrieben wie vom Hersteller (auch getrennt); falsch = eine von Hand ausgewählte Verhörung („Akara“, „Dreamy“, „Naval“, „Switchboard“ …), gefunden über Lautähnlichkeit in Videos, deren Beschreibung die Marke nennt, und im Zusammenhang gelesen. Die Liste der Verhörungen ist eine Untergrenze. sevDesk: von Hand gesammelte Schreibweisen in den Videos mit sevDesk in der Beschreibung. n = 7.647 Videos mit automatischen Untertiteln, 2011-11-04 – 2026-10-30, Stand 30. Okt. 2026. sevDesk: 76 Nennungen in 24 Videos, richtig geschrieben in 0 Transkripten.

### 48. Ein Gerät

*Jan · Schaufenster · 0,75 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: die Zahlen]_

Jetzt die Produkte. Welches dieser vier Geräte stand bei den meisten Kanälen im Titel: der Präsenzmelder, die Kamera, das Schloss oder das NAS?

[Klick] Gleichstand: Aqaras FP2 und das UGREEN DXP4800 Plus stehen bei je 11 von 39 Kanälen im Titel. Dass ausgerechnet ein NAS hier vorn liegt, hätten wir auch nicht gedacht.

Der FP2 ist schon seit Juli 2022 dabei, das NAS erst seit Mai 2024.

*Methode:* Einzelgeräte im Titel: ein Kanal zählt, wenn das genaue Modell in irgendeiner Titelfassung eines seiner Videos steht (A/B-Titel und Shorts eingeschlossen, Groß- und Kleinschreibung und Sonderzeichen egal). Nur das genaue Modell: kein DXP4800 Pro oder GT, kein Lock Ultra Max, kein Nuki Smart Lock Ultra. Produktfamilien (Raspberry Pi, FRITZ!Box, ESP32) zählen nicht. Eine Suche über alle Wortfolgen mit Ziffer in den Titeln fand kein Einzelgerät bei mehr Kanälen. n = 14.862 Videos, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026. Ohne Shorts liegt der FP2 mit 11 Kanälen vor dem NAS mit 10.

### 49. Links

*Jan · Zusammenhang · 0,75 Min.*

_[bei „Rekord“ auf die Karte rechts zeigen]_

Wo wir schon bei Geräten sind: Die meisten davon verlinkt ihr in der Beschreibung. Dort stehen 132.000 Links, und wir haben nachgeschaut, wohin sie führen. 38 % gehen zu Amazon, und ungefähr genauso viele, 40 %, zu euch selbst, also zu euren Websites, Social-Media-Profilen und Unterstützer-Seiten.

Andere Partnerprogramme als Amazon kommen zusammen auf 0,8 %. Bei 7 % der Links sehen wir nur einen eigenen Kurzlink und nicht, wohin er führt.

Eine typische Beschreibung hat 12 Links. Den Rekord hält Jan Pörtner mit 79 Links in einer einzigen Beschreibung, 40 davon zu Amazon. Bei 4.988 Zeichen ist das alle 63 Zeichen ein Link.

*Methode:* Alle Links (http/https) in der aktuellen Beschreibung langer Videos der 39 Kanäle, jeder Link einzeln gezählt, auch wenn er als Vorlage in vielen Beschreibungen steht. Einteilung nach Adresse über eine Handliste: Amazon (amzn.to, amazon.*, link.amazon und Ähnliches), andere Partnerprogramme (AliExpress-, eBay-, Awin-, Tradedoubler-Links …), eigene Seiten der Creator (Blog, Forum, Podcast), eigene Kurzlinks, deren Ziel wir nicht sehen (jp-ho.me, zeug.cool, haus-auto.com …), Social Media, YouTube-Videos und Playlists, Unterstützen und eigene Produkte (Patreon, PayPal, Kanalmitgliedschaft, Merch, Kurse), Wissen (GitHub, Home-Assistant-Doku, Foren), Hersteller und Shops, fremde Kurzlinks (bit.ly …), Rest. n = 9.628 lange Videos, 131.693 Links, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026. Rekord: „Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 | Jans Netzwerk News #3“ vom 23. November 2025; Platz zwei hat 76 Links.

### 50. Rabattcodes

*Jan · Schaufenster · 1 Min.*

_[Raum raten lassen, 5 s]_

_[Klick 1: Auflösung]_

_[Klick 2: die Ausnahmen]_

_[Klick 3: unsere Kachel]_

Neben den Links stehen oft Codes. Hier seht ihr eure eigenen, und fast alle haben hinten eine Zahl. Was bedeutet die?

[Klick] Die Zahl ist der Rabatt: Steht ein Prozentsatz daneben, passt er bei 59 von 68 Codes genau.

**[nur wenn simon42 da]** Den großzügigsten Code hat Simon: 87 Prozent auf einen Cloud-Speicher-Tarif bei Internxt.

**Sonst:** Den großzügigsten Code hat simon42: 87 Prozent auf einen Cloud-Speicher-Tarif bei Internxt.

[Klick] Und wo passt die Zahl nicht? Das sind nur 9 Codes. Bei Spiel und Zeug steht die Jahreszahl im Code, SUZ2024 bis SUZ2026, und bei SIMON42 ist die 42 einfach der Kanalname, ausgerechnet beim Rekord-Code. Bei SPIELDH2300 steckt die Modellnummer des NAS drin.

[Klick] Und unser eigener Code? Da steht, wie bei Home Assistant, „Unbekannt“. In unserer Beschreibung steht stattdessen „Alle Stecker selbst gekauft, keinerlei Werbung.“, und bei 103 Abos hat auch noch keine Firma nachgefragt.

Wie wir überhaupt zu diesen 103 Abos gekommen sind, erzählen wir jetzt zu zweit.

**[Übergabe an beide]**

*Methode:* Rabattcodes in allen gespeicherten Fassungen der Videobeschreibungen (seit Mai 2026 gelesen). Code = das Wort nach „Code“, „Rabattcode“, „Gutscheincode“ und Ähnlichem (oder vor „als Code“), Links vorher entfernt; es zählt, wenn es eine Ziffer enthält, in Großbuchstaben steht oder den Namen des Kanals enthält. Prozentsatz = die Zahl mit „%“ oder „Prozent“, die in derselben Zeile am nächsten am Code steht (bei „bis zu 30 % + zusätzliche 5 % mit dem Code …“ also die 5). Regelbasiert, nicht jeder Code von Hand geprüft. Amazon-Link = Link auf amzn.to, amazon.*, link.amazon, amzlink.to oder amzn.eu in der aktuellen Beschreibung. 481 Codes von 29 Kanälen in 976 Videos; 5 oder 10 Prozent bei 53 % der 294 Kombinationen aus Kanal, Code und Prozentsatz. Rekord: SIMON42, 6 Videos vom 18. Februar 2026 bis 13. September 2026. n = 12.854 Videos mit gespeicherter Beschreibung, Stand 30. Okt. 2026.

### 51. Selbstexperiment

*Linus & Jan · Schaufenster · 1,5 Min.*

_[Wer spricht, steht am Absatzanfang]_

_[Willkommens-Kommentare stehen nur auf der Folie, wenn das Prod-Aggregat da ist; sonst den letzten Absatz weglassen]_

[Linus] Aus der Datenkrake heraus haben wir einen eigenen Kanal gegründet: FERNBEDIENT, Smart Home auf eigener Hardware, ohne fremde Cloud.

[Jan] Rausgekommen sind dabei 2 Videos und 10 Shorts, hochgeladen an genau 2 Freitagen, dem 24. Juli 2026 und dem 7. August 2026. Online sind davon noch 2 Videos und 7 Shorts. Zusammen hatten sie mindestens 8.900 Aufrufe, 89 % davon über die Shorts.

[Linus] Allein für das erste Video haben wir 4 Titel und 4 Thumbnails getestet, ganz wie die Großen. Das Video stand zuletzt bei 725 Aufrufen, über den Gewinnertitel hat also eine sehr kleine Jury entschieden.

[Jan] Und dann war erst mal Funkstille. Die Zahl rechts zählt seit unserem letzten Upload am 7. August 2026 jeden Tag weiter.

[Linus] Gelernt haben wir vor allem, dass YouTube anstrengend ist. Wir haben eine Datenkrake gebaut, die frische Videos alle 5 Minuten anschaut, und selbst schaffen wir kein Video im Quartal. Deshalb großen Respekt an alle hier im Raum, die das Woche für Woche machen.

[Jan] [Nur wenn rechts Willkommens-Kommentare stehen:] Gefreut haben uns eure Kommentare unter unseren Videos, ein paar von euch haben uns in der Szene begrüßt. [Zitate vorlesen] Danke dafür.

*Methode:* Unser eigener Kanal FERNBEDIENT: Videoliste, Aufrufe = höchste gemessene Zahl je Video mit dem Tag dieser Messung (views_measured; die langen Videos werden seltener abgefragt, die Summe ist eine Untergrenze), summiert; A/B-Tests des ersten langen Videos = gesehene Titel (video_titles) und Thumbnails (thumbnails); Abos wie bei allen Kanälen (Tagesmaximum). „Weg“ (gone) = ein Video, das die Datenkrake seit mehr als 30 Tagen vor dem Snapshot nirgends mehr gesehen hat (keine Messung, kein Titel, kein Thumbnail), vermutlich gelöscht oder privat. Die Tage seit dem letzten Upload rechnet die Folie aus dem Datum. Willkommens-Kommentare von Creator-Accounts der 39 Kanäle kommen aus der privaten Kommentartabelle (Prod-Aggregat). n = 12 Videos, Aufrufe gemessen 24. September 2026 bis 30. Oktober 2026, Stand 30. Okt. 2026.

### 52. Wachstums-Champion

*Linus & Jan · Zusammenhang · 1,5 Min.*

_[auf Klick: „relativ“ am Ende der Überschrift und der Vergleich rechts]_

_[Die Abo-Karte rechts ist live; ohne Netz zeigt sie den Snapshot mit Zeitstempel]_

[Jan] Beim Wachstum liegen wir dafür ganz vorn: Laut Kiosk-Rangliste sind wir der am schnellsten wachsende Kanal der Szene, hochgerechnet plus 135 % im Monat. Das klingt gut, bis man sieht, dass wir bei 3 Abos angefangen haben.

[Linus] Vor dem ersten Video hatten wir 24 Abos, kurz danach 86. Das nächste Video hat dann kaum noch etwas bewegt, heute stehen wir bei 103. Das letzte neue Abo kam am 18. Oktober 2026, danke an die Person, wer immer das war.

**[nur wenn simon42, Spiel und Zeug da]** [Jan] [Klick] Wobei das natürlich nur relativ gilt. Unsere 100 neuen Abos holt simon42 im Schnitt in 4,8 Stunden und Spiel und Zeug in 25, also ungefähr an einem Tag.

**Sonst:** [Jan] [Klick] Wobei das natürlich nur relativ gilt. Rechts steht, wie lange die Schnellsten hier im Raum für unsere 100 Abos brauchen, und da geht es um Stunden und nicht um Monate.

[Linus] Und die Kiosk-Rangliste hält uns sogar für den fleißigsten Kanal der Szene, mit 5,5 Uploads pro Woche. Gezählt hat sie eben nur die 2 Freitage, an denen wir hochgeladen haben.

[Jan] Rechts läuft unsere Abozahl übrigens live mit. Sie bewegt sich selten, aber wer uns jetzt abonniert, kann seine Tat ein paar Minuten später hier auf der Folie sehen.

**[Übergabe an Jan]**

*Methode:* Abo-Verlauf FERNBEDIENT (höchster angezeigter Wert je Tag, unter 1.000 genau). „Wer wächst am schnellsten?“ wie im Kiosk: letzter Wert je Berliner Tag über die ganze Erfassung, Wachstum je 30 Tage = (letzter / erster Wert) hoch (30 / Tage) minus 1, Kanäle mit mindestens vier Messtagen und sieben Tagen Abstand. Vergleich: Abo-Zuwachs aller Kanäle im selben Zeitraum wie unserer (erster bis letzter Messtag von FERNBEDIENT), umgerechnet auf die Zeit, die sie für unseren Zuwachs brauchen. Uploads pro Woche wie im Kiosk: (Uploads − 1) / Wochen zwischen erstem und letztem Upload. n = 118 Messtage, 2026-06-28 – 2026-10-30, Stand 30. Okt. 2026.

### 53. Hof

*Jan · Schaufenster · 0,75 Min.*

_[zu Andreas schauen]_

_[auf Klick: neuer Logbuch-Eintrag „Dieser Vortrag“, Lacher abwarten]_

_[Ist niemand aus der Liste da, wird die Live-Folie übersprungen: dann direkt zum Danke, beide]_

Bleibt noch das Gastspiel, in der Szene längst ein Begriff: Es kam schon in 26 Videos von 5 Kanälen vor. Im Podcast von smarterkram und T-Flow hieß es sogar, das sei neben der IFA so das größte Smart-Home-Event Deutschlands.

**[nur wenn Spiel und Zeug da]** 17 davon sind von dir, Andreas.

**Sonst:** 17 davon sind von Spiel und Zeug selbst.

Und weil wir auf einem Hof sind: Hühner kommen in 29 Videos vor. Das Wort Traktor fällt 17-mal, echt sind davon 3, der Rest sind meistens Schaltaktoren, die YouTube falsch verstanden hat.

[Klick] Und die Talks vom ersten Gastspiel in Düsseldorf gingen 271 Tage später online. Unten im Logbuch steht, wann ihr diesen Vortrag demnach erwarten könnt.

**[nur wenn Spiel und Zeug da]** Andreas, das ist liebevoll gemeint, wir warten gern.

**Sonst:** Das ist liebevoll gemeint, wir warten gern.

[Nur wenn die Live-Folie kommt:] Eine Live-Zahl hat Linus noch.

**[Übergabe an Linus]**

*Methode:* „Gastspiel“ in einer Titelversion, einer Beschreibung oder im Transkript (automatische Untertitel) der 39 Kanäle, ein Video zählt einmal; ein Treffer von 2021 ohne Bezug zum Event („halte das Gastspiel an“) ist ausgenommen. Kommentare zählen nicht (die Begriffs-Trends im Kiosk zählen sie mit). „Traktor“ im Transkript mit Handbewertung jedes Treffers (echt, verhörter „Aktor“, „Extraktor“, unklar); neue, unbewertete Treffer stehen in traktor_unlabelled. Hühner = „Hühner…“ (auch Hühnerstall, Hühnerklappe) in Titel, Beschreibung oder Transkript. n = 26 Videos, Stand 30. Okt. 2026.

**Danach** übernimmt Linus mit Folie 54 Live: Aufrufe im Raum: „Während wir hier geredet haben, ist da draußen einiges passiert.“

## Danke + Fragen · ab Folie 55

**Stichwort davor** (Linus, Folie 54 Live: Aufrufe im Raum): „Und damit kommen wir zum Schluss.“ [Übergabe an beide]

### 55. Danke

*Linus & Jan · Titel · 0,75 Min.*

_[Klick 1: Der Assist-Dialog „Datenkrake“ geht auf, mit der Frage nach dem nächsten FERNBEDIENT-Video. Klick 2 bis 4 bringen je eine Nachricht, die älteren rutschen nach oben.]_

[Jan] „Danke“ ist das häufigste Gefühl in euren Kommentarspalten, 117.000-mal, eure eigenen Antworten eingerechnet, und heute Abend ist es ehrlich gesagt auch unseres.

[Linus] Also geben wir es zurück, und zwar an alle Creator hier im Raum und überhaupt an alle, die erklären, antworten, herzen und hochladen, und natürlich an die Community, die das alles kommentiert.

**[nur wenn Spiel und Zeug da]** [Jan] [zu Andreas schauen] Und ganz besonders an Andreas und Spiel und Zeug fürs Gastgeben.

**Sonst:** [Jan] Und ganz besonders an Spiel und Zeug fürs Gastgeben.

[Linus] [Klick] [lesen lassen] [Klick] [Lacher abwarten] [Klick] [Klick] Fragen gern jetzt, oder nachher bei einem Getränk. Und wer selbst in den Daten stöbern will, findet die offenen Daten unter open.datenkrake.gastspiel.rath.li.

*Methode:* Absichten laut Kommentar-Auswertung der Kanäle (analysis_comments_channel.intentsTotal, Schlagwortsuche: gezählt werden Treffer, ein Kommentar kann mehrere haben), über die 39 Kanäle summiert; Antworten der Creator zählen mit. Korrektur = Formulierungen wie „stimmt nicht“, „kleiner Fehler“, „kleine Korrektur“. n = 614.539 Kommentare, Stand 30. Okt. 2026. Die offenen Daten der Datenkrake (ohne Kommentare) liegen unter open.datenkrake.gastspiel.rath.li.

**Ende des Vortrags.**
