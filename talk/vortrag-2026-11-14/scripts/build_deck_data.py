"""Build deck/data/deck-data.json from a snapshot.

    .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/scripts/build_deck_data.py data/csv-2026-10-30
    ... --only tempo,shorts --print      run some facts and print them, do not write the file

Every fact is one file sql/<fact-id>.sql (DuckDB SQL, several statements). The file says
what goes where with marker comments in front of a statement:

    -- method: one German sentence for the [Methode] line (header, required)
    -- @values            single row -> fact.values (columns n, window_from, window_to go to the fact itself)
    -- @values name       single row -> fact.values.name
    -- @object name       single row -> fact.name (an object of its own)
    -- @value             single scalar -> fact.value
    -- @rows              rows -> fact.rows (list of objects)
    -- @rows name         rows -> fact.name
    -- @series            rows -> fact.series
    -- @matrix name       rows -> fact.name as a list of lists (compact point clouds)
    -- @list name         first column -> fact.name as a flat list
A dotted name nests: "-- @rows simon42_video.titles" -> fact.simon42_video.titles.
Statements without a marker just run (temporary tables, helpers).

sql/_prelude.sql runs once before everything and defines the temporary tables every fact
uses: snap (the snapshot timestamp), ch (the 39 visible kiosk channels with their deck keys)
and v (the videos of those channels). sql/_channels.sql builds the per-channel block.

Some facts need aggregates from the private comments table. Their SQL for the production
database is in prod_sql/. If <snapshot>/prod/<name>.csv exists, it is loaded as the
temporary table prod_<name> and sql/<fact-id>.prod.sql adds its results to the fact; if a
file is missing, the fact gets "pending": "prod".

Determinism: two runs on the same snapshot give the same bytes apart from meta.generated_at.
DuckDB returns ties in any order, so every ORDER BY, first(… ORDER BY …) and row_number()
in sql/ ends in a unique key. The rules where a tie changes a value, not just an order:
equal streaks -> the more recent one; equal weekday counts -> the earlier weekday (Monday
first); equal colour counts -> alphabetical, and a channel counts as "red first" only when
red is strictly ahead (farbe.rows.top_tie); two equally high heatmap sections -> the earlier;
two words or phrases with the same count or length -> alphabetical; everything else -> the
channel key, then the video id. observed_at is unique per video and per channel (checked
on the 30.10. snapshot), so arg_max(x, observed_at) has no ties. Compare two outputs with
scripts/diff_deck_data.py.
"""
import argparse, csv, datetime as dt, decimal, json, math, pathlib, re, sys, time

import duckdb

HERE = pathlib.Path(__file__).resolve().parent
TALK = HERE.parent
SQL = HERE / "sql"
OUT = TALK / "deck" / "data" / "deck-data.json"
MONTHS = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
# prod CSVs and the facts that use them
PROD = {
    "besuch": ["besuch.csv"],
    "top-kommentar": ["top_kommentar.csv"],
    "fernbedient": ["fernbedient_willkommen.csv"],
    "raum": ["publikum_muster.csv"],
}
MARK = re.compile(r"^--\s*@(values|value|object|rows|series|matrix|list)\b\s*([\w.-]*)\s*$")


def snapshot_ts(snap):
    txt = (snap / "EXPORT.txt").read_text(encoding="utf-8")
    m = re.search(r"export started \(DB clock, UTC\): (\S+)", txt)
    if not m:
        sys.exit("EXPORT.txt has no export timestamp")
    return dt.datetime.fromisoformat(m.group(1)).astimezone(dt.timezone.utc)


def statements(text):
    """Split a SQL file into (marker, sql) pairs. A statement ends with ';' at the end of a
    line outside a string literal."""
    out, buf, mark, quote = [], [], None, False
    for line in text.splitlines():
        s = line.strip()
        if not buf and not quote:
            m = MARK.match(s)
            if m:
                mark = (m.group(1), m.group(2) or None)
                continue
            if s.startswith("--") or not s:
                continue
        buf.append(line)
        last = None
        i = 0
        while i < len(line):
            c = line[i]
            if quote:
                if c == "'":
                    quote = False
                last = c
            elif c == "'":
                quote, last = True, c
            elif line.startswith("--", i):
                break
            elif not c.isspace():
                last = c
            i += 1
        if not quote and last == ";":
            out.append((mark, "\n".join(buf)))
            buf, mark = [], None
    if "".join(buf).strip():
        out.append((mark, "\n".join(buf)))
    return out


