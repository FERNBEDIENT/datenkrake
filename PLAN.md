# Smart Home Data Mining — Plan

Multi-channel YouTube tracker: views, subs, title/thumbnail variations, transcripts.
Node + TypeScript, Postgres (with TimescaleDB), deployed on an Ubuntu VPS.

---

## 1. Scope

For every tracked channel and every video on it, capture over time:

- **Channel stats** — subscriber count, total view count, video count.
- **Video stats** — views, likes, comment count.
- **Title variations** — every title the video has ever had (with timestamp of change).
- **A/B variant bundles** — every (title, thumbnail) bundle YouTube is currently serving for the video, not just the active one. YouTube tests up to 3 bundles simultaneously; titles and thumbnails are paired (title 1 ships with thumbnail 1, etc.). See §5b for discovery.
- **Thumbnail variations** — every distinct thumbnail (image hash + stored file), captured as part of the bundles above.
- **Description variations** — same idea, lighter weight.
- **Transcripts** — German+English preferred, full text + per-segment timing.
- **Phrase analysis** — port the existing Python reports (top n-grams, fillers, opener/closer, etc.).

Seed channels (14, configured via DB so more can be added later):

```
UCM1jNA8DM90LE4ywxBe8RmA   UC9GhECy9pXpEnzedm_w07wA
UCd-TcFifNC20TrnEiESNumw   UCe06G4hqXjUlYhB-rDmns4g
UCO7l1F-8kyiveCXyqlj96CA   UCoOZ8x60iJYz8aqpKZJ5Mkw
UCmFmdM1ZMo0xJW-A4vMrcfw   UCiU--5PKQOMdfMTG7dTKc7g
UCNvXHh8fiVdYo4NkbHph-9w   UCvgSyOl0NdnpBEYF7fX7Y_A
UC6tOdC66bmw1PTYZ9Mxup0g   UCkwdS6Kc2yibIyjM04A0bFQ
                            UC9rJWdu8-jyyxo73DPevpKg
                            UCYh0OOdITnYFgkO_vjuvupA
```

## 2. Stack

| Layer       | Choice                              | Why                                                            |
|-------------|-------------------------------------|----------------------------------------------------------------|
| Runtime     | Node 22 LTS + TypeScript            | One language for scraper, API, dashboard.                      |
| DB          | Postgres 16 + TimescaleDB           | Hypertables for the high-cardinality stat snapshots.           |
| Queue       | BullMQ (Redis 7)                    | Robust schedulers, retries, priorities for the tiered pollers. |
| HTTP        | Fastify                             | Fast, typed, plays well with OpenAPI.                          |
| ORM         | Drizzle                             | Lightweight, SQL-first, plays nicely with Timescale.           |
| YouTube     | `googleapis` (Data API v3) + yt-dlp | API for stats/metadata; yt-dlp as fallback + transcript helper.|
| Transcripts | `youtube-transcript-api` (Node port) or call Python via subprocess for v1 | Reuse known-good Python in worker for v1. |
| Images      | `sharp` + `blockhash-core`          | Thumbnail download, resize, perceptual hash for dedup.         |
| Storage     | Local FS (`/var/lib/ytdm/`) or S3-compatible (MinIO/R2) | Thumbnails are small but plentiful.            |
| Dashboard   | Next.js 15 (App Router) + Tailwind  | SSR for the public report pages.                               |
| Charts      | Recharts / uPlot                    | uPlot for the dense time-series, Recharts for everything else. |
| Auth        | Single-tenant: basic-auth in front of Next.js | Add real auth only if multi-user becomes a need.     |
| Deploy      | Docker Compose on Ubuntu 24.04 VPS  | One `docker-compose.yml` brings up db, redis, api, worker, web.|
| Reverse proxy | Caddy                             | Auto-TLS, simple config.                                       |
| CI          | GitHub Actions → `ssh + docker compose pull && up -d` | Cheap, transparent.                          |

## 3. Repo layout

```
/
├── apps/
│   ├── web/                  # Next.js dashboard
│   ├── api/                  # Fastify HTTP API (read endpoints)
│   └── worker/               # BullMQ workers (poller, transcriber, hasher)
├── packages/
│   ├── db/                   # Drizzle schema + migrations
│   ├── youtube/              # API client wrappers, quota tracking
│   ├── analysis/             # Port of analyze_phrases.py (n-grams, fillers...)
│   └── shared/               # types, env loader, logger
├── infra/
│   ├── docker-compose.yml
│   ├── Caddyfile
│   └── deploy.sh
├── legacy/                   # old Python prototype, kept for reference
├── .env.example
├── package.json              # pnpm workspaces
└── README.md
```

