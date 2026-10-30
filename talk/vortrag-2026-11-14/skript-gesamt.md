# Skript gesamt

YouTube Mining · Gastspiel, 14. Nov. 2026 · Linus & Jan. Daten: 30. Okt. 2026. Erzeugt 30. Okt. 2026, 06:26 Uhr aus deck/data/notizen.json; Anwesenheit laut data/anwesend.json (15 von 39 Kanälen).

Absätze mit **[nur wenn … da]** gelten nur, wenn die Person im Raum ist; sonst gilt der Satz unter **Sonst:**.

## Start · Jan, Linus · 4,75 Min.

### 1. Titel

*Jan · Titel · 0,5 Min.*

_[Licht im Saal noch an, warten, bis es ruhig ist]_

Guten Abend! Wow, ganz schön voll hier. Wir begrüßen euch ganz herzlich zu unserem Talk „YouTube Mining – Die deutschsprachige Smart-Home-YouTube-Landschaft im Detail“.

Schön, dass ihr nach dem langen Tag auf dem Hof noch Energie für Statistik habt. Bei einigen Folien dürft ihr mitraten, und für ein paar von euch wird es heute persönlich.

*Methode:* Erster gespeicherter Messwert (video_stats und channel_stats) bis zum Stand des Snapshots; die Tage bis zum Vortrag rechnet die Folie selbst aus dem Startdatum. Erster Messwert am 25. Mai 2026, Stand der Daten 30. Okt. 2026.

### 2. Wer?

*Jan · Titel · 0,5 Min.*

Kurz zu uns, wer sind wir eigentlich? Der eine oder die andere kennt uns vielleicht. Wir sind Linus und Jan und hängen leider viel zu regelmäßig im Discord von Andreas ab.

Unser Status auf der Folie ist übrigens ehrlich: Linus ist zu Hause, ich bin im Discord. Shoutout an Andreas’ Discord, es ist nett dort, kommt gern mal vorbei.

*Methode:* Keine Zahlen auf dieser Folie. Alle Zahlen im Vortrag: 39 Kiosk-Kanäle, Stand 30. Okt. 2026.

### 3. Was?

*Jan · Schaufenster · 1 Min.*

So, worum geht es hier eigentlich? Sicher haben viele von euch unseren Stand zur Datenkrake gesehen und hoffentlich auch fleißig betoucht. Aber was steckt dahinter? Wir haben die deutschsprachige Smart-Home-YouTube-Landschaft gevorratsdatenspeichert, und zwar so ziemlich alles an Metadaten, was ihr euch vorstellen könnt.

Heute schauen wir auf die 39 Kanäle, die auch im Kiosk freigegeben sind. Zusammen haben sie 1,8 Mio. Abonnenten, nicht bereinigt, wer mehrere Kanäle abonniert hat, zählt also mehrfach. Dazu kommen 13.900 Videos, 332 Mio. Aufrufe, 614.000 Kommentare und 2.700 Stunden Videomaterial.

Diese Daten haben wir uns angesehen, gegeneinander gehalten, Charts erstellt, verglichen, gestaunt und gelacht. Und einiges aus diesem gewaltigen Datensatz möchten wir gern mit euch teilen.

*Methode:* 39 Kiosk-Kanäle. Abos: Summe der angezeigten Abozahlen am letzten Messtag (nicht bereinigt, dieselbe Person zählt mehrfach, von YouTube gerundet). Videos: alle Videos der Videolisten. Aufrufe: Summe der höchsten gemessenen Aufrufzahl je Video (ältere Videos zuletzt im Sommer gemessen, also eher zu niedrig). Kommentare: alle gesammelten Kommentare samt Antworten. Stunden: Summe der Videolängen (Shorts meist ohne Länge). n = 39 Kanäle, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026.

### 4. Warum?

*Jan · Schaufenster · 0,75 Min.*

_[auf Klick: Untertitel „– oder: Wir verbringen einfach zu viel Zeit miteinander“]_

Doch bevor wir in die Daten eintauchen, stellt sich vielleicht der eine oder die andere die Frage: Warum das Ganze? Nun ja, selbstverständlich gibt es eine Geschichte dahinter. Das Logbuch erzählt sie in Kurzform: Am 25. Mai 2026 hat die Datenkrake zum ersten Mal nachgeschaut, bei 12 Kanälen. Dann kam Kanal um Kanal dazu, eine KI-Auswertung, Heatmaps und Werbeabschnitte, und heute sind es 39 Kanäle.

Aber für diesen Talk muss reichen: Es ist das Zwischenergebnis fortwährender Eskalation.

[Klick] Oder: Wir verbringen einfach zu viel Zeit miteinander.

**[Übergabe an Linus]**

*Methode:* Projektgeschichte aus den Zeitstempeln der Tabellen: erster Messwert je Tabelle (Berliner Datum) und die Tage, an denen Kanäle zum ersten Mal gemessen wurden (nur die 39 Kiosk-Kanäle). Stand 30. Okt. 2026.

### 5. Wie?

*Linus · Zusammenhang · 1,25 Min.*

_[Die Karte rechts zählt live die neuen Messwerte seit Vortragsbeginn; ohne Netz zeigt sie den Wochenschnitt mit Zeitstempel]_

_[Wirkt der Zähler träge, ist das normal: Die Datenkrake schreibt nicht jede Stunde gleich viel]_

Kurz zur Technik, damit ihr wisst, woher die Zahlen kommen. Die Datenkrake fragt YouTube anonym ab, also genau die Daten, die jeder im Browser sieht. Frische Videos schaut sie sich alle 5 Minuten an, ältere seltener. Gespeichert wird alles Öffentliche: Titel, Thumbnails, Aufrufe, Kommentare, Transkripte, und jede nachträgliche Änderung.

Seit dem 25. Mai 2026 sind rund 4 Mio. Messwerte zusammengekommen, im Schnitt alle 3,4 Sekunden einer. Dabei haben wir 635 Videos ab der ersten Minute nach dem Upload begleitet, und wir haben 8.097 Transkripte mit 17 Mio. gesprochenen Wörtern.

Dahinter stecken Node, TypeScript und PostgreSQL, vorne die Kioske am Stand. Und weil die Datenkrake nicht pausiert, nur weil wir hier reden, zählt die Karte rechts mit, wie viele neue Messwerte seit Beginn dieses Vortrags reingekommen sind.

**[nur wenn haus:automation da]** Wie geduldig sie dabei ist, sieht man am besten an einem Kanal hier im Raum.

**Sonst:** Geduldig ist sie auch: Von 976.000 Abfragen der Abozahl zeigte nur 0,3 % eine andere Zahl als die davor, weil YouTube große Abozahlen grob rundet. [Übergabe an Jan]

*Methode:* Messwerte = Zeilen in video_stats und channel_stats der 39 Kanäle seit dem ersten Messwert; Transkripte = Videos mit ausgewerteten Untertiteln (analysis_video), Wörter = Wortzahl dieser Auswertung; „von der ersten Minute an“ = Videos, die nach dem Start der Erfassung erschienen sind und deren erste Messung höchstens zehn Minuten nach der Veröffentlichung lag. Die Live-Rate ist der Schnitt der letzten sieben Tage vor dem Snapshot. n = 3.996.955 Messwerte, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026.

### 6. Abfragen

*Linus · Schaufenster · 0,75 Min. · nur wenn haus:automation da*

Matthias, wir haben deine Abozahl seit Mai 26.625-mal abgefragt. Geändert hat sie sich genau 1-mal, zuletzt im Juli 2026, und seitdem steht sie bei 137.000.

Das liegt nicht an dir, sondern an YouTube: Große Abozahlen zeigt YouTube so grob gerundet an, dass sich die Anzeige nur in großen Sprüngen bewegt. Über die ganze Szene hat nur 0,3 % aller 976.000 Abfragen eine andere Zahl gezeigt als die davor.

Wir fragen also sehr oft nach, um sehr selten etwas Neues zu erfahren. Bei 528 Videos haben wir sogar öfter nachgeschaut, als sie Aufrufe hatten. Da waren wir wohl das treueste Publikum.

**[Übergabe an Jan]**

*Methode:* Jede Abfrage der Abozahl (channel_stats) der 39 Kanäle seit Beginn der Erfassung; „Änderung“ = die angezeigte Zahl ist anders als bei der Abfrage davor. YouTube zeigt große Abozahlen auf drei Stellen gerundet, über 100.000 bewegt sich die Anzeige also erst nach 1.000 neuen Abos; die echte Zahl ändert sich öfter. Für die Notiz: Videos, die wir öfter abgefragt haben (Zeilen in video_stats), als sie Aufrufe hatten (höchste gemessene Zahl). n = 975.847 Abfragen, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026. Beim Spitzenreiter unter den öfter abgefragten als angesehenen Videos stehen 721 Abfragen gegen 110 Aufrufe.

## Ein Blick in den Raum · Jan · 2 Min.

### 7. Raum

*Jan · Zusammenhang · 1,5 Min.*

_[Namen nicht einzeln vorlesen, kurz in den Raum winken]_

_[auf Klick: Aufrufe und Kommentare]_

_[auf Klick: Abos]_

_[Die Anteile rechnet das Deck aus der Anwesenheitsliste (Taste p), sie stimmen also auch, wenn kurzfristig jemand fehlt]_

Bevor es richtig losgeht, ein Blick in den Raum. Von den 39 Kiosk-Kanälen sind heute 15 vertreten. Oben seht ihr sie als Personen, so wie Home Assistant sie anzeigen würde, mit dem Status Zuhause. Wer noch „Unterwegs?“ hat, war sich bei der Anmeldung nicht ganz sicher und darf sich gern mit einem Winken auf Zuhause schalten.

