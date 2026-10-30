# Verifikation 1: acht Kandidaten fürs Geld-Kapitel

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026, 17:08 UTC), nur die 39 Kiosk-Kanäle (`ch`/`v` aus dem Prelude). Alle eigenen Abfragen liegen in `verify-1/sql/`, jede mit dem Aufruf in der ersten Zeile, alle vom Repo-Root. Keine LLM-Daten in diesen acht Kandidaten, kein LLM-Lauf.

| ID | Kurztitel | Urteil | Warum, in einer Zeile |
|---|---|---|---|
| K01 | Fremdwerbung vorne, Eigenwerbung hinten | CONFIRMED (Eigenwerbung weicher formulieren) | Sponsor-Ansage 2 bis 4 % im letzten Viertel, Abo-Bitte 64 %, mit eigener Phrasenliste und gegen SponsorBlock bestätigt; Discord/Mitgliedschaft nur gepoolt "meistens" hinten, im Kanal-Median 46 %. |
| K02 | Beschreibung ändert sich nach dem Upload | CONFIRMED mit korrigierten Zahlen | 101 der 559 Videos hatten schon vor der Veröffentlichung eine Fassung; nur Änderungen nach dem Upload gezählt: 31 % statt 34 %, Median 9 h statt 6 h, "meist am ersten Tag" statt "in den ersten Stunden". |
| K03 | link.amazon in drei Monaten bei 23 Kanälen | CONFIRMED | Alles exakt nachgerechnet; 2.797 alte Beschreibungen nach dem 23.07. neu gelesen (2.518 im Oktober), keine mit link.amazon. |
| K04 | Amazon ist der Laden der Szene | CONFIRMED nur der Amazon-Teil | Amazon 61 % aller, 65 % der langen Beschreibungen, 36 Kanäle; "AliExpress ist Platz zwei" hält nicht: der Grashüpfer-Shop steht in 369 Beschreibungen (2,9 %), SONOFF nach Domain gleichauf. |
| K05 | Die Zahl im Code ist der Rabatt; 5 oder 10 %, Rekord 87 | CONFIRMED (ohne "typisch") | 57 von 69 (eigene Regel: 40 von 45), 5/10 % bei 51 bis 58 %, 87 % Internxt bei simon42 im Original gelesen; "der typische Code ist Name plus Zahl" stimmt nur für gut die Hälfte der Codes mit eigenem Namen. |
| K06 | "In der Beschreibung": Anstieg vs. 4.566-mal | Anstieg REJECTED, 4.566-mal CONFIRMED | Der Sprung "jedes fünfte → jedes zweite" ist ein Schreibweisen-Effekt der Untertitel ("video beschreibung" bis 2022 getrennt); mit beiden Schreibweisen 34 → 44 % in denselben Kanälen, nur 7 von 13 steigen. |
| K07 | Hue: Preis, Home Assistant: Wie-Fragen | PLAUSIBLE | Home-Assistant-Teil hält in 11 bzw. 14 von 17 Kanälen; der Hue-Faktor 1,8 ist gepoolt, 80 % der Kommentare von einem Kanal, Median-Video nur 1,09. |
| K08 | U200 von 270 auf 149,99 €, FP2 57,99 € | CONFIRMED mit korrigierten Fundstellen | U200-Reihe stimmt (alle Stellen gelesen); die drei FP2-Videos mit genau 57,99 € sind 07.10.2025, 23.06.2026 und 06.10.2026, alle simon42; 10.03.2026 steht im Transkript 57,98 €. |

---

## K01 Fremdwerbung vorne, Eigenwerbung hinten

**Neu gerechnet** (`verify-1/sql/01_k01_positions.sql`): eigene, strengere Phrasenlisten (Sponsor: "Sponsor des heutigen Videos", "heutiger Sponsor", "Video wird … präsentiert/unterstützt", "gesponsert von", "in Kooperation mit", "Werbepartner", "bezahlte Partnerschaft", "kommen wir zum Sponsor"; Eigenwerbung nur Kanalmitglied, Patreon, Discord, Steady, Merch; Abo wie bei der Forschung), Fenster Segment plus Folgesegment, erste Fundstelle je Video, gleiche Basis (5.359 lange Videos mit Transkript, 38 Kanäle).

