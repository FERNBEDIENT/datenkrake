# YouTube Mining: der Vortrag beim Gastspiel am 14.11.2026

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

## Auf dem Handy ansehen

Online unter `https://vortrag.datenkrake.gastspiel.rath.li/viewer/` (mit Dashboard-Login, siehe
`deploy/README.md`). Auf einem Handy oder Tablet schaltet das Deck selbst in die Handy-Ansicht:
hochkant oben die Folie, darunter Vor/Zurück, „Folie N von M“, Sprecher und Minuten, die
Notiz zum Aufklappen, die Folienliste und „Wer ist da?“. Quer füllt die Folie den Bildschirm,
der Knopf unten rechts öffnet dieselbe Leiste. Wischen nach links oder rechts blättert (auch
durch die Reveals), Tippen ins rechte Zwei-Drittel der Folie geht weiter, ins linke Drittel
zurück. `index.html?mobil` erzwingt die Handy-Ansicht, `index.html?stage` die Beamer-Ansicht.
Am Beamer und in der Referentenansicht ändert sich dadurch nichts.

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

Jede Zahl im Deck kommt aus `deck/data/deck-data.json`. Die Datei schreibt nur
`scripts/build_deck_data.py`, je Fakt aus einer SQL-Datei in `scripts/sql/`. Danach die Seite
neu laden; Diagramme rechnen im Browser, es muss nichts neu gebaut werden.

Der finale Snapshot am 12.11.2026, vom Repo-Wurzelverzeichnis aus. Vorher `VORTRAG_HOST`
(`benutzer@server`) und `VORTRAG_KEY` (Pfad zum SSH-Schlüssel) setzen:

```sh
# 1. Sichtbarkeit der Kiosk-Kanäle frisch aus Prod (SSH auf VM 102)
ssh -i "$VORTRAG_KEY" "$VORTRAG_HOST" "sudo docker exec datenkrake-postgres-1 psql -U datenkrake -d datenkrake -c \"copy (select k.channel_id, c.title, k.visible, now() as read_at from kiosk_channel_config k join channels c on c.id=k.channel_id order by c.title) to stdout with csv header\"" > talk/vortrag-2026-11-14/scripts/kiosk_channel_config.csv
# 2. Snapshot aus dem öffentlichen Replikat (Export, DuckDB, Hilfstabellen; 2 bis 3 Minuten)
.venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/snapshot.py data/csv-2026-11-12
# 3. die vier Kommentar-Aggregate aus Prod (nur lesend, nur Aggregate), je Datei:
mkdir -p data/csv-2026-11-12/prod
for q in besuch top_kommentar fernbedient_willkommen publikum_muster; do
  ssh -i "$VORTRAG_KEY" "$VORTRAG_HOST" "sudo docker exec -i -e PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=120s' datenkrake-postgres-1 psql -U datenkrake -d datenkrake -X -q --csv -v ON_ERROR_STOP=1" < talk/vortrag-2026-11-14/scripts/prod_sql/$q.sql > data/csv-2026-11-12/prod/$q.csv
done
# 4. deck-data.json neu schreiben und mit dem alten Stand vergleichen
cp talk/vortrag-2026-11-14/deck/data/deck-data.json /tmp/deck-data-vorher.json
.venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/build_deck_data.py data/csv-2026-11-12
.venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/diff_deck_data.py /tmp/deck-data-vorher.json talk/vortrag-2026-11-14/deck/data/deck-data.json > /tmp/deck-data-diff.txt
```

Der Vergleich listet je Fakt jede geänderte Zahl (alt → neu, relative Änderung); Zeilen werden
über ihren Schlüssel (Kanal, Jahr, Version …) zugeordnet, eine neue Sortierung ist also keine
Änderung. Mit `!!` markiert sind Werte, die eine Überschrift liest; oben steht die Liste der
betroffenen Folien. `--nur-ueberschriften` zeigt nur diese, `--schwelle 0.05` blendet kleinere
Zahlenänderungen unter 5 % aus. Zwei Läufe auf demselben Snapshot ergeben dieselbe Datei bis auf
`meta.generated_at`; jede andere Abweichung im Vergleich kommt also aus den Daten.

Schritt 3 ist beim Bau am 30.10. nicht gelaufen (in der Sitzung waren Lesezugriffe auf Prod
gesperrt). Bis die CSVs da sind, überspringen sich `besuch` und `top-kommentar`, `raum` zeigt
als dritte Karte den Abo-Anteil statt des Publikums, und `fernbedient` zeigt keine
Willkommens-Kommentare. Sobald `build_deck_data.py` die CSVs findet, erscheinen sie von selbst.

