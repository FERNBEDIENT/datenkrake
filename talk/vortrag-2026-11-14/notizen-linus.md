# Notizen Linus

YouTube Mining · Gastspiel, 14. Nov. 2026 · Linus. Daten: 30. Okt. 2026. Erzeugt 30. Okt. 2026, 19:38 Uhr aus deck/data/notizen.json; Anwesenheit laut data/anwesend.json (15 von 39 Kanälen).

Absätze mit **[nur wenn … da]** gelten nur, wenn die Person im Raum ist; sonst gilt der Satz unter **Sonst:**.

## Start · ab Folie 6

**Stichwort davor** (Jan, Folie 5 Warum?): „Die Technik dahinter erklärt euch Linus.“ [Übergabe an Linus]

### 6. Wie?

*Linus · Zusammenhang · 1,25 Min.*

_[Die Karte rechts zählt live die neuen Messwerte seit Vortragsbeginn; ohne Netz zeigt sie das Tempo der letzten Woche mit Datum]_

_[Wirkt der Zähler träge, ist das normal: Die Datenkrake schreibt nicht jede Stunde gleich viel]_

Damit ihr wisst, woher die Zahlen kommen: Die Datenkrake fragt YouTube anonym ab, also genau die Daten, die jeder im Browser sieht. Frische Videos schaut sie sich alle 5 Minuten an, ältere seltener. Gespeichert wird alles Öffentliche: Titel, Thumbnails, Aufrufe, Kommentare, Transkripte, und jede nachträgliche Änderung.

Seit Mai sind rund 4 Mio. Messwerte zusammengekommen, im Schnitt alle 3,4 Sekunden einer, in der letzten Woche eher alle 4,6. 635 neue Videos haben wir in den ersten zehn Minuten nach dem Upload erwischt, 121 sogar in der ersten Minute, die meisten davon geplante Premieren, die wir schon vorher kannten. Dazu kommen 8.100 Transkripte mit 17 Mio. gesprochenen Wörtern.

Dahinter stecken Node, TypeScript und PostgreSQL, vorne die Kioske am Stand. Und weil die Datenkrake nicht pausiert, nur weil wir hier reden, zählt die Karte rechts mit, wie viele neue Messwerte seit Beginn dieses Vortrags reingekommen sind.

**[nur wenn haus:automation da]** Wie geduldig sie dabei ist, sieht man am besten an einem Kanal hier im Raum.

**Sonst:** Geduldig ist sie auch: Von 977.000 Abfragen der Abozahl zeigte nur 0,3 % eine andere Zahl als die davor, weil YouTube große Abozahlen grob rundet. Welche Kanäle heute hier sind, zeigt euch Jan. [Übergabe an Jan]

*Methode:* Messwerte = Zeilen in video_stats und channel_stats der 39 Kanäle seit dem ersten Messwert. Tempo zweimal, je als Sekunden pro Messwert und Messwerte pro Minute: im Schnitt seit dem Start (seconds_per_measurement, per_minute_since_start) und in den sieben Tagen vor dem Snapshot (…_last_week). Transkripte = Videos mit ausgewerteten Untertiteln (analysis_video), Wörter = Wortzahl dieser Auswertung. Videos, die nach dem Start der Erfassung erschienen sind: erste Messung höchstens zehn Minuten nach der Veröffentlichung (from_first_ten_minutes, früher from_first_minutes) bzw. höchstens eine Minute danach (from_first_minute), davon schon vor der Veröffentlichung abgefragt (geplante Premieren und Streams). n = 4.007.641 Messwerte, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026. Von den 121 Videos aus der ersten Minute hatten wir 114 schon vor der Veröffentlichung abgefragt.

### 7. Abfragen

*Linus · Schaufenster · 0,75 Min. · nur wenn haus:automation da*

Matthias, wir haben deine Abozahl seit Mai 26.646-mal abgefragt. Geändert hat sie sich genau 1-mal, zuletzt im Juli 2026, und seitdem steht sie bei 137.000.

Das liegt übrigens an YouTube und nicht an dir: Große Abozahlen zeigt YouTube so grob gerundet an, dass sich die Anzeige nur in großen Sprüngen bewegt. Über die ganze Szene hat nur 0,3 % aller 977.000 Abfragen eine andere Zahl gezeigt als die davor.

Wir fragen also ziemlich oft nach und erfahren dabei ziemlich selten etwas Neues. Bei 530 Videos haben wir sogar öfter nachgeschaut, als sie Aufrufe hatten, da waren wir dann wohl das treueste Publikum. Welche Kanäle heute hier sind, zeigt euch Jan.

**[Übergabe an Jan]**

*Methode:* Jede Abfrage der Abozahl (channel_stats) der 39 Kanäle seit Beginn der Erfassung; „Änderung“ = die angezeigte Zahl ist anders als bei der Abfrage davor. YouTube zeigt große Abozahlen auf drei Stellen gerundet, über 100.000 bewegt sich die Anzeige also erst nach 1.000 neuen Abos; die echte Zahl ändert sich öfter. Für die Notiz: Videos, die wir öfter abgefragt haben (Zeilen in video_stats), als sie Aufrufe hatten (höchste gemessene Zahl). n = 976.516 Abfragen, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026. Beim Spitzenreiter unter den öfter abgefragten als angesehenen Videos stehen 721 Abfragen gegen 110 Aufrufe.

