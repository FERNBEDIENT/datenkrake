# Prüfung der Kandidaten fürs Geld-Kapitel

Snapshot `data/csv-2026-10-30b` (Export 30.10.2026, 17:08:06 UTC), nur die 39 Kiosk-Kanäle. Zusammengeführt aus
`VERIFY-1.md` (K01 bis K08) und `VERIFY-2.md` (K09 bis K15); dort stehen je Kandidat die
nachgerechneten Zahlen neben den behaupteten, die Handprüfungen, die Bruchversuche und die
[Methode]-Zeile. Die Abfragen der Prüfer liegen in `verify-1/sql/` und `verify-2/sql/`.

Die 15 Kandidaten wurden aus den sechs `CANDIDATES.md` ausgewählt; die Prüfer kannten nur die
Kandidaten-Texte, die SQL-Pfade und die Regeln, keine Einschätzung. Ins Deck kommt nur, was
CONFIRMED ist, und zwar mit den korrigierten Zahlen und dem Wortlaut der Prüfer.

| ID | Kandidat (Ordner) | Urteil | Warum | Im Deck |
|---|---|---|---|---|
| K01 | Fremdwerbung vorne, Abo-Bitte hinten (werbung-im-video) | CONFIRMED | Sponsor-Ansage 2 bis 4 % im letzten Viertel, Abo-Bitte 64 %; mit eigener Phrasenliste und gegen SponsorBlock bestätigt. Eigenwerbung (Discord, Mitgliedschaft) nur „oft auch hinten“, im Kanal-Median 46 %. | `werbung-wo` |
| K02 | Beschreibung ändert sich nach dem Upload (codes-und-links) | CONFIRMED, korrigiert | 101 von 559 Videos hatten schon vor der Veröffentlichung eine Fassung. Nur Änderungen danach: 176 von 559 (31,5 %), Shorts 1,0 %, Median 9,2 h, Links in 74 %. | nein |
| K03 | link.amazon in drei Monaten bei 23 Kanälen (codes-und-links) | CONFIRMED | Alles exakt nachgerechnet; 2.797 alte Beschreibungen nach dem 23.07. neu gelesen, keine mit link.amazon. | nein |
| K04 | Amazon ist der Laden der Szene (codes-und-links) | CONFIRMED nur der Amazon-Teil | Amazon in 65 % der langen Beschreibungen, 36 Kanäle. „AliExpress ist Platz zwei“ hält nicht (ein Kanal-eigener Shop steht in 369 Beschreibungen, SONOFF nach Domain gleichauf). | nein |
| K05 | Die Zahl im Code ist der Rabatt; 5 oder 10 %, Rekord 87 % (codes-und-links) | CONFIRMED ohne „typisch“ | 57 von 69 (eigene Regel 40 von 45); 5 oder 10 % bei 51 bis 58 % der Codes; 87 % Internxt bei simon42 im Original gelesen. „Name plus Zahl“ gilt für gut die Hälfte der Codes mit eigenem Namen, nicht für den typischen Code. | `codes` |
| K06 | „In der Beschreibung“ (codes-und-links, wie-gesagt) | Anstieg REJECTED, 4.566-mal CONFIRMED | Der Sprung „jedes fünfte → jedes zweite“ ist ein Schreibweisen-Wechsel der Untertitel („video beschreibung“ bis 2022 getrennt). 4.566 Nennungen, 42,4 % der langen Videos, 90 Minuten Sprechzeit exakt reproduziert. | nein |
| K07 | Hue: Preis, Home Assistant: Wie-Fragen (publikum) | PLAUSIBLE | HA-Teil breit (11 bzw. 14 von 17 Kanälen); Hue 1,8 ist gepoolt, 80 % der Kommentare aus einem Kanal, Median-Video 1,09. | nein |
| K08 | Deal-Preise U200 und FP2 (produkte) | CONFIRMED, korrigiert | U200-Reihe stimmt, alle Stellen gelesen. Die drei FP2-Videos mit genau 57,99 € sind 07.10.2025, 23.06.2026 und 06.10.2026, alle simon42. | nein |
| K09 | Aqara-Welle zu den Prime Deal Days (marken-zeitlich) | CONFIRMED, Wortlaut | Dieselben 9 Kanäle in 70,6 h mit eigener Regel; nächstbreiteste Marke 4 Kanäle in 7 Tagen. Nicht „Aqara-Werbung“, sondern „Aqara-Code, Werbehinweis oder Sponsor-Ansage“. | `aqara-welle` |
| K10 | UGREEN DXP4800 Plus gleichauf mit dem FP2 (produkte) | CONFIRMED | 11 zu 11 Kanäle exakt; kein Einzelgerät über 11. Gilt mit Shorts und ohne DXP4800 Pro/GT. | `ein-geraet` |
| K11 | Nuki Keypad 2 NFC: vier Kanäle in 61 s (produkte) | CONFIRMED ohne „Wer war zuerst?“ | Zeiten auf die Sekunde; die Reihenfolge innerhalb der Minute macht YouTubes Zeitplaner. | nein |
| K12 | Harmony-Lücke (produkte) | PLAUSIBLE | Nachfolger-Titel halten (13 bzw. 14, 8 Kanäle); „meisterwähntes eingestelltes Produkt“ hält nicht (LLM-Gleichstand, Status aus heutigem Wissen). | nein |
| K13 | sevDesk: Schreibweisen und Partnerschaft (wie-gesagt, marken-zeitlich) | CONFIRMED, korrigiert | „Nie richtig geschrieben“ hält (0 von 8.100 Transkripten); 27 Schreibweisen in 24 Videos mit automatischen Untertiteln. Partnerschaft ab Januar 2020 belegt, nicht Dezember 2020; 58 Werbevideos. | Notiz zu `akara` |
| K14 | Akara, Dreamy, Naval (wie-gesagt) | CONFIRMED, Wortlaut | Aqara 98,9 %, Dreame 99,9 %, Narwal 99 % falsch. Nicht „zu 99 % Akara“ (95 %), und nicht „fast nie richtig“ für SwitchBot (56 % richtig) und Roborock (48 %). | `akara` |
| K15 | Kommentare lieben Open Source (publikum) | PLAUSIBLE | Richtung robust (im selben Video, 23 von 24 Kanälen, beide Modellfamilien); „die Top 5 sind alle Open Source“ hängt an den Schwellen und bei FHEM an einem Kanal. | nein |

