# Datenkrake

Die Datenkrake beobachtet 47 deutschsprachige YouTube-Kanäle zu Smart Home und
Technik und zeichnet auf, was YouTube über ihre Videos anzeigt: Aufrufe und Likes
im Zeitverlauf, alle Titel und Thumbnails (auch die aus A/B-Tests), Beschreibungen,
Transkripte, Kommentare, die Position von Werbeblöcken und die „Most replayed“-Kurve.
Darauf laufen Auswertungen, und es gibt ein Dashboard und einen Kiosk für den
Touchscreen.

Sie sammelt seit dem 25. Mai 2026, bisher 24.000 Videos und 7 Millionen Messwerte
zu Aufrufzahlen. Code, Daten und Auswertungen liegen alle hier.

<p>
  <img src="docs/screenshots/kiosk-channel.png" width="32%" alt="Kiosk: Kanalseite mit Profil und Abonnentenkurve" />
  <img src="docs/screenshots/kiosk-video.png" width="32%" alt="Kiosk: Videoseite mit A/B-Varianten und „Most replayed“-Kurve" />
  <img src="docs/screenshots/kiosk-quiz.png" width="32%" alt="Kiosk: das Spiel „Verbindungen“" />
</p>

Der Kiosk lief auf einer Convention auf einem Touch-Fernseher: eine Seite pro Kanal
und pro Video, Fun Facts aus den Daten und neun Spiele, die darauf aufbauen.

## Was aufgezeichnet wird

- **Aufrufe, Likes und Abonnenten im Zeitverlauf.** Neue Videos werden alle fünf
  Minuten abgefragt, ältere stündlich bis täglich.
- **Titel und Thumbnails.** Auf YouTube können Kanäle mehrere Varianten gleichzeitig
  testen, verschiedene Zuschauer sehen dann verschiedene Fassungen. Die Datenkrake
  fragt oft genug ab, um alle zu erwischen, und hält fest, wann welche aufgetaucht ist.
- **Inhalte.** Beschreibungen, Transkripte, Community-Beiträge, Musikangaben, das
  Storyboard und die „Most replayed“-Kurve.
- **Werbeblöcke.** Ihre Position im Video, aus SponsorBlock und aus dem Transkript.
- **Kommentare.** Bis zu 500 pro Video, jeweils mit einem Label, worum es darin geht.
  Ohne Namen: Der Datensatz enthält keine Autorennamen und Kanal-IDs, @Handles
  in Texten und Analysen sind maskiert.

![Dashboard: die neuesten Änderungen an Titeln und Thumbnails](docs/screenshots/changes.png)

Dazu kommen die Auswertungen: Sprachstatistiken pro Video und Kanal (Sprechtempo,
Wortschatz, Füllwörter), LLM-Zusammenfassungen mit Produkten und Marken,
Kommentarstatistiken sowie Graphen, die zeigen, welche Kanäle sich ihr Publikum
teilen und welche Wörter zusammen vorkommen.

![Wortkarte: Wörter aus Titeln, Transkripten und Kommentaren, verbunden, wenn sie zusammen vorkommen](docs/screenshots/keyword-map.png)

## Daten

Die Datenbank ist ohne Anmeldung lesbar:

- SQL: `postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake`
- HTTP: `https://open.datenkrake.gastspiel.rath.li/api/<tabelle>`
- Download: Ein Snapshot der offenen Tabellen als csv.gz hängt an den
  [Releases](https://github.com/fernbedient/datenkrake/releases)

[OPEN_DATA.md](OPEN_DATA.md) (englisch) beschreibt die Tabellen, die JSON-Spalten
und was man wissen muss, bevor man einer Zahl vertraut (zum Beispiel, dass YouTube
seit dem 24. August 2026 Aufrufe anders zählt).

Einen eigenen Snapshot einer Datenkrake-Datenbank, samt Kommentaren und
Thumbnail-Bildern, erstellt `scripts/export_dataset.sh`.
`scripts/load_snapshot_local.py` lädt einen Snapshot in eine lokale Datenbank.

## Was liegt wo

| Ordner | Inhalt |
|---|---|
| `apps/worker` | der Sammler: BullMQ-Jobs, die YouTube abfragen und die Auswertungen berechnen |
| `apps/api` | Fastify-API auf der Datenbank |
| `apps/web` | Next.js-Dashboard und der Kiosk (`/kiosk`) |
| `packages/db` | Drizzle-Schema und Migrationen |
| `packages/yt` | YouTube-Client (InnerTube, kein API-Schlüssel nötig) |
| `packages/analysis`, `packages/shared` | Textanalyse und gemeinsame Hilfsfunktionen |
| `kiosk-electron` | Vollbild-Hülle für den Kiosk-Fernseher, mit QR-Login und DMX-Licht |
| `infra` | Docker-Compose-Dateien, nginx-Konfigurationen, Grafana und Prometheus, der öffentliche Datenzugang |
| `analysis` | das Audit der gesamten Datenbank vom September 2026, der Fun-Facts-Lauf, Diagramme und die Wortkarte |
| `talk` | der Vortrag vom 14. November 2026: Folien, Notizen, Diagramm-Plugin für ONLYOFFICE |
| `legacy`, `scratch` | der erste Python-Prototyp und Experimente |

![Dashboard: die beobachteten Kanäle](docs/screenshots/dashboard.png)

## Lokal starten

Du brauchst Node 22, pnpm 9 und Docker.

```sh
pnpm install
cp .env.example .env
pnpm dev:db          # Postgres auf 5433, Redis auf 6380
pnpm db:migrate
pnpm dev:worker      # fängt an zu sammeln
pnpm dev:api         # http://localhost:3011
pnpm dev:web         # http://localhost:3010
```

Der Worker braucht keinen YouTube-API-Schlüssel. Wenn du mit unseren Daten statt mit
einer leeren Datenbank anfangen willst, lade einen Snapshot aus den Releases herunter
und spiele ihn ein:

```sh
python scripts/load_snapshot_local.py <Ordner mit den csv.gz-Dateien>
```

[DEPLOY.md](DEPLOY.md) (englisch) beschreibt die Produktivumgebung. Die Hostnamen,
Adressen und Logins darin und in `infra/` sind unsere, ersetze sie durch deine eigenen.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Der Datensatz und unsere eigenen
Texte, Abbildungen und Berichte stehen unter [CC BY 4.0](LICENSE-DATA.md). Titel,
Beschreibungen, Transkripte, Kommentare und Thumbnails bleiben Werke ihrer Urheber.
Was das für die Weiterverwendung heißt, steht in LICENSE-DATA.md.