**Danach** übernimmt Jan mit Folie 8 Raum: „Von den 39 Kiosk-Kanälen sind heute 15 vertreten.“

## 01 Videos & Shorts · ab Folie 10

**Stichwort davor** (Jan, Folie 9 Festland): „Mit euren Videos geht es bei Linus weiter.“ [Übergabe an Linus]

### 10. Kapitel: Videos & Shorts

*Linus · Kapitel · 0,25 Min.*

Kapitel eins, nicht ganz unlogisch: Videos und Shorts. Davon haben wir 13.899 in den Daten.

*Methode:* Alle Videos der Videolisten der 39 Kanäle, n = 13.899, davon 4.239 Shorts, Stand 30. Okt. 2026.

### 11. Erste Videos

*Linus · Schaufenster · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Namen zeigen, Auflösung]_

Klein angefangen haben wir alle mal. Jeder Punkt hier ist das erste Video von jemandem, der heute da ist, nur die Namen sind noch aus. Wessen erstes Video ist das älteste hier im Raum? Ruft ruhig rein.

**[nur wenn Tristans Smartes Heim da]** [Klick] Es ist Tristan. Sein erstes Video ist vom 21. Februar 2008 und heißt „EEE Pc Touchscreen Kalibrierung & Tests“. Danach kamen 4.698 Tage Funkstille, und dann ging es weiter, als wäre nichts gewesen.

**Sonst:** [Klick] [Rechts in Orange steht, wessen erstes Video das älteste im Raum ist: Kanal und Datum vorlesen]

**[nur wenn Spiel und Zeug da]** Andreas hat am 10. Februar 2014 mit „Sonos Play:1 unboxing - Spiel & Zeug“ angefangen, am selben Tag kam noch ein Chromecast hinterher.

**Sonst:** Daneben stehen die Anfänge der anderen, lest ruhig mit.

**[nur wenn verdrahtet, haus:automation da]** Stefan startete mit „homematic Teil 1 - Einführung“, Matthias mit „FHEM mit Siri über iPhone steuern“, da war also früh klar, wohin die Reise geht.

**Sonst:** Bei vielen fing es mit dem an, was damals Smart Home hieß: Homematic, FHEM oder Siri.

Unter allen 39 Kiosk-Kanälen ist übrigens CTech&Media am längsten durchgehend dabei, seit September 2011.

*Methode:* Ältestes noch öffentliches Video je Kanal in der Videoliste (Veröffentlichung in Berliner Zeit); „durchgehend dabei seit“ = erstes Video nach der letzten Pause von mehr als einem Jahr. n = 39 Kanäle, Stand 30. Okt. 2026.

### 12. Shorts

*Linus · Zusammenhang · 1 Min.*

Auf diesem Chart sieht man den Aufstieg der Shorts. Die gestrichelte Linie ist ihr offizieller Start in Deutschland, der 14. Juli 2021. Die Szene hat sich danach etwas Zeit gelassen: 2021 waren es 17 Shorts, 2022 schon 137.

Und 2026 ist es dann so weit: Zum ersten Mal gibt es mehr Shorts als lange Videos, 1.517 gegen 1.413. Lange Videos gibt es dabei kaum weniger, 2025 waren es 1.802. YouTube wird also ein bisschen TikTok, oder vereinfacht gesagt: Es muss mehr hoch als breit sein.

Die paar Shorts vor der Linie sind ältere Kurzclips, die YouTube nachträglich als Shorts führt.

**[nur wenn Flotomation da]** Rekord im Raum ist Flo: 276 seiner 316 Videos sind Shorts.

**Sonst:** Rechts steht, wer hier im Raum am meisten hochkant filmt.

**[nur wenn Jan Pörtner da]** Und wie viele Shorts an einen einzigen Tag passen, zeigt uns gleich Jan Pörtner.

**Sonst:** Den Tagesrekord hält übrigens Jan Pörtner mit 63 Shorts an einem einzigen IFA-Tag.

*Methode:* Shorts-Kennung je Video (is_short) aus den Videolisten der 39 Kanäle, Jahr der Veröffentlichung in Berliner Zeit; nur Videos, die heute noch öffentlich sind, frühe Jahre sind dadurch unterschätzt; das laufende Jahr bis zum Snapshot. Shorts vor dem Start in Deutschland sind ältere Kurzclips, die YouTube nachträglich als Shorts führt. Startdatum 14.07.2021: Ankündigung im offiziellen YouTube-Blog zum Start von YouTube Shorts in Deutschland (blog.youtube, deutsche Ausgabe), übernommen aus Jans v2; offline nicht nachgeprüft. n = 13.899 Videos, 2008-02-21 – 2026-10-30, Stand 30. Okt. 2026. Von den 45 Shorts vor dem Start stammen 30 von SmarthomeAssistent.

### 13. IFA

*Linus · Schaufenster · 0,5 Min. · nur wenn Jan Pörtner da*

Jan Pörtner, am 7. September 2026 hast du 63 Shorts hochgeladen, an einem einzigen Tag, von der IFA. Auf der Folie seht ihr den September Tag für Tag, und dieser Tag ragt ziemlich heraus. Der nächstgrößte Upload-Tag unter allen 39 Kanälen kommt auf 27.

