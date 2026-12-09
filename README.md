# Datenkrake

Datenkrake follows 47 German smart-home and tech YouTube channels and records what
YouTube shows about their videos: view and like counts over time, every title and
thumbnail (A/B tests included), descriptions, transcripts, comments, sponsor
positions and the "most replayed" curve. On top of that it runs analyses and serves
a dashboard and a touch-screen kiosk.

It has been collecting since 25 May 2026. The repo holds the collector, the
dashboard, the analyses and everything else that grew around the project: the
conference talk, video scripts, the brand styleguide and a few side tools.

## Data

The database is open to read, without sign-up:

- SQL: `postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake`
- HTTP: `https://open.datenkrake.gastspiel.rath.li/api/<table>`

[OPEN_DATA.md](OPEN_DATA.md) describes the tables, the JSON columns and the things
to know before you trust a number (for example the change in how YouTube counts
views on 24 August 2026).

For a full copy including the comments and the thumbnail images, run
`scripts/export_dataset.sh` against a Datenkrake database. It writes one
`<table>.csv.gz` per table, `thumbs.tar` and checksums.
`scripts/load_snapshot_local.py` loads such a snapshot into a local database.

## What is where

| Folder | Content |
|---|---|
| `apps/worker` | the collector: BullMQ jobs that poll YouTube and compute the analyses |
| `apps/api` | Fastify API on top of the database |
| `apps/web` | Next.js dashboard and the kiosk (`/kiosk`) |
| `packages/db` | Drizzle schema and migrations |
| `packages/yt` | YouTube client (InnerTube, no API key needed) |
| `packages/analysis`, `packages/shared` | text analysis and shared helpers |
| `kiosk-electron` | fullscreen shell for the kiosk TV, with QR login and DMX lights |
| `infra` | Docker Compose files, nginx configs, Grafana and Prometheus, the open data endpoint |
| `analysis` | the September 2026 audit of the whole database, plots and the word map |
| `talk` | the talk from 14 November 2026: deck, notes, chart plugin for ONLYOFFICE |
| `videos`, `*.md` in the root | video ideas and scripts |
| `styleguide`, `brand`, `comingsoon`, `stickers` | fernbedient brand material |
| `homeassistant/smarthome-networth` | Home Assistant integration that prices your devices |
| `prompter` | teleprompter for Windows, written in Go |
| `legacy`, `scratch` | the first Python prototype and experiments |

## Running it locally

You need Node 22, pnpm 9 and Docker.

```sh
pnpm install
cp .env.example .env
pnpm dev:db          # Postgres on 5433, Redis on 6380
pnpm db:migrate
pnpm dev:worker      # starts collecting
pnpm dev:api         # http://localhost:3011
pnpm dev:web         # http://localhost:3010
```

The worker needs no YouTube API key. [DEPLOY.md](DEPLOY.md) describes the production
setup; the host names, addresses and logins in it and in `infra/` are ours, so
replace them with your own.

## Not in the repo

Some files were removed before publishing because they are not ours to share: the
Gilroy font files (the styleguide falls back to Outfit), downloaded videos used for
experiments in `scratch/moviebarcode` (the scripts and the video ids in `meta/` are
there), and sticker designs based on other companies' logos.

## License

The code is under the [MIT license](LICENSE). The dataset and our own texts,
figures and reports are under [CC BY 4.0](LICENSE-DATA.md). Titles, descriptions,
transcripts, comments and thumbnails remain the work of their authors; see
LICENSE-DATA.md for what that means when you reuse them.
