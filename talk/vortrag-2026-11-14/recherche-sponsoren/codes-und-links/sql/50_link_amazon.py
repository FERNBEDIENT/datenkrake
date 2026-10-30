# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/50_link_amazon.py
# The new Amazon short link "link.amazon/..." next to the old "amzn.to/...": when it first shows up
# in the descriptions of the 39 channels, how fast channels adopt it, and whether old
# descriptions were switched over (all description versions are checked).
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""
  select v.key, ch.title, v.id, v.pub_local, v.short, d.description, d.first_seen_at, d.last_seen_at
  from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key
  order by v.id, d.first_seen_at""").fetchall()
LA = re.compile(r'(?i)https?://link\.amazon/')
AT = re.compile(r'(?i)https?://amzn\.to/')
vids = {}
for key, title, vid, pub, short, text, fs, ls in rows:
    x = vids.setdefault(vid, {"key": key, "title": title, "pub": pub, "short": short, "la_any": False, "at_any": False,
                              "last": None, "last_seen": None, "versions": []})
    la, at = bool(LA.search(text)), bool(AT.search(text))
    x["versions"].append((fs, la, at))
    x["la_any"] |= la; x["at_any"] |= at
    if x["last_seen"] is None or ls > x["last_seen"]:
        x["last_seen"], x["last"] = ls, (la, at)

la_v = [x for x in vids.values() if x["la_any"]]
first = min(la_v, key=lambda x: x["pub"])
print(f"videos with link.amazon in any version: {len(la_v)} on {len({x['key'] for x in la_v})} of 39 channels")
print(f"earliest video with link.amazon: {first['title']} {first['pub']}")
print(f"link.amazon in videos published before {first['pub']:%Y-%m-%d}: "
      f"{sum(1 for x in la_v if x['pub'] < first['pub'])}")
old_rechecked = [x for x in vids.values() if x["pub"] < first["pub"] and x["last_seen"] >= first["pub"]]
print(f"older videos whose description we re-read after that date: {len(old_rechecked)}, "
      f"of them now with link.amazon: {sum(x['last'][0] for x in old_rechecked)}, "
      f"still with amzn.to: {sum(x['last'][1] for x in old_rechecked)}")

print("\nper month of publication (current description): videos, with amzn.to, with link.amazon, with either, link.amazon share of Amazon-short-link videos")
bym = collections.defaultdict(lambda: [0, 0, 0, 0])
for x in vids.values():
    if x["pub"].year == 2026:
        m = x["pub"].strftime("%Y-%m"); la, at = x["last"]
        b = bym[m]; b[0] += 1; b[1] += at; b[2] += la; b[3] += la or at
for m in sorted(bym):
    n, at, la, either = bym[m]
    print(f"  {m}: {n:4d} {at:4d} {la:4d} {either:4d}  {la/either if either else 0:6.1%}")

print("\nfirst link.amazon video per channel (publication date):")
fc = {}
for x in sorted(la_v, key=lambda x: x["pub"]):
    fc.setdefault(x["title"], x["pub"])
for t, p in fc.items():
    print(f"  {p:%Y-%m-%d}  {t}")
amz_channels_recent = {x["key"] for x in vids.values() if x["pub"] >= first["pub"] and (x["la_any"] or x["at_any"])}
print(f"channels with any Amazon short link (old or new) in a video published since then: {len(amz_channels_recent)}; "
      f"of them using link.amazon: {len({x['key'] for x in la_v} & amz_channels_recent)}")
sw = [x for x in vids.values() if len(x["versions"]) > 1 and not x["versions"][0][1] and x["versions"][-1][1]]
print(f"\nvideos where a later version gained link.amazon: {len(sw)}; of them the first version had amzn.to: "
      f"{sum(x['versions'][0][2] for x in sw)}")