| | Behauptet | Eigene Liste | Forscher-Datei neu gelaufen |
|---|---|---|---|
| Sponsor: Videos, Kanäle | 194, 23 | 148, 23 | 194, 23 |
| Sponsor erstes / mittleres / letztes Viertel | 48,5 / 47,9 / 3,6 % | 52,7 / 45,3 / 2,0 % | identisch |
| Sponsor Median-Position | 26 % | 23 % | 26,2 % |
| Abo: Videos, letztes Viertel, Median | 3.986, 64,3 %, 94,5 % | 3.986, 64,3 %, 94,5 % | identisch |
| Eigenwerbung: Videos, letztes Viertel, Median | 401, 57,9 %, 86 % | 376, 60,1 %, 88 % | identisch |

- Unabhängige Quelle, SponsorBlock auf langen Videos der 39: Sponsor-Bereiche (161 in 138 Videos, 5 Kanäle) beginnen zu 6,2 % im letzten Viertel, Median 30 % der Laufzeit; "interaction" (Abo-Bitten, 67 Bereiche, 9 Kanäle) zu 50,7 %, Median 76 %. Gleiche Richtung, aber dünn und Spiel-und-Zeug-lastig.
- Ohne den jeweils größten Kanal: Sponsor ohne Spiel und Zeug 2,8 % letztes Viertel (107 Videos, 22 Kanäle), Abo ohne SmarthomeAssistent 65,3 %, Eigenwerbung ohne Steuer dein Leben 55,6 %.
- Kanal-Mittel (jeder Kanal mit mindestens 3 Videos zählt gleich): Abo Median 66 % letztes Viertel (34 Kanäle), Sponsor Median 0 % (14 Kanäle), **Eigenwerbung Median 46 % (19 Kanäle)**. Das "meistens hinten" bei der Eigenwerbung kommt von wenigen Kanälen mit festem Abspann (Steuer dein Leben 80 %, Jan Pörtner 87 %, Alex Kly 81 %); bei 7 der 18 Kanäle mit mindestens 5 Videos liegt der Anteil unter 40 %.
- Handprüfung (je erste Fundstelle, zufällig): Sponsor 16 von 20 echte Ansagen, 2 falsch (eine verneinte Form "keinen Werbepartner", einmal "präsentiert von" auf einer Verpackung), 2 unklar (Podcast-Abspann, "in Kooperation mit" bei einem Projekt). Alle 3 Sponsor-Treffer im letzten Viertel gelesen: eine echte späte Offenlegung, ein Podcast-Abspann, ein Gespräch über Werbepartner. Abo 11 von 12 (einmal "Kudos ... Daumen nach oben" bei Strava). Eigenwerbung 20 von 20 meinen den eigenen Discord, die Mitgliedschaft oder Patreon, aber die meisten sind der Abspann-Satz "Fragen gern in den Kommentaren oder auf Discord", keine Werbung für eine Mitgliedschaft.
- Bruchversuch Videolänge/Abspann-Vorlage: Die Abo-Bitte im Abspann ist genau das Phänomen, kein Störfaktor. 88 % der Videos mit Abo-Bitte haben irgendeine im letzten Viertel.

**Urteil: CONFIRMED** für Sponsor gegen Abo-Bitte. Die Eigenwerbung nur als "oft auch hinten" erzählen.

**Folientauglich:** "Die Sponsor-Ansage kommt fast nie im letzten Viertel eines Videos (2 bis 4 %), die Bitte um Abo und Like in zwei von drei Videos genau dort. Hinweise auf den eigenen Discord oder die Kanalmitgliedschaft stehen auch oft am Ende."

**[Methode]:** Gesprochene Stichworte in automatischen Untertiteln, erste Fundstelle je Video, 5.359 lange Videos mit Transkript auf 38 der 39 Kanäle, alle Uploads bis 30.10.2026. Die Sponsor-Liste findet nur angesagte Werbung (59 von 138 SponsorBlock-Werbeblöcken); die Zahlen sagen "wo", nicht "wie oft".

---

## K02 Beschreibung ändert sich nach dem Upload

**Neu gerechnet** (`verify-1/sql/02_k02_edits.py`, eigene Implementierung): gleiche Auswahl (Upload ab 29.05.2026, mindestens 14 Tage vor dem Snapshot, erste Fassung innerhalb 24 h gelesen, noch nach 7 Tagen gelesen), Texte mit normalisierten Leerzeichen verglichen, A-B-A-Wechsel geprüft.

