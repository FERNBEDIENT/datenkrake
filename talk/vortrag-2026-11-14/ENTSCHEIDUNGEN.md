# Entscheidungen

Was ohne Rückfrage entschieden wurde, eine Zeile je Entscheidung.

## Ablauf und Inhalt

- Rhythmus (Jan) kommt vor Thumbnails & Titel (Linus), damit die Kapitel wirklich abwechseln und das A/B-Kapitel direkt ins eigene Experiment mit vier getesteten Titeln führt.
- Kapitel neu nummeriert: 01 Videos & Shorts, 02 Sprache, 03 Kommentare, 04 Rhythmus, 05 Thumbnails & Titel.
- 49 Folien für 40 Minuten, Kapitelfolien mitgezählt, Reveals nicht.
- Folien, die Creator vergleichen (Tempo, Herzen, Titelwörter, erstes Video), werden bei Abwesenheit nicht übersprungen, sondern wählen Überschrift und Antwort aus den Anwesenden; nur Folien über genau einen Creator haben `requires` und fallen weg.
- FERNBEDIENT zählt nie zu „N von 39 Kanälen sind hier“; in den Personen-Einstellungen steht es als „Linus & Jan“.
- Die zwei „?“ aus anwesend.xlsx (Smartzeug, smart home & more) stehen als anwesend, aber „unsicher“ in anwesend.json.
- „Jan“ allein meint immer den Sprecher, der Creator heißt in Folien und Notizen immer „Jan Pörtner“.

## Daten

- Arbeits-Snapshot vom 30.10.2026, 03:09:50 UTC, aus dem öffentlichen Replikat; Kiosk-Sichtbarkeit am selben Tag aus Prod gelesen (39 sichtbar, dieselben 8 verborgen wie am 18.10.).
- Die Datenpipeline arbeitet nur auf dem offenen Snapshot. Was die privaten Kommentare braucht (Creator kommentieren bei Creatorn, meistgelikte Kommentare, Willkommens-Kommentare, Publikumsanteil im Raum), kommt als reine Aggregat-CSV dazu und ist bis dahin als „pending“ markiert.
- Publikumsanteil im Raum: gespeichert wird nur eine Tabelle „Kanal-Muster → Anzahl“ ohne IDs; der Browser summiert die Muster mit mindestens einem anwesenden Kanal.

## Technik

- Reines HTML, CSS und klassische Script-Tags ohne Build-Schritt, damit eine geänderte JSON-Datei nach dem Neuladen wirkt; gestartet über einen lokalen Python-Server (`start.cmd`, `start.sh`).
- Kanal-Schlüssel im Stil von Home-Assistant-Objekt-IDs (`spiel_und_zeug`, `jan_poertner`), festgelegt in `deck/CONTRACT.md`.
- Farbbedeutung auf jeder Folie gleich: Raumfarbe = HA-Primärblau, eine Akzentfarbe für den Rekord oder die Antwort, alles andere HA-Grau.
- Playwright läuft über `NODE_PATH` auf die node_modules eines anderen Checkouts (nur lesend), weil es in diesem Repo nicht installiert ist.
