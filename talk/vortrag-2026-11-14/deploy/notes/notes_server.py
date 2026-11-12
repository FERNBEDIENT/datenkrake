"""Saves speaker-note edits from the talk deck (deck/js/noteedit.js).

Runs on VM 102 behind nginx, which checks the SSO login first and passes the user's email
in X-Auth-Email (see ../nginx-vortrag.conf). Only the Python standard library.

    GET  /viewer/api/notes        -> {"edits": {slide id: edit}}
    PUT  /viewer/api/notes/<id>   body {"regie": [...], "absaetze": [...], "base": "...", "rev": n}
                                  -> 200 {"edit": edit}, or 409 {"current": edit} when someone
                                     else saved since (rev does not match)

An edit is {"regie", "absaetze", "base", "rev", "at", "by"}; "base" is the fingerprint of the
notizen.json entry it started from (Notes.fingerprint in deck/js/notes.js). Edits live in
$STATE_DIRECTORY/edits.json (systemd StateDirectory, /var/lib/vortrag-notes); every save is
also appended to history.jsonl there. scripts/pull_note_edits.mjs copies them into the repo.

    NOTES_PORT (default 3016), NOTES_DIR (default $STATE_DIRECTORY or ./notes-data)
"""
import datetime
import http.server
import json
import os
import re
import threading

PORT = int(os.environ.get("NOTES_PORT", "3016"))
DIR = os.environ.get("NOTES_DIR") or os.environ.get("STATE_DIRECTORY") or os.path.join(os.getcwd(), "notes-data")
EDITS = os.path.join(DIR, "edits.json")
HISTORY = os.path.join(DIR, "history.jsonl")
PREFIX = "/viewer/api/notes"
ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
COND_KEY = re.compile(r"^[a-z0-9_]{1,64}$")
MAX_BODY = 200_000
MAX_TEXT = 4_000
LOCK = threading.Lock()


def load():
    try:
        with open(EDITS, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def store(edits, record):
    os.makedirs(DIR, exist_ok=True)
    tmp = EDITS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(edits, f, ensure_ascii=False, indent=1)
    os.replace(tmp, EDITS)
    with open(HISTORY, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


def text(v):
    if not isinstance(v, str) or len(v) > MAX_TEXT:
        raise ValueError("Text fehlt oder ist zu lang")
    return v


def clean(body):
    """Checks the shape of an edit; returns (regie, absaetze, base, rev) or raises ValueError."""
    if not isinstance(body, dict):
        raise ValueError("JSON-Objekt erwartet")
    regie = body.get("regie") or []
    absaetze = body.get("absaetze") or []
    if not isinstance(regie, list) or not isinstance(absaetze, list) or len(regie) > 40 or len(absaetze) > 60:
        raise ValueError("regie und absaetze müssen Listen sein")
    regie = [text(r) for r in regie]
    out = []
    for a in absaetze:
        if isinstance(a, str):
            out.append(text(a))
            continue
        if not isinstance(a, dict):
            raise ValueError("Absatz muss Text oder {nurWennDa, text, sonst} sein")
        keys = a.get("nurWennDa")
        keys_list = keys if isinstance(keys, list) else [keys]
        if not keys_list or not all(isinstance(k, str) and COND_KEY.match(k) for k in keys_list):
            raise ValueError("nurWennDa muss Kanal-Schlüssel enthalten")
        p = {"nurWennDa": keys, "text": text(a.get("text", ""))}
        if a.get("sonst"):
            p["sonst"] = text(a["sonst"])
        out.append(p)
    base = body.get("base")
    if not isinstance(base, str) or not re.match(r"^[0-9a-f]{8}$", base):
        raise ValueError("base fehlt")
    rev = body.get("rev", 0)
    if not isinstance(rev, int) or rev < 0:
        raise ValueError("rev fehlt")
    return regie, out, base, rev


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "vortrag-notes"

    def send_json(self, status, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.split("?")[0].rstrip("/") != PREFIX:
            return self.send_json(404, {"error": "unbekannt"})
        with LOCK:
            edits = load()
        self.send_json(200, {"edits": edits})

    def do_PUT(self):
        path = self.path.split("?")[0]
        if not path.startswith(PREFIX + "/"):
            return self.send_json(404, {"error": "unbekannt"})
        slide = path[len(PREFIX) + 1:]
        if not ID.match(slide):
            return self.send_json(400, {"error": "Folien-ID ungültig"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_BODY:
                raise ValueError("Inhalt fehlt oder ist zu groß")
            regie, absaetze, base, rev = clean(json.loads(self.rfile.read(n).decode("utf-8")))
        except (ValueError, json.JSONDecodeError) as e:
            return self.send_json(400, {"error": str(e)})
        user = self.headers.get("X-Auth-Email") or self.headers.get("X-Auth-User") or ""
        with LOCK:
            edits = load()
            current = edits.get(slide)
            if (current["rev"] if current else 0) != rev:
                return self.send_json(409, {"current": current})
            edit = {
                "regie": regie,
                "absaetze": absaetze,
                "base": base,
                "rev": rev + 1,
                "at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                "by": user,
            }
            edits[slide] = edit
            store(edits, {"id": slide, **edit})
        self.send_json(200, {"edit": edit})

    def log_message(self, fmt, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as srv:
        print(f"vortrag-notes on 127.0.0.1:{PORT}, data in {DIR}", flush=True)
        srv.serve_forever()