| | Behauptet | Nachgerechnet, wie definiert | Nur Änderungen nach Veröffentlichung |
|---|---|---|---|
| Lange Videos geändert | 190 von 559 (34,0 %), 30 Kanäle | 190 roh, 187 ohne reine Leerzeichen (33,5 %), 29 Kanäle | **176 von 559 (31,5 %), 28 Kanäle** |
| Shorts geändert | 7 von 585 (1,2 %) | 6 von 585 (1,0 %) | **6 von 585 (1,0 %)** |
| Ohne Alles Automatisch | 150 von 513 (29,2 %) | 147 von 513 (28,7 %) | **139 von 513 (27,1 %)** |
| Erste Änderung, Median | 6,2 h | 6,7 h | **9,2 h** |
| innerhalb 1 h / 24 h / nach 7 Tagen | 62 / 121 / 30 | 62 / 119 / 30 | **48 / 108 / 30** (6 h: 82) |
| Links geändert | 141 (74,2 %) | 141 von 186 (75,8 %) | **131 von 176 (74,4 %)** |

- **Bruch gefunden:** 101 der 559 langen Videos (290 davon Premieren, `was_livestream`) hatten schon vor `published_at` eine Beschreibung im Collector. Die Forscher-Rechnung zählt deshalb auch Änderungen vor der Veröffentlichung und hat negative "Stunden nach Upload" (drei in meiner Stichprobe, bis -1.171 h). Nimmt man als Ausgangstext die Fassung zum Veröffentlichungszeitpunkt, bleiben 176 Videos. Die Richtung bleibt, die Zahlen werden etwas kleiner.
- "Meist in den ersten Stunden" hält nicht: 82 von 176 (47 %) innerhalb von 6 h, 108 (61 %) innerhalb von 24 h. Wie oft der Collector in den ersten Stunden liest, sehen wir nicht; die Zeiten sind Obergrenzen.
- A-B-A-Wechsel: 1. Reine Leerzeichen-Änderungen: 3 (lang), 1 (Short), eine davon war die einzige "Änderung" bei Stecker Checker.
- Handprüfung, 20 zufällige geänderte lange Videos, erste gegen letzte Fassung gelesen: alle 20 echte Änderungen durch den Kanal (Blogpost-Link eingesetzt, bit.ly getauscht, Amazon-Links statt Platzhalter "LINK", Hashtag ergänzt, eine Korrektur zu einer Aussage im Video, neu geschriebener Text). Kein Collector-Artefakt gefunden.
- Ohne den größten Kanal (Alles Automatisch, 40 von 46): 27 %. 25 der 26 Kanäle mit mindestens 9 beobachteten langen Videos haben mindestens eine Änderung, Median 34 % (gezählt ohne die Korrektur für Fassungen vor der Veröffentlichung).

**Urteil: CONFIRMED** mit den Zahlen der rechten Spalte.

**Folientauglich:** "Bei fast jedem dritten langen Video ändert sich die Beschreibung nach dem Upload noch, meist am ersten Tag, und in drei von vier Fällen ändern sich dabei Links. Bei Shorts passiert das in einem von hundert Fällen."

**[Methode]:** Nur Uploads seit 29.05.2026, die wir ab dem Upload mindestens 7 Tage beobachtet haben: 559 lange Videos, 585 Shorts. Gezählt wird ein Text, der nach der Veröffentlichung anders aussieht als zum Upload. Ohne Alles Automatisch (fast immer Blogpost-Link nachgetragen) 27 %. Zeitpunkte sind Obergrenzen, weil wir nicht im Minutentakt lesen.

---

## K03 link.amazon: in drei Monaten bei 23 Kanälen

**Neu gerechnet** (`verify-1/sql/03_k03_link_amazon.sql`, `03b_k03_reread.sql`), Suche nach "link.amazon/" mit und ohne https in allen Fassungen.

| | Behauptet | Nachgerechnet |
|---|---|---|
| Videos, Kanäle mit link.amazon | 168, 23 | 168, 23 (auch ohne Schrägstrich 168, 23) |
| Erstes Video | SmarthomeAssistent, 23.07.2026, "Ultenic AC1 Triflex \| TEST" | gleich (d0-8AmN9ZdI, Zeile "https://link.amazon/B0baRfFnk", auch nach Datum des ersten Lesens das erste) |
| Kanäle mit Amazon-Kurzlink seit 23.07., davon link.amazon | 27, 23 | 27, 23 |
| Anteil je Monat Juli/Aug/Sep/Okt | 10,6 / 36,8 / 17,5 / 43,0 % | identisch (Okt 68 von 158) |
| Alte Videos nach dem 23.07. neu gelesen, mit link.amazon | 2.800, 0 | 2.797, 0; 1.363 weiter mit amzn.to |
| Später nachgetragen (neue Videos) | 11, davon 9 vorher amzn.to | 11, 9 |