def header(text, key):
    vals = [m.group(1).strip() for m in re.finditer(rf"^--\s*{key}:\s*(.+)$", text, re.M)]
    return " ".join(vals) if vals else None


def clean(x):
    if isinstance(x, decimal.Decimal):
        x = float(x)
    if isinstance(x, float):
        if math.isnan(x) or math.isinf(x):
            return None
        if x == int(x) and abs(x) < 2**53:
            return int(x)
        return round(x, 4)
    if isinstance(x, (dt.datetime,)):
        return x.isoformat(timespec="seconds")
    if isinstance(x, dt.date):
        return x.isoformat()
    if isinstance(x, (list, tuple)):
        return [clean(e) for e in x]
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    return x


def put(fact, name, value):
    """fact[name] = value; a dotted name nests ("simon42_video.titles")."""
    *parents, last = name.split(".")
    for p in parents:
        fact = fact.setdefault(p, {})
    if isinstance(value, dict) and isinstance(fact.get(last), dict):
        fact[last].update(value)
    else:
        fact[last] = value


def run_file(con, path, fact):
    text = path.read_text(encoding="utf-8")
    # {REPO} in a fact file = the repository root, for facts that read a file name (woerterkarte)
    for mark, sql in statements(text.replace("{REPO}", TALK.parents[1].as_posix())):
        cur = con.execute(sql)
        if mark is None:
            continue
        kind, name = mark
        cols = [d[0] for d in cur.description]
        rows = cur.fetchall()
        if kind == "values":
            if len(rows) != 1:
                raise ValueError(f"{path.name}: @values needs exactly one row, got {len(rows)}")
            d = {c: clean(v) for c, v in zip(cols, rows[0])}
            if name:
                fact.setdefault("values", {})[name] = d
            else:
                for k in ("n", "window_from", "window_to"):
                    if k in d:
                        fact[k] = d.pop(k)
                fact.setdefault("values", {}).update(d)
        elif kind == "value":
            fact["value"] = clean(rows[0][0])
        elif kind == "object":
            if len(rows) != 1:
                raise ValueError(f"{path.name}: @object needs exactly one row, got {len(rows)}")
            put(fact, name, {c: clean(v) for c, v in zip(cols, rows[0])})
        elif kind in ("rows", "series"):
            put(fact, name or kind, [{c: clean(v) for c, v in zip(cols, r)} for r in rows])
        elif kind == "matrix":
            put(fact, name, [clean(list(r)) for r in rows])
        elif kind == "list":
            put(fact, name, [clean(r[0]) for r in rows])
    # helper tables of a fact start with "_" and are dropped so the next fact starts clean
    for (t,) in con.execute("SELECT table_name FROM duckdb_tables() WHERE temporary AND starts_with(table_name, '_')").fetchall():
        con.execute(f'DROP TABLE "{t}"')
    for (t,) in con.execute("SELECT view_name FROM duckdb_views() WHERE temporary AND starts_with(view_name, '_')").fetchall():
        con.execute(f'DROP VIEW "{t}"')
    return text


def collector_intervals():
    """Poll intervals per tier in minutes, read from the collector's defaults in
    packages/shared/src/env.ts (e.g. HOT_INTERVAL_MS: () => int("HOT_INTERVAL_MS", 5 * 60 * 1000))."""
    env = pathlib.Path(__file__).resolve().parents[3] / "packages/shared/src/env.ts"
    out = {"source": "packages/shared/src/env.ts (Standardwerte des Sammlers)"}
    text = env.read_text(encoding="utf-8") if env.exists() else ""
    for tier in ("HOT", "WARM", "COOL", "COLD"):
        m = re.search(tier + r'_INTERVAL_MS",\s*([0-9*\s]+)\)', text)
        if m:
            ms = 1
            for f in m.group(1).split("*"):
                ms *= int(f.strip())
            out[tier.lower() + "_minutes"] = ms // 60000
    return out