[Klick] Und das sind nicht irgendwelche Kanäle: 61 % aller Aufrufe der 39 Kanäle gehören euch, und 65 % aller Kommentare stehen unter euren Videos. Wenn wir gleich über die Szene reden, reden wir also zu einem guten Teil über euch.

[Klick] Bei den Abos sind es 65 %. Die Abozahlen sind allerdings nicht bereinigt: Wer mehrere von euch abonniert hat, zählt mehrfach, und davon dürfte es in diesem Raum einige geben.

Wo eine Grafik euch mit anderen Kanälen mischt, seid ihr blau. Orange ist die Antwort oder der Rekord, um den es gerade geht, und alles andere ist grau.

Die Liste haben wir bis kurz vor dem Vortrag gepflegt. Falls wir jemanden übersehen haben, sagt Bescheid, das Deck rechnet sofort neu.

*Methode:* Anteile im Raum rechnet der Browser aus den Werten je Kanal: Aufrufe = Summe der höchsten gemessenen Aufrufzahl je Video, Kommentare = alle gesammelten Kommentare samt Antworten, beides über die 39 Kiosk-Kanäle; FERNBEDIENT zählt nie als anwesend. n = 39 Kanäle, Stand 30. Okt. 2026. Der Anteil am Publikum (Kommentierende) braucht ein Aggregat aus den privaten Kommentaren und fehlt noch; bis dahin zeigt die Karte rechts die Abos.

### 8. Festland

*Jan · Schaufenster · 0,5 Min.*

Und ihr hängt alle zusammen: Jede Linie heißt, mindestens eine Person hat bei beiden Kanälen kommentiert, und das gilt für 693 von 741 Kanalpaaren.

**[nur wenn smarterkram, T-Flow Smart Home da]** Orange markiert ist das engste Publikum hier im Raum: smarterkram und T-Flow.

**Sonst:** Orange markiert ist das Paar mit dem ähnlichsten Publikum unter allen, die heute da sind.

**[nur wenn haus:automation, verdrahtet da]** Und Matthias und Stefan sind füreinander das ähnlichste Publikum der ganzen Szene. Kein Wunder, die beiden haben im Januar 2018 zusammen einen Podcast gestartet, die ersten Folgen gingen auf beiden Kanälen in derselben Sekunde online.

**Sonst:** Je dicker die Linie, desto ähnlicher das Publikum, und manche Paare teilen es sich seit Jahren.

**[Übergabe an Linus]**

*Methode:* Kanalnetz aus analysis_network (scope channels): Kante = Zahl der Menschen, die bei beiden Kanälen kommentiert haben (alle gesammelten Kommentare samt Antworten, ohne Mindestzahl), Jaccard = gemeinsame geteilt durch alle Kommentierenden der beiden; Lage x/y aus dem gespeicherten Layout (1000 × 1000), nur die 39 Kiosk-Kanäle und ihre Kanten untereinander. Der Browser wählt das engste Paar unter den Anwesenden (höchster Jaccard). Podcast: Uploads von haus:automation und verdrahtet, die höchstens 60 Sekunden auseinanderliegen. n = 39 Kanäle, Stand 30. Okt. 2026.

## 01 Videos & Shorts · Linus · 6,25 Min.

### 9. Kapitel: Videos & Shorts

*Linus · Kapitel · 0,25 Min.*

Kommen wir zur ersten, nicht ganz unlogischen Kategorie: Videos und Shorts. Davon haben wir 13.896 in den Daten.

*Methode:* Alle Videos der Videolisten der 39 Kanäle, n = 13.896, davon 4.237 Shorts, Stand 30. Okt. 2026.

### 10. Erste Videos

*Linus · Schaufenster · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Jeder hat mal klein angefangen. Gleich seht ihr die ersten Videos von allen, die heute da sind. Aber vorher eine Frage an euch: Wessen erstes Video ist das älteste hier im Raum? Ruft ruhig rein.

**[nur wenn Tristans Smartes Heim da]** [Klick] Es ist Tristan. Sein erstes Video ist vom 21. Februar 2008 und heißt „EEE Pc Touchscreen Kalibrierung & Tests“. Danach kamen 4.698 Tage Funkstille, und dann ging es weiter, als wäre nichts gewesen.

**Sonst:** [Klick] [Ganz oben in Orange steht das älteste erste Video im Raum: Kanal, Datum und Titel vorlesen]

**[nur wenn Spiel und Zeug da]** Andreas hat am 10. Februar 2014 mit „Sonos Play:1 unboxing - Spiel & Zeug“ angefangen, am selben Tag kam noch ein Chromecast hinterher.

**Sonst:** Daneben stehen die Anfänge der anderen, lest ruhig mit.

**[nur wenn verdrahtet, haus:automation da]** Stefan startete mit „homematic Teil 1 - Einführung“, Matthias mit „FHEM mit Siri über iPhone steuern“. Da war früh klar, wohin die Reise geht.

**Sonst:** Bei vielen fing es mit dem an, was damals Smart Home hieß: Homematic, FHEM oder Siri.

Unter allen 39 Kiosk-Kanälen ist übrigens CTech&Media am längsten durchgehend dabei, seit September 2011.

*Methode:* Ältestes noch öffentliches Video je Kanal in der Videoliste (Veröffentlichung in Berliner Zeit); „durchgehend dabei seit“ = erstes Video nach der letzten Pause von mehr als einem Jahr. n = 39 Kanäle, Stand 30. Okt. 2026.

### 11. Shorts

*Linus · Zusammenhang · 1 Min.*

Auf diesem Chart sieht man den Aufstieg der Shorts. Die gestrichelte Linie ist ihr offizieller Start in Deutschland, der 14. Juli 2021. Die Szene hat sich danach etwas Zeit gelassen: 2021 waren es 17 Shorts, 2022 schon 137.

Und 2026 passiert es: Zum ersten Mal gibt es mehr Shorts als lange Videos, 1.515 gegen 1.412. Lange Videos gibt es dabei kaum weniger, 2025 waren es 1.802. YouTube wird also ein bisschen TikTok, oder vereinfacht gesagt: Es muss mehr hoch als breit sein.

Die paar Shorts vor der Linie sind ältere Kurzclips, die YouTube nachträglich als Shorts führt.

**[nur wenn Flotomation da]** Rekord im Raum ist Flo: 276 seiner 316 Videos sind Shorts.

**Sonst:** Rechts steht, wer hier im Raum am meisten hochkant filmt.

**[nur wenn Jan Pörtner da]** Und wie viele Shorts an einen einzigen Tag passen, zeigt uns gleich Jan Pörtner.

**Sonst:** Den Tagesrekord hält übrigens Jan Pörtner mit 63 Shorts an einem einzigen IFA-Tag.

*Methode:* Shorts-Kennung je Video (is_short) aus den Videolisten der 39 Kanäle, Jahr der Veröffentlichung in Berliner Zeit; nur Videos, die heute noch öffentlich sind, frühe Jahre sind dadurch unterschätzt; das laufende Jahr bis zum Snapshot. Shorts vor dem Start in Deutschland (14.07.2021, YouTube-Blog) sind ältere Kurzclips, die YouTube nachträglich als Shorts führt. n = 13.896 Videos, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026. Von den 45 Shorts vor dem Start stammen 30 von SmarthomeAssistent.

### 12. IFA

*Linus · Schaufenster · 0,5 Min. · nur wenn Jan Pörtner da*

Jan Pörtner, am 7. September 2026 hast du 63 Shorts hochgeladen, an einem einzigen Tag, von der IFA. Auf der Folie seht ihr den September Tag für Tag, und dieser Tag ragt ziemlich heraus. Der nächstgrößte Upload-Tag, den wir bei irgendeinem Kanal gefunden haben, kommt auf 27.

Zum Vergleich: Wir haben für unseren eigenen Kanal einen ganzen Sommer gebraucht, um 10 Shorts hochzuladen. Dazu später mehr.

*Methode:* Uploads (lange Videos und Shorts) je Kalendertag in Berliner Zeit; Jan Pörtner im September 2026 und der Tag mit den meisten Uploads eines Kanals überhaupt (39 Kanäle). 2026-09-01 – 2026-09-30, Stand 30. Okt. 2026.

### 13. Länger

*Linus · Zusammenhang · 0,75 Min.*

Die Videos werden länger. 2014 dauerte ein typisches langes Video 3,1 Minuten, dieses Jahr sind es 15,6, also etwa 5-mal so lang. Lange Livestreams haben wir dafür rausgelassen, die würden sonst alles verzerren.

Den großen Sprung gab es zwischen 2017 und 2020, danach blieb die Länge ein paar Jahre fast gleich, und seit 2024 geht es wieder nach oben. Ganz kurze Videos sind dafür praktisch ausgestorben, die gibt es ja jetzt als Shorts.

**[nur wenn Alex Kly da]** Den längsten Median der ganzen Szene hast übrigens du, Alex: 29,4 Minuten je Video. Wir nehmen an, das liegt an der Gründlichkeit.

**Sonst:** Den längsten Median der ganzen Szene hat übrigens Alex Kly mit 29,4 Minuten je Video.

*Methode:* Median der Länge (duration_s) langer Videos je Veröffentlichungsjahr, 39 Kanäle; Premieren mitgezählt (YouTube markiert sie wie Livestreams), Livestreams über einer Stunde nicht; Jahre mit mindestens 40 Videos, das laufende Jahr bis zum Snapshot. Je Kanal Median ab 20 Videos. n = 9.481 Videos, 2013-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 14. Acht Minuten