Zum Vergleich: Wir haben für unseren eigenen Kanal einen ganzen Sommer gebraucht, um 10 Shorts hochzuladen, aber dazu kommen wir später noch.

*Methode:* Uploads (lange Videos und Shorts) je Kalendertag in Berliner Zeit; Jan Pörtner im September 2026 und der Tag mit den meisten Uploads eines Kanals überhaupt (39 Kanäle). 2026-09-01 – 2026-09-30, Stand 30. Okt. 2026.

### 14. Länger

*Linus · Zusammenhang · 0,75 Min.*

_[Mit Kanalzeilen: Ring = 2019, Punkt = heute]_

Die Videos werden länger. Damit wir dabei nicht nur messen, dass neue Kanäle dazugekommen sind, vergleichen wir dieselben Kanäle: alle, die 2019 und dieses Jahr genug lange Videos hatten. Das sind 9.

Bei 9 von 9 sind die Videos heute länger, im Median 1,6-mal so lang. Lange Livestreams haben wir dafür rausgelassen, die würden sonst alles verzerren.

**[nur wenn Spiel und Zeug da]** Andreas zum Beispiel: 11,5 Minuten waren es 2019, heute 18,7.

**Sonst:** [eine Zeile von der Folie vorlesen]

**[nur wenn Alex Kly da]** Den längsten Median der ganzen Szene hat übrigens Alex, 29,3 Minuten je Video. Wir nehmen an, das liegt an der Gründlichkeit.

**Sonst:** Den längsten Median der ganzen Szene hat übrigens Alex Kly mit 29,3 Minuten je Video.

*Methode:* Median der Länge (duration_s) langer Videos je Veröffentlichungsjahr, 39 Kanäle; Premieren mitgezählt (YouTube markiert sie wie Livestreams), Livestreams über einer Stunde nicht; Jahre mit mindestens 40 Videos, das laufende Jahr bis zum Snapshot. Je Kanal Median ab 20 Videos. Vergleichsjahr nach Regel (base): das erste Jahr mit mindestens 10 Kanälen und 200 langen Videos; dazu derselbe Vergleich nur innerhalb derselben Kanäle (same_channel: Median der Faktoren je Kanal, Kanäle mit je mindestens 10 langen Videos in beiden Jahren). factor_vs_2014 vergleicht mit 2014 (72 Videos von 2 Kanälen) und zeigt vor allem, dass neue Kanäle dazukamen. Vergleich: Kanäle mit mindestens 10 langen Videos 2019 und 2026. Über alle Kanäle: 11,8 Minuten 2019, 15,6 heute. n = 9.482 Videos, 2013-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 15. Acht Minuten

*Linus · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Auflösung zeigen]_

Jetzt wird es kurz technisch, aber mit Rätsel. Das hier zählt, wie viele lange Videos wie lang sind, fein aufgeteilt. Was passiert hier bei 8:00 Minuten? Schaut genau hin.

[Klick] Ab 8:00 Minuten darf YouTube Werbung mitten ins Video setzen. Und knapp über der Grenze gibt es 1,8-mal so viele Videos wie knapp darunter, 183 gegen 104.

Genau auf der Grenze enden übrigens nur 6 Videos, ganz knapp darüber schon 28. Wer kurz vor der Grenze fertig ist, findet offenbar noch einen Satz für den Schluss.

Bei den älteren Videos, als die Grenze noch woanders lag, gibt es den Sprung nicht, da liegt das Verhältnis bei 0,8.

*Methode:* Lange Videos (ohne Shorts, Premieren und Livestreams mitgezählt) je 10-Sekunden-Klasse zwischen 6:00 und 10:00 Minuten, ab 2022 gegen bis 2019; Verhältnis = Videos mit 8:00 bis 8:29 zu Videos mit 7:30 bis 7:59, ab 2022. Ab acht Minuten erlaubt YouTube Werbung mitten im Video. n = 1.130 Videos, 2022-01-01 – 2026-10-30, Stand 30. Okt. 2026.

### 16. Abos

*Linus · Zusammenhang · 0,75 Min.*

**[nur wenn simon42 da]** Simon, seit Juni gingen 33 % aller neuen Abos der ganzen Szene an dich, 66.000 von 198.000.

**Sonst:** Seit Juni gingen 33 % aller neuen Abos der ganzen Szene an einen einzigen Kanal, an simon42.

**[nur wenn smarterkram da]** Relativ, also gemessen an der eigenen Größe, wächst hier im Raum nur einer genauso schnell: Olli. smarterkram ist seit Juni um 33 % gewachsen, simon42 um 32 %. YouTube rundet die Abozahlen, also nennen wir das ehrlich gleichauf.

**Sonst:** Relativ, also gemessen an der eigenen Größe, kommt hier im Raum niemand an dieses Tempo heran.

**[nur wenn Spiel und Zeug da]** Andreas, du hast als größter Kanal der Szene seit Juni 13.000 neue Abos dazubekommen. Bei deiner Größe ist das relativ ein kleinerer Schritt, absolut aber eine ganze Menge Leute.

**Sonst:** Spiel und Zeug, der größte Kanal der Szene, hat seit Juni 13.000 neue Abos dazubekommen, relativ ein kleinerer Schritt, absolut eine ganze Menge Leute.

