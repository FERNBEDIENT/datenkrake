#!/usr/bin/env bash
# Upload the talk deck to VM 102 and swap it into /var/www/vortrag
# (served at https://vortrag.datenkrake.gastspiel.rath.li/viewer/ behind the dashboard SSO).
#
#   bash talk/vortrag-2026-11-14/deploy/deploy.sh
#
# Ships deck/ without the build notes and local start scripts. The previous version is kept
# as /var/www/vortrag.old until the next deploy. No nginx reload needed for content changes.
set -euo pipefail

HOST="${VORTRAG_HOST:-ubuntu@62.176.249.205}"
KEY="${VORTRAG_KEY:-$HOME/.ssh/id_colo_ed25519}"
DECK="$(cd "$(dirname "$0")/../deck" && pwd)"

echo "Deck: $DECK -> $HOST:/var/www/vortrag"
tar -C "$DECK" -cf - \
  --exclude='*.md' --exclude='serve.py' --exclude='start.cmd' --exclude='start.sh' \
  --exclude='.gitattributes' --exclude='__pycache__' . |
  ssh -i "$KEY" "$HOST" 'rm -rf /tmp/vortrag.new && mkdir -p /tmp/vortrag.new && tar -xf - -C /tmp/vortrag.new'

ssh -i "$KEY" "$HOST" 'set -e
  sudo chown -R root:root /tmp/vortrag.new
  sudo find /tmp/vortrag.new -type d -exec chmod 755 {} +
  sudo find /tmp/vortrag.new -type f -exec chmod 644 {} +
  sudo rm -rf /var/www/vortrag.old
  if [ -d /var/www/vortrag ]; then sudo mv /var/www/vortrag /var/www/vortrag.old; fi
  sudo mv /tmp/vortrag.new /var/www/vortrag
  echo "deployed: $(sudo find /var/www/vortrag -type f | wc -l) files"'
