# Keyword map: exact betweenness centrality on the stored edge list (unweighted) -> the bridge word.
# Run from repo root: .venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/K-network/sql/08_keyword_bridge.py
import collections
import json
import sys

import duckdb
import networkx as nx

sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
d = json.loads(con.sql("select data::varchar from analysis_network where scope='keywords'").fetchone()[0])
T, cl = d["terms"], d["cl"]
G = nx.Graph()
G.add_nodes_from(range(len(T)))
G.add_edges_from(zip(d["es"], d["et"]))
print("words", G.number_of_nodes(), "edges", G.number_of_edges(), "components", nx.number_connected_components(G))
bc = nx.betweenness_centrality(G)
for i, b in sorted(bc.items(), key=lambda x: -x[1])[:6]:
    nb = collections.Counter(cl[u] for u in G[i])
    print(T[i], round(b, 4), "degree", G.degree(i), "communities touched", len(nb), "df", d["n"][i])
hai = T.index("Home Assistant")
print("Home Assistant", round(bc[hai], 4), "rank", sorted(bc.values(), reverse=True).index(bc[hai]) + 1)
