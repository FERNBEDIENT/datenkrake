# Kiosk-Fassung (Deutsch)

Die Ergebnisse dieser Prüfung, die für Besucher am Kiosk interessant sind — je ein
Absatz, ohne Fachsprache, mit Quellenangabe. Alles andere steht in
[FINDINGS.md](FINDINGS.md) auf Englisch.

Datenstand: Export vom **12.09.2026, 13:44:47 UTC**. Grundlage sind 47 deutsche
Smart-Home- und Technik-Kanäle, 22.410 Videos, 5.793.356 Datenzeilen, beobachtet über
110 Tage.

Die einzelnen Absätze sind unabhängig voneinander lesbar und können einzeln übernommen
werden. Jeder nennt am Ende, woher die Zahl kommt.

---

## Wir haben nichts gefunden — und das ist das Ergebnis

Die naheliegendste Frage an so eine Datenbank ist: kauft hier jemand Aufrufe, oder lässt
jemand Kommentare von Bots schreiben? Die Antwort nach 110 Tagen, 47 Kanälen und allen
Prüfungen, die uns eingefallen sind: **nein.** Übrig bleibt genau ein einziger Verdachtsfall,
und der hat eine harmlose Erklärung — ein Short, das YouTube kurzzeitig im Shorts-Feed
ausgespielt hat. Der naive Test, den man dafür normalerweise nimmt (Aufrufe schießen hoch,
Likes und Kommentare bleiben zurück), schlägt bei 18,9 Prozent aller Zeitabschnitte an. Das
liegt aber nicht an Manipulation, sondern an Arithmetik: Likes kommen immer etwas später als
Aufrufe, also sieht jeder plötzliche Anstieg kurz so aus, als würde die Beteiligung
einbrechen. *(Quelle: `forensics/E-anomaly/`, Befund 1.)*

## Die Zuschauer sind weniger vernetzt, als man denken würde

Wenn dieselben Konten auf vielen Kanälen kommentieren, ist das ein klassischer
Bot-Verdacht. Wir haben das Gegenteil gemessen: Konten, die auf mehreren Kanälen aktiv
sind, kommen auf **weniger** Kanäle als reines Zufallsverhalten erwarten lässt — im Schnitt
9,4 Kanäle weniger bei denen mit der größten Reichweite. Und die 63.387 Kommentarpaare, die
sich über Kanalgrenzen hinweg stark ähneln, stammen zu 97,4 Prozent von **verschiedenen**
Menschen. Es sind einfach Höflichkeitsfloskeln: „Danke für das Video" schreiben viele Leute
unabhängig voneinander gleich. *(Quelle: `forensics/E-anomaly/`, Befunde 2 und 3.)*

## YouTube nimmt jungen Videos Aufrufe wieder weg

In den ersten Stunden nach der Veröffentlichung sinkt die Aufrufzahl bei manchen Videos
wieder — um 10 bis 50 Prozent. Wir haben 300 solche Fälle auf **24 der 47 Kanäle** gefunden,
also breit gestreut und nicht bei einem einzelnen Kanal. Das ist mit hoher
Wahrscheinlichkeit YouTubes eigene Nachkontrolle, die kurz nach Veröffentlichung
aussortiert, was nicht als echter Abruf zählt. Wer nur auf „die Zahl ist kleiner geworden"
schaut, würde hier jedes Mal Manipulation vermuten — es ist aber die Plattform, die hinter
sich aufräumt. *(Quelle: `forensics/B-monotonicity/`, Befund 1.)*

## Abonnentenzahlen sind gerundet, und man kann es der Zahl ansehen

YouTube zeigt Abonnentenzahlen nur auf drei Stellen genau. Man sieht das in den Daten
verblüffend deutlich: sobald ein Kanal die 1.000 überschreitet, sind **alle** beobachteten
Werte durch 10 teilbar; ab 10.000 durch 100; ab 100.000 durch 1.000. Runde Zahlen kommen 53-
bis 327-mal häufiger vor, als sie vorkommen dürften. Bei den Aufrufzahlen ist das anders —
die werden nicht gerundet, sondern abgeschnitten, und zeigen deshalb keine Häufung auf runden
Werten. Zwei verschiedene Anzeigemechanismen, zwei verschiedene Fingerabdrücke in den Daten,
und beides hat nichts mit Betrug zu tun. *(Quelle: `forensics/A-digits/`, Befund 2.)*

## Helle Vorschaubilder bringen keine Aufrufe — sie sind nur älter

