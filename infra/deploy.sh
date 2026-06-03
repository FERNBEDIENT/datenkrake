#!/usr/bin/env bash
# Run on the server: ssh root@datenkrake.gastspiel.rath.li 'bash -s' < infra/deploy.sh
# (or scp the repo and run from /opt/datenkrake)
set -euo pipefail

APP_DIR=/opt/datenkrake
DOMAIN=datenkrake.gastspiel.rath.li

cd "$APP_DIR"

# Bring everything down cleanly first (idempotent on first run).
if [ -f infra/compose.prod.yml ]; then
  docker compose -f infra/compose.prod.yml --env-file .env pull 2>/dev/null || true
fi

# Build + migrate + up
docker compose -f infra/compose.prod.yml --env-file .env build
docker compose -f infra/compose.prod.yml --env-file .env up -d migrate
docker compose -f infra/compose.prod.yml --env-file .env up -d postgres redis api worker web oauth2-proxy

# Health probe
sleep 3
echo "--- api health ---"
curl -fsS http://127.0.0.1:3011/health || true
echo
echo "--- containers ---"
docker compose -f infra/compose.prod.yml ps
