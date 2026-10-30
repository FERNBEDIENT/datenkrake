# Design-Review des Vortragsdecks

Stand 30.10.2026. Geprüft: alle 48 gezeigten Folien mit jedem Aufdeckschritt (67 Bilder aus
`review1`), die zwei übersprungenen Platzhalter `besuch` und `top-kommentar`, der
Einstellungsbildschirm (Taste p), die Referentenansicht bei 1920×1080 und 1280×720 und zehn
Folien zusätzlich in Firefox. Verglichen mit den Referenzbildern von demo.home-assistant.io und
an vier Stellen mit dem HA-Quelltext (Tag `20260930.5`): Initialen, Kopf der Entitätenkarte,
Kopf der Verlaufskarte, Assist-Dialog. Die Vergleichsbilder liegen in `review/design/`
(Liste am Ende).

Kurzurteil: Der Rahmen ist sehr nah an HA 2026.10. Seitenleiste, Kopfleiste mit Tabs, Badges,
Kacheln, Entitätszeilen und Kartenradien stimmen; wer HA täglich nutzt, erkennt das sofort
(`01-app-rahmen-kacheln-badges.png`, `15-detail-badges.png`). Die Abweichungen sitzen in den
Kartenköpfen, den Diagrammachsen, den Personen und im Assist-Kopf. Verläufe, Glow oder
Deko-Emojis gibt es nicht. Nach Vorlage wirkt das Deck an anderer Stelle: dieselbe Aufteilung
„Diagramm links, Kennzahl rechts“ auf vielen Folien, Icons in jedem Kartenkopf, nummerierte
Kapitelkarten und Ranglisten, in denen fast jeder Balken blau ist und eine Zahl trägt.

## Die zehn wichtigsten Änderungen

### 1. Ranglisten: fast alles blau, Orange am falschen Balken

**Folien:** `tempo`, `fuellwoerter`, `laengste-woerter`, `herzen`, `antworten`, `gesichter`,
`serie`, `erste-videos`.

**Was falsch ist:** Diese Diagramme zeigen nur oder fast nur Kanäle im Raum. Damit sind 14 bis
16 Balken blau und jeder trägt eine Zahl, Blau unterscheidet nichts mehr. Auf `tempo` liegt
Orange auf Techpool, der nicht im Raum ist, die Überschrift spricht aber von Jan Pörtner und
smartrev; die Referenzlinie „Jan Pörtner × 0,75“ läuft durch die Zahlen 147 und 143. Auf
`gesichter` nennt die Überschrift Jan Pörtner, sein Balken ist nicht markiert. Dazu kommt:
Grau `#7a7a7a` ist kaum dunkler als Raum-Blau `#009ac7`, Helligkeitskontrast 1,32:1. Der
Unterschied hängt nur am Farbton, und den verliert ein Beamer zuerst.

**Warum es zählt:** Der Raum soll in fünf Sekunden sehen, worum es geht. Bei 15 blauen Balken
mit 15 Zahlen sucht er.

**Änderung:**
- Regel im Kit: Blau nur, wenn im selben Diagramm auch Kanäle stehen, die nicht da sind. In
  Ranglisten, die nur den Raum zeigen, sind alle Balken grau, Orange liegt auf der Antwort,
  Blau höchstens auf den ein, zwei Namen aus der Überschrift. Die Kontextzeile sagt
  „nur Kanäle im Raum“. Zahlen nur an diesen Balken, dann reicht `labels: "highlight"`.
- `--deck-rest: var(--ha-color-neutral-40)` (`#5e5e5e`) statt neutral-50: Kontrast zu Blau
  2,0:1 statt 1,3:1, zur Karte noch 2,5:1. Graue Beschriftungen bleiben `--secondary-text-color`.
- `tempo`: Jan Pörtner orange, smartrev blau, alle anderen grau, Techpool mit gedämpftem Label
  „schnellster Kanal“. Die Referenzlinie bekommt ihr Label unten neben smartrev:
  „Jan Pörtner × 0,75 = 151“.

### 2. Text, der aus 15 m gelesen werden muss, ist zu klein

**Folien:** `raum`, `erste-videos`, `tempo`, `fuellwoerter`, `laengste-woerter`, `herzen`,
`antworten`, `emoji`.

**Was falsch ist:** Auf `raum` sind die Kanalnamen das Kleinste im ganzen Deck: 20 px, grau, als
Badge-Label. „Zuhause“ darunter ist größer und weiß, die wichtige Information ist die
unwichtigste Schrift. Die Videotitel auf `erste-videos` sind 20 px grau. Die Namen in den
dichten Ranglisten sind 24 px (`DENSE_LABEL = 24` in `03-sprache.js`,
`categoryFontSize: 12 * z` in `rankBars` in `04-kommentare.js`). Annahme 3 m breite Leinwand,
letzte Reihe 15 m: 20 px ergeben eine Großbuchstabenhöhe von 5 Bogenminuten, das ist die
Sehschärfegrenze. 24 px liegen bei 6′, 28 px bei 7′, bequem lesbar wird es ab etwa 10′, also
40 px. Die Simulation in `20-beamer-raum-0.png`, `21-beamer-erste-videos-1.png` und
`22-beamer-tempo-1.png` zeigt, was hinten ankommt.

**Warum es zählt:** Wer hinten sitzt, soll seinen eigenen Kanalnamen finden.

**Änderung:**
- Untergrenze 28 px auf der Bühne für alles, was gelesen werden muss. 20 bis 24 px nur für
  Kleingedrucktes (Kontextzeile, Achsenticks).
- `raum`: Badges ohne Zustand (in HA `show_state: false`), dann steht der Kanalname als Inhalt
  in 24 px, Gewicht 500, weiß; „Unterwegs?“ zeigt die Badge-Farbe. Wenn die Kennzahlkarten auf
  eine eigene Folie wandern, reicht der Platz für Kacheln in drei Spalten mit Namen in
  28 px/500.
