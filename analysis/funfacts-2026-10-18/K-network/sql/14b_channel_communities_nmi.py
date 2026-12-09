# Channel graph: modularity of the stored communities and NMI against onboarding wave, size tercile, dominant format.
# Run from repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/K-network/sql/14b_channel_communities_nmi.py
import collections, json
import duckdb, networkx as nx, numpy as np
from networkx.algorithms.community import modularity
from sklearn.metrics import normalized_mutual_info_score as nmi

con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = json.loads(con.sql("select data::varchar from analysis_network where scope='channels'").fetchone()[0])
N = {n["id"]: n for n in d["nodes"]}
G = nx.Graph(); G.add_nodes_from(N)
for e in d["edges"]:
    G.add_edge(e["source"], e["target"], weight=e["weight"], j=e["jaccard"])
comms = collections.defaultdict(set)
for n in N.values():
    comms[n["community"]].add(n["id"])
print("sizes", sorted((len(v) for v in comms.values()), reverse=True))
print("modularity weight", round(modularity(G, comms.values(), weight="weight"), 3), "jaccard", round(modularity(G, comms.values(), weight="j"), 3))
ids = list(N); comm = [N[i]["community"] for i in ids]
wave = dict(con.sql("select id, first_seen_at::date::varchar from channels").fetchall())
subs = [N[i]["subscribers"] for i in ids]; q = np.quantile(subs, [1/3, 2/3]); size = [int(s > q[0]) + int(s > q[1]) for s in subs]
fmt = dict(con.sql("select channel_id, case when avg(was_livestream::int)>0.5 then 'live' when avg(is_short::int)>0.5 then 'shorts' else 'long' end from videos group by 1").fetchall())
print("NMI wave", round(nmi(comm, [wave[i] for i in ids]), 2), "size tercile", round(nmi(comm, size), 2), "format", round(nmi(comm, [fmt[i] for i in ids]), 2))
