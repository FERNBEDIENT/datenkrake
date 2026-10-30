# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/01_brand_reach.py data/csv-2026-10-30b
#
# Which brands sponsor how many of the 39 channels.
# Unit: a video counts for a brand if a line of any stored description version names the brand
# and carries a disclosure word or a creator code (definition in _brands.py, "Werbezeile").
# The LLM is used only to pick the brand list (brands it names as sponsor) and to report
# how many of the deterministic hits it also flagged.
# Writes werbezeilen.csv (one row per video and brand) next to this file for the other scripts.
import collections, csv, json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402
import _brands as B  # noqa: E402

con = connect()
OUT = pathlib.Path(__file__).resolve().parent / "werbezeilen.csv"

# --- LLM candidates, normalised ---------------------------------------------------------
llm = con.execute("""
SELECT a.video_id, a.model, 'desc' src, trim(x.value::VARCHAR, '"') raw
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, json_each(a.data->'$.description.sponsors') x
UNION ALL
SELECT a.video_id, a.model, 'ad', x.value->>'sponsor'
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, json_each(a.data->'$.adSegments') x
WHERE coalesce(x.value->>'isOwnProduct', 'false') <> 'true'
UNION ALL
SELECT a.video_id, a.model, 'code', x.value->>'brand'
FROM analysis_llm_video a JOIN v ON v.id = a.video_id, json_each(a.data->'$.discounts') x
WHERE coalesce(x.value->>'code', '') <> ''
""").fetchall()
llm_pairs = collections.defaultdict(set)  # brand -> videos
for vid, model, src, raw in llm:
    b = B.norm(raw)
    if b in B.EXCLUDE:
        continue
    llm_pairs[b].add(vid)
vkey = dict(con.execute("SELECT id, key FROM v").fetchall())
llm_ch = {b: len({vkey[x] for x in vs}) for b, vs in llm_pairs.items()}
print("LLM sponsor brands (normalised) on >= 3 channels that have no regex yet:")
for b, n in sorted(llm_ch.items(), key=lambda x: -x[1]):
    if n >= 3 and b not in B.BRAND_RX:
        print("  ", b, n, len(llm_pairs[b]))
print()

# --- deterministic Werbezeilen ------------------------------------------------------------
brands = [b for b in B.BRAND_RX if b not in B.EXCLUDE]
rows = con.execute("""
SELECT v.id, v.key, v.pub_local, v.short, d.description
FROM v JOIN video_descriptions d ON d.video_id = v.id
WHERE d.description IS NOT NULL""").fetchall()
hits = {}  # (vid, brand) -> kind
lines = {}  # (vid, brand) -> the matching line
meta = {}
for vid, key, pub, short, text in rows:
    meta[vid] = (key, pub, short)
    for b, (kind, line) in B.line_hits(text, brands, with_line=True).items():
        if B.RANK[kind] > B.RANK.get(hits.get((vid, b)), 0):
            hits[(vid, b)] = kind
            lines[(vid, b)] = line
with open(OUT, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["video_id", "key", "pub_local", "short", "brand", "kind", "llm_flagged", "line"])
    for (vid, b), kind in sorted(hits.items(), key=lambda x: (x[0][1], meta[x[0][0]][1])):
        key, pub, short = meta[vid]
        w.writerow([vid, key, pub, short, b, kind, vid in llm_pairs.get(b, set()), lines[(vid, b)][:300]])

n_desc_videos = len(meta)
per = collections.defaultdict(lambda: {"videos": set(), "ch": set(), "first": None, "last": None, "llm": 0})
for (vid, b), kind in hits.items():
    p = per[b]
    p["videos"].add(vid)
    p["ch"].add(meta[vid][0])
    pub = meta[vid][1]
    p["first"] = pub if p["first"] is None or pub < p["first"] else p["first"]
    p["last"] = pub if p["last"] is None or pub > p["last"] else p["last"]
    p["llm"] += vid in llm_pairs.get(b, set())
print(f"videos with a stored description: {n_desc_videos}; videos with >= 1 Werbezeile: "
      f"{len({vid for vid, _ in hits})}; brand-video pairs: {len(hits)}")
kinds = collections.Counter(hits.values())
print("pairs by kind:", dict(kinds))
paid = {}
for (vid, b), kind in hits.items():
    if kind != "testgeraet":
        paid.setdefault(b, set()).add(meta[vid][0])
print("brand | channels | channels without loans | videos | of which LLM also flagged | first | last | LLM channels")
for b, p in sorted(per.items(), key=lambda x: (-len(x[1]["ch"]), -len(x[1]["videos"]))):
    print(f"{b} | {len(p['ch'])} | {len(paid.get(b, ()))} | {len(p['videos'])} | {p['llm']} | "
          f"{p['first']:%Y-%m-%d} | {p['last']:%Y-%m-%d} | {llm_ch.get(b, 0)}")
nb = len(per)
one = sum(1 for p in per.values() if len(p["ch"]) == 1)
print(f"brands with >= 1 Werbezeile: {nb}; on one channel only: {one}")
print("channels with >= 1 Werbezeile:", len({meta[vid][0] for vid, _ in hits}))
