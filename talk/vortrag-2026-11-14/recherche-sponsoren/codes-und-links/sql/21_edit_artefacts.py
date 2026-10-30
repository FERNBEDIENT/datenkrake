# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/21_edit_artefacts.py
# Are some "edits" collector artefacts? For every pair of consecutive description versions of the
# 39 channels: differs only in whitespace? one a prefix of the other (truncation)? does the text
# flip back to an earlier version (A -> B -> A)?
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""select d.video_id, d.description, d.first_seen_at, v.short from video_descriptions d
  join v on v.id = d.video_id order by d.video_id, d.first_seen_at""").fetchall()
by = collections.defaultdict(list)
for vid, t, fs, sh in rows:
    by[vid].append(t)
c = collections.Counter()
for vid, ts in by.items():
    for a, b in zip(ts, ts[1:]):
        c["pairs"] += 1
        if re.sub(r'\s+', '', a) == re.sub(r'\s+', '', b): c["whitespace only"] += 1
        elif a.startswith(b) or b.startswith(a): c["one is a prefix of the other"] += 1
    if len(ts) >= 3 and any(ts[i] == ts[j] for i in range(len(ts)) for j in range(i + 2, len(ts))):
        c["videos flipping back to an earlier text"] += 1
print(dict(c))