- Bruchversuch "die alten wurden zu früh neu gelesen": 2.518 der 2.797 alten Videos wurden zuletzt im Oktober gelesen, also lange nach dem Umstieg. 865 davon gehören den 23 Kanälen, die link.amazon nutzen, und haben einen Amazon-Link; keiner wurde umgestellt.
- Bruchversuch "ein Kanal trägt es": SmarthomeAssistent hat 68 der 168 Videos, aber die Zahl ist "Kanäle, die es mindestens einmal genutzt haben"; 23 Kanäle bleiben 23. Bei sechs Kanälen ist es bisher genau ein Video.
- Nur die 39: 27 link.amazon-Videos ausgeblendeter Kanäle fallen raus.

**Urteil: CONFIRMED.**

**Folientauglich:** "Am 23. Juli 2026 taucht in euren Beschreibungen zum ersten Mal Amazons neuer Kurzlink link.amazon auf. Drei Monate später haben ihn 23 von 39 Kanälen schon benutzt, in alten Beschreibungen stehen weiter die alten amzn.to-Links."

**[Methode]:** Alle Beschreibungsfassungen seit 29.05.2026, nur die 39 Kanäle. "Benutzt" heißt mindestens ein Video. Ältere Videos haben wir im Juni und noch einmal bis Ende Oktober gelesen (2.797 Videos), keins davon hat link.amazon. Warum umgestellt wird, sehen wir nicht.

---

## K04 Amazon ist der Laden der Szene

**Neu gerechnet** (`verify-1/sql/04_k04_shops.sql`, `04b_k04_other_shops.sql`), aktuelle Beschreibung je Video, Amazon nur nach Domain.

| | Behauptet | Nachgerechnet |
|---|---|---|
| Amazon, alle Beschreibungen | 7.830 von 12.854 (60,9 %) | 7.813 (60,8 %); Forscher-Skript neu gelaufen: 7.830 |
| Amazon, lange Videos | 6.230 von 9.628 (64,7 %) | 6.230 (64,7 %) |
| Amazon, Shorts | – | 1.583 von 3.226 (49,1 %) |
| Kanäle | 36 | 36 |
| AliExpress nach Domain | 185 (1,4 %) | 185 (1,44 %), 13 Kanäle |
| AliExpress mit Zeilenauflösung | 292 (2,3 %), 16 Kanäle | Skript neu gelaufen: identisch |

- **Bruch gefunden bei "Platz zwei":** Die Shop-Liste der Forschung ist eine Handliste. Nicht darin: der-grashuepfer-shop.de in **369 Beschreibungen (2,9 %)**, fast alle bei SmartHomeFox aus einer festen Linkzeile. Das ist mehr als AliExpress und mehr als jede vierzigste Beschreibung. Nach Domain allein liegt auch SONOFF (sonoff.tech 189, mit itead.cc 214) vor AliExpress (185). AliExpress ist nur nach Reichweite Zweiter (16 bis 19 Kanäle), und auch dort gleichauf mit SwitchBot (16).
- AliExpress selbst ist vor allem Vorlage: 192 der Nennungen bei Smart-Live (eine feste "Aliexpress"-Zeile), 132 bei CTech&Media (fester "Zigbee Dongle"-Link).
- Amazon ist ebenfalls zum Teil Vorlage: 5.273 Beschreibungen (41 % aller) haben eine Amazon-Zeile, die im eigenen Kanal in weniger als 20 Beschreibungen vorkommt, also einen video-eigenen Link. Der Rest hat nur Equipment-Zeilen und Ähnliches.
- Kanal-Mittel: Median 33 % der Beschreibungen je Kanal, Mittel 44 %, 15 der 39 Kanäle über der Hälfte. Ohne SmarthomeAssistent (1.468 von 1.546 mit Amazon) 56 %. "Fast zwei von drei" gilt für lange Videos gepoolt, nicht für den typischen Kanal.

**Urteil: CONFIRMED** nur für den Amazon-Teil; "AliExpress ist Platz zwei" und "nicht einmal jede vierzigste" nicht auf die Folie.

**Folientauglich:** "In fast zwei von drei Beschreibungen langer Videos steht ein Amazon-Link, auf 36 von 39 Kanälen. Kein anderer Händler kommt auf mehr als drei von hundert Beschreibungen."

**[Methode]:** Aktuelle Beschreibung von 12.854 Videos, Amazon nur nach Link-Domain (amzn.to, amazon.*, link.amazon, amzlink.to, amzn.eu), feste Linkzeilen zählen mit. Über alle Videos inklusive Shorts sind es 61 %. Andere Händler nach Domain gezählt; der größte (2,9 %) stammt fast ganz aus einem Kanal.

