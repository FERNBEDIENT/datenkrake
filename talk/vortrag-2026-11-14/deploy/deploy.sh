#!/usr/bin/env bash
# Upload the talk deck to VM 102 and swap it into /var/www/vortrag
# (served at https://vortrag.datenkrake.gastspiel.rath.li/viewer/ behind the dashboard SSO).
#
#   bash talk/vortrag-2026-11-14/deploy/deploy.sh
#
# Ships deck/ without the build notes and local start scripts. The previous version is kept
# as /var/www/vortrag.old until the next deploy. No nginx reload needed for content changes.
set -euo pipefail

HOST="${VORTRAG_HOST:-ubuntu@10.10.10.70}"
KEY="${VORTRAG_KEY:-$HOME/.ssh/id_colo_ed25519}"
DECK="$(cd "$(dirname "$0")/../deck" && pwd)"

# Note edits saved online (deploy/notes) must be in notizen.json first: a deployed file that
# changed those slides would hide them. VORTRAG_SKIP_NOTES_CHECK=1 deploys anyway.
if [ "${VORTRAG_SKIP_NOTES_CHECK:-0}" != "1" ]; then
  if ! node "$DECK/../scripts/pull_note_edits.mjs" --check; then
    echo "Abbruch: erst die Online-Notizen holen (scripts/pull_note_edits.mjs), oder VORTRAG_SKIP_NOTES_CHECK=1." >&2
    exit 1
  fi
fi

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
