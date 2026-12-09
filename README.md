# Datenkrake

Datenkrake follows 47 German smart-home and tech YouTube channels and records what
YouTube shows about their videos: view and like counts over time, every title and
thumbnail (A/B tests included), descriptions, transcripts, comments, sponsor
positions and the "most replayed" curve. On top of that it runs analyses and serves
a dashboard and a touch-screen kiosk.

It has been collecting since 25 May 2026: 24,000 videos and 7 million view-count
observations so far. The code, the data and the analyses are all here.

<p>
  <img src="docs/screenshots/kiosk-channel.png" width="32%" alt="Kiosk: channel page with profile and subscriber curve" />
  <img src="docs/screenshots/kiosk-video.png" width="32%" alt="Kiosk: video page with A/B variants and the most replayed curve" />
  <img src="docs/screenshots/kiosk-quiz.png" width="32%" alt="Kiosk: the Verbindungen game" />
</p>

The kiosk ran on a touch TV at a convention: a page per channel and video, fun
facts from the data, and nine games built on it.

## What it records

- **Views, likes and subscribers over time.** New videos are polled every five
  minutes, older ones hourly to daily.
- **Titles and thumbnails.** YouTube lets creators test several at once and shows
  different viewers different versions. Datenkrake asks often enough to see them
  all and records when each one appeared.
- **Content.** Descriptions, transcripts, community posts, music credits, the
  storyboard and the "most replayed" curve.
- **Sponsor reads.** Their position in the video, from SponsorBlock and from the
  transcript.
- **Comments.** Up to 500 per video, with a label for what each one is about.

![Dashboard: the latest title and thumbnail changes](docs/screenshots/changes.png)

The analyses on top: language statistics per video and channel (speaking rate,
vocabulary, filler words), LLM summaries with products and brands, comment
statistics, and graphs of shared audiences and of words that appear together.

![Word map: words from titles, transcripts and comments, linked when they appear together](docs/screenshots/keyword-map.png)

## Data

The database is open to read, without sign-up:

- SQL: `postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake`
- HTTP: `https://open.datenkrake.gastspiel.rath.li/api/<table>`
- Download: a snapshot of every table as csv.gz is attached to the
  [releases](https://github.com/fernbedient/datenkrake/releases)

[OPEN_DATA.md](OPEN_DATA.md) describes the tables, the JSON columns and the things
to know before you trust a number (for example the change in how YouTube counts
views on 24 August 2026).

To make your own snapshot of a Datenkrake database, comments and thumbnail images
included, run `scripts/export_dataset.sh`. `scripts/load_snapshot_local.py` loads a
snapshot into a local database.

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
| `analysis` | the September 2026 audit of the whole database, the fun-facts run, plots and the word map |
| `talk` | the talk from 14 November 2026: deck, notes, chart plugin for ONLYOFFICE |
| `legacy`, `scratch` | the first Python prototype and experiments |

![Dashboard: the tracked channels](docs/screenshots/dashboard.png)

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

The worker needs no YouTube API key. To start from our data instead of an empty
database, download a snapshot from the releases and load it:

```sh
python scripts/load_snapshot_local.py <folder with the csv.gz files>
```

[DEPLOY.md](DEPLOY.md) describes the production setup; the host names, addresses
and logins in it and in `infra/` are ours, so replace them with your own.

## License

The code is under the [MIT license](LICENSE). The dataset and our own texts,
figures and reports are under [CC BY 4.0](LICENSE-DATA.md). Titles, descriptions,
transcripts, comments and thumbnails remain the work of their authors; see
LICENSE-DATA.md for what that means when you reuse them.