## 4. Data model (Postgres / TimescaleDB)

```sql
-- Channels we track
channels (
  id              text PRIMARY KEY,        -- "UCM1jNA8..."
  handle          text,                    -- "@flotomation"
  title           text,
  description     text,
  country         text,
  created_at      timestamptz,
  inserted_at     timestamptz DEFAULT now()
)

-- Videos belonging to a channel
videos (
  id              text PRIMARY KEY,        -- "MdU2VD4wrbo"
  channel_id      text REFERENCES channels(id),
  published_at    timestamptz,
  duration_s      int,
  is_short        boolean,
  first_seen_at   timestamptz DEFAULT now()
)

-- Time-series: views/likes/comments per video         [TimescaleDB hypertable]
video_stats (
  video_id        text REFERENCES videos(id),
  observed_at     timestamptz NOT NULL,
  views           bigint,
  likes           int,
  comments        int,
  PRIMARY KEY (video_id, observed_at)
)
SELECT create_hypertable('video_stats', 'observed_at');

-- Time-series: subs/views/video_count per channel      [TimescaleDB hypertable]
channel_stats (
  channel_id      text REFERENCES channels(id),
  observed_at     timestamptz NOT NULL,
  subscribers     bigint,
  total_views     bigint,
  video_count     int,
  PRIMARY KEY (channel_id, observed_at)
)
SELECT create_hypertable('channel_stats', 'observed_at');

-- Title history (one row per distinct title, sequential edits AND simultaneous A/B variants)
video_titles (
  id              bigserial PRIMARY KEY,
  video_id        text REFERENCES videos(id),
  title           text NOT NULL,
  is_canonical    boolean,        -- true if it's the title returned by /player (vs. a search-surface A/B variant)
  first_seen_at   timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL
)
CREATE UNIQUE INDEX ON video_titles (video_id, title);

-- A/B test bundles: which title + which thumbnail are served together.
-- One row per (video, title, thumb) tuple observed; counts how often we saw it.
video_variants (
  id              bigserial PRIMARY KEY,
  video_id        text REFERENCES videos(id),
  title_id        bigint REFERENCES video_titles(id),
  thumbnail_id    bigint REFERENCES thumbnails(id),
  custom_slot     int,            -- 1, 2, 3 from the hq720_custom_N path; null if default slot
  first_seen_at   timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL,
  observation_n   int NOT NULL DEFAULT 1
)
CREATE UNIQUE INDEX ON video_variants (video_id, title_id, thumbnail_id);

-- Description history (same pattern)
video_descriptions (
  id              bigserial PRIMARY KEY,
  video_id        text REFERENCES videos(id),
  description     text NOT NULL,
  first_seen_at   timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL
)

-- Thumbnail history. Dedup by perceptual hash.
thumbnails (
  id              bigserial PRIMARY KEY,
  video_id        text REFERENCES videos(id),
  phash           bytea NOT NULL,           -- blockhash, 64 bits
  width           int,
  height          int,
  storage_path    text NOT NULL,            -- "/thumbs/MdU2.../<phash>.jpg"
  first_seen_at   timestamptz NOT NULL,
  last_seen_at    timestamptz NOT NULL
)
CREATE UNIQUE INDEX ON thumbnails (video_id, phash);

-- Transcripts (one per video, latest wins for v1)
transcripts (
  video_id        text PRIMARY KEY REFERENCES videos(id),
  lang            text,
  is_generated    boolean,
  segments        jsonb NOT NULL,           -- [{start,duration,text}, ...]
  fetched_at      timestamptz DEFAULT now()
)

-- Cached per-video and per-channel analysis results (rebuild on demand)
analysis_video (
  video_id        text PRIMARY KEY REFERENCES videos(id),
  generated_at    timestamptz,
  data            jsonb       -- top n-grams, fillers, opener/closer, etc.
)
analysis_channel (
  channel_id      text PRIMARY KEY REFERENCES channels(id),
  generated_at    timestamptz,
  data            jsonb
)

-- API quota bookkeeping
api_calls (
  observed_at     timestamptz NOT NULL,
  endpoint        text NOT NULL,
  units           int NOT NULL
)
SELECT create_hypertable('api_calls', 'observed_at');
```