*Linus · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Jetzt wird es kurz technisch, aber mit Rätsel. Das hier zählt, wie viele lange Videos wie lang sind, fein aufgeteilt. Was passiert hier bei 8:00 Minuten? Schaut genau hin.

[Klick] Ab 8:00 Minuten darf YouTube Werbung mitten ins Video setzen. Und knapp über der Grenze gibt es 1,8-mal so viele Videos wie knapp darunter, 183 gegen 104.

Genau auf der Grenze enden übrigens nur 6 Videos, ganz knapp darüber schon 28. Wer kurz vor der Grenze fertig ist, findet offenbar noch einen Satz für den Schluss.

Bei den älteren Videos, als die Grenze noch woanders lag, gibt es den Sprung nicht, da liegt das Verhältnis bei 0,8.

*Methode:* Lange Videos (ohne Shorts, Premieren und Livestreams mitgezählt) je 10-Sekunden-Klasse zwischen 6:00 und 10:00 Minuten, ab 2022 gegen bis 2019; Verhältnis = Videos mit 8:00 bis 8:29 zu Videos mit 7:30 bis 7:59, ab 2022. Ab acht Minuten erlaubt YouTube Werbung mitten im Video. n = 1.130 Videos, 2022-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 15. Abos

*Linus · Zusammenhang · 0,75 Min.*

**[nur wenn simon42 da]** Simon, seit Juni gingen 33 % aller neuen Abos der ganzen Szene an dich, 66.000 von 197.000.

**Sonst:** Seit Juni gingen 33 % aller neuen Abos der ganzen Szene an einen einzigen Kanal, an simon42.

**[nur wenn smarterkram da]** Relativ, also gemessen an der eigenen Größe, wächst hier im Raum nur einer genauso schnell: Olli. smarterkram ist seit Juni um 33 % gewachsen, simon42 um 32 %. YouTube rundet die Abozahlen, also nennen wir das ehrlich gleichauf.

**Sonst:** Relativ, also gemessen an der eigenen Größe, kommt hier im Raum niemand an dieses Tempo heran.

**[nur wenn Spiel und Zeug da]** Andreas, du hast als größter Kanal der Szene seit Juni 13.000 neue Abos dazubekommen. Bei deiner Größe ist das relativ ein kleinerer Schritt, absolut aber eine ganze Menge Leute.

**Sonst:** Spiel und Zeug, der größte Kanal der Szene, hat seit Juni 13.000 neue Abos dazubekommen, relativ ein kleinerer Schritt, absolut eine ganze Menge Leute.

**[nur wenn Richard Polzer da]** Aber auch kleine Kanäle können springen, und dafür gibt es ein schönes Beispiel hier im Raum.

**Sonst:** Kleine Kanäle können übrigens auch springen: Bei Richard Polzer hat ein einziges Video über seinen Serverschrank im Oktober 102 neue Abos gebracht, nach 7 in den Monaten davor. [Übergabe an Jan]

*Methode:* Abo-Zuwachs je Kanal = höchster angezeigter Wert am letzten Messtag minus höchster Wert am 20.06.2026, dem ersten Tag, an dem alle Kanäle außer FERNBEDIENT schon gemessen wurden (Tagesmaxima, damit Fehlmessungen der ersten Abfrage nicht zählen; FERNBEDIENT ab seinem ersten Messtag). YouTube rundet große Abozahlen auf drei Stellen, kleine Zuwächse großer Kanäle sind deshalb ungenau. Anteil = Zuwachs des Kanals / Netto-Zuwachs aller 39 Kanäle; relativ = Zuwachs / Startwert (wegen der Rundung bei großen Kanälen etwa ±0,5 Prozentpunkte). n = 39 Kanäle, 2026-06-20 – 2026-10-30, Stand 30. Okt. 2026.

### 16. Serverschrank

*Linus · Zusammenhang · 0,75 Min. · nur wenn Richard Polzer da*

Und jetzt mein Lieblingsgraph. Richard, von Juni bis Mitte Oktober hast du 7 Abos dazugewonnen. Dann kam am 18. Oktober 2026 dein Video „Endlich Ordnung im Serverschrank - UniFi 10 Gbits/s Netz“, und in 13 Tagen kamen 102 neue Abos dazu.

Das Video steht bei 32.075 Aufrufen, das sind 55-mal so viele, wie der Kanal vorher Abonnenten hatte. Bei kleinen Kanälen zeigt YouTube die Abozahl übrigens genau an, das hier ist also echtes Wachstum und kein Rundungssprung.

Mit Richards älteren Videos vergleichen wir die Aufrufe nicht, weil YouTube seit August anders zählt. Aber falls ihr noch ein Thema sucht: Ein aufgeräumter Serverschrank scheint zu ziehen.

**[Übergabe an Jan]**

*Methode:* Angezeigte Abozahl von Richard Polzer, höchster Wert je Tag seit dem ersten Messtag (unter 1.000 zeigt YouTube die genaue Zahl); das Video mit „Serverschrank“ im Titel mit seinen Aufrufen je Tag (nach der Zählumstellung vom 24.08.2026, also nicht mit seinen älteren Videos vergleichbar). Vergleich: Aufrufe je Abo bei allen Videos der 39 Kanäle aus derselben Zeit (ab zwei Tagen vor dem Upload bis zum Snapshot, Abozahl am Tag vor dem Upload). 2026-06-04 – 2026-10-30, Stand 30. Okt. 2026.

## 02 Wie die Szene spricht · Jan · 7 Min.

### 17. Kapitel 02: Wie die Szene spricht

*Jan · Kapitel · 0,25 Min.*

Kapitel zwei: Wir haben zugehört. In euren Transkripten stecken 17 Mio. Wörter, das ist ungefähr 29-mal „Krieg und Frieden“.

*Methode:* Transkripte = Videos der 39 Kanäle mit ausgewerteten Untertiteln (analysis_video, meist automatische Untertitel); Wörter = Wortzahl dieser Auswertung; „Krieg und Frieden“ mit der oft zitierten Wortzahl von 587.287 Wörtern (englische Übersetzung, die deutsche ist ähnlich lang). n = 8.097 Transkripte, Stand 30. Okt. 2026.

### 18. „einfach“

*Jan · Zusammenhang · 0,75 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Eine Frage an euch: Welches Wort fällt in den meisten Videos der Szene? Füllwörter wie „äh“ und „also“ zählen nicht.

[Klick] Das Lieblingswort der Szene ist „einfach“. Es fällt in 77 % aller Videos, bei wirklich jedem einzelnen Kanal. Das ist das Versprechen von euch allen: Ihr nehmt etwas Kompliziertes und macht es zugänglich. Ob es dann wirklich einfach war, steht in den Kommentaren.

Dahinter liegen „mir“ und „natürlich“ fast auf das Video genau gleichauf. Die Szene ist sich ihrer Sache also sicher und erzählt dabei gern von sich selbst.

*Methode:* Wie im Kiosk („Marken-Wortschatz“ der Kanalseiten, analysis_channel.brandTokens): je Kanal die 40 Wörter, die in den meisten Videos fallen (ohne Füll- und Stoppwörter); Videos mit dem Wort über die 39 Kanäle summiert, geteilt durch alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Gegenprobe direkt aus den Transkripten in direct_share. n = 8.097 Videos mit Transkript, Stand 30. Okt. 2026.

### 19. Tempo

*Jan · Zusammenhang · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Nächste Frage: Wie schnell wird geredet? Wer von euch redet am schnellsten, und wer am ruhigsten?

[Klick] Ganz vorn liegt Techpool mit 207 Wörtern pro Minute. Am anderen Ende steht Aber Einfach mit 108, entspannter geht es kaum. Die Mitte der Szene liegt bei 164. Gezählt haben wir die Wörter in den Untertiteln, geteilt durch die Zeit vom ersten bis zum letzten gesprochenen Wort, Musik vor dem ersten Wort zählt also nicht mit.

**[nur wenn Jan Pörtner da]** Knapp dahinter liegt Jan Pörtner mit 202 Wörtern pro Minute, damit ist er der Schnellste hier im Raum.

**Sonst:** Blau sind alle, die heute hier sind, und wer oben steht, redet im Raum am schnellsten.

**[nur wenn Jan Pörtner, smartrev da]** Und jetzt der Teil, der uns am meisten Spaß gemacht hat: Stellt man Jan Pörtner bei YouTube eine Stufe langsamer, kommt er auf 151 Wörter pro Minute. Das ist immer noch schneller als smartrev mit 143. Jörg, nimm es als Kompliment, bei dir kommt man wenigstens mit.

**Sonst:** Und als Gedankenspiel: Selbst eine Stufe langsamer gestellt wäre Jan Pörtner noch schneller als 9 Kanäle der Szene.

*Methode:* Wie im Kiosk („Sprech-Signatur“): je Video Wörter (Buchstabenfolgen, Bindestrich-Wörter zählen einfach) geteilt durch die gesprochene Spanne vom Beginn des ersten bis zum Ende des letzten Untertitels; Videos mit mindestens 50 Wörtern, 30 Sekunden und 40 bis 400 Wörtern pro Minute; je Kanal der Mittelwert über alle Videos mit Transkript (Shorts und Livestreams eingeschlossen). Meist automatische Untertitel. n = 7.644 Videos, Stand 30. Okt. 2026. Eine Stufe langsamer heißt die nächstkleinere Wiedergabegeschwindigkeit bei YouTube; der Wert steht an der Linie im Diagramm.

