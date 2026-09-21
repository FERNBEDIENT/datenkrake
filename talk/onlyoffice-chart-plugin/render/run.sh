#!/bin/sh
# Nightly render of the Datenkrake app charts for the ONLYOFFICE chart plugin.
# Lives in /opt/datenkrake-charts-render on VM 102, started by datenkrake-charts-render.timer.
# Renders inside Docker on the compose network, then pushes to VM 100 through a restricted
# rsync account (chartsync, rrsync jail /var/lib/datenkrake-charts/public/app).
set -eu
cd /opt/datenkrake-charts-render

docker run --rm --network datenkrake_default --shm-size=1g --env-file .env \
  -v "$PWD/out:/out" \
  -v "$PWD/render_app.py:/app/render_app.py:ro" \
  -v "$PWD/targets.json:/app/targets.json:ro" \
  datenkrake-charts-render:1 python /app/render_app.py --out /out/app "$@"

SSH="ssh -i /opt/datenkrake-charts-render/push_key -o UserKnownHostsFile=/opt/datenkrake-charts-render/known_hosts -o StrictHostKeyChecking=yes -o BatchMode=yes"
TARGET=chartsync@62.176.249.203
# Images first, index last, so the plugin never sees an index pointing at a missing file.
rsync -a --delete -e "$SSH" out/app/png/ "$TARGET:png/"
rsync -a --delete -e "$SSH" out/app/thumbs/ "$TARGET:thumbs/"
rsync -a -e "$SSH" out/app/SHA256SUMS out/app/index.json "$TARGET:"
echo "published $(date -u +%FT%TZ)"