**[nur wenn Richard Polzer da]** Aber auch kleine Kanäle können springen, und dafür gibt es ein schönes Beispiel hier im Raum.

**Sonst:** Kleine Kanäle können übrigens auch springen: Bei Richard Polzer hat ein einziges Video über seinen Serverschrank im Oktober 103 neue Abos gebracht, nach 7 in den Monaten davor. Was ihr in euren Videos sagt, erzählt euch jetzt Jan. [Übergabe an Jan]

*Methode:* Abo-Zuwachs je Kanal = höchster angezeigter Wert am letzten Messtag minus höchster Wert am 20.06.2026, dem ersten Tag, an dem alle Kanäle außer FERNBEDIENT schon gemessen wurden (Tagesmaxima, damit Fehlmessungen der ersten Abfrage nicht zählen; FERNBEDIENT ab seinem ersten Messtag). YouTube rundet große Abozahlen auf drei Stellen, kleine Zuwächse großer Kanäle sind deshalb ungenau. Anteil = Zuwachs des Kanals / Netto-Zuwachs aller 39 Kanäle; relativ = Zuwachs / Startwert (wegen der Rundung bei großen Kanälen etwa ±0,5 Prozentpunkte). n = 39 Kanäle, 2026-06-20 – 2026-10-30, Stand 30. Okt. 2026.

### 17. Serverschrank

*Linus · Zusammenhang · 0,75 Min. · nur wenn Richard Polzer da*

Und jetzt kommt mein Lieblingsgraph. Richard, von Juni bis Mitte Oktober hast du 7 Abos dazugewonnen. Dann kam am 18. Oktober 2026 dein Video „Endlich Ordnung im Serverschrank - UniFi 10 Gbits/s Netz“, und bis Ende Oktober kamen 103 neue Abos dazu. Rechts an der Kurve steht, wie schnell das ging.

Das Video steht bei 32.200 Aufrufen, das ist 55-mal so viel, wie der Kanal vorher Abonnenten hatte. Bei kleinen Kanälen zeigt YouTube die Abozahl übrigens genau an, das hier ist also echtes Wachstum und kein Rundungssprung.

Falls ihr also noch ein Thema sucht: Ein aufgeräumter Serverschrank scheint zu ziehen. Was ihr in euren Videos sagt, erzählt euch jetzt Jan.

**[Übergabe an Jan]**

*Methode:* Angezeigte Abozahl von Richard Polzer, höchster Wert je Tag seit dem ersten Messtag (unter 1.000 zeigt YouTube die genaue Zahl); das Video mit „Serverschrank“ im Titel mit seinen Aufrufen je Tag (nach der Zählumstellung vom 24.08.2026, also nicht mit seinen älteren Videos vergleichbar). Vergleich: Aufrufe je Abo bei allen Videos der 39 Kanäle aus derselben Zeit (ab zwei Tagen vor dem Upload bis zum Snapshot, Abozahl am Tag vor dem Upload). 2026-06-04 – 2026-10-30, Stand 30. Okt. 2026. Mit Richards älteren Videos vergleichen wir die Aufrufe nicht, weil YouTube seit dem 24. August anders zählt.

**Danach** übernimmt Jan mit Folie 18 Kapitel 02: Wie die Szene spricht: „Kapitel zwei: Wir haben zugehört.“

## 03 Kommentare · ab Folie 27

**Stichwort davor** (Jan, Folie 26 Ciao): „Was danach unter euren Videos passiert, zeigt euch Linus.“ [Übergabe an Linus]

### 27. Kapitel: Kommentare

*Linus · Kapitel · 0,25 Min.*

Kapitel drei: die Kommentarspalten, also der Ort, an dem eure Videos weitergehen. Wir haben 615.000 Kommentare gesammelt, 153.000 davon sind Antworten der Creator, und wie viele davon von euch hier im Raum kommen, steht oben.

*Methode:* Kommentar-Auswertung je Kanal (analysis_comments_channel) über die 39 Kanäle summiert: alle gesammelten Kommentare samt Antworten (bis zu 500 Kommentare der obersten Ebene je Video und ihre Antworten); Antworten = alle gesammelten Antworten, davon vom Creator selbst = Antworten des Kanal-Accounts unter eigenen Videos. Je Kanal in rows, damit der Browser die Anwesenden summieren kann. n = 39 Kanäle, Stand 30. Okt. 2026.

### 28. Stimmung

*Linus · Zusammenhang · 1 Min.*

Was steht eigentlich in den Kommentaren? Die Datenkrake sucht nach typischen Formulierungen. Enttäuschung, also „leider“, „schade“ und Ähnliches, kommt 55.000-mal vor. Dank kommt 2,1-mal so oft, 117.000-mal.

Fairerweise muss man sagen: Eure eigenen Antworten zählen mit, das sind 25 % aller Kommentare, ein Teil des Danks kommt also von euch selbst. Ihr bedankt euch eben auch gern.

Dahinter folgen Lob, Kaufabsichten und Wie-Fragen, also ungefähr das, was man von einem Publikum erwartet, das gern selbst bastelt.

Und mein Lieblingswert steht gar nicht auf der Folie: Nur etwa jeder 354. Kommentar korrigiert euch, mit Sätzen wie „stimmt nicht“ oder „kleiner Fehler“. Entweder macht ihr sehr wenige Fehler, oder euer Publikum ist sehr höflich.