Die Live-Folien (`wie`, `champion`, `live-raum`) fragen die öffentliche API ab
(`https://open.datenkrake.gastspiel.rath.li/api/`), nur solange sie sichtbar sind. Ohne Netz
zeigen sie den letzten guten Wert oder den Snapshot-Wert mit „Stand: …“. Der Sammler schreibt
jede dritte Stunde (0, 3, 6 … 21 Uhr UTC, also 19–20 und 22–23 Uhr in Berlin im November)
nur halb so viele Werte; liegt der Vortrag dort, laufen die Zähler langsam.

## Checkliste 12.11. (finaler Snapshot) und 13.11. (Freeze)

1. Schritte 1 bis 4 oben laufen lassen, Vergleich lesen; jede mit `!!` markierte Änderung auf
   der Folie ansehen (`export_slides_pdf.mjs --png`) und in `AENDERUNGEN.md` für Jan nachtragen.
2. Falls die Prod-Aggregate jetzt da sind: die zwei Kommentar-Zitate auf `top-kommentar` und
   die Willkommens-Kommentare auf `fernbedient` von Hand lesen, bevor sie auf den Beamer gehen.
3. `elf-titel`: am 30.10. (17 Uhr) liefen beim Heizungsvideo wieder drei Titel. Die Folie zeigt
   dann von selbst „Test läuft noch“; ist der Test vorbei, steht dort „vom Publikum gewählt“.
4. Geld-Kapitel: `aqara-welle` (ist es noch dieselbe Welle?), die Ausnahmen auf `codes` und die
   größten Adressen unter „Sonstiges“ in `links` (`facts.links.hosts`) ansehen; neue Codes oder
   Adressen können eine Regel in `scripts/sql/codes.sql` oder `links.sql` brauchen.
5. `scripts/check_notes.mjs`, dann `build_notes.mjs` und `export_slides_pdf.mjs` für die PDFs;
   `scripts/outline_from_deck.mjs` gibt die Folienliste für `GLIEDERUNG.md` neu aus.
6. Live-Folien einmal mit Netz und einmal ohne ansehen (WLAN aus): `wie`, `champion`, `live-raum`.
7. Ab 13.11. ändert sich nur noch `anwesend.json` bzw. die Schalter auf Taste `p`.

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

Nach jedem neuen Snapshot (12.11.) und jeder Änderung an den Notizen
`node talk/vortrag-2026-11-14/scripts/check_notes.mjs` laufen lassen (braucht kein
Playwright): Es prüft, dass jeder Platzhalter für „alle da“, `anwesend.json` und „niemand da“
aufgelöst wird, listet Pfade nach Zeilennummer, vergleicht Sprecher, Typ und Minuten mit den
Folien und zählt die Wörter je Teil; mit `--words` auch je Folie.

## Notizen online bearbeiten

Online (`/viewer/`) hat die Notiz einen Stift: in der Referentenansicht oben rechts in der
Notiz, auf dem Handy „Notiz bearbeiten“ unter den Notizen. Bearbeitet wird der Text mit den
Platzhaltern (`{{…}}` stehen lassen), je Absatz ein Feld, bei „nur wenn … da“ dazu das
„Sonst“. Ein leerer Absatz wird gelöscht. „Speichern“ legt die Änderung auf VM 102 ab; die
anderen Fenster und Geräte zeigen sie nach spätestens 20 Sekunden. Hat in der Zwischenzeit
jemand anderes dieselbe Notiz gespeichert, fragt der Editor, welche Fassung gilt. In der
Zeile über der Notiz steht „online geändert …“, solange die Änderung nur online ist. Lokal
(`start.cmd`) gibt es keinen Stift.

Ins Repo holen, vor jedem Deploy und spätestens vor dem Vortrag (das Deck auf der Bühne läuft
lokal und kennt nur `notizen.json`):

```sh
node talk/vortrag-2026-11-14/scripts/pull_note_edits.mjs           # Online-Änderungen nach deck/data/notizen.json
node talk/vortrag-2026-11-14/scripts/check_notes.mjs
NODE_PATH="C:/Users/info/Downloads/jmap-webmail/node_modules" node talk/vortrag-2026-11-14/scripts/build_notes.mjs
```

`deploy.sh` bricht ab, solange online etwas steht, das noch nicht in `notizen.json` ist
(`pull_note_edits.mjs --check`). Hatte sich eine Folie auch im Repo geändert, gewinnt beim
Holen die Online-Fassung, und das Skript sagt, wo die alte Dateifassung gesichert liegt. Der
Dienst dahinter steht in `deploy/notes/` (Einrichtung: `bash deploy/notes/install.sh`), jede
Speicherung landet zusätzlich in `/var/lib/vortrag-notes/history.jsonl`.

## Für alle, die Folien bauen

`deck/CONTRACT.md` (Absprachen), `deck/ENGINE.md` (wie man eine Folie schreibt),
`deck/kit.html` (alle Bausteine), `design/HA_TOKENS.md` (woher der HA-Look kommt).