- Ranglisten: `DENSE_LABEL` und die `12 * z`-Ausnahme streichen, höchstens 12 Zeilen, der Rest
  als eine graue Zeile „7 weitere“ oder weglassen.
- `erste-videos`: Titel nur am ältesten und an zwei weiteren Punkten, mindestens 14 HA-px.
- Wertlabels an Balken 16 HA-px (32 px) statt 14: in `Charts.bars` beim Datenlabel
  `fontSize: 16 * s.z` (nicht über `sizes().label`, das würde auch die Namen vergrößern).

### 3. Kartenköpfe mit Deko-Icons, die HA nicht hat

**Folien:** alle Diagrammkarten mit Titel (`abfragen`, `shorts`, `ifa`, `laenger`,
`acht-minuten`, `einfach`, `ki`, `ciao`, `stimmung`, `sonntag`, `rennen`, `serie`, `farbe`,
`kein-rezept`, `champion`, `hof`), Entitätenkarten auf `wie`, `fernbedient`, `live-raum`.

**Was falsch ist:** Rechts im Kopf sitzt ein graues MDI-Icon (Liniendiagramm, Kalender, Roboter,
Stall, A/B). Die Verlaufskarte in HA hat dort einen Pfeil `›` in Primärtextfarbe und kein Icon
(`ha-icon-next` in `hui-history-graph-card.ts`, siehe „Temperatur ›“ in der Referenz). Die
Entitätenkarte setzt ihr Icon links vor den Titel (`.icon { padding: 0px 18px 0px 8px }` in
`hui-entities-card.ts`).

**Warum es zählt:** Wer HA nutzt, vermisst den Pfeil. Und ein Icon, das nur „hier ist ein
Diagramm“ sagt, ist genau die bedeutungslose Deko, die das Deck nicht haben soll.

**Änderung:** In `kit.js` `card()`: bei Diagrammkarten kein Icon, wahlweise `chevron-right`
24 HA-px in `--primary-text-color`. Bei Entitätenkarten das Icon vor den Namen. Bilder:
`10-detail-kartenkopf-achsen.png`, `11-detail-entitaetenkarte-kopf.png`.

### 4. Kapitelfolien sehen aus wie eine Seite, die nicht fertig geladen hat

**Folien:** `kapitel-videos`, `kapitel-sprache`, `kapitel-kommentare`, `kapitel-rhythmus`,
`kapitel-thumbnails`.

**Was falsch ist:** Eine Markdown-Karte oben links, darin „01 Videos & Shorts“ fett und ein
grauer Satz, drei Viertel der Fläche leer. Nummerierte Kapitel kommen aus Folienvorlagen; in
HA zeigt der aktive Tab, wo man ist, und der steht schon oben.

**Warum es zählt:** Fünfmal im Vortrag steht eine fast leere Karte in der Ecke. Auf dem Beamer
liest sich das als Fehler.

**Änderung:** Keine Karte, sondern der Ansichtskopf, den HA selbst hat (Überschrift plus
Badges, wie „Willkommen Demo User“ in `08-kapitel-gegen-ansicht.png`):
`K.view(el, { headline: "Videos & Shorts", subtitle: "13.896 Videos von 39 Kanälen.", badges: [...] })`
mit zwei, drei Zahlen-Badges (Videos, Shorts, Kanäle) und einem Personen-Badge für den
Sprecher („Linus · spricht“), das hilft auch bei der Übergabe. Ohne Nummer.

### 5. Ratefolien ohne etwas zum Raten

**Folien:** `tempo` Schritt 0, `erste-videos` Schritt 0, `elf-titel` Schritt 0.

**Was falsch ist:** `tempo` zeigt nur die Frage, darunter nichts. `erste-videos` zeigt ein Raster
aus waagerechten Linien ohne Namen und ohne Punkte, das wie ein nicht geladenes Diagramm
aussieht. `elf-titel` zeigt eine einzelne Kachel über die volle Breite (1.680 px; HA-Kacheln
sind höchstens einen Abschnitt breit).

**Warum es zählt:** Raten braucht etwas zum Ansehen, und leere Flächen wirken auf dem Beamer wie
ein Absturz.

**Änderung:** Das Muster von `herzen` übernehmen, das ist die beste Ratefolie im Deck: graue
Balken, daneben die Automation „Rangliste zeigen“ mit Schalter aus. `tempo`: Namen und graue
Balken ohne Zahlen, Schritt 1 färbt und beschriftet. `erste-videos`: Namen und Zeitachse
sichtbar, Punkte erst in Schritt 1. `elf-titel`: Kachel auf `span: 6`, daneben eine
Sensorkarte „Titel bisher“ mit dem Zustand „Unbekannt“ (wie auf `einfach`) oder eine Bildkarte
mit dem Thumbnail.

### 6. „Diagramm plus Kennzahl“ als Formel, dazu Löcher rechts

**Folien:** `wie`, `einfach`, `fuellwoerter`, `stimmung`, `antworten`, `uhrzeit`, `serie`,
`champion`, `live-raum`; Löcher rechts auf `ifa`, `laenger`, `acht-minuten` (Schritt 0),
`abos`, `rennen` (Schritt 0), `farbe`, `gesichter`, `kein-rezept`.

**Was falsch ist:** Auf rund 15 Folien steht rechts eine Sensor- oder Entitätenkarte. Oft
wiederholt sie das Diagramm (`champion`: „103 Abos“ steht schon am Linienende, `einfach`: die
linke Karte nennt dieselben drei Wörter, `antworten`: „3 von 15“ sieht man an der Linie) oder
bringt eine zweite Botschaft (`fuellwoerter`: „äh“-Rekord und „letztlich“; `stimmung`:
Korrekturen; `uhrzeit`: volle Stunde; `serie`: Samstage). Auf `wie` widersprechen sich
Überschrift und Karte: „alle 3,4 Sekunden“ ist das Gesamtmittel (17,6 pro Minute), die Karte
zeigt die letzte Woche mit 13 pro Minute. Wo keine Karte steht, endet die Diagrammkarte bei
7, 8, 9 oder 10 von 12 Spalten, und rechts bleibt ein Loch ohne erkennbare Regel.