Useful continuous aggregates: hourly/daily rollups of `video_stats` so the dashboard never queries raw points across years.

## 5. Pollers (the 5-minute tiered scheduler)

YouTube Data API v3 costs **1 unit per `videos.list` call** (returns up to 50 ids per call). Default quota is 10 000 units/day → 500 000 video reads/day, which is ample. But we still tier by recency so quota goes to the videos that move.

Tiers (BullMQ repeatable jobs):

| Tier   | Condition                                          | Cadence       |
|--------|----------------------------------------------------|---------------|
| HOT    | published <72h ago, OR views growing >1k/h         | every 5 min   |
| WARM   | published <30d ago                                 | every 1 h     |
| COOL   | older, has any engagement in last 7d               | every 6 h     |
| COLD   | everything else                                    | daily         |
| CHANNEL| subscriber/total-view snapshot                     | every 15 min  |

Plus an hourly **discovery** job per channel: list new uploads (via `playlistItems` on the uploads playlist, then enrich via `videos.list`).

Title/description change detection and **active-thumbnail** change detection run *inline with every poll*. For the active thumbnail we don't download the JPEG every time: a HEAD request on `i.ytimg.com/vi/{id}/maxresdefault.jpg` returns an ETag (empirically a unix timestamp, e.g. `1779638425` → 2026-05-24 16:00) — if the ETag changed since last poll, *then* download, perceptual-hash, and dedup into `thumbnails`.

A nightly **back-pressure** job inspects `api_calls` and downgrades tiers if the daily quota is at risk.

## 5b. A/B variant bundle discovery

The cheap ETag check above only tracks the *currently active* thumbnail returned by `/player`. To capture the **paired (title, thumbnail) bundles** YouTube serves simultaneously (creators upload up to 3 per video), we use the InnerTube `/search` endpoint, which **deals out a random bundle per request** to anonymous clients. Empirical confirmation: 8 calls returned all 3 bundles for video `MdU2VD4wrbo` with no auth needed.

What we know:
- Bundles live in `videoRenderer.title` + `videoRenderer.thumbnail.thumbnails[].url` of the search response. Title N is paired with `hq720_custom_N.jpg`.
- The `hq720_custom_N.jpg` URLs require signed query params (`sqp`, `rs`). The signatures expire (time-bound tokens), so we must download the JPEG bytes immediately. The bytes themselves are stable.
- Anonymous InnerTube `/search` is the cheapest discovery surface. Anonymous `/browse` (channel videos tab) does **not** return the variants, anonymous `/player` returns only the canonical title + active thumbnail. So search is the right tool.

**Implementation** — a `variants` worker:

1. Plain `fetch()` to `https://www.youtube.com/youtubei/v1/search?prettyPrint=false` with a `WEB` client context and a query that reliably surfaces the video (channel name + title keywords — stored on the video row after first discovery).
2. Cadence: 10 calls per HOT video on each cycle (5 min), 5 calls daily for everything else. ~3 calls is enough for a 3-bundle test but extra calls catch the case where the variant set just rotated.
3. For each search response: regex out every `videoRenderer` matching the target video id, extract `(title, hq720_custom_N url)` pairs, insert/update `video_titles`, download new `hq720_custom_N` JPEGs immediately, phash, insert/update `thumbnails`, insert/update `video_variants` linking the two.
4. No login, no Playwright, no cookies — but rotate UA + small jitter sleeps to stay under aggressive rate-limit thresholds. If we ever get rate-limited, fall back to Playwright as Plan B.
5. If a video's search query starts missing the video (sometimes happens for less-discoverable videos), fall back to scraping the channel's `/videos` page rendered via Playwright — only as escalation.

This is dramatically simpler than the earlier Playwright-based plan because YouTube exposes the bundles to anonymous search clients on purpose (so search results can A/B test). Scope creep risk: keep it to *discovery*; A/B-winner inference is a v2 feature.

## 6. Transcripts & analysis

- A `transcriber` worker picks up new video IDs from a queue (`new_video` event published on first discovery).
- v1: shell out to a pinned Python venv that runs the existing `fetch_transcripts.py` logic, writes JSON to disk, then a Node post-step loads the JSON into `transcripts`. This reuses code that already handles browser cookies + translation fallback.
- v2: rewrite in TS once we hit a friction point.
- A separate `analyzer` worker runs the port of `analyze_phrases.py` whenever (a) a new transcript lands or (b) a manual rebuild is requested. Writes into `analysis_video` / `analysis_channel`.

## 7. API surface (Fastify, read-only)