### 20. Füllwörter

*Jan · Schaufenster · 1 Min.*

Hier darf gelacht werden. Jeder hat ein Wort, das er öfter sagt als der Rest der Szene, und die Balken zeigen, wie viel öfter.

**[nur wenn verdrahtet da]** Stefan sagt „halt“, 4,8-mal so oft wie die Szene, insgesamt rund 9.300-mal.

**Sonst:** Oben steht, wer im Raum sein Füllwort am häufigsten sagt, gemessen am Schnitt der Szene.

**[nur wenn smartrev da]** Bei Jörg ist es „ja“, rund 21.300-mal.

**Sonst:** [nächste Zeile auf der Folie vorlesen]

**[nur wenn haus:automation, simon42 da]** Matthias und Simon teilen sich „eben“, Matthias sagt es 2,5-mal und Simon 2,4-mal so oft wie die Szene.

**Sonst:** [nächste Zeile auf der Folie vorlesen]

Rechts stehen Wörter, die fast einem Kanal allein gehören: „letztendlich“ sagt zu 70 % Jan Pörtner, „letztlich“ zu 78 % smarterkram. Das ist im Grunde dasselbe Wort, die beiden haben es sich nur aufgeteilt.

Liebevoll gemeint: Füllwörter sind das, was frei gesprochene Videos von vorgelesenen unterscheidet. Den Rekord der ganzen Szene hält übrigens Tech:Things mit „äh“, 12-mal so oft wie der Schnitt.

*Methode:* Zwölf Füllwörter (ja, so, mal, also, eben, halt, ähm, äh, quasi, wirklich, eigentlich, irgendwie) in allen Transkripten der 39 Kanäle (meist automatische Untertitel): Rate je 1.000 Wörter des Kanals geteilt durch die Rate aller 39 Kanäle; je Kanal das Wort mit dem höchsten Verhältnis bei mindestens 50 Nennungen. Dazu „letztendlich“ und „letztlich“: Anteil des Kanals, der sie am häufigsten sagt. n = 17 Mio. Wörter, Stand 30. Okt. 2026.

### 21. Längste Wörter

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

*Methode:* Aus der Transkript-Auswertung je Video die zwölf längsten Wörter (analysis_video.longestWords, ab 12 Zeichen); je Kanal das längste ohne Bindestrich und ohne Ziffern, Schreibweise wie im automatischen Transkript (Hörfehler inklusive). Bei gleicher Länge alphabetisch. n = 7.934 Videos, Stand 30. Okt. 2026.

### 22. Wörter mit Besitzer

*Jan · Schaufenster · 0,75 Min.*

_[Raum kurz raten lassen, 5 s]_

_[auf Klick: Auflösung]_

Manche Wörter gehören einer einzigen Person. Ratet mal: Wer sagt „offenbar“? Und wer „Däumchen“?

**[nur wenn Spiel und Zeug da]** [Klick] Es ist Andreas. Von 530-mal „offenbar“ in allen Transkripten sagst du 508.

**Sonst:** [Klick] „Offenbar“ sagt fast nur Spiel und Zeug: 508 von 530.

**[nur wenn smartrev da]** „Däumchen“ gehört Jörg, 287 von 293. Alle anderen sagen einfach Daumen.

**Sonst:** „Däumchen“ sagt fast nur smartrev, 287 von 293, alle anderen sagen einfach Daumen.

**[nur wenn smarterkram da]** Und „YAML“ sagt hier im Raum am häufigsten Olli, 106-mal in 27 Videos.

**Sonst:** Und rechts steht, wer hier im Raum am häufigsten „YAML“ sagt.

**[nur wenn Spiel und Zeug da]** Andreas dagegen hat in 1 Mio. gesprochenen Wörtern kein einziges Mal „YAML“ gesagt.

**Sonst:** Spiel und Zeug hat in 1 Mio. gesprochenen Wörtern kein einziges Mal „YAML“ gesagt.

YouTube schreibt es übrigens meistens „Jammel“, 807-mal von 1.246.

*Methode:* Gesprochene Wörter aller Transkripte der 39 Kanäle (meist automatische Untertitel), je Kanal gezählt: „offenbar“, „Däumchen“ (dazu „Daumen“) und „YAML“ in allen Schreibweisen der automatischen Untertitel (yaml, yml, jammel, yammel, jamel, yamel, yumel, yummel, yamle, jaml; meist „Jammel“), je 100.000 Wörter des Kanals. Der Browser wählt den Besitzer unter den Anwesenden. Dazu weitere Wörter, die zur Hälfte oder mehr einem Kanal gehören. n = 17 Mio. Wörter, Stand 30. Okt. 2026.

### 23. KI

*Jan · Zusammenhang · 0,75 Min.*

Ein Wort hat in den letzten Jahren eine steile Karriere gemacht. 2021 fiel „KI“ in euren Videos ungefähr alle 109.000 Wörter, dieses Jahr alle 2.700. Bei allen 22 Kanälen, die genug Text für einen Vergleich haben, fällt es heute öfter als 2024.

**[nur wenn simon42 da]** Simon hat das früh kommen sehen. 26 Tage nach dem Start von ChatGPT hast du gefragt, ob dein Kanal bald überflüssig wird. Nach unseren Zahlen können wir dich beruhigen: Seit Juni gingen 33 % aller neuen Abos der Szene an dich.

**Sonst:** Rechts steht die Frage, die sich simon42 26 Tage nach dem Start von ChatGPT gestellt hat: Ist mein Kanal bald überflüssig? Die Antwort kennt ihr, den Kanal gibt es noch.

*Methode:* Gesprochenes „KI“ (als eigenes Wort) oder „künstliche Intelligenz“ in den Transkripten der 39 Kanäle (meist automatische Untertitel), je Veröffentlichungsjahr: Wörter je Nennung und Nennungen je 100.000 Wörter. Kanalvergleich 2024 gegen das laufende Jahr für Kanäle mit mindestens 20.000 Wörtern in beiden Jahren. ChatGPT erschien am 30.11.2022. n = 17 Mio. Wörter, Stand 30. Okt. 2026.

### 24. Wörter-Karte

*Jan · Schaufenster · 0,75 Min.*

_[ruhig reden, die Karte wirken lassen]_

_[auf Klick: Ausschnitt Saugroboter-Insel]_

Und jetzt etwas fürs Auge. Das ist die ganze Szene als Karte. Jeder Punkt ist ein Wort, und je größer er ist, desto öfter fällt es. Wörter, die oft im selben Video vorkommen, ziehen sich an, und die Farben sind Gruppen, die der Algorithmus selbst gefunden hat.

Man kann sich darauf stundenlang verlaufen, wir zoomen mal hinein.

[Klick] Ganz unten am Rand liegt eine Insel mit eigenem Wortschatz: die Saugroboter. Da stehen Roborock, Dreame und Ecovacs, dazu wischen, saugen und Station. Wer einmal einen Saugroboter getestet hat, landet offenbar automatisch in dieser Gegend.

*Methode:* Die Karte ist ein fertiges Bild aus dem Wortnetz der Datenkrake (Titel, Untertitel, Kommentare): Lage = gemeinsames Vorkommen, Größe = Häufigkeit, Farbe = Gruppe. Das Netz stammt aus einem älteren Stand mit mehr Kanälen als den 39 im Kiosk, deshalb nennen wir zur Karte keine Zahlen.

### 25. Ciao

*Jan · Zusammenhang · 0,75 Min.*

Und wie geht die Szene wieder? Mit Ciao, in 49 % aller Videos. Das Dankeschön kommt in 39 %, die berühmte Glocke nur in 8,9 %.

**[nur wenn Jan Pörtner da]** Jan Pörtner ist da der Musterschüler: Er sagt in 87 % seiner Videos Ciao und erinnert in 92 % an die Glocke.

**Sonst:** Rechts steht, wer sich hier im Raum am zuverlässigsten mit Ciao verabschiedet.

Nur: Gehört wird das Ciao kaum. YouTube zeigt unter dem Player, welche Stellen am häufigsten gesehen werden. Über 1.288 Videos gemittelt ist die Kurve eindeutig: Die ersten Sekunden werden übersprungen, die Mitte hält, und am Ende sind nur noch 9,7 % der Spitze da. Das Ciao ist also vor allem für euch selbst.

**[Übergabe an Linus]**

*Methode:* Abschied: die letzten rund 30 Wörter der Transkript-Auswertung (analysis_video.closer), Stichwortsuche ohne Groß- und Kleinschreibung; lange Videos der 39 Kanäle, Premieren mitgezählt, Livestreams über einer Stunde nicht; je Kanal ab 20 Videos. Aufmerksamkeit: YouTubes „Meistgesehen“-Kurve (video_heatmap, 100 Abschnitte je Video, 0 bis 1 relativ zum Maximum des Videos) für alle langen Videos mit dieser Kurve gemittelt (Premieren mit, Livestreams über einer Stunde ohne); „das Ciao hören“ = Mittel des letzten Abschnitts geteilt durch den höchsten Abschnitts-Mittelwert; Höhepunkt je Video = höchster Abschnitt ab dem dritten. n = 5.360 lange Videos, Kurve aus 1.288 Videos, Stand 30. Okt. 2026.

## 03 Kommentare · Linus · 5,75 Min.

### 26. 03 Kommentare

*Linus · Kapitel · 0,25 Min.*

Kapitel drei: die Kommentarspalten, also der Ort, an dem eure Videos weitergehen. Wir haben 614.000 Kommentare gesammelt, 152.000 davon sind Antworten von euch selbst.

