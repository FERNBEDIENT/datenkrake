# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/07_trend.py data/csv-2026-10-30b
#
# Trend check for "more brand deals in 2026": long videos (no Shorts) published January to
# October of 2024, 2025, 2026 with a paid Werbezeile (code or werbung, loans excluded), overall,
# per channel, and without the biggest contributor. LLM cross-check within claude-haiku-5-5 only:
# share of analysed long videos whose description.sponsors or adSegments names a non-store brand.
# Needs werbezeilen.csv (01_brand_reach.py).
import json, pathlib, sys

import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402
import _brands as B  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
d = pd.read_csv(HERE / "werbezeilen.csv", parse_dates=["pub_local"])
con = connect()
titles = dict(con.execute("SELECT key, title FROM ch").fetchall())
vids = con.execute("""
SELECT v.id, v.key, year(v.pub_local) AS y FROM v
WHERE NOT v.short AND month(v.pub_local) <= 10 AND year(v.pub_local) BETWEEN 2024 AND 2026
  AND EXISTS (SELECT 1 FROM video_descriptions dd WHERE dd.video_id = v.id)""").df()
paid = set(d[d.kind != "testgeraet"].video_id)
vids["paid"] = vids.id.isin(paid)
t = vids.groupby("y").agg(videos=("id", "size"), paid=("paid", "sum"), channels=("key", "nunique"))
t["pct"] = (100 * t.paid / t.videos).round(1)
print("=== long videos Jan-Oct with a paid Werbezeile")
print(t.to_string())
pc = vids.groupby(["key", "y"]).paid.sum().unstack(fill_value=0)
pc["ch"] = pc.index.map(titles)
print("\nper channel (paid videos Jan-Oct):")
print(pc.sort_values(2026, ascending=False).head(15).to_string())
print("channels with >= 1 paid video:", {y: int((pc[y] > 0).sum()) for y in (2024, 2025, 2026)})
top = pc[2026].idxmax()
r = vids[vids.key != top].groupby("y").agg(videos=("id", "size"), paid=("paid", "sum"))
r["pct"] = (100 * r.paid / r.videos).round(1)
print(f"\nwithout {titles[top]}:")
print(r.to_string())

# LLM cross-check, claude-haiku-5-5 only
rows = con.execute("""
SELECT v.id, year(v.pub_local) y, (a.data->'$.description.sponsors')::VARCHAR s, (a.data->'$.adSegments')::VARCHAR ad
FROM v JOIN analysis_llm_video a ON a.video_id = v.id
WHERE a.model = 'claude-haiku-5-5' AND NOT v.short AND month(v.pub_local) <= 10
  AND year(v.pub_local) BETWEEN 2024 AND 2026""").fetchall()
out = {}
for vid, y, s, ad in rows:
    names = [x for x in json.loads(s or "[]")] + [x.get("sponsor") for x in json.loads(ad or "[]")
                                                   if not x.get("isOwnProduct")]
    hit = any(B.norm(x) not in B.EXCLUDE for x in names)
    n, h = out.get(y, (0, 0))
    out[y] = (n + 1, h + hit)
print("\nLLM (claude-haiku-5-5 only), long videos Jan-Oct with a non-store sponsor brand:")
for y in sorted(out):
    n, h = out[y]
    print(f"  {y}: {h} of {n} analysed ({100 * h / n:.1f} %)")
print("all long videos Jan-Oct per year:", vids.groupby("y").size().to_dict())
