# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/20_edits.py
# Description edits after publishing, measured only where we watched from the start:
# videos of the 39 published 2026-05-29 or later, at least 14 days before the snapshot, first
# description seen within 24 h of publishing and still seen 7+ days after publishing.
# For each video: edited at all? when was the first edit? what did the edits change
# (links added / removed / swapped, Amazon links, codes, chapters, text only)?
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
from _codes import codes_in
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
vids = con.execute("""
  with x as (select v.id, v.key, ch.title, v.short, v.published_at, min(d.first_seen_at) f, max(d.last_seen_at) l, count(*) n
             from v join ch on ch.key = v.key join video_descriptions d on d.video_id = v.id
             where v.published_at >= timestamp '2026-05-29' and v.published_at < (select ts from snap) - interval 14 day
             group by all)
  select id, key, title, short, published_at, n from x
  where f < published_at + interval 1 day and l >= published_at + interval 7 day""").fetchall()
info = {r[0]: r for r in vids}
vers = collections.defaultdict(list)
for vid, text, fs in con.execute("""select d.video_id, d.description, d.first_seen_at from video_descriptions d
                                    join v on v.id = d.video_id order by d.video_id, d.first_seen_at""").fetchall():
    if vid in info:
        vers[vid].append((fs, text))

URL = re.compile(r'https?://[^\s<>"\'\)\]]+', re.I)
AMZ = re.compile(r'(?i)https?://(?:www\.)?(?:amzn\.(?:to|eu)|amazon\.[a-z.]+|link\.amazon|amzlink\.to)/')
CHAP = re.compile(r'^\s*\(?\d{1,2}:\d{2}(?::\d{2})?\)?\s')
PLACEHOLDER = re.compile(r'(?i)\b(folgt|folgen|kommt (?:bald|noch|in kürze)|coming soon|in kürze)\b')

for short in (False, True):
    sel = [v for v in info.values() if v[3] == short]
    ed = [v for v in sel if len(vers[v[0]]) > 1]
    print(f"{'Shorts' if short else 'long'}: watched {len(sel)}, edited {len(ed)} ({len(ed)/len(sel):.1%}), "
          f"channels with an edit {len({v[1] for v in ed})} of {len({v[1] for v in sel})}")

long_ed = [v for v in info.values() if not v[3] and len(vers[v[0]]) > 1]
first_h = []
what = collections.Counter(); per_ch = collections.Counter(); per_ch_all = collections.Counter()
for v in info.values():
    if not v[3]:
        per_ch_all[v[2]] += 1
for v in long_ed:
    per_ch[v[2]] += 1
    vs = vers[v[0]]
    first_h.append((vs[1][0] - v[4]).total_seconds() / 3600)
    a, b = vs[0][1], vs[-1][1]          # first seen vs last seen version
    ua, ub = set(URL.findall(a)), set(URL.findall(b))
    la, lb = set(a.splitlines()), set(b.splitlines())
    added = [l for l in b.splitlines() if l not in la]; removed = [l for l in a.splitlines() if l not in lb]
    tags = set()
    if ub - ua: tags.add("link added")
    if ua - ub: tags.add("link removed")
    if (ub - ua) and (ua - ub): tags.add("link swapped (both)")
    if ub ^ ua: tags.add("any link change")
    if {u for u in ub - ua if AMZ.match(u)}: tags.add("Amazon link added")
    if {u for u in ua - ub if AMZ.match(u)}: tags.add("Amazon link removed")
    ca = {c.upper() for c, _ in codes_in(v[1], a)}; cb = {c.upper() for c, _ in codes_in(v[1], b)}
    if cb - ca: tags.add("code added")
    if ca - cb: tags.add("code removed")
    if any(CHAP.match(l) for l in added + removed): tags.add("chapters touched")
    if any(PLACEHOLDER.search(l) for l in removed) and (ub - ua): tags.add("placeholder replaced by link")
    if not (ub ^ ua) and not (ca ^ cb) and not any(CHAP.match(l) for l in added + removed): tags.add("text only")
    for t in tags:
        what[t] += 1
import statistics
print(f"\nlong edited videos: {len(long_ed)}; first edit seen after publishing: median {statistics.median(first_h):.1f} h, "
      f"within 1 h {sum(h < 1 for h in first_h)}, within 24 h {sum(h < 24 for h in first_h)}, after 7 d {sum(h >= 168 for h in first_h)}")
print("what changed between first and last version (a video can have several):")
for t, n in what.most_common():
    print(f"  {n:4d} {n/len(long_ed):6.1%}  {t}")
print("\nedited long videos per channel (edited / watched):")
for t, n in per_ch.most_common():
    print(f"  {t:28s} {n:3d} / {per_ch_all[t]:3d}")

# without the one channel whose edits are mostly filling in its own blog-post link
aa = "Alles Automatisch"
sel = [v for v in info.values() if not v[3] and v[2] != aa]
ed = [v for v in sel if len(vers[v[0]]) > 1]
print(f"\nlong, without {aa}: watched {len(sel)}, edited {len(ed)} ({len(ed)/len(sel):.1%})")
chs = collections.Counter(v[2] for v in sel); che = collections.Counter(v[2] for v in ed)
big = [t for t, n in chs.items() if n >= 9]
print(f"channels with 9+ watched long videos: {len(big)}; with at least one edit: {sum(che[t] > 0 for t in big)}; "
      f"median share edited: {statistics.median(che[t]/chs[t] for t in big):.1%}")
