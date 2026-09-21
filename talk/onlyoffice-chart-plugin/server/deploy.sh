#!/usr/bin/env bash
# Deploy the ONLYOFFICE chart plugin, its chart library and its API to VM 100 (web.rath.li).
# Run from Git Bash (or any bash with ssh + tar) anywhere in the repo:
#
#   talk/onlyoffice-chart-plugin/server/deploy.sh plugin    plugin code + data/*.json; live after reloading the editor tab
#   talk/onlyoffice-chart-plugin/server/deploy.sh charts    build index + thumbnails, upload PNGs,
#                                                           verify every hash on the server
#   talk/onlyoffice-chart-plugin/server/deploy.sh server    nginx snippet, login page, oauth2-proxy, custom/archive folders
#   talk/onlyoffice-chart-plugin/server/deploy.sh snapshot  audit scripts + snapshot data for custom charts (~380 MB)
#   talk/onlyoffice-chart-plugin/server/deploy.sh api       build and (re)start datenkrake-charts-api
#
# First-time setup (authentik app, secrets, container mount) is described in README.md.
set -euo pipefail

HOST=${DEPLOY_HOST:-ubuntu@62.176.249.203}
HERE=$(cd "$(dirname "$0")/.." && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
AUDIT="$ROOT/analysis/audit-2026-09-12"
SIMPLE="$AUDIT/figures/simple"
PY="$ROOT/.venv-analysis/Scripts/python.exe"
[ -x "$PY" ] || PY=python3
API_UID=10001

case "${1:-}" in
  plugin)
    tar -C "$HERE/plugin" -cf - . | ssh "$HOST" \
      'sudo tar -x --no-same-owner -C /opt/datenkrake-charts/plugin && sudo chmod -R a+rX,go-w /opt/datenkrake-charts/plugin'
    # The editor caches everything under its /9.4.0-<hash>/ path in the browser (Firefox
    # never re-requests the plugin files), so new plugin code only arrives under a new path.
    # This rotates the hash without a restart; editors that are open keep working.
    ssh "$HOST" 'sudo docker exec onlyoffice-documentserver documentserver-flush-cache.sh >/dev/null'
    # The API loads model.js and search.js from the same folder at start.
    ssh "$HOST" 'if sudo docker ps --format "{{.Names}}" | grep -qx datenkrake-charts-api; then sudo docker restart datenkrake-charts-api >/dev/null && echo "api restarted"; fi'
    echo "plugin deployed; users get it after reloading the editor tab"
    ;;

  charts)
    PYTHONIOENCODING=utf-8 "$PY" "$HERE/build_index.py"
    # PNGs first, index last: a browser must never get an index that points at a file
    # version the server does not have yet.
    tar -C "$SIMPLE" -cf - mit-hinweisen ohne-hinweise | ssh "$HOST" \
      'sudo tar -x --no-same-owner -C /var/lib/datenkrake-charts/public/png'
    tar -C "$HERE/dist" -cf - thumbs SHA256SUMS | ssh "$HOST" \
      'sudo tar -x --no-same-owner -C /var/lib/datenkrake-charts/public'
    ssh "$HOST" 'sudo sh -c "cd /var/lib/datenkrake-charts/public && sha256sum --quiet -c SHA256SUMS"' \
      || { echo "server hash check FAILED, index not published" >&2; exit 1; }
    tar -C "$HERE/dist" -cf - index.json version.json | ssh "$HOST" \
      'sudo tar -x --no-same-owner -C /var/lib/datenkrake-charts/public && sudo chmod a+r /var/lib/datenkrake-charts/public/index.json /var/lib/datenkrake-charts/public/version.json /var/lib/datenkrake-charts/public/SHA256SUMS && sudo chmod -R a+rX,go-w /var/lib/datenkrake-charts/public/png /var/lib/datenkrake-charts/public/thumbs'
    echo "charts deployed, hashes verified on the server"
    ;;

  server)
    scp -q "$HERE/server/nginx-datenkrake-charts.conf" "$HERE/server/login.html" \
      "$HERE/server/docker-compose.yml" "$HOST:/tmp/"
    ssh "$HOST" "set -e
      sudo install -o root -g root -m 0644 /tmp/nginx-datenkrake-charts.conf /etc/nginx/snippets/datenkrake-charts.conf
      sudo install -o root -g www-data -m 0644 /tmp/login.html /var/lib/datenkrake-charts/login.html
      sudo install -o root -g root -m 0644 /tmp/docker-compose.yml /opt/datenkrake-charts/docker-compose.yml
      rm /tmp/nginx-datenkrake-charts.conf /tmp/login.html /tmp/docker-compose.yml
      sudo install -d -o $API_UID -g www-data -m 0755 /var/lib/datenkrake-charts/public/custom /var/lib/datenkrake-charts/public/archive
      sudo sh -c 'cd /opt/datenkrake-charts && docker compose up -d'
      sudo nginx -t && sudo systemctl reload nginx"
    echo "server config deployed"
    ;;

  snapshot)
    # Only what the render worker reads: the audit scripts, the census and group files, the
    # derived caches and the Parquet tables (the csv.gz snapshot itself stays on the PC).
    # Root-owned, group 10001 (the container user), not world-readable, not in a web root.
    LIST=$(mktemp)
    (cd "$ROOT" && {
      echo data/csv-2026-09-12/EXPORT_TS.txt
      ls data/parquet-2026-09-12/*.parquet
      ls analysis/audit-2026-09-12/scripts/*.py
      for f in metric_census.csv channel_features.csv channel_groups.csv video_selection.csv channel_gates.csv; do
        echo analysis/audit-2026-09-12/data-snapshot/$f
      done
      ls analysis/audit-2026-09-12/data-snapshot/cx-cache/*
      echo analysis/audit-2026-09-12/global/F1-text/cache/transcript_docs.parquet
    }) > "$LIST"
    (cd "$ROOT" && sha256sum $(cat "$LIST")) > "$LIST.sums"
    (cd "$ROOT" && tar -cf - -T "$LIST") | ssh "$HOST" "set -e
      sudo install -d -o root -g $API_UID -m 0750 /srv/datenkrake-charts-snapshot
      sudo tar -x --no-same-owner -C /srv/datenkrake-charts-snapshot
      sudo chown -R root:$API_UID /srv/datenkrake-charts-snapshot
      sudo find /srv/datenkrake-charts-snapshot -type d -exec chmod 0750 {} +
      sudo find /srv/datenkrake-charts-snapshot -type f -exec chmod 0640 {} +"
    scp -q "$LIST.sums" "$HOST:/tmp/dk-snapshot.sums"
    ssh "$HOST" 'sudo sh -c "cd /srv/datenkrake-charts-snapshot && sha256sum --quiet -c /tmp/dk-snapshot.sums" && rm /tmp/dk-snapshot.sums' \
      || { echo "snapshot hash check FAILED" >&2; exit 1; }
    echo "snapshot deployed: $(wc -l < "$LIST") files, hashes verified"
    rm -f "$LIST" "$LIST.sums"
    ;;

  api)
    tar -C "$HERE/server/api" -cf - Dockerfile docker-compose.yml server.mjs render_worker.py | ssh "$HOST" "set -e
      sudo install -d -o root -g root -m 0755 /opt/datenkrake-charts-api
      sudo tar -x --no-same-owner -C /opt/datenkrake-charts-api
      sudo install -d -o $API_UID -g $API_UID -m 0700 /opt/datenkrake-charts-api/data /opt/datenkrake-charts-api/state
      sudo install -d -o $API_UID -g www-data -m 0755 /var/lib/datenkrake-charts/public/custom /var/lib/datenkrake-charts/public/archive
      cd /opt/datenkrake-charts-api && sudo docker compose build -q && sudo docker compose up -d"
    echo "api deployed; health: ssh $HOST curl -s http://127.0.0.1:4183/api/v1/health"
    ;;

  *)
    sed -n '2,13p' "$0"
    exit 2
    ;;
esac
