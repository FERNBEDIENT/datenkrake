# Produkte: was nicht funktioniert hat

Snapshot `data/csv-2026-10-30b`, 39 Kiosk-Kanäle. Abfragen in `sql/91_dead_ends.sql` (Blöcke A bis E), `sql/90_suche_modelle.sql` und in den Kandidaten-Dateien.

## LLM-Produktnamen zählen

Die Namen in analysis_llm_video.products sind zu uneinheitlich, um Kanäle je Gerät zu zählen: dasselbe Schloss heißt "Lock Ultra", "SwitchBot Lock Ultra", "Smart Lock Ultra" (das ist dann aber oft das Nuki), das NAS "DXP4800 Plus", "NASync DXP4800 Plus", "UGREEN DXP4800 Plus". Ein Name-im-eigenen-Titel-Abgleich (`90_suche_modelle.sql`, Block 4) kommt beim DXP4800 Plus auf 7 Kanäle statt 11. Deshalb zählen alle Gerätekandidaten über Titel-Regex; die LLM-Namen haben nur Kandidaten geliefert.

## Preise aus dem LLM-Feld priceEur

Nur 4.033 von 53.190 Produkteinträgen mit source video/both tragen einen Preis (7,6 %). Für Saugroboter steigt der Median von 399,50 € (2019, 38 Einträge) auf 700 € (2026, 121 Einträge), aber die Jahre haben 17 bis 195 Einträge, die Modelle mischen sich (Haiku allein: 2025 nur 27 Einträge), und Werte wie 1.500 können Pascal Saugkraft statt Euro sein. Zu dünn und zu unsicher für eine Folie.

## Gesprochene Preise in Saugroboter-Videos

615 lange Videos mit Saugroboter-Marke im Titel, aber nur 9 bis 73 je Jahr (2019 bis 2026) enthalten überhaupt einen Betrag "<Zahl> €/Euro" im Transkript, und die Beträge mischen UVP, Rabatt, Konkurrenzgeräte und Zubehör. Der Median des höchsten Betrags je Video springt zwischen 500 € und 1.000 € ohne klare Richtung. Verworfen; der saubere Weg sind einzelne Geräte mit gelesenem Kontext (U200, FP2 in `08_preise.sql`).

## Preise im Titel als Szenetrend

2026 nennen 3,9 % der Titel einen Eurobetrag, 2025 nur 1,1 %. Von den 115 Titeln 2026 kommen aber 65 von einem Kanal (SmarthomeAssistent, Muster "| TEST | 2.499€"). Ohne ihn bleibt ein kleiner Anstieg (50 gegen 31). Das ist eine Kanalgewohnheit, kein Trend der Szene.

## Harmony in den Transkripten

"Harmony" kommt in nur 36 Transkripten vor (2017: 10 Videos, seit 2021 je 1 bis 4). Automatische Untertitel schreiben den Namen teils als "Harmonie", das ein normales Wort ist. Für eine Zeitreihe zu dünn; die Harmony-Geschichte stützt sich deshalb auf Titel und auf den LLM-Status.

## Stance je Marke

Unter Haiku 5.5 hätten Netatmo (21 % kritisiert), Gardena, Bambu Lab, Bosch und Samsung den höchsten Kritik-Anteil. Das wäre eine Rangliste "welche Marke kommt schlecht weg", auf Basis ungeprüfter Modell-Labels. Nach den Regeln nicht verwendbar; die Stance taugt nur für Formatvergleiche (Shorts gegen lange Videos).

## "Empfohlen und später eingestellt"

Gesucht waren Produkte, die ein Kanal empfohlen hat und die später als eingestellt markiert sind. Außer der Harmony (empfohlen 2015 bis 2019 in 4 Kanälen, als eingestellt markiert vor allem 2024 bis 2026) hat kein Produkt genug Einträge. Home Assistant Yellow/Blue (6 Kanäle mit "discontinued") hat zu wenige Empfehlungen davor, Google/Nest ist eine Sammelmarke. Der Status "discontinued" ist außerdem modellabhängig (Haiku 5.5 0,91 %, DeepSeek v4.1 0,53 %, DeepSeek v3.1 0,17 % der Einträge), Anteile über die Zeit sind deshalb nicht vergleichbar.

## Sperrfrist-Cluster ohne Produkt

Die größten Titel-Cluster (mindestens 3 Kanäle mit demselben Wortpaar in 24 Stunden) sind keine Produktstarts: Home Assistant Community Showcase vom 09.09.2024 (12 Kanäle, schon auf `gleichzeitig`), IFA 2026 (11), das Gemeinschaftsprojekt "11 Profis" vom 15.12.2024 (6). Produktstarts kommen auf höchstens 4 Kanäle an einem Tag (Nuki Keypad 2 NFC, Aqara U200 Lite).

## Modellnummern-Tokens als Rennliste

Die automatische Liste der Tokens mit Buchstaben und Ziffern in mindestens 4 Kanälen enthält viel Rauschen ("teil1", "ifa2026", "top5", "gen2", "e27", "230v", "nach2"). Ein automatischer "Wer war zuerst"-Zähler darüber würde Serienteile und Messen werten. Die Rennliste in `04_geraete_rennen.sql` ist deshalb handverlesen.

## "Lock Ultra" ohne Ausschluss

Das Muster "lock ultra" trifft das Nuki Smart Lock Ultra (Spiel und Zeug, Flotomation, November 2024), das SwitchBot Lock Ultra (ab Mai 2025) und das SwitchBot Lock Ultra Max (ab September 2026). Ungefiltert ergibt das 14 Kanäle und einen falschen "Ersten". In `02` und `04` sind Nuki und Max ausgeschlossen.

## Shorts gegen lange Videos über alle Modelle

Über alle Modelle gerechnet ist der Unterschied in der Stance größer, als er ist, weil DeepSeek fast nur lange Videos bekam und dort viel öfter "empfohlen" schreibt (v4.1: 11,5 Empfehlungen je Kritik). Nur der Vergleich innerhalb von Haiku 5.5 ist fair (`05_stance_shorts.sql`).
