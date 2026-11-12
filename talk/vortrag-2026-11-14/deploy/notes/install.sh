#!/usr/bin/env bash
# Installs (or updates) the note-edit service on VM 102 and the vhost that routes to it.
#
#   bash talk/vortrag-2026-11-14/deploy/notes/install.sh
#
# Copies notes_server.py to /opt/vortrag-notes, the unit to /etc/systemd/system, restarts the
# service, then installs ../nginx-vortrag.conf and reloads nginx after `nginx -t`. The edits in
# /var/lib/vortrag-notes stay untouched.
set -euo pipefail

HOST="${VORTRAG_HOST:-ubuntu@10.10.10.70}"
KEY="${VORTRAG_KEY:-$HOME/.ssh/id_colo_ed25519}"
HERE="$(cd "$(dirname "$0")" && pwd)"
VHOST=/etc/nginx/sites-available/vortrag.datenkrake.gastspiel.rath.li

scp -q -i "$KEY" "$HERE/notes_server.py" "$HERE/vortrag-notes.service" "$HERE/../nginx-vortrag.conf" "$HOST:/tmp/"
ssh -i "$KEY" "$HOST" "set -e
  sudo install -D -m 644 /tmp/notes_server.py /opt/vortrag-notes/notes_server.py
  sudo install -m 644 /tmp/vortrag-notes.service /etc/systemd/system/vortrag-notes.service
  sudo systemctl daemon-reload
  sudo systemctl enable --quiet vortrag-notes
  sudo systemctl restart vortrag-notes
  sleep 1
  curl -fsS http://127.0.0.1:3016/viewer/api/notes >/dev/null && echo 'service: ok'
  sudo cp $VHOST /tmp/vortrag-vhost.bak
  sudo cp /tmp/nginx-vortrag.conf $VHOST
  if sudo nginx -t 2>/tmp/nginx-t.log; then sudo systemctl reload nginx && echo 'nginx: reloaded'
  else cat /tmp/nginx-t.log; sudo cp /tmp/vortrag-vhost.bak $VHOST; echo 'nginx: test failed, old vhost restored'; exit 1; fi
  rm -f /tmp/notes_server.py /tmp/vortrag-notes.service /tmp/nginx-vortrag.conf"
