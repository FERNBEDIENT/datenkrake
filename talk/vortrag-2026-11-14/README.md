# YouTube Mining – der Vortrag beim Gastspiel am 14.11.2026

Das Deck ist eine Webseite im Look von Home Assistant (dunkles Theme). Es läuft offline im
Browser, nur die Live-Folien fragen die offene API ab und fallen ohne Netz auf den Snapshot
zurück.

## Starten

Windows: `deck/start.cmd` doppelklicken. Linux/macOS: `sh deck/start.sh`. Beides startet
einen kleinen Server auf Port 8714 und öffnet `http://127.0.0.1:8714/index.html`. Das
Fenster mit dem Server offen lassen.

Auf der Bühne:

1. Deck-Fenster auf den Beamer ziehen, dort `f` für Vollbild.
2. `s` öffnet die Referentenansicht in einem zweiten Fenster für den Laptop: Notiz in großer
   Schrift, aktuelle und nächste Folie, Uhr gegen den Plan je Teil, Folienliste.
3. Weiterschalten geht in beiden Fenstern (Pfeile, Bild auf/ab, Leertaste, Presenter-Klicker).
   Die Uhr startet beim ersten Weiterschalten, `t` setzt sie zurück.
4. `b` oder `.` schaltet den Beamer schwarz und wieder an.

## Wer ist da? (Taste `p`)

`p` öffnet „Einstellungen → Personen“: alle 39 Kanäle mit einem Schalter. Ein Schalter
ändert sofort Hervorhebungen, Zählungen („15 von 39“), Notizen und überspringt Folien, die
nur von dieser Person handeln, in beiden Fenstern. Die Auswahl bleibt im Browser gespeichert
(auch nach Neuladen). „Auf Datei zurücksetzen“ holt die Vorgabe aus `deck/data/anwesend.json`
zurück. FERNBEDIENT sind wir und zählen nie mit. „Unterwegs?“ heißt angemeldet, aber
unsicher; zählt mit, solange der Schalter an ist.

Die Vorgabe dauerhaft ändern: in `deck/data/anwesend.json` bei dem Kanal `"present"` auf
`true` oder `false` setzen, Seite neu laden.

## Daten auffrischen

`scripts/build_deck_data.py` schreibt `deck/data/deck-data.json` aus einem Snapshot (Aufruf
steht im Kopf der Datei). Danach die Seite neu laden; Diagramme rechnen im Browser, es muss
nichts neu gebaut werden.

## Notizen und Backup-PDF

Playwright ist in diesem Repo nicht installiert; die Skripte nehmen es per `NODE_PATH` aus
einem anderen Checkout:

```sh
export NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules"
node talk/vortrag-2026-11-14/scripts/build_notes.mjs          # notizen-linus/-jan, skript-gesamt: .md und .pdf
node talk/vortrag-2026-11-14/scripts/export_slides_pdf.mjs    # folien-backup.pdf, jede Folie mit allen Reveals
node talk/vortrag-2026-11-14/scripts/export_slides_pdf.mjs --png <ordner>   # jede Folie und jeder Reveal-Schritt als PNG
```

Die Notiz-PDFs liegen neben den Markdown-Dateien in diesem Ordner. Die Notizen kommen aus
`deck/data/notizen.json`; Platzhalter wie `{{tempo.values.median|num}}` werden mit den
aktuellen Zahlen gefüllt, Absätze „[nur wenn … da]“ stehen gedruckt in beiden Varianten.
`folien-backup.pdf` nutzt die Anwesenheit aus `anwesend.json` und den Snapshot statt der
Live-Werte.

## Für alle, die Folien bauen

`deck/CONTRACT.md` (Absprachen), `deck/ENGINE.md` (wie man eine Folie schreibt),
`deck/kit.html` (alle Bausteine), `design/HA_TOKENS.md` (woher der HA-Look kommt).