*Methode:* Kommentar-Auswertung je Kanal (analysis_comments_channel) über die 39 Kanäle summiert: alle gesammelten Kommentare samt Antworten (bis zu 500 Kommentare der obersten Ebene je Video und ihre Antworten); Antworten = alle gesammelten Antworten, davon vom Creator selbst = Antworten des Kanal-Accounts unter eigenen Videos. n = 39 Kanäle, Stand 30. Okt. 2026.

### 27. Stimmung

*Linus · Zusammenhang · 1 Min.*

Was steht eigentlich in den Kommentaren? Die Datenkrake sucht nach typischen Formulierungen und ordnet sie Absichten zu. Enttäuschung gibt es, 55.000-mal. Aber Dank kommt 2,1-mal so oft, 116.000-mal.

Dahinter folgen Lob, Kaufabsichten und Wie-Fragen, also ungefähr das, was man von einem Publikum erwartet, das gern selbst bastelt.

Mein Lieblingswert steht rechts: Nur etwa jeder 354. Kommentar korrigiert euch, mit Sätzen wie „stimmt nicht“ oder „kleiner Fehler“. Entweder macht ihr sehr wenige Fehler, oder euer Publikum ist sehr höflich.

Und ihr antwortet fleißig: 152.000 Antworten und 102.000 Herzen kommen von euch selbst. Eure Antworten zählen bei den Absichten übrigens mit, ein Teil des Danks stammt also auch von euch.

*Methode:* Absichten laut Kommentar-Auswertung der Kanäle (analysis_comments_channel.intentsTotal, Schlagwortsuche: gezählt werden Treffer, ein Kommentar kann mehrere haben), über die 39 Kanäle summiert; Antworten der Creator zählen mit. Korrektur = Formulierungen wie „stimmt nicht“, „kleiner Fehler“, „kleine Korrektur“. n = 614.027 Kommentare, Stand 30. Okt. 2026.

### 28. Herzen

*Linus · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Rangliste, die Automation schaltet um]_

Ihr könnt Kommentare unter euren Videos mit einem Herz markieren. Wer von euch verteilt die meisten Herzen, gemessen an allen Kommentaren?

**[nur wenn Flotomation da]** [Klick] Flo ist am großzügigsten: 49 % aller Kommentare bei ihm bekommen ein Herz.

**Sonst:** [Klick] Oben steht, wer hier im Raum am großzügigsten herzt, und die Überschrift sagt, wie oft.

**[nur wenn Richard Polzer, Smartzeug da]** Richard und Ugur sind fast genauso großzügig, beide liegen bei rund 49 %.

**Sonst:** [die nächsten Zeilen vorlesen]

**[nur wenn Spiel und Zeug da]** Andreas liegt bei 1,1 %. Bei 156.000 Kommentaren wäre so eine Quote aber auch eine Lebensaufgabe.

**Sonst:** Bei sehr großen Kommentarspalten ist eine hohe Quote übrigens kaum zu schaffen.

Die Herzen kommen übrigens vom Kanal selbst, also von euch und nicht vom Publikum. Ein Herz kostet einen Klick und sagt: Ich habe das gelesen. Insgesamt haben die Creator der Szene 102.000 Herzen verteilt.

*Methode:* Herz-Quote = Kommentare mit Herz vom Creator geteilt durch alle gesammelten Kommentare des Kanals (samt Antworten, analysis_comments_channel), Kanäle ab 200 Kommentaren. Bei sehr großen Kommentarspalten ist eine hohe Quote kaum zu schaffen. n = 37 Kanäle, Stand 30. Okt. 2026.

### 29. Antworten

*Linus · Zusammenhang · 0,75 Min.*

**[nur wenn Smartzeug da]** Ugur, du antwortest öfter, als kommentiert wird: 9.700 Antworten von dir auf 6.900 Kommentare. Es lohnt sich also, bei Smartzeug eine Frage zu stellen.

**Sonst:** Oben steht, wer hier im Raum am fleißigsten antwortet. Alles rechts der Linie heißt: mehr Antworten vom Creator als Kommentare.

**[nur wenn smarterkram, Alex Kly da]** Olli und Alex liegen auch rechts der Linie.

**Sonst:** Die Karte daneben zählt, wie viele von euch über der Linie liegen.

Gezählt haben wir eure Antworten unter den eigenen Videos, geteilt durch die Kommentare oben in der Spalte, also ohne die Antworten darunter. Rechts der Linie heißt: Unter euren Videos stehen mehr Antworten von euch als neue Kommentare. In der ganzen Szene schaffen das nur 8 von 37 Kanälen.

**[nur wenn simon42 da]** Und Simon, du hast absolut am häufigsten selbst geantwortet, 30.500-mal.

**Sonst:** Absolut hat übrigens simon42 am häufigsten selbst geantwortet, 30.500-mal.

*Methode:* Antworten des Kanal-Accounts unter eigenen Videos je 100 gesammelte Kommentare der obersten Ebene (analysis_comments_channel: creatorReplies / (totalComments − fetchedReplies) × 100), Kanäle ab 200 Kommentaren. Über 100 heißt: der Creator antwortet öfter, als oben kommentiert wird. n = 37 Kanäle, Stand 30. Okt. 2026.

### 30. Emoji

*Linus · Schaufenster · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Namen]_

_[Sind „Besuch“ und „Top-Kommentar“ in der Folienliste durchgestrichen (Daten fehlen noch), endet Kapitel 03 hier: letzten Absatz sagen, dann Übergabe an Jan]_

Und jetzt eine Runde Emoji-Raten. Das sind die häufigsten Emoji in euren Kommentarspalten, die Namen sind noch versteckt. Wer erkennt seine Kommentarspalte wieder?

[Klick] Bei den meisten von euch steht der Daumen vorn, bei manchen verrät das Emoji die Handschrift.

**[nur wenn simon42 da]** Bei Simon steht das blaue Herz ganz vorn, vermutlich zu einem guten Teil von Simon selbst, denn eure Antworten zählen hier mit.

**Sonst:** Wo der Daumen nicht vorn steht, ist es oft die eigene Handschrift, denn die Antworten der Creator zählen mit.

**[nur wenn Spiel und Zeug da]** Bei Andreas lacht die Kommentarspalte, da steht der Smiley mit den Lachtränen vorn.

**Sonst:** [eine Spalte ohne Daumen vorn heraussuchen und vorlesen]

**[nur wenn Smartzeug da]** Und bei Ugur lächelt sie freundlich.

**Sonst:** [weiter]

[Nur wenn „Besuch“ und „Top-Kommentar“ übersprungen werden:] Damit sind wir durch die Kommentarspalten. Jan erzählt euch jetzt, wann die Szene das alles eigentlich hochlädt. [Übergabe an Jan]

*Methode:* Die häufigsten Emoji in allen gesammelten Kommentaren je Kanal (analysis_comments_channel.topEmojis, jedes Vorkommen gezählt, Antworten der Creator eingeschlossen, Hautton-Varianten getrennt); je Kanal die ersten fünf. n = 39 Kanäle, Stand 30. Okt. 2026.

### –. Besuch

*Linus · Zusammenhang · 1 Min. · wird zurzeit übersprungen (skip der Folie)*

_[Folie erscheint erst, wenn das Prod-Aggregat im Datenstand liegt; bis dahin wird sie übersprungen]_

_[Überschrift vorlesen, mit Augenzwinkern]_

Ihr besucht euch auch gegenseitig. Gezählt haben wir nur eure Kanal-Accounts, also Kommentare, die ein Creator unter den Videos eines anderen Creators hier im Raum hinterlassen hat. Wer hier gleich auftaucht, hat das also selbst öffentlich unter das Video eines Kollegen geschrieben.

Die Überschrift sagt, wer von euch schon bei allen anderen hier war. Die Linie im Diagramm heißt: bei allen anderen im Raum schon kommentiert.

Und rechts steht die stille Verehrung: Wer dort steht, hat beim anderen oft kommentiert, und zurück kam bisher nichts. Heute Abend wäre eine Gelegenheit.

*Methode:* Kommentare, die ein Kanal-Account der 39 Kanäle unter Videos eines anderen der 39 Kanäle geschrieben hat (eigener Kanal ausgeschlossen), aus der privaten Kommentartabelle als Summe je Paar (Prod-Aggregat, ohne Texte, keine Privatpersonen). Der Browser zählt, bei wie vielen anderen Anwesenden ein Creator kommentiert hat. Offen verfügbar ist nur die Zahl der Kommentierenden je Kanal. n = 39 Kanäle, Stand 30. Okt. 2026.

### –. Top-Kommentar

*Linus · Schaufenster · 0,75 Min. · wird zurzeit übersprungen (skip der Folie)*

_[Folie erscheint erst, wenn das Prod-Aggregat im Datenstand liegt; bis dahin wird sie übersprungen]_

_[Zitate vorlesen, ohne Verfasser]_

_[auf Klick: das nächste Zitat]_

Zum Schluss des Kapitels lese ich euch Kommentare vor, ohne Namen, aber mit Likes. Links steht der meistgelikte Kommentar der ganzen Szene. [vorlesen]

[Klick] [Steht rechts der Steckdosen-Kommentar:] Und dieser hier ist die Zusammenfassung jedes Smart-Home-Lebens. [vorlesen] Kurze Umfrage: Hand hoch, wer hat zu wenige Steckdosen? [Hände zählen, lachen lassen]

Damit sind wir durch die Kommentarspalten. Jan erzählt euch jetzt, wann die Szene das alles eigentlich hochlädt.