*Methode:* Absichten laut Kommentar-Auswertung der Kanäle (analysis_comments_channel.intentsTotal, Schlagwortsuche: gezählt werden Treffer, ein Kommentar kann mehrere haben), über die 39 Kanäle summiert; Antworten der Creator zählen mit. Korrektur = Formulierungen wie „stimmt nicht“, „kleiner Fehler“, „kleine Korrektur“. n = 614.539 Kommentare, Stand 30. Okt. 2026.

### 29. Herzen

*Linus · Zusammenhang · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Rangliste zeigen, die Automation schaltet um]_

Ihr könnt Kommentare unter euren Videos mit einem Herz markieren. Wer von euch verteilt die meisten Herzen, gemessen an den Kommentaren eurer Zuschauer?

**[nur wenn Smartzeug da]** [Klick] Es ist Ugur: Smartzeug herzt 91 % der Kommentare von anderen. Und rechts steht, wie viel er antwortet: im Schnitt 0,9 Antworten auf jeden Kommentar von anderen.

**Sonst:** [Klick] [Überschrift vorlesen: wer hier im Raum am großzügigsten herzt] Rechts steht, wie oft derselbe Kanal antwortet.

**[nur wenn Flotomation, Richard Polzer da]** Flo und Richard liegen mit 83 % und 80 % knapp dahinter.

**Sonst:** [die nächsten Zeilen vorlesen]

**[nur wenn Spiel und Zeug da]** Andreas steht ganz unten, bei 1,1 %. Bei 147.000 Kommentaren von anderen wäre so eine Quote aber auch eine Lebensaufgabe.

**Sonst:** Bei sehr großen Kommentarspalten ist eine hohe Quote übrigens kaum zu schaffen.

Gezählt haben wir nur Kommentare von anderen, eure eigenen Antworten nicht. Insgesamt haben die Creator der Szene 102.000 Herzen verteilt.

*Methode:* Herz-Quote = Kommentare mit Herz vom Creator geteilt durch die gesammelten Kommentare des Kanals. heart_share_others (neu, die bessere Zahl) teilt nur durch die Kommentare anderer, also ohne die Antworten des Kanal-Accounts selbst (analysis_comments_channel: totalComments − creatorReplies); heart_share (alt) teilt durch alle Kommentare samt eigenen Antworten. Ob ein Creator auch eigene Antworten herzt, steht nicht in den offenen Daten. Kanäle ab 200 Kommentaren. Bei sehr großen Kommentarspalten ist eine hohe Quote kaum zu schaffen. n = 37 Kanäle, Stand 30. Okt. 2026. Antworten: Antworten des Kanal-Accounts unter eigenen Videos (analysis_comments_channel.creatorReplies), Kanäle ab 200 Kommentaren. replies_per_100 (alt) = je 100 gesammelte Kommentare der obersten Ebene (totalComments − fetchedReplies), über 100 heißt: mehr Antworten als neue Kommentare. replies_per_100_others (neu) = je 100 Kommentare anderer, also alle gesammelten Kommentare samt Antworten anderer, ohne die eigenen Antworten (totalComments − creatorReplies); share_of_others ist dieselbe Zahl als Anteil.

### 30. Emoji

*Linus · Schaufenster · 1 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Namen]_

_[Sind „Besuch“ und „Top-Kommentar“ in der Folienliste durchgestrichen (Daten fehlen noch), endet Kapitel 03 hier: letzten Absatz sagen, dann Übergabe an Jan]_

Und jetzt eine Runde Emoji-Raten. Bei den meisten von euch steht der Daumen vorn, das wäre ein langweiliges Raten. Deshalb seht ihr hier je Kommentarspalte das Emoji, das dort auffällig oft vorkommt, verglichen mit dem Rest der Szene. Die Namen sind noch versteckt. Wer erkennt seine Kommentarspalte wieder?

**[nur wenn simon42 da]** [Klick] Bei Simon ist es das blaue Herz, und zwar öfter als bei allen anderen Kanälen zusammen. Vermutlich zu einem guten Teil von Simon selbst, denn eure Antworten zählen hier mit.

**Sonst:** [Klick] Wo es nach Handschrift aussieht, ist es oft die eigene, denn die Antworten der Creator zählen mit.

**[nur wenn Spiel und Zeug da]** Bei Andreas lacht die Kommentarspalte, da steht der Smiley mit den Lachtränen.

**Sonst:** [eine Spalte heraussuchen und vorlesen]

**[nur wenn Smartzeug da]** Bei Ugur guckt sie eher skeptisch.

**Sonst:** [weiter]

**[nur wenn Jan Pörtner da]** Und bei Jan Pörtner ist es der Pfeil nach rechts. Den hat sonst kein Kanal unter seinen 15 häufigsten Emoji.

**Sonst:** [weiter]

[Nur wenn „Besuch“ und „Top-Kommentar“ übersprungen werden:] Damit sind wir durch die Kommentarspalten. Jan erzählt euch jetzt, wann die Szene das alles eigentlich hochlädt. [Übergabe an Jan]

