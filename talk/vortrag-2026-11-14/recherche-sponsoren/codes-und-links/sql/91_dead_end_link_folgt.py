# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/91_dead_end_link_folgt.py
# Dead end: placeholders like "Link folgt", "Folgt in Kürze", "Coming soon" in today's descriptions.
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""select v.key, d.video_id, v.pub_local, arg_max(d.description, d.last_seen_at) from video_descriptions d
  join v on v.id = d.video_id group by all""").fetchall()
PH = re.compile(r"(?i)(link|links|video|url)s? (folgt|folgen|kommt|kommen) (noch|bald|in kürze|demnächst|später)|"
                r"(folgt|folgen) (in kürze|bald|demnächst|noch)|coming soon")
hits = [(k, vid, pub) for k, vid, pub, t in rows if PH.search(t)]
print(f"descriptions with a placeholder: {len(hits)} on {len({h[0] for h in hits})} channels; "
      f"oldest upload {min(h[2] for h in hits):%Y-%m-%d}")