**[Übergabe an Jan]**

*Methode:* Rangliste aller gesammelten Kommentare unter Videos der 39 Kanäle nach Likes (private Kommentartabelle, Prod-Aggregat): Text, Likes, Videotitel und Kanal, ohne Verfasser. Offen verfügbar ist nur die Grundgesamtheit. n = 614.027 Kommentare, Stand 30. Okt. 2026.

## 04 Rhythmus · Jan · 4 Min.

### 31. Kapitel: Rhythmus

*Jan · Kapitel · 0,25 Min.*

Kapitel vier: Rhythmus. Jedes der 13.900 Videos hat einen Zeitstempel auf die Sekunde, und damit kann man erstaunlich viel über eure Gewohnheiten sagen.

*Methode:* Veröffentlichungszeitpunkt (published_at) aller Videos der 39 Kanäle in Berliner Zeit, n = 13.896, Stand 30. Okt. 2026.

### 32. Sonntag

*Jan · Zusammenhang · 0,5 Min.*

Wann lädt die Szene hoch? Am liebsten sonntags. 2.244 lange Videos sind an einem Sonntag erschienen, an einem Montag nur 642.

**[nur wenn Jan Pörtner da]** Und einige von euch sind Uhrwerke: Jan Pörtner hat seit letztem Jahr 92 % seiner langen Videos an einem Sonntag veröffentlicht.

**Sonst:** Und einige von euch sind Uhrwerke, rechts steht, wer seinen festen Tag hat.

Der vollste Termin seit letztem Jahr ist übrigens Samstag um 9 Uhr, da drängeln sich 16 Kanäle.

*Methode:* Lange Videos (ohne Shorts) der 39 Kanäle nach Wochentag der Veröffentlichung in Berliner Zeit, alle Jahre. Je Kanal der häufigste Wochentag seit 01.01.2025 (ab 15 langen Videos, bei Gleichstand der frühere Wochentag). Vollster Termin = Wochentag und volle Stunde seit 01.01.2025 mit den meisten langen Videos. n = 9.659 lange Videos, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026.

### 33. Uhrzeit

*Jan · Schaufenster · 0,75 Min.*

Und um welche Uhrzeit? Jeder Punkt ist die mittlere Upload-Uhrzeit eines Kanals in diesem Jahr.

**[nur wenn smarterkram da]** Olli ist im Schnitt um 08:00 Uhr online, also vor dem ersten Kaffee.

**Sonst:** Oben steht, wer hier im Raum am frühesten hochlädt.

**[nur wenn Richard Polzer da]** Am anderen Ende sitzt Richard, die Nachteule, im Schnitt um 21:26 Uhr.

**Sonst:** Ganz unten sitzen die Nachteulen.

**[nur wenn simon42, Tristans Smartes Heim da]** Simon und Tristan veröffentlichen meistens exakt zur vollen Stunde, 69 % und 66 % ihrer Uploads, da plant offenbar jemand.

**Sonst:** Rechts steht, wer exakt zur vollen Stunde veröffentlicht, ein ziemlich sicheres Zeichen für einen geplanten Upload.

**[nur wenn haus:automation da]** Bei Matthias passiert das fast nie, 2,7 %. Wir vermuten, da drückt noch jemand selbst auf den Knopf.

**Sonst:** Und ganz unten steht, wer fast nie zur vollen Stunde veröffentlicht, vermutlich noch mit der Hand auf dem Knopf.

*Methode:* Alle Uploads (lange Videos und Shorts) des laufenden Jahres in Berliner Zeit, je Kanal ab 10 Uploads: zirkulärer Mittelwert der Uhrzeit (23:50 und 00:10 mitteln zu Mitternacht), Anteil zur vollen Stunde (Minute null, ein Hinweis auf geplante Veröffentlichung) und Anteil am Wochenende. Upload-Tag: wie im Kiosk der Rang jedes langen Videos nach Aufrufen innerhalb von Kanal und Jahr (Perzentil, ohne Livestreams), gemittelt je Wochentag; Spanne zwischen bestem und schlechtestem Wochentag. Die Aufrufzahlen älterer Videos sind zuletzt im Sommer gemessen, der Rang bleibt innerhalb eines Jahres trotzdem vergleichbar. n = 2.927 Uploads, 2026-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 34. Update-Rennen

*Jan · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Jeden Monat kommt ein neues Home-Assistant-Update, und jeden Monat gibt es ein kleines Rennen: Wer hat sein Video dazu als Erster draußen? Die Folie zeigt für jeden Monat einen Strich je Kanal, und gleich leuchtet auf, wer jeweils vorn war. Wer von euch gewinnt das meistens?

**[nur wenn Smartzeug da]** [Klick] Es ist Ugur. Smartzeug ist beim Update meistens zuerst online, [Zahl aus der Überschrift vorlesen].

**Sonst:** [Klick] [Überschrift vorlesen: wer hier im Raum beim Update meistens zuerst online ist]

**[nur wenn smartrev, Smartzeug da]** Jörg ist der ewige Herausforderer, und rechts stehen die knappsten Rennen, da ging es um Minuten.

**Sonst:** Rechts stehen die knappsten Rennen, da ging es um Minuten.

Selbst gegen alle 39 Kanäle gewinnt Smartzeug übrigens noch 31-mal. Gezählt haben wir nur Videos mit der Versionsnummer im Titel, wer sein Update-Video anders nennt, läuft außer Konkurrenz.

*Methode:* Release-Video = Titel mit einer Home-Assistant-Versionsnummer 20JJ.M (2018 bis 2026) und „Home Assistant“, „HA“ oder „#homeassistant“, Shorts eingeschlossen, 39 Kanäle. Je Version und Kanal das erste solche Video mit Zeitpunkt (UTC); der Browser kürt den Ersten unter den Anwesenden. Gezählt werden nur Versionen, bei denen mindestens zwei der verglichenen Kanäle ein Video haben. Videos mehr als zehn Tage vor dem Ersten des Release-Monats zählen nicht (sie meinen eine ältere Version). Ein Release-Video ohne Versionsnummer im Titel ist unsichtbar. n = 281 Release-Videos zu 55 Versionen, 2021-12-10 – 2026-10-29, Stand 30. Okt. 2026.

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

Manchmal ist die Szene erstaunlich synchron. An diesem Tag ging um 17:00:05 Uhr das erste Video online, und innerhalb von 44 Sekunden waren 10 Kanäle dabei. Das war der gemeinsame Community-Showcase, bei dem sich die deutschsprachigen Home-Assistant-Kanäle gegenseitig vorgestellt haben.

Einige von euch waren dabei und haben die Uhrzeit fast auf die Sekunde gehalten. So pünktlich waren wir mit unserem eigenen Kanal übrigens nie.

*Methode:* Lange Videos der 39 Kanäle, die am 09.09.2024 zwischen 17:00:00 und 17:01:59 Uhr Berliner Zeit erschienen sind, auf die Sekunde (published_at). n = 10 Kanäle, 2024-09-09 – 2024-09-09, Stand 30. Okt. 2026.

### 37. Weihnachten

*Jan · Schaufenster · 0,5 Min.*

Und zum Schluss des Kapitels ein Blick in den Kalender. Das typische Weihnachtsvideo der Szene kommt seit Jahren um dieselbe Zeit, letzte Saison lag der Median am 12. Dezember 2025.

**[nur wenn T-Flow Smart Home, Flotomation da]** Die Ausreißer sitzen hier im Raum: Bei T-Flow stand Weihnachten schon am 18. September 2025 vor der Tür, und bei Flo war am 19. Januar 2026 noch frohe Weihnachten.

**Sonst:** Die Ausreißer liegen weit draußen: Der früheste Weihnachtstitel kam schon im September, der späteste Weihnachtsgruß erst im Januar.

Für diese Saison zählt die Datenkrake bisher 0 Weihnachtstitel, ihr habt also noch Zeit.

**[Übergabe an Linus]**

*Methode:* Weihnachtstitel = „Weihnacht“, „Christmas“, „Advent“ oder „Nikolaus“ in irgendeiner Titelversion, die wir gesehen haben (video_titles und heutiger Titel), 39 Kanäle, Berliner Datum; Saison = 1. August bis Ende Februar. Median = mittlerer Tag der Weihnachtstitel ab August je Saison. Black Friday = „Black Friday“, „Black Week“ oder „Cyber Monday“ im Titel, je Jahr. n = 140 Videos, 2019-08-01 – 2026-10-30, Stand 30. Okt. 2026. Für Nachfragen: „Black Friday“ stand 2023 in 0 Titeln, 2024 in 21 und 2025 in 12.

## 05 Thumbnails & Titel · Linus · 5 Min.

### 38. Kapitel Thumbnails & Titel

*Linus · Kapitel · 0,25 Min.*

Letztes Kapitel: das Schaufenster, also Thumbnails und Titel. Die Datenkrake hat seit Mai 15.000 Titel und 16.300 Thumbnails gesehen.

*Methode:* Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. observation_n = wie oft eine Variante beim Abfragen auftauchte. Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. Der aktuelle Titel steht in videos.title. n = 13.896 Videos, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026.

### 39. Farbe der Szene

*Linus · Schaufenster · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Karte in Farbe]_

_[auf Klick: Auflösung]_

Das hier sind die unglaublichen Weiten der Thumbnails. Jeder Punkt ist ein Thumbnail, 12.582 Stück. Ähnliche Bilder liegen beieinander, links die dunklen, rechts die hellen. Und jetzt eure Frage: Welche Farbe hat die Szene?

