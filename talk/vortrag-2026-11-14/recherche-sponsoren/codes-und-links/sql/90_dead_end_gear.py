# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/90_dead_end_gear.py
# Dead end: which microphone / camera brands do the gear lists in the descriptions link?
# Current description per video; a line counts if it names a microphone or camera, holds a link
# and is shorter than 200 characters. Channels per brand.
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""select v.key, arg_max(d.description, d.last_seen_at) from video_descriptions d
  join v on v.id = d.video_id group by 1, d.video_id""").fetchall()
URL = re.compile(r'https?://\S+')
KIND = {"Mikrofon": re.compile(r'(?i)\b(mikro(fon|phon)?|mic|microphone|funkmikro|lavalier|ansteckmikro)'),
        "Kamera": re.compile(r'(?i)\b(kamera|camera|cam)\b')}
BRANDS = ['rode', 'røde', 'dji', 'sennheiser', 'shure', 'hollyland', 'saramonic', 'boya', 'elgato', 'yeti', 'samson',
          'audio-technica', 'deity', 'synco', 'comica', 'maono', 'fifine', 'sony', 'canon', 'fujifilm', 'fuji',
          'panasonic', 'lumix', 'gopro', 'insta360', 'iphone', 'osmo', 'nikon', 'obsbot']
for name, rx in KIND.items():
    ch = collections.defaultdict(set)
    for key, text in rows:
        for ln in text.splitlines():
            if rx.search(ln) and URL.search(ln) and len(ln) < 200:
                for b in BRANDS:
                    if re.search(r'(?<![a-z])' + re.escape(b) + r'(?![a-z])', ln.lower()):
                        ch[b].add(key)
    print(name, sorted(((len(s), b) for b, s in ch.items()), reverse=True)[:8])
