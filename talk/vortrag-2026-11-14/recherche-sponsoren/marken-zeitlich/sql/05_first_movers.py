# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/05_first_movers.py data/csv-2026-10-30b
#
# First movers: for brands with a Werbezeile (code or werbung, loans excluded) on >= 6 of the
# 39 channels, the order in which channels ran their first one, with the line, so the first
# can be checked by hand. Needs werbezeilen.csv (01_brand_reach.py).
# Also: per brand, the year of its first Werbezeile and the number of channels per year.
import pathlib, sys

import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
d = pd.read_csv(HERE / "werbezeilen.csv", parse_dates=["pub_local"])
d = d[d.kind != "testgeraet"]
con = connect()
titles = dict(con.execute("SELECT key, title FROM ch").fetchall())
vt = dict(con.execute("SELECT id, title FROM v").fetchall())

reach = d.groupby("brand").key.nunique().sort_values(ascending=False)
print("channels per brand (code or werbung):")
print(reach[reach >= 3].to_string())
print()
for b in reach[reach >= 6].index:
    t = d[d.brand == b].sort_values("pub_local")
    first = t.groupby("key").pub_local.min().sort_values()
    print(f"=== {b}: {len(first)} channels; first {first.iloc[0]:%Y-%m-%d}, "
          f"second {first.iloc[1]:%Y-%m-%d}, median channel start {first.iloc[len(first)//2]:%Y-%m-%d}")
    for k, p in first.items():
        r = t[(t.key == k) & (t.pub_local == p)].iloc[0]
        print(f"  {p:%Y-%m-%d} | {titles[k]} | {r.video_id} | {r.kind} | {vt[r.video_id][:60]} | {r.line[:110]}")
    by_year = t.groupby(t.pub_local.dt.year).key.nunique()
    print("  channels per year:", by_year.to_dict())
    print()

# brands with a creator code (kind = code) on >= 2 channels, by the year that first happened
c = d[d.kind == "code"].sort_values("pub_local")
print("=== brands with codes on >= 2 channels: date the second channel's first code appeared")
rows = []
for b, t in c.groupby("brand"):
    first = t.groupby("key").pub_local.min().sort_values()
    if len(first) >= 2:
        rows.append((first.iloc[1], b, len(first)))
for p, b, n in sorted(rows):
    print(f"  {p:%Y-%m-%d} | {b} | {n} channels with a code")
