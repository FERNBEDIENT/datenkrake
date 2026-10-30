# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/12_code_wordplay.py
# Codes per channel and the codes that play with the channel name (Spiel und Zeug: ...UNDZEUG,
# SPIEL..., ...ZEUG). All description versions of the 39 channels; extraction in _codes.py.
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
from _codes import codes_in, kind
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""select v.key, ch.title, d.video_id, d.description, v.pub_local
  from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key""").fetchall()
codes = collections.defaultdict(dict)
for key, title, vid, text, pub in rows:
    for tok, ln in codes_in(key, text):
        c = codes[title].setdefault(tok.upper(), {"first": pub, "videos": set(), "line": ln})
        c["first"] = min(c["first"], pub); c["videos"].add(vid)
print("distinct codes per channel (top 8):")
for t, cs in sorted(codes.items(), key=lambda kv: -len(kv[1]))[:8]:
    print(f"  {t:24s} {len(cs)}")
suz = codes["Spiel und Zeug"]
play = {c: i for c, i in suz.items() if re.search(r'UNDZEUG|SPIEL[A-Z]{3,}|[A-Z]{3,}ZEUG', c)
        and c not in ("SPIELUNDZEUG",) and not re.fullmatch(r'(HELLO|HF|HELLOX)?SPIELUNDZEUG\w*|SPIELUNDZEUG\d+', c)}
print(f"\nSpiel und Zeug: {len(suz)} codes; word-play codes ({len(play)}):")
for c, i in sorted(play.items(), key=lambda kv: kv[1]["first"]):
    print(f"  {i['first']:%Y-%m-%d}  {c:18s} videos {len(i['videos']):2d} | {i['line'][:110]}")
yr = {c: i for c, i in suz.items() if re.fullmatch(r'SUZ20\d\d', c)}
print("\nSUZ + year codes:", sorted((c, f"{i['first']:%Y-%m-%d}", len(i['videos'])) for c, i in yr.items()))