---

## K05 Die Zahl im Code ist der Rabatt; 5 oder 10 %, Rekord 87

**Neu gerechnet** (`verify-1/sql/05_k05_codes.py`, `05b_k05_internxt.sql`): eigene Code-Erkennung (Token nach "Code", "Rabattcode" usw., URLs entfernt), Kanalnamen nur aus Wörtern des Kanaltitels (keine Kürzel-Liste), Prozentsatz = der dem Code **nächste** auf der Zeile, nicht der erste.

| | Behauptet | Eigene Regel | Forscher-Skript neu gelaufen |
|---|---|---|---|
| Codes, Kanäle, Videos | 481, 29, 976 | 443, 29, 917 | identisch |
| Codes mit eigenem Namen, davon mit Endzahl | 213, 110 (22 Kanäle) | 153, 78 (19 Kanäle) | identisch |
| Mit Prozentsatz, Endzahl = Prozent | 57 von 69 (82,6 %) | 40 von 45 (88,9 %); ohne Spiel und Zeug 29 von 32 | identisch |
| 5 oder 10 % | 153 von 300 Angeboten (51,0 %) | 140 von 257 Codes (54,5 %); Kanal-Median 62 %; ohne Spiel und Zeug 58 % | identisch |
| Höchster Wert | 87 % Internxt, simon42 | 87 % Internxt, simon42 | identisch |

- Unterschied der Regeln: Meine Namensliste kennt keine Kürzel (SHA, FOX, TSH, SUZ, AAT), deshalb weniger Codes; die Quote bleibt gleich oder steigt.
- Handprüfung der Forscher-Liste, 25 zufällige der 69 Name-plus-Zahl-Codes mit Prozent: 21 sind saubere Treffer, 3 richtig als Ausnahme erkannt, 1 unsicher (z. B. "5% Rabatt Code: STECKER5", "Code für 10%: smartrev10", "10% Rabatt + kostenlosen Versand mit dem Gutscheincode: technikinside10"); die drei Ausnahmen sind die bekannten (SUZ2024 mit 50 %, SMARTDOMEX2, SPIELDH2300). Der unsichere (ACHA8KOL10) zählt nur über das Kürzel "ach" als Name.
- 87 %: Zeile im Original "87% sparen auf den lebenslangen Ultimate-Tarif (5 TB). Code SIMON42 ist über den Link bereits angewendet", 6 Videos von simon42, 18.02. bis 13.09.2026. CTech&Media "Sichere dir 85% Rabatt bei Internxt mit dem Code: CTECHMEDIA", 1 Video, 30.08.2026.
- **"Der typische Creator-Code ist Name plus Zahl" hält nicht als allgemeine Aussage:** Name plus Zahl sind 110 von 481 Codes (23 %), es gibt 150 generiert aussehende Shop-Codes. Unter den Codes mit eigenem Namen ist es gut die Hälfte (110 von 213).

**Urteil: CONFIRMED** für "Zahl = Rabatt", "5 oder 10 % bei jedem zweiten" und "87 %"; "typisch" umformulieren.

**Folientauglich:** "Wer seinen Namen in den Code packt, hängt oft eine Zahl dran: SIMON10, STECKER5, MARCTESTET5. Steht ein Prozentsatz daneben, ist die Zahl in fünf von sechs Fällen genau der Rabatt. Jeder zweite Code bringt 5 oder 10 Prozent, der großzügigste 87 Prozent auf einen Cloud-Speicher-Tarif bei simon42."

**[Methode]:** Alle Beschreibungsfassungen der 39 Kanäle, Code = Wort nach "Code", "Rabattcode", "Gutscheincode" usw. mit Ziffer, Großschreibung oder eigenem Namen; Prozentsatz aus derselben Zeile. 69 Codes mit eigenem Namen, Endzahl und Prozentsatz; 300 Kombinationen aus Kanal, Code und Prozentsatz. Regelbasiert, nicht jeder Code von Hand geprüft.

---

## K06 "In der Beschreibung": Anstieg (codes-und-links) gegen 4.566-mal (wie-gesagt)

**Neu gerechnet** (`verify-1/sql/06_k06_beschreibung.sql`, `06b_k06_spelling.sql`): ein Text je Video, drei Definitionen nebeneinander: A = Muster aus codes-und-links, B = Muster aus wie-gesagt, C = B ohne "Infobox".

