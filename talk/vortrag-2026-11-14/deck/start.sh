#!/bin/sh
# Starts the deck: a local web server on port 8714 and the browser. Ctrl+C stops it.
cd "$(dirname "$0")" || exit 1
PORT=8714
URL="http://127.0.0.1:$PORT/index.html"
PY=python3
command -v "$PY" >/dev/null 2>&1 || PY=python
( sleep 1
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
  elif command -v open >/dev/null 2>&1; then open "$URL"
  elif command -v cmd.exe >/dev/null 2>&1; then cmd.exe /c start "" "$URL"
  fi ) >/dev/null 2>&1 &
printf '%s\n' "Deck läuft auf $URL (Strg+C beendet)" "Tasten: Pfeile/Bild auf-ab weiter, b schwarz, f Vollbild, s Referentenansicht, p Personen"
exec "$PY" serve.py "$PORT"