# Milestones for the logbook on "warum", dated from the repository itself. The slide holds the
# texts; a key without a date (not in the repo yet, or after the snapshot) is left out.
#   legacy     first file time below a path of legacy/ (the Python experiment from before the repo).
#              Git keeps no file times, so they were read once from the original files on 30.10.2026
#              into legacy_dateizeiten.csv.
#   zip        first file time in a committed zip (the same experiment, Berlin time)
#   migration  drizzle's journal entry ("when" in ms) at HEAD
#   path       first commit that added the path
#   subject    first commit whose subject matches
#   author     first commit by that author
#   first      the first commit of the repo
REPO_MILESTONES = [
    ("python_jp", "legacy", "legacy/reports/transcripts"),
    ("phrases", "legacy", "legacy/reports/phrases_report.json"),
    ("find_funny", "legacy", "legacy/python/find_funny.py"),
    ("thumbs", "legacy", "legacy/reports/thumbnails"),
    ("python_floto", "zip", "legacy/archive/flotomation.zip"),
    ("python_smartrev", "legacy", "legacy/reports/smartrev"),
    ("python_suz", "zip", "legacy/archive/spielundzeug.zip"),
    ("db", "migration", "0000_milky_thunderbolt_ross"),
    ("analysis", "migration", "0001_ambiguous_nextwave"),
    ("comments", "migration", "0002_tranquil_major_mapleleaf"),
    ("comment_analysis", "migration", "0003_sad_wasp"),
    ("upload_time", "migration", "0004_salty_morg"),
    ("replies", "migration", "0005_dapper_lifeguard"),
    ("network", "migration", "0007_colossal_menace"),
    ("thumb_colors", "migration", "0008_green_dragon_lord"),
    ("repo", "first", None),
    ("avatars", "migration", "0011_normal_shinko_yamashiro"),
    ("llm_sponsor", "migration", "0012_yielding_nehzno"),
    ("quiz", "migration", "0013_tense_vindicator"),
    ("heatmap", "migration", "0014_noisy_chamber"),
    ("storyboard", "migration", "0015_foamy_vermin"),
    ("music", "migration", "0016_wealthy_sharon_ventura"),
    ("posts", "migration", "0017_goofy_polaris"),
    ("ads", "migration", "0018_broken_night_nurse"),
    ("games", "migration", "0019_clumsy_diamondback"),
    ("kiosk_app", "path", "kiosk-electron"),
    ("kiosk_app_104", "subject", r"^kiosk-electron 1\.0\.4"),
    ("grafana", "subject", r"^grafana: engagement-rate dashboard"),
    ("audit", "path", "analysis/audit-2026-09-12"),
    ("woerter", "path", "analysis/woerter-karte"),
    ("prometheus", "subject", r"Prometheus retention"),
    ("slides", "path", "talk/onlyoffice-chart-plugin"),
    ("jan", "author", "Jan Marienfeldt"),
    ("kiosk_pin", "subject", r"pin lock"),
    ("nako", "path", "kiosk_nako.md"),
    ("funfacts", "subject", r"random verified fun fact"),
    ("open_data", "migration", "0024_open_schema"),
    ("vortrag", "path", "talk/vortrag-2026-11-14"),
]