**Warum es zählt:** Eine Botschaft pro Folie. Und die immer gleiche Aufteilung ist das, was
am deutlichsten nach Vorlage aussieht.

**Änderung:** Zwei Layouts und keine anderen: Diagramm über 12 Spalten, oder 8 + 4, wenn die
rechte Karte die Zahl aus der Überschrift trägt. Zweite Botschaften in die Notizen. `wie`: Karte
zeigt denselben Wert wie die Überschrift. `live-raum`: das Einzelvideo nicht in die
Kanalliste, Kanäle nach Aufrufen sortieren.

### 7. Achsen anders als in HA

**Folien:** `abfragen`, `shorts`, `ifa`, `acht-minuten`, `serverschrank`, `ki` (Einheit);
`abfragen`, `shorts`, `ifa`, `laenger`, `serverschrank`, `ki`, `sonntag`, `rennen`, `champion`
(Achsenname); `shorts`, `ifa`, `champion` (Ticks); `abfragen`, `ciao` (Ursprung).

**Was falsch ist:** Sobald eine Markierung im Diagramm ist, steht die Y-Einheit („Abos“,
„Videos“) 90 px über der obersten Zahl (`top: 64 * z`, `nameGap: 40 * z` in `charts.js`). HA
setzt die Einheit direkt über die Achse (°C in `10-detail-kartenkopf-achsen.png`). Unter
Datumsachsen steht ein Achsenname („Monat“, „Datum“, „Wochentag“, „Jahr der
Veröffentlichung“, „Upload-Jahr“, „Release-Monat“), den HA nie zeigt und der nichts erklärt.
`shorts` beschriftet ungerade Jahre, das 2026 aus der Überschrift steht nicht an der Achse,
und der Knick der langen Videos 2026 ist nur das unvollständige Jahr. `ifa` beschriftet den
1., 7., 14., 21. und 28. (ungleiche Abstände). `champion`: „September 2026 Oktober 2026“
kleben aneinander. Am Ursprung stoßen „0 %“ und „0 %“ (`ciao`) und „135.000“ und „06.2026“
(`abfragen`) zusammen.

**Änderung:** In `line()` und `histogram()`: `yAxis.nameGap: 14 * s.z` immer,
`grid.top: (marks ? 48 : 40) * s.z`. In den Folien `x.unit` bei Datums- und Jahresachsen
weglassen, der Zeitraum steht in der Kontextzeile. `shorts`: Ticks 2014, 2016 … 2026, das
Segment 2025–2026 gestrichelt. `ifa`: 1., 8., 15., 22., 29. `champion`: „Juli“, „Aug.“,
„Sept.“, „Okt.“, das Jahr einmal in der Kontextzeile. Am Ursprung `axisLabel.showMinLabel: false`
auf der x-Achse, wenn beide bei null beginnen.

### 8. Punkte in anderer Farbe als überall sonst

**Folien:** `uhrzeit`, `gleichzeitig`, `saison`.