*Methode:* Die häufigsten Emoji in allen gesammelten Kommentaren je Kanal (analysis_comments_channel.topEmojis, die 15 häufigsten je Kanal, jedes Vorkommen gezählt, Antworten der Creator eingeschlossen). Auf der Folie steht je Kanal sein eigenes Emoji: das mit dem größten Faktor zwischen seinem Anteil in dieser Kommentarspalte und seinem Anteil in allen 39 (mindestens 10-mal; Hauttöne und Varianten zusammengefasst); zwei Kanäle zeigen nie dasselbe. „Öfter als bei allen anderen zusammen“ gilt nur, wenn es auch die obere Grenze schlägt: bei Kanälen ohne das Emoji unter ihren 15 zählt die kleinste Zahl ihrer Liste. rows und rows_merged sind die ersten fünf je Kanal (rows_merged mit zusammengefassten Hauttönen), values die Zahl der Kanäle mit demselben ersten Emoji. n = 39 Kanäle, Stand 30. Okt. 2026.

### –. Besuch

*Linus · Zusammenhang · 1 Min. · wird zurzeit übersprungen (skip der Folie)*

_[Folie erscheint erst, wenn das Prod-Aggregat im Datenstand liegt und mindestens drei aus der Liste da sind; bis dahin wird sie übersprungen]_

_[Überschrift vorlesen, mit Augenzwinkern]_

Ihr besucht euch auch gegenseitig. Gezählt haben wir nur eure Kanal-Accounts, also Kommentare, die ein Creator unter den Videos eines anderen Creators hier im Raum hinterlassen hat. Wer hier gleich auftaucht, hat das also selbst öffentlich unter das Video eines Kollegen geschrieben.

Die Überschrift sagt, wer von euch schon bei allen anderen hier war. Die Linie im Diagramm heißt: bei allen anderen im Raum schon kommentiert.

Und rechts steht die stille Verehrung: Wer dort steht, hat beim anderen oft kommentiert, und zurück kam bisher nichts, heute Abend wäre also eine gute Gelegenheit.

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

*Methode:* Rangliste aller gesammelten Kommentare unter Videos der 39 Kanäle nach Likes (private Kommentartabelle, Prod-Aggregat): Text, Likes, Videotitel und Kanal, ohne Verfasser. Offen verfügbar ist nur die Grundgesamtheit. n = 614.539 Kommentare, Stand 30. Okt. 2026.

**Danach** übernimmt Jan mit Folie 31 Kapitel: Rhythmus: „Kapitel vier: Rhythmus.“

## 05 Thumbnails & Titel · ab Folie 38

**Stichwort davor** (Jan, Folie 37 Weihnachten): „Und damit das Weihnachtsvideo dann auch jemand anklickt, übernimmt jetzt Linus.“ [Übergabe an Linus]

### 38. Kapitel Thumbnails & Titel

*Linus · Kapitel · 0,25 Min.*

Kapitel fünf: das Schaufenster, also Thumbnails und Titel. Und das Schaufenster wird ständig umgeräumt: 396 Videos hatten mehr als einen Titel, 3.100 mehr als ein Thumbnail.

*Methode:* Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. Titel werden vor dem Zählen vereinheitlicht (Unicode NFC, sonst zählt ein „ü“ aus zwei Zeichen als eigener Titel). Nicht gezählt werden YouTubes automatische Übersetzungen: ein Titel, der genau einmal gesehen wurde, kein deutsches Merkmal hat (Umlaut, ß oder eines von gut 50 häufigen deutschen Wörtern) und zu einem Video gehört, das einen Titel mit deutschem Merkmal hat. observation_n = in wie vielen unserer Abfragen der Titel auftauchte (keine Aufrufe). Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. n = 13.899 Videos, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026.

### 39. Farbe der Szene

*Linus · Schaufenster · 1,25 Min.*

_[Raum raten lassen, 10 s]_

_[auf Klick: Farben zeigen]_

_[auf Klick: nur warme Töne, Auflösung]_

Das hier sind die unglaublichen Weiten der Thumbnails. Jeder Punkt ist ein Thumbnail, 12.583 Stück, ähnliche Bilder liegen beieinander, links die dunklen, rechts die hellen. Und jetzt eure Frage: Welche Farbe hat die Szene?

[Klick] So sieht es in Farbe aus, jeder Punkt in der auffälligsten Farbe seines Thumbnails. Für die Karte sind die Farben gerundet, nachzählen müsst ihr also nicht.

[Klick] Und jetzt nur die warmen Töne, von Rot über Orange bis Braun und Hautfarbe: 27 % aller Thumbnails, und bei 18 von 34 Kanälen ist das der häufigste Bereich. Kräftiges, sattes Rot sind dagegen nur 4,3 %. Wer auf Rot getippt hat, liegt also nur halb richtig.

Die häufigste einzelne Farbe ist übrigens Braun mit 15 %, und 41 % der auffälligsten Farben sind fast schwarz. Rechts unten steht, bei wie vielen von euch warme Töne vorn liegen.