Das lehrreichste Ergebnis der ganzen Prüfung. Rechnet man einfach nachzu, scheinen helle
Vorschaubilder klar mehr Aufrufe zu bringen: Korrelation 0,31. Rechnet man heraus, wie alt
ein Video ist und von welchem Kanal es kommt, bleibt **0,02** übrig — praktisch nichts. Der
Grund: Vorschaubilder sind über die Jahre heller geworden, und alte Videos hatten mehr Zeit,
Aufrufe zu sammeln. Beide Zahlen wachsen einfach mit der Zeit, ohne miteinander zu tun zu
haben. Wer daraus „mach dein Thumbnail heller" ableitet, hat sich von einer Scheinkorrelation
überzeugen lassen. Zur Kontrolle: die Beziehung zwischen Aufrufen und Likes bleibt nach
derselben Rechnung bestehen (0,87 statt 0,84) — die ist echt.
*(Quelle: `global/D-causal/`, Befunde 1 und 6.)*

## Wer den Titel ändert, hat meist schon ein Problem

Videos, deren Titel nachträglich geändert wurde, laufen deutlich schlechter — sieht man
jedenfalls auf den ersten Blick. Vergleicht man sie aber mit gleich alten Videos, die niemand
angefasst hat, verschwindet der Unterschied fast vollständig. Die Erklärung ist die
naheliegende, und wir können sie mit diesen Daten nicht ausschließen: Titel werden geändert,
**weil** ein Video schlecht läuft, nicht umgekehrt. Was sich beim Ändern tatsächlich messbar
verändert: der Titel wird kürzer (0,7 Wörter weniger), etwas mehr Großbuchstaben, etwas mehr
Reizwörter. *(Quelle: `global/D-causal/` Befund 3, `global/F1-text/` Befund 2.)*

## Viele „Titeländerungen" waren gar keine

84 Prozent der Videos mit mehreren Titeln in unserer Datenbank wurden nicht von den Machern
umbenannt — bei ihnen hat **YouTube** verschiedene Titel-und-Bild-Kombinationen
ausgespielt, um zu sehen, welche besser ankommt. Bei `ct3003` waren es sogar alle 23 Fälle.
Wichtig dabei: welche Variante gewinnt, entscheiden die **Zuschauer** mit ihren Klicks und
ihrer Wiedergabezeit. YouTube passt danach nur noch die Ausspielung an. Bei Vorschaubildern
ist es umgekehrt — da sind nur 9,7 Prozent der Wechsel auf solche Tests zurückzuführen, der
Rest sind echte Änderungen. *(Quelle: `forensics/B-monotonicity/`, Befund 5.)*

## Home Assistant hat die Sprache der Szene übernommen

Ab etwa 2021 tauchen „Home Assistant", „Dashboard" und „Integration" immer häufiger in
Titeln und gesprochenen Texten auf. Das Besondere: wir haben das mit zwei voneinander
unabhängigen Verfahren gefunden. Einmal durch simple Stichwortsuche in den Titeln, einmal
durch ein Themenmodell, das die Transkripte ohne jede Vorgabe durchsucht hat — und das diese
Begriffe von selbst als eigenes Thema erkannt hat. Wenn zwei Methoden, die nichts
voneinander wissen, dasselbe finden, ist der Befund belastbar.
*(Quelle: `global/F1-text/`, Befund 1.)*

## Auf Vorschaubildern sind immer mehr Gesichter

Über die Jahre nimmt die Zahl der erkannten Gesichter auf den Vorschaubildern zu — und zwar
innerhalb der einzelnen Kanäle, nicht nur weil andere Kanäle dazugekommen sind. Bei 21 von 25
auswertbaren Kanälen geht der Trend nach oben, bei 4 nach unten. Ein Vorbehalt, den wir
dazusagen müssen: die Bildauflösungen haben sich im selben Zeitraum verändert, und wir haben
nicht geprüft, ob die Gesichtserkennung bei kleinen Bildern genauso gut funktioniert wie bei
großen. *(Quelle: `global/F2-media/`, Befund 1.)*

## Jedes zehnte Video teilt sein Vorschaubild mit einem anderen

10,2 Prozent der Videos haben ein Vorschaubild, das exakt identisch mit dem eines anderen
Videos ist — 565 Gruppen insgesamt. Meist innerhalb eines Kanals, was einfach heißt: hier
wird eine Vorlage wiederverwendet. In 49 Fällen aber über Kanalgrenzen hinweg. Auch dafür
gibt es harmlose Erklärungen, und wir können keine davon ausschließen: beide haben dasselbe
Produkt getestet und das Pressefoto des Herstellers genommen, beide haben dasselbe
Stockbild verwendet, oder es ist ein erneut hochgeladenes Video.
*(Quelle: `global/F2-media/`, Befund 3.)*

## Kein Wochenrhythmus — aber feste Uhrzeiten

