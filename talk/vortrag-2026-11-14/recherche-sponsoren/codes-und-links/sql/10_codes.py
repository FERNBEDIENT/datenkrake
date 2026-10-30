# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/10_codes.py [--dump out.csv]
# Discount codes in the descriptions of the 39 kiosk channels (all description versions, so a
# code that was later removed still counts). Extraction rules in _codes.py.
#  - code  = distinct (channel, code); kind: own name / generated-looking / other
#  - offer = distinct (channel, code, first percentage on the same line); used for the % distribution
# Prints: counts, kind split, trailing number vs percentage, % distribution, top offers.
import sys, pathlib, re, collections, csv
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
from _codes import codes_in, kind, PCT
sys.stdout.reconfigure(encoding="utf-8")

con = connect()
rows = con.execute("""
  select v.key, ch.title, d.video_id, d.description, v.pub_local, v.short
  from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key""").fetchall()
n_videos = len({r[2] for r in rows})
pairs = {}   # (key, CODE) -> info
offers = {}  # (key, CODE, pct) -> info
for key, title, vid, text, pub, short in rows:
    for tok, ln in codes_in(key, text):
        p = pairs.setdefault((key, tok.upper()), {"title": title, "code": tok, "videos": set(), "line": ln, "first_pub": pub})
        p["videos"].add(vid)
        p["first_pub"] = min(p["first_pub"], pub)
        m = PCT.search(ln)
        pct = float(m.group(1).replace(",", ".")) if m else None
        o = offers.setdefault((key, tok.upper(), pct), {"title": title, "code": tok, "videos": set(), "line": ln})
        o["videos"].add(vid)
for (key, code), p in pairs.items():
    p["kind"] = kind(key, p["code"])
    m = re.search(r'(\d+)$', code)
    p["trail"] = int(m.group(1)) if m else None
    p["pcts"] = {pc for (k, c, pc) in offers if k == key and c == code and pc is not None}

print(f"videos of the 39 with any description version: {n_videos}")
allv = set().union(*[p['videos'] for p in pairs.values()])
print(f"distinct (channel, code): {len(pairs)}, channels: {len({k for k, _ in pairs})}, videos with a code: {len(allv)}")
print("kind split (codes):", dict(collections.Counter(p["kind"] for p in pairs.values())))
print("channels with at least one own-name code:", len({k for (k, _), p in pairs.items() if p["kind"] == "name"}))

name = [p for p in pairs.values() if p["kind"] == "name"]
nt = [p for p in name if p["trail"] is not None]
print(f"\nown-name codes: {len(name)}; ending in a number: {len(nt)} ({len(nt)/len(name):.1%}), "
      f"on {len({p['title'] for p in nt})} channels")
withpct = [p for p in nt if p["pcts"]]
match = [p for p in withpct if p["trail"] in p["pcts"]]
print(f"  with a % on a code line: {len(withpct)}; trailing number equals that %: {len(match)} "
      f"on {len({p['title'] for p in match})} channels")
print("  examples:", [p["code"] for p in match][:25])
print("  trailing number != %:", [(p["code"], sorted(p["pcts"])) for p in withpct if p not in match])
print("trailing numbers of own-name codes:", collections.Counter(p["trail"] for p in nt).most_common(10))

op = [(k, o) for k, o in offers.items() if k[2] is not None]
print(f"\noffers with a percentage: {len(op)} on {len({k[0] for k, _ in op})} channels")
dist = collections.Counter(k[2] for k, _ in op)
chs = collections.defaultdict(set); vids = collections.defaultdict(set)
for k, o in op:
    chs[k[2]].add(k[0]); vids[k[2]] |= o["videos"]
for x, n in dist.most_common(10):
    print(f"  {x:5.1f} %  offers {n:3d} ({n/len(op):5.1%})  channels {len(chs[x]):2d}  videos {len(vids[x]):4d}")
five_ten = dist[5.0] + dist[10.0]
print(f"5 or 10 %: {five_ten} of {len(op)} offers ({five_ten/len(op):.1%}); above 20 %: {sum(n for x, n in dist.items() if x > 20)}; "
      f"median {sorted(k[2] for k, _ in op)[len(op)//2]}")
print("highest percentages:")
for k, o in sorted(op, key=lambda kv: -kv[0][2])[:10]:
    print(f"  {k[2]:5.1f} % {o['title']:22s} {o['code']:18s} videos {len(o['videos']):3d} | {o['line'][:120]}")

print("\ngenerated-looking codes: length distribution; those with Amazon on the line")
rnd = [p for p in pairs.values() if p["kind"] == "random"]
print(collections.Counter(len(p["code"]) for p in rnd).most_common())
amz = [p for p in rnd if re.search(r'(?i)amazon|amzn', p["line"])]
print(f"generated-looking: {len(rnd)}, Amazon on the line: {len(amz)}, of those exactly 8 characters: {sum(len(p['code'])==8 for p in amz)}")

print("\ncodes per channel (all, own-name, generated-looking, other):")
per = collections.defaultdict(collections.Counter)
for (k, _), p in pairs.items():
    per[p["title"]][p["kind"]] += 1
for t, c in sorted(per.items(), key=lambda x: -sum(x[1].values()))[:12]:
    print(f"  {t:28s} {sum(c.values()):4d} name {c['name']:3d} generated {c['random']:3d} other {c['other']:3d}")
print("\nmost widely printed codes (videos):")
for (k, c), p in sorted(pairs.items(), key=lambda kv: -len(kv[1]["videos"]))[:8]:
    print(f"  {len(p['videos']):4d} {p['title']:22s} {p['code']:16s} | {p['line'][:110]}")

if "--dump" in sys.argv:
    out = sys.argv[sys.argv.index("--dump") + 1]
    with open(out, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["channel", "code", "kind", "trail", "pcts", "videos", "first_pub", "line"])
        for (k, c), p in sorted(pairs.items(), key=lambda kv: (kv[1]["title"], kv[0][1])):
            w.writerow([p["title"], p["code"], p["kind"], p["trail"], ";".join(map(str, sorted(p["pcts"]))),
                        len(p["videos"]), p["first_pub"], p["line"][:200]])