*Methode:* Thumbnail-Karte aus analysis_network (scope thumbnails): Lage x/y aus dem gespeicherten Layout (PCA der Bildmerkmale, 2000 × 2000), Farbe = auffälligste Farbe des Thumbnails (meta.color, die Farbfläche mit dem größten Produkt aus Anteil und Sättigung); nur Thumbnails der 39 Kanäle, Shorts eingeschlossen. Feine Farbnamen (bucket_fine): Helligkeit unter 25 % = dunkel, Sättigung unter 25 % = grau; sonst nach Farbton: rot 345° bis 15° (nur kräftig: Sättigung ab 50 %, Helligkeit ab 40 %, sonst braun), orange 15° bis 45° (nur kräftig: Sättigung und Helligkeit ab 60 %, sonst braun, das fängt Haut- und Holztöne), gelb bis 70°, grün bis 170°, türkis bis 200°, blau bis 260°, violett bis 300°, pink bis 345°. Warm (warm_*, die frühere „rot“-Zahl) = Farbton 330° bis 30° mit Sättigung ab 25 %, also Rot, Orange, Braun und Haut zusammen. „Häufigste Farbe“ eines Kanals = der häufigste Farbname ohne grau und dunkel, Kanäle ab 30 Thumbnails; bei Gleichstand zweier Farben zählt der Kanal für keine (top_tie, top_fine_tie). Für die Karte sind die Farben auf 4 Bit je Kanal gerundet; points = [x, y, Index in palette, Index in channel_keys, warm 0/1], warm aus der echten Farbe nach derselben Regel wie warm_share. n = 12.583 Thumbnails, Stand 30. Okt. 2026.

### 40. Gesichter

*Linus · Zusammenhang · 0,5 Min.*

**[nur wenn T-Flow Smart Home da]** Bei T-Flow ist auf 98 % der Thumbnails ein Gesicht, praktisch auf jedem.

**Sonst:** Oben steht, wer hier im Raum fast immer ein Gesicht aufs Thumbnail nimmt.

**[nur wenn Jan Pörtner da]** Bei Jan Pörtner dagegen nur auf 13 %, da spielt die Technik die Hauptrolle.

**Sonst:** Ganz unten stehen die, bei denen die Technik die Hauptrolle spielt.

Über alle langen Videos der Szene ist auf 63 % der Thumbnails ein Gesicht, eher die Regel als die Ausnahme.

**[nur wenn Spiel und Zeug da]** Andreas liegt übrigens mit 79 % irgendwo in der Mitte.

**Sonst:** [weiter]

**[nur wenn simon42 da]** Und jetzt kommen wir zu einem Video mit sehr vielen Titeln.

**Sonst:** Titel werden übrigens fleißig getestet, und welcher bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit.

*Methode:* Gesichtserkennung auf dem aktuellen Thumbnail (thumbnail_features.data.faces > 0), lange Videos der 39 Kanäle, Kanäle ab 30 Thumbnails; Szene gesamt über alle Thumbnails einschließlich Shorts. n = 12.583 Thumbnails, Stand 30. Okt. 2026.

### 41. Zehn Titel

*Linus · Schaufenster · 1,25 Min. · nur wenn simon42 da*

_[Raum raten lassen, 10 s]_

_[auf Klick: Titelverlauf zeigen]_

_[zwei, drei Titel aus der Liste vorlesen]_

Bei YouTube kann man für ein Video mehrere Titel testen. YouTube verteilt, wie oft welcher Titel gezeigt wird, aber welcher bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit. Simon, oben steht dein Video vom 18. Oktober 2026. Was meint ihr: Wie viele Titel hatte es?

[Klick] Es waren 10, so viele wie bei keinem anderen Video, das wir gesehen haben. [Titel vorlesen] Oben steht der Titel, den das Video am 30. Okt. 2026 trug. [Wenn darunter „Test läuft noch“ steht:] Entschieden ist da noch nichts. Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit.

Dein Video über das smarte Kinderzimmer aus dem Mai hatte übrigens 9 Titel, bis hin zu „Die Boomer haben recht“.

Simon testet Titel bei 11 % seiner Videos.

*Methode:* Alle Titel und Thumbnails, die die Datenkrake je Video gesehen hat (video_titles, thumbnails, A/B-Varianten eingeschlossen), seit Beginn der Erfassung, 39 Kanäle. Titel werden vor dem Zählen vereinheitlicht (Unicode NFC, sonst zählt ein „ü“ aus zwei Zeichen als eigener Titel). Nicht gezählt werden YouTubes automatische Übersetzungen: ein Titel, der genau einmal gesehen wurde, kein deutsches Merkmal hat (Umlaut, ß oder eines von gut 50 häufigen deutschen Wörtern) und zu einem Video gehört, das einen Titel mit deutschem Merkmal hat. observation_n = in wie vielen unserer Abfragen der Titel auftauchte (keine Aufrufe). Welcher Titel bleibt, entscheidet das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. n = 13.899 Videos, 2026-05-25 – 2026-10-30, Stand 30. Okt. 2026. Das Rekordvideo stand am 30. Oktober 2026 bei 127.000 Aufrufen.

### 42. Kein Rezept

*Linus · Zusammenhang · 0,75 Min.*

Gibt es ein Rezept für den Titel, der gewinnt? Wir haben alle entschiedenen Titel-Tests angeschaut, bei denen genau einer der Titel ein Fragezeichen hatte. Das sind 125 Duelle aus 249 Tests von 27 Kanälen.

Das Publikum hat 61-mal den Titel mit Fragezeichen gewählt und 64-mal den ohne, das ist also praktisch ein Münzwurf. Ob ihr im Titel eine Frage stellt, ist eurem Publikum offenbar ziemlich egal.