## Warum diese ins Deck

Ausgewählt nach Abwechslung, nicht nach Stärke: Zeit (`werbung-wo`), Marken (`aqara-welle`),
Wörter (`akara`), Produkte (`ein-geraet`), Geld (`codes`). Die stärksten nicht genommenen:

- K03 link.amazon: schöner Zusammenhang (wie schnell sich ein Werkzeug herumspricht), aber
  nah an `codes` und ohne Rate-Moment; gut für den Kiosk.
- K02 Beschreibungen nachträglich geändert: robust, aber weniger Geld als Werkzeug; Kiosk.
- K08 Deal-Preise: hängt beim FP2 an einem Kanal (simon42); als Notiz oder Kiosk-Kachel.
- K11 Nuki Keypad: dasselbe Motiv wie `gleichzeitig` (alle in derselben Minute).
- K06 4.566-mal „in der Beschreibung“: gut, aber `einfach` erzählt schon „ein Satz, den alle
  sagen“.

## Nachtrag: zwei Ergänzungen nach der Prüfung (30.10.)

Nach den beiden Prüfungen kamen auf Wunsch zwei Dinge dazu. Sie stammen nicht aus der
Prüfrunde und sind deshalb hier einzeln belegt.

- **`links`, Links nach Art und die Rekord-Beschreibung.** Grundlage ist der Kandidat
  „56 Links pro Beschreibung bei Jan Pörtner“ aus `codes-und-links/` (nicht in der Prüfrunde).
  `scripts/sql/links.sql` zählt alle Links der aktuellen Beschreibung langer Videos neu:
  131.693 Links in 9.628 Beschreibungen, Median 12, genau wie in der Recherche. Der Rekord
  (elPoCEJrubI, 79 Links, 4.988 Zeichen) ist mit einer zweiten Zählung über die Beschreibung
  bestätigt: 79-mal „http“, davon 40 amzn.to und 39 jp-ho.me. Die Einteilung nach Art ist eine
  Handliste von Adressen (in der SQL-Datei); die großen Gruppen hängen an eindeutigen Adressen
  (amzn.to und amazon.*, instagram.com, facebook.com, patreon.com …). Grenzen: Links auf
  youtube.com-Kanalseiten zählen als Social Media, auch wenn es ein anderer Kanal ist; eigene
  Kurzlinks (jp-ho.me, zeug.cool, haus-auto.com außer /p/amz/ …) führen oft zu Shops, wohin genau,
  sehen wir nicht, deshalb zählen sie nicht zu „euch selbst“.
- **`codes`, die Ausnahmen.** Beim Nachlesen der zwölf Codes, deren Zahl nicht zum Prozentsatz
  passte, waren drei Messfehler der Regel „erster Prozentsatz in der Zeile“: „bis zu 30 % +
  zusätzliche 5 % mit dem Code ZEUG5“, eine Zeile mit zwei Codes (TFLOW18, TFLOW15) und „100 %
  lokal … 10 % Rabatt … alkly10“, aus dem die Regel „0 %“ las. `scripts/sql/codes.sql` nimmt jetzt
  den Prozentsatz, der dem Code am nächsten steht, wie Prüfung 1 bei ihrer eigenen Regel; eine
  Zahl, vor der weitere Ziffern stehen („100 %“), zählt nicht. Ergebnis: 59 von 68 statt 57 von
  69, also „sieben von acht“ statt „fünf von sechs“. Die neun Ausnahmen sind alle von Hand
  gelesen: SIMON42 und primedays2026_simon42 (die 42 aus dem Kanalnamen), SUZ2024, SUZ2025,
  SUZ2026 und SPIEL2025 (Jahreszahlen), SPIELDH2300 (Modellnummer des NAS DH2300), SMARTDOMEX2 und
  TRISSHM9 (Zahl ohne erkennbaren Bezug). Der Anteil von 5 und 10 % steigt dadurch von 52 auf
  53 %.