**Was falsch ist:** Diese Streudiagramme nutzen die ECharts-Voreinstellung `opacity: 0.8`.
Raum-Blau erscheint als `#0681a5` statt `#009ac7`, Orange als `#d28006` statt `#ff9800`
(Pixel gemessen). Der Kontrast zur Karte fällt von 5,0:1 auf 3,6:1. In `saison` überlappen
24-px-Kreise mit kartenfarbenem Rand zu Ketten, die aus der Ferne wie „((((((“ aussehen.

**Warum es zählt:** Dieselbe Bedeutung muss auf jeder Folie dieselbe Farbe haben, und gerade die
Hervorhebung verliert hier Kontrast.

**Änderung:** Im Theme in `charts.js` `scatter: { itemStyle: { opacity: 1 } }` registrieren; in
`Charts.clock` (Markierungen) und in den eigenen Optionen in `05-rhythmus.js` (um Zeile 512
und 614) `opacity: 1`. `saison`: statt Kreisen schmale Striche wie im Uhrzeit-Streifen
(1,5 × 20 HA-px), der orangene Medianstrich bleibt.

### 9. Personen mit Initialen, die HA so nicht bildet

**Folien:** `wer`, `raum`, Einstellungsbildschirm.

**Was falsch ist:** Das Kit nimmt bei einem einzelnen Namen die ersten zwei Buchstaben
(„Andreas“ → AN, „Jörg“ → JÖ, „Ugur“ → UG, „Olli“ → OL, „Linus“ → LI). HA nimmt den ersten
Buchstaben von bis zu drei Wörtern (`computeUserInitials` in `src/data/user.ts`; in der
Referenz „AT“, „DU“). Auf Dashboards zeigt HA bei einer Person ohne Bild außerdem keine
Initialen, sondern das Personen-Icon; Initialen gibt es nur in der Benutzer- und Personenliste
der Einstellungen. In den Einstellungen steht fünfmal „SM“.

**Warum es zählt:** Fünfzehn hellblaue Kreise mit Buchstabenpaaren, die niemand entschlüsselt,
nehmen auf `raum` mehr Aufmerksamkeit als die Namen, und HA ist es auch nicht.

**Änderung:** `initials()` in `kit.js` wie HA:
`name.trim().split(" ").slice(0, 3).map((s) => s[0]).join("")`. Auf den Folien Kacheln und
Badges mit dem Icon `account` (grün „Zuhause“, blau „Unterwegs?“), oder das öffentliche
Kanalbild als Personenbild, das wäre der stärkste Wiedererkennungseffekt im Raum. Initialen
nur im Einstellungsbildschirm. Bild: `13-detail-initialen.png`.

### 10. Assist-Dialog mit falschem Titel

**Folie:** `danke` Schritt 1.

**Was falsch ist:** Der Kopf zeigt „Datenkrake ⌄“ als Titel. In HA heißt der Dialog immer
„Assist“, der Pipeline-Name steht darunter als kleiner Knopf mit Pfeil
(`ha-voice-command-dialog.ts`: `div[slot="title"] { flex-direction: column }`, darin der
`ha-button` mit `this._pipeline?.name` und `mdiChevronDown`). In der Referenz sieht man den
Pfeil unter „Assist“, weil die Pipeline dort nicht lädt.

**Warum es zählt:** Diese Ansicht steht während der ganzen Fragerunde, und Assist kennt im Raum
fast jeder.

**Änderung:** `assist()` in `kit.js`: `title: "Assist"`, darunter ein Knopf „Datenkrake“ mit
`chevron-down`, 14 HA-px, Gewicht 500, `--secondary-text-color`. Bild:
`14-detail-assist-kopf.png`.

## Sieht es aus wie Home Assistant?

### Was stimmt

- Seitenleiste als schmale Leiste mit Auswahlhintergrund in Primärfarbe 12 %, Benutzerkreis
  unten, Kopfleiste mit Tabs (14/500, inaktiv 0,8, Unterstrich in Textfarbe), Rahmenlinien:
  deckungsgleich mit der Referenz bei doppeltem Maßstab (`01-app-rahmen-kacheln-badges.png`).
- Badges (Pill, Label klein darüber, Inhalt 12/500) und Kacheln (Icon im Kreis mit 20 %
  Zustandsfarbe, Name 14/500, Zustand 12/400 in Primärtextfarbe) passen
  (`15-detail-badges.png`).
- Karten: Radius 12, 1-px-Rand, kein Schatten, Kopf 24/400. Entitätszeilen mit 40-px-Icon,
  Name, grauer zweiter Zeile und Zustand rechts.
- Sensorkarte: Name grau 16/500, Icon rechts in `#44739e`, Wert groß, Einheit grau. Stimmt bis
  auf die Farbe des Werts (siehe unten).
- Die HA-Idiome wirken: „Unbekannt“ als Zustand (`einfach`), die Automation mit Schalter als
  Aufdecken (`herzen`), das Logbuch (`warum`, `hof`), „Update verfügbar“ auf der Titelfolie,
  Personen mit „Zuhause“ und „Unterwegs?“.
- Firefox rendert auf diesem Rechner gleich wie Chromium. Unterschiede nur in der
  Kantenglättung (etwa 1 % der Pixel, keine Verschiebungen), `text-wrap: balance` greift.

### Unterschiede, die nicht in HA_TOKENS.md stehen

| Element | HA (Referenz oder Quelle) | Deck | Änderung | Bild |
|---|---|---|---|---|
| Kopf der Verlaufskarte | Titel, rechts Pfeil `›` in Primärtextfarbe | Titel, rechts graues Deko-Icon | Icon weg, Pfeil optional | `10-detail-kartenkopf-achsen.png` |
| Kopf der Entitätenkarte | Icon links vor dem Titel, rechts nur Schalter | Icon rechts | Icon nach links | `11-detail-entitaetenkarte-kopf.png` |
| Y-Einheit | direkt über der obersten Zahl | bis 90 px darüber, sobald eine Markierung da ist | `nameGap: 14 * z` | `10-detail-kartenkopf-achsen.png` |
| X-Achsenname | gibt es nicht | „Monat“, „Datum“, „Wochentag“ … | bei Datumsachsen weglassen | `02-verlaufskarte-sensorkarte.png` |
| Schalter in Entitätszeilen | Spur 38×20 HA-px (in der Demo gemessen; Standard im Quelltext 48×24) | 48×24 HA-px | in Zeilen 38×20, Daumen 16 | `12-detail-schalter.png` |
| Initialen | erster Buchstabe von bis zu 3 Wörtern; auf Dashboards Bild oder Icon | zwei Buchstaben eines Worts, auch auf Dashboards | siehe Punkt 9 | `13-detail-initialen.png` |
| Assist-Titel | „Assist“, Pipeline darunter | Pipeline als Titel | siehe Punkt 10 | `14-detail-assist-kopf.png` |
| Streupunkte | – | Deckkraft 0,8, andere Farbtöne | `opacity: 1` | – |
| Einheit der Sensorkarte | kurz, neben dem Wert | lange Einheiten brechen als eigene Zeile in 48 px um („der Abfragen mit Änderung“ auf `abfragen`, „Kommentare je Korrektur“ auf `stimmung`) | Einheit höchstens zwei Wörter, Rest in die zweite Zeile, `.sensor-info { flex-wrap: nowrap }` | – |
| Kachelbreite | höchstens ein Abschnitt (etwa 500 HA-px) | `elf-titel`: 840 HA-px | `span: 6` | – |
| Kapitel | Ansichtskopf mit Badges | Markdown-Karte mit Nummer | siehe Punkt 4 | `08-kapitel-gegen-ansicht.png` |
| Einstellungen → Personen | Seitenleiste bleibt sichtbar, Zahnrad markiert; Abschnitt mittig, max. 1.040 HA-px | keine Seitenleiste, Einleitung am linken Rand | Seitenleiste mit markiertem Zahnrad ergänzen | `07-einstellungen-personen.png` |
| Wertfarbe der Sensorkarte | Wert immer in Primärtextfarbe | Orange (Punkt) oder Blau (Raum) | behalten, aber in HA_TOKENS.md als Abweichung eintragen | `04-badges-personen.png` |

### Bewusste Abweichungen aus HA_TOKENS.md, Urteil

- **Karte `#202020` statt `#1c1c1c`, Rand 0,16 statt 0,12:** in der Absicht richtig, in der
  Wirkung klein. Karte gegen Seite steigt von 1,11:1 auf 1,16:1, auf einem Beamer mit 8 %
  Schwarzwert von 1,06 auf 1,10; die Karten verschwinden dort so oder so. Der Rand trägt die
  Kante (1,79:1, auf dem Beamer 1,48:1). Behalten: `#202020` ist HAs eigenes neutral-10, und
  der etwas kräftigere Rand fällt niemandem als fremd auf. Auf dem Beamer vor Ort prüfen;
  falls Kartenkanten verschwinden, nur den Rand auf 0,24 anheben.
- **Linien 2 px statt 1,5 (×2):** gerechtfertigt.
- **Bedeutungsfarben statt HA-Palette:** gerechtfertigt. Grau ist aber zu hell gegenüber Blau
  (1,32:1), siehe Punkt 1.
- **Direkte Labels statt Legende:** gerechtfertigt. Untergraben wird es, wenn jeder Balken ein
  Label trägt.
- **Balken im Energie-Stil, deckend:** gerechtfertigt, 50-%-Füllungen säuft ein Beamer ab.
- **Überschrift 28 HA-px fett:** passt. Der Ansichtskopf, den HA beim Anlegen vorschlägt, ist
  `# Hello {user}` (Übersetzung `edit_view_header.default_title`), also ein h1 ohne eigene
  Größe in `ha-markdown.ts`, Browser-Standard 2em = 28 px, fett. Die Demo nutzt `##`
  (20 px, „Willkommen Demo User“). Die negative Laufweite `-0.012em` hat HA bei Überschriften
  im Markdown nicht; optional auf 0 setzen.
- **Personen-Kacheln mit Initialen:** nicht gerechtfertigt, siehe Punkt 9.
- **Einstellungsseite mit 39 Schaltern in drei Spalten:** funktional nötig und gut lesbar.
  Seitenleiste ergänzen.
- **Logbuch-Liste:** passt zum Thema, gegen die Demo nicht prüfbar (keine Logbuch-Integration
  dort).
- **Nur Suche und Assist in der Kopfleiste:** gerechtfertigt, neun Tabs müssen passen.

## Wirkt etwas KI-generiert oder nach Vorlage?

Keine Verläufe, kein Glow, keine Stockfotos, keine Deko-Emojis. Was nach Vorlage aussieht:

- **Die immer gleiche Aufteilung:** Diagramm links über 8 Spalten, Kennzahlkarte rechts, auf
  rund 15 Folien, oft mit Wiederholung oder zweiter Botschaft (Punkt 6).
- **Icons ohne Bedeutung:** das Diagramm-Icon in jedem Kartenkopf (Punkt 3), dreimal dasselbe
  Anführungszeichen auf `besitzer`, zehnmal auf `sowie`, viermal derselbe Kalender auf
  `sonntag`, viermal dieselbe Uhr auf `uhrzeit`. In HA hat jede Entität ihr Icon, das ist
  plausibel, auf der Folie ist es Rauschen. Wo alle Zeilen dasselbe Icon hätten: Zeilen über
  Kanäle mit `youtube` oder dem Personen-Icon, damit das Icon wenigstens sagt, wer gemeint ist.
- **Drei gleiche Kennzahlkarten nebeneinander:** `raum` Schritt 2 (61 %, 65 %, 65 %, zweimal
  dieselbe Zahl) und `besitzer`. Auf `raum` die Abos-Karte weglassen.
- **Nummerierte Kapitelkarten** (Punkt 4).
- **Wände aus blauen, beschrifteten Balken** (Punkt 1).
- **Überschriften:** Fast alle sind echte Befunde in ganzen Sätzen, gut. Nach Muster klingt
  „Die Szene ist kein Archipel, sondern ein Festland“ („nicht X, sondern Y“); direkter wäre
  „693 von 741 Kanalpaaren teilen sich Kommentierende“. „Das Schaufenster jedes Videos“ auf
  `kapitel-thumbnails` klingt nach Werbetext. Die Witze („Fortwährende, nicht aufhaltbare
  Eskalation“, „Relativ.“) sind Absicht und funktionieren.
- **Emoji** auf `emoji` und `elf-titel` sind Daten, das ist in Ordnung. Sie kommen aber aus der
  Systemschrift (`EMOJI_FONT` in `04-kommentare.js`: Apple, Segoe, Noto). Unter Windows ist das
  Segoe UI Emoji mit 3D-Schattierung und Verläufen, die einzigen Verläufe im Deck; auf einem
  Linux- oder Mac-Rechner sehen sie anders aus oder fehlen. Ein Subset von Noto Color Emoji
  (COLRv1, nur die rund 15 verwendeten Zeichen, `pyftsubset`) als `@font-face` bündeln und
  `EMOJI_FONT` darauf setzen. Pflicht, falls der Vortragsrechner nicht Windows ist.

## Beamer und Lesbarkeit

Annahme: 3 m breite Leinwand, letzte Reihe in 15 m, Saal nicht ganz dunkel. Größen auf der
Bühne (1920×1080), Großbuchstabenhöhe in Bogenminuten:

| Schrift | Wo im Deck | Höhe in 15 m | Urteil |
|---|---|---|---|
| 20 px | Badge-Labels, Videotitel auf `erste-videos` | 5,1′ | an der Sehschärfegrenze, hinten nicht lesbar |
| 24 px | Achsenticks, Kontextzeilen, dichte Ranglisten | 6,1′ | nur mit guten Augen |
| 28 px | Fließtext, Entitätszeilen, normale Namen | 7,1′ | Untergrenze für Lesenswertes |
| 32 px | Vorschlag Wertlabels | 8,1′ | gut |
| 56 px | Überschrift | 14,3′ | bequem |

Kontraste (WCAG, daneben mit 8 % Schwarzwert eines Beamers im hellen Raum):

| Paar | normal | Beamer |
|---|---|---|
| Primärtext `#e1e1e1` auf Karte | 12,5 | 8,3 |
| Sekundärtext `#9b9b9b` auf Karte | 5,9 | 4,1 |
| Raum-Blau `#009ac7` auf Karte | 5,0 | 3,5 |
| Raum-Blau mit Deckkraft 0,8 (`uhrzeit`, `gleichzeitig`, `saison`) | 3,6 | 2,7 |
| Orange `#ff9800` auf Karte | 7,6 | 5,2 |
| Grauer Balken `#7a7a7a` auf Karte | 3,8 | 2,8 |
| Raum-Blau gegen Grau `#7a7a7a` | 1,32 | 1,28 |
| Karte `#202020` gegen Seite `#111` | 1,16 | 1,10 |

Was auf dem Beamer verschwindet: die Kanten im Netz auf `festland` (Deckkraft ab 0,08), die
grauen Striche auf `rennen`, die kleinen Wörter der Übersichtskarte auf `woerterkarte`
Schritt 0 (dafür gibt es den Zoom), die grauen Zahlen unter den Emoji auf `emoji`. Was gut
ankommt: `sonntag`, `acht-minuten`, `kein-rezept`, `champion`, alle Sensorkarten
(`23-beamer-sonntag.png` zum Vergleich).

## Diagramme, übergreifend

- **Labels über Linien:** Wertlabels liegen auf Gitter- und Referenzlinien („74 %“ auf der
  75-%-Linie bei `einfach`, „141“ auf 150 bei `antworten`, Referenzlinie durch 93, 92, 91 bei
  `antworten`, durch 147 und 143 bei `tempo`, durch „63 %“ bei `gesichter`, „116.000“ über
  125.000 bei `stimmung`, „66.000 von 197.000“ über 80.000 bei `abos`). In `Charts.bars`
  Labels mit `backgroundColor: color("card")` und `padding: [0, 2 * s.z]` hinterlegen.
- **Fehlende Labels:** `kein-rezept` zeigt 61 und 64 nur in der Überschrift
  (`labels: "none"`); bei zwei Balken `labels: "all"`.
- **Gleichstand:** `herzen` zeigt dreimal „49 %“ und färbt einen orange (49,4 / 48,7 /
  48,5 %). Die ersten drei mit einer Nachkommastelle.
- **Bedeutung von Blau wechselt:** auf `rennen` Schritt 1 heißt Blau „war in diesem Monat
  zuerst“ (alle fünf Kanäle sind im Raum). Nur Smartzeug orange, alle anderen grau.
- **Antwort nicht im Bild:** `farbe` Schritt 2 sagt „Rot“, in der Thumbnail-Karte ist Rot kaum
  zu sehen, und die Zahl „27 %“ ist orange. In Schritt 2 alle Punkte grau, nur die
  rot-dominanten in HA-Rot `#f44336`; die Zahl dann in Primärtextfarbe.
- **Kontextzeilen:** meist in der Karte in 24 px, auf `woerterkarte` und `sowie` frei unter
  den Karten in 28 px. Datumsformate gemischt: „Stand 12.09.2026“ (`woerterkarte`),
  „28.06.2026 bis 30.10.2026“ (`champion`), „08.08.2025 bis 30. Okt. 2026“ (`hof`), sonst
  „30. Okt. 2026“. Immer in der Karte, immer `F.date`.
- **Kopf oder kein Kopf:** dieselbe Art Rangliste hat mal einen Kartentitel (`stimmung`,
  `sonntag`), mal keinen (`tempo`, `herzen`, `antworten`, `gesichter`). Regel: Zeitreihen
  einer Entität bekommen den Entitätsnamen als Titel (wie „haus:automation · Abonnenten“),
  Ranglisten keinen, die Überschrift sagt es.
- **Ein Video sieht jedes Mal anders aus:** als Markdown-Überschrift (`serverschrank`), als
  Kachel (`elf-titel`), als Entitätszeile (`live-raum`), als Punktlabel (`erste-videos`). Ein
  Video ist immer eine Kachel mit `youtube`-Icon, Titel als Name, „Kanal · Datum“ als Zustand.

## Kit und Abstände

- Überschrift, Abstand zum Raster, Seitenränder (64 px links, 48 px unten) und Rasterlücken
  (32 px) sind auf allen Folien gleich. Das ist sauber.
- Spaltenaufteilungen: 12; 8 + 4; 7 + 5 (`sonntag`, `uhrzeit`, `rennen`, `champion`, `hof`,
  `wie`, `fernbedient`); 5 + 7 (`einfach`); 9 (`farbe`, `gesichter`); 10 (`kein-rezept`);
  6 + 6 (`sowie`, `live-raum`, `danke`). Auf zwei bis drei Muster festlegen (Punkt 6).
- Zeilenumbrüche: Waisen in Sekundärzeilen („euch“, „Videos“ auf `raum`, „ChatGPT.“ auf `ki`,
  „Stand:“ am Zeilenende auf `wie`, „häufigster Farbe“ auf `farbe`). Für `.sensor-secondary`
  und Markdown-Absätze `text-wrap: pretty`. In Überschriften trennt `balance` Präposition und
  Zahl („in / 44 Sekunden“ auf `gleichzeitig`, „der / Thumbnails“ auf `gesichter`, „ist /
  Smartzeug“ auf `rennen`, „die / oft“ auf `woerterkarte`): geschützte Leerzeichen setzen oder
  umformulieren. Im Videotitel auf `serverschrank` „10 / Gbits/s“: geschütztes Leerzeichen.

## Referentenansicht, Einstellungen

- **Referentenansicht** (1920×1080): klar aufgeteilt, Notiz groß, Jetzt und Als Nächstes,
  Zeit gegen Plan, Folienliste mit übersprungenen Folien. Die Notizen sind bis auf `titel`
  noch leer, die Notizfläche konnte ich deshalb nicht beurteilen. Bei 1280×720 (Laptop mit
  150 % Skalierung) laufen die Kapitel-Tabs unter das Live-API-Badge („Danke“ abgeschnitten)
  und der Teilname wird gekürzt („02 Wie die Sz…“): Minuten nur am aktiven Tab zeigen oder
  die Tab-Leiste scrollen lassen.
- **Einstellungen (Taste p):** sieht aus wie Einstellungen → Personen und ist gut zu
  bedienen. Seitenleiste fehlt, Initialen siehe Punkt 9. Im Druckmodus (`?print`) reagiert
  die Taste nicht, das ist gewollt.

## Notizen je Folie

**Start**

- `titel`: gut. Ansichtskopf, Badges, Abschnitt „Datenkrake“ mit zwei Kacheln ist echtes HA.
  Rechts viel Leere, für eine Startansicht in Ordnung. Optional die Glocke mit Zähler „1“ wie
  in der Referenz (Ort für ein Easter Egg).
- `wer`: Personenkacheln gut. Initialen „LI“, „JA“ (Punkt 9). „Wer?“ ist ein Etikett, als
  Einstieg vertretbar.
- `was`: Entitätenkarte ohne Kopf, sauber. Untertitel mit „gevorratsdatenspeichert“ trägt.
- `warum`: Logbuch gut. In Schritt 0 bleibt über der Karte ein leeres Band für den Untertitel
  (gegen Sprünge gedacht, sieht aber wie eine fehlende Zeile aus); den zweizeiligen Eintrag
  „Heatmaps, Werbeabschnitte …“ auf eine Zeile kürzen.
- `wie`: Icon der Entitätenkarte nach links (Punkt 3), Karte widerspricht der Überschrift
  (Punkt 6).
- `abfragen`: Einheit schwebt, „Monat“ weg, Ursprung (Punkt 7). Sensorkarte „0,3 %“: Einheit
  „%“ lassen, „der Abfragen mit Änderung“ in die zweite Zeile.

**Raum**

- `raum`: Kanalnamen in 20 px (Punkt 2), Initialen (Punkt 9), drei gleiche Karten in Schritt 2
  (Abos-Karte weglassen), Waisen in den Sekundärzeilen.
- `festland`: als Schaufenster stark. Führungslinien laufen über Knoten (smartrev 215 px lang,
  „Spiel und Zeug“ zeigt eher auf den großen blauen Knoten), ein Ausreißer unten links
  streckt das Layout: Ausreißer abschneiden oder Layout beschneiden. Karte „693 von 741“
  wiederholt die Überschrift, die Karte „12 % Überschneidung“ trägt die Pointe und bleibt.

**01 Videos & Shorts**

- `kapitel-videos`: Punkt 4.
- `erste-videos`: Schritt 0 leer (Punkt 5); Schritt 1: 15 Titel in 20 px, abwechselnd links
  und rechts vom Punkt; Punkte alle blau. Punkte grau, ältester orange, drei Titel.
- `shorts`: Ticks und Teiljahr (Punkt 7). Rekordkarte passt (Flotomation ist im Raum).
- `ifa`: Loch rechts, Ticks ungleich, Einheit schwebt.
- `laenger`: Loch rechts. „3:06 Min.“ schwebt 70 px über seinem Punkt auf einer Gitterlinie:
  Label rechts neben den Punkt. Achse in Dezimalminuten, Labels in Minuten:Sekunden: Labels
  als „3 Min.“ und „16 Min.“ oder Achse in Minuten:Sekunden.
- `acht-minuten`: Vorbild, zwei Zustände gut. Einheit schwebt.
- `abos`: Loch rechts, Label über der 80.000-Linie. Karte über 12 Spalten.
- `serverschrank`: erzählt gut. Videotitel als Kachel statt Markdown (siehe Diagramme), „10 /
  Gbits/s“ schützen, „Datum“ weg.

**02 Wie die Szene spricht**

- `kapitel-sprache`: Punkt 4.
- `einfach`: Schritt 0 („Unbekannt“) ist eins der besten HA-Bilder im Deck. Schritt 1: zweite
  und dritte Zeile der linken Karte streichen, sie wiederholen das Diagramm.
- `tempo`: Punkte 1, 2, 5.
- `fuellwoerter`: drei Botschaften auf einer Folie, 15 Labels aus Wort und Faktor eng
  untereinander, Referenzlinie durch die „mal“-Labels, der Balken aus der Überschrift
  (verdrahtet) ist nicht hervorgehoben. Verdrahtet orange, Rest grau, rechte Karten in die
  Notizen; „Vor allem bei einem“ ist als Kartentitel ohne Erklärung unverständlich.
- `laengste-woerter`: Schaufenster, funktioniert, die Wörter sind der Inhalt. Schritt 0 mit
  grauem Balken und „?“ ist gut. Balken grau statt blau (Punkt 1).
- `besitzer`: drei gleiche Karten mit dreimal demselben Icon. „0 von 1.246“ in Blau erklärt
  sich nicht; die dritte Karte bricht in zwei Zeilen, die anderen nicht. YAML als eigene
  Pointe sprechen, die Karte nur mit der Zahl.
- `ki`: Einheit „Nennungen je 100.000 Wörter“ passt nicht zur Überschrift „alle 2.700 Wörter“.
  Endlabel „37, also alle 2.700 Wörter“. Waise „ChatGPT.“ in der Markdown-Karte.
- `woerterkarte`: Kontextzeile in die Karte (siehe Diagramme). Überschrift bricht nach „die“:
  kürzen auf „Wörter, die oft zusammen fallen, liegen nah beieinander“. Im Zoom sind Wörter
  an Rand links und oben abgeschnitten („einigungsmittel“, „hmutz“, „modell“): Ausschnitt
  etwas nach rechts unten schieben.
- `ciao`: gut. „0 %“ doppelt am Ursprung.

**03 Kommentare**

- `kapitel-kommentare`: Punkt 4.
- `stimmung`: gutes Diagramm, Orange auf „Dank“. Korrekturen-Karte ist eine zweite Botschaft,
  ihre Einheit bricht als 48-px-Zeile um.
- `herzen`: Schritt 0 ist das Vorbild für alle Ratefolien. Schritt 1: Gleichstand bei 49 %,
  alle Balken blau, „blau: heute hier“ in der Kontextzeile ist eine versteckte Legende und hier
  leer, weil alle blau sind. Schalter größer als in der Demo (`12-detail-schalter.png`).
- `antworten`: Punkt 1, Labels unter der Referenzlinie.
- `emoji`: als Schaufenster stark, Raten funktioniert. Emoji-Schrift bündeln (siehe oben).
  Die 45 grauen Zahlen in 24 px liest hinten niemand; nur die erste Zahl je Kanal zeigen.
- `besuch`, `top-kommentar`: Platzhalter, werden übersprungen, nicht bewertet.

**04 Rhythmus**

- `kapitel-rhythmus`: Punkt 4.
- `sonntag`: Vorbild: zwei Labels, Orange auf der Antwort. Viermal dasselbe Kalender-Icon.
- `uhrzeit`: Punkt 8. „Exakt zur vollen Stunde“ ist eine zweite Botschaft, und
  haus:automation mit 2,7 % zwischen 69, 66 und 63 % sieht ohne Erklärung wie ein Fehler aus.
- `rennen`: Das Diagramm nutzt 470 von 965 px Kartenbreite, die grauen 3-px-Striche
  verschwinden auf dem Beamer. Plot auf volle Kartenbreite, Striche 3 HA-px. Bedeutung von Blau
  (Diagramme).
- `serie`: Überschrift mit zwei Aussagen. Orange auf simon42 (läuft noch), der Rekord von
  Spiel und Zeug ist blau: entscheiden, was der Punkt ist. Samstagskarte ist eine dritte
  Botschaft.
- `gleichzeitig`: gut, das Band „44 Sekunden“ erklärt sich. Punkt 8. Elf Zeitlabels: nur das
  erste und letzte im Band. „in 44 Sekunden“ mit geschütztem Leerzeichen.
- `saison`: Punkt 8. Medianspalte und „noch keiner“ sind gut.

**05 Thumbnails & Titel**

- `kapitel-thumbnails`: Punkt 4.
- `farbe`: Schritt 0 und 1 gut. Schritt 2: Rot ist im Bild nicht zu sehen (Diagramme).
- `gesichter`: Punkt 1, Jan Pörtner aus der Überschrift markieren. „63 %“ unter der
  gestrichelten Linie.
- `elf-titel`: Schritt 0 Punkt 5. Schritt 1: die Titelliste ist kein HA-Kartentyp; als
  Logbuchkarte (jede Titeländerung ein Eintrag, Zeitraum als Zeit) wäre sie HA und passt zum
  Thema Verlauf.
- `kein-rezept`: Werte an die Balken (`labels: "all"`), Loch rechts.
- `sowie`: zehn gleiche Anführungszeichen-Icons, Kontextzeile frei in 28 px, „Rechts:“ ist
  unklar („Zahl: Titel mit dem Wort bei diesem Kanal von allen Titeln mit dem Wort“).

**Experiment und Ende**

- `fernbedient`: Icon der Entitätenkarte nach links. Die Idee aus dem Brief, „1 Gerät, 103
  Abos“ als Integration, wäre als Integrationskarte aus Einstellungen → Geräte & Dienste
  („FERNBEDIENT · 1 Gerät · 103 Entitäten“) für jeden HA-Nutzer sofort lesbar.
- `champion`: Sensorkarte wiederholt Linienende und Kartentitel; Monatslabels (Punkt 7).
  Schritt 1 mit „Zeit für 100 Abos“ ist eine gute Pointe.
- `hof`: Logbuch gut. Balken ohne Achse, aber mit Achsenname „Videos“: Name weg. Datumsformat
  der Kontextzeile.
- `live-raum`: Liste mischt ein Video mit drei Kanälen, unsortiert (111.796 über 231.393),
  zwei verschiedene Icons (Punkt 6).
- `danke`: gut, 116.442 „Dank“ ist ein starkes Ende. Schritt 1: Punkt 10.

## Bilder in `review/design/`

Referenz links, Deck rechts, beide 1920×1080:

- `01-app-rahmen-kacheln-badges.png`: Seitenleiste, Kopfleiste, Tabs, Badges, Kacheln.
- `02-verlaufskarte-sensorkarte.png`: Verlaufs- und Sensorkarten gegen `abfragen`.
- `03-entitaetenkarte.png`: Entitätenkarte gegen `wie`.
- `04-badges-personen.png`: Badges und Entitätskarten gegen `raum` Schritt 2.
- `05-balken.png`: Energie-Balken gegen `sonntag`.
- `06-assist.png`: Assist-Dialog gegen `danke` Schritt 1.
- `07-einstellungen-personen.png`: Einstellungen → Personen gegen den Einstellungsbildschirm.
- `08-kapitel-gegen-ansicht.png`: HA-Ansicht mit Kopf gegen `kapitel-videos`.

Ausschnitte im selben HA-Maßstab (Referenz zweifach vergrößert):

- `10-detail-kartenkopf-achsen.png`, `11-detail-entitaetenkarte-kopf.png`,
  `12-detail-schalter.png`, `13-detail-initialen.png`, `14-detail-assist-kopf.png`,
  `15-detail-badges.png`.

Beamer-Simulation (3-m-Leinwand aus 15 m, Schwarzwert 8 %, Sättigung −20 %):

- `20-beamer-raum-0.png`, `21-beamer-erste-videos-1.png`, `22-beamer-tempo-1.png`,
  `23-beamer-sonntag.png` (zum Vergleich, was gut ankommt).
