# Public data endpoint (open.datenkrake.gastspiel.rath.li)

Anyone can read the insensitive part of the database, without login:

- SQL: `postgresql://open:open@open.datenkrake.gastspiel.rath.li:5432/datenkrake` (TLS optional)
- HTTP: `https://open.datenkrake.gastspiel.rath.li/api/<view>` (PostgREST, JSON or CSV)
- Landing page with examples: `https://open.datenkrake.gastspiel.rath.li/` (site/index.html)

## What is public

Only the views in schema `open`, created by migration 0024. The role `open` has SELECT on
those views and nothing else. Left out: `comments`, the `commenters` network, the lists of
single comments and commenters inside the comment analyses, the LLM summaries per video
(`analysis_llm_video`, they quote comments; view dropped in migration 0028), the kiosk
players/scores and the dashboard settings. To publish another table, add a view in a new migration, `GRANT SELECT`
to `open`, then restart `postgrest` (it can't hear schema reloads on a standby).

A migration that changes the type of or drops a column used by an `open` view fails until it
drops and recreates that view.

## How it runs (VM 102)

The public endpoints never touch the main postgres. `infra/compose.open.yml` (project
`datenkrake-open`, on the main `datenkrake_default` network) runs:

- `replica`: hot standby of the main postgres via slot `open_replica`, `mem_limit` 1.5 GB,
  port 5432 published. `pg_hba.conf` here lets only `open` log in, so the superuser and
  `replicator` that are copied from the primary are rejected.
- `postgrest`: on `127.0.0.1:3014`, behind nginx (`infra/nginx-open.conf`, 10 req/s per IP).

Limits for `open` are role settings from the migration: 60 s statement timeout, 15 min idle
timeout, 40 connections, 1 GB temp files (superuser-only, can't be raised). A user can raise
`work_mem` or `statement_timeout` with SET; the container memory cap is the real backstop.

The main postgres keeps at most 2 GB of WAL for the slot (`max_slot_wal_keep_size`), so a dead
replica can't fill the disk. If the replica is down long enough to lose the slot, re-clone it:

```sh
cd /opt/datenkrake
docker compose -f infra/compose.open.yml --env-file .env down
docker volume rm datenkrake-open_pg
docker compose -f infra/compose.open.yml --env-file .env up -d
```

(If the slot was invalidated, drop and recreate it first:
`SELECT pg_drop_replication_slot('open_replica'); SELECT pg_create_physical_replication_slot('open_replica');`)

To take the endpoint offline: `docker compose -f infra/compose.open.yml --env-file .env down`,
then drop the slot on the main postgres so it stops holding WAL.

## Setup from scratch

```sh
# on the VM, from /opt/datenkrake, with infra/ copied over
sudo sh infra/open/setup-primary.sh          # replicator role, slot, pg_hba line, REPLICATION_PASSWORD in .env
sudo certbot certonly --nginx -d open.datenkrake.gastspiel.rath.li
sudo install -m 755 infra/open/certbot-deploy-hook.sh /etc/letsencrypt/renewal-hooks/deploy/datenkrake-open.sh
sudo env RENEWED_DOMAINS=open.datenkrake.gastspiel.rath.li \
  RENEWED_LINEAGE=/etc/letsencrypt/live/open.datenkrake.gastspiel.rath.li \
  sh /etc/letsencrypt/renewal-hooks/deploy/datenkrake-open.sh   # copies the cert to open-tls/ for uid 70
sudo install -D -m 644 infra/open/site/index.html /var/www/datenkrake-open/index.html
sudo install -m 644 infra/nginx-open.conf /etc/nginx/sites-available/open.datenkrake.gastspiel.rath.li
sudo ln -sf /etc/nginx/sites-available/open.datenkrake.gastspiel.rath.li /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo docker compose -f infra/compose.open.yml --env-file .env up -d
```

The replication password is in the vault as "Datenkrake – Postgres replication (replicator)".