[Klick] So sieht es in Farbe aus. Jeder Punkt hat die auffälligste Farbe seines Thumbnails. Für die Karte sind die Farben gerundet, nachzählen müsst ihr also nicht, das haben wir schon gemacht.

[Klick] Rot ist die häufigste echte Farbe der Szene: 27 % aller Thumbnails sind rot, und bei 18 von 34 Kanälen ist Rot die häufigste Farbe. Ungefähr genauso oft gibt es nur Bilder ganz ohne echte Farbe, also grau oder blass, und die zählen wir nicht als Farbe.

Rechts unten steht, wie viele von euch Rot als häufigste Farbe haben.

*Methode:* Thumbnail-Karte aus analysis_network (scope thumbnails): Lage x/y aus dem gespeicherten Layout (PCA der Bildmerkmale, 2000 × 2000), Farbe = auffälligste Farbe des Thumbnails (meta.color, die Farbfläche mit dem größten Produkt aus Anteil und Sättigung); nur Thumbnails der 39 Kanäle, Shorts eingeschlossen. Farbnamen nach Farbton in sechs 60°-Bereichen: rot = 330° bis 30°, gelb, grün, türkis, blau, violett; Sättigung unter 25 % = grau. „Häufigste Farbe“ eines Kanals = der häufigste der sechs Farbbereiche (grau zählt nicht), Kanäle ab 30 Thumbnails; bei Gleichstand zweier Farben zählt der Kanal für keine (top_tie). Für die Karte sind die Farben auf 4 Bit je Kanal gerundet. n = 12.582 Thumbnails, Stand 30. Okt. 2026.

### 40. Gesichter

*Linus · Zusammenhang · 0,5 Min.*

**[nur wenn T-Flow Smart Home da]** Bei T-Flow ist auf 98 % der Thumbnails ein Gesicht, praktisch auf jedem.

**Sonst:** Oben steht, wer hier im Raum fast immer ein Gesicht aufs Thumbnail nimmt.

**[nur wenn Jan Pörtner da]** Bei Jan Pörtner dagegen nur auf 13 %, da spielt die Technik die Hauptrolle.

**Sonst:** Ganz unten stehen die, bei denen die Technik die Hauptrolle spielt.

Über alle langen Videos der Szene ist auf 63 % der Thumbnails ein Gesicht. Ein Gesicht auf dem Thumbnail ist hier also eher die Regel als die Ausnahme.

**[nur wenn simon42 da]** Und jetzt zu einem Video mit sehr vielen Titeln.

**Sonst:** Titel werden übrigens fleißig getestet: 743 Videos hatten mehr als einen Titel, und welcher bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit.

*Methode:* Gesichtserkennung auf dem aktuellen Thumbnail (thumbnail_features.data.faces > 0), lange Videos der 39 Kanäle, Kanäle ab 30 Thumbnails; Szene gesamt über alle Thumbnails einschließlich Shorts. n = 12.582 Thumbnails, Stand 30. Okt. 2026.

### 41. Elf Titel

*Linus · Schaufenster · 1,25 Min. · nur wenn simon42 da*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung]_

Bei YouTube kann man für ein Video mehrere Titel testen. YouTube verteilt, wie oft welcher Titel gezeigt wird, aber welcher bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit. Simon, oben steht dein Video über das smarte Kinderzimmer. Was meint ihr: Wie viele Titel hatte es?

[Klick] Die Datenkrake hat 11 Titel gesehen. Die Liste reicht von „Our nursery might be too smart“ bis „Die Boomer haben recht“. Gewählt hat das Publikum am Ende „Was passiert, wenn ein Smart-Home-Nerd Vater wird“, und dabei ist es seitdem geblieben.

Ein Titel scheint doppelt dazustehen, „Was kann man als Smart-Home-Daddy für sein Baby machen“. Die beiden Fassungen unterscheiden sich nur darin, wie das „ü“ gespeichert ist, deshalb hat die Datenkrake sie getrennt gezählt.

Simon testet bei 31 % seiner Videos mehr als einen Titel, so oft wie kein anderer Kanal. In der ganzen Szene hatten 743 Videos mehr als einen Titel und 3.068 mehr als ein Thumbnail.

*Methode:* Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. observation_n = wie oft eine Variante beim Abfragen auftauchte. Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. Der aktuelle Titel steht in videos.title. n = 13.896 Videos, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026. Der Titel mit „Smart-Home-Daddy“ steht in beiden Unicode-Schreibweisen des „ü“ in der Liste und zählt deshalb doppelt.

### 42. Kein Rezept

*Linus · Zusammenhang · 0,75 Min.*

Gibt es ein Rezept für den Titel, der gewinnt? Wir haben alle entschiedenen Titel-Tests angeschaut, bei denen genau einer der Titel ein Fragezeichen hatte. Das sind 125 Duelle aus 248 Tests von 27 Kanälen.

Das Publikum hat 61-mal den Titel mit Fragezeichen gewählt und 64-mal den ohne. Das ist ein Münzwurf. Ob ihr im Titel eine Frage stellt, ist eurem Publikum offenbar ziemlich egal.

Und noch einmal, weil es wichtig ist: Welcher Titel bleibt, entscheidet nicht YouTube. YouTube verteilt nur, wie oft welche Version gezeigt wird, gewählt wird mit Klicks und Wiedergabezeit.

*Methode:* Entschiedene Titel-A/B-Tests der 39 Kanäle: Videos mit mindestens zwei verschiedenen Titeln in den gezeigten Titel-Thumbnail-Paaren (video_variants), veröffentlicht mindestens 16 Tage vor dem Snapshot (YouTube testet höchstens 14 Tage), deren heutiger Titel einer der getesteten ist. Jedes Paar aus heutigem und unterlegenem Titel, bei dem nur einer das Merkmal hat, zählt einmal. Gewählt hat das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. n = 472, 2026-01-15 – 2026-10-13, Stand 30. Okt. 2026. Für Nachfragen: Bei einer Zahl im Titel steht es 44 zu 50, beim Ausrufezeichen 62 zu 44; das Ausrufezeichen liegt vorn, für ein sicheres Rezept sind das aber zu wenige Duelle.

### 43. Titelwörter mit Besitzer

*Linus · Schaufenster · 1 Min.*

Zum Schluss kommen Titelwörter mit Besitzer. Manche Wörter stehen fast nur in den Titeln eines einzigen Kanals, und zu jedem von euch haben wir eins gefunden.

**[nur wenn smartrev da]** „Sowie“ gehört Jörg: Von 88 Titeln mit „sowie“ sind 83 von smartrev.

**Sonst:** Oben steht das Wort mit dem deutlichsten Besitzer hier im Raum.

**[nur wenn haus:automation da]** „FHEM-Tutorial“ steht 76-mal in einem Titel, jedes Mal bei Matthias.

**Sonst:** [eine weitere Zeile vorlesen]

**[nur wenn Tristans Smartes Heim da]** Tristan ist der Node-RED-Kanal der Szene, 89 von 123 Node-RED-Titeln sind von ihm.

**Sonst:** [eine weitere Zeile vorlesen]

**[nur wenn smartrev, haus:automation da]** Und weil wir bei Jörg sind: Den allerersten Shelly-Titel der Szene hatte smartrev am 2. September 2018. Matthias kam 22 Stunden später.

**Sonst:** Den allerersten Shelly-Titel der Szene hatte übrigens smartrev, im September 2018.

**[nur wenn smart home & more da]** smart home & more schreibt in 80 % seiner Titel „Home Assistant“.

**Sonst:** Beim mittleren Kanal steht „Home Assistant“ in 20 % der Titel.

**[nur wenn T-Flow Smart Home da]** Und T-Flow setzt in 74 % seiner Titel ein Ausrufezeichen.

**Sonst:** Ein Ausrufezeichen steht beim mittleren Kanal in 25 % der Titel.

Damit sind wir durch mit den Daten der anderen. Jetzt kommen unsere eigenen.

**[Übergabe an beide]**

*Methode:* Aktuelle Videotitel der 39 Kanäle (videos.title), Groß- und Kleinschreibung ignoriert. Je Wort: in wie vielen Titeln es steht und welcher Kanal die meisten davon hat (Besitzanteil). Gezeigt: die Wörter von Jans v2-Folie, neu gezählt (ganze Wörter). Weitere Kandidaten je Kanal: Wörter ab 4 Zeichen in mindestens 6 Titeln mit mindestens 75 % Besitzanteil, ohne Wörter aus dem eigenen Kanalnamen, sortiert nach Anzahl × Anteil. Dazu der erste Titel mit „Shelly“ unter den 39 Kanälen (heute öffentliche Videos, heutiger Titel). n = 39 Kanäle, Stand 30. Okt. 2026.

## Selbstexperiment FERNBEDIENT · Linus & Jan · 3 Min.

### 44. Selbstexperiment

*Linus & Jan · Schaufenster · 1,5 Min.*

_[Wer spricht, steht am Absatzanfang]_

_[Willkommens-Kommentare stehen nur auf der Folie, wenn das Prod-Aggregat da ist; sonst den letzten Absatz weglassen]_

[Linus] Und jetzt das Selbstexperiment aus dem Titel. Aus der Datenkrake heraus haben wir einen eigenen Kanal gegründet: FERNBEDIENT, Smart Home auf eigener Hardware, ohne fremde Cloud.

[Jan] Das Ergebnis: 2 Videos und 10 Shorts, hochgeladen an genau 2 Freitagen, dem 24. Juli 2026 und dem 7. August 2026. Zusammen haben sie 8.892 Aufrufe bekommen, 89 % davon über die Shorts.