**Warum die Jahreswerte auseinanderliegen:** Die automatischen Untertitel schrieben bis 2022 "video beschreibung" getrennt, ab 2023 "videobeschreibung" zusammen.

| Uploadjahr | Videos mit "video beschreibung" | mit "videobeschreibung" |
|---|---|---|
| 2020 | 27,9 % | 1,8 % |
| 2021 | 26,3 % | 1,6 % |
| 2022 | 24,5 % | 14,3 % |
| 2023 | 2,5 % | 25,3 % |
| 2024 | 0,2 % | 31,7 % |
| 2025 | 0,1 % | 37,2 % |

Muster A verlangt "(in der) videobeschreibung" oder "(in der) beschreibung" und verfehlt damit "in der video beschreibung". Das gleiche Muster bei den gleichen Kanälen (SmarthomeAssistent 59-mal getrennt 2021, 0-mal 2023) erklärt den Sprung.

| Lange Videos mit Hinweis | A (codes-und-links) | B (wie-gesagt) | C (B ohne Infobox) |
|---|---|---|---|
| 2019 | 17,6 % | 39,0 % | 30,2 % |
| 2020 | 22,1 % | 38,3 % | 36,0 % |
| 2021 | 15,7 % | 39,3 % | 35,0 % |
| 2022 | 26,1 % | 44,8 % | 44,1 % |
| 2023 | 29,9 % | 31,8 % | 30,3 % |
| 2024 | 40,4 % | 39,9 % | 39,4 % |
| 2025 | 53,1 % | 49,4 % | 48,9 % |
| 2026 | 48,6 % | 47,4 % | 47,0 % |
| Dieselben 13 Kanäle, 2019–21 → 2024–26 | 18,0 → 50,4 %, 12 von 13 steigen | 38,8 → 45,2 % | 34,1 → 44,4 %, **7 von 13 steigen**, Kanal-Median 41,7 → 44,0 % |

- Damit fällt der Anstieg "jedes fünfte → jedes zweite" weg; er ist zum größten Teil ein Wechsel der Untertitel-Schreibweise. Mit beiden Schreibweisen bleibt ein kleiner Anstieg, der nicht in allen Kanälen da ist.
- Die Zählung von wie-gesagt ist exakt reproduziert: **4.566 Nennungen in 2.453 von 8.100 Videos**, lange Videos **2.334 von 5.504 (42,4 %)**, Shorts 119 von 2.596. Sprechzeit auf zweitem Weg: 15.329 Wörter (3,36 je Treffer) bei 2,83 Wörtern je Sekunde = **90,3 Minuten**, gleich wie die Forscher-Rechnung mit dem Tempo je Video.
- Handprüfung: 20 Treffer aus 2019–2021 (nur B, nicht A) und 20 aus 2024–2026 gelesen: 40 von 40 zeigen auf die eigene Videobeschreibung ("verlinke ich dir unten in der video beschreibung", "den Link findest du in der Videobeschreibung", "packe ich dir mit in die Infobox").
- Rest-Risiko: Transkripte alter Jahre gibt es nur für 7 bis 14 Kanäle; der Gesamtwert 42 % ist über alle Jahre gemischt.

**Urteil:** codes-und-links "jedes fünfte → jedes zweite": **REJECTED**. wie-gesagt "4.566-mal, 42 %, anderthalb Stunden": **CONFIRMED**. Für die Jahre gilt nur Definition B (oder C); dann ist die Aussage "heute fast jedes zweite lange Video" haltbar, ein Anstieg nicht.

**Folientauglich:** "Ihr habt 4.566-mal auf die Videobeschreibung gezeigt, in 42 % aller langen Videos mit Transkript. Nur diese drei, vier Wörter wären zusammen rund anderthalb Stunden Sprechzeit."

**[Methode]:** Automatische Untertitel von 8.100 Videos der 39 Kanäle (5.504 lang), gezählt "(unten) in/aus/unter der (Video-/Info-)Beschreibung", "Videobeschreibung" in beiden Schreibweisen und "Infobox". Sprechzeit geschätzt: Wörter je Treffer geteilt durch das Sprechtempo. Keine Aussage über den Verlauf: die Untertitel schreiben das Wort seit 2023 anders.

---

## K07 Hue: Preis, Home Assistant: Wie-Fragen

**Neu gerechnet** (`verify-1/sql/07_k07_hue_ha.sql`): gleiche Quelle (analysis_comments_video, Schlagwort-Treffer purchaseIntent und howToQuestion, 1.791 lange Videos, 83.086 Kommentare, 33 Kanäle, Uploads bis 22.07.2026), aber Vergleich gegen den Rest des Kanals ohne die Themen-Videos und zusätzlich pro Video und pro Kanal.