def repo_history(ts):
    """{"at": {key: UTC time}, "jan_commits": n} for REPO_MILESTONES, up to the snapshot time ts."""
    import io, subprocess, zipfile
    from zoneinfo import ZoneInfo
    repo = TALK.parents[1]
    until = ts.strftime("%Y-%m-%dT%H:%M:%SZ")

    def git(*args, binary=False):
        out = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, check=True).stdout
        return out if binary else out.decode("utf-8")

    def utc(d):
        return d.astimezone(dt.timezone.utc).replace(tzinfo=None)

    # oldest first: (author date, author, subject) of every commit up to the snapshot
    log = []
    for line in git("log", "--reverse", f"--until={until}", "--format=%aI%x09%an%x09%s").splitlines():
        when, author, subject = line.split("\t", 2)
        log.append((utc(dt.datetime.fromisoformat(when)), author, subject))
    journal = {e["tag"]: e["when"] for e in json.loads(git("show", "HEAD:packages/db/drizzle/meta/_journal.json"))["entries"]}
    berlin = ZoneInfo("Europe/Berlin")
    legacy = {r["path"]: r["first_file_time"] for r in csv.DictReader(open(HERE / "legacy_dateizeiten.csv", encoding="utf-8"))}

    at = {}
    for key, kind, arg in REPO_MILESTONES:
        when = None
        if kind == "legacy" and arg in legacy:
            when = utc(dt.datetime.fromisoformat(legacy[arg]))
        elif kind == "zip":
            zf = zipfile.ZipFile(io.BytesIO(git("show", f"HEAD:{arg}", binary=True)))
            when = utc(dt.datetime(*min(i.date_time for i in zf.infolist()), tzinfo=berlin))
        elif kind == "migration" and arg in journal:
            when = dt.datetime.fromtimestamp(journal[arg] / 1000, dt.timezone.utc).replace(tzinfo=None)
        elif kind == "path":
            first = git("log", "--reverse", "--diff-filter=A", f"--until={until}", "--format=%aI", "--", arg).split()
            when = utc(dt.datetime.fromisoformat(first[0])) if first else None
        elif kind == "subject":
            when = next((w for w, _, s in log if re.search(arg, s)), None)
        elif kind == "author":
            when = next((w for w, a, _ in log if a == arg), None)
        elif kind == "first":
            when = log[0][0] if log else None
        if when is not None and when <= ts.replace(tzinfo=None):
            at[key] = when.isoformat(timespec="seconds")
    return {"at": at, "jan_commits": sum(1 for _, a, _ in log if a == "Jan Marienfeldt")}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("snapshot", help="snapshot folder, e.g. data/csv-2026-10-30")
    ap.add_argument("--only", help="comma-separated fact ids")
    ap.add_argument("--print", action="store_true", help="print the facts instead of writing the file")
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--rows", type=int, default=60, help="rows per list with --print")
    ap.add_argument("--prod-dir", help="folder with the prod aggregate CSVs (default <snapshot>/prod)")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    t0 = time.time()
    snap = pathlib.Path(a.snapshot).resolve()
    ts = snapshot_ts(snap)
    con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
    con.execute("SET TimeZone='UTC'")
    con.execute("SET memory_limit='6GB'")
    prelude = (SQL / "_prelude.sql").read_text(encoding="utf-8")
    prelude = prelude.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace(
        "{KEYS_CSV}", (HERE / "channel_keys.csv").as_posix())
    for _, sql in statements(prelude):
        con.execute(sql)

    # the 39 keys must be exactly the visible channels of kiosk_channel_config
    keys = {r["channel_id"]: r for r in csv.DictReader(open(HERE / "channel_keys.csv", encoding="utf-8"))}
    visible = {r[0] for r in con.execute("SELECT channel_id FROM kiosk_channel_config WHERE visible").fetchall()}
    if visible != set(keys):
        sys.exit(f"channel_keys.csv and kiosk_channel_config differ: "
                 f"missing keys {sorted(visible - set(keys))}, not visible {sorted(set(keys) - visible)}")
    order = [r[0] for r in con.execute("SELECT key FROM ch ORDER BY idx").fetchall()]

    # prod aggregates, if present
    prod_dir = pathlib.Path(a.prod_dir) if a.prod_dir else snap / "prod"
    prod_loaded = set()
    if prod_dir.is_dir():
        for f in sorted(prod_dir.glob("*.csv")):
            con.execute(f"CREATE TEMP TABLE prod_{f.stem} AS SELECT * FROM read_csv('{f.as_posix()}', header=true, all_varchar=true)")
            prod_loaded.add(f.name)

    only = set(a.only.split(",")) if a.only else None
    data = {
        "meta": {
            "snapshot_utc": ts.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "snapshot_label": f"{ts.day}. {MONTHS[ts.month - 1]} {ts.year}",
            "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "channels_visible": len(order),
            "channel_order": order,
            "source": "open schema replica (snapshot " + snap.name + ")"
                      + (" + prod read-only comment aggregates (" + ", ".join(sorted(prod_loaded)) + ")" if prod_loaded else ""),
            "collector": collector_intervals(),
        },
        "channels": {},
        "facts": {},
    }

    # per-channel block
    if not only or "_channels" in only:
        fact = {}
        run_file(con, SQL / "_channels.sql", fact)
        title = {r["key"]: r["title"] for r in keys.values()}
        cid = {r["key"]: r["channel_id"] for r in keys.values()}
        for r in fact["rows"]:
            k = r.pop("key")
            data["channels"][k] = {"id": cid[k], "title": title[k], **r}

    timings = {}
    built = set()
    for path in sorted(SQL.glob("*.sql")):
        fid = path.stem
        if fid.startswith("_") or fid.endswith(".prod"):
            continue
        if only and fid not in only:
            continue
        t1 = time.time()
        fact = {}
        # shared helper tables, built once when a fact asks for them ("-- needs: words")
        for need in (header(path.read_text(encoding="utf-8"), "needs") or "").split():
            if need not in built:
                for _, sql in statements((SQL / f"_{need}.sql").read_text(encoding="utf-8")):
                    con.execute(sql)
                built.add(need)
        try:
            text = run_file(con, path, fact)
        except Exception as e:
            raise SystemExit(f"{path.name}: {e}")
        method = header(text, "method")
        if not method:
            raise SystemExit(f"{path.name}: no '-- method:' line")
        if "window_from" in fact or "window_to" in fact:
            fact["window"] = f"{fact.pop('window_from', '')} – {fact.pop('window_to', '')}"
        fact["sql"] = f"scripts/sql/{path.name}"
        fact["method"] = method
        need = PROD.get(fid, [])
        if need:
            fact["prod_sql"] = [f"scripts/prod_sql/{n.replace('.csv', '.sql')}" for n in need]
            missing = [n for n in need if n not in prod_loaded]
            prod_sql = SQL / f"{fid}.prod.sql"
            if missing:
                fact["pending"] = "prod"
                fact["pending_files"] = missing
            elif prod_sql.exists():
                run_file(con, prod_sql, fact)
                pm = header(prod_sql.read_text(encoding="utf-8"), "method")
                if pm:
                    fact["method"] = f"{method} {pm}"
        if fid == "warum":
            fact["repo"] = repo_history(ts)
            fact["method"] += (" Dazu die Meilensteine aus dem Repo: Datenbank-Migrationen (Drizzle-Journal),"
                               " erste Commits und die Dateizeiten des Python-Versuchs ab dem 8. Mai (legacy/).")
        data["facts"][fid] = fact
        timings[fid] = time.time() - t1

    if a.print:
        def show(o, ind=""):
            for k, val in o.items():
                if isinstance(val, list) and val and isinstance(val[0], (dict, list)):
                    print(f"{ind}{k}: [{len(val)}]")
                    for e in val[:a.rows]:
                        print(f"{ind}   {json.dumps(e, ensure_ascii=False)}")
                elif isinstance(val, dict) and k in ("values", "channels", "facts") or (isinstance(val, dict) and ind == "  "):
                    print(f"{ind}{k}:")
                    show(val, ind + "  ")
                else:
                    print(f"{ind}{k}: {json.dumps(val, ensure_ascii=False)}")
        show({"channels": data["channels"], "facts": data["facts"]} if only else data)
    else:
        out = pathlib.Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"wrote {out} ({out.stat().st_size / 1e3:.0f} kB), {len(data['facts'])} facts, "
              f"{sum('pending' in f for f in data['facts'].values())} pending prod")
    slow = sorted(timings.items(), key=lambda x: -x[1])[:5]
    print(f"total {time.time() - t0:.1f} s; slowest: " + ", ".join(f"{k} {v:.1f} s" for k, v in slow), file=sys.stderr)


if __name__ == "__main__":
    main()
