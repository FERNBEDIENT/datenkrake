# K112: community sizes on the keyword map (analysis_network scope 'keywords'): count terms per cl, compare with cohorts
import duckdb, json, sys, collections
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = json.loads(con.execute("select data from analysis_network where scope='keywords'").fetchone()[0])
cnt = collections.Counter(d["cl"]); print("terms", len(d["terms"]), "communities", len(cnt), "top sizes", cnt.most_common(4))
co = sorted(d["cohorts"], key=lambda c: -c["size"])[:3]; print([(c["id"], c["size"], c["label"]) for c in co])
# summed document frequency per community (how much it is talked about)
s = collections.Counter()
for t, n, c in zip(d["terms"], d["n"], d["cl"]): s[c] += n
print("summed doc freq", s[0], s[1], "rank of cl0 by docs", sorted(s, key=lambda k: -s[k]).index(0) + 1, "cl1", sorted(s, key=lambda k: -s[k]).index(1) + 1)
for t, n, c in zip(d["terms"], d["n"], d["cl"]):
    if t in ("Home Assistant", "PV", "Balkonkraftwerk", "EcoFlow", "Speicher", "Akku"): print(t, n, c)