| | Behauptet | Nachgerechnet |
|---|---|---|
| Hue: Videos, Kanäle, Kommentare | 41, 10, 2.614 | 41, 10, 2.614 |
| Hue: Kaufgespräch je 100 | 8,4 | 8,42 (220 Treffer) |
| Hue: Faktor gegen eigenen Kanal | 1,80 | 1,80; gegen den Rest des Kanals 1,89 |
| Hue: Wie-Fragen | 0,89 | 0,89 |
| HA: Videos, Kanäle, Kommentare | 525, 20, 19.031 | 525, 20, 19.031 |
| HA: Kaufgespräch, Wie-Fragen | 0,84 / 1,18 | 0,84 / 1,18; gegen den Rest des Kanals 0,64 / 1,65 |

- **Hue hängt an einem Kanal und wenigen Videos:** Spiel und Zeug hat 2.091 der 2.614 Kommentare (80 %) und 176 der 220 Treffer. Danach SmarthomeAssistent (329 Kommentare, Faktor 1,5) und smartrev (91, Faktor 4,2); die anderen sieben Kanäle haben zusammen 103 Kommentare und 1 Treffer. Ohne Spiel und Zeug: 44 Treffer in 523 Kommentaren, Faktor 1,84, im Grunde zwei Kanäle. Ohne das Spitzenvideo (Wall Washer, 64 Treffer): 1,47. **Pro Video (mindestens 20 Kommentare): 12 von 22 über dem eigenen Kanal, Median-Faktor 1,09.**
- Home Assistant ist breit: von 17 Kanälen mit mindestens 3 HA-Videos haben 11 weniger Kaufgespräch und 14 mehr Wie-Fragen als im Rest des Kanals (Median 0,65 und 1,78). Ohne simon42 (größter Kanal): 0,60 und 1,45.
- Titel von Hand gelesen: alle 41 Hue-Treffer meinen Philips Hue, aber rund ein Viertel davon sind Tests von Alternativen oder Nachbauten ("Govee … Alternative zur Philips Hue Sync Box", "LIDL … Hue Go Alternative").
- Rekordvideo "Philips Hue Wall Washer im Test" (Spiel und Zeug, 17.06.2025): 226 Kommentare, 64 Treffer, 28,3 je 100, nachgerechnet.
- Zeitraum: Alle Kommentar-Auswertungen liegen vor dem 24.08.2026; keine Kommentartexte im Snapshot, nur Zählungen.

**Urteil: PLAUSIBLE.** Der Home-Assistant-Teil ist sicher, "fast doppelt so oft bei Hue" ist ein gepoolter Wert aus vor allem einem Kanal.

**Folientauglich:** "Unter Home-Assistant-Videos reden die Kommentare seltener über Preis und Kauf als sonst im selben Kanal und fragen dafür öfter, wie etwas geht." Hue nur als Beispiel aus einem Kanal und nur mit dessen Einverständnis: "Unter den Hue-Tests von Spiel und Zeug wird besonders viel über den Preis geredet."

**[Methode]:** Schlagwortsuche über die gesammelten Kommentare von 1.791 langen Videos (Uploads bis 22.07.2026, 33 Kanäle), Treffer je 100 Kommentare, verglichen mit dem Rest des eigenen Kanals. "Kaufgespräch" zählt auch "teuer", "günstig", "Preis". Thema nach Wort im Titel.

---

## K08 Deal-Preise: Aqara U200 und FP2

**Neu gerechnet** (`verify-1/sql/08_k08_prices.sql`): eigene Suche (u200, u 200, fp2, f p 2), Kontext 2 Segmente davor bis 4 danach, ohne Ausschluss von FP300/FP400-Kontexten, dazu Beschreibungszeilen. Jede Fundstelle unten gelesen.

U200, alle genannten Stellen bestätigt:

| Datum | Kanal | Im Transkript |
|---|---|---|
| 10.08.2024 | technik inside | "Mit 270€ inkl. Akku und Keypad" |
| 27.03.2025 | T-Flow Smart Home | "für sage und schreibe 190 € statt sonst 270 €" |
| 26.05.2025 | technik inside | "das mit 180 € deutlich günstiger ist" |
| 20.06.2025 | SmarthomeAssistent | "Mit einem Preis von meist um die 190 €" |
| 07.10.2025 | simon42 | "das U200 hier für 169,99 Euro" |
| 21.11.2025 | simon42 (Black-Friday-Deals) | "das Aqara Smart Lock U200 für 149,99€" |
| 08.03.2026 | T-Flow Smart Home | "von 269 € auf 149 € runtergesetzt" (gleich im Short 12.03.2026 und in dessen Beschreibung) |
| 23.06.2026 | simon42 (Prime Day) | "Aqara Smart Lock U200 … für 149,99 Euro" |