```
GET  /channels                         # list with latest stats
GET  /channels/:id                     # detail + recent videos
GET  /channels/:id/stats?range=30d     # time series
GET  /videos/:id                       # detail (latest title, thumb, stats)
GET  /videos/:id/stats?range=7d        # time series
GET  /videos/:id/titles                # full title history
GET  /videos/:id/thumbnails            # full thumbnail history
GET  /videos/:id/transcript            # segments
GET  /videos/:id/analysis              # cached n-grams etc.
GET  /channels/:id/analysis            # channel-wide aggregate
POST /admin/channels                   # add a channel (basic-auth)
POST /admin/refresh/:videoId           # force a re-poll
```

## 8. Dashboard pages (Next.js)

- **`/`** — grid of tracked channels: subs, sub Δ 7d, top-performing video this week.
- **`/c/[handle]`** — channel page: sub/view sparklines, video table (sortable), title/thumbnail change log feed.
- **`/v/[videoId]`** — video page:
  - View/like/comment curves (uPlot, hot videos auto-refresh every minute).
  - Title timeline (each variation rendered with timestamp; highlight if a change correlated with a CTR-like view-rate jump).
  - Thumbnail strip (each variation as a card; click for full-size).
  - Transcript with the existing phrase highlighting.
- **`/diff`** — recent changes feed across all channels: "Channel X changed title on video Y 2h ago".

## 9. Deployment (Ubuntu VPS)

One `docker-compose.yml` on a 2-core / 4 GB box (Hetzner CX22 or similar, ~5 €/mo):

```
services:
  caddy:     # 80/443, reverse-proxies web + api, auto-TLS
  postgres:  # 16 + timescaledb extension
  redis:     # 7
  api:       # node, port 3001
  worker:    # node, no exposed port
  web:       # next.js, port 3000
```

Bring-up:

```bash
# on the VPS
git clone <repo> /opt/ytdm && cd /opt/ytdm
cp .env.example .env && $EDITOR .env   # YOUTUBE_API_KEY, DOMAIN, ADMIN_PASS
docker compose up -d
```

Updates: GitHub Actions builds images, pushes to GHCR, SSHes and runs `docker compose pull && docker compose up -d`. Postgres data lives in a named volume + nightly `pg_dump` to `/var/backups/`.

## 10. Migration of legacy work

- Existing transcripts under `legacy/reports/transcripts/`, `flotomation/`, `smartrev/`, `spielundzeug/` get a one-shot import script that walks the JSONs and inserts into `videos` + `transcripts`.
- The HTML reports are throwaway; the dashboard replaces them.
- Python `analyze_phrases.py` is the spec for the TS port in `packages/analysis`.

## 11. Milestones

1. **M1 — skeleton (1–2 days).** Monorepo, Docker Compose locally, Postgres + TimescaleDB up, Drizzle migrations applied, `.env.example`.
2. **M2 — ingestion (2–3 days).** Discovery + 4-tier pollers writing channels/videos/video_stats/channel_stats. Quota tracking. Seed the 14 channels.
3. **M3 — change detection (2 days).** Title/description history. Active-thumbnail change detection via ETag-on-`maxresdefault.jpg` HEAD probe. A/B bundle discovery via anonymous InnerTube `/search` polling (see §5b). Perceptual-hash dedup, image storage.
4. **M4 — dashboard MVP (2–3 days).** Next.js with channel index, channel page, video page (stats + title/thumb history). uPlot charts.
5. **M5 — transcripts + analysis (2–3 days).** Transcriber worker (Python subprocess), analyzer worker (TS port of analyze_phrases), per-video and per-channel analysis pages.
6. **M6 — deploy (1 day).** VPS provisioning, Caddy, basic-auth, backups, GitHub Actions deploy.
7. **M7 — polish.** Diff feed, alerts (Discord/email when a title or thumbnail changes on a HOT video), CSV export.

Total: ~2 weeks of focused work to M6.

## 12. Open questions

- **YouTube API key**: do you already have a project + key, and is quota at the default 10 000 units/day or has it been raised?
- **Authentication**: ok with basic-auth for v1, or do you want Google/GitHub login from day one?
- **Public or private**: should the dashboard be reachable from the open web (with auth) or only over Tailscale / WireGuard?
- **Domain**: which subdomain should Caddy serve? (e.g. `ytdm.yourdomain.tld`)
- **Alerts**: would Discord webhook on every title/thumbnail change be useful, or noisy?
