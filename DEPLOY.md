# Deployment

How this project gets from your machine to production. Two independent surfaces:

1. **The app** (api + web + worker) — one Docker image, three containers.
2. **nginx** (host-level reverse proxy + kiosk edge cache) — config files on the server, not in the image.

Plus the **local dev stack** (run the app on your machine against prod data) and the **on-demand LLM backfill**.

The **public data endpoint** (open.datenkrake.gastspiel.rath.li: SQL on port 5432 and PostgREST, both on a read-only replica) is its own compose project; see `infra/open/README.md`.

---

## TL;DR

```bash
npm run redeploy      # build → ship → recreate api/web/worker on the server
npm run local-dev     # run the full local stack (tunnel → API → web), supervised
```

Both are wrappers around `scripts/redeploy.sh` and `scripts/local-dev.sh` and are allowlisted in `.claude/settings.json`.

---

## The server

| | |
|---|---|
| Host | `root@195.90.220.171` (SSH key `~/.ssh/id_rath`) |
| App dir | `/opt/datenkrake` (synced source + `.env` + `infra/`) |
| Compose | `infra/compose.prod.yml` (`--env-file .env`) |
| Image | `datenkrake-app:local` — one image, run as `api`, `web`, `worker` (each a different `command`) |
| nginx | host-level (systemd); kiosk vhost at `/etc/nginx/sites-available/kiosk.datenkrake.gastspiel.rath.li`; edge cache at `/var/cache/nginx/kiosk` |
| Postgres / Redis | containers on the `datenkrake` docker network (not published to the host) |

**It's a small, shared, RAM-starved box** (8 GB, also runs Keycloak + other tenants, often <1 GB free, no swap). Two consequences that shaped this whole setup:

- **We never build on the server.** Docker builds are memory-heavy; the box would OOM. We **build locally and ship the image**.
- **`/comment-stats` is gated off in prod** (`COMMENT_STATS_ENABLED=0` in the server `.env`) — it's the one aggregation heavy enough to OOM the api. The endpoint returns `503` instantly and the web renders without that panel. Re-enable only if the box gets more RAM.

---

## App deploy — `npm run redeploy`

`scripts/redeploy.sh [services...]` (default services: `api web worker`). Steps:

1. **Build** `datenkrake-app:local` locally (`docker build`). The web `next build` runs here, so a broken web/api compile fails the deploy *before* anything ships — prod stays untouched.
2. **Ship** with `docker save | gzip | ssh | docker load` — no server-side build. ~1.7 GB image, a few minutes over SSH.
3. **Recreate** the requested services: `docker compose ... up -d api web worker` on the new image.
4. **Health check + warm**: wait for the api, then hit `/comment-stats` once (pre-warms the cache so the first real kiosk request isn't slow / doesn't OOM — currently returns `503` because of the gate, which is fine), then check `/kiosk` → 200.
5. **Purge** the kiosk edge cache (`/var/cache/nginx/kiosk`) + `nginx -s reload`, and `docker image prune` the old image.

Variants:
- `npm run redeploy` → full (api + web + worker)
- `bash scripts/redeploy.sh web` → kiosk only
- `bash scripts/redeploy.sh api` → api only (leaves web/worker running)

> Recreating one service via `up -d <svc>` may also recreate its `depends_on` (e.g. `migrate`), and `up -d web` can pull in others — expect the listed "Recreated" lines.

### Prerequisites
- **Docker Desktop running** (Linux engine). It's flaky on this machine; the scripts assume it's up. If a deploy fails with `cannot connect to the docker API`, start Docker Desktop and retry.
- **SSH key** `~/.ssh/id_rath` authorized on the server.
- A clean local working tree builds what you have — **uncommitted changes ship too**.

---

## nginx deploy (manual — not in `redeploy.sh`)

nginx runs on the host, so config changes don't go through the app image. To deploy `infra/nginx-kiosk.conf`:

```bash
scp -i ~/.ssh/id_rath infra/nginx-kiosk.conf \
    root@195.90.220.171:/etc/nginx/sites-available/kiosk.datenkrake.gastspiel.rath.li
ssh -i ~/.ssh/id_rath root@195.90.220.171 'nginx -t && systemctl reload nginx'
```

Always `nginx -t` **before** reloading — a bad config that reloads takes the kiosk down. (The reload is gated on `nginx -t` succeeding.) Diff against the server copy first if unsure; the live file may carry server-only bits (SSL paths, oauth2 blocks).

**Kiosk caching model** (in that config): the kiosk is edge-cached for 10 min with `proxy_cache_use_stale` (serves a stale copy while the container restarts). Exceptions: `/_next/` (30 d), `/thumbs/` (30 d), and `location /kiosk/quiz` which is **`proxy_cache off`** — the games re-render fresh every load so each draw is genuinely random. After a deploy, the kiosk cache is purged automatically (`redeploy.sh` step 5).

**Hiding a channel from the kiosk** (dashboard → *Kiosk-Kanäle*, e.g. before a Gastspiel) writes to
`kiosk_channel_config` and needs no deploy. The games pick it up within 30 s (in-process cache,
dropped on save) and `/kiosk/quiz` isn't edge-cached, but the kiosk **pages** are — so a change shows
on the monitors within ~10 min, and the commenter map at `/kiosk/data/commenters` within 1 h. To
force it immediately:

```bash
ssh <server> 'find /var/cache/nginx/kiosk -mindepth 1 -delete && systemctl reload nginx'
```

Un-hiding a channel's own pages is instant either way: `/kiosk/c/<id>` returns 404 while hidden, and
nginx only caches `200`/`302`.