- Zusätzlich gefunden, passt ins Bild: SmarthomeAssistent 29.09.2024 "etwa 215 €", T-Flow 04.01.2026 "Sale-Aktionen … für 150 € inklusive Keypad", technik inside 11.05.2026 "das Aqara U200 inkl. Keypad für 150€" (von der Forschung als "Vergleich mehrerer Schlösser" ausgeschlossen, der Betrag gehört aber eindeutig zum U200), simon42 10.03.2026 "gab es auch zuletzt am Black Friday für 149,99 Euro".
- 149,99 von 270 sind 44 % weniger; stimmt.

FP2, **korrigiert**:

| Datum | Kanal | Im Transkript |
|---|---|---|
| 11.10.2023 | smartrev | "FP2 66 €" (Prime Day) |
| 27.03.2025 | T-Flow Smart Home | "42% Rabatt den FP2 jetzt im Spring Sale für 58 €" |
| 07.10.2025 | simon42 | "den Aqara FP2 für 57,99€" (Titel "57€ für den FP2?!") |
| 10.03.2026 | simon42 | "FP2 für **57,98** Euro" |
| 23.06.2026 | simon42 | "aktuell zu haben für 57,99 Euro" |
| 06.10.2026 | simon42 | "Den gibt es aktuell für 57,99 Euro im Angebot" (FP2, im Umfeld werden FP300/FP400 erwähnt; deshalb fiel es aus der Forschungs-Abfrage) |

- Die drei Videos mit genau 57,99 € sind 07.10.2025, 23.06.2026 und 06.10.2026, alle von simon42; die Forschung hatte statt 06.10.2026 das Video vom 10.03.2026, in dem 57,98 € steht. Ob das 57,98 ein Hörfehler der Untertitel ist, lässt sich nicht sagen.
- "In euren Videos" stimmt für das U200 (fünf Kanäle). Die 57,99 € beim FP2 sind ein simon42-Befund; T-Flow nannte 58 €.

**Urteil: CONFIRMED** mit den korrigierten FP2-Fundstellen.

**Folientauglich:** "In euren Videos kostete das Aqara U200 im August 2024 noch 270 €, seit dem Black Friday 2025 wird es für rund 150 € empfohlen. Den FP2 gab es in drei Deal-Videos von simon42 für genau 57,99 €."

**[Methode]:** Gesprochene Preise aus automatischen Untertiteln, jede Fundstelle im Zusammenhang gelesen; Angebotspreise eines Tages, keine Preisreihe des Handels. U200: technik inside, T-Flow Smart Home, SmarthomeAssistent, simon42 (2024–2026). FP2 57,99 €: simon42 am 07.10.2025, 23.06.2026 und 06.10.2026.

---

## Abfragen

| Datei | Kandidat |
|---|---|
| `verify-1/sql/00_schema.sql` | Spalten, Basiszahlen (13.899 Videos, 4.239 Shorts, 39 Kanäle) |
| `verify-1/sql/01_k01_positions.sql` | K01 |
| `verify-1/sql/02_k02_edits.py` | K02 |
| `verify-1/sql/03_k03_link_amazon.sql`, `03b_k03_reread.sql` | K03 |
| `verify-1/sql/04_k04_shops.sql`, `04b_k04_other_shops.sql` | K04 |
| `verify-1/sql/05_k05_codes.py`, `05b_k05_internxt.sql` | K05 |
| `verify-1/sql/06_k06_beschreibung.sql`, `06b_k06_spelling.sql` | K06 |
| `verify-1/sql/07_k07_hue_ha.sql` | K07 |
| `verify-1/sql/08_k08_prices.sql` | K08 |

Neu gelaufen und mit den eigenen Zahlen verglichen: `werbung-im-video/sql/02_phrase_positions.sql`, `codes-und-links/sql/20_edits.py`, `30_shops.py`, `10_codes.py` (mit `--dump`). Die übrigen Forscher-Zahlen sind in den eigenen Abfragen enthalten (K03, K06, K07 und K08 reproduzieren die Definitionen der Forschung als eigene Spalten).
