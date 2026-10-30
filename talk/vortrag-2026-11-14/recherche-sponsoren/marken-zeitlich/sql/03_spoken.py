# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/03_spoken.py data/csv-2026-10-30b
#
# Sprechwerbung: a brand said within 20 s of a sponsor word in the transcript
# (definition in _brands.py). Scans transcript_segments of the 39 channels once and writes
# gesprochen.csv (video_id, key, pub_local, brand, t_brand, t_word) with the closest pair per
# video and brand. No transcript text is written; pass --text to print the two segments for
# checking by hand (they are not saved).
import csv, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402
import _brands as B  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
con = connect(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else None)
brands = [b for b in B.BRAND_RX if b not in B.EXCLUDE]
any_brand = "|".join(f"({B.BRAND_RX[b]})" for b in brands)
con.execute(f"""
CREATE TEMP TABLE seg AS
SELECT s.video_id, s.start_s, lower(s.text) AS t,
       regexp_matches(lower(s.text), '{any_brand.replace("'", "''")}') AS has_brand,
       regexp_matches(lower(s.text), '{B.SPOKEN_RX}') AS has_word
FROM transcript_segments s JOIN v ON v.id = s.video_id
WHERE regexp_matches(lower(s.text), '{any_brand.replace("'", "''")}')
   OR regexp_matches(lower(s.text), '{B.SPOKEN_RX}')""")
print("segments kept:", con.execute("SELECT count(*), count(DISTINCT video_id) FROM seg").fetchone())
print("videos with a transcript (39 channels):",
      con.execute("SELECT count(DISTINCT s.video_id) FROM transcript_segments s JOIN v ON v.id = s.video_id").fetchone()[0])
pairs = con.execute("""
SELECT a.video_id, v.key, v.pub_local, a.start_s, b.start_s, a.t, b.t
FROM seg a JOIN seg b ON a.video_id = b.video_id AND abs(a.start_s - b.start_s) <= 20
JOIN v ON v.id = a.video_id
WHERE a.has_brand AND b.has_word""").fetchall()
best = {}
for vid, key, pub, ta, tb, xa, xb in pairs:
    for b in brands:
        if re.search(B.BRAND_RX[b], xa):
            k = (vid, b)
            if k not in best or abs(ta - tb) < abs(best[k][3] - best[k][4]):
                best[k] = (vid, key, pub, ta, tb, xa, xb)
with open(HERE / "gesprochen.csv", "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["video_id", "key", "pub_local", "brand", "t_brand", "t_word"])
    for (vid, b), (_, key, pub, ta, tb, xa, xb) in sorted(best.items(), key=lambda x: (x[1][1], x[1][2])):
        w.writerow([vid, key, pub, b, round(ta, 1), round(tb, 1)])
        if "--text" in sys.argv:
            print(key, pub, vid, b, "|", xa[:60], "|", xb[:60])
print("video-brand pairs with a spoken sponsor word nearby:", len(best))