Man würde erwarten, dass Aufrufe einem Wochenrhythmus folgen: mehr am Wochenende, weniger
dienstags. Wir haben danach mit drei verschiedenen Verfahren gesucht und **nichts** gefunden
— weder im Gesamtbestand noch bei einzelnen Kanälen. Beim Hochladen ist es anders: da gibt
es zwei klare Zeitfenster, 5 bis 8 Uhr und 14 bis 18 Uhr (UTC). Die Szene veröffentlicht also
zu festen Tageszeiten, aber nicht an festen Wochentagen.
*(Quelle: `global/C-dynamics/`, Befunde 1 und 7.)*

## Ein Video hat nach knapp neun Tagen die Hälfte seiner Zugkraft verloren

Bei rund 80 Prozent der Videos fällt die Aufrufgeschwindigkeit nach dem Höhepunkt
exponentiell ab — und die Halbwertszeit liegt im Mittel bei **9,2 Tagen**. Nach etwa neun
Tagen kommen also nur noch halb so viele neue Aufrufe pro Tag dazu wie am Anfang. Beim
restlichen Fünftel fällt die Kurve langsamer ab, was typisch für Videos ist, die auch nach
Monaten noch über die Suche gefunden werden. *(Quelle: `global/C-dynamics/`, Befund 2.)*

## Was wir über unsere eigene Software gelernt haben

Die konkret nützlichsten Ergebnisse dieser Prüfung betreffen nicht die 47 Kanäle, sondern
unseren eigenen Datensammler. Drei Sachen:

**Erstens** gibt es eine Tabelle, in die der Sammler protokollieren sollte, welche Anfragen
er an YouTube stellt und ob sie geklappt haben. In diese Tabelle wurde seit Projektbeginn
**nie eine einzige Zeile geschrieben** — sie wurde angelegt und nie angeschlossen. Deshalb
mussten wir in dieser Prüfung überall indirekt schätzen, ob eine Lücke in den Daten unsere
Schuld war oder nicht.

**Zweitens** speichert der Sammler eine **0**, wenn YouTube die Aufrufzahl gar nicht
mitliefert — statt „unbekannt". Aufgefallen ist das, weil 94 Videos angeblich null Aufrufe
haben, 73 davon aber Likes: unmöglich. Es handelt sich offenbar um Videos mit
eingeschränktem Zugang, die unser anonymer Abruf nicht vollständig lesen kann. Der Fehler
war unsichtbar, weil eine 0 eben aussieht wie eine gültige Zahl.

**Drittens** fließen 82 Prozent aller Messungen in eine einzige Kategorie („warm"), die zu
90 Prozent falsch einsortiert ist: dort liegen Videos, die längst nicht mehr neu sind, weil
die Einsortierung nach dem ersten Fund nicht mehr aktualisiert wird.

*(Quelle: `global/G-collector/` Befunde 1, 4 und `forensics/zero-views-bug/`.)*

## Und der 207-Stunden-Ausfall im August war Absicht

Vom 7. bis 15. August 2026 hat der Sammler acht Tage lang praktisch nichts aufgezeichnet —
205 von 207 Stunden komplett leer. Das war kein Absturz: der Server ist in diesem Zeitraum
von einer alten Maschine mit 8 GB Arbeitsspeicher auf eine neue mit 12 GB umgezogen. Der
entsprechende Eintrag in der Versionsverwaltung liegt 39 Minuten nach dem Wiederanlaufen.
In allen zeitbezogenen Auswertungen dieser Prüfung ist dieses Fenster herausgerechnet.
*(Quelle: `global/G-collector/`, Befund 2.)*

## Was diese Daten grundsätzlich nicht beantworten können

Zum Schluss die Grenzen, damit niemand mehr hineinliest als drinsteht:

- Bei **89 Prozent der Videos** kennen wir nur den heutigen Zählerstand. Sie wurden
  veröffentlicht, bevor wir angefangen haben zu beobachten — wie sie gewachsen sind, wissen
  wir nicht.
- **Es gibt keine genauen Kommentar-Zeitstempel.** YouTube liefert nur „vor 3 Tagen". Alles,
  was wir über Kommentar-Zeitpunkte sagen könnten, wäre eigentlich eine Aussage über unseren
  eigenen Abrufplan. Der klassische Bot-Test „viele Kommentare in wenigen Sekunden" ist mit
  dieser Datenbank **nicht durchführbar**, und wir tun nicht so, als ob.
- **Kommentarzahlen sind unsere Abrufquote, nicht YouTubes Zähler.** 98,5 Prozent aller
  Kommentare wurden in einem einzigen Zeitfenster von fünf Tagen geholt. Ein Kanal mit
  wenigen Kommentaren in unserer Datenbank hat nicht zwingend ein stilles Publikum.
- **Wiedergabezeit, Einblendungen und Klickrate sind nicht öffentlich.** Gekaufte Aufrufe
  könnte man deshalb immer nur erschließen, nie messen.
