# K160: Home Assistant on per-channel brand maps; most connected brand (weighted degree and plain degree)
import duckdb, json, sys, collections
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
rows = con.execute("select scope, data from analysis_network where scope like 'brands:%'").fetchall()
titles = dict(con.execute("select id, title from channels").fetchall())
print("maps", len(rows), "keys", list(json.loads(rows[0][1]).keys()))
on = 0; missing = []; with_edges = 0; top_w = collections.Counter(); top_d = collections.Counter()
for scope, raw in rows:
    d = json.loads(raw); ch = scope.split(":", 1)[1]
    if "nodes" in d:
        ids = {n["id"]: (n.get("title") or n.get("label") or n["id"]) for n in d["nodes"]}; edges = [(e["source"], e["target"], e.get("weight", 1)) for e in d["edges"]]
    else:
        ids = dict(enumerate(d["terms"])); edges = list(zip(d["es"], d["et"], d.get("ew", [1] * len(d["es"]))))
    names = {str(v).lower() for v in ids.values()}
    if "home assistant" in names: on += 1
    else: missing.append(titles.get(ch, ch))
    if edges:
        with_edges += 1
        wd = collections.Counter(); dg = collections.Counter()
        for s, t, w in edges: wd[s] += w; wd[t] += w; dg[s] += 1; dg[t] += 1
        top_w[ids[wd.most_common(1)[0][0]]] += 1; top_d[ids[dg.most_common(1)[0][0]]] += 1
print("HA on", on, "missing", missing, "maps with edges", with_edges)
print("most connected (weighted degree)", top_w.most_common(4)); print("most connected (degree)", top_d.most_common(4))
