#!/usr/bin/env bash
# Supervised local dev stack against PROD data:
#   SSH tunnel (prod Postgres :15432 / Redis :16379) -> API :3011 -> web :3010
#
# Run it ONCE in the background. It:
#   - fetches the prod DB password + OpenRouter key and wires the API to the tunnel
#   - clears a stale apps/web/.next so the kiosk CSS never 404s from cache corruption
#   - starts tunnel + API + web, then supervises them: if the tunnel drops, the API
#     loses its DB, or a process dies, it restarts just that piece (15s health loop)
#   - proxies /thumbs to prod (THUMBS_URL) so local images work
#
# Stop it by killing this process (Ctrl-C / stopping the background task) — it tears
# the whole stack down on exit.
set -uo pipefail
cd "$(dirname "$0")/.."

# Prod = colo VM 102. The stack there is root-owned, hence the sudo below.
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_colo_ed25519}"
HOST="${HOST:-ubuntu@62.176.249.205}"
# Postgres/Redis container addresses on the server's docker network. Looked up
# over SSH at every tunnel start unless pinned here — they change whenever the
# containers are recreated.
PG_IP="${PG_IP:-}"
REDIS_IP="${REDIS_IP:-}"
# Same as the prod image build (compose.prod.yml build arg).
export NEXT_PUBLIC_MAPS_ENABLED="${NEXT_PUBLIC_MAPS_ENABLED:-1}"
export THUMBS_URL="${THUMBS_URL:-https://kiosk.datenkrake.gastspiel.rath.li}"
export THUMB_DIR="$(pwd)/data/thumbs"
export API_PORT=3011

say(){ echo "[local-dev $(date '+%H:%M:%S')] $*"; }
# Kill whatever owns a local port (handles orphaned pnpm/tsx/next children on restart).
kill_port(){ powershell -NoProfile -Command "\$o=Get-NetTCPConnection -LocalPort $1 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1; if(\$o){ taskkill /PID \$o /T /F 2>&1 | Out-Null }" >/dev/null 2>&1; }
port_listening(){ [ "$(powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort $1 -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count" 2>/dev/null | tr -d '[:space:]')" != "0" ]; }
http(){ curl -s -o /dev/null -w '%{http_code}' --max-time 8 "$1" 2>/dev/null; }
remote(){ ssh -i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=10 "$HOST" "$@" 2>/dev/null; }
container_ip(){ remote "sudo docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $1"; }

mkdir -p "$THUMB_DIR"
PGPASS="$(remote 'sudo grep "^POSTGRES_PASSWORD=" /opt/datenkrake/.env | cut -d= -f2-')"
[ -n "$PGPASS" ] || { say "ERROR: could not fetch prod POSTGRES_PASSWORD over SSH; aborting"; exit 1; }
export DATABASE_URL="postgres://datenkrake:${PGPASS}@127.0.0.1:15432/datenkrake"
export REDIS_URL="redis://127.0.0.1:16379"
export OPENROUTER_API_KEY="$(grep "^OPENROUTER_API_KEY=" .env 2>/dev/null | cut -d= -f2-)"

TUNNEL=0; API=0; WEB=0

start_tunnel(){
  kill_port 15432; kill_port 16379
  local pg="${PG_IP:-$(container_ip datenkrake-postgres-1)}" redis="${REDIS_IP:-$(container_ip datenkrake-redis-1)}"
  # The supervise loop below retries, so a failed lookup just means "not yet".
  [ -n "$pg" ] && [ -n "$redis" ] || { say "could not look up the Postgres/Redis container addresses"; return; }
  ssh -i "$SSH_KEY" -N -o BatchMode=yes -o ServerAliveInterval=20 -o ServerAliveCountMax=3 -o ExitOnForwardFailure=yes \
    -L 127.0.0.1:15432:"$pg":5432 -L 127.0.0.1:16379:"$redis":6379 "$HOST" >/tmp/local-dev-tunnel.log 2>&1 &
  TUNNEL=$!; say "tunnel pid $TUNNEL"
}
start_api(){ kill_port 3011; pnpm --filter @datenkrake/api dev >/tmp/local-dev-api.log 2>&1 & API=$!; say "api pid $API"; }
start_web(){ kill_port 3010; rm -rf apps/web/.next 2>/dev/null; pnpm --filter @datenkrake/web dev >/tmp/local-dev-web.log 2>&1 & WEB=$!; say "web pid $WEB (.next cleared)"; }

cleanup(){ say "shutting down"; kill "$TUNNEL" "$API" "$WEB" 2>/dev/null; kill_port 3010; kill_port 3011; kill_port 15432; kill_port 16379; exit 0; }
trap cleanup INT TERM

say "bringing up local dev stack"
start_tunnel; sleep 4
start_api;    sleep 5
start_web
say "up: web http://localhost:3010/kiosk  api :3011 (first compile ~10-30s)"
say "from other devices (kiosk NUCs): http://<this machine's LAN address>:3010/kiosk"

apifail=0
while true; do
  sleep 15
  # Tunnel: restart if the ssh process exited or the forward isn't listening.
  if ! kill -0 "$TUNNEL" 2>/dev/null || ! port_listening 15432; then say "tunnel down -> restart"; start_tunnel; sleep 4; fi
  # API + DB chain: /channels (light query) must be 200. Two strikes to avoid transients.
  if [ "$(http http://127.0.0.1:3011/channels)" != "200" ]; then
    apifail=$((apifail + 1))
    if [ "$apifail" -ge 2 ]; then say "api unhealthy -> restart"; start_api; apifail=0; fi
  else
    apifail=0
  fi
  # Web: restart ONLY if the process died / port vacated — never on a slow compile
  # (restarting mid-compile is what corrupts .next and 404s the CSS).
  if ! kill -0 "$WEB" 2>/dev/null || ! port_listening 3010; then say "web down -> restart"; start_web; fi
done
