#!/usr/bin/env bash
# Build the monorepo image locally, ship it to the prod box (no server-side
# build — the box is RAM-starved), recreate the requested services, purge the
# kiosk edge cache, and prune the old image.
#
# Usage:
#   bash scripts/redeploy.sh            # recreate api + web + worker (full)
#   bash scripts/redeploy.sh web        # recreate only web (kiosk)
#   bash scripts/redeploy.sh api        # recreate only api
#   bash scripts/redeploy.sh api web    # recreate a custom set
#
# Env overrides: SSH_KEY, HOST, REMOTE, IMAGE
set -euo pipefail

SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_rath}"
HOST="${HOST:-root@195.90.220.171}"
REMOTE="${REMOTE:-/opt/datenkrake}"
IMAGE="${IMAGE:-datenkrake-app:local}"
COMPOSE="docker compose -f infra/compose.prod.yml --env-file .env"
SSH=(ssh -i "$SSH_KEY" -o BatchMode=yes -o ServerAliveInterval=30 "$HOST")

# Services to recreate (default: full stack minus one-shots).
SERVICES=("$@")
if [ ${#SERVICES[@]} -eq 0 ]; then SERVICES=(api web worker); fi

# Repo root (this script lives in scripts/).
cd "$(dirname "$0")/.."

echo "==> [1/5] building $IMAGE locally"
docker build -t "$IMAGE" -f Dockerfile .

echo "==> [2/5] shipping image to $HOST (save | gzip | ssh | load)"
docker save "$IMAGE" | gzip -1 | "${SSH[@]}" "gunzip | docker load"

echo "==> [3/5] recreating on server: ${SERVICES[*]}"
"${SSH[@]}" "cd $REMOTE && $COMPOSE up -d ${SERVICES[*]}"

echo "==> [4/5] health check + warm comment-stats (avoids cold-cache OOM on first kiosk hit)"
"${SSH[@]}" bash -s <<'REMOTE_EOF'
set -e
for i in $(seq 1 30); do
  c=$(curl -s -o /dev/null -w "%{http_code}" --max-time 8 http://127.0.0.1:3011/channels 2>/dev/null || true)
  [ "$c" = "200" ] && { echo "    api up after ${i} tries"; break; }
  sleep 2
done
# Best-effort warm of the heavy endpoint so the public kiosk doesn't recompute
# (and risk OOM) on the first real request. Failure here is non-fatal.
curl -s -o /dev/null -w "    comment-stats warm -> %{http_code} in %{time_total}s\n" --max-time 90 http://127.0.0.1:3011/comment-stats 2>/dev/null || echo "    comment-stats warm failed (non-fatal)"
echo -n "    web /kiosk -> "; curl -s -o /dev/null -w "%{http_code}\n" --max-time 40 http://127.0.0.1:3010/kiosk 2>/dev/null || echo "??"
REMOTE_EOF

echo "==> [5/5] purge kiosk cache + reload nginx + prune old image"
"${SSH[@]}" bash -s <<'REMOTE_EOF'
set -e
find /var/cache/nginx/kiosk -mindepth 1 -delete 2>/dev/null || true
nginx -t >/dev/null 2>&1 && systemctl reload nginx && echo "    nginx reloaded"
docker image prune -f | tail -1
REMOTE_EOF

echo "==> redeploy done"