Und noch einmal, weil es wichtig ist: Welcher Titel bleibt, entscheidet nicht YouTube. YouTube verteilt nur, wie oft welche Version gezeigt wird, gewählt wird mit Klicks und Wiedergabezeit.

*Methode:* Entschiedene Titel-A/B-Tests der 39 Kanäle: Videos mit mindestens zwei verschiedenen Titeln in den gezeigten Titel-Thumbnail-Paaren (video_variants), veröffentlicht mindestens 16 Tage vor dem Snapshot (YouTube testet höchstens 14 Tage), deren heutiger Titel einer der getesteten ist. Jedes Paar aus heutigem und unterlegenem Titel, bei dem nur einer das Merkmal hat, zählt einmal. Gewählt hat das Publikum über Klicks und Wiedergabezeit; YouTube verteilt nur, wie oft jede Version gezeigt wird. n = 474, 2026-01-15 – 2026-10-14, Stand 30. Okt. 2026. Für Nachfragen: Bei einer Zahl im Titel steht es 45 zu 50, beim Ausrufezeichen 62 zu 44; das Ausrufezeichen liegt vorn, für ein sicheres Rezept sind das aber zu wenige Duelle.

### 43. Titelwörter mit Besitzer

*Linus · Schaufenster · 1 Min.*

Zum Schluss kommen Titelwörter mit Besitzer. Manche Wörter stehen fast nur in den Titeln eines einzigen Kanals, und zu jedem von euch haben wir eins gefunden.

**[nur wenn smartrev da]** „Sowie“ gehört Jörg: Von 88 Titeln mit „sowie“ sind 83 von smartrev.

**Sonst:** Oben steht in Orange das Wort mit dem deutlichsten Besitzer hier im Raum.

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

Damit sind wir mit den Titeln durch. Bleibt die Frage, womit ihr das alles bezahlt, und die stellt Jan.

**[Übergabe an Jan]**

*Methode:* Aktuelle Videotitel der 39 Kanäle (videos.title), Groß- und Kleinschreibung ignoriert. Je Wort: in wie vielen Titeln es steht und welcher Kanal die meisten davon hat (Besitzanteil). Gezeigt: die Wörter von Jans v2-Folie, neu gezählt (ganze Wörter). Weitere Kandidaten je Kanal: Wörter ab 4 Zeichen in mindestens 6 Titeln mit mindestens 75 % Besitzanteil, ohne Wörter aus dem eigenen Kanalnamen, sortiert nach Anzahl × Anteil. Dazu der erste Titel mit „Shelly“ unter den 39 Kanälen (heute öffentliche Videos, heutiger Titel). n = 39 Kanäle, Stand 30. Okt. 2026.

**Danach** übernimmt Jan mit Folie 44 Kapitel: Geld & Produkte: „Kapitel sechs: Geld.“

## Selbstexperiment FERNBEDIENT · ab Folie 51

**Stichwort davor** (Jan, Folie 50 Rabattcodes): „Wie wir überhaupt zu diesen 103 Abos gekommen sind, erzählen wir jetzt zu zweit.“ [Übergabe an beide]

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

**Danach** übernimmt Jan mit Folie 53 Hof: „Bleibt noch das Gastspiel, in der Szene längst ein Begriff: Es kam schon in 26 Videos von 5 Kanälen vor.“

## Danke + Fragen · ab Folie 54

**Stichwort davor** (Jan, Folie 53 Hof): „[Nur wenn die Live-Folie kommt:] Eine Live-Zahl hat Linus noch.“ [Übergabe an Linus]

### 54. Live: Aufrufe im Raum

*Linus · Zusammenhang · 0,5 Min.*

_[Die Zahl ist live; ohne Netz zeigt die Folie die Aufrufe eurer Videos der letzten Tage mit Zeitstempel, dann den zweiten Absatz sagen]_

Während wir hier geredet haben, ist da draußen einiges passiert. Die große Zahl zählt, wie viele Aufrufe eure Videos der letzten Tage seit Beginn dieses Vortrags bekommen haben, live aus der offenen Schnittstelle der Datenkrake. Rechts steht das je Kanal.

[Ohne Netz:] Die Zahl hier ist der letzte Stand vor dem Vortrag. Wer live nachschauen will: Die offenen Daten liegen unter open.datenkrake.gastspiel.rath.li.

**[nur wenn Spiel und Zeug da]** Darunter steht das neueste Video von Andreas. Es ist Samstag, ihr wisst inzwischen, was das heißt.

**Sonst:** Rechts steht, bei wem gerade am meisten dazukommt.

Und damit kommen wir zum Schluss.

**[Übergabe an beide]**

*Methode:* Basis für den Live-Zähler: je Kanal die Videos der sieben Tage vor dem Snapshot mit ihrer letzten Aufrufzahl und deren Messzeit (genau das, was die offene API liefert); der Browser summiert die Anwesenden und zieht beim ersten Abruf nach Vortragsbeginn diese Werte ab. Dazu das neueste lange Video von Spiel und Zeug. Aufrufe seit dem 24.08.2026 zählen ab dem ersten Bild. n = 68 Videos, 2026-10-23T17:08:06 – 2026-10-30T17:08:06, Stand 30. Okt. 2026.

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