---

## Local dev stack — `npm run local-dev`

`scripts/local-dev.sh` runs the app **on your machine against prod data**, supervised. One persistent process that:

- Opens an SSH tunnel to the prod server (colo VM 102, `ubuntu@62.176.249.205`, key `~/.ssh/id_colo_ed25519`): prod Postgres → `localhost:15432`, prod Redis → `localhost:16379`. It looks up the two container addresses and fetches the prod DB password over SSH; nothing is written to disk.
- Starts the **API** (`tsx watch`, port 3011) wired to those tunnels, with `THUMBS_URL=https://kiosk.datenkrake.gastspiel.rath.li` so `/thumbs` proxy to prod images (the local `THUMB_DIR` is empty).
- Starts the **web** (`tsx`/`next dev`, port 3010), clearing a stale `apps/web/.next` first.
- **Supervises** all three on a 15 s loop: if the tunnel drops, the api loses its DB, or a process dies, it restarts just that piece. Web is only restarted on actual death (never mid-compile — that's what corrupts `.next` and 404s the CSS).

Open **http://localhost:3010/kiosk**. Heavy queries (`comment-stats`) run on your machine, not the prod box. **Ctrl-C** tears the whole stack down.

If it dies (laptop sleep, etc.), just re-run `npm run local-dev`.

### Testing on a kiosk NUC

The web dev server listens on all interfaces, so a NUC on the same network can load `http://<dev machine>:3010/kiosk`, hot reload included. The first render of a page takes a minute or two (compile + queries through the tunnel); after that it is fast.

On the NUC, over SSH as the kiosk user, stop the service and run the shell by hand against the dev server:

```bash
systemctl --user stop datenkrake-kiosk
KIOSK_URL=http://<dev machine>:3010/kiosk KIOSK_AUTH=0 KIOSK_ALLOW_ANY_HOST=1 \
  KIOSK_FORCE_WAYLAND=1 datenkrake-kiosk
# Ctrl-C when done, then back to prod:
systemctl --user start datenkrake-kiosk
```

- `KIOSK_AUTH=0`: the dev server has no login. With auth on, the shell would also send the Keycloak token to the dev host over plain HTTP.
- `KIOSK_ALLOW_ANY_HOST=1`: the shell otherwise blocks navigation to hosts outside `allowedHosts`.
- Nothing is persisted: a reboot or a service start is back on the real URL.

NUC not on the same network? Put the dev server behind ngrok and use that URL as `KIOSK_URL`:

```bash
ngrok http 3010 --traffic-policy-file infra/ngrok-kiosk-dev.yml
```

The policy lets only `/kiosk`, `/_next/` and `/thumbs/` through (the admin pages and the `/api` proxy answer 404). There is no login in front of it: anyone with the link sees the kiosk. The free URL changes on every start.

> Local data source is **prod** (via tunnel). The alternative — a local Postgres/Redis (`npm run dev:db`, `infra/compose.dev.yml` on ports 5433/6380, env defaults in `packages/shared/src/env.ts`) — starts empty; only useful if you seed it.

---

## LLM analysis backfill (on-demand, paid)

`apps/worker/src/backfill-llm.ts` analyses videos via DeepSeek (OpenRouter) and writes `analysis_llm_video`. Skip-existing by default (resumable). Run on the server so it writes the prod DB:

```bash
ssh -i ~/.ssh/id_rath root@195.90.220.171 'cd /opt/datenkrake && \
  docker compose -f infra/compose.prod.yml --env-file .env run --rm --no-deps \
  -e LLM_MODEL=deepseek/deepseek-chat-v3.1 -e LLM_CONCURRENCY=12 \
  worker pnpm --filter @datenkrake/worker exec tsx src/backfill-llm.ts all 100'
```

Args: `<channelId|all> <count-per-channel>`. Env: `LLM_MODEL`, `LLM_CONCURRENCY`, `LLM_MAX_CHANNELS` (top-N biggest channels when `all`), `LLM_MAX_AGE_YEARS` (only videos newer than N years), `LLM_FORCE=1` (re-analyse existing). `all` orders channels biggest-first. Detach long runs with `nohup ... &` and a log file. Needs `OPENROUTER_API_KEY` in the server `.env`.

---

## Gotchas (all hit at least once)

- **Local disk full** → builds fail with `input/output error` writing buildkit/`containerdmeta.db`. Docker's data VHDX bloats from repeated builds (`%LOCALAPPDATA%\Docker\wsl\disk\docker_data.vhdx`). Reset: quit Docker → `wsl --shutdown` → delete that VHDX (or `wsl --unregister docker-desktop*`) → restart Docker (recreates it). Local images/cache are rebuilt, so nothing's lost.
- **Server disk full** (`docker load` → `input/output error` / `unrecognized image format`) → `ssh ... 'docker builder prune -af && docker image prune -f'` (old server-side build cache is pure waste now that we build locally).
- **Cold-build `apt-get` hang** after a fresh Docker reset = Docker VM DNS stall → `wsl --shutdown` and restart Docker.
- **Docker Desktop won't start / `wsl-keepalive failed`** → usually a stale/missing docker WSL distro. `wsl --update`, `wsl --shutdown`, unregister `docker-desktop` + `docker-desktop-data`, restart Docker (recreates them).
- **Don't run an auto-reconnect tunnel loop during a redeploy** — the build's fork-heavy pipeline + a tight retry loop exhausted git-bash's fork table and killed the deploy. The supervisor's 15 s loop is gentle enough; a 3 s loop is not.
