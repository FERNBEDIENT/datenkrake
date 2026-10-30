@echo off
rem Starts the deck: a local web server on port 8714 and the browser.
rem Close this window to stop the server.
setlocal
cd /d "%~dp0"
set PORT=8714
where python >nul 2>nul && (set PY=python) || (set PY=py -3)
start "" "http://127.0.0.1:%PORT%/index.html"
echo Deck laeuft auf http://127.0.0.1:%PORT%/index.html  (Fenster schliessen beendet den Server)
echo Tasten: Pfeile/Bild auf-ab weiter, b schwarz, f Vollbild, s Referentenansicht, p Personen
%PY% serve.py %PORT%
