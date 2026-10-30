# .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/marken-zeitlich/sql/02_waves.py data/csv-2026-10-30b
#
# Run 01_brand_reach.py and 03_spoken.py first.
# Waves: the same brand in a Werbezeile on several of the 39 channels within 7 days
# (publication time in Berlin). Needs werbezeilen.csv from 01_brand_reach.py (run that first).
# Also lists, for the top waves, every video of the 39 published in the window whose title or
# description names the brand without a Werbezeile, so the wave can be judged by hand.
import pathlib, sys

import pandas as pd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect  # noqa: E402
import _brands as B  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
d = pd.read_csv(HERE / "werbezeilen.csv", parse_dates=["pub_local"])
con = connect()
titles = dict(con.execute("SELECT key, title FROM ch").fetchall())


def best_windows(t, days=7):
    t = t.sort_values("pub_local")
    out = []
    for p in t.pub_local:
        w = t[(t.pub_local >= p) & (t.pub_local < p + pd.Timedelta(days=days))]
        out.append((w.key.nunique(), p, w))
    return out


for label, sub in [("all kinds", d), ("without loans (code or werbung)", d[d.kind != "testgeraet"])]:
    print(f"=== widest 7-day wave per brand, {label}")
    res = []
    for b, t in sub.groupby("brand"):
        n, p, w = max(best_windows(t), key=lambda x: (x[0], -x[1].value))
        res.append((n, b, p, w))
    res.sort(key=lambda x: -x[0])
    for n, b, p, w in res[:15]:
        print(f"{b}: {n} channels, {w.pub_local.min():%Y-%m-%d %H:%M} to {w.pub_local.max():%Y-%m-%d %H:%M}, "
              f"{w.video_id.nunique()} videos")
    print()

# all waves of >= 4 channels (non-overlapping per brand), without loans
print("=== every 7-day wave with >= 4 channels, without loans")
sub = d[d.kind != "testgeraet"]
waves = []
for b, t in sub.groupby("brand"):
    t = t.sort_values("pub_local")
    used_until = None
    for n, p, w in best_windows(t):
        if n >= 4 and (used_until is None or p > used_until):
            # extend greedily: take the window starting here
            waves.append((b, p, w))
            used_until = w.pub_local.max()
for b, p, w in sorted(waves, key=lambda x: x[1]):
    print(f"{b} | {w.pub_local.min():%Y-%m-%d} to {w.pub_local.max():%Y-%m-%d} | {w.key.nunique()} channels | "
          f"{', '.join(sorted(w.key.unique()))}")
print()

# union with spoken sponsor mentions (03_spoken.py), loans excluded on the description side
g = pd.read_csv(HERE / "gesprochen.csv", parse_dates=["pub_local"])
u = pd.concat([d[d.kind != "testgeraet"][["video_id", "key", "pub_local", "brand"]].assign(src="desc"),
               g[["video_id", "key", "pub_local", "brand"]].assign(src="spoken")])
print("=== widest 7-day wave per brand, description (no loans) OR spoken")
res = []
for b, t in u.groupby("brand"):
    n, p, w = max(best_windows(t), key=lambda x: (x[0], -x[1].value))
    res.append((n, b, p, w))
res.sort(key=lambda x: -x[0])
for n, b, p, w in res[:10]:
    print(f"{b}: {n} channels, {w.pub_local.min():%Y-%m-%d %H:%M} to {w.pub_local.max():%Y-%m-%d %H:%M}: "
          f"{', '.join(sorted(w.key.unique()))}")
print()

# detail for the widest waves
for b, start, end in [("aqara", "2026-10-01", "2026-10-09")]:
    print(f"=== {b} {start} to {end}: Werbezeilen")
    w = d[(d.brand == b) & (d.pub_local >= start) & (d.pub_local < end)].sort_values("pub_local")
    for r in w.itertuples():
        print(f"{r.pub_local:%Y-%m-%d %H:%M} | {titles[r.key]} | {r.video_id} | {r.kind} | llm={r.llm_flagged} | {r.line[:140]}")
    print(f"channels: {w.key.nunique()}, videos: {w.video_id.nunique()}, LLM also flagged: {w.llm_flagged.sum()}")
    print(f"=== {b} {start} to {end}: other videos naming the brand in title or description, no Werbezeile")
    rx = B.BRAND_RX[b]
    o = con.execute(f"""
        SELECT v.pub_local, v.key, v.id, v.title,
               bool_or(regexp_matches(lower(v.title), '{rx}')) in_title
        FROM v LEFT JOIN video_descriptions dd ON dd.video_id = v.id
        WHERE v.pub_local >= '{start}' AND v.pub_local < '{end}'
          AND (regexp_matches(lower(v.title), '{rx}') OR regexp_matches(lower(dd.description), '{rx}'))
        GROUP BY ALL ORDER BY 1""").fetchall()
    for pub, key, vid, title, in_title in o:
        if vid not in set(w.video_id):
            print(f"{pub:%Y-%m-%d %H:%M} | {titles[key]} | {vid} | title={in_title} | {title[:80]}")
    print()
