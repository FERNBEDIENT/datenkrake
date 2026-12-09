# K052: share of a channel's commenters who also commented on its best-overlap channel (analysis_network scope channels)
import duckdb, json, sys, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
g, gen = con.execute("select data, generated_at from analysis_network where scope='channels'").fetchone()
d = json.loads(g); print("generated", gen, "nodes", len(d["nodes"]), "edges", len(d["edges"]), "edge keys", list(d["edges"][0].keys()))
nodes = {n["id"]: n for n in d["nodes"]}
best = {}
for e in d["edges"]:
    for a, b in ((e["source"], e["target"]), (e["target"], e["source"])):
        if e["weight"] > best.get(a, (0, None))[0]: best[a] = (e["weight"], b)
subs = dict(con.execute("select channel_id, arg_max(subscribers, observed_at) from channel_stats group by 1").fetchall())
nv = dict(con.execute("select channel_id, count(*) from videos group by 1").fetchall())
cc = dict(con.execute("select v.channel_id, sum(total_fetched) from comment_counts c join videos v on v.id=c.video_id group by 1").fetchall())
rows = []
for i, n in nodes.items():
    w, b = best.get(i, (0, None))
    rows.append(dict(title=n["title"], commenters=n["commenters"], comments=n["comments"], best=nodes[b]["title"] if b else None, shared=w,
                     share=round(w / n["commenters"], 3) if n["commenters"] else None, subs=subs.get(i), per_sub=round(n["commenters"] / subs[i], 4) if subs.get(i) else None,
                     comments_per_video=round(n["comments"] / nv[i], 1), fetched_per_video=round((cc.get(i) or 0) / nv[i], 1), n_edges=sum(1 for e in d["edges"] if i in (e["source"], e["target"]))))
df = pd.DataFrame(rows).sort_values("share")
print(df.to_string())