[Linus] Allein für das erste Video haben wir 4 Titel und 4 Thumbnails getestet, ganz wie die Großen. Das Video steht jetzt bei 725 Aufrufen, über den Gewinnertitel hat also eine sehr kleine Jury entschieden.

[Jan] Und dann war Funkstille. Die Zahl rechts zählt jeden Tag weiter, seit unserem letzten Upload am 7. August 2026.

[Linus] Unser Learning: YouTube ist anstrengend. Wir haben eine Datenkrake gebaut, die frische Videos alle 5 Minuten anschaut, und selbst schaffen wir kein Video im Quartal. Großen Respekt an alle hier im Raum, die das Woche für Woche machen.

[Jan] [Nur wenn rechts Willkommens-Kommentare stehen:] Gefreut haben uns eure Kommentare unter unseren Videos, ein paar von euch haben uns in der Szene begrüßt. [Zitate vorlesen] Danke dafür.

*Methode:* Unser eigener Kanal FERNBEDIENT: Videoliste, Aufrufe = höchste gemessene Zahl je Video, summiert; A/B-Tests des ersten langen Videos = gesehene Titel (video_titles) und Thumbnails (thumbnails); Abos wie bei allen Kanälen (Tagesmaximum). Die Tage seit dem letzten Upload rechnet die Folie aus dem Datum. Willkommens-Kommentare von Creator-Accounts der 39 Kanäle kommen aus der privaten Kommentartabelle (Prod-Aggregat). n = 12 Videos, Stand 30. Okt. 2026.

### 45. Wachstums-Champion

*Linus & Jan · Zusammenhang · 1,5 Min.*

_[auf Klick: „Relativ.“ und der Vergleich rechts]_

_[Die Abo-Karte rechts ist live; ohne Netz zeigt sie den Snapshot mit Zeitstempel]_

[Jan] Und das Wachstum? Laut Kiosk sind wir der am schnellsten wachsende Kanal der Szene, plus 135 % pro Monat. Das klingt gut, bis man sieht, dass wir bei 3 Abos angefangen haben.

[Linus] Vor dem ersten Video hatten wir 24 Abos, kurz danach 86. Das nächste Video hat dann kaum noch etwas bewegt, heute stehen wir bei 103. Das letzte neue Abo kam am 18. Oktober 2026, danke an die Person, wer immer das war.

**[nur wenn simon42, Spiel und Zeug da]** [Jan] [Klick] Wobei das natürlich nur relativ gilt. Unsere 100 neuen Abos holt simon42 im Schnitt in 4,8 Stunden und Spiel und Zeug in 25, also ungefähr an einem Tag.

**Sonst:** [Jan] [Klick] Wobei das natürlich nur relativ gilt. Rechts steht, wie lange die Schnellsten hier im Raum für unsere 100 Abos brauchen, und das sind Stunden, keine Monate.

[Linus] Und der Kiosk hält uns sogar für den fleißigsten Kanal der Szene, mit 5,5 Uploads pro Woche. Gezählt hat er eben nur die 2 Freitage, an denen wir hochgeladen haben.

[Jan] Rechts läuft unsere Abozahl übrigens live mit. Sie bewegt sich selten, aber wer uns jetzt abonniert, kann seine Tat ein paar Minuten später hier auf der Folie sehen.

**[Übergabe an Jan]**

*Methode:* Abo-Verlauf FERNBEDIENT (höchster angezeigter Wert je Tag, unter 1.000 genau). „Wer wächst am schnellsten?“ wie im Kiosk: letzter Wert je Berliner Tag über die ganze Erfassung, Wachstum je 30 Tage = (letzter / erster Wert) hoch (30 / Tage) minus 1, Kanäle mit mindestens vier Messtagen und sieben Tagen Abstand. Vergleich: Abo-Zuwachs aller Kanäle im selben Zeitraum wie unserer (erster bis letzter Messtag von FERNBEDIENT), umgerechnet auf die Zeit, die sie für unseren Zuwachs brauchen. Uploads pro Woche wie im Kiosk: (Uploads − 1) / Wochen zwischen erstem und letztem Upload. n = 118 Messtage, 2026-06-28 – 2026-10-30, Stand 30. Okt. 2026.

## Danke + Fragen · Jan, Linus, Linus & Jan · 2 Min.

### 46. Hof

*Jan · Schaufenster · 0,75 Min.*

_[zu Andreas schauen]_

_[auf Klick: neuer Logbuch-Eintrag „Dieser Vortrag“, Lacher abwarten]_

_[Ist niemand aus der Liste da, wird die Live-Folie übersprungen: dann direkt zum Danke, beide]_

Wir sind heute auf einem Hof, und das Gastspiel ist in der Szene längst ein Begriff: Es kam schon in 26 Videos von 5 Kanälen vor. Im Podcast von smarterkram und T-Flow hieß es sogar, das sei neben der IFA so das größte Smart-Home-Event Deutschlands.

**[nur wenn Spiel und Zeug da]** 17 davon sind von dir, Andreas.

**Sonst:** 17 davon sind von Spiel und Zeug selbst.

Und weil wir auf einem Hof sind: Hühner kommen in 29 Videos vor. Das Wort Traktor fällt 17-mal, echt sind davon 3, der Rest sind meistens Schaltaktoren, die YouTube falsch verstanden hat.

[Klick] Und die Talks vom ersten Gastspiel in Düsseldorf gingen 271 Tage später online. Unten im Logbuch steht, wann ihr diesen Vortrag demnach erwarten könnt.

**[nur wenn Spiel und Zeug da]** Andreas, das ist liebevoll gemeint, wir warten gern.

**Sonst:** Das ist liebevoll gemeint, wir warten gern.

**[Übergabe an Linus]**

*Methode:* „Gastspiel“ in einer Titelversion, einer Beschreibung oder im Transkript (automatische Untertitel) der 39 Kanäle, ein Video zählt einmal; ein Treffer von 2021 ohne Bezug zum Event („halte das Gastspiel an“) ist ausgenommen. Kommentare zählen nicht (die Begriffs-Trends im Kiosk zählen sie mit). „Traktor“ im Transkript mit Handbewertung jedes Treffers (echt, verhörter „Aktor“, „Extraktor“, unklar); neue, unbewertete Treffer stehen in traktor_unlabelled. Hühner = „Hühner…“ (auch Hühnerstall, Hühnerklappe) in Titel, Beschreibung oder Transkript. n = 26 Videos, Stand 30. Okt. 2026.

### 47. Live: Aufrufe im Raum

*Linus · Zusammenhang · 0,5 Min.*

_[Die Zahl ist live; ohne Netz zeigt die Folie die Aufrufe eurer Videos der letzten Tage mit Zeitstempel, dann den letzten Absatz sagen]_

Und während wir hier geredet haben, ist da draußen einiges passiert. Die Zahl zählt, wie viele Aufrufe eure Videos der letzten Tage seit Beginn dieses Vortrags bekommen haben, live aus der offenen Schnittstelle der Datenkrake.

[Ohne Netz:] Die Zahl hier ist der letzte Stand vor dem Vortrag, live nachschauen könnt ihr nachher am Stand.

**[nur wenn Spiel und Zeug da]** Ganz oben in der Liste steht das neueste Video von Andreas. Es ist Samstag, ihr wisst inzwischen, was das heißt.

**Sonst:** Rechts steht, bei wem gerade am meisten dazukommt.

Und damit kommen wir zum Schluss.

**[Übergabe an beide]**

*Methode:* Basis für den Live-Zähler: je Kanal die Videos der sieben Tage vor dem Snapshot mit ihrer letzten Aufrufzahl und deren Messzeit (genau das, was die offene API liefert); der Browser summiert die Anwesenden und zieht beim ersten Abruf nach Vortragsbeginn diese Werte ab. Dazu das neueste lange Video von Spiel und Zeug. Aufrufe seit dem 24.08.2026 zählen ab dem ersten Bild. n = 75 Videos, 2026-10-23T03:09:50 – 2026-10-30T03:09:50, Stand 30. Okt. 2026.

### 48. Danke

*Linus & Jan · Titel · 0,75 Min.*

_[auf Klick: Assist-Dialog „Datenkrake“, dann Fragen]_

[Jan] „Danke“ ist das häufigste Gefühl in euren Kommentarspalten, es steht da 116.442-mal.

[Linus] Also geben wir es zurück: an alle Creator hier im Raum, an alle, die erklären, antworten, herzen und hochladen, und an die Community, die das alles kommentiert.

**[nur wenn Spiel und Zeug da]** [Jan] [zu Andreas schauen] Und ganz besonders an Andreas und Spiel und Zeug fürs Gastgeben.

**Sonst:** [Jan] Und ganz besonders an Spiel und Zeug fürs Gastgeben.

[Linus] [Klick] Fragen gern jetzt, oder nachher am Stand, da könnt ihr selbst in den Daten stöbern.

*Methode:* Absichten laut Kommentar-Auswertung der Kanäle (analysis_comments_channel.intentsTotal, Schlagwortsuche: gezählt werden Treffer, ein Kommentar kann mehrere haben), über die 39 Kanäle summiert; Antworten der Creator zählen mit. Korrektur = Formulierungen wie „stimmt nicht“, „kleiner Fehler“, „kleine Korrektur“. n = 614.027 Kommentare, Stand 30. Okt. 2026. Die offenen Daten der Datenkrake (ohne Kommentare) liegen unter open.datenkrake.gastspiel.rath.li.
